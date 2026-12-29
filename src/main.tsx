import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {ConvexProvider,ConvexReactClient,useQuery,useMutation} from "convex/react";
import {api} from "../convex/_generated/api";
import {Doc} from "../convex/_generated/dataModel";
import {priority,verdict} from "./ranking";
import "./style.css";
import demoSnapshot from "./demo-snapshot.json";

function token(){try{const prev=localStorage.getItem("sidequest.workspace");if(prev&&/^[a-f0-9]{64}$/.test(prev))return prev;}catch{}const next=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");try{localStorage.setItem("sidequest.workspace",next)}catch{}return next;}
const workspace=token();
const initial={title:"",problem:"",audience:"",effort:3,value:3,novelty:3};
type Idea=Doc<"ideas">;
type Outcome="pending"|"validated"|"rethink";
function Evidence({sources}:{sources:Idea["sources"]}){
 return <>{sources.map(s=><article className="source" key={s.url}><div className="source-icon">↗</div><div><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a><div className="domain">{new URL(s.url).hostname}</div><p>{s.description}</p></div></article>)}</>;
}
function DemoCard({demo,persisted=false}:{demo:typeof demoSnapshot,persisted?:boolean}){
 return <section className="panel demo"><div className="sectiontag">RESEARCH PREVIEW / FICTIONAL IDEA</div><h2>{demo.title}</h2><p>{demo.problem}</p><p className="micro">Actual Firecrawl search captured {new Date(demo.researchedAt).toLocaleDateString()}. {persisted?"Stored in Convex.":"Saved search snapshot."} Potential alternatives, not verified competitor claims.</p><Evidence sources={demo.sources.slice(0,2)}/></section>;
}
function Validation({item,onSave}:{item:Idea,onSave:(experiment:string,success:string,outcome:Outcome)=>Promise<void>}){
 const [experiment,setExperiment]=useState(item.validation?.experiment??"Interview three "+item.audience.toLowerCase()+" about their current workaround.");
 const [success,setSuccess]=useState(item.validation?.success??"At least two describe the problem without prompting.");
 const [outcome,setOutcome]=useState<Outcome>(item.validation?.outcome??"pending");
 const [saving,setSaving]=useState(false);
 return <form className="validation" onSubmit={async e=>{e.preventDefault();setSaving(true);try{await onSave(experiment,success,outcome)}finally{setSaving(false)}}}>
 <div className="sectiontag">04 / VALIDATE</div><h3>Test the idea before you build it.</h3>
 <label>One small experiment<textarea maxLength={240} required value={experiment} onChange={e=>setExperiment(e.target.value)}/></label>
 <label>What would count as success?<textarea maxLength={240} required value={success} onChange={e=>setSuccess(e.target.value)}/></label>
 <label>Outcome<select value={outcome} onChange={e=>setOutcome(e.target.value as Outcome)}><option value="pending">Not tested yet</option><option value="validated">Evidence supports the idea</option><option value="rethink">Time to rethink or park</option></select></label>
 <button type="submit" className="secondary" disabled={saving}>{saving?"Saving…":"Save validation plan"}</button>
 {item.validation&&<p className="micro" role="status">Saved · {item.validation.outcome==="pending"?"Awaiting evidence":item.validation.outcome==="validated"?"Validated by you":"Needs a rethink"}</p>}
 </form>;
}
function App(){
 const ideas=useQuery(api.ideas.list,{workspace});
 const demo=useQuery(api.ideas.publicDemo,{});
 const focus=useQuery(api.ideas.currentFocus,{workspace});
 const add=useMutation(api.ideas.add),research=useMutation(api.ideas.research),park=useMutation(api.ideas.park),setFocus=useMutation(api.ideas.setFocus),clearFocus=useMutation(api.ideas.clearFocus),saveValidation=useMutation(api.ideas.saveValidation),loadExample=useMutation(api.ideas.loadExample);
 const [form,setForm]=useState(initial),[selected,setSelected]=useState<string|null>(null),[err,setErr]=useState(""),[busy,setBusy]=useState(false),[researchCode,setResearchCode]=useState(""),[showResearch,setShowResearch]=useState(false),[filter,setFilter]=useState<"active"|"parked"|"all">("active"),[notice,setNotice]=useState("");
 const active=ideas?.filter(x=>x.status!=="parked")??[];
 const sorted=[...(ideas??[])].sort((a,b)=>Number(a.status==="parked")-Number(b.status==="parked")||priority(b.value,b.novelty,b.effort)-priority(a.value,a.novelty,a.effort));
 const visible=sorted.filter(x=>filter==="all"||(filter==="parked"?x.status==="parked":x.status!=="parked"));
 const focused=ideas?.find(x=>x._id===focus?.ideaId);
 const item=ideas?.find(x=>x._id===selected)??visible[0]??sorted[0];
 const submit=async(e:React.FormEvent)=>{e.preventDefault();setErr("");setBusy(true);try{const id=await add({workspace,...form});setSelected(id);setFilter("active");setForm(initial);setNotice("Idea captured. You don't have to build it today.")}catch(e){setErr(e instanceof Error?e.message:"Could not add idea")}finally{setBusy(false)}};
 const act=async(fn:()=>Promise<unknown>,message?:string)=>{setErr("");try{await fn();if(message)setNotice(message)}catch(e){setErr(e instanceof Error?e.message:"Action failed")}};
 return <div className="shell">
 <header><div className="logo"><span className="mark">↯</span> sidequest<span className="dot">.</span></div><span className="pill"><i/> BUILD BREAK / WEEK 3</span></header>
 <section className="hero"><div><div className="eyebrow">FOCUS IS A FEATURE</div><h1>Great ideas.<br/><em>Fewer unfinished projects.</em></h1><p>Make room for the next great idea without losing the one you're building. Capture, research, choose a focus, then test.</p>
 <div className="hero-actions"><a className="primary" href="#capture">Capture a sidequest ↓</a>{ideas?.length===0&&<button className="secondary" disabled={busy} onClick={()=>{setBusy(true);void act(async()=>{const id=await loadExample({workspace});setSelected(id);setFilter("active")},"Example loaded. Pick a focus and test your idea.").finally(()=>setBusy(false))}}>Try the 60-second demo ↗</button>}</div></div>
 <aside className="focus-card"><div className="sectiontag"><span className="orbit"/> YOUR ONE THING</div>{focused?<><h2>{focused.title}</h2><p>{focused.validation?.experiment??"Choose one experiment to validate this idea."}</p><div className="focus-actions"><button className="primary" onClick={()=>{setSelected(focused._id);setFilter("active");document.getElementById("investigate")?.scrollIntoView({block:"start",behavior:"smooth"})}}>Open focus →</button><button className="secondary" onClick={()=>act(()=>clearFocus({workspace}),"Focus released.")}>Release</button></div></>:<><h2>One idea at a time.</h2><p>Pick the most promising sidequest. The others will still be here when you're ready.</p><span className="focus-empty">No focus selected</span></>}</aside></section>
 <div className="metrics"><div><b>{active.length}</b><span>Active ideas</span></div><div><b>{ideas?.filter(i=>i.status==="ready").length??0}</b><span>Researched</span></div><div><b>{ideas?.filter(i=>i.validation?.outcome==="validated").length??0}</b><span>Validated</span></div><div><b>{ideas?.filter(i=>i.status==="parked").length??0}</b><span>Parked safely</span></div></div>
 {err&&<div className="error" role="alert">{err}</div>}{notice&&<div className="notice" role="status">{notice}<button aria-label="Dismiss notice" onClick={()=>setNotice("")}>×</button></div>}
 <main className="grid">
 <section className="panel intake" id="capture"><div className="sectiontag">01 / CAPTURE</div><h2>New sidequest</h2><form onSubmit={submit}>
 <label>Idea<input maxLength={100} required placeholder="e.g. Data freshness watchdog" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>
 <label>Problem<textarea maxLength={400} required placeholder="Whose pain are you solving?" value={form.problem} onChange={e=>setForm({...form,problem:e.target.value})}/></label>
 <label>Audience<input maxLength={100} required placeholder="e.g. data engineering teams" value={form.audience} onChange={e=>setForm({...form,audience:e.target.value})}/></label>
 <div className="rubric">{(["value","novelty","effort"] as const).map(k=><label key={k}>{k==="effort"?"Effort (5 = hardest)":k==="value"?"Potential value":"Differentiation"} <span>{form[k]}/5</span><input aria-label={k} type="range" min={1} max={5} value={form[k]} onChange={e=>setForm({...form,[k]:Number(e.target.value)})}/></label>)}</div>
 <div className="score-preview"><span>Priority preview</span><b>{priority(form.value,form.novelty,form.effort)}/100</b></div><button disabled={busy} className="primary" type="submit">{busy?"Saving…":"Capture idea →"}</button><p className="micro">Workspace is private to your browser token. Avoid sensitive information; live research sends idea text to Firecrawl.</p></form></section>
 <section className="panel queue"><div className="sectiontag">02 / PRIORITIZE</div><h2>Idea queue</h2><div className="filters">{(["active","parked","all"] as const).map(f=><button key={f} className={filter===f?"active":""} aria-pressed={filter===f} onClick={()=>{setFilter(f);setSelected(null);setShowResearch(false)}}>{f}</button>)}</div><p className="micro">Your own inputs, not an AI prediction.</p>{ideas===undefined?<p>Loading…</p>:!visible.length?<div className="empty">{filter==="parked"?"No parked ideas.":"No sidequests yet. Add an idea or try the demo."}</div>:visible.map(x=><button className={"idea "+(item?._id===x._id?"selected":"")} key={x._id} onClick={()=>{setSelected(x._id);setShowResearch(false)}} aria-pressed={item?._id===x._id}><span className="score">{priority(x.value,x.novelty,x.effort)}</span><span><strong>{x.title}</strong><small>{x._id===focus?.ideaId?"✳ FOCUS · ":""}{x.status} · {verdict(x.value,x.novelty,x.effort)}</small></span></button>)}<details><summary>How is priority calculated?</summary><p className="micro">Value × 2 + differentiation + (6 − effort) × 2, scaled to 100.</p></details></section>
 <section className="panel evidence" id="investigate"><div className="sectiontag">03 / INVESTIGATE</div><h2>Decision workspace</h2>{!item?<div className="empty">Select an idea to investigate.</div>:<><div className="itemheading"><h3>{item.title}</h3><span className="tag">{priority(item.value,item.novelty,item.effort)}/100</span></div><p>{item.problem}</p><p className="micro">For {item.audience}</p><div className="insight"><b>{verdict(item.value,item.novelty,item.effort)}</b><p>{item.value>=4?"Promising value.":"Confirm the problem is painful enough."} {item.effort>=4?"Cut the scope to a single workflow before committing.":"Try a tiny prototype with one measurable success criterion."}</p></div>
 <div className="actions"><button className="primary" disabled={item.status==="parked"||item._id===focus?.ideaId} onClick={()=>act(()=>setFocus({workspace,id:item._id}),"One thing selected. Everything else can wait.")}>{item._id===focus?.ideaId?"✓ Current focus":focused?"Switch focus":"Make this my focus"}</button><button className="secondary" disabled={item.status==="researching"} onClick={()=>act(()=>park({workspace,id:item._id}),item.status==="parked"?"Idea restored.":"Idea parked. It's here when you need it.")}>{item.status==="parked"?"Restore":"Park idea"}</button></div>
 <h4>Competitive evidence <span className="partner-badge">FIRECRAWL</span></h4>
 <div className="actions"><button className="secondary" disabled={item.status==="researching"||item.status==="parked"} onClick={()=>setShowResearch(v=>!v)}>{item.status==="researching"?"Researching…":"Run live search ↗"}</button></div>
 {showResearch&&<div className="owner"><label>Owner research code<input type="password" autoComplete="off" value={researchCode} onChange={e=>setResearchCode(e.target.value)} placeholder="Owner-only code"/></label><button className="primary" disabled={!researchCode} onClick={()=>{setShowResearch(false);void act(()=>research({workspace,id:item._id,researchCode}));setResearchCode("")}}>Start live research</button><p className="micro">The demo includes captured data without spending API credits.</p></div>}
 {item.status==="researching"&&<p role="status" className="micro">Searching the public web through Firecrawl; results will appear automatically.</p>}
 {item.error&&<p className="error" role="alert">{item.error}</p>}
 {item.sources.length?<div><p className="micro">{item.researchMode==="sample"?"Saved public Firecrawl demo results. Not a new search.":"Search leads from Firecrawl. Review sources before drawing conclusions."}</p><Evidence sources={item.sources}/></div>:<p className="micro">No saved evidence yet. Find potential alternatives before investing time.</p>}
 <Validation key={item._id} item={item} onSave={(experiment,success,outcome)=>act(()=>saveValidation({workspace,id:item._id,experiment,success,outcome}),"Validation plan saved.")}/></>}</section>
 </main>
 {ideas?.length===0&&<DemoCard demo={demo??demoSnapshot} persisted={!!demo}/>}
 <footer><div><strong>sidequest.</strong> Build less. Finish more.</div><span>Convex realtime database + Firecrawl research</span></footer></div>
}
const url=import.meta.env.VITE_CONVEX_URL;
createRoot(document.getElementById("root")!).render(url?<ConvexProvider client={new ConvexReactClient(url)}><App/></ConvexProvider>:<div className="shell"><header><div className="logo"><span className="mark">↯</span> sidequest<span className="dot">.</span></div><span className="pill">BUILD BREAK / WEEK 3</span></header><section className="hero"><div><h1>Great ideas.<br/><em>Fewer unfinished projects.</em></h1><p>Preview mode. Connect a Convex deployment to enable the interactive queue and live owner research.</p></div></section><DemoCard demo={demoSnapshot}/></div>);
