# Bring-Your-Own-App Case — Microsoft Excel (Microsoft Graph via Entra ID) Research (Composio APM take-home)

Research date: 2026-12-06. Provider claims are sourced from Microsoft's own documentation
(learn.microsoft.com) only; BYO/connection claims are sourced from Composio's docs
(composio.dev / docs.composio.dev) only. Every factual claim carries an evidence label:
**[sourced]** = stated in the cited official page; **[uncertain]** = could not verify from
official docs in this pass. Nothing is marked [tested] — no Azure account was created, no
sign-in was performed.

## Chosen app: Microsoft Excel (Composio toolkit: `excel`), via Microsoft Graph + Microsoft Entra ID

### Why Microsoft (and why the framing matters)

- Excel HAS a Composio-managed OAuth app: Composio's Excel auth guide documents both paths —
  Part 1 "Connect Excel with Composio Managed OAuth" and Part 2 "Use your own OAuth
  credentials". So this guide is NOT a "no managed OAuth exists" case. [sourced —
  https://composio.dev/auth/excel ]
- Composio's own docs give the reasons to bring your own app anyway: dedicated provider rate
  limits (managed connections share quota with other Composio customers), your name on the
  consent screen, custom scopes beyond the managed set, faster polling triggers, and custom
  instances. [sourced — https://docs.composio.dev/docs/authentication/custom-app-vs-managed-app ]
- The contrast none of the other three guides have: **tenant admin consent**. The gate is not
  Microsoft reviewing your app — it is each customer organization's Entra admin deciding
  whether your app may be consented to in their tenant. [sourced — see "Consent" below]

## Summary

**Difficulty: Medium** — registration is self-serve with no Microsoft review queue, but the
friction is enterprise-shaped: the supported-account-types choice decides who can sign in,
locked-down customer tenants require their own admin to consent before any user connects,
multitenant apps from unverified publishers hit consent warnings (and blocked user consent
under risk-based step-up consent), and the client secret expires within 24 months so rotation
is a permanent operational duty. [sourced — see below]

## Setup time vs approval wait

- **Setup time (hands-on):** One app registration (name + supported account types), one
  redirect URI, one client secret, and the delegated Graph permissions — all self-serve in
  the Microsoft Entra admin center. Prerequisites: an Azure account with an active
  subscription and at least the Application Developer role. [sourced —
  https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app ]
  Microsoft publishes no minute estimate; any exact duration is [uncertain].
- **Approval wait (provider review):** None from Microsoft for the app itself — there is no
  app review before users can consent. [sourced — the registration quickstart goes from
  "Register" to a usable app with no review step; consent is per-user/per-tenant]
  Two separate waits can apply instead:
  1. **Per-customer-tenant admin consent** where tenant policy requires it. Microsoft states
     no timeline; it depends on each customer's admin. [sourced absence —
     https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/grant-admin-consent ]
  2. **Publisher verification** (multitenant apps): free, and "Developers who have already
     met these requirements can be verified in minutes" — but the Partner Program account
     verification prerequisite has no Microsoft-stated timeline. [sourced —
     https://learn.microsoft.com/en-us/entra/identity-platform/publisher-verification-overview ]

## Step-by-step setup path

### Step 0 — Decide: Composio-managed app or your own Entra ID app [decision point]

- Managed: no app registration, no client credentials, no redirect URIs, no app review;
  Composio requests a default scope set. [sourced —
  https://docs.composio.dev/docs/authentication/custom-app-vs-managed-app ]
- Your own app when: you need your name on consent screens, custom scopes outside the
  managed set, dedicated rate limits (managed shares quota), faster polling triggers, or a
  custom instance. [sourced — same page]
- Moving later is possible but "users reconnect once when you do" — an earlier move means
  fewer people to reconnect. [sourced — same page]
- Token custody is unchanged either way: "Choosing your own OAuth app changes app ownership,
  branding, scopes, and provider quota, not token custody." [sourced — same page]
- **Agent can do:** compare the scopes your features need against the managed set and
  recommend. **Human must do:** make the product call. [guidance on sourced facts]

### Step 1 — Register the app in Microsoft Entra ID [decision point: supported account types]

- Path: Microsoft Entra admin center → Entra ID → App registrations → New registration;
  enter a Name (app users can see it; changeable; duplicates allowed). [sourced —
  https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app ]
- Supported account types (who can use the app): Single tenant only (your tenant) /
  Multiple Entra ID tenants (multitenant SaaS) / Any Entra ID tenant + Personal Microsoft
  accounts / Personal accounts only. Microsoft recommends single tenant for most apps.
  [sourced — same page] For Composio use, "With Composio's default common sign-in endpoint,
  use an audience that allows the accounts you intend to connect." [sourced —
  https://composio.dev/auth/excel ]
- "Once created, you can't move the application object between different tenants." [sourced —
  quickstart page] Whether supported account types can be changed after registration, and
  under what constraints, was not verified in this pass. [uncertain]
- New registrations get the User.Read permission by default. [sourced — quickstart page]
- Record the Application (client) ID from Overview. [sourced — quickstart page]
- **Agent can do:** recommend the account-types choice from the audience you intend to
  connect; give the exact click path. **Human must do:** sign in with an account holding at
  least Application Developer and submit the registration. [guidance on sourced facts]

### Step 2 — Register the redirect URI [decision point: exact callback URL]

- For Composio, select the **Web** platform and register Composio's callback exactly:
  `https://backend.composio.dev/api/v1/auth-apps/add`. [sourced — https://composio.dev/auth/excel ]
- Microsoft's rules: redirect URIs must begin with `https` (localhost exceptions), are
  case-sensitive, and must match exactly — a mismatch returns `AADSTS50011: The reply URL
  specified in the request does not match the reply URLs configured for the application`.
  Max 256 redirect URIs (work/school audiences) or 100 (when personal accounts are
  included); 256 characters each; no special characters `! $ ' ( ) , ;`; no Internationalized
  Domain Names. [sourced — https://learn.microsoft.com/en-us/entra/identity-platform/reply-url ]
- Query parameters are allowed only for apps that sign in work/school accounts only — not
  for any app configured for personal Microsoft accounts. Wildcard URIs are unsupported for
  apps including personal accounts, and strongly discouraged generally. [sourced — same page]
- Optional: keep composio.dev out of the redirect by forwarding from your own domain (302 to
  `https://backend.composio.dev/api/v3/toolkits/auth/callback`, preserving the query string).
  "Microsoft doesn't verify redirect URI domains, so the Composio callback works in
  production." [sourced — https://composio.dev/auth/excel ]
- **Agent can do:** supply the exact callback value; warn on case/query-param rules.
  **Human must do:** enter and save it in the registration. [guidance on sourced facts]

### Step 3 — Create the client secret [decision point: expiry / rotation policy]

- Path: Certificates & secrets → New client secret; add a description, choose an expiry,
  Add. [sourced — https://composio.dev/auth/excel ;
  https://learn.microsoft.com/en-us/entra/identity-platform/how-to-add-credentials ]
- "Client secret lifetime is limited to two years (24 months) or less. You can't specify a
  custom lifetime longer than 24 months." Microsoft recommends less than 12 months.
  [sourced — Microsoft Learn credentials page]
- Copy the secret **Value** immediately: "This secret value is *never displayed again* after
  you leave this page." The Value is not the Secret ID. [sourced — same page;
  https://composio.dev/auth/excel ]
- Keep public client flows disabled for this confidential Web client. [sourced —
  https://composio.dev/auth/excel ]
- Microsoft recommends certificates over client secrets for production. [sourced —
  credentials page]
- **Agent can do:** set the rotation reminder and prepare secret storage. **Human must do:**
  copy the Value while signed in and store it privately — never via chat. [guidance]

### Step 4 — Add Microsoft Graph delegated permissions [decision point: scope set]

- Path: API permissions → Add a permission → Microsoft Graph → Delegated permissions (the
  app acts for the signed-in user). [sourced — https://composio.dev/auth/excel ]
- For Excel workbook operations, "Microsoft requires `Files.ReadWrite`, even for that read
  operation" (listing worksheets). `User.Read` supports profile access and `offline_access`
  continued access. [sourced — https://composio.dev/auth/excel ]
- Admin-consent flags (Microsoft's OneDrive permissions reference): delegated
  `Files.ReadWrite` — Admin Consent Required: **No**; delegated `Files.ReadWrite.All` — No;
  application (app-only) `Files.Read.All` / `Files.ReadWrite.All` — **Yes**. [sourced —
  https://learn.microsoft.com/en-us/onedrive/developer/rest-api/concepts/permissions_reference?view=odsp-graph-online ]
- The flag is not the whole story: tenant user-consent policy can still require an admin to
  consent before users can (Composio's guide notes "Tenant policy may require administrator
  approval"). [sourced — https://composio.dev/auth/excel ]
- Whether some SharePoint-hosted workbook scenarios need `Sites.*` permissions beyond
  `Files.ReadWrite` was not verified in this pass. [uncertain]
- **Agent can do:** map features to the minimal delegated set; flag app-only (.All
  application) permissions as admin-consent territory. **Human must do:** tick the
  permissions in the registration. [guidance on sourced facts]

### Step 5 — Wire the app into Composio (custom auth config)

- In Composio: Auth Configs → Create → Excel → OAuth 2.0 → Your Own Credentials; enter the
  Client ID and client-secret Value; keep the Redirect URI identical to the registered Web
  callback; choose scopes supported by your app registration; Create Auth Config. [sourced —
  https://composio.dev/auth/excel ]
- Creating the auth config is not enough: a session uses it only when you pass its ID
  (`ac_…`) in `authConfigs`, keyed by toolkit; toolkits left out keep using managed auth.
  [sourced — https://docs.composio.dev/docs/authentication/custom-app-vs-managed-app ]
- Connect a test account and confirm **Active** on the Connected Accounts tab (the config's
  Enabled state is separate from connected-account status). [sourced —
  https://composio.dev/auth/excel ]
- **Agent can do:** walk the dashboard steps; verify the two redirect URIs match exactly;
  align Composio scopes with the registration; check Active. **Human must do:** paste the
  secret Value into Composio, sign in to Microsoft, and accept the consent prompt.
  [guidance on sourced facts]

### Step 6 — Consent: user consent, tenant admin consent, publisher verification [the enterprise gate]

- The flow: authorize at `https://login.microsoftonline.com/{tenant}/oauth2/v2.0/authorize`
  (`{tenant}` = `common`, `organizations`, `consumers`, or a tenant ID); token at
  `https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token`; authorization codes
  "expire after about 1 minute". [sourced —
  https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow ]
- Admin-restricted permissions: if your app requests one from an organizational user, "the
  user receives an error message that says they're not authorized to consent to your app's
  permissions" — request them from a Global Administrator instead. [sourced — same page]
- Tenant-wide admin consent: requires Privileged Role Administrator (any permission, any
  API) or Cloud Application Administrator / AI Administrator / Application Administrator
  (any permission except Microsoft Graph app roles). Admin consent URL format:
  `https://login.microsoftonline.com/{organization}/adminconsent?client_id={client-id}`.
  Granting tenant-wide admin consent may revoke permissions previously granted tenant-wide
  for that app (user-granted permissions unaffected). [sourced —
  https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/grant-admin-consent ]
- On the consent screen, leave "Consent on behalf of your organisation" unchecked unless an
  administrator intends tenant-wide approval. [sourced — https://composio.dev/auth/excel ]
- Publisher verification (multitenant apps): a blue verified badge appears on the consent
  prompt. Requirements include a verified Microsoft AI Cloud Partner Program (CPP) account
  (partner global account) with its PartnerID associated to the app; the app registered with
  a work/school account (apps registered with a personal Microsoft account can't be verified);
  a publisher domain set (can't be `*.onmicrosoft.com`); the person verifying must hold
  Application Administrator or Cloud Application Administrator in Entra ID and CPP Partner
  Admin or Account Admin in Partner Center, and sign in with MFA. Free; "verified in
  minutes" once prerequisites are met. [sourced —
  https://learn.microsoft.com/en-us/entra/identity-platform/publisher-verification-overview ]
- Risk-based step-up consent: since November 2020, if enabled, "users can't consent to most
  newly registered multitenant apps that *aren't* publisher verified" — the policy applies to
  apps registered after November 8, 2020 that request permissions beyond basic sign-in and
  read user profile, from users in tenants other than the registration tenant; a warning
  tells the user the app is from an unverified publisher. [sourced — same page]
- **Agent can do:** prepare the admin-consent URL for each customer tenant, draft the
  justification an admin will read, and run the publisher-verification checklist. **Human
  must do:** the customer's admin grants (or refuses) consent in their tenant; the publisher
  completes CPP verification as the organization. [guidance on sourced facts]

## Blockers and how to proceed when stuck

1. **`AADSTS50011` — reply URL mismatch.** The redirect URI in the request doesn't match any
   registered URI (exact, case-sensitive match). Proceed: compare character-for-character
   in the registration and the Composio auth config (watch case and trailing paths; query
   parameters are rejected outright for apps supporting personal accounts). [sourced —
   https://learn.microsoft.com/en-us/entra/identity-platform/reply-url ]
2. **Invalid client secret at token time.** Usual causes: the Secret ID was pasted instead
   of the Value, or the secret has expired (lifetime is capped at 24 months). Proceed:
   create a new secret, copy the Value immediately (it is never shown again), update
   Composio. [sourced — https://learn.microsoft.com/en-us/entra/identity-platform/how-to-add-credentials ;
   https://composio.dev/auth/excel ]
3. **User told they are not authorized to consent.** The requested permission is
   admin-restricted, or the tenant's user-consent policy requires admin approval. Proceed:
   send the tenant admin the admin-consent URL
   (`https://login.microsoftonline.com/{organization}/adminconsent?client_id={client-id}`) or
   have them grant tenant-wide admin consent in the Entra admin center (Privileged Role
   Administrator, or Cloud/Application Administrator except for Graph app roles). [sourced —
   https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow ;
   https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/grant-admin-consent ]
4. **Unverified-publisher warning / blocked user consent (multitenant).** Risk-based step-up
   consent blocks user consent to most unverified multitenant apps registered after
   8 Nov 2020 requesting beyond basic profile. Proceed: complete publisher verification
   (CPP account + PartnerID + publisher domain; free), or have each tenant's admin consent.
   [sourced — https://learn.microsoft.com/en-us/entra/identity-platform/publisher-verification-overview ]
5. **Secret expiry outage.** When the client secret expires (≤24 months after creation),
   token requests fail until a new secret is created and updated everywhere it is used.
   Proceed: track the expiry date from creation day and rotate ahead of it; Microsoft
   recommends <12-month lifetimes and certificates for production. [sourced —
   https://learn.microsoft.com/en-us/entra/identity-platform/how-to-add-credentials ]
6. **Wrong supported account types.** Personal Microsoft accounts can't sign in to an
   org-only app (and vice versa); enabling personal accounts also bans query parameters in
   redirect URIs and wildcard URIs. Proceed: fix the audience to match the accounts you
   intend to connect (with Composio's common endpoint, the audience must allow them).
   [sourced — https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app ;
   https://learn.microsoft.com/en-us/entra/identity-platform/reply-url ;
   https://composio.dev/auth/excel ]

## Agent vs Human split (summary)

| Step | Agent can do | Human must do |
|---|---|---|
| 0. Managed vs own app | Compare needed scopes vs managed set; recommend | Make the product call |
| 1. Register app | Recommend account types; exact click path | Sign in (Application Developer+); submit registration |
| 2. Redirect URI | Supply exact Composio callback; case/query rules | Enter + save in the registration |
| 3. Client secret | Rotation reminder; secret storage prep | Copy the Value once, store privately |
| 4. Permissions | Minimal delegated set per feature | Tick permissions in the registration |
| 5. Composio config | Dashboard walkthrough; redirect exact-match; verify Active | Paste secret; sign in; accept consent |
| 6. Consent / verification | Admin-consent URLs; admin justification draft; verification checklist | Customer admin consents; publisher completes CPP verification |

## What could not be verified

- **Exact hands-on minutes:** Microsoft publishes no duration for registration. [uncertain]
- **CPP (Partner Program) account verification duration:** publisher verification itself is
  "minutes" once prerequisites are met; the CPP verification timeline is not stated.
  [uncertain]
- **Per-tenant admin consent turnaround:** depends on each customer's admin; Microsoft states
  no timeline. [uncertain]
- **SharePoint workbook permission nuance:** whether some SharePoint-hosted workbook
  scenarios need `Sites.*` beyond `Files.ReadWrite` — Composio's Excel guide uses
  `Files.ReadWrite`; not verified for every SharePoint case. [uncertain]
- **Changing supported account types after registration:** constraints not verified in this
  pass (the app object cannot move between tenants — that part is sourced). [uncertain]

## Sources

### Microsoft (provider setup claims)

- https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app — Register an app: prerequisites (Azure subscription, Application Developer), supported account types, can't move tenants, User.Read default.
- https://learn.microsoft.com/en-us/entra/identity-platform/reply-url — Redirect URI restrictions: https, case-sensitive exact match, AADSTS50011, max counts/length, query-param and wildcard rules.
- https://learn.microsoft.com/en-us/entra/identity-platform/how-to-add-credentials — Client secrets: 24-month max lifetime, <12 months recommended, Value never displayed again, certificates recommended for production.
- https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow — Authorize/token endpoints, tenant values, ~1-minute code expiry, admin-restricted permission errors.
- https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/grant-admin-consent — Tenant-wide admin consent: roles, adminconsent URL format, revocation note.
- https://learn.microsoft.com/en-us/entra/identity-platform/publisher-verification-overview — Publisher verification: CPP requirements, free, minutes once prerequisites met, risk-based step-up consent (Nov 2020).
- https://learn.microsoft.com/en-us/onedrive/developer/rest-api/concepts/permissions_reference?view=odsp-graph-online — Files permissions table: delegated Files.ReadWrite admin-consent flag = No; app-only .All = Yes.

### Composio (BYO status + connection claims)

- https://composio.dev/auth/excel — Excel managed OAuth (Part 1) and bring-your-own flow (Part 2): Entra registration, v1 callback, secret Value handling, delegated permissions, Files.ReadWrite required for worksheet listing, custom-domain callback option.
- https://docs.composio.dev/docs/authentication/custom-app-vs-managed-app — Managed vs custom auth: BYO reasons (rate limits, branding, scopes, polling, custom instances), reconnect-once on move, auth config ID must be passed in `authConfigs`, token custody unchanged.
