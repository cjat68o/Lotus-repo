// Tests for Providers and the Router. No network: fetch is stubbed.
import test from "node:test";
import assert from "node:assert/strict";
import {
  PROVIDERS, providerById, hasKey, modelFor, listProviders,
  buildOpenAiRequest, complete,
} from "../src/providers.js";
import { FAMILIES, families, findFamily } from "../src/catalog.js";
import { classifyTask, rankProviders, answer, fanOut } from "../src/router.js";

const ENV_GEMINI = { GEMINI_API_KEY: "test-key" };
const ENV_EMPTY = {};

test("providers: eight providers, tiers match the AI app", () => {
  assert.equal(PROVIDERS.length, 8);
  const byId = Object.fromEntries(PROVIDERS.map((p) => [p.id, p.tier]));
  assert.equal(byId.nvidia, "heavy");
  assert.equal(byId.dreamprompting, "heavy");
  assert.equal(byId.gemini, "middle");
  assert.equal(byId.requesty, "middle");
  assert.equal(byId.puter, "front");
  assert.equal(byId.llm7, "front");
});

test("hasKey: keyless LLM7 is always available; others need their key", () => {
  assert.equal(hasKey(providerById("llm7"), ENV_EMPTY), true);
  assert.equal(hasKey(providerById("gemini"), ENV_EMPTY), false);
  assert.equal(hasKey(providerById("gemini"), ENV_GEMINI), true);
  assert.equal(hasKey(providerById("cloudflare"), { CLOUDFLARE_API_TOKEN: "t" }), false);
  assert.equal(hasKey(providerById("cloudflare"), { CLOUDFLARE_API_TOKEN: "t", CLOUDFLARE_ACCOUNT_ID: "a" }), true);
});

test("listProviders: reports configured flags, never key values", () => {
  const listed = listProviders({ GEMINI_API_KEY: "super-secret-value", NVIDIA_API_KEY: "nvapi-123" });
  const gemini = listed.find((p) => p.id === "gemini");
  assert.equal(gemini.configured, true);
  assert.equal(JSON.stringify(listed).includes("super-secret-value"), false);
  assert.equal(JSON.stringify(listed).includes("nvapi-123"), false);
});

test("modelFor: env override wins, otherwise the default", () => {
  assert.equal(modelFor(providerById("gemini"), {}), "gemini-3.5-flash");
  assert.equal(modelFor(providerById("gemini"), { HIVE_MODEL_GEMINI: "gemini-2.5-flash" }), "gemini-2.5-flash");
});

test("buildOpenAiRequest: chat-completions URL, bearer header, model and messages", () => {
  const { url, init } = buildOpenAiRequest(
    providerById("gemini"), "k", "gemini-3.5-flash",
    [{ role: "user", content: "hi" }],
  );
  assert.equal(url, "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions");
  assert.equal(init.method, "POST");
  assert.equal(init.headers.authorization, "Bearer k");
  assert.equal(JSON.parse(init.body).model, "gemini-3.5-flash");
});

test("complete: parses an OpenAI-compatible reply through a stub fetch", async () => {
  const stub = async (url, init) => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: "Hello from the stub." } }] }),
  });
  const reply = await complete("gemini", [{ role: "user", content: "hi" }], ENV_GEMINI, { fetchImpl: stub });
  assert.equal(reply.text, "Hello from the stub.");
  assert.equal(reply.provider, "gemini");
  assert.equal(reply.model, "gemini-3.5-flash");
});

test("complete: a failing provider throws naming the provider", async () => {
  const stub = async () => ({
    ok: false, status: 401,
    json: async () => ({ error: { message: "bad key" } }),
  });
  await assert.rejects(
    () => complete("gemini", [{ role: "user", content: "hi" }], ENV_GEMINI, { fetchImpl: stub }),
    /Gemini answered 401: bad key/,
  );
});

test("complete: no key configured is a plain error", async () => {
  await assert.rejects(
    () => complete("gemini", [{ role: "user", content: "hi" }], ENV_EMPTY),
    /no key configured/,
  );
});

test("catalog: ten families, each with a name, strengths, and members", () => {
  assert.equal(FAMILIES.length, 10);
  for (const family of families()) {
    assert.ok(family.name.length > 0);
    assert.ok(family.strengths.length >= 2);
    assert.ok(family.members.length >= 1);
    for (const member of family.members) {
      assert.ok(member.model.length > 0);
      assert.ok(PROVIDERS.some((p) => p.id === member.provider));
    }
  }
  assert.equal(findFamily("claude").members[0].model, "claude-haiku-5.5");
  assert.equal(findFamily("nope"), null);
});

test("classifyTask: coding, writing, explaining, quick, complex", () => {
  assert.equal(classifyTask("write a function to sort a list in Python"), "coding");
  assert.equal(classifyTask("write me a birthday message for my friend"), "writing");
  assert.equal(classifyTask("explain why the sky is blue"), "explain");
  assert.equal(classifyTask("what time is it?"), "quick");
  assert.equal(classifyTask("compare the pros and cons of three colleges and then plan my application steps for each one in detail"), "complex");
});

test("rankProviders: only configured providers, best first (LLM7 is always on)", () => {
  assert.deepEqual(rankProviders("coding", ENV_GEMINI), ["gemini", "llm7"]);
  assert.deepEqual(rankProviders("coding", ENV_EMPTY), ["llm7"]);
  const both = rankProviders("coding", { ...ENV_GEMINI, NVIDIA_API_KEY: "n" });
  assert.equal(both[0], "nvidia");
});

test("answer: uses the best configured provider and returns which answered", async () => {
  const stub = async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: "2 + 2 = 4." } }] }),
  });
  const reply = await answer("what is 2 + 2?", ENV_GEMINI, { fetchImpl: stub });
  assert.equal(reply.text, "2 + 2 = 4.");
  assert.equal(reply.provider, "gemini");
});

test("answer: falls over to the next provider when the first fails", async () => {
  const calls = [];
  const stub = async (url) => {
    calls.push(url);
    if (url.includes("googleapis")) {
      return { ok: false, status: 500, json: async () => ({ error: { message: "down" } }) };
    }
    return { ok: true, json: async () => ({ choices: [{ message: { content: "via LLM7." } }] }) };
  };
  const reply = await answer("explain why the sky is blue", ENV_GEMINI, { fetchImpl: stub });
  assert.equal(reply.provider, "llm7");
  assert.equal(reply.text, "via LLM7.");
  assert.ok(calls.length >= 2);
});

test("fanOut: runs parts in parallel and reports each part", async () => {
  const stub = async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: "done." } }] }),
  });
  const results = await fanOut(["what is 2 + 2?", "write a haiku"], ENV_GEMINI, { fetchImpl: stub });
  assert.equal(results.length, 2);
  assert.equal(results.every((r) => r.ok && r.text === "done."), true);
});
