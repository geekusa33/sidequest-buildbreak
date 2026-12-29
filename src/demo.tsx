import React, { useState } from "react";
import type { Doc } from "../convex/_generated/dataModel";

export type Source = { title: string; url: string; description: string };
export type Verdict = NonNullable<Doc<"ideas">["verdict"]>;
type Decision = Verdict["decision"];
type Advice = Pick<Verdict, "decision" | "summary" | "crowdedness" | "alternatives" | "risks" | "nextTest">;
type Example = {
  title: string;
  problem: string;
  audience?: string;
  sources: Source[];
} & (
  | { kind: "published"; verdict: Verdict; researchedAt: number }
  | { kind: "illustrative"; verdict: Advice }
);
type Published = Pick<Doc<"demo">, "title" | "problem" | "audience" | "sources" | "verdict" | "researchedAt">;

export const LABEL: Record<Decision, string> = {
  build: "Build a small test",
  validate: "Validate first",
  park: "Park it",
};

// Hand-curated fictional examples with links to primary sources. These are not
// purported Firecrawl results or AI verdicts. Owner-published records replace
// them by their actual decision as more real research becomes available.
const illustrations: Record<Decision, Example> = {
  build: {
    kind: "illustrative", title: "Access-key CSV age report",
    problem: "A small AWS team wants a local report that turns exported IAM credential data into a short review list without installing another service.",
    audience: "Small AWS platform teams",
    sources: [
      { title: "AWS IAM credential reports", url: "https://docs.aws.amazon.com/IAM/latest/UserGuide/id_credentials_getting-report.html", description: "AWS exports credential metadata as a report, including access-key activity." },
      { title: "AWS Config unused-credentials rule", url: "https://docs.aws.amazon.com/config/latest/developerguide/iam-user-unused-credentials-check.html", description: "AWS Config already detects unused IAM passwords and active access keys." },
    ],
    verdict: {
      decision: "build", crowdedness: "contested",
      summary: "A tiny local report is a manageable test, not a new security platform. Confirm that it saves a team time compared with using its existing AWS tools.",
      alternatives: [{ source: 0, why: "Existing metadata to build the report from." }, { source: 1, why: "A managed alternative to compare against." }],
      risks: ["Teams may already use AWS Config.", "Avoid collecting secret values; use metadata only."],
      nextTest: "Use synthetic credential metadata to make a local CSV-to-report prototype in one evening. Ask two engineers whether it improves their current review.",
    },
  },
  validate: {
    kind: "illustrative", title: "Data freshness watchdog",
    problem: "A fictional small data team needs simple visibility into stale datasets before a dashboard breaks.",
    audience: "Small data engineering teams",
    sources: [
      { title: "dbt freshness", url: "https://docs.getdbt.com/reference/resource-configs/freshness", description: "dbt supports configurable data freshness thresholds." },
      { title: "Great Expectations freshness checks", url: "https://docs.greatexpectations.io/docs/reference/learn/data_quality_use_cases/freshness/", description: "GX Core offers checks to detect stale datasets." },
    ],
    verdict: {
      decision: "validate", crowdedness: "contested",
      summary: "Existing tools already cover part of this job. Find a narrow audience for a simpler workflow before building more software.",
      alternatives: [{ source: 0, why: "Built-in checks compete with a standalone watchdog." }, { source: 1, why: "Another established way to express freshness expectations." }],
      risks: ["A standalone tool may duplicate existing pipeline checks.", "Noisy notifications could discourage adoption."],
      nextTest: "Interview five small data teams about missed freshness incidents, their current checks and what would make a standalone tool worth adopting.",
    },
  },
  park: {
    kind: "illustrative", title: "Generic habit tracker",
    problem: "Build a mobile app with daily reminders, streaks and a checklist, without a specific niche or different workflow.",
    audience: "General productivity-app users",
    sources: [
      { title: "Habitica features", url: "https://habitica.com/static/features", description: "Habitica offers gamified task tracking." },
      { title: "Loop Habit Tracker", url: "https://github.com/isoron/uhabits", description: "An open-source Android habit tracker with scheduling, reminders and tracking statistics." },
    ],
    verdict: {
      decision: "park", crowdedness: "crowded",
      summary: "These examples already address the core job. Without a specific unsolved problem, a generic recreation does not merit your next free evening.",
      alternatives: [{ source: 0, why: "Established task and habit tracking with engagement features." }, { source: 1, why: "An open-source option with the basic tracking features." }],
      risks: ["Unclear differentiator.", "Mobile app maintenance would compete with other projects."],
      nextTest: "Try the existing tools for a week. Reopen the idea only if a specific recurring problem remains unsolved.",
    },
  },
};

