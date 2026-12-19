import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const helper = fileURLToPath(new URL("./fork-installer-merge.sh", import.meta.url));

function fixture(t, conflict = false) {
	const cwd = mkdtempSync(join(tmpdir(), "vetta-installer-merge-"));
	t.after(() => rmSync(cwd, { recursive: true, force: true }));
	const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
	const commit = (name, file) => {
		writeFileSync(join(cwd, file), name);
		git("add", file);
		git("commit", "-qm", name);
		return git("rev-parse", "HEAD");
	};
	git("init", "-q", "-b", "main");
	git("config", "user.name", "Fixture");
	git("config", "user.email", "fixture@example.invalid");
	git("config", "commit.gpgsign", "false");
	const base = commit("base", "shared.txt");
	git("branch", "upstream", base);
	const fork = commit("fork", conflict ? "shared.txt" : "fork.txt");
	git("switch", "-q", "upstream");
	const upstream = commit("upstream", conflict ? "shared.txt" : "upstream.txt");
	git("switch", "-q", "main");
	return {
		cwd, git, fork, upstream, base,
		merge: (sha = upstream) => spawnSync("bash", [helper, fork, sha], { cwd, encoding: "utf8" }),
	};
}

test("preserves both inputs and produces the same merge commit on retry", (t) => {
	const { cwd, git, fork, upstream, merge } = fixture(t);
	const first = merge();
	assert.equal(first.status, 0, first.stderr);
	const combined = git("rev-parse", "HEAD");
	assert.equal(git("show", "-s", "--format=%P", combined), `${fork} ${upstream}`);
	assert.equal(readFileSync(join(cwd, "fork.txt"), "utf8"), "fork");
	assert.equal(readFileSync(join(cwd, "upstream.txt"), "utf8"), "upstream");
	git("switch", "-q", "--detach", fork);
	assert.equal(merge().status, 0);
	assert.equal(git("rev-parse", "HEAD"), combined);
});

test("does not create a merge when upstream is already included", (t) => {
	const { git, fork, base, merge } = fixture(t);
	assert.equal(merge(base).status, 0);
	assert.equal(git("rev-parse", "HEAD"), fork);
});

test("fails closed on conflicts and leaves the original checkout clean", (t) => {
	const { git, fork, merge } = fixture(t, true);
	const result = merge();
	assert.notEqual(result.status, 0);
	assert.match(result.stdout, /shared\.txt/);
	assert.equal(git("rev-parse", "HEAD"), fork);
	assert.equal(git("status", "--porcelain"), "");
});
