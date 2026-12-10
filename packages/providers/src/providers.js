// Providers — the AI app's providers, as plain HTTP clients.
// Every provider speaks the OpenAI chat-completions shape, except
// Cloudflare Workers AI and Puter, which have their own shapes.
// Keys come only from the environment (or the caller). No key is ever
// stored, logged, or returned by this package — listProviders reports
// only whether a key is configured, never the key itself.
//
// Model IDs default to the ones the AI app uses; every default can be
// overridden with HIVE_MODEL_<PROVIDER> in .env (for example
// HIVE_MODEL_GEMINI=gemini-2.5-flash).

export const PROVIDERS = Object.freeze([
  {
    id: "gemini",
    name: "Gemini",
    tier: "middle",
    keyEnv: "GEMINI_API_KEY",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    defaultModel: "gemini-3.5-flash",
    auth: "bearer",
  },
  {
    id: "nvidia",
    name: "NVIDIA",
    tier: "heavy",
    keyEnv: "NVIDIA_API_KEY",
    baseUrl: "https://integrate.api.nvidia.com/v1",
    defaultModel: "nvidia/nemotron-3-ultra-550b-a55b",
    auth: "bearer",
  },
  {
    id: "requesty",
    name: "Requesty",
    tier: "middle",
    keyEnv: "REQUESTY_API_KEY",
    baseUrl: "https://router.requesty.ai/v1",
    defaultModel: "nvidia/nemotron-3-ultra-550b-a55b",
    auth: "bearer",
  },
  {
    id: "dreamprompting",
    name: "DreamPrompting",
    tier: "heavy",
    keyEnv: "DREAMPROMPTING_API_KEY",
    baseUrl: "https://dreamprompting.com/api/v1",
    defaultModel: "auto",
    auth: "bearer",
  },
  {
    id: "cloudflare",
    name: "Cloudflare Workers AI",
    tier: "front",
    keyEnv: "CLOUDFLARE_API_TOKEN",
    accountEnv: "CLOUDFLARE_ACCOUNT_ID",
    defaultModel: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    auth: "cloudflare",
  },
  {
    id: "freemodel",
    name: "FreeModel",
    tier: "front",
    keyEnv: "FREEMODEL_API_KEY",
    baseUrl: "https://freemodel.in/v1",
    defaultModel: "claude-haiku-5.5",
    auth: "bearer",
  },
  {
    id: "puter",
    name: "Puter",
    tier: "front",
    keyEnv: "PUTER_API_TOKEN",
    defaultModel: "claude-haiku-5-5",
    auth: "puter",
  },
  {
    id: "llm7",
    name: "LLM7",
    tier: "front",
    keyEnv: null,
    baseUrl: "https://api.llm7.io/v1",
    defaultModel: "gemma4:31b",
    auth: "none",
  },
]);

export function providerById(id) {
  const provider = PROVIDERS.find((p) => p.id === id);
  if (!provider) throw new Error(`No provider called ${id}.`);
  return provider;
}

// Whether this provider can be called with the given environment:
// its key (and, for Cloudflare, its account id) is set. LLM7 needs no key.
export function hasKey(provider, env = {}) {
  if (provider.auth === "none") return true;
  if (provider.auth === "cloudflare") {
    return Boolean(env[provider.keyEnv] && env[provider.accountEnv]);
  }
  return Boolean(provider.keyEnv && env[provider.keyEnv]);
}

// Model for a provider: an explicit override in the environment wins,
// otherwise the default the AI app uses.
export function modelFor(provider, env = {}) {
  const override = env[`HIVE_MODEL_${provider.id.toUpperCase()}`];
  return override && override.trim() ? override.trim() : provider.defaultModel;
}

// Provider list for the deck and API. Keys are never included — only
// whether each provider is configured.
export function listProviders(env = {}) {
  return PROVIDERS.map((p) => ({
    id: p.id,
    name: p.name,
    tier: p.tier,
    model: modelFor(p, env),
    configured: hasKey(p, env),
  }));
}

const DEFAULT_TIMEOUT_MS = 60_000;

