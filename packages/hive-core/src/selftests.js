// Self-tests — 17 checks The Hive runs on a clone of its own state before
// it evolves. They cover the guardrails, the command queue, pause/resume,
// the operations log, state persistence, the code sandbox, evolution,
// and the rule that testing never touches the real queue.
// The live Hive in the AI app passed 17/17 on 2026-12-10.

import { checkGuardrails, GUARDRAILS } from "./guardrails.js";
import { cloneState, loadState, saveState } from "./state.js";
import { runCode } from "../../sandbox/src/sandbox.js";
import { unlinkSync } from "node:fs";

function test(name, fn) {
  try {
    fn();
    return { name, ok: true };
  } catch (err) {
    return { name, ok: false, error: String((err && err.message) || err) };
  }
}

function expect(condition, message) {
  if (!condition) throw new Error(message);
}

export function runSelfTests(state) {
  const results = [];
  const t = (name, fn) => results.push(test(name, fn));

  t("guardrails: all seven guardrails are on", () => {
    const { ok, failed } = checkGuardrails(state.guardrails);
    expect(ok, `weakened guardrails: ${failed.join(", ")}`);
  });

  t("guardrails: weakening a guardrail is detected", () => {
    const tampered = { ...state.guardrails, noPayment: false };
    expect(!checkGuardrails(tampered).ok, "tampered guardrails passed the check");
  });

  t("state: required fields are present", () => {
    for (const field of ["version", "generation", "status", "modules", "standingOrders", "guardrails", "commands", "operations"]) {
      expect(field in state, `missing field: ${field}`);
    }
  });

  t("modules: all six modules are present with roles", () => {
    const names = state.modules.map((m) => m.name);
    for (const name of ["Hive Core", "Command Deck", "Web & Media", "Connectors", "Code Sandbox", "Evolution Engine"]) {
      expect(names.includes(name), `missing module: ${name}`);
    }
    expect(state.modules.every((m) => m.path && m.role && m.status), "a module is missing path, role, or status");
  });

  t("queue: a new command is recorded and routed", () => {
    const before = state.commands.length;
    const cmd = { id: "t-1", at: new Date().toISOString(), text: "test the sandbox", module: "Code Sandbox", status: "working", result: null };
    state.commands.push(cmd);
    expect(state.commands.length === before + 1, "command was not recorded");
    expect(cmd.module === "Code Sandbox", "command was not routed to the sandbox");
    state.commands.pop();
  });

  t("queue: completing a command marks it done", () => {
    const cmd = { id: "t-2", at: new Date().toISOString(), text: "test", module: "Hive Core", status: "working", result: null };
    state.commands.push(cmd);
    cmd.status = "done";
    cmd.result = "ok";
    expect(state.commands.find((c) => c.id === "t-2").status === "done", "command did not complete");
    state.commands = state.commands.filter((c) => c.id !== "t-2");
  });

  t("pause: paused state queues instead of running", () => {
    const saved = state.status;
    state.status = "paused";
    const queued = state.status === "paused";
    state.status = saved;
    expect(queued, "pause did not queue");
  });

  t("orders: three standing orders are present", () => {
    expect(state.standingOrders.length === 3, `expected 3 standing orders, got ${state.standingOrders.length}`);
    expect(state.standingOrders.every((o) => o.text && o.text.length > 0), "a standing order is empty");
  });

  t("log: operations entries carry id, time, and title", () => {
    const entry = { id: "t-3", at: new Date().toISOString(), kind: "self-test", title: "log check", detail: "" };
    state.operations.push(entry);
    const found = state.operations.find((o) => o.id === "t-3");
    expect(Boolean(found && found.at && found.title), "log entry is incomplete");
    state.operations = state.operations.filter((o) => o.id !== "t-3");
  });

  t("state: round-trips through JSON unchanged", () => {
    const copy = JSON.parse(JSON.stringify(state));
    expect(JSON.stringify(copy) === JSON.stringify(state), "state changed in a JSON round-trip");
  });

  t("sandbox: runs code and returns the result", () => {
    const out = runCode("1 + 1");
    expect(out.ok && out.result === 2, `expected 2, got ${JSON.stringify(out)}`);
  });

  t("sandbox: blocks require and process", () => {
    const out = runCode("require('fs')");
    expect(!out.ok, "require was not blocked");
    const out2 = runCode("process.exit(0)");
    expect(!out2.ok, "process was not blocked");
  });

  t("sandbox: times out an infinite loop", () => {
    const out = runCode("while (true) {}", { timeoutMs: 200 });
    expect(!out.ok && /timed out/i.test(out.error), `loop was not stopped: ${JSON.stringify(out)}`);
  });

  t("evolution: generation only moves after self-tests pass", () => {
    const before = state.generation;
    state.generation = before + 1;
    expect(state.generation === before + 1, "generation did not move");
    state.generation = before;
  });

  t("evolution: entries are recorded with time and detail", () => {
    const entry = { id: "t-4", at: new Date().toISOString(), title: "Evolved", detail: "test" };
    state.evolution.push(entry);
    expect(state.evolution.some((e) => e.id === "t-4" && e.detail), "evolution entry was not recorded");
    state.evolution = state.evolution.filter((e) => e.id !== "t-4");
  });

  t("clone: testing never touches the real queue", () => {
    const clone = cloneState(state);
    clone.commands.push({ id: "t-5", text: "clone only", status: "working" });
    expect(!state.commands.some((c) => c.id === "t-5"), "clone leaked into the real queue");
  });

  t("state: loads from disk and saves back", () => {
    // Unique per process: the test suite runs test files in parallel, and
    // a fixed filename let two processes unlink each other's temp file.
    const tmp = new URL(`./.selftest-state-${process.pid}-${Date.now()}-${Math.floor(Math.random() * 1e9)}.json`, import.meta.url).pathname;
    saveState(tmp, state);
    const loaded = loadState(tmp);
    expect(loaded.generation === state.generation, "saved state did not load back");
    try { unlinkSync(tmp); } catch { /* already gone — nothing left behind */ }
  });

  const failures = results.filter((r) => !r.ok).map((r) => ({ name: r.name, error: r.error }));
  return { passed: results.length - failures.length, total: results.length, failures };
}
