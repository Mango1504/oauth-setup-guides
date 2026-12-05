# Google OAuth App Setup — Research (Official Google Docs Only)

> Research date: 5 Dec 2026. Sources are Google's own documentation only
> (developers.google.com, support.google.com Cloud Console Help, console help pages).
> No accounts were created and nothing was tested live. Every factual claim below
> carries a source URL and an evidence label: [sourced] = stated in Google's docs
> read for this research; [uncertain] = not stated by Google (estimate or
> third-party, attributed).

---

## Summary

**Difficulty: Hard** (for a public app requesting sensitive/restricted scopes) —
the console setup itself is straightforward, but Google gates public use behind
brand verification + scope verification, and restricted scopes add an annual
third-party security assessment (CASA). [sourced]

Difficulty by case:

- **Non-sensitive scopes only** (e.g. basic Sign-In): Easy — no mandatory app
  verification. [sourced] — Google's Verification Help Center: "If your app
  utilizes only non-sensitive scopes, it is not mandatory for your app to
  complete the app verification process."
  https://support.google.com/cloud/answer/13463073 (help-center landing page;
  same statement also via search result)
- **Sensitive scopes** (e.g. Calendar, Contacts, `gmail.send`): Medium — brand
  verification + sensitive-scope verification, Google estimates ~10 business
  days for the scope review. [sourced]
- **Restricted scopes** (e.g. reading Gmail, full Drive access) with data passing
  through your servers: Hard — brand + restricted-scope verification + annual
  CASA security assessment by a Google-empanelled assessor; Google estimates
  ~6 weeks for restricted-scope verification. [sourced]

---

## Setup time vs approval wait (stated separately)

### Setup time (developer's own work, no waiting on Google)

Google does not publish a "time to set up" figure. The console work itself —
create project, enable APIs, configure Branding/Audience/Data Access, create a
Web-application OAuth client with redirect URIs, add test users — is a
click-through configuration flow in the Google Auth Platform. [sourced for the
steps; duration uncertain]

- Console configuration: [uncertain] roughly 30–90 minutes for a first-time
  developer, assuming the app's homepage/privacy-policy URLs and domain are
  already ready. (Estimate; Google states no setup duration.)
- Extra prep that verification demands and that can dominate setup time:
  a publicly accessible app homepage on a domain you own, a privacy policy on
  the same domain disclosing Google-user-data use, Search Console domain
  ownership verification, per-scope written justifications, and an unlisted
  YouTube demo video. [sourced] — https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification
  and https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification

### Approval wait (Google's own stated timelines)

Google **does publish timelines**, in its OAuth App Verification FAQ
(support.google.com), in a table headed "Expected time of completion":

| Verification type | Google's stated expected time |
|---|---|
| Brand Verification | **2–3 business days** |
| Sensitive Scope Verification | **10 business days** |
| Restricted Scope Verification | **6 weeks** (includes an additional security assessment) |

[sourced] — https://support.google.com/cloud/answer/13463817

Google's caveat, verbatim in the same table's footnote: "Please note that these
estimates are not guaranteed and will vary based on developer responsiveness."
[sourced] — https://support.google.com/cloud/answer/13463817

Corroborating statements on developers.google.com:

- Brand verification: "The brand verification process typically takes 2-3
  business days after submission." The automated check "usually completes in a
  few minutes"; manual review "usually takes 2-3 business days." [sourced] —
  https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification
- Sensitive scopes: "The sensitive scope verification process can take up to
  10 days to complete." [sourced] —
  https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification
- Restricted scopes: "the restricted scopes verification process can
  potentially take several weeks to complete" because of the annual security
  assessment; brand verification (2–3 business days) must complete first.
  [sourced] —
  https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification
- Google's Unverified Apps help page adds a looser bound: "Depending on the
  sensitivity of the data being requested, verification might require several
  months for the app to complete." [sourced] —
  https://support.google.com/cloud/answer/7454865

Note on sequentiality: brand verification must be published before data-access
(sensitive/restricted) verification can be requested — "you must have a
published branding status before you can request verification for data
access." [sourced] —
https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification

---

## Step-by-step setup path (with decision points)

### Step 1 — Create or select a Google Cloud project

"For your app to access and use Google OAuth APIs, it must have a
corresponding Google Cloud project." Create one if none exists. [sourced] —
https://support.google.com/cloud/answer/13461325

