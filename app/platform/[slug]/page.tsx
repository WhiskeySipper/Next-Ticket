import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlatformView } from "@/components/platform-view";
import { getPlatformTitles } from "@/lib/data";
import { platformBySlug } from "@/lib/platforms";

// Match the 6 hour TMDB fetch life. Ten platform pages rebuilding every
// 30 minutes was the biggest remaining source of KV writes.
export const revalidate = 21600;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const def = platformBySlug(slug);
  if (!def) return { title: "Not found — NEXT TICKET" };
  return {
    title: `${def.name} — NEXT TICKET`,
    description: `Movies and series streaming on ${def.name} in the US.`,
  };
}

export default async function PlatformPage({ params }: Props) {
  const { slug } = await params;
  if (!platformBySlug(slug)) notFound();

  const [movies, series] = await Promise.all([
    getPlatformTitles(slug, "movie", 1),
    getPlatformTitles(slug, "tv", 1),
  ]);
  if (!movies.platform) notFound();

  return (
    <PlatformView
      platform={movies.platform}
      movies={movies.items}
      series={series.items}
      moviePages={movies.totalPages}
      seriesPages={series.totalPages}
      configured={movies.configured}
    />
  );
}
