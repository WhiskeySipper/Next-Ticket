import { NextResponse } from "next/server";
import { getTitle } from "@/lib/data";
import type { MediaType } from "@/lib/types";

export const revalidate = 3600;

export async function GET(_req: Request, ctx: { params: Promise<{ type: string; id: string }> }) {
  const { type, id } = await ctx.params;
  if (type !== "movie" && type !== "tv") {
    return NextResponse.json({ error: "Unknown media type." }, { status: 400 });
  }
  const numeric = Number(id);
  if (!Number.isFinite(numeric)) {
    return NextResponse.json({ error: "Unknown title id." }, { status: 400 });
  }
  try {
    const detail = await getTitle(type as MediaType, numeric);
    if (!detail) return NextResponse.json({ error: "Title not found." }, { status: 404 });
    return NextResponse.json(detail);
  } catch (error) {
    return NextResponse.json({ error: "Could not load this title.", detail: String(error) }, { status: 500 });
  }
}
