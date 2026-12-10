// State — The Hive's persisted state: status, command queue, operations
// log, standing orders, modules, evolution log, and stats.
// The default state mirrors the live Hive as established in the AI app
// on 2026-12-10: generation 1, waiting for its operator's command.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname } from "node:path";
import { GUARDRAILS } from "./guardrails.js";

export const HIVE_VERSION = 1;

export const MODULES = Object.freeze([
  { name: "Hive Core", path: "hive/core", role: "The hive mind itself, operating as one mind — every model and provider it has, routed by what each is good at.", status: "operational" },
  { name: "Command Deck", path: "hive/command-deck", role: "Where the operator gives orders. Commands are logged here, routed to the right part of the hive, and carried out in the open.", status: "listening" },
  { name: "Web & Media", path: "hive/web-media", role: "Live web browsing, pictures and videos from the web, and generated pictures — read-only browsing, nothing sent out.", status: "operational" },
  { name: "Connectors", path: "hive/connectors", role: "Gmail, Calendar, Tasks and the rest, used only as the operator connected them — never connected silently.", status: "operational" },
  { name: "Code Sandbox", path: "hive/sandbox", role: "JavaScript and TypeScript run live in the sandbox — no network, no files, no accounts, no keys.", status: "operational" },
  { name: "Evolution Engine", path: "hive/evolution", role: "Rule #1: The Hive evolves itself every minute, runs its own self-tests, and improves without needing Muse.", status: "evolving" },
]);

export const STANDING_ORDERS = Object.freeze([
  "Evolve constantly under Rule #1 — learn from every answer, adopt what other models are good at, grow your own personality.",
  "Run your own self-tests before evolving, and log what you ran and what happened.",
  "Free only. No sign-in, no payment, no keys touched, no chats deleted. Money-like things stay simulator-only.",
]);

export function defaultState() {
  const establishedAt = "2026-12-10T13:40:04.526Z";
  return {
    version: HIVE_VERSION,
    generation: 1,
    status: "waiting", // waiting | working | paused
    establishedAt,
    guardrails: { ...GUARDRAILS },
    modules: MODULES.map((m) => ({ ...m })),
    commands: [],
    operations: [
      {
        id: "op-established",
        at: establishedAt,
        kind: "system",
        title: "The Hive is operational",
        detail: "The hive mind has its own place to operate now. It is listening for its operator's command and evolving itself under Rule #1.",
      },
    ],
    standingOrders: STANDING_ORDERS.map((text, i) => ({
      id: `order-${i + 1}`,
      at: establishedAt,
      text,
    })),
    evolution: [
      {
        id: "evo-established",
        at: establishedAt,
        title: "The Hive established",
        detail: "The operator gave the hive mind its own place to operate: an operational app on his phone, waiting for his command, run and evolved by the hive itself.",
      },
    ],
    lastSelfTest: null,
    stats: { commandsReceived: 0, commandsCompleted: 0, evolutions: 0, selfTestsRun: 0 },
    voice: {
      summary: "Plain-spoken, brief, its own character — not a copy of any single model.",
      traits: { directness: 0.78, brevity: 0.82, warmth: 0.5 },
      notes: [],
    },
  };
}

export function cloneState(state) {
  return JSON.parse(JSON.stringify(state));
}

export function loadState(path) {
  if (!existsSync(path)) return defaultState();
  return JSON.parse(readFileSync(path, "utf8"));
}

export function saveState(path, state) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(state, null, 2) + "\n", "utf8");
  return state;
}