**Decision point:** Google recommends separate projects for
development/testing and production; only the production project is submitted
for verification. [sourced] — https://support.google.com/cloud/answer/13461325
and https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification

### Step 2 — Enable the Google APIs you need

APIs must be enabled in the API Library before their scopes can be added to
the project. Steps: open API Library → select/create project → select API →
Enable (enable billing / accept ToS if prompted). [sourced] —
https://support.google.com/cloud/answer/13461325

### Step 3 — Configure the OAuth consent screen (Google Auth Platform)

New-console flow (developers.google.com Workspace guide): Google API Console →
Menu → **Google Auth platform → Branding** → if "not configured yet", click
**Get Started**, then:

1. **App Information:** App name; User support email (where users contact you
   about consent). [sourced]
2. **Audience:** select user type — see decision point below. [sourced]
3. **Contact Information:** email for project change notifications. [sourced]
4. **Finish:** agree to the Google API Services User Data Policy → Continue →
   Create. [sourced]
5. If **External**: Audience → Test users → Add users (your email + other test
   users) → Save. [sourced]
6. **Data Access → Add or Remove Scopes:** declare scopes (see Step 5). [sourced]

Source: https://developers.google.com/workspace/guides/configure-oauth-consent

Consent-screen fields (support.google.com table): User type, App name, User
support email, App logo, App home page, App privacy policy, App ToS,
Authorized domains, Developer contact information, Scopes, Add test users,
Optional info, Summary. [sourced] — https://support.google.com/cloud/answer/13461325

**Decision point — User type (set once at creation):**

- **External:** "available to any user with a Google Account"; starts in test
  mode, available only to listed test users until published. [sourced] —
  https://support.google.com/cloud/answer/13461325
- **Internal:** only for apps under a Google Workspace Organization, users in
  that organization only; "You will not need to submit your app for
  verification." [sourced] — https://support.google.com/cloud/answer/13461325
- **Personal:** bound strictly to the Google Account that created it; no brand
  or data-access verification, no unverified-app screen, no user cap, no 7-day
  token expiry. One-time choice: a Personal project cannot later become
  External/Internal and vice versa. [sourced] —
  https://support.google.com/cloud/answer/15549945 and
  https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification

### Step 4 — Verify domain ownership; prepare homepage + privacy policy

Required before verification can be approved:

- Verify ownership of every authorized domain in Google Search Console using
  an account that is an Owner or Editor on the Cloud project. "We can't
  approve your OAuth verification request until your site ownership
  verification is complete." [sourced] —
  https://support.google.com/cloud/answer/7454865 and
  https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification
- The Authorized domains list must contain the top private domains used in the
  App domain URLs (homepage, privacy policy, ToS) **and** the redirect URIs /
  JavaScript origins of Web-application clients. [sourced] —
  https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification
- Homepage: publicly accessible (not login-gated), relevance to the app clear;
  Play Store / Facebook links are not valid homepages. [sourced] — same page.
- Privacy policy: visible to users, hosted on the **same domain** as the
  homepage, linked on the consent screen; homepage must describe the app's
  functionality and link to the privacy policy (and optional ToS); the policy
  must disclose how the app accesses, uses, stores, or shares Google user
  data, and use must stay within what the policy discloses. [sourced] — same page.

### Step 5 — Choose and declare scopes (the decision that sets your timeline)

Scopes are declared on the Data Access page via **Add or remove scopes**; only
scopes for enabled APIs are listed (or add manually). Added scopes are
classified as non-sensitive, sensitive, or restricted. [sourced] —
https://support.google.com/cloud/answer/15549135 and
https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification

**Scope categories** [sourced]:

| Category | Google's definition | What it requires |
|---|---|---|
| Non-sensitive | "Grant access only to limited data that's immediately relevant to a specific action" / "access to specific read-only data" | Basic app verification only (for branding); no additional verification, no security assessment |
| Sensitive | "Grant access to personal user data, resources, or actions" / "scopes that request access to private user data" (e.g. reading Calendar events, storing a Contact, deleting a YouTube video; `gmail.send`) | Basic + additional (sensitive-scope) verification; no security assessment |
| Restricted | "Grant access to highly-sensitive or extensive user data or actions" / "highly sensitive user data. For example, user's email data" (e.g. Gmail read/modify, full Drive) | Basic + additional (restricted-scope) verification **+ security assessment** (when data is accessed from/through a server) |

