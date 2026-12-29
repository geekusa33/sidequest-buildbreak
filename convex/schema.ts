import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
export default defineSchema({
  ideas: defineTable({
    workspace: v.string(), title: v.string(), problem: v.string(), audience: v.string(),
    effort: v.number(), value: v.number(), novelty: v.number(),
    status: v.union(v.literal("queued"),v.literal("researching"),v.literal("ready"),v.literal("failed"),v.literal("parked")),
    sources: v.array(v.object({title:v.string(),url:v.string(),description:v.string()})),
    researchedAt:v.optional(v.number()), error:v.optional(v.string()), 
    validation: v.optional(v.object({ experiment: v.string(), success: v.string(), outcome: v.union(v.literal("pending"),v.literal("validated"),v.literal("rethink")) })),
    createdAt: v.number(), researchMode:v.optional(v.union(v.literal("live"),v.literal("sample")))
  }).index("by_workspace", ["workspace"]),
  focus: defineTable({ workspace: v.string(), ideaId: v.id("ideas"), since: v.number() }).index("by_workspace", ["workspace"]),
  demo: defineTable({title:v.string(),problem:v.string(),sources:v.array(v.object({title:v.string(),url:v.string(),description:v.string()})),researchedAt:v.number()}),
  quota: defineTable({day:v.string(),count:v.number()}).index("by_day",["day"]),
});
