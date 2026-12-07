import { MoviesLikeView } from "@/components/movies-like-view";

export const metadata = { title: "Movies Like — NEXT TICKET" };

export default async function MoviesLikePage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; id?: string }>;
}) {
  const sp = await searchParams;
  const initial = sp?.type && sp?.id ? { type: sp.type, id: sp.id } : null;
  return <MoviesLikeView initial={initial} />;
}
