# Slack — OAuth app setup research

Research date: 5 December 2026. Read-only research from Slack official docs (docs.slack.dev / api.slack.com) and Composio docs (docs.composio.dev / composio.dev). No accounts created, no sign-ins. Every major claim is labelled [sourced] with a URL, or [uncertain] where Slack/Composio do not publish the fact. Nothing is marked [tested].

## Summary

**Difficulty: Hard** (for a commercial app that other workspaces install and that reads message history) — creating the app is easy, but viable history access effectively requires Slack Marketplace approval, which is gated on 10+ active workspaces and takes up to ~12 weeks of review [sourced].

If the app is only for your own workspace, difficulty is **Easy**: create app → add scopes → Install to Workspace → Allow [sourced]. The Hard rating applies to the Composio use case (one OAuth app your customers connect), which is the distributed/commercial case.

One-line justification: Slack splits apps into undistributed (own workspace), unlisted distributed (any workspace, no review), and Marketplace-listed (reviewed) [sourced], and since 29 May 2025 unlisted commercial apps are throttled on the two history methods agents need most, so approval stops being optional [sourced].

## Setup time vs approval wait (stated separately)

### Setup time (your work, no Slack wait)

- Slack does **not** publish a setup duration for creating an app, configuring OAuth & Permissions, or building the OAuth flow [uncertain — no duration found in the docs read].
- What Slack does publish is the sequence: Create New App → name + development workspace → OAuth & Permissions (Redirect URLs + Scopes) → Install to Workspace → Allow → token appears under OAuth Tokens [sourced]. Source: https://docs.slack.dev/app-management/quickstart-app-settings/
- For distribution you additionally need a working OAuth 2.0 flow that stores a token per installation, HTTPS on all redirect/request URLs, and the Manage Distribution checklist → Activate Public Distribution [sourced]. Sources: https://docs.slack.dev/app-management/distribution ; https://docs.slack.dev/authentication/installing-with-oauth
- Any "X minutes/hours" figure for setup would be an estimate, not a Slack-stated number [uncertain]. Do not present one as sourced.

### Approval wait (Slack's review, only for Marketplace listing)

