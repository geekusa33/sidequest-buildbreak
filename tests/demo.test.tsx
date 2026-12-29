import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { demoChoices, DemoSection } from "../src/demo";

const saved = {
  title: "Saved example",
  problem: "A fictional team needs fresh data.",
  audience: "Data teams",
  sources: [{ title: "Saved source", url: "https://example.com", description: "Result snippet" }],
  researchedAt: 1798545600000,
  verdict: {
    decision: "validate" as const,
    confidence: 72, summary: "Validate before building.", crowdedness: "contested" as const,
    alternatives: [{ source: 0, why: "Same job" }], risks: ["Competition"], nextTest: "Talk to five teams.",
    model: "gpt-test", generatedAt: 1798545600000,
  },
};

it("shows a no-account demo with three distinct outcome choices when no records exist", () => {
  const choices = demoChoices([]);
  expect(Object.keys(choices)).toEqual(["build", "validate", "park"]);
  expect(Object.values(choices).every(x => x.kind === "illustrative")).toBe(true);
  expect(choices.park.sources.length).toBeGreaterThan(0);
  const html = renderToStaticMarkup(<DemoSection records={[]} />);
  expect(html).toContain("NO ACCOUNT NEEDED");
  for (const choice of ["Build a small test", "Validate first", "Park it"]) expect(html).toContain(choice);
  expect(html).toContain("Hand-curated walkthrough");
  expect(html).not.toContain("% confident");
  expect(html).toContain("dbt freshness");
});

it("prefers the latest genuine saved example with its original verdict, date and source links", () => {
  const choices = demoChoices([saved, { ...saved, title: "Old example" }]);
  expect(choices.validate.kind).toBe("published");
  expect(choices.validate.title).toBe("Saved example");
  expect(choices.build.kind).toBe("illustrative");
  const html = renderToStaticMarkup(<DemoSection records={[saved]} />);
  expect(html).toContain("SAVED FIRECRAWL + AI EXAMPLE");
  expect(html).toContain("72% confident");
  expect(html).toContain("https://example.com");
  expect(html).toContain("Talk to five teams.");
  expect(html).toContain("stored in Convex");
});

it("uses an owner's actual AI outcome instead of relabeling a demo to force a decision", () => {
  const choices = demoChoices([{ ...saved, verdict: { ...saved.verdict, decision: "park" } }]);
  expect(choices.park.kind).toBe("published");
  expect(choices.validate.kind).toBe("illustrative");
  expect(choices.park.verdict.decision).toBe("park");
});