Sources: https://developers.google.com/workspace/guides/configure-oauth-consent
(scope-categories table: basic / additional / security-assessment columns),
https://support.google.com/cloud/answer/15549135 (definitions),
https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification
(examples).

**Decision rules Google states:**

- Request the narrowest scopes necessary; requesting more than needed can get
  the verification request rejected or redirected to a narrower scope.
  [sourced] — https://support.google.com/cloud/answer/13461325 and
  https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification
- Declare **all** scopes the app uses; scopes requested in code but not
  declared (or not yet approved) trigger the unverified-app screen and the
  100-user cap. [sourced] — https://support.google.com/cloud/answer/7454865
- Don't put a newly added sensitive/restricted scope into live auth requests
  until it is verified, or users see the unverified-app warning. [sourced] —
  https://support.google.com/cloud/answer/15549135
- Certain scopes are unavailable unless the OAuth clients use HTTPS URLs only.
  [sourced] — https://support.google.com/cloud/answer/15549135
- Restricted scopes also require the app to be a **permitted application
  type** for that product (e.g. Gmail/Drive policies list allowed types);
  if unsure, leave "What features will you use?" blank and Google's team
  determines the type. [sourced] —
  https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification

### Step 6 — Create OAuth client credentials

Any app using OAuth 2.0 must have credentials identifying it to Google's
OAuth 2.0 server. [sourced] — https://support.google.com/cloud/answer/13461325

Web-server flow steps (developers.google.com): Clients page → **Create
Client** → application type **Web application** → fill in form → Create.
Server-side apps must specify **authorized redirect URIs** (endpoints the
OAuth server sends responses to; `http://localhost:8080`-style URIs allowed
for testing). After creation, download `client_secret.json` and store it
securely where only the app can access it. [sourced] —
https://developers.google.com/identity/protocols/OAuth2WebServer

Redirect URI rules: the `redirect_uri` in an auth request must **exactly
match** a registered authorized redirect URI — scheme, case, and trailing
slash included — or Google returns `redirect_uri_mismatch`. [sourced] — same page.

### Step 7 — Test in "Testing" publishing status

External apps start in **Testing**: limited to up to 100 listed test users; a
warning is shown before a test user can authorize; test-user authorizations
(and refresh tokens issued with offline access) **expire 7 days from
consent** — except when the only scopes requested are a subset of
name/email/profile (`userinfo.email`, `userinfo.profile`, `openid` or OIDC
equivalents). [sourced] — https://support.google.com/cloud/answer/15549945

### Step 8 — Publish to production

Audience page → **Publish app** moves publishing status from Testing to **In
production**; the app becomes available to any Google Account (subject to
verification gates for branding display and sensitive/restricted scopes).
[sourced] — https://support.google.com/cloud/answer/15549945 and
https://support.google.com/cloud/answer/13461325

### Step 9 — Brand verification

Branding page → fill app name, logo, developer contact, links (saved as Draft
Branding) → **Verify Branding** (automated check usually a few minutes; manual
review 2–3 business days if needed) → on success, **Publish branding**. Brand
verification is required when the app is External + Published and displays a
logo/display name on the consent screen. [sourced] —
https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification

### Step 10 — Data-access verification (sensitive/restricted scopes)

Prerequisite: published branding. In the **Verification Center**:

1. Declare all scopes via Add or remove scopes. [sourced]
2. Provide up to three links to documentation for related features. [sourced]
3. **Scope justification:** for each sensitive scope, a detailed justification
   plus why a narrower scope isn't sufficient (Google gives a Calendar example
   in the docs). For restricted scopes, also describe the specific features
   enabled (Google allows restricted-scope data only for specific purposes).
   [sourced] — https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification
   and https://support.google.com/cloud/answer/15549135
4. **Demo video:** upload to YouTube Studio with visibility **Unlisted**; must
   show (a) the OAuth grant process users experience, in English, including
   sign-in flow if used; (b) the consent screen correctly displaying the App
   Name; (c) the browser address bar showing the app's OAuth client ID; (d)
   the functionality enabled by each requested sensitive/restricted scope.
   The video must cover all OAuth clients in the project. [sourced] —
   https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification
   and https://support.google.com/cloud/answer/15549135
