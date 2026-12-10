// Code Sandbox — runs JavaScript in a time-boxed vm context.
// What code gets: console.log (captured) and the language itself.
// What code does not get: require, process, fetch, files, or the network.
// This is best-effort isolation for local, operator-run code — not a
// security boundary for untrusted third-party code.

import vm from "node:vm";

// Runs `code` and returns { ok, result, output } or { ok, error, output }.
// `result` is JSON-safe when possible; functions and symbols come back null.
export function runCode(code, { timeoutMs = 1000 } = {}) {
  if (typeof code !== "string" || !code.trim()) {
    return { ok: false, error: "Nothing to run — the code was empty.", output: [] };
  }
  const logs = [];
  const sandbox = {
    console: Object.freeze({
      log: (...args) => logs.push(args.map((a) => String(a)).join(" ")),
      error: (...args) => logs.push(args.map((a) => String(a)).join(" ")),
    }),
  };
  const context = vm.createContext(Object.freeze(sandbox));
  try {
    const result = vm.runInContext(`'use strict';\n${code}`, context, { timeout: timeoutMs });
    let safe = result === undefined ? null : result;
    try {
      safe = JSON.parse(JSON.stringify(safe));
    } catch {
      safe = String(safe);
    }
    return { ok: true, result: safe, output: logs };
  } catch (err) {
    const message = String((err && err.message) || err);
    return { ok: false, error: /timed out/i.test(message) ? "Timed out — the code ran longer than the limit." : message, output: logs };
  }
}
