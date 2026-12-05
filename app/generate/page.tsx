"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import GuideView from "@/components/GuideView";
import type { Guide } from "@/lib/types";

function GenerateInner() {
  const searchParams = useSearchParams();
  const initial = searchParams.get("input") ?? "";
  const [input, setInput] = useState(initial);
  const [guide, setGuide] = useState<Guide | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function run(value: string) {
    const v = value.trim();
    if (!v) return;
    setLoading(true);
    setError(null);
    setGuide(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: v }),
      });
      const data = (await res.json()) as { guide?: Guide; error?: string };
      if (!res.ok || !data.guide) {
        setError(data.error ?? "Generation failed.");
      } else {
        setGuide(data.guide);
        const url = new URL(window.location.href);
        url.searchParams.set("input", v);
        window.history.replaceState(null, "", url.toString());
      }
    } catch {
      setError("Network error while generating. Try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initial) void run(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">Request an app</h1>
      <p className="mt-3 max-w-2xl text-neutral-600">
        Enter any app name or its developer-documentation URL. The generator
        fetches the app's public docs, extracts the OAuth signals (endpoints,
        scopes, approval requirements), and builds the same structured guide
        as the library — citing every page it read and flagging what it could
        not confirm. No language model is involved; where the docs are silent,
        the guide says so.
      </p>

      <form
        className="mt-6 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void run(input);
        }}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. Discord, or https://discord.com/developers/docs"
          className="w-full max-w-md rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-50"
        >
          {loading ? "Investigating…" : "Generate guide"}
        </button>
      </form>

      {loading && (
        <p className="mt-4 text-sm text-neutral-500">
          Fetching documentation and extracting OAuth signals — this can take
          up to a minute.
        </p>
      )}
      {error && (
        <p className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}

      {guide && (
        <div className="mt-8">
          <div className="mb-4 flex items-center gap-3">
            <button
              onClick={copyLink}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-50"
            >
              {copied ? "Link copied" : "Copy shareable link"}
            </button>
            <span className="text-xs text-neutral-500">
              The link re-runs generation for this app.
            </span>
          </div>
          <GuideView guide={guide} />
        </div>
      )}
    </div>
  );
}

export default function GeneratePage() {
  return (
    <Suspense>
      <GenerateInner />
    </Suspense>
  );
}