5. Submit for Verification. Google's Trust & Safety / OAuth review team
   follows up **by email** to project owners/editors and the developer contact
   / support emails — keep them current. Review status is visible on the
   Branding / Verification Center pages, including whether review is paused
   awaiting your response. [sourced] —
   https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification
   and https://support.google.com/cloud/answer/13461325

For restricted scopes, the review team emails you when it's time to start the
security assessment. [sourced] — https://support.google.com/cloud/answer/13461325

### Step 11 — Security assessment (CASA) for restricted scopes

Trigger: the app requests restricted-scope data **and** can access that data
from or through a third-party server ("If you store or transmit restricted
scope data on servers, then you need to complete a security assessment").
[sourced] —
https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification

- Performed by Google-empanelled independent assessors using the App Defense
  Alliance **CASA** (Cloud Application Security Assessment) framework.
  [sourced] — same page.
- Must be repeated **at least every 12 months** from the assessor's Letter of
  Assessment (LOA) approval date to keep restricted-scope access; adding a new
  restricted scope may require reassessment. The review team emails you when
  recertification is due. [sourced] — same page.
- Annual reassessment is a **complete** test, not just changed parts; you must
  remediate critical/high findings (and mandatory SAQ findings) to receive an
  LOA; unremediated critical vulnerabilities can lead to API suspension.
  [sourced] — https://support.google.com/cloud/answer/13463817
- **Cost / who pays:** "Google does not charge the developer any fees for
  security assessment." Assessments are conducted by CASA-authorized
  independent assessors; "The cost for such a service is agreed on between
  the developer and the assessor without any involvement from Google." Google
  encourages contacting multiple assessors. Google's FAQ also mentions a
  "free tier 2 assessment" scope: if you are in scope for the free Tier 2
  assessment but choose to engage an authorized assessor directly, you pay
  the assessor. **Google publishes no price figure.** [sourced] —
  https://support.google.com/cloud/answer/13463817
- Tier calculation inputs (per Google FAQ): sensitivity of data accessed,
  number of users per data type, internal risk indicators. [sourced] — same page.
- Any dollar figure for CASA found online is third-party pricing, not Google's:
  [uncertain] third-party guides cite roughly US$500–6,000+/yr depending on lab
  and tier (e.g. https://oauthpilot.hrudvibandla.com/guides/google, labeled
  there as unverified third-party pricing). Do not present this as a Google figure.

---

## Limits before verification

- **Unverified app screen:** shown before the consent screen when the app uses
  sensitive/restricted scopes that aren't configured/verified, aren't selected
  on the consent-screen config, or whose verification is incomplete; also when
  scopes in code differ from scopes declared in the console. Removed once the
  app is verified. [sourced] — https://support.google.com/cloud/answer/7454865
- **100 new-user cap:** apps presenting the unverified-app screen are limited
  to **100 new users in total**; the cap applies over the **entire lifetime of
  the project and cannot be reset or changed**. Exhausting it disables Google
  sign-in for new users. The only appeal is to request verification.
  [sourced] — https://support.google.com/cloud/answer/7454865,
  https://support.google.com/cloud/answer/15549945,
  https://support.google.com/cloud/answer/13463817
- **Testing status:** up to 100 test users (quota consumed when a test user is
  added); warning shown to test users; authorizations + refresh tokens expire
  after 7 days (basic-profile-only exception). [sourced] —
  https://support.google.com/cloud/answer/15549945
- **Security Checkup** may flag the app as risky/unverified to users. [sourced]
  — https://support.google.com/cloud/answer/7454865

## "Testing" vs "In production"

| | Testing | In production |
|---|---|---|
| Who can authorize | Only up to 100 listed test users | Any user with a Google Account |
| Warning | Tester warning before authorization | Unverified-app warning if sensitive/restricted scopes unverified |
| Token lifetime | Authorizations & refresh tokens expire 7 days from consent (except basic profile scopes) | No 7-day expiry stated |
| Verification | Not applicable — apps in dev/testing/staging are not submitted for verification | Should complete verification if criteria met (branding display; sensitive/restricted scopes) |
| How to switch | Default for new External apps | Audience → **Publish app** |

[sourced] — https://support.google.com/cloud/answer/15549945 and
https://support.google.com/cloud/answer/13461325

Note: publishing to production does **not** itself require verification to
complete — an unverified production app still serves users but under the
unverified-app screen + 100-user lifetime cap until verified. [sourced] —
https://support.google.com/cloud/answer/15549945

## Exceptions — when verification is NOT required

[sourced] — https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification
and https://support.google.com/cloud/answer/7454865

1. **Personal use** — Personal mode project (single creator account only).
2. **Development / testing / staging** — leave publishing status in Testing.
3. **Service-owned data only** — service account accessing only its own data,
   no user data.
4. **Internal use only** — Workspace/Cloud Identity org, Internal user type
   (may still need org admin approval).
5. **Domain-wide installation** — Workspace apps always installed domain-wide.
6. **OAuth-based plugins** (e.g. SMTP for a website plugin) — per Unverified
   Apps page.
7. **Non-sensitive scopes only** — app verification not mandatory (per
   Verification Help Center).

## OAuth endpoints and flow (web server / authorization code flow)

[sourced] — https://developers.google.com/identity/protocols/OAuth2WebServer

- **Authorization endpoint:** `https://accounts.google.com/o/oauth2/v2/auth`
  (HTTPS only). Required query parameters: `client_id`, `redirect_uri`
  (exact match to a registered URI), `response_type=code`, `scope`
  (space-delimited). Recommended: `access_type=offline` (to receive a refresh
  token), `state` (CSRF protection). Optional: `include_granted_scopes`,
  `login_hint`, `prompt`.
- **Token endpoint:** `https://oauth2.googleapis.com/token` — exchange the
  authorization code for access + refresh tokens; also used to refresh access
  tokens. (The refresh token is returned on the first authorization.)
- **Flow steps:** (1) app identifies permissions needed; (2) app redirects user
  to Google with requested scopes; (3) user grants/denies on the consent
  screen; (4) Google redirects back to `redirect_uri` with `?code=...` or
  `?error=access_denied`; (5) server exchanges the code at the token endpoint;
  (6) call APIs with `Authorization: Bearer <access_token>`.
- Common errors Google documents: `redirect_uri_mismatch`, `invalid_client`,
  `invalid_grant`, `admin_policy_enforced` (Workspace admin blocked the
  scopes), `org_internal`, `deleted_client`, `disallowed_useragent`.
- Google's discovery document lists the same endpoints:
  `https://accounts.google.com/.well-known/oauth-authorization-server`
  (authorization_endpoint, token_endpoint, userinfo_endpoint
  `https://openidconnect.googleapis.com/v1/userinfo`, revocation_endpoint
  `https://oauth2.googleapis.com/revoke`, jwks_uri). [sourced]

---

## Blockers and how to proceed when stuck

1. **Unverified-app screen / sign-in disabled** — cause: requesting
   sensitive/restricted scopes not declared or not yet approved. Fix: align
   code scopes with console-declared scopes; submit those scopes for
   verification before using them live. If unsure which scopes are
   unapproved, reply to the last email from the verification team. [sourced] —
   https://support.google.com/cloud/answer/13463817
2. **100-user cap exhausted** — lifetime per project, cannot be reset; the
   only remedy is verification. Implication Google states: use separate
   dev/prod projects so testing doesn't burn the production project's cap.
   [sourced] — https://support.google.com/cloud/answer/15549945
3. **Refresh tokens die after 7 days** — app is External + Testing. Fix:
   publish to In production (requires completed Branding: app name, support
   email, homepage, privacy policy, authorized domain), then re-authorize
   once — tokens issued under Testing keep their 7-day limit. [sourced for
   the 7-day rule and publish path — https://support.google.com/cloud/answer/15549945;
   the "re-authorize after publishing" step is [uncertain] as a Google-stated
   instruction, though it follows from tokens retaining their issued expiry]
4. **Verification request auto-cancelled/rejected** — documented causes:
   project configuration changed mid-review (request deemed no longer
   applicable); **Rejected: Timeout** after 90 days without responding to the
   review team; **Rejected: Frequent Requests** (multiple submissions in a
   short period → wait at least 24 hours; changes cancelling a review more
   than once in 24h or twice a week trigger a mandatory ≥24h cooldown).
   A cancellation does not revoke existing verification/approved scopes.
   Notifications come from api-oauth-support@google.com — check spam.
   Resolution: gather requested info, resubmit. [sourced] —
   https://support.google.com/cloud/answer/16868008
5. **Rejected for sensitive/restricted scopes** — users' access to the
   unapproved scopes stops working; fix policy compliance and resubmit all
   materials. [sourced] — https://support.google.com/cloud/answer/13463817
6. **Domain not verified** — verification cannot be approved until Search
   Console ownership verification completes, with a project Owner/Editor
   account as verified owner. [sourced] —
   https://support.google.com/cloud/answer/7454865
7. **Scope too broad** — verification may be rejected or redirected to a
   narrower scope; re-check per-endpoint scope requirements in the API
   reference and re-justify. [sourced] —
   https://support.google.com/cloud/answer/13461325
8. **Changes after verification** — adding new redirect URLs/JavaScript
   origins, changing the product name, or adding new scopes can require going
   through verification again. [sourced] —
   https://support.google.com/cloud/answer/7454865
9. **Workspace admin blocks** — `admin_policy_enforced`: the user's Workspace
   admin must explicitly trust/allow the OAuth client ID for
   sensitive/restricted scopes. [sourced] —
   https://developers.google.com/identity/protocols/OAuth2WebServer
10. **Waiting on review with no news** — check Branding / Verification Center
    pages for status, including "paused while we wait for your response";
    watch the developer-contact and support emails. [sourced] —
    https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification

---

## "Agent can do" vs "Human must do" (per step)

An AI agent here means an assistant that can prepare content, draft text, and
(if given browser access by the user) click through the console under the
user's signed-in session. It cannot own a Google account, pass identity
checks, or be the legal/policy counterparty.

| Step | Agent can do | Human must do |
|---|---|---|
| 1. Create Cloud project | Guide the clicks; propose project naming/structure (separate dev/prod) | Sign in with own Google account; accept Google Cloud terms; own the project (Owner role) |
| 2. Enable APIs | Identify exactly which APIs/scopes the features need; walk through API Library | Accept API ToS; enable billing if prompted (payment identity) |
| 3. Consent screen / Branding | Draft app name, descriptions, support-email choice; fill fields under user's session | Provide/own the support email inbox; final approval of public-facing identity; agree to User Data Policy |
| 4. Homepage + privacy policy + domain | Draft homepage copy and privacy-policy text (incl. Limited Use disclosure wording Google suggests); prepare Search Console verification steps | Own the domain; publish the pages; complete DNS/HTML ownership verification as domain owner; take legal responsibility for policy accuracy (Google recommends legal advice) |
| 5. Scope selection | Map features → narrowest scopes; classify each scope (non-sensitive/sensitive/restricted) from Google's scope list; flag timeline impact of each choice | Decide product trade-offs (e.g. drop a restricted scope vs accept CASA); confirm scopes match real data use |
| 6. OAuth client + redirect URIs | Specify exact redirect URIs; generate the auth URL parameters; write the code-exchange integration code | Create the client under own account; download and securely store `client_secret.json`; never hand the secret to third parties |
| 7. Testing | Add test-user emails; run through the consent flow checklist; diagnose `redirect_uri_mismatch` etc. | Be (or recruit) the test users who click consent with real Google accounts |
| 8. Publish app | Verify branding fields complete; click Publish under user's session | Make the go-live decision |
| 9. Brand verification | Prepare all fields; click Verify Branding / Publish branding; monitor status | Respond if manual review asks for identity/domain evidence only the owner can supply |
| 10. Data-access verification | Draft per-scope justifications (incl. "why narrower isn't sufficient"); script the demo video shot-list against Google's checklist; assemble doc links | Record/upload the demo video showing the real app + real consent flow (Unlisted YouTube); attest that justifications are truthful; reply to Trust & Safety emails as project owner |
| 11. CASA security assessment | Prepare security documentation; help remediate findings; track the 12-month recertification date | Engage and **pay** the CASA-authorized assessor (contract is developer↔assessor); grant assessor read-only production access (Tier 3) or onsite/screen-share review; own remediation |
| Ongoing | Watch for review-team emails (if mailbox access granted); remind before annual re-verification; re-check scope classifications when Google reclassifies scopes | Stay responsive within 90 days or the request times out; approve any new-scope submissions |

[sourced] for the underlying requirements; the agent/human split itself is
analysis for the assignment, not a Google statement.

---

## Corrections vs the plan's assumption

Plan assumption: *"Google is the hard end: sensitive/restricted scopes and app
verification can take weeks."*

**Verdict: CONFIRMED, with precision added.** Google's own FAQ publishes the
timelines: brand verification 2–3 business days, sensitive-scope verification
10 business days, restricted-scope verification **6 weeks** — with the caveat
that estimates are not guaranteed and vary with developer responsiveness.
[sourced] — https://support.google.com/cloud/answer/13463817

Refinements the plan should absorb:

1. "Weeks" applies specifically to **restricted** scopes (6 weeks per Google),
   driven by the mandatory CASA security assessment when restricted data
   passes through your servers. Sensitive scopes are ~10 business days
   (~2 weeks). Brand verification alone is 2–3 business days. [sourced]
2. The steps are **sequential**: branding must be published before data-access
   verification can be requested, so total elapsed time for a restricted-scope
   app is brand (2–3 business days) + restricted verification (~6 weeks), plus
   the developer's own prep (homepage, privacy policy, domain verification,
   justifications, demo video) and any back-and-forth. [sourced]