- **No wait** for own-workspace use or for unlisted distribution: Activate Public Distribution is a self-serve toggle after the checklist, with no Slack review [sourced]. Source: https://docs.slack.dev/app-management/distribution
- **Marketplace review wait (Slack-stated):** preliminary review "takes up to 10 business days to receive feedback, while the functional review takes up to 10 weeks for new submissions and 6 weeks for published apps resubmitting changes" [sourced]. Source: https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide/
- Slack adds: "We are unable to skip or accelerate the review process" and turnaround "can vary depending on volume" — check the estimate on your app's submission page [sourced]. Source: https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide/
- **Gate before you can even submit:** "Your app has been installed on 10 or more active workspaces" where active = "used in the past 28 days"; apps below that "will be blocked from submitting" [sourced]. Source: https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide/
- A Nov 2026 changelog update frames the same gate as low-usage: fewer than 10 active workspaces **and** fewer than 20 monthly active users = not reviewed, unable to resubmit for 30 days [sourced]. Source: https://docs.slack.dev/changelog/2026/11/02/slack-marketplace-submission-criteria/
- Note on history: the threshold has moved before (Slack's changelog summarised in search results describes a cut to 5 from 11 Aug 2025, then back to 10 in July 2026) [sourced via changelog summaries; the current review guide value is 10 — always re-check the guide]. Sources: https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide/ ; https://docs.slack.dev/changelog/2026/11/02/slack-marketplace-submission-criteria/

## Step-by-step setup path with exact decision points

### Step 0 — Decide which of the three Slack app states you need [sourced]

Slack's distribution guide defines three states [sourced]. Source: https://docs.slack.dev/app-management/distribution

1. **Undistributed** — lives in one workspace, full capabilities there, cannot be installed elsewhere. One-click install generates a single access token for that workspace.
2. **Unlisted distributed** — OAuth flow + Activate Public Distribution; any workspace can install via Add to Slack / shareable URL; **not reviewed** by Slack. Slack positions this for pilots/early customers and says apps "intended for commercial distribution should be submitted and approved for listing in the Slack Marketplace."
3. **Listed distributed (Marketplace)** — reviewed against Slack's requirements & guidelines; gets a listing page and direct installs from the Marketplace.

Decision point: internal tool → (1). Pilot with a few customers → (2). Commercial product reading history at scale → plan for (3) from day one (see Corrections).

### Step 1 — Create the app [sourced]

- Go to api.slack.com/apps → **Create New App** → **Pick features** → Continue → App Name → select development **Workspace** → Create (Create Anyway if warned about scopes) [sourced]. Source: https://docs.slack.dev/app-management/quickstart-app-settings/
- Composio's custom-OAuth guide describes the same entry as **Create New App → From scratch** → App Name + workspace → Create App [sourced]. Source: https://docs.composio.dev/toolkits/slack
- The development workspace matters: you can distribute to other workspaces later, but the app is associated with that workspace [sourced]. Source: https://docs.slack.dev/app-management/quickstart-app-settings/
- Copy **Client ID** and **Client Secret** from **Basic Information → App Credentials**; keep the secret safe [sourced]. Sources: https://docs.slack.dev/authentication/authorizing-with-postman/ ; https://docs.composio.dev/toolkits/slack

### Step 2 — Configure OAuth & Permissions: Redirect URLs [sourced]

- In **OAuth & Permissions → Redirect URLs**, add your callback and **Save URLs** [sourced]. Composio's own-app flow uses `https://backend.composio.dev/api/v1/auth-apps/add` and requires it to exactly match the auth config's `oauth_redirect_uri` [sourced]. Sources: https://docs.slack.dev/authentication/authorizing-with-postman/ ; https://docs.composio.dev/toolkits/slack
- Rules [sourced]: `redirect_uri` must use **HTTPS**; must match or be a subdirectory of a configured Redirect URL; cannot contain `#`; if multiple Redirect URLs are configured, send the same `redirect_uri` in both authorize and access steps or you get `bad_redirect_uri`; if none sent, Slack uses the first configured URL. Source: https://docs.slack.dev/authentication/installing-with-oauth
- For distributed apps, SSL is required on **all** of: OAuth redirect URLs, interactivity/slash-command request URLs, Block Kit options-load URLs, Events API request URLs [sourced]. Source: https://docs.slack.dev/app-management/distribution

### Step 3 — Configure scopes (the decision that shapes everything) [sourced]

- In **OAuth & Permissions → Scopes**, add **Bot Token Scopes** and/or **User Token Scopes** via Add an OAuth Scope [sourced]. Examples from Slack's quickstart: `chat:write` (post messages), `channels:read` (access public channels), `chat:write.public` (post in all public channels without joining) [sourced]. Source: https://docs.slack.dev/app-management/quickstart-app-settings/
- Slack's rule: "In general, you'll add scopes to your bot token, not your user token" — user scopes only when you must act as a specific user (post on behalf of a user, set status, search as the user) [sourced]. Sources: https://docs.slack.dev/app-management/quickstart-app-settings/ ; https://docs.slack.dev/legacy/legacy-app-migration/differences-between-classic-apps-and-granular-slack-apps/
- Token types [sourced]: bot token `xoxb-…` is the app's bot user, not tied to a person; user token `xoxp-…` acts as the authorizing user and is returned nested under `authed_user`. Sources: https://docs.slack.dev/legacy/legacy-app-migration/differences-between-classic-apps-and-granular-slack-apps/ ; https://docs.slack.dev/reference/methods/oauth.v2.access/
- Scopes are **granular per method** (no umbrella `bot` scope for new apps); each method's reference page lists the scopes it needs, and events also require scopes (e.g. `app_mention` event requires `app_mentions:read`) — adding a scope/event means **reinstall** [sourced]. Sources: https://docs.slack.dev/legacy/legacy-app-migration/differences-between-classic-apps-and-granular-slack-apps/ ; https://docs.slack.dev/app-management/quickstart-app-settings/
- Optional scopes: uncheck a scope in app settings (or `bot_optional`/`user_optional` in the manifest) to let users decline it; your app must handle its absence gracefully [sourced]. Source: https://docs.slack.dev/authentication/installing-with-oauth
- **Restricted for Marketplace** [sourced]: Slack states your app must not request "legacy/restricted scopes, scopes that provide extensive access to workspace data, or coded workflow scopes (e.g. `identity.*`, `workflow.steps:execute`, `read`, `post`, `client`, `admin.*`, `search:read`, `triggers:*`)". Source: https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide/
- Enterprise `admin.*` scopes are special: they require the app to be publicly distributed, installed on the **entire org** (not one workspace) by an Org Admin/Owner via OAuth v2 [sourced]. Source: https://docs.slack.dev/authentication/authorizing-with-postman/
- Composio-specific nuance: Composio's Slack toolkit acts as the connecting **user**, so its guide tells you to add **User Token Scopes** (e.g. `search:read` exists only as a user scope; `channels:history`, `chat:write`, `users:read` as examples), and every scope the auth config requests must also exist on the Slack app or users hit scope errors [sourced]. Source: https://docs.composio.dev/toolkits/slack

### Step 4 — Install to your workspace (test) [sourced]

- **OAuth & Permissions → Install to Workspace → Allow** on Slack's OAuth screen; token then appears under **OAuth Tokens** [sourced]. Source: https://docs.slack.dev/app-management/quickstart-app-settings/
- Keep tokens secret; do not commit them; use environment variables [sourced]. Source: https://docs.slack.dev/app-management/quickstart-app-settings/
- The bot starts in no channels: `/invite @YourApp` before it can post/read there (unless `chat:write.public` for public-channel posting) [sourced]. Source: https://docs.slack.dev/app-management/quickstart-app-settings/

### Step 5 — Build the OAuth install flow for other workspaces [sourced]

Exact endpoints and flow [sourced]. Sources: https://docs.slack.dev/authentication/installing-with-oauth ; https://docs.slack.dev/reference/methods/oauth.v2.access/ ; https://docs.slack.dev/authentication/authorizing-with-postman/

1. **Authorize (browser redirect):** `GET https://slack.com/oauth/v2/authorize?client_id=…&scope=<bot scopes, comma-separated>&user_scope=<user scopes>&redirect_uri=<https callback>&state=<unguessable value>` — `scope` = bot scopes, `user_scope` = user scopes; include `client_id` from App Management. GovSlack uses `https://slack-gov.com/oauth/v2/authorize`.
2. **Consent:** user reviews scopes and clicks Allow (installing user is from the target workspace, not you).
3. **Redirect:** Slack sends the user to your `redirect_uri` with `code` (+ `state` echoed). Verify `state`; mismatch = treat as forgery. The code **expires after ten minutes** and is single-use.
4. **Token exchange (server-to-server):** `POST https://slack.com/api/oauth.v2.access` with `code`, `client_id`, `client_secret`, and `redirect_uri` if sent in step 1 (must match exactly). Slack strongly recommends HTTP Basic auth for client credentials over body params. Content type `application/x-www-form-urlencoded`. Rate limit for this method: 600/minute.
5. **Response:** bot `access_token` (`xoxb-…`) at top level with `token_type: bot`, `scope`, `bot_user_id`, `app_id`, `team {id,name}`; user token nested in `authed_user {id, scope, access_token: xoxp-…, token_type: user}`; check `is_enterprise_install` + `enterprise.id` for org installs. Store per-workspace/per-user installations securely (Bolt: `clientId`, `clientSecret`, `stateSecret`, `scopes`, `installationStore`).
6. **Tokens by default do not expire**; with token rotation enabled they expire every 12 hours and you refresh via `oauth.v2.access` with `grant_type=refresh_token` (initial conversion via `oauth.v2.exchange`) [sourced]. Sources: https://docs.slack.dev/reference/methods/oauth.v2.access/ ; https://docs.slack.dev/authentication/installing-with-oauth (rotation details via oauth.v2.access refresh section)

Bolt shortcut [sourced]: Bolt JS/Python handle routes/state/installation storage (`/slack/install` install page, `/slack/oauth_redirect` callback by default); you must still register the full redirect URL in app settings. Source: https://docs.slack.dev/tools/bolt-js/concepts/authenticating-oauth/

### Step 6 — Activate public (unlisted) distribution [sourced]

- **Manage Distribution → Share Your App with Other Workspaces** → complete every checklist item (green checks) → **Activate Public Distribution** [sourced]. Sources: https://docs.slack.dev/app-management/distribution ; https://docs.slack.dev/authentication/authorizing-with-postman/
- Unlocks: embeddable **Add to Slack** button, shareable install URL, app-suggestions meta tag [sourced]. Source: https://docs.slack.dev/app-management/distribution
- Deactivating removes the app from every workspace except the associated one; once Marketplace-published you cannot deactivate this way (discontinue the listing instead) [sourced]. Source: https://docs.slack.dev/app-management/distribution
- No Slack review is involved in this step [sourced — distribution guide describes it as completing the checklist and clicking Activate; review is the separate Marketplace process]. Source: https://docs.slack.dev/app-management/distribution

### Step 7 — (If commercial) Submit to Slack Marketplace [sourced]

Prerequisites [sourced]. Source: https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide/

- Fully functional, publicly installable app; install → use → uninstall tested on a **non-development** workspace as a new customer would.
- **10+ active workspaces** (used in past 28 days), kept through review; below that, submission is blocked.
- Prepared to maintain + support the app; meets all guidelines (some app kinds not accepted; coded workflows currently not eligible).
- Submit from **Submit to the Slack Marketplace** in app settings: listing info, per-scope justifications (only for shipped, testable functionality — no future-feature scopes), automated checks first, then manual review.
- Provide **test account credentials** for your service (and any connected third-party service) with dummy data; reviewers **cannot** access any Slack workspace, so give them a way to install it themselves. Paid service → share an account at the required tier; free trial → make it long.
- **Demo video required** for new submissions (and updates adding functionality/scopes): full install + OAuth + setup + end-to-end use + uninstall; no code/terminal/marketing intros.
- Two-stage review: preliminary (listing/docs/scope reasons/install access; feedback up to 10 business days; resubmitting **resets your queue place**) → functional (assigned reviewer tests app + scopes; up to 10 weeks new / 6 weeks updates; queue place not reset on resubmit once assigned).
- After approval you publish when you choose; **published app config is locked** — scope/redirect/feature changes need resubmission + review before they work, and you must update OAuth URLs with new scopes only after approval.

## Blockers and how to proceed when stuck

- **"Can't install in another workspace" / blocked before consent** — public distribution not activated, or redirect URL missing/non-HTTPS. Fix: complete Manage Distribution checklist (all HTTPS) → Activate Public Distribution; ensure `redirect_uri` matches a configured Redirect URL [sourced]. Sources: https://docs.slack.dev/app-management/distribution ; https://docs.slack.dev/authentication/installing-with-oauth
- **`bad_redirect_uri`** — `redirect_uri` differs between authorize and access steps, or isn't a configured URL/subdirectory, or contains `#` [sourced]. Fix: send identical HTTPS value in both steps. Source: https://docs.slack.dev/authentication/installing-with-oauth
- **Scope errors (`missing_scope`)** — token lacks the method's scope, or (Composio custom app) auth config requests a scope not added on the Slack app [sourced]. Fix: add scope in OAuth & Permissions **and** auth config, then reinstall/reconnect (new scopes need re-authorization). Sources: https://docs.slack.dev/reference/methods/oauth.v2.access/ ; https://docs.composio.dev/toolkits/slack ; https://docs.slack.dev/app-management/distribution
- **"This app isn't listed in the Slack Marketplace…" warning / install requires request** — workspace has **Require apps from Slack Marketplace** and/or **Require approved apps** on; non-Marketplace apps (incl. Composio Legacy) trigger this [sourced]. Fix: switch to an approved app (Composio Standard / your listed app), or ask a workspace Owner/Admin to approve the app or relax App Management Settings (`Settings → Apps & Workflows → App Management Settings`); members may need an Owner to install non-Marketplace apps directly [sourced]. Source: https://docs.composio.dev/toolkits/slack
- **429 `ratelimited` on history reads** — unlisted commercial app hitting 1/min + 15 objects on `conversations.history`/`conversations.replies` [sourced]. Fix: honour `Retry-After`; paginate with `cursor`; prefer Events API over polling; for scale, get Marketplace-approved (or use Composio Standard / internal customer-built app). Sources: https://docs.slack.dev/apis/web-api/rate-limits/ ; https://composio.dev/auth/slack_legacy_vs_standard
- **Can't submit to Marketplace** — under 10 active workspaces [sourced]. Fix: run an unlisted pilot first until 10 workspaces are active within 28 days; keep them active through review. Source: https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide/
- **Review returned** — bugs/poor UX/missing test access/scope justifications for unbuilt features [sourced]. Fix: address every feedback point before resubmitting (preliminary resubmits reset queue); provide installable test accounts + demo video. Source: https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide/
- **App vanished from a workspace** — apps using scopes beyond `bot`/`incoming-webhook`/`commands`/`identify` auto-uninstall when the installing user leaves or becomes a guest [sourced]. Fix: subscribe to `app_uninstalled`, plan reinstall/onboarding; prefer bot-token installs. Source: https://docs.slack.dev/app-management/distribution
- **Search works on Legacy but not Standard (Composio)** — Standard dropped broad `search:read`; old search tools fail `missing_scope`; replacement `SLACK_ASSISTANT_SEARCH_CONTEXT` (Real-time Search) is paid-plan only, ~20 results/call with cursor, ~10/min/user, no guest users, results must not be saved [sourced]. Fix: paid workspaces → Standard + RTS tool; free workspaces needing search → Legacy or own app. Source: https://composio.dev/auth/slack_legacy_vs_standard

## Per step: "Agent can do" vs "Human must do"

| Step | Agent can do | Human must do |
|---|---|---|
| 0. Choose distribution path | Compare undistributed/unlisted/listed against use case; flag history-throttle + 10-workspace gate [sourced basis] | Decide commercial intent; accept Marketplace timeline |
| 1. Create app | Draft app manifest (name, scopes, redirect URLs, events) for paste-in; checklist of fields | Sign in to api.slack.com/apps, pick development workspace, click Create (agent cannot sign in/create accounts) |
| 2. Redirect URLs | Propose exact HTTPS callback(s); validate match/subdirectory/no-`#` rules | Paste/save URLs in console; own the domain/HTTPS endpoint |
| 3. Scopes | Map each API method/event to minimal bot/user scopes; draft per-scope justifications; flag restricted scopes (`search:read`, `admin.*`, etc.) | Approve scope list (least-privilege + admin-trust call); tick scopes in console |
| 4. Test install | Write test harness/checklist (invite bot, post, read history, uninstall) | Click Install to Workspace → Allow; `/invite` bot; confirm behaviour in Slack |
| 5. OAuth flow code | Implement authorize URL (state), callback, `oauth.v2.access` exchange, per-team token store, rotation/refresh, 429/`Retry-After` handling | Provide Client ID/Secret via secure entry (never chat); deploy HTTPS callback; store secrets |
| 6. Public distribution | Pre-check checklist (HTTPS everywhere, OAuth flow, no hard-coded workspace info) | Tick attestation + click Activate Public Distribution in Manage Distribution |
| 7. Marketplace submit | Draft listing copy, scope justifications, demo-video script, test-account plan; track 10-workspace count | Record demo video, create reviewer test accounts, submit in app settings, respond to Slack feedback, publish after approval |
| Ongoing | Monitor 429s, scope drift, reinstall needs (`permissions_updated`) | Approve scope additions (forces reinstall + possible re-review); handle workspace admin approvals |

## Corrections vs the plan's assumption (approved vs unapproved tiers)

**Verdict: the claim holds in direction, but Composio's wording overgeneralizes and the trigger gap needs reframing. Slack is indeed an "approval tiers with real consequences" case — with three tiers, not two, and the rate-limit consequence is narrow and specific.**

### What Composio says [sourced]

- Composio offers **two managed Slack apps**: **Standard** ("Slack has approved Standard") and **Legacy** ("Slack has approved Standard but not Legacy"); "The two apps get different Slack rate limits and receive different triggers"; "Slack gives approved apps higher limits on its API methods than unapproved ones" [sourced]. Source: https://docs.composio.dev/toolkits/managed-auth
- Standard = higher limits, every trigger **except** `SLACK_CHANNEL_MESSAGE_RECEIVED`, `SLACK_DIRECT_MESSAGE_RECEIVED`, `SLACK_RECEIVE_BOT_MESSAGE`, `SLACK_RECEIVE_MESSAGE`; Legacy = lower limits, every trigger [sourced]. Source: https://docs.composio.dev/toolkits/managed-auth
- Numbers via Composio's guide: Legacy reads history at **15 messages/call, ~1 call/minute** (429 `ratelimited` beyond that) on `SLACK_FETCH_CONVERSATION_HISTORY` / thread replies; Standard reads **up to 999/call** at full speed; Legacy requests broad `search:read` ("Slack no longer approves this for new apps"), Standard uses narrower search scopes; Standard shows **no Marketplace warning**, Legacy does [sourced]. Sources: https://composio.dev/auth/slack_legacy_vs_standard ; https://docs.composio.dev/docs/migration-guide/slack-legacy-to-standard

### What Slack's own docs say [sourced]

- General Web API limits are **per method, per workspace, per app**, in tiers: Tier 1 **1+/min**, Tier 2 **20+/min**, Tier 3 **50+/min**, Tier 4 **100+/min**, Special varies (e.g. `chat.postMessage` ~1/sec/channel); "All Slack plans receive the same rate limit tier for each method"; exceed → HTTP 429 + `Retry-After` [sourced]. Source: https://docs.slack.dev/apis/web-api/rate-limits/
- The approved/unapproved split is **only** documented for two methods: Slack's May 2025 changelog update (summarised in Slack's changelog) reduces `conversations.history` and `conversations.replies` for **commercially distributed non-Marketplace ("unlisted") apps** to **1 request/minute, max 15 objects/request**, applying immediately to new unlisted apps and new installs of existing unlisted apps [sourced]. Slack's June 2025 clarification adds: **internal customer-built apps keep existing limits** and are not subject to the new posted limits [sourced]. Sources: https://docs.slack.dev/changelog/2025/06/03/rate-limits-clarity/ ; https://docs.slack.dev/apis/web-api/rate-limits/ (tier context)
- Standard (non-throttled) `conversations.history` allows `limit` default 100, maximum 999 [sourced]. Source: https://docs.slack.dev/reference/methods/conversations.history/
- Slack's API Terms clarification (May 2025) states the **Marketplace is the only appropriate channel for commercially distributing apps**, including unlisted and templatized "custom" apps [sourced via Slack changelog summary]. Unlisted distribution remains technically available for pilots per the distribution guide [sourced]. Source: https://docs.slack.dev/app-management/distribution
- On triggers/events, Slack's model is scope-driven, not approval-driven: "Your app receives only the events it has scopes to listen for" [sourced]. Source: https://docs.slack.dev/legacy/legacy-app-migration/differences-between-classic-apps-and-granular-slack-apps/
- Marketplace scope bar explains the scope-set difference: apps must not request `search:read` (among others) for listing [sourced]. Source: https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide/

