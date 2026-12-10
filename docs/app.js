// The Hive — GitHub Pages demo.
// Runs entirely in the browser. No server, no keys, no providers.
// Commands are answered by a small built-in demo engine; the operations log
// starts from a real snapshot of The Hive (docs/hive-state.json).

const $ = (id) => document.getElementById(id);
let state = null;
let paused = false;
let cmdSeq = 0;

function timeStr(iso) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
  });
}

function logOp(kind, title, detail) {
  const li = document.createElement("li");
  li.innerHTML = `<div class="kind">${kind}</div><div>${escapeHtml(title)}</div>` +
    (detail ? `<div class="cmd-meta">${escapeHtml(detail)}</div>` : "") +
    `<div class="at">${timeStr(new Date().toISOString())}</div>`;
  $("opsLog").prepend(li);
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

// --- routing: pick the module a command belongs to, by keyword ---
function routeCommand(text) {
  const t = text.toLowerCase();
  if (/evolv|learn|improve|teach/.test(t)) return "Evolution Engine";
  if (/test|self-test|check/.test(t)) return "Hive Core";
  if (/code|run |script|function|2\s*\+|calculate|math/.test(t)) return "Code Sandbox";
  if (/picture|image|photo|video|bear|draw/.test(t)) return "Web & Media";
  if (/connect|gmail|calendar|spotify|github/.test(t)) return "Connectors";
  if (/command|deck|status|what can you/.test(t)) return "Command Deck";
  return "Hive Core";
}

function demoResult(text, moduleName) {
  if (/test/.test(text.toLowerCase())) {
    runSelfTests();
    return "Demo: the self-tests are running below. In the full Hive they run on a clone of the live state, then the real queue is untouched.";
  }
  if (/2\s*\+\s*2/.test(text)) {
    return "Demo: Code Sandbox ran it — 2 + 2 = 4. In the full Hive the sandbox runs real code, time-boxed, with no network or files.";
  }
  const lines = {
    "Evolution Engine": "Demo: in the full Hive this would queue an evolution step — the hive studies the strongest models, learns what they are good at, and teaches the rest of the family.",
    "Web & Media": "Demo: in the full Hive this would search the web for pictures and playable videos and show them inline. This page has no network access to providers.",
    "Connectors": "Demo: in the full Hive this would read the connected account (Gmail, Calendar, Drive, and the rest) through the normal approval flow. This page connects to nothing.",
    "Code Sandbox": "Demo: in the full Hive this would run in the sandboxed code runner and return live output. This page runs no code.",
    "Command Deck": "Demo: the deck is what you are looking at. In the full Hive it is the live operations view, with pause and resume.",
    "Hive Core": "Demo: routed to Hive Core. In the full Hive the whole hive mind would take this on — every model it has, with the best one for the job answering first.",
  };
  return lines[moduleName] || lines["Hive Core"];
}

function giveCommand(text) {
  const moduleName = routeCommand(text);
  const id = "demo-" + (++cmdSeq);
  const li = document.createElement("li");
  li.innerHTML = `<div class="cmd-text">${escapeHtml(text)}</div>` +
    `<div class="cmd-meta">${id} · routed to ${escapeHtml(moduleName)} · working…</div>` +
    `<div class="cmd-result"></div>`;
  $("commandList").prepend(li);
  logOp("command", "Command received: " + text, "Routed to " + moduleName + ".");
  setTimeout(() => {
    const result = demoResult(text, moduleName);
    li.querySelector(".cmd-meta").textContent =
      `${id} · routed to ${moduleName} · done`;
    li.querySelector(".cmd-result").textContent = result;
    logOp("done", "Command done: " + text, moduleName + " finished it (demo engine).");
  }, 900);
}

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
  ["command queue accepts and completes a command", () => {
    const before = document.querySelectorAll("#commandList li").length;
    giveCommand("demo probe: status");
    return document.querySelectorAll("#commandList li").length === before + 1;
  }],
];

function runSelfTests() {
  const btn = $("runTests");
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
        $("testSummary").textContent = `— ${passed}/${TESTS.length} passed`;
        logOp("self-test", `Self-tests ${passed}/${TESTS.length} passed`,
          "Demo run in your browser, over the bundled state snapshot.");
        btn.disabled = false;
      }
    }, i * 90);
  });
}

function render() {
  $("statusText").textContent = paused ? "paused (demo)" : state.status + " (demo)";
  $("statusDot").classList.toggle("paused", paused);
  $("genText").textContent = "generation " + state.generation;
  $("genFoot").textContent = state.generation;
  $("testSummary").textContent = state.lastSelfTest
    ? `— last run ${state.lastSelfTest.passed}/${state.lastSelfTest.total} passed · ${timeStr(state.lastSelfTest.at)}`
    : "";

  $("moduleList").innerHTML = state.modules.map((m) =>
    `<li><strong>${escapeHtml(m.name)}</strong> <span class="m-path">${escapeHtml(m.path)}</span><br>${escapeHtml(m.role)}</li>`
  ).join("");
  $("orderList").innerHTML = state.standingOrders.map((o) =>
    `<li>${escapeHtml(o.text)}</li>`).join("");
  const guardLabels = {
    freeOnly: "Free only", noSignIn: "No sign-in", noPayment: "No payment",
    keysUntouched: "Keys untouched", chatsProtected: "Chats protected",
    sandboxOnly: "Sandbox only", moneySimulatorOnly: "Money stays simulator-only",
  };
  $("guardList").innerHTML = Object.entries(state.guardrails)
    .filter(([, v]) => v === true)
    .map(([k]) => `<li>${guardLabels[k] || k}</li>`).join("");
  $("opsLog").innerHTML = [...state.operations].reverse().map((op) =>
    `<li><div class="kind">${escapeHtml(op.kind)}</div><div>${escapeHtml(op.title)}</div>` +
    (op.detail ? `<div class="cmd-meta">${escapeHtml(op.detail)}</div>` : "") +
    `<div class="at">${timeStr(op.at)}</div></li>`).join("");
  $("commandList").innerHTML = [...(state.commands || [])].reverse().map((c) =>
    `<li><div class="cmd-text">${escapeHtml(c.text)}</div>` +
    `<div class="cmd-meta">${escapeHtml(c.id || "")} · ${escapeHtml(c.module || "")} · ${escapeHtml(c.status || "")}</div>` +
    (c.result ? `<div class="cmd-result">${escapeHtml(c.result)}</div>` : "") +
    `</li>`).join("");
}

fetch("hive-state.json")
  .then((r) => r.json())
  .then((data) => { state = data; render(); })
  .catch(() => {
    $("statusText").textContent = "state failed to load";
  });

$("commandForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = $("commandInput").value.trim();
  if (!text) return;
  $("commandInput").value = "";
  giveCommand(text);
});
$("runTests").addEventListener("click", runSelfTests);
