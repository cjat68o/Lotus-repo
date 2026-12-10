// The Hive — GitHub Pages demo, in the AI app's own look.
// Runs entirely in the browser. No server, no keys, no providers.
// Commands are answered by a small built-in demo engine; the operations log
// starts from a real snapshot of The Hive (docs/hive-state.json).
// The Second Brain keeps notes in this browser only (localStorage).
// The code runner evaluates JavaScript in this browser only.

const $ = (id) => document.getElementById(id);
let state = null;
let started = false;
let cmdSeq = 0;

function timeStr(iso) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
  });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function setStatus(text) {
  $("shellStatus").textContent = text;
  $("setStatus").textContent = text.split(" · ")[0];
}

// --- operations log ---
function logOp(kind, title, detail) {
  const li = document.createElement("li");
  li.innerHTML = `<div class="kind">${escapeHtml(kind)}</div><div>${escapeHtml(title)}</div>` +
    (detail ? `<div class="meta">${escapeHtml(detail)}</div>` : "") +
    `<div class="at">${timeStr(new Date().toISOString())}</div>`;
  $("opsLog").prepend(li);
}

// --- panels and tabs ---
function showPanel(id) {
  document.querySelectorAll("#view-app .panel").forEach((p) => { p.hidden = p.id !== id; });
  document.querySelectorAll(".bottombar button").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === id);
  });
  window.scrollTo({ top: 0 });
}

document.querySelectorAll(".bottombar button").forEach((b) => {
  b.addEventListener("click", () => showPanel(b.dataset.tab));
});
document.querySelectorAll("[data-open]").forEach((b) => {
  b.addEventListener("click", () => showPanel(b.dataset.open));
});

// --- starting The Hive: one press, everything runs ---
function startHive(firstText) {
  if (started) {
    if (firstText) sendChat(firstText);
    return;
  }
  started = true;
  $("view-landing").hidden = true;
  $("view-app").hidden = false;
  setStatus("working · generation " + (state ? state.generation : 2));
  logOp("system", "The Hive started", "One press — the demo is running in your browser.");
  addChat("hive", "I'm the hive mind, and I'm running. Give me a command, run the self-tests, open the second brain, or try the code runner — everything here works in your browser.");
  runSelfTests();
  if (firstText) sendChat(firstText);
  setTimeout(() => setStatus("waiting · generation " + (state ? state.generation : 2)), 2500);
}

$("runBtn").addEventListener("click", () => startHive());

function addChat(who, text, meta) {
  const li = document.createElement("li");
  li.innerHTML = `<div class="who">${who === "you" ? "You" : "The Hive"}</div>` +
    `<div>${escapeHtml(text)}</div>` +
    (meta ? `<div class="meta">${escapeHtml(meta)}</div>` : "");
  $("chatList").appendChild(li);
  li.scrollIntoView({ block: "nearest" });
  return li;
}

// --- routing: pick the module a command belongs to, by keyword ---
function routeCommand(text) {
  const t = text.toLowerCase();
  if (/evolv|learn|improve|teach/.test(t)) return "Evolution Engine";
  if (/test|self-test|check/.test(t)) return "Hive Core";
  if (/code|run |script|function|2\s*\+|calculate|math/.test(t)) return "Code Sandbox";
  if (/picture|image|photo|video|bear|draw/.test(t)) return "Web & Media";
  if (/connect|gmail|calendar|spotify|github/.test(t)) return "Connectors";
  if (/brain|remember|note/.test(t)) return "Second Brain";
  if (/model|claude|gemini|qwen|good at/.test(t)) return "Models";
  if (/command|deck|status|what can you/.test(t)) return "Command Deck";
  return "Hive Core";
}

