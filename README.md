# Sidequest

**Great ideas. Fewer unfinished projects.** Sidequest helps builders decide which side project deserves their next free evening. Capture an idea, and Sidequest searches the web for what already exists (Firecrawl), then an AI gives a straight verdict grounded in those results (OpenAI): **build a small test**, **validate first**, or **park it**, with the closest alternatives, risks, and one concrete test to run this week.

**Live app:** https://giant-seal-519.convex.site/ (Convex production deployment)

## What's new in the Week 3 version

| | Week 2 | Week 3 |
|---|---|---|
| Verdict | Fixed score formula only | OpenAI verdict grounded in the Firecrawl results (structured JSON, citations checked server-side), shown next to the builder's own rubric score |
| Identity | Random browser token + owner-only research code | Real sign-in with WorkOS AuthKit; Convex verifies the WorkOS JWT and every idea is scoped to its owner |
| Errors | None | Sentry in the browser (`@sentry/react`) and a server-side Sentry envelope reporter for Firecrawl/OpenAI failures |
| Hosting | Convex dev deployment | Convex production deployment |
| Limits | 20 research calls/day for the owner | 5 research runs per user per day, 40 across the app, 60 s cooldown per idea |
| License / docs | none | MIT, AI-use disclosure, build log |

## How it works

1. **Sign in** with WorkOS AuthKit (`@workos-inc/authkit-react`). `ConvexProviderWithAuthKit` (`@convex-dev/workos`) passes the access token to Convex, and `convex/auth.config.ts` verifies it against WorkOS's JWKS.
2. **Capture** an idea with a problem, audience and three 1–5 self-scores. Ideas live in a Convex table indexed by the WorkOS user id; queries return only your own.
3. **Research + AI verdict.** A mutation checks the daily caps and schedules an action (`convex/research.ts`):
   - Firecrawl v2 search returns up to 5 web results, normalised and de-duplicated (`convex/lib/researchUtils.ts`). The idea moves to `judging` and the UI updates live.
   - OpenAI (`gpt-5.4-mini` by default, `OPENAI_MODEL` to override) gets the idea, the self-scores and the numbered results, marked as untrusted text, and must answer with a strict JSON schema (`convex/lib/verdict.ts`). The server clamps confidence, keeps at most 3 risks, and drops any citation that doesn't point to a real result, so the verdict can't invent sources.
   - If Firecrawl fails, the idea is marked failed with no made-up evidence. If OpenAI fails, the sources are kept and the error is shown. Both failures are reported to Sentry.
4. **Decide.** Park, restore or delete ideas. The queue is sorted by your own rubric score; the AI verdict sits beside it, never replacing it.

The signed-out landing page includes a **Try Sidequest** walkthrough with three fictional ideas, one for each outcome (build, validate, park). A real, owner-published Firecrawl/OpenAI result takes precedence over that outcome's clearly labeled illustrative walkthrough. The existing "Data freshness watchdog" result remains available, including its original sources and research date. The demonstration only reads intentionally published examples and performs no new search, AI call, quota update, or workspace write.

To replace illustrative examples with actual saved results, an owner with Convex deployment access can run the existing internal `ideas:seedDemo` mutation with fictional idea data, wait for the scheduled research to complete, then call `ideas:publishDemo` with the returned idea ID. The gallery selects the newest published result for each *actual* verdict; an example is not relabeled to force a particular decision. This owner operation intentionally consumes Firecrawl and OpenAI credits.

## Run it yourself

Requires Node 22+.

1. `npm ci`
2. `npx convex dev` to create a deployment and generate types.
3. In the Convex dashboard (deployment settings → environment variables) set:
   - `WORKOS_CLIENT_ID`: your WorkOS client ID (public value)
   - `OPENAI_API_KEY`: OpenAI key (server-side only)
   - `FIRECRAWL_API_KEY`: recommended for production and stored **server-side only**; signed-in research uses this key if configured. Keyless access is a limited fallback. Never put the key in a `VITE_` variable or source code.
   - optional `SENTRY_DSN`, `OPENAI_MODEL`
4. In WorkOS, add your app's origin as a redirect URI (`https://<deployment>.convex.site/`) and as a CORS origin.
5. Build the single-page frontend into the Convex HTTP action and deploy:
   ```
   VITE_CONVEX_URL=https://<deployment>.convex.cloud VITE_SENTRY_DSN=<browser DSN> npm run build:hosted
   npx convex deploy
   ```
   `convex/http.ts` serves the page at `/` with a strict Content Security Policy (only Convex, WorkOS and Sentry ingest are reachable).

For local frontend development use `npm run dev` with `VITE_CONVEX_URL` set (AuthKit dev mode works on localhost).

## Tests

`npm test` runs 18 tests with `convex-test` and Vitest: sign-in required, per-user isolation, the full Firecrawl → OpenAI pipeline with mocked providers, dropped fake citations, OpenAI failure keeping sources, Firecrawl failure fabricating nothing, the per-user daily cap, prompt construction and verdict parsing, configured Firecrawl bearer authorization, the read-only public demo query, and rendered demo provenance and outcome selection. `npm run build` type-checks and builds.

## Privacy and limits

- Idea text is sent to Firecrawl (search) and OpenAI (verdict). Don't enter anything sensitive.
- No secret is in the repository or the browser bundle: API keys live only in Convex environment variables. The WorkOS client ID and Sentry browser DSN are public by design.
- The browser Sentry SDK sends errors only, with the WorkOS user id and no email.
- AuthKit runs in dev mode (refresh token in localStorage) because the app is served from a `convex.site` domain without a custom auth domain. A production edition would use a custom domain and cookie sessions.
- Search results are leads, not a verified competitor analysis. Check the sources before deciding.

## AI use disclosure

This project was built with AI assistance. The first version (December 26) was built with an AI coding assistant, and the Week 3 upgrade (AI verdicts, WorkOS sign-in, Sentry, production deploy, tests and docs) was written by Hark, an AI assistant, at Andrew Kalik's direction, and reviewed and tested by running it. The app itself uses OpenAI's API at runtime to write verdicts, and labels every verdict as AI-generated with the model name.

## Credits

Built for [Build Break](https://buildbreak.sh) with Convex, Firecrawl, WorkOS and Sentry. AI verdicts by OpenAI. Build log: [hackathon.md](hackathon.md).

## License

[MIT](LICENSE) © 2026 Andrew Kalik
