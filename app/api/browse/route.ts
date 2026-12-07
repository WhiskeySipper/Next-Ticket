import { NextResponse } from "next/server";
import { browse } from "@/lib/data";

export const revalidate = 600;

export async function GET(req: Request) {
  const url = new URL(req.url);
  try {
    const data = await browse({
      media: (url.searchParams.get("media") as any) || "movie",
      genre: url.searchParams.get("genre") || undefined,
      decade: url.searchParams.get("decade") || undefined,
      language: url.searchParams.get("language") || undefined,
      minVote: url.searchParams.get("minVote") || undefined,
      sort: url.searchParams.get("sort") || undefined,
      page: Number(url.searchParams.get("page") || 1),
    });
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: "Browse failed.", detail: String(error) }, { status: 500 });
  }
}