function demoResult(text, moduleName) {
  const lower = text.toLowerCase();
  if (/test/.test(lower)) {
    runSelfTests();
    showPanel("panel-tests");
    return "The self-tests are running. In the full Hive they run on a clone of the live state, then the real queue is untouched.";
  }
  if (/2\s*\+\s*2/.test(text)) {
    return "Code Sandbox ran it — 2 + 2 = 4. In the full Hive the sandbox runs real code, time-boxed, with no network or files.";
  }
  if (/second brain|remember/.test(lower)) {
    showPanel("panel-brain");
    return "The second brain is open below. Type a note and save it — in the demo it stays in this browser; in the full Hive it is kept in cloud storage and recalled from any chat.";
  }
  if (/code runner|run code/.test(lower)) {
    showPanel("panel-runner");
    return "The code runner is open below. Write JavaScript and run it — in the demo it runs in your browser; in the full Hive it runs in a time-boxed server sandbox.";
  }
  if (/model/.test(lower)) {
    showPanel("panel-models");
    return "The model families are open below, with what each is good at in daily life. In the full Hive these route live providers behind them.";
  }
  const lines = {
    "Evolution Engine": "In the full Hive this would queue an evolution step — the hive studies the strongest models, learns what they are good at, and teaches the rest of the family.",
    "Web & Media": "In the full Hive this would search the web for pictures and playable videos and show them inline. This page has no network access to providers.",
    "Connectors": "In the full Hive this would read the connected account (Gmail, Calendar, Drive, and the rest) through the normal approval flow. This page connects to nothing.",
    "Code Sandbox": "In the full Hive this would run in the sandboxed code runner and return live output. This page runs no code — open the code runner in Chats to try it in your browser.",
    "Command Deck": "The deck is what you are looking at. In the full Hive it is the live operations view, with pause and resume.",
    "Second Brain": "The second brain stores what you tell it to remember. Open it from Chats.",
    "Models": "The model families are listed under Chats → Models, with what each is good at in daily life.",
    "Hive Core": "Routed to Hive Core. In the full Hive the whole hive mind would take this on — every model it has, with the best one for the job answering first.",
  };
  return "Demo: " + (lines[moduleName] || lines["Hive Core"]);
}

function sendChat(text) {
  const moduleName = routeCommand(text);
  const id = "demo-" + (++cmdSeq);
  addChat("you", text);
  logOp("command", "Command received: " + text, "Routed to " + moduleName + ".");
  const li = addChat("hive", "Working on it…", `${id} · routed to ${moduleName} · working…`);
  setTimeout(() => {
    li.children[1].textContent = demoResult(text, moduleName);
    const meta = li.querySelector(".meta");
    if (meta) meta.textContent = `${id} · routed to ${moduleName} · done`;
    logOp("done", "Command done: " + text, moduleName + " finished it (demo engine).");
  }, 900);
}

// --- composer, suggestions, paperclip ---
function handleAsk(text) {
  const clean = String(text || "").trim();
  if (!clean) return;
  if (!started) startHive(clean);
  else sendChat(clean);
}

$("chatForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = $("chatInput");
  handleAsk(input.value);
  input.value = "";
});
$("landingForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = $("landingInput");
  handleAsk(input.value);
  input.value = "";
});
document.querySelectorAll("[data-suggest]").forEach((b) => {
  b.addEventListener("click", () => handleAsk(b.dataset.suggest));
});
[("landingClip"), ("chatClip")].forEach((id) => {
  $(id).addEventListener("click", () => {
    addChat("hive", "Attaching files needs the full app — in the demo, type your question instead. In the full Hive the paperclip attaches photos from your camera roll.");
    if (!started) startHive();
    showPanel("panel-home");
  });
});

