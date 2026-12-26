type Result = {title?:unknown;url?:unknown;description?:unknown};
export function normalizeResults(input:unknown):{title:string;url:string;description:string}[]{
 const obj=input as {data?: {web?:unknown[]}|unknown[]};
 const raw=Array.isArray(obj?.data)?obj.data:obj?.data?.web;
 if(!Array.isArray(raw))return [];
 const seen=new Set<string>();const out=[];
 for(const value of raw){
  const r=value as Result;if(!r||typeof r.url!=="string")continue;
  let url:URL;try{url=new URL(r.url);}catch{continue;}
  if(url.protocol!=="https:"&&url.protocol!=="http:")continue;
  if(seen.has(url.href))continue;seen.add(url.href);
  out.push({title:typeof r.title==="string"?r.title.slice(0,160):url.hostname,url:url.href,description:typeof r.description==="string"?r.description.slice(0,500):""});
  if(out.length===5)break;
 }return out;
}
