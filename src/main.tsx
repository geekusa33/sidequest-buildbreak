import React,{useState,useEffect} from "react";
import {createRoot} from "react-dom/client";
import {ConvexProvider,ConvexReactClient,useQuery,useMutation} from "convex/react";
import {api} from "../convex/_generated/api";
import {priority,verdict} from "./ranking";
import "./style.css";
import demoSnapshot from "./demo-snapshot.json";

function token(){try{const prev=localStorage.getItem("sidequest.workspace");if(prev&&/^[a-f0-9]{64}$/.test(prev))return prev;}catch{}const next=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");try{localStorage.setItem("sidequest.workspace",next)}catch{}return next;}
const workspace=token();
const initial={title:"",problem:"",audience:"",effort:3,value:3,novelty:3};
function DemoCard({demo,persisted=false}:{demo:typeof demoSnapshot,persisted?:boolean}){
 return <section className="panel demo"><div className="sectiontag">LIVE EVIDENCE / FICTIONAL EXAMPLE</div><h2>{demo.title}</h2><p>{demo.problem}</p><p className="micro">Actual Firecrawl search captured {new Date(demo.researchedAt).toLocaleString()}. {persisted?"Stored in Convex.":"Saved search snapshot; not yet persisted in a deployed Convex database."} Potential alternatives, not verified claims.</p>{demo.sources.slice(0,2).map(s=><article className="source" key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title} ↗</a><p>{s.description}</p></article>)}<b>Next test:</b> Interview three prospective users; ask how they handle the problem today.</section>
}
function App(){
 const ideas=useQuery(api.ideas.list,{workspace});
 const demo=useQuery(api.ideas.publicDemo,{});
 const add=useMutation(api.ideas.add),research=useMutation(api.ideas.research),park=useMutation(api.ideas.park);
 const [form,setForm]=useState(initial),[selected,setSelected]=useState<string|null>(null),[err,setErr]=useState(""),[busy,setBusy]=useState(false),[researchCode,setResearchCode]=useState(""),[showResearch,setShowResearch]=useState(false);
 const active=ideas?.filter(x=>x.status!=="parked")??[];
 const sorted=[...(ideas??[])].sort((a,b)=>Number(a.status==="parked")-Number(b.status==="parked")||priority(b.value,b.novelty,b.effort)-priority(a.value,a.novelty,a.effort));
 const item=ideas?.find(x=>x._id===selected)??sorted[0];
 useEffect(()=>{if(!selected&&sorted[0])setSelected(sorted[0]._id)},[ideas]);
 const submit=async(e:React.FormEvent)=>{e.preventDefault();setErr("");setBusy(true);try{const id=await add({workspace,...form});setSelected(id);setForm(initial)}catch(e){setErr(e instanceof Error?e.message:"Could not add idea")}finally{setBusy(false)}};
 const act=async(fn:()=>Promise<unknown>)=>{setErr("");try{await fn()}catch(e){setErr(e instanceof Error?e.message:"Action failed")}};
 return <div className="shell">
 <header><div className="logo"><span className="mark">↯</span> sidequest<span className="dot">.</span></div><span className="pill">BUILD BREAK / 2026</span></header>
 <section className="hero"><div className="eyebrow">FOCUS IS A FEATURE</div><h1>Great ideas.<br/><em>Fewer unfinished projects.</em></h1><p>Capture the idea, investigate the competition, and decide what actually deserves your next evening.</p><div className="metrics"><div><b>{active.length}</b><span>active ideas</span></div><div><b>{ideas?.filter(i=>i.status==="ready").length??0}</b><span>researched</span></div><div><b>{ideas?.filter(i=>i.status==="parked").length??0}</b><span>parked</span></div></div></section>
 {err&&<div className="error" role="alert">{err}</div>}
 <DemoCard demo={demo??demoSnapshot} persisted={!!demo}/>
 <main className="grid">
 <section className="panel intake"><div className="sectiontag">01 / CAPTURE</div><h2>New sidequest</h2><form onSubmit={submit}>
 <label>Idea<input maxLength={100} required placeholder="e.g. Data freshness watchdog" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>
 <label>Problem<textarea maxLength={400} required placeholder="Whose pain are you solving?" value={form.problem} onChange={e=>setForm({...form,problem:e.target.value})}/></label>
 <label>Audience<input maxLength={100} required placeholder="e.g. data engineering teams" value={form.audience} onChange={e=>setForm({...form,audience:e.target.value})}/></label>
 <div className="rubric">{(["value","novelty","effort"] as const).map(k=><label key={k}>{k==="effort"?"Effort (5 = hardest)":k==="value"?"Potential value":"Differentiation"} <span>{form[k]}/5</span><input aria-label={k} type="range" min={1} max={5} value={form[k]} onChange={e=>setForm({...form,[k]:Number(e.target.value)})}/></label>)}</div>
 <button disabled={busy} className="primary" type="submit">{busy?"Saving…":"Capture idea →"}</button><p className="micro">Ideas stay in your browser's workspace. Avoid sensitive information; research sends your idea text to Firecrawl.</p></form></section>
 <section className="panel queue"><div className="sectiontag">02 / PRIORITIZE</div><h2>Idea queue</h2><p className="micro">Score = value × 2 + differentiation + ease × 2. Your inputs, not an AI prediction.</p>{ideas===undefined?<p>Loading…</p>:!sorted.length?<div className="empty">No sidequests yet. Add your first idea.</div>:sorted.map(x=><button className={"idea "+(item?._id===x._id?"selected":"")} key={x._id} onClick={()=>setSelected(x._id)} aria-pressed={item?._id===x._id}><span className="score">{priority(x.value,x.novelty,x.effort)}</span><span><strong>{x.title}</strong><small>{x.status} · {verdict(x.value,x.novelty,x.effort)}</small></span></button>)}</section>
 <section className="panel evidence"><div className="sectiontag">03 / INVESTIGATE</div><h2>Research workspace</h2>{!item?<div className="empty">Select an idea to investigate.</div>:<><h3>{item.title}</h3><p>{item.problem}</p><div className="insight"><b>{verdict(item.value,item.novelty,item.effort)}</b><p>{item.value>=4?"Promising value.":"Confirm the problem is painful enough."} {item.effort>=4?"Cut the scope to a single workflow before committing.":"Try a tiny prototype with one measurable success criterion."}</p></div>
 <div className="actions"><button className="primary" disabled={item.status==="researching"||item.status==="parked"} onClick={()=>setShowResearch(v=>!v)}>{item.status==="researching"?"Researching…":"Research competitors ↗"}</button><button className="secondary" disabled={item.status==="researching"} onClick={()=>act(()=>park({workspace,id:item._id}))}>{item.status==="parked"?"Restore":"Park"}</button></div>
 {showResearch&&<div className="owner"><label>Owner research code<input type="password" autoComplete="off" value={researchCode} onChange={e=>setResearchCode(e.target.value)} placeholder="Owner-only code"/></label><button className="primary" disabled={!researchCode} onClick={()=>{setShowResearch(false);void act(()=>research({workspace,id:item._id,researchCode}));}}>Start live research</button></div>}
 {item.status==="researching"&&<p role="status" className="micro">Searching the public web through Firecrawl; results will appear automatically.</p>}
 {item.error&&<p className="error" role="alert">{item.error}</p>}
 {item.status==="ready"&&<div><h4>Firecrawl search results</h4><p className="micro">Potential competitors and adjacent tools; review sources before drawing conclusions.</p>{!item.sources.length?<p>No usable search results. Try a more specific idea.</p>:item.sources.map(s=><article key={s.url} className="source"><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title} ↗</a><p>{s.description||new URL(s.url).hostname}</p></article>)}</div>}
 <h4>Next test</h4><p>Ask 3 people in your target audience how they solve this today. Build one thin workflow only if at least two describe the problem without prompting.</p></>}</section>
 </main><footer>Built with Convex <span>+</span> Firecrawl · No automatic publishing or purchases</footer></div>
}
const url=import.meta.env.VITE_CONVEX_URL;
createRoot(document.getElementById("root")!).render(url?<ConvexProvider client={new ConvexReactClient(url)}><App/></ConvexProvider>:<div className="shell"><header><div className="logo"><span className="mark">↯</span> sidequest<span className="dot">.</span></div><span className="pill">BUILD BREAK / 2026</span></header><section className="hero"><h1>Great ideas.<br/><em>Fewer unfinished projects.</em></h1><p>Preview mode. Connect a Convex deployment to enable the interactive queue and live owner research.</p></section><DemoCard demo={demoSnapshot}/></div>);
