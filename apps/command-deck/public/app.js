// Command deck client — fetches Hive state, renders it, sends commands.
const $ = (id) => document.getElementById(id);

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function time(iso) {
  return new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

async function api(path, options) {
  const res = await fetch(path, { ...options, headers: { "content-type": "application/json" } });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || "Request failed.");
  return data;
}

async function refresh() {
  const { hive } = await api("/api/hive");
  $("status-pill").textContent = hive.status;
  $("generation").textContent = hive.generation;

  const commands = $("commands");
  commands.innerHTML = hive.commands.length === 0
    ? `<li class="empty">No commands yet. Give The Hive its first order above.</li>`
    : hive.commands.slice(-5).reverse().map((c) => `
        <li><strong>${esc(c.text)}</strong>
          <span class="meta">${esc(c.module)} · ${esc(c.status)} · ${time(c.at)}</span>
          ${c.result ? `<span class="role">${esc(c.result)}</span>` : ""}
        </li>`).join("");

  const ops = $("ops");
  ops.innerHTML = hive.operations.slice(-6).reverse().map((o) => `
    <li><strong>${esc(o.title)}</strong>
      <span class="meta">${esc(o.kind)} · ${time(o.at)}</span>
      ${o.detail ? `<span class="role">${esc(o.detail)}</span>` : ""}
    </li>`).join("");

  $("module-list").innerHTML = hive.modules.map((m) => `
    <li><strong>${esc(m.name)}</strong> <span class="meta">${esc(m.status)}</span>
      <span class="role">${esc(m.role)}</span>
    </li>`).join("");

  $("order-list").innerHTML = hive.standingOrders.map((o) => `
    <li>${esc(o.text)}<span class="meta">Standing order · ${time(o.at)}</span></li>`).join("");

  $("evo-list").innerHTML = hive.evolution.slice(-5).reverse().map((e) => `
    <li><strong>${esc(e.title)}</strong>
      <span class="meta">${time(e.at)}</span>
      <span class="role">${esc(e.detail)}</span>
    </li>`).join("");

  const last = hive.lastSelfTest;
  $("selftest-result").textContent = last
    ? `Self-tests ${last.passed}/${last.total} passed · ${time(last.at)}${last.failures.length ? ` — ${last.failures.map((f) => f.name).join("; ")}` : ""}`
    : "Not run yet this session.";

  const { connectors } = await api("/api/connectors");
  $("connector-list").innerHTML = connectors.map((c) => `
    <li><strong>${esc(c.name)}</strong>
      <span class="meta">${c.enabled ? "Connected" : "Not connected"} — ${esc(c.what)}</span>
    </li>`).join("");
}

// Control commands are handled by The Hive itself; everything else is a
// question for the models, answered through the best configured provider.
const CONTROL_WORDS = /\b(evolve|self-test|pause|resume|run (this )?code|search|picture|video|mail|calendar|task|spotify|instagram)\b/i;

$("command-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = $("command-input");
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  try {
    const { command } = await api("/api/command", { method: "POST", body: JSON.stringify({ text }) });
    let result = `Routed to ${command.module} and carried out.`;
    if (!CONTROL_WORDS.test(text)) {
      // Ask the models. If no provider is configured, /api/chat says so
      // plainly and the command still completes with that line.
      const chat = await api("/api/chat", { method: "POST", body: JSON.stringify({ text }) }).catch((err) => ({ ok: false, error: err.message }));
      result = chat.ok
        ? `${chat.reply.text}\n— answered by ${chat.reply.model} via ${chat.reply.provider}`
        : chat.error;
    }
    await api(`/api/command/${encodeURIComponent(command.id)}/complete`, {
      method: "POST",
      body: JSON.stringify({ result }),
    });
  } catch (err) {
    alert(err.message);
  }
  refresh();
});

$("pause-btn").addEventListener("click", async () => { await api("/api/pause", { method: "POST" }); refresh(); });
$("resume-btn").addEventListener("click", async () => { await api("/api/resume", { method: "POST" }); refresh(); });
$("evolve-btn").addEventListener("click", async () => { await api("/api/evolve", { method: "POST" }); refresh(); });
$("selftest-btn").addEventListener("click", async () => {
  $("selftest-result").textContent = "Running…";
  await api("/api/self-test", { method: "POST" });
  refresh();
});
$("run-btn").addEventListener("click", async () => {
  const out = $("run-output");
  out.textContent = "Running…";
  try {
    const { run } = await api("/api/run", { method: "POST", body: JSON.stringify({ code: $("code-input").value }) });
    out.textContent = run.ok
      ? [...run.output, `=> ${JSON.stringify(run.result)}`].join("\n") || "=> null"
      : `Error: ${run.error}${run.output.length ? `\n${run.output.join("\n")}` : ""}`;
  } catch (err) {
    out.textContent = `Error: ${err.message}`;
  }
});

refresh().catch((err) => {
  document.querySelector("main").insertAdjacentHTML("afterbegin", `<p class="card">Could not reach The Hive: ${esc(err.message)}</p>`);
});
