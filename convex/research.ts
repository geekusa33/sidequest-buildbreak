import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { normalizeResults } from "./lib/researchUtils";
import { DEFAULT_MODEL, parseVerdict, requestBody } from "./lib/verdict";
import { reportToSentry } from "./lib/sentry";

/** Firecrawl search for alternatives, then an OpenAI verdict grounded in those results. */
export const run = internalAction({ args: { id: v.id("ideas") }, handler: async (ctx, a) => {
  const idea = await ctx.runQuery(internal.ideas.readInternal, a);
  if (!idea || idea.status !== "researching") return;

  // 1. Firecrawl search (server-side; keyless access works but may be rate limited).
  let sources;
  try {
    const key = process.env.FIRECRAWL_API_KEY;
    const response = await fetch("https://api.firecrawl.dev/v2/search", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(key ? { Authorization: "Bearer " + key } : {}) },
      body: JSON.stringify({ query: idea.title + " " + idea.problem + " " + idea.audience + " alternatives tools", limit: 5, sources: ["web"] }),
    });
    if (response.status === 429) throw new Error("Firecrawl quota or rate limit reached (429). Retry later.");
    if (!response.ok) throw new Error("Research provider unavailable (" + response.status + "). Retry later.");
    const result = await response.json();
    if (result?.success === false) throw new Error("Firecrawl returned an unsuccessful response");
    sources = normalizeResults(result);
  } catch (e) {
    await reportToSentry(e, { step: "firecrawl", idea: a.id });
    await ctx.runMutation(internal.ideas.fail, { id: a.id, error: e instanceof Error ? e.message.slice(0, 160) : "Research failed" });
    return;
  }
  if (!(await ctx.runMutation(internal.ideas.sourcesFound, { id: a.id, sources }))) return;

  // 2. OpenAI verdict. If it fails, the sources are kept and the error is shown instead.
  const model = process.env.OPENAI_MODEL || DEFAULT_MODEL;
  try {
    const key = process.env.OPENAI_API_KEY;
    if (!key) throw new Error("AI verdict is not configured");
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
      body: JSON.stringify(requestBody(idea, sources, model)),
    });
    if (!response.ok) throw new Error("AI verdict unavailable (" + response.status + "). Sources are still shown.");
    const body = await response.json();
    const content = body?.choices?.[0]?.message?.content;
    if (typeof content !== "string") throw new Error("AI verdict came back empty");
    const verdict = parseVerdict(content, sources.length);
    await ctx.runMutation(internal.ideas.finish, { id: a.id, verdict: { ...verdict, model: body.model ?? model, generatedAt: Date.now() } });
  } catch (e) {
    await reportToSentry(e, { step: "openai", idea: a.id, model });
    await ctx.runMutation(internal.ideas.finish, { id: a.id, error: e instanceof Error ? e.message.slice(0, 160) : "AI verdict failed" });
  }
}});
