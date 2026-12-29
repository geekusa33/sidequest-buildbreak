# Hackathon log
- **Project:** Sidequest
- **Event:** Build Break
- **What it does:** Captures side-project ideas, searches the web for existing alternatives, and gives an AI verdict (build, validate or park) grounded in those results.
- **Live app:** https://giant-seal-519.convex.site/
- **Repo:** https://github.com/geekusa33/sidequest-buildbreak
- **Frontend:** Other (React/Vite single page served by a Convex HTTP action)
- **Convex deployment:** https://giant-seal-519.convex.cloud
- **Components:** none
- **Partner stack:** convex, firecrawl, workos, sentry
- **Convex features:** schema, tables, indexes, queries, realtime queries, mutations, actions, internal functions, scheduled functions, HTTP actions, custom JWT auth
- **Auth:** WorkOS AuthKit (`@workos-inc/authkit-react` + `@convex-dev/workos`, JWT verified by Convex)
- **AI models:** gpt-5.4-mini (OpenAI chat completions, structured outputs)
- **Started:** Sat 2026-12-26 11:59 AM PST (UTC-08:00)
- **Last updated:** Tue 2026-12-29 PST (UTC-08:00)

## Partner evidence
- **Convex:** auth-scoped ideas with realtime queries, daily quota table, scheduled research action, HTTP action serving the app (`convex/schema.ts`, `convex/ideas.ts`, `convex/research.ts`, `convex/http.ts`, `convex/auth.config.ts`, `src/main.tsx`)
- **Firecrawl:** server-side v2 search returns up to five normalised source leads that ground the verdict (`convex/research.ts`, `convex/lib/researchUtils.ts`)
- **WorkOS:** AuthKit hosted sign-in in the browser and WorkOS JWT verification in Convex (`src/main.tsx`, `convex/auth.config.ts`, `convex/config.ts`, `package.json`)
- **Sentry:** `@sentry/react` error boundary and init in the browser, envelope reporter for backend failures (`src/main.tsx`, `convex/lib/sentry.ts`, `convex/research.ts`, `convex/diagnostics.ts`)

## Log

### 2026-12-26 - 7eca9bc
Built the mobile-friendly idea capture, priority queue and evidence view. Added workspace isolation, owner-only research, global daily cap, and a read-only fictional example. Six automated tests pass, including the mocked successful and failed scheduled research workflows.

Deployed the React frontend with a Convex HTTP action and the Convex backend on a temporary cloud development project. Confirmed a fictional idea persisted across a real browser reload. Live scheduled Firecrawl search returned five leads, written back to Convex; verified the public demo query returned the saved sources. Wrong research code was rejected, and a separate workspace could not read the idea. Later on December 26, the Sidequest Convex project was claimed by its owner. The same live app returned HTTP 200 and its read-only fictional demo still served the five saved Firecrawl leads. Sidequest was submitted to Build Break Week 2, passed review, and was listed in the [official gallery](https://buildbreak.sh/gallery) on December 26.

### 2026-12-29 - 0e8d2ad
Week 3 upgrade. Research is now two steps in one scheduled action: Firecrawl search,
then an OpenAI verdict (build a small test / validate first / park it) with confidence,
crowdedness, closest alternatives, risks and a next test. The model answers with a strict
JSON schema and the server drops any citation that doesn't match a real search result.
Replaced the browser workspace token and owner code with WorkOS AuthKit sign-in; Convex
verifies the WorkOS JWT and every query and mutation is scoped to the signed-in user.
Added Sentry in the browser and a backend envelope reporter, per-user (5/day) and global
(40/day) research caps, an MIT license and an AI-use disclosure. 13 tests pass
(`convex/lib/verdict.ts`, `convex/ideas.ts`, `convex/research.ts`, `src/main.tsx`, `tests/`).

Deployed to the Convex production deployment giant-seal-519. Verified there: the page
serves over HTTPS, the sign-in button reaches the WorkOS AuthKit page, a real Firecrawl
search plus `gpt-5.4-mini` verdict ran for the fictional "Data freshness watchdog" example
and was published to the landing page, and a backend test error reached the Sentry
project.


### 2026-12-29 — production judge walkthrough

Added a public, signed-out three-outcome walkthrough for fictional ideas. Existing
saved research is shown with original sources, model and date; manually prepared
illustrations are labeled as such until additional genuine examples are
published by the owner. Public reads neither start new research nor modify
workspace data or quotas. Verified the existing server-side Firecrawl API-key
authorization and handling of a quota/rate-limit response, including regression
tests. 18 automated tests and the production-targeted hosted build pass.

Released the tested walkthrough to `giant-seal-519` from commit [`2aa971c`](https://github.com/geekusa33/sidequest-buildbreak/commit/2aa971cdcbe33b92adc3a54011114edd1b2e8580). The [live signed-out walkthrough](https://giant-seal-519.convex.site/#try-sidequest) was verified in an anonymous browser: all three selections switch correctly, the original sourced example remains available, and example switching created no new Firecrawl requests or charges. The two illustrative examples are intentionally not represented as live AI analyses.

Configured a server-side, search-only Firecrawl API key for the production deployment. A separate fictional Iceberg schema drift watchdog evaluation produced a real `Validate first` verdict; the Firecrawl activity log matched the exact search and recorded a two-credit charge. The temporary deploy credential was revoked after the successful deployment. Source code remains on the dedicated `week3-judge-demo` branch; no merge to `main` was performed.
