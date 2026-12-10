// Tests for the Code Sandbox.
import test from "node:test";
import assert from "node:assert/strict";
import { runCode } from "../src/sandbox.js";

test("runs code and returns the result", () => {
  const out = runCode("[1, 2, 3].map(n => n * 2)");
  assert.equal(out.ok, true);
  assert.deepEqual(out.result, [2, 4, 6]);
});

test("captures console output", () => {
  const out = runCode("console.log('hello hive'); 42");
  assert.equal(out.ok, true);
  assert.deepEqual(out.output, ["hello hive"]);
  assert.equal(out.result, 42);
});

test("blocks require, process, and fetch", () => {
  assert.equal(runCode("require('fs')").ok, false);
  assert.equal(runCode("process.exit(0)").ok, false);
  assert.equal(runCode("fetch('https://example.com')").ok, false);
});

test("times out an infinite loop", () => {
  const out = runCode("while (true) {}", { timeoutMs: 200 });
  assert.equal(out.ok, false);
  assert.match(out.error, /timed out/i);
});

test("reports errors plainly", () => {
  const out = runCode("throw new Error('boom')");
  assert.equal(out.ok, false);
  assert.match(out.error, /boom/);
});

test("rejects empty code", () => {
  assert.equal(runCode("   ").ok, false);
});
