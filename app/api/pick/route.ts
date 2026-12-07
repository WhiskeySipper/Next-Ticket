import { NextResponse } from "next/server";
import { pickMovie } from "@/lib/data";
import type { BuilderAnswers } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as BuilderAnswers;
    const answers: BuilderAnswers = {
      ...body,
      exclude: Array.isArray(body.exclude) ? body.exclude.slice(0, 500) : [],
    };
    const result = await pickMovie(answers);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: "The booth jammed. Try again.", detail: String(error) }, { status: 500 });
  }
}
