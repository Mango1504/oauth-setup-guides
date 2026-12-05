import fs from "node:fs";
import path from "node:path";
import type { Guide } from "./types";

const GUIDES_DIR = path.join(process.cwd(), "content", "guides");

export function getAllGuides(): Guide[] {
  if (!fs.existsSync(GUIDES_DIR)) return [];
  return fs
    .readdirSync(GUIDES_DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(fs.readFileSync(path.join(GUIDES_DIR, f), "utf8")) as Guide)
    .sort((a, b) => a.appName.localeCompare(b.appName));
}

export function getGuide(slug: string): Guide | undefined {
  return getAllGuides().find((g) => g.slug === slug);
}
