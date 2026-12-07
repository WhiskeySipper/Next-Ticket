import { NextResponse } from "next/server";

/**
 * Same-origin image proxy for TMDB artwork.
 *
 * It exists so the hero can read the featured poster's colours from a canvas:
 * TMDB's CDN sends no CORS headers, but our own route can. Only TMDB image URLs
 * are allowed through, so this is not an open proxy.
 */
const ALLOWED = /^https:\/\/image\.tmdb\.org\/t\/p\/[a-zA-Z0-9_]+\/[A-Za-z0-9._-]+$/;

export async function GET(req: Request) {
  const src = new URL(req.url).searchParams.get("src");
  if (!src || !ALLOWED.test(src)) {
    return NextResponse.json({ error: "Unsupported image." }, { status: 400 });
  }

  const upstream = await fetch(src, { next: { revalidate: 60 * 60 * 24 } }).catch(() => null);
  if (!upstream || !upstream.ok || !upstream.body) {
    return NextResponse.json({ error: "Image unavailable." }, { status: 404 });
  }

  return new NextResponse(upstream.body, {
    headers: {
      "content-type": upstream.headers.get("content-type") ?? "image/jpeg",
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}