3. Google's Unverified Apps page warns verification "might require several
   months" depending on data sensitivity — so 6 weeks is an estimate, not a
   ceiling. [sourced] — https://support.google.com/cloud/answer/7454865
4. Not every Google app is "the hard end": non-sensitive-only apps need no
   mandatory verification; Internal (Workspace-only) and Personal-mode apps
   are exempt entirely. The hardness is a function of scope choice + audience,
   decided in the first minutes of setup. [sourced]
5. Restricted-scope approval is **recurring**, not one-off: annual
   re-verification + full CASA reassessment every 12 months, paid by the
   developer to the assessor (Google charges no fee and publishes no price).
   [sourced]

## What could not be verified from Google's docs

- **CASA price in dollars** — Google publishes no figure; only that cost is
  agreed developer↔assessor, and that a free Tier 2 assessment scope exists.
  Any dollar range is third-party [uncertain].
- **CASA duration in isolation** — Google gives the combined restricted-scope
  verification estimate (6 weeks) and "several weeks" on developers.google.com,
  but no standalone assessor timeline. [sourced for the combined figure]
- **Console setup duration** — Google states no setup-time figure; the
  30–90 minute figure above is an [uncertain] estimate.
- **Whether publishing to production while unverified has any additional
  hidden gate** beyond the unverified screen + 100-user cap — docs describe
  those two consequences; nothing further was found. [sourced as far as stated]
