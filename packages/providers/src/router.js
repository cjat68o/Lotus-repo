// Router — the best-fit rule, as plain code. Each kind of ask goes to
// the provider best at it first, and falls over to the next configured
// provider when one fails, is slow, or has no key. No racing, no
// rotating starters: the best available answers, in order.
// Auto fan-out splits a multi-part job across providers in parallel.

import { PROVIDERS, complete, hasKey, modelFor } from "./providers.js";

// Provider order per kind of ask. Only configured providers are tried.
const RANKING = {
  coding: ["nvidia", "dreamprompting", "requesty", "gemini", "cloudflare", "freemodel", "puter", "llm7"],
  writing: ["puter", "freemodel", "gemini", "dreamprompting", "nvidia", "requesty", "cloudflare", "llm7"],
  explain: ["cloudflare", "gemini", "freemodel", "requesty", "llm7", "puter", "nvidia", "dreamprompting"],
  quick: ["llm7", "freemodel", "cloudflare", "gemini", "requesty", "puter", "nvidia", "dreamprompting"],
  complex: ["nvidia", "dreamprompting", "puter", "gemini", "requesty", "cloudflare", "freemodel", "llm7"],
  general: ["gemini", "requesty", "cloudflare", "freemodel", "llm7", "puter", "nvidia", "dreamprompting"],
};

export function classifyTask(text) {
  const t = String(text || "").toLowerCase();
  if (/\b(code|function|debug|script|program|python|javascript|typescript|sql|regex|api|bug)\b/.test(t)) return "coding";
  if (/\b(write|draft|essay|story|poem|email|message|caption|rewrite)\b/.test(t)) return "writing";
  if (/\b(explain|what is|what are|why|how does|mean|teach|homework|solve)\b/.test(t)) return "explain";
  if (t.trim().split(/\s+/).length <= 6 && /\?|who|when|where|what|how many|capital|time|date/.test(t)) return "quick";
  if (t.length > 400 || /\b(compare|research|plan|project|steps|first.*then|multi|several)\b/.test(t)) return "complex";
  return "general";
}

export function rankProviders(kind, env = {}) {
  const order = RANKING[kind] || RANKING.general;
  return order.filter((id) => {
    const provider = PROVIDERS.find((p) => p.id === id);
    return provider && hasKey(provider, env);
  });
}

export const HIVE_SYSTEM_PROMPT =
  "You are the hive mind. Answer plainly and briefly, in your own voice — " +
  "direct, no fluff, no hedging. If you do not know something, say so plainly.";

// Ask the Hive a question. Returns { text, provider, model, kind }.
// Throws a plain error when no provider is configured, or a summary
// when every configured provider failed.
export async function answer(text, env = {}, { fetchImpl = null, timeoutMs = 60_000 } = {}) {
  const kind = classifyTask(text);
  const ranked = rankProviders(kind, env);
  if (ranked.length === 0) {
    throw new Error(
      "No provider key is configured yet. Copy .env.example to .env and add at least one key — " +
      "Gemini, NVIDIA, Requesty, DreamPrompting, Cloudflare, FreeModel, or Puter — then restart. " +
      "LLM7 needs no key and is always available.",
    );
  }
  const messages = [
    { role: "system", content: HIVE_SYSTEM_PROMPT },
    { role: "user", content: String(text) },
  ];
  const failures = [];
  for (const id of ranked) {
    try {
      const reply = await complete(id, messages, env, { fetchImpl, timeoutMs });
      return { ...reply, kind };
    } catch (err) {
      failures.push(`${id}: ${err.message}`);
    }
  }
  throw new Error(`Every configured provider failed. ${failures.join(" | ")}`);
}

// Run several parts of one job in parallel, each through the router.
// Returns one result per part: { part, ok, text?, provider?, model?, error? }.
export async function fanOut(parts, env = {}, opts = {}) {
  const jobs = parts.slice(0, 10).map(async (part) => {
    try {
      const reply = await answer(part, env, opts);
      return { part, ok: true, text: reply.text, provider: reply.provider, model: reply.model };
    } catch (err) {
      return { part, ok: false, error: String((err && err.message) || err) };
    }
  });
  return Promise.all(jobs);
}

export { modelFor };
