import { NextResponse } from "next/server";
import { search } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") || "";
  try {
    return NextResponse.json(await search(q));
  } catch (error) {
    return NextResponse.json({ error: "Search failed.", detail: String(error) }, { status: 500 });
  }
}
