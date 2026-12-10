// Model catalog — the AI app's families, grouped the way its picker
// groups them: one family per model line, with the providers that carry
// it, its tier, and what it is actually good at in daily life.
// These are the families the Hive routes by, not a benchmark table.

export const FAMILIES = Object.freeze([
  {
    name: "Claude",
    tier: "front",
    strengths: ["Writing messages", "Long writing", "Coding"],
    members: [
      { model: "claude-haiku-5.5", provider: "freemodel" },
      { model: "claude-haiku-5-5", provider: "puter" },
      { model: "claude-sonnet-5-5", provider: "puter" },
      { model: "claude-opus-5-5", provider: "puter" },
    ],
  },
  {
    name: "Gemini",
    tier: "middle",
    strengths: ["Quick facts", "Explaining simply", "Homework"],
    members: [
      { model: "gemini-3.5-flash", provider: "gemini" },
      { model: "gemini-3.8-flash", provider: "gemini" },
      { model: "gemini-2.5-pro", provider: "gemini" },
    ],
  },
  {
    name: "Nemotron",
    tier: "heavy",
    strengths: ["Coding", "Reasoning", "Long work"],
    members: [
      { model: "nvidia/nemotron-3-ultra-550b-a55b", provider: "nvidia" },
      { model: "nvidia/nemotron-3-ultra-550b-a55b", provider: "requesty" },
      { model: "nvidia/nemotron-3-nano-30b-a3b", provider: "requesty" },
    ],
  },
  {
    name: "Qwen",
    tier: "middle",
    strengths: ["Coding", "Math", "Long writing"],
    members: [
      { model: "qwen3.6-27b", provider: "dreamprompting" },
      { model: "qwen2.5-coder-32b", provider: "cloudflare" },
      { model: "qwen3.8-27b", provider: "cloudflare" },
    ],
  },
  {
    name: "Llama",
    tier: "middle",
    strengths: ["Explaining simply", "Day planning", "Quick facts"],
    members: [
      { model: "@cf/meta/llama-3.3-70b-instruct-fp8-fast", provider: "cloudflare" },
    ],
  },
  {
    name: "Kimi",
    tier: "heavy",
    strengths: ["Long reading", "Homework", "Writing"],
    members: [
      { model: "kimi-k3.1-pro", provider: "nvidia" },
    ],
  },
  {
    name: "DeepSeek",
    tier: "front",
    strengths: ["Coding", "Math", "Reasoning"],
    members: [
      { model: "deepseek-v4.1-flash", provider: "freemodel" },
      { model: "deepseek-v4.1-flash", provider: "cloudflare" },
    ],
  },
  {
    name: "Grok",
    tier: "front",
    strengths: ["Quick facts", "Current events", "Plain talk"],
    members: [
      { model: "grok-4.7", provider: "freemodel" },
    ],
  },
  {
    name: "GPT",
    tier: "heavy",
    strengths: ["Writing", "Ideas", "Day planning"],
    members: [
      { model: "gpt-oss-120b", provider: "dreamprompting" },
    ],
  },
  {
    name: "Gemma",
    tier: "middle",
    strengths: ["Quick facts", "Simple explanations"],
    members: [
      { model: "gemma4:31b", provider: "llm7" },
      { model: "google/gemma-4-31b-it", provider: "requesty" },
    ],
  },
]);

export function families() {
  return FAMILIES.map((f) => ({
    name: f.name,
    tier: f.tier,
    strengths: [...f.strengths],
    members: f.members.map((m) => ({ ...m })),
  }));
}

export function findFamily(name) {
  return FAMILIES.find((f) => f.name.toLowerCase() === String(name).toLowerCase()) || null;
}
