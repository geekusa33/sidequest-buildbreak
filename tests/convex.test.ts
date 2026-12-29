import { convexTest } from "convex-test";
import { expect, it, vi, afterEach } from "vitest";
import schema from "../convex/schema";
import { api, internal } from "../convex/_generated/api";
const modules = import.meta.glob("../convex/**/*.{ts,js}");
const base = { title: "Example idea", problem: "Track stale data", audience: "Data teams", effort: 2, value: 4, novelty: 3 };
const alice = { subject: "user_alice", name: "Alice" };
const bob = { subject: "user_bob", name: "Bob" };
const firecrawl = () => new Response(JSON.stringify({ success: true, data: { web: [{ title: "Example", url: "https://example.com/docs", description: "A synthetic search result" }] } }), { status: 200 });
const openai = (content: string) => new Response(JSON.stringify({ model: "gpt-test", choices: [{ message: { content } }] }), { status: 200 });
const good = JSON.stringify({ decision: "validate", confidence: 70, summary: "Busy space.", crowdedness: "contested", alternatives: [{ source: 0, why: "Same job" }, { source: 9, why: "made up" }], risks: ["Crowded"], nextTest: "Interview five data engineers." });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.useRealTimers(); });

function stubFetch(openaiResponse: () => Response) {
  const fake = vi.fn(async (url: string) => (String(url).includes("firecrawl") ? firecrawl() : openaiResponse()));
  vi.stubGlobal("fetch", fake);
  return fake;
}

it("requires sign-in and keeps each user's ideas private", async () => {
  const t = convexTest(schema, modules);
  await expect(t.mutation(api.ideas.add, base)).rejects.toThrow(/sign in/);
  expect(await t.query(api.ideas.list, {})).toEqual([]);
  const id = await t.withIdentity(alice).mutation(api.ideas.add, base);
  expect((await t.withIdentity(alice).query(api.ideas.list, {}))[0]._id).toBe(id);
  expect(await t.withIdentity(bob).query(api.ideas.list, {})).toEqual([]);
  await expect(t.withIdentity(bob).mutation(api.ideas.park, { id })).rejects.toThrow();
  await expect(t.withIdentity(bob).mutation(api.ideas.research, { id })).rejects.toThrow();
  await t.withIdentity(alice).mutation(api.ideas.park, { id });
  expect((await t.withIdentity(alice).query(api.ideas.list, {}))[0].status).toBe("parked");
});

it("runs Firecrawl then an OpenAI verdict, dropping citations to results that do not exist", async () => {
  vi.stubEnv("OPENAI_API_KEY", "test-key"); vi.useFakeTimers();
  const fake = stubFetch(() => openai(good));
  const t = convexTest(schema, modules); const as = t.withIdentity(alice);
  const id = await as.mutation(api.ideas.add, base);
  await as.mutation(api.ideas.research, { id });
  await as.mutation(api.ideas.research, { id }); // duplicate click is ignored
  expect((await as.query(api.ideas.list, {}))[0].status).toBe("researching");
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  const [idea] = await as.query(api.ideas.list, {});
  expect(idea.status).toBe("ready"); expect(idea.sources[0].title).toBe("Example");
  expect(idea.verdict?.decision).toBe("validate"); expect(idea.verdict?.model).toBe("gpt-test");
  expect(idea.verdict?.alternatives).toEqual([{ source: 0, why: "Same job" }]);
  expect(fake).toHaveBeenCalledTimes(2);
  expect(await as.query(api.ideas.remaining, {})).toBe(4);
  await expect(t.mutation(internal.ideas.publishDemo, { id })).rejects.toThrow();
});

it("keeps sources and shows an error when the AI verdict fails", async () => {
  vi.stubEnv("OPENAI_API_KEY", "test-key"); vi.useFakeTimers();
  stubFetch(() => new Response("quota", { status: 429 }));
  const t = convexTest(schema, modules); const as = t.withIdentity(alice);
  const id = await as.mutation(api.ideas.add, base);
  await as.mutation(api.ideas.research, { id });
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  const [idea] = await as.query(api.ideas.list, {});
  expect(idea.status).toBe("ready"); expect(idea.sources).toHaveLength(1); expect(idea.verdict).toBeUndefined(); expect(idea.error).toContain("429");
});

it("records Firecrawl failure without fabricating evidence", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", vi.fn(async () => new Response("rate limited", { status: 429 })));
  const t = convexTest(schema, modules); const as = t.withIdentity(alice);
  const id = await as.mutation(api.ideas.add, base);
  await as.mutation(api.ideas.research, { id });
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  const [idea] = await as.query(api.ideas.list, {});
  expect(idea.status).toBe("failed"); expect(idea.sources).toEqual([]); expect(idea.verdict).toBeUndefined(); expect(idea.error).toContain("429");
});

it("enforces the per-user daily research cap", async () => {
  vi.useFakeTimers(); vi.stubGlobal("fetch", vi.fn(async () => new Response("down", { status: 503 })));
  const t = convexTest(schema, modules); const as = t.withIdentity(alice);
  for (let i = 0; i < 5; i++) { const id = await as.mutation(api.ideas.add, { ...base, title: "Idea " + i }); await as.mutation(api.ideas.research, { id }); }
  const id = await as.mutation(api.ideas.add, { ...base, title: "One too many" });
  await expect(as.mutation(api.ideas.research, { id })).rejects.toThrow(/today's 5/);
  expect(await as.query(api.ideas.remaining, {})).toBe(0);
  expect(await t.withIdentity(bob).query(api.ideas.remaining, {})).toBe(5);
});

it("sends configured Firecrawl API key from the server and keeps it out of public data", async () => {
  vi.stubEnv("FIRECRAWL_API_KEY", "fake-fc-key");
  vi.stubEnv("OPENAI_API_KEY", "fake-openai-key");
  vi.useFakeTimers();
  const fake = stubFetch(() => openai(good));
  const t = convexTest(schema, modules);
  const as = t.withIdentity(alice);
  const id = await as.mutation(api.ideas.add, base);
  await as.mutation(api.ideas.research, { id });
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  expect(fake).toHaveBeenCalledWith("https://api.firecrawl.dev/v2/search", expect.objectContaining({
    headers: expect.objectContaining({ Authorization: "Bearer fake-fc-key" }),
  }));
  expect(JSON.stringify(await as.query(api.ideas.list, {}))).not.toContain("fake-fc-key");
  expect(await t.query(api.ideas.publicDemos, {})).toEqual([]);
});

it("allows signed-out demo viewing but never exposes private ideas or starts anonymous research", async () => {
  const t = convexTest(schema, modules);
  const id = await t.withIdentity(alice).mutation(api.ideas.add, base);
  await expect(t.mutation(api.ideas.research, { id })).rejects.toThrow(/sign in/);
  const demoId = await t.run(async (ctx) => ctx.db.insert("demo", {
    title: "Published fictional idea", problem: "A sample problem", audience: "A sample audience",
    sources: [{ title: "Published source", url: "https://example.com", description: "A test source" }],
    verdict: { ...JSON.parse(good), model: "gpt-test", generatedAt: Date.now() }, researchedAt: Date.now(),
  }));
  const fake = vi.fn();
  vi.stubGlobal("fetch", fake);
  const demos = await t.query(api.ideas.publicDemos, {});
  expect(demos.map(x => x._id)).toEqual([demoId]);
  expect(demos[0].title).toBe("Published fictional idea");
  expect(await t.query(api.ideas.list, {})).toEqual([]);
  expect(await t.run(async (ctx) => ctx.db.query("quota").collect())).toEqual([]);
  expect(fake).not.toHaveBeenCalled();
});