### Corrections to carry into the guide

1. **"Higher limits on its API methods" → narrow it.** Approved (Marketplace) vs unapproved (unlisted commercial) does **not** change limits across the API. Per Slack docs, all other methods keep their normal tiers; only `conversations.history` + `conversations.replies` drop to Tier-1-like 1/min + 15 objects for new unlisted commercial installs [sourced]. Composio's managed-auth sentence should be quoted with that scope, not as a blanket tier.
2. **Three tiers, not two.** (a) Internal/undistributed customer-built apps: full limits, no review. (b) Unlisted distributed commercial: no review, but throttled history + Marketplace warnings + possible workspace blocks. (c) Marketplace-approved: full limits, no warning, but 10-workspace gate + up to ~12 weeks review [sourced]. Composio's Legacy≈(b), Standard≈(c); neither maps to (a) — bringing your own internal app is the (a) escape hatch.
3. **Trigger gap is a scope consequence, not an approval penalty.** Slack does not document "approved apps lose message events." Composio's Standard app lacks the four message triggers because its approved scope/event set excludes them (consistent with Slack rejecting broad `search:read`/extensive-access scopes at review) [sourced basis]. Guide wording: "Standard's approved scopes don't include the message-event subscriptions, so those four triggers never fire" — not "Slack disables triggers for approved apps." Composio also warns it lets you create those triggers on Standard but they silently never fire [sourced]. Source: https://composio.dev/auth/slack_legacy_vs_standard
4. **Existing-install grandfathering is murky — flag it.** Slack changelog versions have differed on whether existing unlisted installs move to the new limits (a March 2026 date appeared, later versions say existing installs not impacted); Composio's guide says workspaces that installed Legacy before 29 May 2025 "may still get the older, faster limits" [sourced]. Treat per-install behaviour as [uncertain] without checking the live changelog/method page at build time. Sources: https://composio.dev/auth/slack_legacy_vs_standard ; https://docs.slack.dev/changelog/2025/06/03/rate-limits-clarity/
5. **Search trade-off is part of approval.** Legacy's `search:read` works on free + paid workspaces; Standard's replacement (Real-time Search via `SLACK_ASSISTANT_SEARCH_CONTEXT`) is paid-only [sourced]. "Approved = strictly better" is false for free-workspace search and for message-reactive agents. Source: https://composio.dev/auth/slack_legacy_vs_standard

