// Command Deck server — The Hive's web UI and API.
// Zero dependencies: Node's built-in http server only.
// Serves the deck UI from public/ and a small JSON API:
//
//   GET  /api/hive         full Hive state (status, queue, log, orders, tests)
//   POST /api/command      { text } — give The Hive a command
//   POST /api/command/:id/complete { result, ok } — finish a working command
//   POST /api/pause       pause The Hive (new commands queue up)
//   POST /api/resume      resume and drain the queue
//   POST /api/self-test   run the 17 self-tests on a clone
//   POST /api/evolve      one evolution step right now
//   POST /api/run         { code } — run code in the sandbox
//   GET  /api/media       ?q=topic&type=pictures|videos — Commons media
//   GET  /api/providers   providers and whether each is configured (never keys)
//   GET  /api/models      model families, members, and daily-life strengths
//   POST /api/chat        { text } — ask the Hive; answers through the best
//                         configured provider, falling over on failure
//   GET  /api/connectors/:id/read  read a connected service, if it is wired
//
// API keys come only from the environment or a local .env file at the repo
// root (copy .env.example to .env). No key is ever stored in the repo,
// logged, or returned by any endpoint.
//
// State lives in data/hive-state.json next to this file and survives
// restarts. No auth: run it on your own machine or phone, for yourself.

import http from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { defaultState, loadState, saveState } from "../../packages/hive-core/src/state.js";
import { Hive } from "../../packages/hive-core/src/hive.js";
import { EvolutionEngine } from "../../packages/evolution/src/evolution.js";
import { runCode } from "../../packages/sandbox/src/sandbox.js";
import { findPictures, findVideos } from "../../packages/web-media/src/web-media.js";
import { listConnectors, setEnabled, check, readConnector } from "../../packages/connectors/src/connectors.js";
import { listProviders, complete } from "../../packages/providers/src/providers.js";
import { families } from "../../packages/providers/src/catalog.js";
import { answer } from "../../packages/providers/src/router.js";

const ROOT = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.HIVE_PORT || 8787);
const STATE_PATH = process.env.HIVE_STATE_PATH || join(ROOT, "data", "hive-state.json");
const EVOLUTION_ON = (process.env.HIVE_EVOLUTION || "on").toLowerCase() !== "off";

// Load a local .env file at the repo root, if one exists. Process
// environment wins over .env. The file itself is never committed —
// .gitignore excludes it — and no value from it is ever returned.
function loadDotEnv() {
  const env = {};
  const envFile = join(ROOT, "..", "..", ".env");
  if (!existsSync(envFile)) return env;
  for (const line of readFileSync(envFile, "utf8").split("\n")) {
    const clean = line.trim();
    if (!clean || clean.startsWith("#")) continue;
    const eq = clean.indexOf("=");
    if (eq === -1) continue;
    const key = clean.slice(0, eq).trim();
    let value = clean.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (key) env[key] = value;
  }
  return env;
}

const ENV = { ...loadDotEnv(), ...process.env };

const hive = new Hive(loadState(STATE_PATH), { onSave: (state) => saveState(STATE_PATH, state) });
const evolution = new EvolutionEngine(hive);
if (EVOLUTION_ON) evolution.start();

const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png" };

