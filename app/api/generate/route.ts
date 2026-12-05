import { NextResponse } from "next/server";
import { generateGuide } from "@/lib/generate";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  let input = "";
  try {
    const body = (await req.json()) as { input?: string };
    input = (body.input ?? "").trim();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (!input) {
    return NextResponse.json(
      { error: "Enter an app name or a documentation URL." },
      { status: 400 },
    );
  }
  if (input.length > 300) {
    return NextResponse.json({ error: "Input too long." }, { status: 400 });
  }
  try {
    const guide = await generateGuide(input);
    return NextResponse.json({ guide });
  } catch {
    return NextResponse.json(
      { error: "Generation failed unexpectedly. Try the app's developer-docs URL directly." },
      { status: 500 },
    );
  }
}
