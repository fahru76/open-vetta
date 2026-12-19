import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { it } from "vitest";

it("checks installer smoke readiness with the packaging test runner", () => {
	const script = fileURLToPath(new URL("./verify-inno-smoke.node-test.mjs", import.meta.url));
	execFileSync(process.execPath, ["--test", script], { timeout: 10_000, stdio: "pipe" });
}, 15_000);
