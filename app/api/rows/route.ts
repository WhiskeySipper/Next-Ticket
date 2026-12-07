import { NextResponse } from "next/server";
import { getRows, heroBackdrop } from "@/lib/data";

export const revalidate = 1800;

export async function GET() {
  try {
    const [rows, hero] = await Promise.all([getRows(), heroBackdrop()]);
    return NextResponse.json({ ...rows, hero, ratingsLive: Boolean(process.env.OMDB_API_KEY) });
  } catch (error) {
    return NextResponse.json({ error: "Could not load the lobby right now.", detail: String(error) }, { status: 500 });
  }
}
