import type { Guide, GuideStep, SourceRef } from "./types";

/**
 * Live guide generation: a fetch-and-structure pipeline.
 *
 * There is no LLM API key in this deployment, so generation is deliberately
 * mechanical: fetch the app's public documentation, extract OAuth-relevant
 * signals with pattern matching, and assemble the same structured guide the
 * library uses. Every extracted fact cites the page it came from; anything
 * the pipeline cannot find is reported as uncertain instead of invented.
 */

const FETCH_TIMEOUT_MS = 20000;
const MAX_PAGES = 6;
const MAX_BYTES = 200_000;
const USER_AGENT =
  "OAuthSetupGuides/0.1 (+https://github.com/Mango1504) research fetcher";

interface FetchedPage {
  url: string;
  text: string;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/https?:\/\//g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function candidateUrls(input: string): string[] {
  const trimmed = input.trim();
  const urls = new Set<string>();

  if (/^https?:\/\//i.test(trimmed)) {
    urls.add(trimmed);
    try {
      const u = new URL(trimmed);
      urls.add(`${u.origin}/`);
      // Many modern doc sites publish a plain-text index at /llms.txt —
      // small, fast, and high-signal for finding OAuth pages.
      urls.add(`${u.origin}/llms.txt`);
    } catch {
      /* ignore */
    }
    return [...urls];
  }

  // Treat input as an app name / bare domain.
  const name = trimmed.toLowerCase().replace(/\s+/g, "");
  const domain = name.includes(".") ? name : `${name}.com`;
  const bases = [
    `https://${domain}/`,
    `https://developers.${domain}/`,
    `https://docs.${domain}/`,
    `https://developer.${domain}/`,
    `https://api.${domain}/`,
  ];
  for (const b of bases) urls.add(b);
  return [...urls];
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function extractLinks(html: string, baseUrl: string): string[] {
  const hrefs = [...html.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map(
    (m) => m[1],
  );
  const resolved: string[] = [];
  for (const h of hrefs) {
    try {
      const u = new URL(h, baseUrl);
      if (u.protocol !== "https:" && u.protocol !== "http:") continue;
      const s = u.toString().split("#")[0];
      if (/oauth|developer|docs|api|auth/i.test(s)) resolved.push(s);
    } catch {
      /* ignore */
    }
  }
  return [...new Set(resolved)];
}

async function fetchPage(url: string): Promise<FetchedPage | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xhtml+xml" },
      redirect: "follow",
    });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") ?? "";
    if (!/text\/html|application\/xhtml|text\/plain/i.test(type)) return null;
    // Stream the body and stop at the byte cap — large doc pages can be
    // megabytes, and we only need the text-bearing head of the document.
    let html = "";
    if (res.body) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8", { fatal: false });
      let received = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        html += decoder.decode(value, { stream: true });
        if (received >= MAX_BYTES) {
          await reader.cancel().catch(() => undefined);
          break;
        }
      }
      html += decoder.decode();
    } else {
      html = await res.text();
    }
    const text = stripHtml(html);
    if (text.length < 80) return null;
    return { url: res.url || url, text: `${text}\n@@LINKS@@\n${extractLinks(html, res.url || url).join("\n")}` };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function gatherPages(input: string): Promise<FetchedPage[]> {
  const seen = new Set<string>();
  const initial = candidateUrls(input).filter((u) => {
    if (seen.has(u)) return false;
    seen.add(u);
    return true;
  });

  // Fetch the initial candidate set concurrently — sequential fetches of
  // slow doc sites would blow the serverless time budget.
  const firstBatch = (await Promise.all(initial.map(fetchPage))).filter(
    (p): p is FetchedPage => p !== null,
  );

  const pages = [...firstBatch];
  if (pages.length < MAX_PAGES) {
    const followUps: string[] = [];
    for (const page of firstBatch) {
      const linksPart = page.text.split("@@LINKS@@")[1] ?? "";
      for (const link of linksPart.split("\n").filter(Boolean)) {
        if (!seen.has(link)) {
          seen.add(link);
          followUps.push(link);
        }
      }
    }
    const room = MAX_PAGES - pages.length;
    const secondBatch = (
      await Promise.all(followUps.slice(0, room * 2).map(fetchPage))
    ).filter((p): p is FetchedPage => p !== null);
    pages.push(...secondBatch.slice(0, room));
  }
  return pages;
}

interface Signals {
  authorizeEndpoints: string[];
  tokenEndpoints: string[];
  scopeMentions: string[];
  approvalMentions: string[];
  redirectMentions: string[];
  rateLimitMentions: string[];
  oauthMentioned: boolean;
  apiKeyMentioned: boolean;
}

