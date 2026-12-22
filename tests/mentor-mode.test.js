"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");

test("the mentor overlay pins a single read-only permission preset", () => {
  const patch = read("mentor-readonly.patch.yml");

  assert.match(patch, /- id: sandbox-policy[\s\S]*?mode: read-only/);
  assert.match(patch, /- id: approval[\s\S]*?policy: never/);
  assert.match(
    patch,
    /- id: permission[\s\S]*?presets:\s*\n\s*read-only:\s*\n\s*sandbox: read-only\s*\n\s*approval: never[\s\S]*?defaultPreset: read-only/,
  );
  assert.doesNotMatch(patch, /danger-full-access|workspace-write/);
});

test("the launcher sets read-only mode and binds to loopback", () => {
  const script = read("start-mentor.ps1");

  assert.match(script, /\$env:DSH_PERMISSION_MODE\s*=\s*"read-only"/);
  assert.match(script, /"--profile",\s*"mentor"/);
  assert.match(script, /--from-default-profile web/);
  assert.match(script, /"--patch",\s*\$patch/);
  assert.match(script, /"--host",\s*"127\.0\.0\.1"/);
  assert.match(script, /"--port",\s*"\$Port"/);
});

test("the reader instructions keep the mentor role distinct from authoring", () => {
  const agents = read("AGENTS.md");

  assert.match(agents, /Do not act as the book's/i);
  assert.match(agents, /should not edit files, run shell commands/i);
  assert.match(agents, /reveal a practice answer before/i);
});
