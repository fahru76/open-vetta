import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readFile, readdir, rm, stat } from "node:fs/promises";
import { createRequire } from "node:module";
import { basename, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { parse } from "yaml";

const projectRoot = join(import.meta.dirname, "..");
const releaseDir = join(projectRoot, "release");

async function assertFile(path) {
	const info = await stat(path);
	if (!info.isFile()) throw new Error(`Expected file: ${path}`);
}

async function collectFileSizes(root, relativeRoot = "") {
	const files = new Map();
	for (const entry of await readdir(join(root, relativeRoot), { withFileTypes: true })) {
		const relativePath = join(relativeRoot, entry.name);
		if (entry.isDirectory()) {
			for (const [path, size] of await collectFileSizes(root, relativePath)) files.set(path, size);
		} else if (entry.isFile() && entry.name !== ".install-complete") {
			files.set(relativePath.replaceAll("\\", "/"), (await stat(join(root, relativePath))).size);
		}
	}
	return files;
}

function verifyForkPayload(installedVersionDir) {
	const require = createRequire(import.meta.url);
	const builderRequire = createRequire(require.resolve("electron-builder"));
	const { extractFile } = createRequire(builderRequire.resolve("app-builder-lib"))("@electron/asar");
	const archive = join(installedVersionDir, "resources", "app.asar");
	for (const [file, marker] of [
		["LICENSE", "Apache License"],
		["NOTICE", "affectUI Pro"],
		["affectui-free.txt", "MIT License"],
		["affectui-pro.txt", "https://www.affectui.com/license"],
	]) {
		if (!extractFile(archive, join("renderer", "licenses", file)).toString("utf8").includes(marker)) {
			throw new Error(`[verify-inno-update] missing expected notice in ${file}`);
		}
	}
}

export function hasLoadedInstalledRenderer(log) {
	return /\[info\] \[window\] did-finish-load file:\/\/[^\r\n]*\/resources\/app\.asar\/renderer\/index\.html(?:[?#][^\r\n]*)?\s*$/mu.test(log);
}

async function smokeInstalledDesktop(installedVersionDir, storeRoot) {
	const home = join(storeRoot, "smoke-home");
	const profile = join(storeRoot, "smoke-profile");
	const logDir = join(home, "desktop-app", "logs", "main");
	await mkdir(home, { recursive: true });
	const feed = await readFile(join(installedVersionDir, "resources", "app-update.yml"), "utf8");
	const config = parse(feed);
	if (config?.provider !== "github" || config.owner !== "fahru76" || config.repo !== "open-vetta") {
		throw new Error("[verify-inno-update] installed updater does not target fahru76/open-vetta");
	}
	const child = spawn(join(installedVersionDir, "Vetta.exe"), [`--user-data-dir=${profile}`], {
		env: {
			...process.env,
			VETTA_HOME: home,
			VETTA_CONFIG_DIR: ".vetta-installer-smoke",
			VETTA_E2E: "1",
			VETTA_E2E_UPDATE_URL: "http://127.0.0.1:1/",
		},
		stdio: "ignore",
		windowsHide: true,
	});
	let launchError;
	child.once("error", (error) => { launchError = error; });
	try {
		const deadline = Date.now() + 90_000;
		while (Date.now() < deadline) {
			if (launchError) throw launchError;
			if (child.exitCode !== null || child.signalCode !== null) {
				throw new Error(`[verify-inno-update] installed desktop exited early: ${child.exitCode ?? child.signalCode}`);
			}
			try {
				for (const file of await readdir(logDir)) {
					if (!file.endsWith(".log")) continue;
					if (hasLoadedInstalledRenderer(await readFile(join(logDir, file), "utf8"))) {
						console.log("[verify-inno-update] installed desktop loaded the packaged renderer");
						return;
					}
				}
			} catch (error) {
				if (error.code !== "ENOENT") throw error;
			}
			await delay(500);
		}
		throw new Error("[verify-inno-update] installed desktop did not load the packaged renderer within 90 seconds");
	} finally {
		if (child.pid && child.exitCode === null && child.signalCode === null) {
			await new Promise((resolve, reject) => {
				const kill = spawn("taskkill.exe", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
				kill.once("error", reject);
				kill.once("exit", (code) => {
					if (code === 0 || child.exitCode !== null || child.signalCode !== null) resolve();
					else reject(new Error(`[verify-inno-update] could not stop the installed test process (${code})`));
				});
			});
		}
	}
}

async function runInstaller(installerPath, storeRoot) {
	const progressPath = join(storeRoot, "progress");
	const logPath = join(storeRoot, "install.log");
	const args = [
		"/VERYSILENT",
		"/SUPPRESSMSGBOXES",
		"/NORESTART",
		"/NOCLOSEAPPLICATIONS",
		"/NORESTARTAPPLICATIONS",
		"/SP-",
		"/VETTAUPDATE=true",
		`/VETTASTOREROOT=${storeRoot}`,
		`/VETTAPROGRESS=${progressPath}`,
		`/LOG=${logPath}`,
	];
	await new Promise((resolve, reject) => {
		const child = spawn(installerPath, args, { detached: true, stdio: "ignore", windowsHide: true });
		child.unref();
		const keepAlive = setInterval(() => {}, 250);
		child.once("error", (error) => {
			clearInterval(keepAlive);
			reject(error);
		});
		child.once("close", (code) => {
			clearInterval(keepAlive);
			if (code === 0) resolve();
			else reject(new Error(`Inno Setup exited with code ${code ?? "unknown"}; log: ${logPath}`));
		});
	});
	return logPath;
}

export async function verifyInnoUpdate({ installerPath, verificationManifestPath, version, localAppData, smoke = false }) {
	if (process.platform !== "win32") {
		throw new Error("[verify-inno-update] Windows is required to verify an Inno Setup artifact");
	}
	if (!localAppData) throw new Error("[verify-inno-update] LOCALAPPDATA is unavailable");
	const storeRoot = await mkdtemp(join(localAppData, "V"));
	const installedVersionDir = join(storeRoot, "versions", version);
	try {
		await runInstaller(installerPath, storeRoot);
		await Promise.all([
			assertFile(join(installedVersionDir, "Vetta.exe")),
			assertFile(join(installedVersionDir, "resources", "app.asar")),
			assertFile(join(installedVersionDir, ".install-complete")),
		]);
		const markerVersion = await readFile(join(installedVersionDir, ".install-complete"), "utf8");
		if (markerVersion !== version) {
			throw new Error(`[verify-inno-update] completion marker is ${markerVersion}, expected ${version}`);
		}
		const verificationManifest = JSON.parse(await readFile(verificationManifestPath, "utf8"));
		if (verificationManifest?.version !== version || !Array.isArray(verificationManifest.files)) {
			throw new Error("[verify-inno-update] verification manifest is invalid");
		}
		const expectedFiles = new Map();
		for (const file of verificationManifest.files) {
			if (typeof file?.path !== "string" || typeof file?.size !== "number" || expectedFiles.has(file.path)) {
				throw new Error("[verify-inno-update] verification manifest contains an invalid file");
			}
			expectedFiles.set(file.path, file.size);
		}
		const installedFiles = await collectFileSizes(installedVersionDir);
		if (expectedFiles.size !== installedFiles.size) {
			throw new Error(
				`[verify-inno-update] installed file count ${installedFiles.size} does not match manifest ${expectedFiles.size}`,
			);
		}
		for (const [relativePath, size] of expectedFiles) {
			if (installedFiles.get(relativePath) !== size) {
				throw new Error(`[verify-inno-update] installed file differs: ${relativePath}`);
			}
		}
		console.log(`[verify-inno-update] verified ${version}: ${expectedFiles.size} files`);
		if (smoke) {
			verifyForkPayload(installedVersionDir);
			await smokeInstalledDesktop(installedVersionDir, storeRoot);
		}
	} finally {
		// Windows can keep Chromium’s profile files locked briefly after taskkill exits.
		await rm(storeRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 });
	}
}

function referencedInstaller(document) {
	const references = [
		document?.path,
		...(Array.isArray(document?.files) ? document.files.map((file) => file?.url) : []),
	];
	for (const reference of references) {
		if (typeof reference !== "string") continue;
		const fileName = basename(decodeURIComponent(reference.split(/[?#]/, 1)[0].replaceAll("\\", "/")));
		if (fileName.toLowerCase().endsWith(".exe")) return fileName;
	}
	return undefined;
}

export async function main() {
	const document = parse(await readFile(join(releaseDir, "latest.yml"), "utf8"));
	if (typeof document?.version !== "string" || !/^\d+\.\d+\.\d+$/.test(document.version)) {
		throw new Error("[verify-inno-update] latest.yml has an invalid version");
	}
	const installerFileName = referencedInstaller(document);
	const smoke = process.argv.slice(2).includes("--smoke");
	if (!installerFileName) {
		if (smoke) throw new Error("[verify-inno-update] no Windows installer referenced for smoke verification");
		console.log("[verify-inno-update] no Windows installer referenced; skipped");
		return;
	}
	await verifyInnoUpdate({
		installerPath: join(releaseDir, installerFileName),
		verificationManifestPath: join(releaseDir, `${installerFileName}.files.json`),
		version: document.version,
		localAppData: process.env.LOCALAPPDATA,
		smoke,
	});
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	await main();
}
