// Tests for the Evolution Engine (Rule #1).
import test from "node:test";
import assert from "node:assert/strict";
import { defaultState } from "../../hive-core/src/state.js";
import { Hive } from "../../hive-core/src/hive.js";
import { EvolutionEngine } from "../src/evolution.js";

test("tick: self-tests first, then one lesson, generation moves", () => {
  const hive = new Hive(defaultState());
  const engine = new EvolutionEngine(hive);
  const entry = engine.tick();
  assert.ok(entry);
  assert.equal(hive.state.generation, 2);
  assert.equal(hive.state.stats.selfTestsRun, 1);
  assert.match(entry.detail, /^\[/);
});

test("tick: rotates through lessons instead of repeating one", () => {
  const hive = new Hive(defaultState());
  const engine = new EvolutionEngine(hive);
  const first = engine.tick();
  const second = engine.tick();
  assert.notEqual(first.detail, second.detail);
});

test("evolveNow: runs one step on demand", () => {
  const hive = new Hive(defaultState());
  const engine = new EvolutionEngine(hive);
  assert.ok(engine.evolveNow());
  assert.equal(hive.state.generation, 2);
});
