// Tests for Hive Core: guardrails, state, the Hive class, and self-tests.
import test from "node:test";
import assert from "node:assert/strict";
import { checkGuardrails, assertGuardrails, GUARDRAILS } from "../src/guardrails.js";
import { defaultState, cloneState } from "../src/state.js";
import { Hive, routeCommand } from "../src/hive.js";
import { runSelfTests } from "../src/selftests.js";

function freshHive() {
  return new Hive(defaultState());
}

test("guardrails: all seven are on and cannot be weakened", () => {
  assert.equal(checkGuardrails().ok, true);
  assert.equal(checkGuardrails({ ...GUARDRAILS, noPayment: false }).ok, false);
  assert.throws(() => assertGuardrails({ ...GUARDRAILS, freeOnly: false }), /Guardrail violation/);
});

test("routing: commands go to the right module", () => {
  assert.equal(routeCommand("run this code"), "Code Sandbox");
  assert.equal(routeCommand("search the web for cats"), "Web & Media");
  assert.equal(routeCommand("check my calendar"), "Connectors");
  assert.equal(routeCommand("evolve yourself"), "Evolution Engine");
  assert.equal(routeCommand("hello"), "Hive Core");
});

test("commands: give, finish, and return to waiting", () => {
  const hive = freshHive();
  const cmd = hive.giveCommand("hello hive");
  assert.equal(cmd.status, "working");
  assert.equal(hive.state.status, "working");
  assert.equal(hive.state.stats.commandsReceived, 1);
  hive.finishCommand(cmd.id, "done");
  assert.equal(hive.state.status, "waiting");
  assert.equal(hive.state.stats.commandsCompleted, 1);
  assert.equal(hive.state.operations.length >= 3, true);
});

test("pause: queues commands, resume drains them", () => {
  const hive = freshHive();
  hive.pause();
  assert.equal(hive.state.status, "paused");
  const cmd = hive.giveCommand("do this later");
  assert.equal(cmd.status, "queued");
  hive.resume();
  assert.equal(cmd.status, "working");
  hive.finishCommand(cmd.id, "done");
  assert.equal(hive.state.status, "waiting");
});

test("self-tests: 17/17 pass on a fresh state", () => {
  const result = runSelfTests(defaultState());
  assert.equal(result.total, 17);
  assert.deepEqual(result.failures, []);
  assert.equal(result.passed, 17);
});

test("self-tests: run on a clone, real queue untouched", () => {
  const hive = freshHive();
  const before = hive.state.commands.length;
  const result = hive.selfTest();
  assert.equal(result.passed, 17);
  assert.equal(hive.state.commands.length, before);
  assert.equal(hive.state.stats.selfTestsRun, 1);
});

test("evolve: generation moves only when self-tests pass", () => {
  const hive = freshHive();
  const entry = hive.evolve("test evolution");
  assert.ok(entry);
  assert.equal(hive.state.generation, 2);
  assert.equal(hive.state.stats.evolutions, 1);
  assert.equal(hive.state.evolution.length, 2);
});

test("state: default state matches the live Hive", () => {
  const state = defaultState();
  assert.equal(state.version, 1);
  assert.equal(state.generation, 1);
  assert.equal(state.status, "waiting");
  assert.equal(state.modules.length, 6);
  assert.equal(state.standingOrders.length, 3);
  assert.equal(cloneState(state).generation, 1);
});
