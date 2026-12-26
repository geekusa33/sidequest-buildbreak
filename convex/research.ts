import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { normalizeResults } from "./researchUtils";
export const run=internalAction({args:{id:v.id("ideas")},handler:async(ctx,a)=>{
 const idea=await ctx.runQuery(internal.ideas.readInternal,a);
 if(!idea||idea.status!=="researching")return;
 try {
  const key=process.env.FIRECRAWL_API_KEY;
  // Keyless access is supported by Firecrawl and may be rate limited; key stays server-side.
  const response=await fetch("https://api.firecrawl.dev/v2/search",{
   method:"POST",headers:{"Content-Type":"application/json",...(key?{Authorization:"Bearer "+key}:{})},
   body:JSON.stringify({query:idea.title+" "+idea.problem+" "+idea.audience+" alternatives tools",limit:5,sources:["web"]})
  });
  if(!response.ok)throw new Error("Research provider unavailable ("+response.status+"). Retry later.");
  const result=await response.json(); if(result?.success===false)throw new Error("Firecrawl returned an unsuccessful response");
  await ctx.runMutation(internal.ideas.finish,{id:a.id,sources:normalizeResults(result),mode:"live"});
 }catch(e){await ctx.runMutation(internal.ideas.fail,{id:a.id,error:e instanceof Error?e.message.slice(0,160):"Research failed"});}
}});
