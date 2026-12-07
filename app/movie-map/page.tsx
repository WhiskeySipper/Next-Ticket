import { MovieMapView } from "@/components/movie-map-view";

export const metadata = { title: "Movie Map — NEXT TICKET" };

export default async function MovieMapPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; id?: string }>;
}) {
  const sp = await searchParams;
  const initial = sp?.type && sp?.id ? { type: sp.type, id: sp.id } : null;
  return <MovieMapView initial={initial} />;
}
