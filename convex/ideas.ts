import { v } from "convex/values";
import { query, mutation, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";

const workspace = v.string();
const validWorkspace = (s: string) => { if(!/^[a-f0-9]{64}$/.test(s)) throw new Error("Invalid workspace"); };
const score = (n:number) => { if(!Number.isInteger(n)||n<1||n>5) throw new Error("Scores must be 1–5"); };
const clean = (s:string,max:number) => {const t=s.trim();if(!t||t.length>max)throw new Error("Please check field lengths");return t};
export const list = query({args:{workspace},handler:async(ctx,a)=>{
  validWorkspace(a.workspace); return await ctx.db.query("ideas").withIndex("by_workspace",q=>q.eq("workspace",a.workspace)).order("desc").take(40);
}});
export const add = mutation({args:{workspace,title:v.string(),problem:v.string(),audience:v.string(),effort:v.number(),value:v.number(),novelty:v.number()},handler:async(ctx,a)=>{
  validWorkspace(a.workspace); score(a.effort);score(a.value);score(a.novelty);
  const existing=await ctx.db.query("ideas").withIndex("by_workspace",q=>q.eq("workspace",a.workspace)).take(41);
  if(existing.length>=40)throw new Error("Workspace limit: 40 ideas");
  return await ctx.db.insert("ideas",{...a,title:clean(a.title,100),problem:clean(a.problem,400),audience:clean(a.audience,100),status:"queued",sources:[],createdAt:Date.now()});
}});
export const research = mutation({args:{workspace,id:v.id("ideas"),researchCode:v.string()},handler:async(ctx,a)=>{
 validWorkspace(a.workspace);const idea=await ctx.db.get(a.id);if(!idea||idea.workspace!==a.workspace)throw new Error("Idea not found");
 const code=process.env.SIDEQUEST_RESEARCH_CODE;
 if(!code||code.length<24||a.researchCode!==code)throw new Error("Live research is restricted to the workspace owner. Use the public demo for a walkthrough.");
 if(idea.status==="researching")return;
 if(idea.researchedAt && Date.now()-idea.researchedAt<60000)throw new Error("Wait a minute before retrying");
 // Global cap protects the contest demo's credentials. Failed calls count as well.
 const day=new Date().toISOString().slice(0,10);const row=await ctx.db.query("quota").withIndex("by_day",q=>q.eq("day",day)).unique();
 if((row?.count??0)>=20)throw new Error("Today's research limit is reached. Try again tomorrow.");
 if(row)await ctx.db.patch(row._id,{count:row.count+1});else await ctx.db.insert("quota",{day,count:1});
 await ctx.db.patch(a.id,{status:"researching",error:undefined,researchedAt:Date.now()});
 await ctx.scheduler.runAfter(0,internal.research.run,{id:a.id});
}});
export const park = mutation({args:{workspace,id:v.id("ideas")},handler:async(ctx,a)=>{
 validWorkspace(a.workspace);const idea=await ctx.db.get(a.id);if(!idea||idea.workspace!==a.workspace)throw new Error("Idea not found");
 if(idea.status==="researching")throw new Error("Let research finish first");
 await ctx.db.patch(a.id,{status:idea.status==="parked"?(idea.sources.length?"ready":"queued"):"parked"});
}});
export const readInternal=internalQuery({args:{id:v.id("ideas")},handler:async(ctx,a)=>ctx.db.get(a.id)});
const source=v.object({title:v.string(),url:v.string(),description:v.string()});
export const finish=internalMutation({args:{id:v.id("ideas"),sources:v.array(source),mode:v.union(v.literal("live"),v.literal("sample"))},handler:async(ctx,a)=>{
 const idea=await ctx.db.get(a.id);if(idea?.status!=="researching")return;
 await ctx.db.patch(a.id,{status:"ready",sources:a.sources,researchMode:a.mode,researchedAt:Date.now(),error:undefined});
}});
export const fail=internalMutation({args:{id:v.id("ideas"),error:v.string()},handler:async(ctx,a)=>{
 const idea=await ctx.db.get(a.id);if(idea?.status==="researching")await ctx.db.patch(a.id,{status:"failed",error:a.error,researchedAt:Date.now()});
}});

export const publicDemo=query({args:{},handler:async(ctx)=>ctx.db.query("demo").order("desc").first()});
export const publishDemo=internalMutation({args:{id:v.id("ideas")},handler:async(ctx,a)=>{
 const idea=await ctx.db.get(a.id);
 if(!idea||idea.workspace!=="d".repeat(64)||idea.status!=="ready"||idea.researchMode!=="live"||!idea.researchedAt)throw new Error("Only a completed fictional demo workspace may be published");
 if(!idea.sources.length)throw new Error("No source evidence to publish");
 return await ctx.db.insert("demo",{title:idea.title,problem:idea.problem,sources:idea.sources,researchedAt:idea.researchedAt});
}});
