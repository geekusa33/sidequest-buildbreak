# Sidequest
**Great ideas. Fewer unfinished projects.** A Build Break app for triaging side projects: record the problem and audience, assess value, differentiation and effort, research potential alternatives, then decide whether to validate or park the idea.

## Run locally
Requires Node 22+ and npm.
1. `npm ci`
2. `npx convex dev` (local or cloud; keep it running). This generates Convex types and writes `VITE_CONVEX_URL` to `.env.local`.
3. `npm run dev` in a second terminal.
4. To enable owner-only live research, set a random 24+ character `SIDEQUEST_RESEARCH_CODE` in the **Convex deployment environment**, not frontend Vite variables. Optionally set `FIRECRAWL_API_KEY` there. See Firecrawl's [search API](https://docs.firecrawl.dev/features/search). Without a key, the documented keyless search is subject to provider availability and quotas.
5. Create an idea, select Research competitors, and enter the owner code. Public visitors without the code cannot spend Firecrawl credits. Research is capped at 20 attempted calls per UTC day across the deployment and runs asynchronously.

## Privacy and deployment
The browser generates a random 256-bit workspace token and stores it locally. It acts as a bearer capability for that workspace; this is a hackathon prototype, not production identity or authentication. Never submit sensitive information. Public visitors can try a queue, but should not see other workspaces or access owner research. For a production edition, use proper identity, retention, rate limiting, and deletion.

Convex persists ideas and research state. An internal action calls Firecrawl from the backend and stores normalized source links. No claim is made that these search leads represent a verified competitor analysis. The score uses explicit user inputs (not an AI prediction). Errors are visible instead of being converted into fabricated findings.

The read-only public demonstration can be populated with a real, explicitly fictional workspace run; the internal publishDemo mutation checks the reserved demo workspace and successful live results. No private workspace is publishable through that route. Public deployment and GitHub publication are separate from local testing.

## Test
`npm test` and `npm run build` after generating Convex types. 

## Verification on December 26
The Firecrawl v2 Search API returned HTTP 200 with three real search leads for a fictional data-freshness idea (saved in `src/demo-snapshot.json`). This is a captured search snapshot, not a live persisted Convex run. Six tests (including mocked scheduled workflow and isolation) and a TypeScript/Vite build passed. Local backend setup was not completed; the application was subsequently deployed and tested against the Convex cloud backend as described below.

## Hosted version
The live test deployment is https://hallowed-gull-45.convex.site/. The project was claimed by its owner on December 26. After the claim, the live app returned HTTP 200 and five persisted Firecrawl source leads remained available. Sidequest was submitted to Build Break Week 2 and appeared in the [official gallery](https://buildbreak.sh/gallery) on December 26. The React bundle is served by the HTTP action in `convex/http.ts`. To reproduce the bundle use `VITE_CONVEX_URL=<deployment-url> npm run build:hosted`, and deploy the Convex backend using the normal CLI. The generated `convex/hostedBundle.ts` contains only public frontend assets and the public deployment URL. Live tests verified capture/reload persistence, an unauthorized research attempt was rejected, five real source leads persisted from the scheduled backend action, and separate workspace isolation.

## Week 3 iteration (work-in-progress branch)

The focus sprint adds a single persisted active commitment, a decision workspace with an editable experiment and success criterion, validation outcomes, and a one-click private sample workspace. The sample copies already-published Firecrawl evidence from Convex, or the checked-in captured public snapshot on a clean deployment; it never calls the external provider, alters the public demo, or exposes other workspaces. Live searches retain the server-side owner code and shared daily cap.

**Judge walkthrough:** In a fresh browser, select **Try the 60-second demo**. Compare three ideas, select the highest-priority item, inspect the labeled captured Firecrawl evidence, choose **Make this my focus**, write or edit a small validation experiment, and save its outcome. Switch focus to another idea, park it, and reload to verify Convex persistence.

This branch intentionally does not update the deployed site or generated hosted bundle. Before deployment, run `npm ci`, `npm test`, and `npm run build`. Regenerate the hosted bundle with the intended public Convex deployment URL using `VITE_CONVEX_URL=<deployment-url> npm run build:hosted`, then deploy backend and its HTTP action together. New schema fields are optional for older ideas; the focus table is new. Verify the demo, an existing workspace, and mobile layout against the chosen deployment before submitting Week 3.
