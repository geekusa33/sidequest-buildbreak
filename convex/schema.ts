import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const source = v.object({ title: v.string(), url: v.string(), description: v.string() });
export const verdict = v.object({
  decision: v.union(v.literal("build"), v.literal("validate"), v.literal("park")),
  confidence: v.number(),
  summary: v.string(),
  crowdedness: v.union(v.literal("open"), v.literal("contested"), v.literal("crowded")),
  alternatives: v.array(v.object({ source: v.number(), why: v.string() })),
  risks: v.array(v.string()),
  nextTest: v.string(),
  model: v.string(),
  generatedAt: v.number(),
});

export default defineSchema({
  ideas: defineTable({
    // WorkOS user id (JWT subject). Ideas are only visible to their owner.
    owner: v.string(),
    title: v.string(), problem: v.string(), audience: v.string(),
    effort: v.number(), value: v.number(), novelty: v.number(),
    status: v.union(v.literal("queued"), v.literal("researching"), v.literal("judging"), v.literal("ready"), v.literal("failed"), v.literal("parked")),
    sources: v.array(source),
    verdict: v.optional(verdict),
    researchedAt: v.optional(v.number()), error: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_owner", ["owner"]),
  demo: defineTable({
    title: v.string(), problem: v.string(), audience: v.optional(v.string()),
    sources: v.array(source), verdict: v.optional(verdict), researchedAt: v.number(),
  }),
  // One row per day per key ("global" or a user id) so spend stays bounded.
  quota: defineTable({ day: v.string(), key: v.string(), count: v.number() }).index("by_day_key", ["day", "key"]),
});
