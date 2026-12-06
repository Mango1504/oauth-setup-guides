# OAuth Setup Guides — Composio APM (Integrations) take-home

A working prototype of the guide library the assignment asks for: step-by-step
guidance for developers who need to create their own OAuth app (bring-your-own-app)
for a SaaS product — how hard it is, how long setup takes **vs** how long provider
approval takes, the exact decision points (scopes, redirect URIs, consent screens,
verification), what an agent can do for you, what only you can do, and the sources
behind every claim.

**Live experience:** http://141.148.197.248:3100
**Source:** this repo.

## What's here

- **Guide library** (`/`) — browse and search pre-built guides, filter by difficulty.
- **Shareable guide pages** (`/guides/<slug>`) — each guide is a static page you can
  link to directly.
- **Request an app** (`/generate`) — paste an app name, website, or docs URL and the
  app fetches the product's public docs at runtime, extracts OAuth-relevant signals,
  and assembles a guide in the same structure. The result is shareable via
  `/generate?input=…` (generation re-runs on open).

### The four pre-built guides

Chosen to contrast the cases a developer actually meets:

| App | Difficulty | Why it's in the set |
|---|---|---|
| GitHub | Easy | Self-serve registration, no approval queue for plain OAuth use — but per-organization owner approval is a hidden B2B gate. |
| Google | Hard | The long pole: brand verification, sensitive/restricted scope review, annual CASA reassessment. Google publishes its own timelines (2–3 business days → 6 weeks depending on scope class). |
| Slack | Hard | Approval tiers with real consequences: commercially distributed non-Marketplace apps get throttled history endpoints (1 req/min vs 50+/min); Marketplace approval needs 10+ active workspaces first. |
| Microsoft Excel | Medium | The bring-your-own-app case: Excel has a Composio-managed app, but your own Entra ID registration buys dedicated rate limits, your name on the consent screen, and custom scopes — at the cost of per-tenant admin consent, publisher verification for multitenant apps, and a client secret that expires within 24 months. |

Every claim in these guides was verified against the provider's own documentation
(and Composio's toolkit docs for managed-OAuth status). The raw research notes,
including every correction to my first assumptions, are in [`research/`](research/).

## The guide data model

Guides are structured JSON (`content/guides/*.json`, typed in `lib/types.ts`), not
prose. Each guide carries:

- **Difficulty + rationale** — why this app is Easy/Medium/Hard, in one paragraph.
- **Setup time vs approval wait, stated separately** — the distinction developers
  most often get wrong (registering an app can take minutes while approval takes
  weeks).
- **Composio managed-OAuth status** — whether you even need your own app.
- **Steps** — each with decision points, an explicit **agent can do / you must do**
  split, an evidence label, and sources.
- **Blockers** — the failures developers actually hit (error codes included), with
  causes and fixes.
- **Uncertainty notes** — what could not be verified from official docs, stated
  plainly instead of papered over.

### Evidence labels

Every step and blocker is labelled:

- `tested` — verified by actually doing it (none of the pre-built guides claim this;
  no provider accounts were created and no approvals were completed for this build).
- `sourced` — taken from the provider's own documentation, with the URL attached.
- `uncertain` — could not be confirmed from official sources; the guide says so.

## Live generation — how it works, and its honest limits

No LLM API key was available for this build, so live generation is a
**fetch-and-structure pipeline** (`lib/generate.ts`), not a model call:

1. It fetches candidate pages concurrently: the input URL, the site origin,
   `/llms.txt`, and common developer subdomains (`developers.`, `docs.`,
   `developer.`, `api.`), with byte caps and timeouts.
2. It follows OAuth-relevant links one level deep.
3. It extracts signals by pattern matching: authorization/token endpoints, scope
   names, redirect-URI rules, approval/verification language, rate limits.
4. It assembles the same `Guide` structure as the pre-built guides. Extracted facts
   cite the pages they came from; **missing signals become uncertainty notes, and
   approval timelines are never invented** — if the docs don't state one, the guide
   says so.

What this means in practice: the pipeline is good at finding endpoints, scope
vocabulary, and whether an approval process exists. It cannot read nuance the way a
person (or an LLM with the same pages) would — it won't catch a subtle
"approved apps silently lose these triggers" caveat. That's the known gap, and the
generated guides flag their own uncertainty accordingly. With an LLM in the loop,
the same fetched evidence could be reasoned over instead of pattern-matched; the
data model and UI wouldn't change.

## Key decisions

- **Structured content over prose.** Guides are data, so the library can filter by
  difficulty, the live generator can emit the same shape, and every claim carries
  its sources. A 100-app library needs this; hand-written pages don't scale to it.
- **Setup time ≠ approval wait.** They are separate fields everywhere. Conflating
  them is how developers ship a plan that dies in week three of a verification queue.
- **Evidence labels on everything.** "Sourced" vs "uncertain" is the trust contract:
  a guide that invents a timeline is worse than one that admits it doesn't know.
- **Agent/human split per step.** The assignment's core question — what can an agent
  do, what must a human do — is answered at the step level, not in a summary. Human
  steps are the ones requiring account ownership, identity, payment, or judgment
  calls (scope selection, public/private, consent-screen wording).
- **No credentials anywhere.** No client secrets, tokens, or passwords in code,
  content, or logs. Endpoints and redirect URIs shown are public documentation.
- **Stack:** Next.js 15 (App Router) + TypeScript + Tailwind 4. Guides are static
  (SSG) for shareable links; generation runs in a server route handler.

## Run it locally

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
```

## Limitations & what I'd do next

- **Live generation has no LLM** (see above). Next: put a model over the same
  fetched evidence, keep the citation/uncertainty discipline, and cache generated
  guides so a shared link doesn't re-fetch.
- **Guides are `sourced`, not `tested`.** The honest next step is walking each flow
  with a real (free) developer account and upgrading labels where the docs and
  reality diverge.
- **Four apps, not a hundred.** The data model is built for the 100-app library;
  the research pass per app is the bottleneck. The corrections log in `research/`
  shows why: first assumptions were wrong in instructive ways for three of the four.
- **Generated guides re-run on open.** Fine for a prototype; a real library would
  persist and version them, and diff provider docs for changes (Slack's May 2025
  rate-limit change is exactly the kind of thing that silently invalidates a guide).

## Build log

[`BUILD_LOG.md`](BUILD_LOG.md) records research corrections, decisions, and
verified-vs-uncertain status as the build progressed.