export function demoChoices(records: Published[] = []): Record<Decision, Example> {
  const choices = { ...illustrations };
  // The query returns newest first. Only the newest genuinely published
  // example per actual verdict should take that slot.
  const seen = new Set<Decision>();
  for (const record of records) {
    if (!record.verdict || !record.sources.length || seen.has(record.verdict.decision)) continue;
    seen.add(record.verdict.decision);
    choices[record.verdict.decision] = { ...record, kind: "published", verdict: record.verdict };
  }
  return choices;
}

export function VerdictCard({ v, sources, illustrative = false }: { v: Verdict | Advice; sources: Source[]; illustrative?: boolean }) {
  return <div className={"verdict " + v.decision}>
    <div className="vhead"><span className="badge">{LABEL[v.decision]}</span><span className="micro">{!illustrative && "confidence" in v ? `${v.confidence}% confident · market looks ${v.crowdedness}` : "Illustrative decision · not a scored market analysis"}</span></div>
    <p className="vsum">{v.summary}</p>
    {v.alternatives.length > 0 && <><h5>Closest alternatives</h5><ul>{v.alternatives.map(a => { const s = sources[a.source]; return s ? <li key={a.source}><a href={s.url} target="_blank" rel="noopener noreferrer">[{a.source}] {s.title} ↗</a> <span>{a.why}</span></li> : null; })}</ul></>}
    {v.risks.length > 0 && <><h5>Risks</h5><ul>{v.risks.map(r => <li key={r}>{r}</li>)}</ul></>}
    <h5>Next test</h5><p className="next">{v.nextTest}</p>
    <p className="micro">{!illustrative && "model" in v ? `AI verdict by ${v.model}, grounded in the retrieved search results and the builder's scores. Check the sources before you decide.` : "Hand-curated walkthrough with real reference links. No live search, AI result or measured confidence is claimed."}</p>
  </div>;
}

export function DemoSection({ records }: { records?: Published[] }) {
  const [decision, setDecision] = useState<Decision>("validate");
  const choices = demoChoices(records);
  const demo = choices[decision];
  return <section id="try-sidequest" className="panel demo" aria-labelledby="demo-heading">
    <div className="sectiontag">TRY SIDEQUEST / NO ACCOUNT NEEDED</div>
    <h2 id="demo-heading">Three ideas. Three different next steps.</h2>
    <p>Choose a fictional idea to see how a decision, evidence and an experiment fit together. This read-only walkthrough uses saved examples, not a new API run.</p>
    <div className="demo-choices" aria-label="Choose a sample idea">
      {(["build", "validate", "park"] as const).map(d => <button type="button" className={"demo-choice " + (d === decision ? "selected" : "")} key={d} aria-pressed={d === decision} onClick={() => setDecision(d)}>
        <span className={"demo-decision " + d}>{LABEL[d]}</span><strong>{choices[d].title}</strong><small>{choices[d].kind === "published" ? "Saved Firecrawl + AI result" : "Illustrative walkthrough"}</small>
      </button>)}
    </div>
    <div className="demo-content" aria-live="polite">
      <div className="sectiontag">{demo.kind === "published" ? "SAVED FIRECRAWL + AI EXAMPLE / FICTIONAL IDEA" : "ILLUSTRATIVE WALKTHROUGH / FICTIONAL IDEA"}</div>
      <h3>{demo.title}</h3><p>{demo.problem}</p>{demo.audience && <p className="micro">Audience: {demo.audience}</p>}
      <VerdictCard v={demo.verdict} sources={demo.sources} illustrative={demo.kind === "illustrative"} />
      {demo.kind === "published" && <p className="micro">A real Firecrawl search and OpenAI verdict, run {new Date(demo.researchedAt).toLocaleDateString()} and stored in Convex.</p>}
      {demo.kind === "illustrative" && <p className="micro">The linked references are real; this example is a manually prepared scenario, not an actual Firecrawl or OpenAI run.</p>}
    </div>
  </section>;
}
