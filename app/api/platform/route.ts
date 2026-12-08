import { NextResponse } from "next/server";
import { getPlatformTitles } from "@/lib/data";
import { platformBySlug } from "@/lib/platforms";

export const revalidate = 1800;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const slug = url.searchParams.get("slug") ?? "";
  if (!platformBySlug(slug)) {
    return NextResponse.json({ error: "Unknown platform" }, { status: 400 });
  }

  const media = url.searchParams.get("media") === "tv" ? "tv" : "movie";
  const requested = Number(url.searchParams.get("page") || 1);
  const page = Number.isFinite(requested) && requested > 0 ? Math.floor(requested) : 1;

  try {
    const data = await getPlatformTitles(slug, media, page);
    return NextResponse.json({
      items: data.items,
      page: data.page,
      totalPages: data.totalPages,
      configured: data.configured,
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Platform catalogue failed.", detail: String(error) },
      { status: 500 },
    );
  }
}
