import type { Evidence, Guide, SourceRef } from "@/lib/types";

export function EvidenceBadge({ evidence }: { evidence: Evidence }) {
  const styles: Record<Evidence, string> = {
    tested: "bg-emerald-100 text-emerald-800",
    sourced: "bg-sky-100 text-sky-800",
    uncertain: "bg-amber-100 text-amber-800",
  };
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${styles[evidence]}`}
      title={
        evidence === "tested"
          ? "Verified by attempting the setup"
          : evidence === "sourced"
            ? "Stated in the provider's own documentation"
            : "Not verified — treat with caution"
      }
    >
      {evidence}
    </span>
  );
}

export function DifficultyBadge({ difficulty }: { difficulty: Guide["difficulty"] }) {
  const styles: Record<Guide["difficulty"], string> = {
    Easy: "bg-emerald-600",
    Medium: "bg-amber-500",
    Hard: "bg-red-600",
  };
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold text-white ${styles[difficulty]}`}
    >
      {difficulty}
    </span>
  );
}

function SourceLinks({ sources }: { sources: SourceRef[] }) {
  if (sources.length === 0) return null;
  return (
    <p className="mt-2 text-xs text-neutral-500">
      Sources:{" "}
      {sources.map((s, i) => (
        <span key={s.url}>
          {i > 0 && " · "}
          <a
            href={s.url}
            target="_blank"
            rel="noreferrer"
            className="text-sky-700 underline decoration-dotted underline-offset-2 hover:text-sky-900"
          >
            {s.label}
          </a>
        </span>
      ))}
    </p>
  );
}

export default function GuideView({ guide }: { guide: Guide }) {
  return (
    <article>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold tracking-tight">
          {guide.appName} OAuth setup
        </h1>
        <DifficultyBadge difficulty={guide.difficulty} />
        {guide.generated && (
          <span className="inline-block rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-medium text-violet-800">
            generated live
          </span>
        )}
      </div>
      <p className="mt-2 max-w-3xl text-neutral-600">{guide.tagline}</p>
      <p className="mt-1 max-w-3xl text-sm text-neutral-500">
        {guide.difficultyRationale}
      </p>

      {guide.generated && guide.generatedFrom && (
        <div className="mt-4 rounded-lg border border-violet-200 bg-violet-50 p-4 text-sm text-violet-900">
          <p className="font-medium">How this guide was generated</p>
          <p className="mt-1">
            An automated pipeline fetched the app's public documentation and
            extracted OAuth-relevant signals (endpoints, scopes, approval
            requirements). No language model wrote this guide. Anything the
            pipeline could not find in the fetched pages is marked{" "}
            <strong>uncertain</strong> rather than filled in.
          </p>
          <p className="mt-2 text-xs">
            Input: {guide.generatedFrom.input} · Fetched{" "}
            {new Date(guide.generatedFrom.fetchedAt).toLocaleString()} ·{" "}
            {guide.generatedFrom.fetchedUrls.length} page(s) read
          </p>
        </div>
      )}

      <section className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-neutral-200 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
            Your setup time
          </h2>
          <p className="mt-2 text-sm leading-relaxed">
            {guide.timeToReady.setupTime}
          </p>
        </div>
        <div className="rounded-lg border border-neutral-200 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
            Approval wait
          </h2>
          <p className="mt-2 text-sm leading-relaxed">
            {guide.timeToReady.approvalWait}
          </p>
        </div>
      </section>
      <p className="mt-3 text-sm text-neutral-600">
        {guide.timeToReady.notes}{" "}
        <EvidenceBadge evidence={guide.timeToReady.evidence} />
      </p>

      <section className="mt-8 rounded-lg border border-neutral-200 p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
          With Composio
        </h2>
        <p className="mt-2 text-sm leading-relaxed">
          {guide.composio.managedOAuth === true
            ? "Composio offers a managed OAuth app for this provider — you may not need to register your own. "
            : guide.composio.managedOAuth === false
              ? "No managed OAuth app in Composio for this provider — you register your own OAuth app and supply your client ID/secret. "
              : "Managed-OAuth availability not confirmed for this provider. "}
          {guide.composio.notes}
        </p>
        <SourceLinks sources={guide.composio.sources} />
      </section>

      {(guide.endpoints.authorize || guide.endpoints.token) && (
        <section className="mt-8">
          <h2 className="text-xl font-semibold tracking-tight">OAuth endpoints</h2>
          <div className="mt-3 overflow-x-auto rounded-lg bg-neutral-950 p-4 font-mono text-xs leading-relaxed text-neutral-100">
            {guide.endpoints.authorize && (
              <p>
                <span className="text-neutral-400">authorize&nbsp;&nbsp;</span>
                {guide.endpoints.authorize}
              </p>
            )}
            {guide.endpoints.token && (
              <p>
                <span className="text-neutral-400">token&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span>
                {guide.endpoints.token}
              </p>
            )}
          </div>
          {guide.endpoints.notes && (
            <p className="mt-2 text-sm text-neutral-600">{guide.endpoints.notes}</p>
          )}
        </section>
      )}

      <section className="mt-10">
        <h2 className="text-xl font-semibold tracking-tight">Step-by-step path</h2>
        <ol className="mt-4 space-y-6">
          {guide.steps.map((step, i) => (
            <li key={i} className="rounded-lg border border-neutral-200 p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-neutral-900 text-xs font-bold text-white">
                  {i + 1}
                </span>
                <h3 className="font-semibold">{step.title}</h3>
                <EvidenceBadge evidence={step.evidence} />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-neutral-700">
                {step.detail}
              </p>
              {step.decisionPoints.length > 0 && (
                <div className="mt-3 rounded-md bg-amber-50 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                    Decide here
                  </p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-amber-900">
                    {step.decisionPoints.map((d, j) => (
                      <li key={j}>{d}</li>
                    ))}
                  </ul>
                </div>
              )}
              {(step.agentCanDo.length > 0 || step.humanMustDo.length > 0) && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-md bg-sky-50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-sky-800">
                      Agent can do
                    </p>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-sky-900">
                      {step.agentCanDo.map((a, j) => (
                        <li key={j}>{a}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-md bg-rose-50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-rose-800">
                      You must do
                    </p>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-rose-900">
                      {step.humanMustDo.map((h, j) => (
                        <li key={j}>{h}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
              <SourceLinks sources={step.sources} />
            </li>
          ))}
        </ol>
      </section>

      {guide.blockers.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-semibold tracking-tight">
            Blockers and how to get unstuck
          </h2>
          <div className="mt-4 space-y-4">
            {guide.blockers.map((b, i) => (
              <div key={i} className="rounded-lg border border-red-200 bg-red-50/50 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium text-red-900">{b.issue}</p>
                  <EvidenceBadge evidence={b.evidence} />
                </div>
                <p className="mt-2 text-sm leading-relaxed text-neutral-700">
                  <span className="font-medium">Workaround: </span>
                  {b.workaround}
                </p>
                <SourceLinks sources={b.sources} />
              </div>
            ))}
          </div>
        </section>
      )}

      {guide.uncertaintyNotes.length > 0 && (
        <section className="mt-10 rounded-lg border border-amber-300 bg-amber-50 p-4">
          <h2 className="font-semibold text-amber-900">
            What we could not verify
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-900">
            {guide.uncertaintyNotes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <h2 className="text-xl font-semibold tracking-tight">All sources</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
          {guide.sources.map((s) => (
            <li key={s.url}>
              <a
                href={s.url}
                target="_blank"
                rel="noreferrer"
                className="text-sky-700 underline decoration-dotted underline-offset-2 hover:text-sky-900"
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
