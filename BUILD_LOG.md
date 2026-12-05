# Build log — Composio APM (Integrations) take-home

Project: OAuth app setup guide library + live generation flow.
Started: 5 Dec 2026 (Rishabh green-lit). Nothing submitted to Composio — Rishabh reviews everything first.

## Submission form facts (checked 5 Dec 2026, read-only)
- Form: "Assignment submission | APM role". Intro asks for the same email used to apply; "Expect a response to your assignment within 5 working days."
- Fields: (1) Candidate Email id — required; (2) "Upload your submissions here" — required, ONE file, max 100 MB; (3) Notes to the hiring team — optional.
- Deadline: NONE stated anywhere on the form. No calendar date or time limit.
- Implication: final submission is a single uploaded file. We will produce one submission PDF (project root) containing the live experience link, the source repo link, and a short summary of what was built, key decisions, and limitations (mirroring the README). Rishabh uploads it himself after review.

## Build stages
1. Research pass — GitHub, Slack, Google, + one bring-your-own-app case from Composio's directory. Fanned out to 4 research subagents on 5 Dec 2026. Each verifies against the provider's own docs; corrections vs plan assumptions recorded below as they land.
2. Guide data model + four pre-built guides as structured content.
3. Web UI: library browse/search, shareable guide pages, "request an app" live-generation flow.
4. Live generation: fetch-and-structure pipeline (no LLM API key available) — fetch public docs at runtime, extract OAuth signals, assemble the same structured guide with citations + uncertainty flags. Limitation stated honestly in README.
5. README, Vercel deploy, GitHub repo (Mango1504), end-to-end test with an unfamiliar app.
6. Submission PDF artifact (added 5 Dec after form check): live link + repo link + summary/decisions/limitations, mirroring README.

## Research corrections vs plan assumptions
- **Google (landed 5 Dec):** Plan assumption "verification can take weeks" CONFIRMED with precision. Google's own FAQ publishes: brand 2–3 business days, sensitive-scope 10 business days, restricted-scope 6 weeks (incl. CASA security assessment), with a not-guaranteed caveat; Unverified Apps page warns "several months" possible. Steps are sequential (branding before data-access). Refinements: "weeks" is really the restricted-scope path; sensitive ≈ 2 weeks; non-sensitive-only/Internal/Personal apps are exempt entirely. Restricted approval recurs annually (full CASA reassessment, developer pays assessor; Google publishes no price). Guide written: content/guides/google.json. Unverified: CASA dollar cost (third-party ~$500–6,000/yr noted as uncertain), standalone CASA duration, console setup duration.
- **GitHub (landed 5 Dec):** Plan assumption "easy, self-serve, no approval queue" CONFIRMED for plain OAuth app use — registration is one form, then users authorize directly. Qualifications: (1) per-organization owner approval is the hidden B2B gate (new orgs restrict OAuth app access by default; SAML SSO needs an active session per org); (2) Marketplace listing + publisher verification is a separate, optional gate (paid plans: org ownership, org-wide 2FA, verified domain, ≥200 users) that does not block using the app. Nuances: OAuth app vs GitHub App is decision #1 (coarse scopes, no read-only code scope, shared 5,000 req/hr user pool vs fine-grained GitHub Apps); expiring tokens mandatory 5 Jan 2027 for new apps (8h access + 6-month rotating refresh); redirect URIs exact-match (fragments rejected from 1 Feb 2027); auth codes live 10 min; max 10 tokens/user/app/scope; users can under-grant scopes. Uncertain: exact setup minutes, some button labels (docs pages rate-limited during research), publisher-verification duration, unverified-app warning existence, app-name uniqueness.
- **Slack (landed 5 Dec):** Plan assumption "approval tiers with real consequences" HELD in direction, CORRECTED in scope. Slack's general rate-limit tiers are identical for all apps; only conversations.history + conversations.replies drop for commercially distributed non-Marketplace apps (from 29 May 2025): 1 req/min, max 15 objects vs Tier 3 (50+/min, 999/call) for Marketplace-approved and internal apps. Three tiers, not two (internal/undistributed → unlisted distributed → Marketplace-listed). Composio nuance: Standard (approved) silently lacks 4 message triggers because its approved scope set excludes them (triggers creatable but never fire); Legacy keeps them + search:read free/paid vs Standard's paid-only RTS search. Approval wait (Slack-stated): preliminary up to 10 business days + functional up to 10 weeks (new) / 6 weeks (updates), only after 10+ workspaces active in past 28 days — a chicken-and-egg pilot problem. Uncertain: setup minutes, pre-May-2025 grandfathering (changelog versions conflict), burst limits (explicitly unpublished), listing fee (none found).
- **BYOA case (landed 5 Dec): Pipedrive chosen.** Verified "Composio-managed OAuth not available" on Composio's Pipedrive toolkit page; rejected Notion/Linear/HubSpot/Salesforce/Discord/Slack (all managed-available); X/Twitter is also BYOA but docs.x.com is blocked in this environment so provider claims couldn't be verified — Pipedrive's official docs are fully readable. Difficulty Hard: irreversible Public/Private choice, sandbox gate, 7-tab Marketplace listing, mandatory approval review with NO stated timeline (third-party "21 business days" flagged uncertain). Scopes live on the app (all-or-nothing consent), one callback URL per app, Composio v1-vs-v3 callback URL discrepancy (both supported, must match exactly), "Install and Test" trap. Uncertain: review timeline, sandbox provisioning time/fields, HTTPS callback rule, "App not found" FAQ cause, per-scope scrutiny, uninstall mechanics.

