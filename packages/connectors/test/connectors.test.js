// Tests for Connectors.
import test from "node:test";
import assert from "node:assert/strict";
import { CONNECTORS, listConnectors, setEnabled, check } from "../src/connectors.js";

test("registry: thirteen connectors, none enabled by default", () => {
  assert.equal(CONNECTORS.length, 13);
  assert.equal(listConnectors().every((c) => c.enabled === false), true);
  assert.equal(listConnectors().some((c) => c.id === "gmail"), true);
});

test("check: not connected until the operator turns it on", () => {
  const before = check("gmail", {});
  assert.equal(before.connected, false);
  assert.match(before.detail, /Not connected/);
  const after = check("gmail", { gmail: true });
  assert.equal(after.connected, true);
});

test("setEnabled: unknown connector is an error", () => {
  assert.throws(() => setEnabled({}, "nope", true), /No connector/);
  assert.throws(() => check("nope", {}), /No connector/);
});
