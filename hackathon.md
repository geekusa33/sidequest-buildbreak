# Hackathon log
- **Project:** Sidequest
- **Event:** Build Break
- **What it does:** Captures, prioritizes, and investigates side-project ideas, then helps builders decide what to validate or park.
- **Live app:** https://hallowed-gull-45.convex.site/
- **Repo:** https://github.com/geekusa33/sidequest-buildbreak
- **Frontend:** Other (React/Vite via Convex HTTP action)
- **Convex deployment:** https://hallowed-gull-45.convex.cloud
- **Components:** none
- **Partner stack:** convex, firecrawl
- **Convex features:** schema, tables, indexes, queries, realtime queries, mutations, actions, scheduled functions, HTTP actions
- **Auth:** Other (random browser workspace capability, owner-only research code; prototype)
- **AI models:** none
- **Started:** 2026-12-26T19:59:03Z
- **Last updated:** 2026-12-26T20:57:42Z

## Partner evidence
- **Convex:** live queue with reactive queries, persisted state and scheduled research (`convex/schema.ts`, `convex/ideas.ts`, `convex/http.ts`, `src/main.tsx`)
- **Firecrawl:** server-side v2 search returns bounded source leads (`convex/research.ts`, `convex/researchUtils.ts`)

## Log

### 2026-12-26 - 7eca9bc
Built the mobile-friendly idea capture, priority queue and evidence view. Added workspace isolation, owner-only research, global daily cap, and a read-only fictional example. Six automated tests pass, including the mocked successful and failed scheduled research workflows.

Deployed the React frontend with a Convex HTTP action and the Convex backend on a temporary cloud development project. Confirmed a fictional idea persisted across a real browser reload. Live scheduled Firecrawl search returned five leads, written back to Convex; verified the public demo query returned the saved sources. Wrong research code was rejected, and a separate workspace could not read the idea. Later on December 26, the Sidequest Convex project was claimed by its owner. The same live app returned HTTP 200 and its read-only fictional demo still served the five saved Firecrawl leads. Sidequest was submitted to Build Break Week 2, passed review, and was listed in the [official gallery](https://buildbreak.sh/gallery) on December 26.

### 2026-12-29 — Week 3 focus sprint (candidate branch, not deployed)
Redesigned the decision workspace around a single commitment instead of adding more ideas. Convex now stores an exclusive focus per browser workspace, editable validation experiments and outcomes, and an isolated sample loader that copies captured public Firecrawl research with accurate provenance. The sample does not spend API quota. The dashboard now distinguishes active, researched, validated, and parked ideas, provides a score preview and focus card, and supports queue filters. Nine tests and TypeScript/Vite build passed; live integration and responsive visual verification remain to be done after the owner deploys the candidate. The previous Week 2 entry was withdrawn at Andrew's request; the live deployment remains unchanged.

Handoff QA: added a clean-deployment fallback to the existing checked-in public research snapshot, plus a regression test covering sample evidence, focus and validation persistence with no network call. Ten tests and production build pass. No deployment or main-branch changes.