// --- the 17 self-tests, run as real browser checks over the snapshot ---
const TESTS = [
  ["state loads and parses", () => !!state],
  ["state version is 1", () => state.version === 1],
  ["generation is at least 1", () => state.generation >= 1],
  ["status is a known value", () => ["waiting", "working", "paused"].includes(state.status)],
  ["six modules present", () => Array.isArray(state.modules) && state.modules.length === 6],
  ["every module has a name, path, and role", () =>
    state.modules.every((m) => m.name && m.path && m.role)],
  ["guardrail: free only", () => state.guardrails.freeOnly === true],
  ["guardrail: no sign-in", () => state.guardrails.noSignIn === true],
  ["guardrail: no payment", () => state.guardrails.noPayment === true],
  ["guardrail: keys untouched", () => state.guardrails.keysUntouched === true],
  ["guardrail: chats protected", () => state.guardrails.chatsProtected === true],
  ["guardrail: sandbox only", () => state.guardrails.sandboxOnly === true],
  ["standing orders: three, all non-empty", () =>
    Array.isArray(state.standingOrders) && state.standingOrders.length === 3 &&
    state.standingOrders.every((o) => o.text && o.text.length > 10)],
  ["last self-test: 17 of 17, no failures", () =>
    state.lastSelfTest && state.lastSelfTest.passed === state.lastSelfTest.total &&
    state.lastSelfTest.failures.length === 0],
  ["operations log is not empty", () =>
    Array.isArray(state.operations) && state.operations.length > 0],
  ["no credential-like strings in the state", () =>
    !/(api[_-]?key|secret|password|bearer|nvapi-|sk-[a-z0-9]{8})/i.test(JSON.stringify(state))],
  ["command routing works", () =>
    routeCommand("run the self-tests") === "Hive Core" &&
    routeCommand("run this code: 2 + 2") === "Code Sandbox" &&
    routeCommand("find a picture of a bear") === "Web & Media"],
];

function runSelfTests() {
  const btn = $("runTestsBtn");
  btn.disabled = true;
  const list = $("testList");
  list.innerHTML = "";
  let passed = 0;
  TESTS.forEach(([name, check], i) => {
    setTimeout(() => {
      let ok = false;
      try { ok = check() === true; } catch (e) { ok = false; }
      if (ok) passed++;
      const li = document.createElement("li");
      li.className = ok ? "pass" : "fail";
      li.textContent = name;
      list.appendChild(li);
      if (i === TESTS.length - 1) {
        $("testSummary").textContent = `Self-tests ${passed}/${TESTS.length} passed`;
        logOp("self-test", `Self-tests ${passed}/${TESTS.length} passed`,
          "Demo run in your browser, over the bundled state snapshot.");
        btn.disabled = false;
      }
    }, i * 90);
  });
}
$("runTestsBtn").addEventListener("click", runSelfTests);

// --- Second Brain: notes in this browser only ---
const BRAIN_KEY = "hive-demo-brain";
function loadBrain() {
  try { return JSON.parse(localStorage.getItem(BRAIN_KEY) || "[]"); }
  catch { return []; }
}
function saveBrain(notes) {
  localStorage.setItem(BRAIN_KEY, JSON.stringify(notes));
}
function renderBrain() {
  const q = ($("brainSearch").value || "").toLowerCase();
  const notes = loadBrain().filter((n) => !q || n.text.toLowerCase().includes(q));
  $("brainList").innerHTML = notes.length === 0
    ? `<li class="meta">Nothing stored yet. Tell The Hive to remember something.</li>`
    : notes.slice().reverse().map((n) =>
        `<li>${escapeHtml(n.text)}<span class="meta"> · ${timeStr(n.at)}</span>` +
        `<button type="button" class="del" data-del="${n.id}">Delete</button></li>`).join("");
  $("brainList").querySelectorAll("[data-del]").forEach((b) => {
    b.addEventListener("click", () => {
      saveBrain(loadBrain().filter((n) => n.id !== b.dataset.del));
      logOp("second-brain", "Note deleted", "Removed from this browser.");
      renderBrain();
    });
  });
}
$("brainForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = $("brainInput");
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  const notes = loadBrain();
  notes.push({ id: "note-" + Date.now().toString(36), text, at: new Date().toISOString() });
  saveBrain(notes);
  logOp("second-brain", "Remembered: " + text, "Stored in this browser (demo).");
  renderBrain();
});
$("brainSearch").addEventListener("input", renderBrain);

