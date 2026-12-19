import assert from "node:assert/strict";
import { test } from "node:test";
import { hasLoadedInstalledRenderer } from "./verify-inno-update.mjs";

test("accepts the installed packaged renderer load in a main-process log", () => {
	const prefix = "[2026-12-19T12:00:00+08:00] [info] [window] did-finish-load ";
	const url = "file:///C:/Temp/Vetta%20build/versions/0.6.60/resources/app.asar/renderer/index.html";
	assert.equal(hasLoadedInstalledRenderer(`${prefix}${url}\r\n[info] [window] ready-to-show\r\n`), true);
	assert.equal(hasLoadedInstalledRenderer(`${prefix}${url}#/new-session`), true);
});

test("does not treat unrelated or failed loads as installed desktop readiness", () => {
	const prefix = "[2026-12-19T12:00:00+08:00] [info] [window] did-finish-load ";
	assert.equal(hasLoadedInstalledRenderer(`${prefix}http://localhost:3020/`), false);
	assert.equal(hasLoadedInstalledRenderer(`${prefix}file:///C:/app/resources/app.asar/renderer/pet.html`), false);
	assert.equal(hasLoadedInstalledRenderer("[error] [window] did-fail-load file:///C:/app/resources/app.asar/renderer/index.html"), false);
	assert.equal(hasLoadedInstalledRenderer("[info] [window] ready-to-show"), false);
});