## Decisions
- Stack: Next.js 15 (App Router) + TypeScript + Tailwind 4, guides as structured JSON in content/guides/, deployed on Vercel. Matches Rishabh's stack; server route handler runs the generation pipeline.
- Guide data model (lib/types.ts): difficulty + rationale, setup time vs approval wait (separate), Composio managed-OAuth status, endpoints, steps (decision points, agent-can-do vs human-must-do, evidence label, sources), blockers, uncertainty notes.
- Live generation (lib/generate.ts): fetch-and-structure pipeline, no LLM. Fetches candidate doc URLs concurrently (input URL, origin, /llms.txt, developers./docs. subdomains), follows OAuth-relevant links one level, extracts endpoints/scopes/approval/redirect/rate-limit signals by pattern matching, assembles the same Guide structure. Extracted facts cite fetched pages; missing signals become uncertainty notes; timelines are never invented. Shareable link = /generate?input=… (re-runs generation).
- Stage 3 UI done: library with search + difficulty filter, shareable guide pages (SSG), evidence badges, agent/human split panels, blockers, "what we could not verify" section.
- Stage 4 pipeline validated against a local fixture docs page (endpoints, scopes, redirect, review, rate-limit signals all extracted correctly). Real-world fetch test from this sandbox is unreliable — the egress proxy stalls on large doc pages (Discord docs 474KB and even llms.txt did not complete in 25–30s). The pipeline degrades honestly (returns an uncertainty-flagged guide) when fetches fail. Full real-world E2E will run against the deployed Vercel URL in stage 5, where network is fast.

- **GitHub guide written:** content/guides/github.json (Easy, 8 steps, 9 blockers, 16 sources, managedOAuth "unknown", all evidence "sourced", 7 uncertainty notes). All four guides validated as JSON and the production build passes with all four guide pages prerendered (5 Dec 2026).

## Stage 5 progress (5 Dec 2026)
- README.md written (setup, key decisions, honest live-generation limitation). Live-link line pending deploy.
- GitHub repo created and pushed: https://github.com/Mango1504/oauth-setup-guides (public, main). Commits authored as Rishabh Dubey.
- End-to-end test run against the local production build with two unfamiliar apps:
  - Discord (discord.com/developers/docs/topics/oauth2): fetches stall through this sandbox's egress proxy; pipeline returned an honest uncertainty-flagged guide (no endpoints found, no timelines invented, "could not fetch" notes). Correct degradation.
  - Twitch (dev.twitch.tv/docs/authentication/): fetches completed (4 sources incl. llms.txt); extracted console-registration, scopes, and review steps + a sourced rate-limit blocker. Endpoint URLs are not present in the fetched HTML (verified by direct fetch — docs render them client-side), so the guide correctly reports them as not found rather than guessing. Fixed a snippet word-boundary cosmetic bug found by this test.
  - The same test must be re-run against the deployed URL once live (Vercel network won't have the sandbox proxy problem).
- **DEPLOY BLOCKED:** Vercel connector token lacks access to team scope "rishab-dubey-s-projects" (team_CeQJbs39QdbDqoMevNRRSqEp). create_deployment returns 403 "You must re-authenticate to this scope"; the suggested authorize_team_access tool has no reviewed permission binding in this connector; authorize-url refuses because the connector is already connected. Only Rishabh can clear this: disconnect + reconnect the Vercel connector via Muse's consent screen (granting team access), or approve team access if prompted. After that, one create_deployment call (gitSource Mango1504/oauth-setup-guides@main, target production) completes stage 5b. I did not disconnect his connector myself.
- Submission PDF (stage 6) waits on the deploy so it carries the real live link.

## Verified vs uncertain
- Verified against provider docs (all four guides, every step/blocker labelled "sourced" with URLs; research notes in research/).
- Live-generation pipeline verified end-to-end locally (fixture + Twitch real docs; Discord degradation honest).
- Uncertain items are carried in each guide's uncertaintyNotes (setup minutes, CASA cost, grandfathering, Pipedrive review timeline, etc.) — never stated as fact.
- Not yet verified: deployed-URL behaviour (blocked on Vercel authorization above).

## Blockers
- Vercel deploy: needs Rishabh to re-authorize the Vercel connector with team access (see Stage 5 progress). Everything else is done or waiting only on that.