- Exact current console UI labels may drift (Google has been migrating
  "OAuth consent screen" → "Google Auth Platform" pages); steps above follow
  the current developers.google.com Workspace guide. [sourced]

---

## Sources (all Google official docs unless labeled third-party)

1. OAuth App Verification FAQ — verification types & timelines, CASA cost policy, rejection, user cap: https://support.google.com/cloud/answer/13463817
2. Brand verification: https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification
3. Sensitive scope verification: https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification
4. Restricted scope verification: https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification
5. Submitting your app for verification (project, APIs, consent screen fields, publish, submit): https://support.google.com/cloud/answer/13461325
6. Unverified apps (warning screen, 100-user cap, domain verification gate): https://support.google.com/cloud/answer/7454865
7. Manage App Audience (user types, Testing vs In production, 7-day expiry, user cap): https://support.google.com/cloud/answer/15549945
8. Manage App Data Access (scope categories, justification, demo video): https://support.google.com/cloud/answer/15549135
9. Configure the OAuth consent screen and choose scopes (console flow, scope-category table): https://developers.google.com/workspace/guides/configure-oauth-consent
10. Using OAuth 2.0 for Web Server Applications (client creation, endpoints, flow, errors): https://developers.google.com/identity/protocols/OAuth2WebServer
11. OAuth discovery document: https://accounts.google.com/.well-known/oauth-authorization-server
12. Brand approvals & auto-cancellations (90-day timeout, frequent-request cooldown): https://support.google.com/cloud/answer/16868008
13. OAuth App Verification Help Center (non-sensitive-only exemption): https://support.google.com/cloud/answer/13463073
14. Third-party only, [uncertain] CASA price range: https://oauthpilot.hrudvibandla.com/guides/google
