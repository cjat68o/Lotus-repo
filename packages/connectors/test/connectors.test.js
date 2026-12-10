// Tests for Connectors.
import test from "node:test";
import assert from "node:assert/strict";
import { CONNECTORS, listConnectors, setEnabled, check, readConnector } from "../src/connectors.js";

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

test("readConnector: not enabled says plainly it is not connected", async () => {
  const result = await readConnector("gmail", {});
  assert.equal(result.ok, false);
  assert.match(result.detail, /Not connected/);
});

test("readConnector: Google read without a token says so plainly", async () => {
  const result = await readConnector("gmail", { gmail: true }, {});
  assert.equal(result.ok, false);
  assert.match(result.detail, /GOOGLE_ACCESS_TOKEN/);
});

test("readConnector: Gmail read parses the message list through a stub fetch", async () => {
  const stub = async (url, init) => {
    assert.match(url, /gmail\.googleapis\.com/);
    assert.equal(init.headers.authorization, "Bearer test-token");
    return { ok: true, json: async () => ({ messages: [{ id: "m1", threadId: "t1" }] }) };
  };
  const result = await readConnector("gmail", { gmail: true }, { GOOGLE_ACCESS_TOKEN: "test-token" }, { fetchImpl: stub });
  assert.equal(result.ok, true);
  assert.deepEqual(result.items, [{ id: "m1", threadId: "t1" }]);
});

test("readConnector: a Google error is reported plainly, never thrown", async () => {
  const stub = async () => ({ ok: false, status: 401, json: async () => ({}) });
  const result = await readConnector("google-calendar", { "google-calendar": true }, { GOOGLE_ACCESS_TOKEN: "bad" }, { fetchImpl: stub });
  assert.equal(result.ok, false);
  assert.match(result.detail, /401/);
});

test("readConnector: non-Google connectors say they are not wired live", async () => {
  const result = await readConnector("spotify", { spotify: true }, {});
  assert.equal(result.ok, false);
  assert.match(result.detail, /not wired to a live account/);
});

test("readConnector: unknown connector is an error", async () => {
  await assert.rejects(() => readConnector("nope", {}, {}), /No connector/);
});