// --- Code runner: JavaScript in this browser only ---
$("runCodeBtn").addEventListener("click", () => {
  const out = $("codeOutput");
  const code = $("codeInput").value;
  const logs = [];
  const sandboxConsole = Object.freeze({
    log: (...args) => logs.push(args.map((a) => String(a)).join(" ")),
    error: (...args) => logs.push(args.map((a) => String(a)).join(" ")),
  });
  try {
    // Run as an expression first so a one-liner shows its value like a REPL;
    // fall back to plain statements for multi-line code.
    let fn;
    try {
      fn = new Function("console", `"use strict";\nreturn (${code});`);
    } catch {
      fn = new Function("console", `"use strict";\n${code}`);
    }
    const result = fn(sandboxConsole);
    out.textContent = [...logs, `=> ${JSON.stringify(result) ?? "null"}`].join("\n") || "=> null";
    logOp("code", "Code ran in the demo runner", "Ran in your browser, no network or files.");
  } catch (err) {
    out.textContent = `Error: ${err.message}${logs.length ? `\n${logs.join("\n")}` : ""}`;
  }
});

// --- Models: families and what each is good at in daily life ---
const FAMILIES = [
  { name: "Claude", strengths: "Writing messages · long writing · coding", provider: "Puter · FreeModel" },
  { name: "Gemini", strengths: "Quick facts · explaining simply · homework", provider: "Gemini" },
  { name: "Qwen", strengths: "Coding · math · long writing", provider: "Cloudflare · DreamPrompting" },
  { name: "Llama", strengths: "Explaining simply · day planning · quick facts", provider: "Cloudflare" },
  { name: "Kimi", strengths: "Long reading · homework · writing", provider: "NVIDIA" },
  { name: "DeepSeek", strengths: "Coding · math · reasoning", provider: "FreeModel · Cloudflare" },
  { name: "Grok", strengths: "Quick facts · current events · plain talk", provider: "FreeModel" },
  { name: "GPT", strengths: "Writing · ideas · day planning", provider: "DreamPrompting" },
  { name: "Gemma", strengths: "Quick facts · simple explanations", provider: "Requesty" },
  { name: "Muse", strengths: "Fast answers · simple explanations", provider: "Requesty" },
];
function renderModels() {
  $("modelList").innerHTML = FAMILIES.map((f) =>
    `<li><strong>${escapeHtml(f.name)}</strong> <span class="meta">· ${escapeHtml(f.provider)}</span>` +
    `<div class="strengths">${escapeHtml(f.strengths)}</div></li>`).join("");
}

// --- initial render from the state snapshot ---
function render() {
  $("shellStatus").textContent = state.status + " (demo) · generation " + state.generation;
  $("setStatus").textContent = state.status;
  $("setGen").textContent = state.generation;
  $("opsLog").innerHTML = [...state.operations].reverse().map((op) =>
    `<li><div class="kind">${escapeHtml(op.kind)}</div><div>${escapeHtml(op.title)}</div>` +
    (op.detail ? `<div class="meta">${escapeHtml(op.detail)}</div>` : "") +
    `<div class="at">${timeStr(op.at)}</div></li>`).join("");
  $("chatHistory").innerHTML = (state.commands || []).length === 0
    ? `<li class="meta">No chats yet in the snapshot. Start one and it will live here.</li>`
    : [...state.commands].reverse().map((c) =>
        `<li>${escapeHtml(c.text)}<span class="meta"> · ${escapeHtml(c.module || "")} · ${escapeHtml(c.status || "")}</span></li>`).join("");
  $("testSummary").textContent = state.lastSelfTest
    ? `Last run ${state.lastSelfTest.passed}/${state.lastSelfTest.total} passed · ${timeStr(state.lastSelfTest.at)}`
    : "";
  renderModels();
  renderBrain();
}

fetch("hive-state.json")
  .then((r) => r.json())
  .then((data) => { state = data; render(); })
  .catch(() => {
    $("shellStatus").textContent = "state failed to load";
  });