## Top nuances a developer must know

1. **History throttle makes unlisted commercial agents barely viable for context-reading** — 1 call/min, 15 messages/call on `conversations.history`/`replies` vs Tier 3 (50+/min, up to 999/call) when approved/internal [sourced]. Design for Events API + caching, or plan Marketplace approval.
2. **Chicken-and-egg gate** — you need 10 active workspaces (28-day activity) before Slack will review you, so you must pilot unlisted (throttled + warnings) to earn the right to apply [sourced].
3. **Bot vs user token + scope minimalism decides reviewability** — default to bot scopes; user scopes only for impersonation/search; `search:read`, `admin.*`, `identity.*` etc. block Marketplace listing; every scope needs a shipped-feature justification reviewers can test [sourced].

## What could not be verified [uncertain]

- Exact setup duration in minutes/hours — Slack publishes steps, not times [uncertain].
- Whether existing (pre-29-May-2025) unlisted installations are now throttled or grandfathered — Slack changelog text has changed across versions [uncertain; re-check live changelog before quoting].
- Precise burst limits — Slack explicitly does not share them; design guidance is ~1 req/sec/method with temporary bursts tolerated [sourced that they are unpublished]. Source: https://docs.slack.dev/apis/web-api/rate-limits/
- Full current scope catalogue count/list — reference pages are per-scope/per-method; use Slack's scopes reference linked from Composio/Slack docs rather than a memorised list [sourced as pointer]. Source: https://docs.composio.dev/toolkits/slack
- Any Slack fee for Marketplace listing — no fee found in docs read [uncertain; do not claim free/paid without checking Marketplace Agreement].

## Sources

Slack (official):
- https://docs.slack.dev/app-management/quickstart-app-settings/
- https://docs.slack.dev/app-management/distribution
- https://docs.slack.dev/authentication/installing-with-oauth
- https://docs.slack.dev/authentication/authorizing-with-postman/
- https://docs.slack.dev/tools/bolt-js/concepts/authenticating-oauth/
- https://docs.slack.dev/legacy/legacy-app-migration/differences-between-classic-apps-and-granular-slack-apps/
- https://docs.slack.dev/reference/methods/oauth.v2.access/
- https://docs.slack.dev/reference/methods/conversations.history/
- https://docs.slack.dev/apis/web-api/rate-limits/
- https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide/
- https://docs.slack.dev/changelog/2025/06/03/rate-limits-clarity/
- https://docs.slack.dev/changelog/2026/11/02/slack-marketplace-submission-criteria/

Composio:
- https://docs.composio.dev/toolkits/managed-auth
- https://docs.composio.dev/toolkits/slack
- https://docs.composio.dev/docs/migration-guide/slack-legacy-to-standard
- https://composio.dev/auth/slack_legacy_vs_standard
