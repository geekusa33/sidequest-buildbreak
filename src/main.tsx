import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import * as Sentry from "@sentry/react";
import { ConvexHttpClient } from "convex/browser";
import { ConvexReactClient, useQuery, useMutation, useConvexAuth } from "convex/react";
import { AuthKitProvider, useAuth } from "@workos-inc/authkit-react";
import { ConvexProviderWithAuthKit } from "@convex-dev/workos";
import { api } from "../convex/_generated/api";
import type { Doc } from "../convex/_generated/dataModel";
import { priority, verdict as rubricVerdict } from "./ranking";
import "./style.css";

const convexUrl = import.meta.env.VITE_CONVEX_URL as string | undefined;
const sentryDsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;
if (sentryDsn) Sentry.init({ dsn: sentryDsn, environment: import.meta.env.MODE });

type Source = { title: string; url: string; description: string };
type Verdict = NonNullable<Doc<"ideas">["verdict"]>;
const initial = { title: "", problem: "", audience: "", effort: 3, value: 3, novelty: 3 };
const LABEL: Record<Verdict["decision"], string> = { build: "Build a small test", validate: "Validate first", park: "Park it" };
const STEP: Record<string, string> = { queued: "not researched", researching: "searching the web…", judging: "AI is weighing it…", ready: "verdict ready", failed: "research failed", parked: "parked" };

function Logo() { return <div className="logo"><span className="mark">↯</span> sidequest<span className="dot">.</span></div>; }

function VerdictCard({ v, sources }: { v: Verdict; sources: Source[] }) {
  return <div className={"verdict " + v.decision}>
    <div className="vhead"><span className="badge">{LABEL[v.decision]}</span><span className="micro">{v.confidence}% confident · market looks {v.crowdedness}</span></div>
    <p className="vsum">{v.summary}</p>
    {v.alternatives.length > 0 && <><h5>Closest alternatives</h5><ul>{v.alternatives.map(a => { const s = sources[a.source]; return s ? <li key={a.source}><a href={s.url} target="_blank" rel="noopener noreferrer">[{a.source}] {s.title} ↗</a> <span>{a.why}</span></li> : null; })}</ul></>}
    {v.risks.length > 0 && <><h5>Risks</h5><ul>{v.risks.map(r => <li key={r}>{r}</li>)}</ul></>}
    <h5>Next test</h5><p className="next">{v.nextTest}</p>
    <p className="micro">AI verdict by {v.model}, grounded only in the search results below and your scores. Check the sources before you decide.</p>
  </div>;
}

function Sources({ sources }: { sources: Source[] }) {
  return <div><h4>Firecrawl search results</h4>{!sources.length ? <p>No usable search results. Try a more specific idea.</p> : sources.map((s, i) => <article key={s.url} className="source"><a href={s.url} target="_blank" rel="noopener noreferrer">[{i}] {s.title} ↗</a><p>{s.description.slice(0, 220) || new URL(s.url).hostname}</p></article>)}</div>;
}

function DemoCard() {
  const demo = useQuery(api.ideas.publicDemo, {});
  if (!demo) return null;
  return <section className="panel demo"><div className="sectiontag">LIVE EXAMPLE / FICTIONAL IDEA</div><h2>{demo.title}</h2><p>{demo.problem}</p>
    {demo.verdict && <VerdictCard v={demo.verdict} sources={demo.sources} />}
    <p className="micro">A real Firecrawl search and OpenAI verdict, run {new Date(demo.researchedAt).toLocaleDateString()} and stored in Convex.</p></section>;
}

function SignedOut() {
  const { signIn } = useAuth();
  return <>
    <section className="hero"><div className="eyebrow">FOCUS IS A FEATURE</div><h1>Great ideas.<br /><em>Fewer unfinished projects.</em></h1>
      <p>Drop in a side-project idea. Sidequest searches the web for what already exists, then an AI gives you a straight verdict: build it, validate it, or park it.</p>
      <div className="actions"><button className="primary big" onClick={() => void signIn()}>Sign in to start your queue →</button></div>
      <p className="micro">Free sign-in with WorkOS AuthKit. Your ideas are private to your account.</p></section>
    <DemoCard />
  </>;
}

