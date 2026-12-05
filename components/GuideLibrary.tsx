"use client";

import { useMemo, useState } from "react";
import type { Guide } from "@/lib/types";
import { DifficultyBadge } from "./GuideView";

export default function GuideLibrary({ guides }: { guides: Guide[] }) {
  const [query, setQuery] = useState("");
  const [difficulty, setDifficulty] = useState<string>("All");

  const filtered = useMemo(() => {
    return guides.filter((g) => {
      const matchesQuery =
        query.trim() === "" ||
        g.appName.toLowerCase().includes(query.toLowerCase()) ||
        g.provider.toLowerCase().includes(query.toLowerCase()) ||
        g.tagline.toLowerCase().includes(query.toLowerCase());
      const matchesDifficulty =
        difficulty === "All" || g.difficulty === difficulty;
      return matchesQuery && matchesDifficulty;
    });
  }, [guides, query, difficulty]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search apps…"
          className="w-full max-w-sm rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
        />
        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
        >
          <option>All</option>
          <option>Easy</option>
          <option>Medium</option>
          <option>Hard</option>
        </select>
        <span className="text-sm text-neutral-500">
          {filtered.length} of {guides.length} guides
        </span>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {filtered.map((g) => (
          <a
            key={g.slug}
            href={`/guides/${g.slug}`}
            className="block rounded-lg border border-neutral-200 p-5 transition hover:border-neutral-400 hover:shadow-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">{g.appName}</h2>
              <DifficultyBadge difficulty={g.difficulty} />
            </div>
            <p className="mt-2 line-clamp-3 text-sm text-neutral-600">
              {g.tagline}
            </p>
            <p className="mt-3 text-xs text-neutral-500">
              Setup: {g.timeToReady.setupTime.split(";")[0].split(".")[0]} ·
              Approval wait:{" "}
              {g.timeToReady.approvalWait.split(";")[0].split(".")[0]}
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              {g.composio.managedOAuth === true
                ? "Composio: managed OAuth available"
                : g.composio.managedOAuth === false
                  ? "Composio: bring your own OAuth app"
                  : "Composio: managed OAuth unconfirmed"}
            </p>
          </a>
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="mt-8 text-neutral-600">
          No guides match.{" "}
          <a href="/generate" className="text-sky-700 underline">
            Request this app
          </a>{" "}
          and the live generator will investigate it.
        </p>
      )}
    </div>
  );
}
