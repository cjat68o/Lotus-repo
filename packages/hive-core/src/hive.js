// Hive — the operational core. It holds the command queue, runs commands
// in the open, keeps the operations log, enforces the guardrails, and
// evolves under Rule #1. Everything it does is recorded, so the operator
// can see exactly what happened and why.

import { assertGuardrails } from "./guardrails.js";
import { cloneState } from "./state.js";
import { runSelfTests } from "./selftests.js";

let counter = 0;
function nextId(prefix) {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}`;
}

// Keyword routing: a command goes to the module best suited to carry it out.
const ROUTES = [
  { match: /\b(code|run|script|test|debug|build)\b/i, module: "Code Sandbox" },
  { match: /\b(search|web|browse|find|look up|picture|image|video)\b/i, module: "Web & Media" },
  { match: /\b(mail|email|calendar|task|spotify|instagram|facebook|message|drive|doc)\b/i, module: "Connectors" },
  { match: /\b(evolve|learn|improve|lesson|voice|personality)\b/i, module: "Evolution Engine" },
];

export function routeCommand(text) {
  for (const route of ROUTES) {
    if (route.match.test(text)) return route.module;
  }
  return "Hive Core";
}

export class Hive {
  constructor(state, { onSave = null } = {}) {
    assertGuardrails(state.guardrails);
    this.state = state;
    this.onSave = onSave;
  }

  save() {
    if (this.onSave) this.onSave(this.state);
    return this.state;
  }

  log(kind, title, detail = "") {
    const entry = { id: nextId("op"), at: new Date().toISOString(), kind, title, detail };
    this.state.operations.push(entry);
    return entry;
  }

  // Give The Hive a command. While paused it is queued, not run.
  giveCommand(text) {
    const command = {
      id: nextId("cmd"),
      at: new Date().toISOString(),
      text: String(text).trim(),
      module: routeCommand(text),
      status: this.state.status === "paused" ? "queued" : "working",
      result: null,
    };
    if (!command.text) throw new Error("A command needs some text.");
    this.state.commands.push(command);
    this.state.stats.commandsReceived += 1;
    if (command.status === "working") {
      this.state.status = "working";
      this.log("command", `Command received: ${command.text}`, `Routed to ${command.module}.`);
    } else {
      this.log("command", `Command queued while paused: ${command.text}`, `Routed to ${command.module}. It runs when The Hive resumes.`);
    }
    return this.save(), command;
  }

  // Mark a working command done (or failed) with a plain result line.
  finishCommand(id, result, ok = true) {
    const command = this.state.commands.find((c) => c.id === id);
    if (!command) throw new Error(`No command with id ${id}.`);
    command.status = ok ? "done" : "failed";
    command.result = String(result);
    this.state.stats.commandsCompleted += ok ? 1 : 0;
    this.log(ok ? "command" : "error", `Command ${ok ? "done" : "failed"}: ${command.text}`, String(result));
    if (!this.state.commands.some((c) => c.status === "working" || c.status === "queued")) {
      this.state.status = "waiting";
    }
    return this.save(), command;
  }

  pause() {
    this.state.status = "paused";
    this.log("system", "The Hive paused", "New commands queue up instead of running.");
    return this.save(), this.state.status;
  }

  resume() {
    this.state.status = "waiting";
    const queued = this.state.commands.filter((c) => c.status === "queued");
    for (const command of queued) command.status = "working";
    if (queued.length > 0) this.state.status = "working";
    this.log("system", "The Hive resumed", queued.length > 0 ? `${queued.length} queued command(s) now working.` : "Nothing was queued.");
    return this.save(), this.state.status;
  }

  // Self-tests always run on a clone, so the real command queue is untouched.
  selfTest() {
    const clone = cloneState(this.state);
    const result = runSelfTests(clone);
    this.state.lastSelfTest = { at: new Date().toISOString(), ...result };
    this.state.stats.selfTestsRun += 1;
    this.log("self-test", `Self-tests ${result.passed}/${result.total} passed`, result.failures.length === 0 ? "The Hive tested its own operational code on a clone; the real command queue was untouched." : result.failures.map((f) => `${f.name}: ${f.error}`).join(" | "));
    return this.save(), this.state.lastSelfTest;
  }

  // One evolution step under Rule #1: self-test first, then learn.
  evolve(detail = "Learned from the last answers and peer models; routing and voice nudged.") {
    const test = this.selfTest();
    if (test.passed !== test.total) {
      this.log("evolution", "Evolution held back", "Self-tests did not all pass, so nothing was changed.");
      return this.save(), null;
    }
    this.state.generation += 1;
    this.state.stats.evolutions += 1;
    const entry = { id: nextId("evo"), at: new Date().toISOString(), title: `Evolved to generation ${this.state.generation}`, detail };
    this.state.evolution.push(entry);
    this.log("evolution", entry.title, detail);
    return this.save(), entry;
  }
}