function fetchWithTimeout(url, init, fetchImpl, timeoutMs) {
  const impl = fetchImpl || fetch;
  return impl(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
}

async function readError(res) {
  try {
    const data = await res.json();
    return data?.error?.message || data?.message || JSON.stringify(data).slice(0, 300);
  } catch {
    try {
      return (await res.text()).slice(0, 300);
    } catch {
      return `HTTP ${res.status}`;
    }
  }
}

// Build an OpenAI-compatible chat-completions request. Kept separate so
// tests can check the shape without touching the network.
export function buildOpenAiRequest(provider, key, model, messages) {
  const headers = { "content-type": "application/json" };
  if (key) headers.authorization = `Bearer ${key}`;
  return {
    url: `${provider.baseUrl}/chat/completions`,
    init: {
      method: "POST",
      headers,
      body: JSON.stringify({ model, messages }),
    },
  };
}

function parseOpenAiReply(data) {
  const text = data?.choices?.[0]?.message?.content;
  if (typeof text === "string" && text.trim()) return text;
  throw new Error("The provider answered without any text.");
}

async function completeOpenAi(provider, key, model, messages, fetchImpl, timeoutMs) {
  const { url, init } = buildOpenAiRequest(provider, key, model, messages);
  const res = await fetchWithTimeout(url, init, fetchImpl, timeoutMs);
  if (!res.ok) throw new Error(`${provider.name} answered ${res.status}: ${await readError(res)}`);
  return parseOpenAiReply(await res.json());
}

async function completeCloudflare(provider, env, model, messages, fetchImpl, timeoutMs) {
  const url = `https://api.cloudflare.com/client/v4/accounts/${env[provider.accountEnv]}/ai/run/${model}`;
  const res = await fetchWithTimeout(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${env[provider.keyEnv]}`,
    },
    body: JSON.stringify({ messages }),
  }, fetchImpl, timeoutMs);
  if (!res.ok) throw new Error(`${provider.name} answered ${res.status}: ${await readError(res)}`);
  const data = await res.json();
  const text = data?.result?.response;
  if (typeof text === "string" && text.trim()) return text;
  throw new Error("Cloudflare answered without any text.");
}

// Puter has no key+base-URL shape: the app server calls its drivers
// endpoint with a user API token. The reply shape is tolerated in several
// forms because the drivers API returns the chat result nested.
async function completePuter(provider, env, model, messages, fetchImpl, timeoutMs) {
  const res = await fetchWithTimeout("https://api.puter.com/drivers/call", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${env[provider.keyEnv]}`,
    },
    body: JSON.stringify({
      interface: "puter.ai.chat",
      method: "chat",
      args: { messages, model, stream: false },
    }),
  }, fetchImpl, timeoutMs);
  if (!res.ok) throw new Error(`${provider.name} answered ${res.status}: ${await readError(res)}`);
  const data = await res.json();
  const result = data?.result ?? data;
  const text =
    result?.message?.content ||
    result?.choices?.[0]?.message?.content ||
    result?.text ||
    (typeof result === "string" ? result : null);
  if (typeof text === "string" && text.trim()) return text;
  throw new Error("Puter answered without any text.");
}

// One chat completion through one provider. Returns { text, provider, model }.
// Throws a plain error naming the provider when it fails, so the router
// can fall over to the next provider.
export async function complete(providerId, messages, env = {}, { fetchImpl = null, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const provider = providerById(providerId);
  if (!hasKey(provider, env)) {
    throw new Error(`${provider.name} has no key configured. Add ${provider.keyEnv || "nothing — it is keyless"} to .env.`);
  }
  const model = modelFor(provider, env);
  const text = provider.auth === "cloudflare"
    ? await completeCloudflare(provider, env, model, messages, fetchImpl, timeoutMs)
    : provider.auth === "puter"
      ? await completePuter(provider, env, model, messages, fetchImpl, timeoutMs)
      : await completeOpenAi(provider, env[provider.keyEnv] || null, model, messages, fetchImpl, timeoutMs);
  return { text, provider: provider.id, model };
}