function send(res, status, body, type = "application/json") {
  const data = Buffer.isBuffer(body) ? body : (typeof body === "string" ? body : JSON.stringify(body));
  res.writeHead(status, { "content-type": `${type}; charset=utf-8` });
  res.end(data);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
      if (data.length > 1_000_000) reject(new Error("Body too large."));
    });
    req.on("end", () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        reject(new Error("Body was not valid JSON."));
      }
    });
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const { pathname } = url;

    if (req.method === "GET" && pathname === "/api/hive") {
      return send(res, 200, { ok: true, hive: hive.state });
    }
    if (req.method === "GET" && pathname === "/api/connectors") {
      return send(res, 200, { ok: true, connectors: listConnectors(hive.state.connectors || {}) });
    }
    if (req.method === "GET" && pathname === "/api/providers") {
      return send(res, 200, { ok: true, providers: listProviders(ENV) });
    }
    if (req.method === "GET" && pathname === "/api/models") {
      return send(res, 200, { ok: true, families: families() });
    }
    const readMatch = pathname.match(/^\/api\/connectors\/([^/]+)\/read$/);
    if (req.method === "GET" && readMatch) {
      const result = await readConnector(decodeURIComponent(readMatch[1]), hive.state.connectors || {}, ENV);
      return send(res, 200, { ok: true, ...result });
    }
    if (req.method === "POST" && pathname === "/api/chat") {
      const { text, provider, model } = await readBody(req);
      if (!text || !String(text).trim()) return send(res, 400, { ok: false, error: "A question needs some text." });
      try {
        const reply = provider
          ? await complete(provider, [
              { role: "system", content: "You are the hive mind. Answer plainly and briefly, in your own voice." },
              { role: "user", content: String(text) },
            ], model ? { ...ENV, [`HIVE_MODEL_${String(provider).toUpperCase()}`]: String(model) } : ENV)
          : await answer(String(text), ENV);
        return send(res, 200, { ok: true, reply });
      } catch (err) {
        // Plain answer, not a crash: the deck shows this line as-is.
        return send(res, 200, { ok: false, error: String((err && err.message) || err) });
      }
    }
    if (req.method === "POST" && pathname === "/api/command") {
      const { text } = await readBody(req);
      const command = hive.giveCommand(text);
      return send(res, 200, { ok: true, command });
    }
    const completeMatch = pathname.match(/^\/api\/command\/([^/]+)\/complete$/);
    if (req.method === "POST" && completeMatch) {
      const { result, ok = true } = await readBody(req);
      const command = hive.finishCommand(decodeURIComponent(completeMatch[1]), result ?? "", ok);
      return send(res, 200, { ok: true, command });
    }
    if (req.method === "POST" && pathname === "/api/pause") {
      return send(res, 200, { ok: true, status: hive.pause() });
    }
    if (req.method === "POST" && pathname === "/api/resume") {
      return send(res, 200, { ok: true, status: hive.resume() });
    }
    if (req.method === "POST" && pathname === "/api/self-test") {
      return send(res, 200, { ok: true, selfTest: hive.selfTest() });
    }
    if (req.method === "POST" && pathname === "/api/evolve") {
      const entry = evolution.evolveNow();
      return send(res, 200, { ok: true, evolution: entry, generation: hive.state.generation });
    }
    if (req.method === "POST" && pathname === "/api/run") {
      const { code } = await readBody(req);
      return send(res, 200, { ok: true, run: runCode(code) });
    }
    if (req.method === "GET" && pathname === "/api/media") {
      const q = url.searchParams.get("q") || "";
      const type = url.searchParams.get("type") || "pictures";
      if (!q.trim()) return send(res, 400, { ok: false, error: "Add ?q=topic to search." });
      const items = type === "videos" ? await findVideos(q) : await findPictures(q);
      return send(res, 200, { ok: true, type, items });
    }
    if (req.method === "POST" && pathname === "/api/connectors") {
      const { id, enabled } = await readBody(req);
      hive.state.connectors = setEnabled(hive.state.connectors || {}, id, enabled);
      hive.save();
      return send(res, 200, { ok: true, connector: check(id, hive.state.connectors) });
    }

    // Static files from public/ — the deck UI. Only that directory is served.
    if (req.method === "GET") {
      const rel = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
      const file = join(ROOT, "public", rel);
      if (!file.startsWith(join(ROOT, "public")) || !existsSync(file)) {
        return send(res, 404, { ok: false, error: "Not found." });
      }
      return send(res, 200, readFileSync(file), MIME[extname(file)] || "application/octet-stream");
    }
    return send(res, 405, { ok: false, error: "Method not allowed." });
  } catch (err) {
    return send(res, 500, { ok: false, error: String((err && err.message) || err) });
  }
});

server.listen(PORT, () => {
  console.log(`The Hive command deck is running at http://localhost:${PORT}`);
  console.log(`Status: ${hive.state.status} — generation ${hive.state.generation} — evolution ${EVOLUTION_ON ? "on (every minute)" : "off"}`);
});