function sentencesAround(text: string, pattern: RegExp, max = 3): string[] {
  const out: string[] = [];
  const lower = text.toLowerCase();
  let match: RegExpExecArray | null;
  const re = new RegExp(pattern.source, "gi");
  while ((match = re.exec(lower)) !== null && out.length < max) {
    let start = Math.max(0, match.index - 140);
    let end = Math.min(text.length, match.index + 220);
    // Snap to word boundaries so snippets don't start/end mid-word.
    if (start > 0) {
      const sp = text.indexOf(" ", start);
      if (sp !== -1 && sp < match.index) start = sp + 1;
    }
    if (end < text.length) {
      const sp = text.lastIndexOf(" ", end);
      if (sp > match.index) end = sp;
    }
    const snippet = text.slice(start, end).trim();
    if (snippet && !out.includes(snippet)) out.push(snippet);
  }
  return out;
}

function extractSignals(pages: FetchedPage[]): Signals {
  const allText = pages.map((p) => p.text.split("@@LINKS@@")[0]).join("\n");
  const urls = [
    ...allText.matchAll(/https?:\/\/[^\s"'<>)]+/gi),
  ].map((m) => m[0].replace(/[.,;]+$/, ""));

  const authorizeEndpoints = [
    ...new Set(urls.filter((u) => /oauth2?\/(authorize|auth)\b/i.test(u))),
  ].slice(0, 3);
  const tokenEndpoints = [
    ...new Set(urls.filter((u) => /oauth2?\/token\b/i.test(u))),
  ].slice(0, 3);

  return {
    authorizeEndpoints,
    tokenEndpoints,
    scopeMentions: sentencesAround(allText, /\bscope[s]?\b/),
    approvalMentions: sentencesAround(
      allText,
      /\b(app review|review process|approval|submit (your|the) app|verification process|app directory)\b/,
    ),
    redirectMentions: sentencesAround(allText, /\bredirect uri\b/),
    rateLimitMentions: sentencesAround(allText, /\brate limit/),
    oauthMentioned: /\boauth\b/i.test(allText),
    apiKeyMentioned: /\bapi key\b/i.test(allText),
  };
}

export async function generateGuide(input: string): Promise<Guide> {
  const pages = await gatherPages(input);
  const signals = extractSignals(pages);
  const fetchedUrls = pages.map((p) => p.url);
  const sources: SourceRef[] = fetchedUrls.map((u) => ({
    label: new URL(u).hostname + new URL(u).pathname,
    url: u,
  }));

  const appName = /^https?:\/\//i.test(input.trim())
    ? new URL(input.trim()).hostname.replace(/^www\./, "")
    : input.trim();
  const slug = slugify(appName) || "generated";

  const uncertaintyNotes: string[] = [
    "This guide was generated by an automated fetch-and-structure pipeline (no language model). It only reports what it found in the fetched pages; absence of a signal does not prove absence of a requirement.",
  ];
  if (pages.length === 0) {
    uncertaintyNotes.push(
      "No public documentation pages could be fetched for this app, so no OAuth details could be extracted. Try the app's developer-docs URL directly.",
    );
  }
  if (!signals.oauthMentioned && pages.length > 0) {
    uncertaintyNotes.push(
      "The fetched pages do not mention OAuth. The provider may use API keys only, may document OAuth elsewhere, or may not offer third-party OAuth at all — unverified.",
    );
  }
  if (signals.approvalMentions.length === 0 && pages.length > 0) {
    uncertaintyNotes.push(
      "No approval/review process was found in the fetched pages. That does not prove there is none — many providers gate distribution behind review documented on separate pages.",
    );
  }
  if (signals.authorizeEndpoints.length === 0) {
    uncertaintyNotes.push("No OAuth authorize endpoint URL was found in the fetched pages.");
  }
  if (signals.tokenEndpoints.length === 0) {
    uncertaintyNotes.push("No OAuth token endpoint URL was found in the fetched pages.");
  }
  uncertaintyNotes.push(
    "Setup and approval timelines are not estimated: the pipeline does not invent durations the provider has not published.",
  );

  const hasApproval = signals.approvalMentions.length > 0;
  const difficulty: Guide["difficulty"] = hasApproval
    ? "Medium"
    : signals.oauthMentioned
      ? "Easy"
      : "Medium";

  const steps: GuideStep[] = [];
  steps.push({
    title: "Find the developer console and register an app",
    detail:
      pages.length > 0
        ? `Start from the provider's developer documentation (${fetchedUrls[0]}). Look for an app registration / developer console where you create an OAuth client and receive a client ID and secret. The pipeline could not confirm the exact console steps from the fetched pages — treat the linked docs as the source of truth.`
        : "No documentation could be fetched. Find the provider's developer portal and look for app registration there.",
    decisionPoints: ["Which developer account / organization will own the app?"],
    agentCanDo: ["Locate the registration docs and required fields from public pages"],
    humanMustDo: ["Create the developer account and register the app under your own identity"],
    evidence: "uncertain",
    sources,
  });

  if (signals.scopeMentions.length > 0) {
    steps.push({
      title: "Choose scopes",
      detail: `The fetched documentation mentions scopes: "${signals.scopeMentions[0]}" Request the narrowest scopes that cover your features; scope choice commonly determines whether extra review applies.`,
      decisionPoints: ["Which scopes does each feature need?", "Are any scopes restricted or gated?"],
      agentCanDo: ["Extract the documented scope list and map features to scopes"],
      humanMustDo: ["Decide the scope set and accept any review it triggers"],
      evidence: "sourced",
      sources,
    });
  }

  if (signals.redirectMentions.length > 0) {
    steps.push({
      title: "Register redirect URIs",
      detail: `The documentation references redirect URIs: "${signals.redirectMentions[0]}" Register the exact callback URL(s) your app uses; providers typically require an exact match.`,
      decisionPoints: ["Exact callback URL(s) for each environment"],
      agentCanDo: ["Draft the redirect URI list from your app's routes"],
      humanMustDo: ["Enter and save the URIs in the provider console"],
      evidence: "sourced",
      sources,
    });
  }

  if (signals.authorizeEndpoints.length > 0 || signals.tokenEndpoints.length > 0) {
    steps.push({
      title: "Implement the authorization-code flow",
      detail: `Endpoints found in the documentation — authorize: ${signals.authorizeEndpoints[0] ?? "not found"}; token: ${signals.tokenEndpoints[0] ?? "not found"}. Redirect the user to the authorize endpoint, receive the code at your redirect URI, and exchange it at the token endpoint server-side.`,
      decisionPoints: ["State parameter for CSRF protection", "Offline access / refresh tokens if you need background access"],
      agentCanDo: ["Write the authorize redirect and code-exchange integration"],
      humanMustDo: ["Store the client secret securely; never ship it to the browser"],
      evidence: "sourced",
      sources,
    });
  }

  if (hasApproval) {
    steps.push({
      title: "Go through app review / approval",
      detail: `The documentation mentions an approval step: "${signals.approvalMentions[0]}" Expect to submit the app for review before other users can connect it, and budget waiting time the provider may or may not publish.`,
      decisionPoints: ["What must be submitted (listing, demo, justification)?", "Does approval gate distribution or just directory listing?"],
      agentCanDo: ["Draft the submission text and checklist from the documented requirements"],
      humanMustDo: ["Submit the app and respond to reviewer questions as the app owner"],
      evidence: "sourced",
      sources,
    });
  }

  return {
    slug,
    appName,
    provider: appName,
    tagline: signals.oauthMentioned
      ? "OAuth is mentioned in this app's public documentation. This generated guide extracts what the docs state and flags what they don't."
      : "No OAuth mention found in the fetched documentation — this generated guide records what could and could not be confirmed.",
    difficulty,
    difficultyRationale: hasApproval
      ? "Rated Medium because the fetched documentation mentions an approval/review step. The pipeline cannot measure review depth or duration — treat this as a floor, not a verdict."
      : signals.oauthMentioned
        ? "Rated Easy because OAuth is documented and no approval step was found in the fetched pages. Absence of evidence is not evidence of absence — verify before relying on this."
        : "Rated Medium by default: the pipeline found too little documentation to judge difficulty.",
    timeToReady: {
      setupTime: "Not estimated — the pipeline does not invent durations the provider has not published.",
      approvalWait: hasApproval
        ? "An approval/review step is mentioned in the fetched docs; no published timeline was extracted."
        : "No approval step found in the fetched pages (unverified — see uncertainty notes).",
      notes: "Generated guides never state timelines the provider has not published.",
      evidence: "uncertain",
    },
    composio: {
      managedOAuth: "unknown",
      notes: "Check Composio's managed OAuth directory for this app; if no managed app exists, you register your own OAuth app and supply the client ID/secret.",
      sources: [
        { label: "Composio managed OAuth docs", url: "https://docs.composio.dev/toolkits/managed-auth" },
      ],
    },
    endpoints: {
      authorize: signals.authorizeEndpoints[0],
      token: signals.tokenEndpoints[0],
      notes:
        signals.authorizeEndpoints.length === 0 && signals.tokenEndpoints.length === 0
          ? "No endpoint URLs were found in the fetched pages."
          : "Extracted verbatim from the fetched documentation.",
    },
    steps,
    blockers:
      signals.rateLimitMentions.length > 0
        ? [
            {
              issue: `Rate limits mentioned in the docs: "${signals.rateLimitMentions[0]}"`,
              workaround: "Check whether limits differ for approved vs unapproved apps before designing around them.",
              evidence: "sourced",
              sources,
            },
          ]
        : [],
    uncertaintyNotes,
    sources,
    generated: true,
    generatedFrom: {
      input,
      fetchedUrls,
      fetchedAt: new Date().toISOString(),
    },
  };
}
