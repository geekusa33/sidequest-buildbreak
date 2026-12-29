import { v } from "convex/values";
import { query, mutation, internalMutation, internalQuery, QueryCtx, MutationCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import { source, verdict } from "./schema";

// Daily spend guards for the shared Firecrawl + OpenAI credentials. Failed runs count too.
export const PER_USER_DAILY = 5;
export const GLOBAL_DAILY = 40;
export const DEMO_OWNER = "sidequest-demo";

const score = (n: number) => { if (!Number.isInteger(n) || n < 1 || n > 5) throw new Error("Scores must be 1–5"); };
const clean = (s: string, max: number) => { const t = s.trim(); if (!t || t.length > max) throw new Error("Please check field lengths"); return t; };

async function requireUser(ctx: QueryCtx | MutationCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Please sign in first");
  return identity.subject;
}
async function ownIdea(ctx: MutationCtx, owner: string, id: any) {
  const idea = await ctx.db.get(id);
  if (!idea || (idea as any).owner !== owner) throw new Error("Idea not found");
  return idea as any;
}
const today = () => new Date().toISOString().slice(0, 10);
async function usage(ctx: QueryCtx | MutationCtx, key: string) {
  return await ctx.db.query("quota").withIndex("by_day_key", q => q.eq("day", today()).eq("key", key)).unique();
}
async function bump(ctx: MutationCtx, key: string) {
  const row = await usage(ctx, key);
  if (row) await ctx.db.patch(row._id, { count: row.count + 1 });
  else await ctx.db.insert("quota", { day: today(), key, count: 1 });
}

export const list = query({ args: {}, handler: async (ctx) => {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return [];
  return await ctx.db.query("ideas").withIndex("by_owner", q => q.eq("owner", identity.subject)).order("desc").take(40);
}});

export const remaining = query({ args: {}, handler: async (ctx) => {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  const mine = (await usage(ctx, "user:" + identity.subject))?.count ?? 0;
  const all = (await usage(ctx, "global"))?.count ?? 0;
  return Math.max(0, Math.min(PER_USER_DAILY - mine, GLOBAL_DAILY - all));
}});

export const add = mutation({
  args: { title: v.string(), problem: v.string(), audience: v.string(), effort: v.number(), value: v.number(), novelty: v.number() },
  handler: async (ctx, a) => {
    const owner = await requireUser(ctx);
    score(a.effort); score(a.value); score(a.novelty);
    const existing = await ctx.db.query("ideas").withIndex("by_owner", q => q.eq("owner", owner)).take(41);
    if (existing.length >= 40) throw new Error("Limit: 40 ideas per account");
    return await ctx.db.insert("ideas", { ...a, owner, title: clean(a.title, 100), problem: clean(a.problem, 400), audience: clean(a.audience, 100), status: "queued", sources: [], createdAt: Date.now() });
  },
});

/** Starts Firecrawl research followed by an OpenAI verdict for one of the caller's ideas. */
export const research = mutation({ args: { id: v.id("ideas") }, handler: async (ctx, a) => {
  const owner = await requireUser(ctx);
  const idea = await ownIdea(ctx, owner, a.id);
  if (idea.status === "researching" || idea.status === "judging") return;
  if (idea.status === "parked") throw new Error("Restore the idea before researching it");
  if (idea.researchedAt && Date.now() - idea.researchedAt < 60000) throw new Error("Wait a minute before retrying");
  if (((await usage(ctx, "user:" + owner))?.count ?? 0) >= PER_USER_DAILY) throw new Error(`You've used today's ${PER_USER_DAILY} research runs. Try again tomorrow.`);
  if (((await usage(ctx, "global"))?.count ?? 0) >= GLOBAL_DAILY) throw new Error("Sidequest hit today's shared research limit. Try again tomorrow.");
  await bump(ctx, "user:" + owner); await bump(ctx, "global");
  await ctx.db.patch(a.id, { status: "researching", error: undefined, verdict: undefined, researchedAt: Date.now() });
  await ctx.scheduler.runAfter(0, internal.research.run, { id: a.id });
}});

export const park = mutation({ args: { id: v.id("ideas") }, handler: async (ctx, a) => {
  const owner = await requireUser(ctx);
  const idea = await ownIdea(ctx, owner, a.id);
  if (idea.status === "researching" || idea.status === "judging") throw new Error("Let research finish first");
  await ctx.db.patch(a.id, { status: idea.status === "parked" ? (idea.sources.length || idea.verdict ? "ready" : "queued") : "parked" });
}});

export const remove = mutation({ args: { id: v.id("ideas") }, handler: async (ctx, a) => {
  const owner = await requireUser(ctx);
  const idea = await ownIdea(ctx, owner, a.id);
  if (idea.status === "researching" || idea.status === "judging") throw new Error("Let research finish first");
  await ctx.db.delete(a.id);
}});

export const readInternal = internalQuery({ args: { id: v.id("ideas") }, handler: async (ctx, a) => ctx.db.get(a.id) });

export const sourcesFound = internalMutation({ args: { id: v.id("ideas"), sources: v.array(source) }, handler: async (ctx, a) => {
  const idea = await ctx.db.get(a.id);
  if (idea?.status !== "researching") return false;
  await ctx.db.patch(a.id, { status: "judging", sources: a.sources });
  return true;
}});

export const finish = internalMutation({ args: { id: v.id("ideas"), verdict: v.optional(verdict), error: v.optional(v.string()) }, handler: async (ctx, a) => {
  const idea = await ctx.db.get(a.id);
  if (idea?.status !== "judging") return;
  await ctx.db.patch(a.id, { status: "ready", verdict: a.verdict, error: a.error, researchedAt: Date.now() });
}});

export const fail = internalMutation({ args: { id: v.id("ideas"), error: v.string() }, handler: async (ctx, a) => {
  const idea = await ctx.db.get(a.id);
  if (idea?.status === "researching" || idea?.status === "judging") await ctx.db.patch(a.id, { status: "failed", error: a.error, researchedAt: Date.now() });
}});

export const publicDemo = query({ args: {}, handler: async (ctx) => ctx.db.query("demo").order("desc").first() });

// Read-only, bounded gallery of deliberately published fictional ideas. Never
// exposes workspace data, schedules research, or touches user quotas.
export const publicDemos = query({ args: {}, handler: async (ctx) => {
  const saved = await ctx.db.query("demo").order("desc").take(30);
  return saved.filter(row => row.verdict && row.sources.length > 0);
}});

/** Owner-run seeding of the public example: creates a clearly fictional idea under a reserved owner id. */
export const seedDemo = internalMutation({
  args: { title: v.string(), problem: v.string(), audience: v.string(), effort: v.number(), value: v.number(), novelty: v.number() },
  handler: async (ctx, a) => {
    const id = await ctx.db.insert("ideas", { ...a, owner: DEMO_OWNER, status: "researching", sources: [], createdAt: Date.now(), researchedAt: Date.now() });
    await ctx.scheduler.runAfter(0, internal.research.run, { id });
    return id;
  },
});

export const publishDemo = internalMutation({ args: { id: v.id("ideas") }, handler: async (ctx, a) => {
  const idea = await ctx.db.get(a.id);
  if (!idea || idea.owner !== DEMO_OWNER || idea.status !== "ready" || !idea.researchedAt) throw new Error("Only a completed fictional demo idea may be published");
  if (!idea.sources.length || !idea.verdict) throw new Error("Demo needs sources and a verdict");
  return await ctx.db.insert("demo", { title: idea.title, problem: idea.problem, audience: idea.audience, sources: idea.sources, verdict: idea.verdict, researchedAt: idea.researchedAt });
}});
