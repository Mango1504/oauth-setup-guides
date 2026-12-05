export type Evidence = "tested" | "sourced" | "uncertain";

export interface SourceRef {
  label: string;
  url: string;
}

export interface GuideStep {
  title: string;
  detail: string;
  /** Exact decision points the developer must resolve at this step (scopes, redirect URIs, consent screen, verification). */
  decisionPoints: string[];
  agentCanDo: string[];
  humanMustDo: string[];
  evidence: Evidence;
  sources: SourceRef[];
}

export interface Blocker {
  issue: string;
  workaround: string;
  evidence: Evidence;
  sources: SourceRef[];
}

export interface Guide {
  slug: string;
  appName: string;
  provider: string;
  tagline: string;
  difficulty: "Easy" | "Medium" | "Hard";
  difficultyRationale: string;
  timeToReady: {
    /** Hands-on setup time, excluding any provider review. */
    setupTime: string;
    /** Provider approval/review wait, stated separately. "None" when the provider has no approval step. */
    approvalWait: string;
    notes: string;
    evidence: Evidence;
  };
  composio: {
    /** Whether Composio offers a managed OAuth app for this provider. */
    managedOAuth: boolean | "unknown";
    notes: string;
    sources: SourceRef[];
  };
  endpoints: {
    authorize?: string;
    token?: string;
    notes?: string;
  };
  steps: GuideStep[];
  blockers: Blocker[];
  /** Anything the guide could not verify, stated plainly. */
  uncertaintyNotes: string[];
  sources: SourceRef[];
  /** True for guides produced by the live fetch-and-structure pipeline. */
  generated?: boolean;
  generatedFrom?: {
    input: string;
    fetchedUrls: string[];
    fetchedAt: string;
  };
}