function Workspace() {
  const { user, signOut } = useAuth();
  const ideas = useQuery(api.ideas.list, {});
  const left = useQuery(api.ideas.remaining, {});
  const add = useMutation(api.ideas.add), research = useMutation(api.ideas.research), park = useMutation(api.ideas.park), remove = useMutation(api.ideas.remove);
  const [form, setForm] = useState(initial), [selected, setSelected] = useState<string | null>(null), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const sorted = [...(ideas ?? [])].sort((a, b) => Number(a.status === "parked") - Number(b.status === "parked") || priority(b.value, b.novelty, b.effort) - priority(a.value, a.novelty, a.effort));
  const item = ideas?.find(x => x._id === selected) ?? sorted[0];
  useEffect(() => { if (user) Sentry.setUser({ id: user.id }); }, [user]);
  useEffect(() => { if (!selected && sorted[0]) setSelected(sorted[0]._id); }, [ideas]);
  const act = async (fn: () => Promise<unknown>) => { setErr(""); try { await fn(); } catch (e) { setErr(e instanceof Error ? e.message.replace(/^.*Uncaught Error: /s, "").split("\n")[0] : "Action failed"); } };
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); await act(async () => { const id = await add(form); setSelected(id); setForm(initial); }); setBusy(false); };
  const working = item && (item.status === "researching" || item.status === "judging");
  return <>
    <div className="userbar"><span>Signed in as <b>{user?.firstName || "builder"}</b></span><span className="micro">{left ?? "…"} research runs left today</span><button className="secondary small" onClick={() => signOut()}>Sign out</button></div>
    {err && <div className="error" role="alert">{err}</div>}
    <main className="grid">
      <section className="panel intake"><div className="sectiontag">01 / CAPTURE</div><h2>New sidequest</h2><form onSubmit={submit}>
        <label>Idea<input maxLength={100} required placeholder="e.g. Data freshness watchdog" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></label>
        <label>Problem<textarea maxLength={400} required placeholder="Whose pain are you solving?" value={form.problem} onChange={e => setForm({ ...form, problem: e.target.value })} /></label>
        <label>Audience<input maxLength={100} required placeholder="e.g. data engineering teams" value={form.audience} onChange={e => setForm({ ...form, audience: e.target.value })} /></label>
        <div className="rubric">{(["value", "novelty", "effort"] as const).map(k => <label key={k}>{k === "effort" ? "Effort (5 = hardest)" : k === "value" ? "Potential value" : "Differentiation"} <span>{form[k]}/5</span><input aria-label={k} type="range" min={1} max={5} value={form[k]} onChange={e => setForm({ ...form, [k]: Number(e.target.value) })} /></label>)}</div>
        <button disabled={busy} className="primary" type="submit">{busy ? "Saving…" : "Capture idea →"}</button>
        <p className="micro">Avoid sensitive information: research sends your idea text to Firecrawl and OpenAI.</p></form></section>
      <section className="panel queue"><div className="sectiontag">02 / PRIORITIZE</div><h2>Idea queue</h2><p className="micro">Your score = value × 2 + differentiation + ease × 2. The AI verdict is separate.</p>
        {ideas === undefined ? <p>Loading…</p> : !sorted.length ? <div className="empty">No sidequests yet. Add your first idea.</div> : sorted.map(x => <button className={"idea " + (item?._id === x._id ? "selected" : "")} key={x._id} onClick={() => setSelected(x._id)} aria-pressed={item?._id === x._id}><span className="score">{priority(x.value, x.novelty, x.effort)}</span><span><strong>{x.title}</strong><small>{x.verdict ? "AI: " + LABEL[x.verdict.decision] : STEP[x.status]}</small></span></button>)}</section>
      <section className="panel evidence"><div className="sectiontag">03 / INVESTIGATE</div><h2>Research + verdict</h2>{!item ? <div className="empty">Select an idea to investigate.</div> : <>
        <h3>{item.title}</h3><p>{item.problem}</p>
        <div className="insight"><b>Your rubric: {rubricVerdict(item.value, item.novelty, item.effort)}</b><p>Value {item.value}/5 · differentiation {item.novelty}/5 · effort {item.effort}/5</p></div>
        <div className="actions">
          <button className="primary" disabled={!!working || item.status === "parked"} onClick={() => act(() => research({ id: item._id }))}>{working ? STEP[item.status] : item.verdict ? "Re-run research + verdict" : "Research + AI verdict ↯"}</button>
          <button className="secondary" disabled={!!working} onClick={() => act(() => park({ id: item._id }))}>{item.status === "parked" ? "Restore" : "Park"}</button>
          <button className="secondary" disabled={!!working} onClick={() => { if (confirm("Delete this idea?")) void act(() => remove({ id: item._id })); }}>Delete</button>
        </div>
        {working && <div className="progress" role="status"><span className={item.status === "researching" ? "on" : "done"}>1. Firecrawl searches the web</span><span className={item.status === "judging" ? "on" : ""}>2. OpenAI weighs the evidence</span></div>}
        {item.error && <p className="error" role="alert">{item.error}</p>}
        {item.verdict && <VerdictCard v={item.verdict} sources={item.sources} />}
        {(item.status === "ready" || item.status === "parked") && item.sources && (item.sources.length > 0 || item.verdict) && <Sources sources={item.sources} />}
      </>}</section>
    </main>
  </>;
}

function App() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  return <div className="shell">
    <header><Logo /><span className="pill">BUILD BREAK / WEEK 3</span></header>
    {isLoading ? <p className="loading">Loading…</p> : isAuthenticated ? <Workspace /> : <SignedOut />}
    <footer>Built with Convex <span>+</span> Firecrawl <span>+</span> WorkOS <span>+</span> Sentry · AI verdicts by OpenAI · <a href="https://github.com/geekusa33/sidequest-buildbreak" target="_blank" rel="noopener noreferrer">source (MIT)</a></footer>
  </div>;
}

async function boot() {
  const root = createRoot(document.getElementById("root")!);
  if (!convexUrl) { root.render(<div className="shell"><header><Logo /></header><p>Set VITE_CONVEX_URL to run Sidequest.</p></div>); return; }
  const convex = new ConvexReactClient(convexUrl);
  const { workosClientId } = await new ConvexHttpClient(convexUrl).query(api.config.publicConfig, {});
  if (!workosClientId) { root.render(<div className="shell"><header><Logo /></header><p className="error">Sign-in is not configured on this deployment (WORKOS_CLIENT_ID).</p></div>); return; }
  root.render(<Sentry.ErrorBoundary fallback={<p className="error">Something broke on this page. The error was reported. Please reload.</p>}>
    <AuthKitProvider clientId={workosClientId} redirectUri={window.location.origin + "/"} devMode={true} onRedirectCallback={() => window.history.replaceState({}, "", "/")}>
      <ConvexProviderWithAuthKit client={convex} useAuth={useAuth}><App /></ConvexProviderWithAuthKit>
    </AuthKitProvider>
  </Sentry.ErrorBoundary>);
}
boot().catch(e => { Sentry.captureException(e); document.getElementById("root")!.textContent = "Sidequest could not start. The error was reported."; });
