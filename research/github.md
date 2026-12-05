# GitHub OAuth App — Setup Research (Composio APM take-home)

Research date: 2026-12-05. Sources are GitHub's official documentation at docs.github.com only. Every factual claim below carries an evidence label: **[sourced]** = stated in GitHub's docs (URL given); **[uncertain]** = could not verify from docs.github.com in this pass. Nothing is marked [tested] — no account was created.

## Summary

**Difficulty: Easy** — registering an OAuth app is a single self-serve form in Developer settings with no GitHub review queue before other users can authorize it; the real friction is per-organization approval and token/redirect discipline, not GitHub-side approval. [sourced — see "Corrections vs the plan's assumption"]

## Setup time vs approval wait

- **Setup time (hands-on):** One registration form (11 numbered steps in GitHub's guide, ending in "Register application"), then a client secret must exist for the token exchange. [sourced] GitHub's docs give no minute estimate for this; any "minutes" figure would be an inference from the form's size, so treat exact duration as [uncertain]. What the docs do establish is that the flow is a single form submission, not a multi-stage application. [sourced]
- **Approval wait (GitHub review before use):** **None for a plain OAuth app.** The "Creating an OAuth app" guide goes from filling the form to "Click Register application" with no review, verification, or waiting step, and the "Authorizing OAuth apps" guide describes users authorizing the app directly via the web/device flows. [sourced] Two *separate, optional* approvals exist and must not be confused with a launch gate:
  1. **Per-organization approval** — if a customer organization has OAuth app access restrictions enabled (the default for new organizations), an organization owner must approve the app before members' tokens can reach that org's private resources. This is the customer's org owner deciding, not GitHub reviewing your app. [sourced]
  2. **Marketplace / paid-plan verification** — only if you want a GitHub Marketplace listing (and, for paid plans, publisher verification). Not required to use the OAuth app. [sourced]

## Corrections vs the plan's assumption

Plan assumption: *"GitHub is the easy end: self-serve OAuth app creation, no approval queue."*

**Verdict: CONFIRMED for plain OAuth app use, with three qualifications the guide must state so developers are not surprised:**

1. **Confirmed — no GitHub approval queue to launch.** Registration is self-serve under a personal account or any organization you administer, and the docs describe no GitHub review, domain verification, or user-count gate before arbitrary users can authorize the app. [sourced] (Contrast: publisher verification + listing verification exist, but only for Marketplace/paid plans. [sourced])
2. **Qualification — "no approval" is false at the organization boundary.** New organizations have OAuth app access restrictions enabled by default; until an org owner approves your app, authorized tokens only reach that org's public resources. A developer selling into companies will hit this constantly even though GitHub itself never reviews the app. [sourced]
3. **Qualification — GitHub steers new builders to GitHub Apps.** The OAuth app docs repeatedly recommend considering a GitHub App instead (fine-grained permissions, per-repository control, short-lived installation tokens, scaling rate limits, can act without a user). An OAuth app can only act on behalf of a user. The guide should present this as the first decision point, not an afterthought. [sourced]
4. **Qualification — token expiry is becoming mandatory.** "Expire user access tokens" is enabled by default today (can be deselected), but starting January 5, 2027, newly registered OAuth apps on GitHub.com will only support expiring user access tokens (8-hour access token + refresh token). New integrations should implement refresh now. [sourced]

## Step-by-step setup path

### Step 0 — Decide: OAuth app vs GitHub App [decision point]

- OAuth apps can only act on behalf of a user; GitHub Apps can act on behalf of a user *or* independently, use fine-grained permissions instead of scopes, give users control over which repositories the app can access, and use short-lived installation access tokens. [sourced]
- GitHub Apps have centralized webhooks and rate limits that scale with users/repositories; OAuth apps must configure webhooks per repository/organization and have lower, non-scaling rate limits. [sourced]
- One case prefers an OAuth app: accessing enterprise-level resources (e.g., the enterprise object itself), which a GitHub App cannot yet be permissioned against. [sourced]
- **Agent can do:** map the product's needed actions to OAuth scopes vs GitHub App permissions and recommend one, with the trade-offs above. **Human must do:** make the final product call (especially: must the integration act when no user is present? If yes, OAuth app is the wrong tool). [sourced basis; split is guidance]

### Step 1 — Choose the owning account

- You can create and register an OAuth app under your personal account or under any organization you have administrative access to. [sourced]
- A user or organization can own up to 100 OAuth apps. [sourced]
- Only use information you consider public in the app registration; avoid sensitive data such as internal URLs. [sourced]
- **Agent can do:** recommend org ownership for a product (survives staff changes; required later for paid Marketplace plans) and check the 100-app cap. [sourced basis] **Human must do:** own/administer the account and be signed in; only the account holder can register under it. [sourced basis]

### Step 2 — Open the registration form

Exact path from GitHub's guide [sourced]:

1. Upper-right corner → profile picture → **Settings**.
2. Left sidebar → **Developer settings**.
3. Left sidebar → **OAuth apps**.
4. **New OAuth App** (labelled **Register a new application** if you have never created an app).

- **Agent can do:** give the exact click path / deep link instructions. **Human must do:** sign in to GitHub (credentials, 2FA) and click through — an agent must never handle the password or 2FA. [guidance]

### Step 3 — Fill the registration fields [decision points: name, homepage, callbacks]

From GitHub's guide [sourced]:

5. **Application name** — type the name of your app. (This is public; see the warning in Step 1.)
6. **Homepage URL** — type the full URL to your app's website.
7. **Application description** (optional) — a description users will see.
8. **Authorization callback URL** — type the callback URL of your app. You can enter **up to 10 callback URLs** ("Add callback URL" for more).
9. **Enable Device Flow** — only if the app will use the device flow (headless/CLI) to identify and authorize users.
10. **Expire user access tokens** — enabled by default when available; deselect only if your auth code cannot yet handle short-lived tokens (and note the Jan 5, 2027 change above).
11. Click **Register application**.

Redirect-URI rules that bite later [sourced]:

- The `redirect_uri` parameter in the authorization request is optional; if omitted, GitHub redirects to the **first** callback URL configured in the app settings.
- When wildcard matching is **disabled** for a callback URL, the redirect URL must **exactly match** the callback URL. When **enabled**, the host (excluding subdomains) and port must exactly match and the path must be the callback path or a subdirectory — any subdomain/subdirectory then matches. GitHub warns this can expose the app to authorization-code theft via uncontrolled subdomains/paths; enable only if you control all of them. Apps with a single callback URL from before August 3, 2026 have wildcard matching enabled for legacy reasons; GitHub recommends disabling it if unneeded.
- Loopback exception for native apps: if the app specifies a loopback `redirect_uri` with a port, the port need not match the registered callback URL's port (e.g., callback `http://127.0.0.1/path`, redirect `http://127.0.0.1:1234/path`). GitHub notes the OAuth RFC recommends `127.0.0.1`/`::1` over `localhost`.
- Starting February 1, 2027, GitHub.com will reject authorization requests whose redirect URL contains a URL fragment (e.g., `https://example.com/callback#section`) and will refuse to register callback URLs containing fragments. Remove fragments now.
- A mismatched `redirect_uri` produces `error=redirect_uri_mismatch` ("The redirect_uri MUST match the registered callback URL for this application"); fix by matching the registered URL or omitting the parameter.

- **Agent can do:** draft every field value (name, homepage, description, the callback URL list — one per environment, max 10), decide wildcard on/off (default off), and generate the exact authorization URL later. **Human must do:** confirm the public-facing name/description and the real production callback URL(s), then submit the form while signed in. [guidance on sourced fields]

### Step 4 — Get the client ID and client secret

- The token exchange requires `client_id` ("The client ID you received from GitHub for your OAuth app") and `client_secret` ("The client secret you received from GitHub for your OAuth app"). [sourced]
- GitHub's Copilot SDK setup page (docs.github.com) summarizes this as: fill in Application name / Homepage URL / Authorization callback URL, then "Note your Client ID and generate a Client Secret." [sourced — from docs.github.com search excerpt; the page itself could not be re-opened in this pass due to a browser rate limit, so the exact button label/placement on the app settings page is [uncertain]]
- Never include the client secret in client-side code or code that runs on a user device; it can be used to generate OAuth access tokens for users who authorized the app, so keep it secure (server-side only). [sourced]
- To change app details later: Settings → Developer settings → OAuth apps → select the app → modify → **Update application**. [sourced] Optional features are toggled per app under the app's **Optional features** settings ("Opt-in"). [sourced]
- **Agent can do:** tell the developer exactly where the values live and wire them into server config/env once provided; flag any client-side exposure. **Human must do:** generate/copy the secret in their signed-in session and store it in a secrets manager — the secret is shown to the account holder, and an agent should never receive or type GitHub credentials. [guidance]

### Step 5 — Choose scopes (requested at authorization time, not at registration) [decision point]

- Scopes limit what an OAuth token can do; they never grant more than the authorizing user already has. Requested scopes are displayed to the user on the authorization form. [sourced]
- You request scopes in the initial authorization request as a space-delimited `scope` parameter (URL-encoded with `%20`), e.g. `scope=user%20repo_deployment`. [sourced]
- Key scopes (full table in GitHub's docs) [sourced]:
  - `(no scope)` — read-only access to public information (profile, repository info, gists).
  - `read:user`, `user:email`, `user:follow`, and `user` (read/write profile; includes `user:email` + `user:follow`).
  - `public_repo` — read/write to public repositories only (also required for starring public repos).
  - `repo` — full access to public **and private** repositories: code read/write, commit statuses, invitations, collaborators, deployment statuses, webhooks; also reaches org-owned projects/invitations/team memberships/webhooks and user projects. This is the broad one — most consent-screen drop-off and org-owner refusals trace back to asking for `repo` when something narrower would do.
  - Narrower repo slices: `repo:status`, `repo_deployment`, `repo:invite`, `security_events`, `read:repo_hook` / `write:repo_hook` / `admin:repo_hook`.
  - Org: `read:org`, `write:org`, `admin:org` (full org/team/project/membership management).
  - Keys: `read:public_key` / `write:public_key` / `admin:public_key`; `read:gpg_key` / `write:gpg_key` / `admin:gpg_key`.
  - `gist` (write gists), `notifications`, `project` / `read:project`, `delete_repo`, `write:packages` / `read:packages` / `delete:packages`, `codespace`, `workflow` (add/update GitHub Actions workflow files), `read:audit_log`, and `offline_access` (forces an expiring token + refresh token for that sign-in, for testing/rollout).
- No scope in the table is marked as requiring a separate GitHub approval step; sensitivity shows up as user consent friction and org-owner approval, not a GitHub review. [sourced — the scopes page lists all scopes with no approval column/process; absence noted as such]
- Users can edit granted scopes down, during or after the flow — your app must handle receiving less than requested (reduced functionality, or re-run the flow; users can always say no). Tokens store a normalized scope list (e.g., requesting `user,gist,user:email` yields `user` + `gist`, since `user` includes `user:email`). [sourced]
- You cannot scope source-code access to read-only. [sourced]
- Debugging: responses carry `X-OAuth-Scopes` (what your token has) and `X-Accepted-OAuth-Scopes` (what the endpoint checks). [sourced]
- **Agent can do:** derive the minimal scope set from the endpoints the integration calls, build the `scope` string, and write the reduced-functionality handling. **Human must do:** approve the scope ask as a product/trust decision (especially `repo`, `admin:*`, `delete_repo`, `workflow`) — it is what users and org owners will judge. [guidance on sourced facts]

### Step 6 — Implement the authorization flow (web flow; device flow for headless)

GitHub supports the standard authorization code grant and the Device Authorization Grant; the implicit grant is **not** supported. [sourced]

**Web application flow** [sourced]:

1. Redirect the user to `GET https://github.com/login/oauth/authorize` with:
   - `client_id` (required)
   - `redirect_uri` (strongly recommended; see Step 3 rules)
   - `scope` (space-delimited; if omitted, defaults to empty for new users, or to the scopes the user previously authorized for the app — no consent page is shown in that case)
   - `state` (strongly recommended — unguessable random string, CSRF protection; abort if the returned state doesn't match)
   - `code_challenge` + `code_challenge_method` (strongly recommended PKCE; method must be `S256`, `plain` is not supported)
   - Optional: `login` (suggest account), `allow_signup` (default `true`), `prompt=select_account` (force account picker)
   - CORS pre-flight (OPTIONS) is not supported on this endpoint.
2. If the user accepts, GitHub redirects back to your site with a temporary `code` (expires after **10 minutes**) and the `state` you sent.
3. Exchange the code server-side: `POST https://github.com/login/oauth/access_token` with `client_id`, `client_secret`, `code` (all required), plus `redirect_uri` (strongly recommended) and `code_verifier` (required if PKCE was used). Response (form-encoded by default; JSON/XML via `Accept` header) contains `access_token`, `scope`, `token_type=bearer` — and, for expiring-token apps or `offline_access`, also `refresh_token`, `expires_in`, `refresh_token_expires_in`.
4. Call the API as the user: `Authorization: Bearer <token>` against `https://api.github.com/...` (e.g., `GET https://api.github.com/user`). Revalidate the user's identity after every sign-in — a user can switch accounts during authorization.

**Expiring tokens / refresh** [sourced]: access token expires after 8 hours; refresh token expires after 6 months without use. Refresh via `POST https://github.com/login/oauth/access_token` with `grant_type=refresh_token` (+ `client_id`, `client_secret` unless device-flow-generated, `refresh_token`). Using a refresh token retires it and the old access token (rotate atomically; concurrent refreshes break each other). Scopes cannot be changed during refresh. An invalid/expired refresh token returns `bad_refresh_token` — send the user through the flow again. If the app also supports GitHub Enterprise Server, don't assume a refresh token is always returned (`offline_access` may be a no-op there).

**Device flow (CLI/headless)** [sourced]: enable it in app settings first (Step 3, item 9). Then `POST https://github.com/login/device/code` (`client_id`, `scope`) → show the user the `user_code` to enter at `https://github.com/login/device` within 15 minutes (900s) → poll `POST https://github.com/login/oauth/access_token` with `grant_type=urn:ietf:params:oauth:grant-type:device_code`, respecting the returned `interval` (polling faster yields `slow_down`, which adds 5s). The client secret is **not** needed for the device flow. Verification-code submissions are rate-limited to 50/hour per application.

**Consent-screen facts the guide should show** [sourced]: the user sees the app's developer contact information and the specific data requested; read vs write access is distinguished; when an app later requests *new* permissions, GitHub notifies the user of the differences; users must have a verified email address before they can authorize an OAuth app. If the user declines, GitHub redirects with `error=access_denied` (in practice users usually just close the tab).

- **Agent can do:** implement the whole flow (authorize URL with state+PKCE, code exchange, refresh with locking, device polling), and test against the developer's own account. **Human must do:** click "Authorize" in the consent screen for the test sign-in (and each end user does the same for themselves — consent is never delegable). [guidance on sourced flow]

### Step 7 — Get access to organization resources (the hidden approval) [decision point]

- When a user authorizes your app for their personal account, GitHub shows how the authorization affects each organization they belong to. For orgs **with** access restrictions, the user can request owner approval; if not approved, the app only reaches the org's **public** resources. For orgs **without** restrictions, authorization automatically extends to org resources. [sourced]
- Restrictions are **enabled by default for new organizations**; owners can disable them. Apps owned by the organization itself are automatically given access. [sourced]
- User-side request path: authorize for personal account first → Settings → Applications → **Authorized OAuth Apps** → select the app → **Request access** next to the organization → **Request approval from owners**. [sourced]
- Owner-side approval: the org owner reviews the request under the organization's **OAuth app policy** (Third-party Access) and grants or denies access; until then, API access to private org resources and webhook deliveries from private org repos are unavailable to the app. [sourced — owner steps from docs.github.com search excerpt; the approving page itself could not be re-opened in this pass due to a browser rate limit, so exact button labels on the owner side are [uncertain]]
- SAML SSO: if the user belongs to SSO-enabled orgs with a linked identity, they must have an **active SAML session for each organization** every time they authorize an OAuth app; missing sessions silently hide org resources — fix by visiting the org to authenticate, then re-authorizing (revoke + re-authorize if needed). [sourced]
- **Agent can do:** detect the symptom (token works personally, org repos missing/404), draft the "ask your org owner to approve" instructions with the exact click paths, and build the in-product empty-state that explains it. **Human must do:** the customer org owner must approve (or the user must request it) — neither you nor an agent can approve into someone else's organization. [guidance on sourced facts]

### Step 8 — (Optional) Marketplace listing & paid plans — the only GitHub-side review

Skip this entirely unless you want discovery/billing through GitHub Marketplace. [sourced]

- All listings (free or paid) must: accept the GitHub Marketplace Developer Agreement; include valid publisher contact info, a relevant description, a pricing plan, a valid privacy-policy link, and a support link and/or email; all extra links (ToS, status page) must work; the app must provide value beyond authentication; it must be publicly available (not preview/invite-only); and it must handle Marketplace plan-change/cancellation webhook events. Branding: logo, feature card, screenshots, well-written description; GitHub logo usage rules apply. Only organization owners can create/submit listings for org-owned apps. [sourced]
- Paid plans additionally require: the app owned by an organization that is a **verified publisher**; OAuth apps should have a **minimum of 200 users** (GitHub Apps: 100 installations); handling of purchase events (new, upgrade, downgrade, cancellation, free trial); both monthly and annual billing. When ready, you **request verification for the app listing** — this is a genuine GitHub review, but only for the listing, not for using the app. [sourced]
- Publisher verification checklist: accurate org profile + best support email; two-factor authentication required for the organization; a verified domain showing the "Verified" badge on the org profile; then **Request Verification** — "GitHub will review your details and let you know once your publisher verification is complete." GitHub's docs state no review duration. [sourced; duration [uncertain] — not stated]
- **Agent can do:** draft listing copy, check every link, implement purchase-event webhooks, prepare the verification checklist. **Human must do:** org owner submits, enables org-wide 2FA, verifies the domain via DNS, accepts agreements, and waits for GitHub's review. [guidance on sourced facts]

## Blockers and how to proceed when stuck

| Symptom | Likely cause [sourced] | How to proceed |
|---|---|---|
| `error=redirect_uri_mismatch` | `redirect_uri` doesn't match a registered callback URL (exact match required when wildcard matching is off) | Match the registered URL exactly, or omit `redirect_uri` to use the first registered callback; check port/path/subdomain against the wildcard rules |
| `error=access_denied` | User rejected authorization | Nothing to fix technically; reduce requested scopes (especially `repo`) and explain why each is needed before re-asking |
| `error=application_suspended` | App suspended for reported abuse/spam/API misuse | Contact GitHub Support via the support portal — the only route GitHub documents |
| Token works for the user but org repos are missing | Org has access restrictions on (default for new orgs) and hasn't approved the app; or no active SAML session for that org | User requests approval (Step 7 path) / org owner approves; establish SAML session at the org, then re-authorize |
| "This account is flagged, and therefore cannot authorize a third party application" | The *user's* account has a restriction or is under review (not caused by email verification, org approval, or SAML) | Retrying won't help while the restriction remains; user follows GitHub Appeal and Reinstatement |
| User can't authorize at all | Email address not verified | User verifies email first — required before authorizing any OAuth app |
| `bad_refresh_token` | Refresh token invalid/expired (6 months unused) or already rotated | Send the user through the web/device flow again for a fresh token pair; make refresh writes atomic to avoid self-inflicted rotation races |
| Device flow: `slow_down` / `device_flow_disabled` | Polling faster than `interval`; or device flow not enabled in app settings | Respect `interval` (+5s per `slow_down`); enable Device Flow in the app settings |
| Tokens mysteriously stop working | 10-token cap per user/app/scope (oldest/least-recently-used revoked); token pushed to a public repo/gist (auto-revoked); token unused for 1 year (auto-revoked); user revoked the app | Reuse one token per scope set instead of minting per session; never commit tokens; re-run authorization after revocation |
| 403/429 from the API | Primary or secondary rate limit (see below) | Back off using `x-ratelimit-reset` / `retry-after`; don't keep hammering — continued requests while limited may get the integration banned |

## Rate limits & other nuances [sourced]

- **Primary REST limit (OAuth tokens):** counts against the authorizing user's personal budget of **5,000 requests/hour**, pooled with their PATs and other apps acting for them. If the OAuth app is owned/approved by a GitHub Enterprise Cloud org and the user is a member, the limit is 15,000/hour (but spend still drains the user's 5,000 budget for other methods). Unauthenticated: 60/hour per IP. OAuth apps can also call public-data endpoints with client ID+secret at 5,000/hour per app (15,000 if Enterprise-Cloud-org-owned) — server-side only.
- **Secondary limits:** ≤100 concurrent requests (REST+GraphQL shared); ≤900 points/minute per REST endpoint (GET/HEAD/OPTIONS ≈1 pt, writes ≈5 pts); ≤80 content-generating requests/minute and ≤500/hour; **≤2,000 OAuth access-token requests/hour** per GitHub App/OAuth app. Exceeding returns 403/429; secondary limits can also trigger for undisclosed reasons and may change without notice.
- **Token issuance limits:** max 10 tokens per user/application/scope combination; max 10 tokens created per hour (hitting it triggers a re-authorization prompt, not a revocation).
- **Authorization code lifetime:** 10 minutes. **Device codes:** 15 minutes; 50 verification submissions/hour per app.
- **App cap:** 100 OAuth apps per user/organization. **Callback URLs:** max 10 per app.
- **No read-only code scope:** `repo`/`public_repo` grant read *and* write to code — there is no read-only source-code scope for OAuth apps (a core reason GitHub pushes GitHub Apps' fine-grained permissions).
- **Revocation side effect:** revoking all permission from an OAuth app deletes SSH keys the app generated for the user, including deploy keys.
- **Suspension exists:** GitHub can suspend an app for abuse/spam/API misuse (`application_suspended`); resolution is via GitHub Support. [sourced] What triggers suspension beyond that description is [uncertain] — not specified in the pages read.

## What could not be verified [uncertain]

- Exact hands-on minutes to register (GitHub states no duration; "one form" is the sourced fact, any minute figure is inference).
- The precise "Generate a new client secret" button label/placement on the OAuth app settings page (supported by a docs.github.com search excerpt for the Copilot SDK setup page; the page itself hit a browser rate limit before it could be opened in full).
- Exact button labels on the organization owner's approval screen (supported by a docs.github.com search excerpt for "Approving OAuth apps for your organization"; same rate-limit gap).
- Publisher-verification / Marketplace listing review duration (docs say GitHub "will review your details and let you know" — no timeline given).
- Whether GitHub shows any "unverified app" warning on the OAuth consent screen or imposes user-count limits on non-Marketplace OAuth apps — no such warning or cap appears in the creating/authorizing/scopes docs read; stated as absence-of-evidence, not proof. [uncertain]
- App-name uniqueness rules for OAuth apps specifically (docs read state uniqueness constraints for GitHub Apps in third-party summaries only; not confirmed in the OAuth app docs read). [uncertain]

## Sources

All URLs are GitHub's official documentation (docs.github.com):

- Creating an OAuth app — https://docs.github.com/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app
- Authorizing OAuth apps (building: endpoints, web/device flows, redirect rules, token limits) — https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps
- Scopes for OAuth apps — https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps
- Differences between GitHub Apps and OAuth apps — https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/differences-between-github-apps-and-oauth-apps
- Modifying an OAuth app — https://docs.github.com/en/apps/oauth-apps/maintaining-oauth-apps/modifying-an-oauth-app
- Activating optional features for OAuth apps — https://docs.github.com/en/apps/oauth-apps/maintaining-oauth-apps/activating-optional-features-for-oauth-apps
- Troubleshooting authorization request errors — https://docs.github.com/en/apps/oauth-apps/maintaining-oauth-apps/troubleshooting-authorization-request-errors
- Authorizing OAuth apps (using: consent screen, org effects, SAML, email verification) — https://docs.github.com/en/apps/oauth-apps/using-oauth-apps/authorizing-oauth-apps
- About OAuth app access restrictions — https://docs.github.com/en/organizations/managing-oauth-access-to-your-organizations-data/about-oauth-app-access-restrictions
- Requesting organization approval for OAuth apps — https://docs.github.com/en/account-and-profile/how-tos/organization-membership/requesting-organization-approval-for-oauth-apps
- Approving OAuth apps for your organization — https://docs.github.com/en/organizations/managing-oauth-access-to-your-organizations-data/approving-oauth-apps-for-your-organization
- Rate limits for the REST API — https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api
- Token expiration and revocation — https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/token-expiration-and-revocation
- Requirements for listing an app (Marketplace) — https://docs.github.com/en/apps/github-marketplace/creating-apps-for-github-marketplace/requirements-for-listing-an-app
- Applying for publisher verification for your organization — https://docs.github.com/en/apps/github-marketplace/github-marketplace-overview/applying-for-publisher-verification-for-your-organization
- GitHub OAuth setup (Copilot SDK; client ID/secret summary) — https://docs.github.com/en/copilot/how-tos/copilot-sdk/setup/github-oauth
