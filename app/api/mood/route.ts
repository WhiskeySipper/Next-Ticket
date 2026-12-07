import { NextResponse } from "next/server";
import { moodMatch } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const { q, exclude } = (await req.json()) as { q?: string; exclude?: number[] };
    if (!q || !q.trim()) {
      return NextResponse.json({ error: "Tell us how you feel first." }, { status: 400 });
    }
    const result = await moodMatch(q.slice(0, 400), Array.isArray(exclude) ? exclude.slice(0, 200) : []);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: "Mood Match is offline for a moment.", detail: String(error) }, { status: 500 });
  }
}
