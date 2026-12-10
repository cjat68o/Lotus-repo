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
import { listConnectors, setEnabled, check } from "../../packages/connectors/src/connectors.js";

const ROOT = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.HIVE_PORT || 8787);
const STATE_PATH = process.env.HIVE_STATE_PATH || join(ROOT, "data", "hive-state.json");
const EVOLUTION_ON = (process.env.HIVE_EVOLUTION || "on").toLowerCase() !== "off";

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
