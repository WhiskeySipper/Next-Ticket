import { NextResponse } from "next/server";
import { getMap } from "@/lib/data";
import type { MediaType } from "@/lib/types";

export const revalidate = 3600;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const type = url.searchParams.get("type") as MediaType | null;
  const id = Number(url.searchParams.get("id"));
  if ((type !== "movie" && type !== "tv") || !Number.isFinite(id)) {
    return NextResponse.json({ error: "A type (movie|tv) and id are required." }, { status: 400 });
  }
  try {
    const data = await getMap(type, id);
    if (!data) return NextResponse.json({ error: "Title not found." }, { status: 404 });
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: "Could not build the map.", detail: String(error) }, { status: 500 });
  }
}
