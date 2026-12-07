import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { TitleDetailView } from "@/components/title-detail";
import { getTitle } from "@/lib/data";
import type { MediaType } from "@/lib/types";

type Props = { params: Promise<{ type: string; id: string }> };

function parse(type: string, id: string): { type: MediaType; id: number } | null {
  if (type !== "movie" && type !== "tv") return null;
  const numeric = Number(id);
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  return { type, id: numeric };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { type, id } = await params;
  const parsed = parse(type, id);
  if (!parsed) return { title: "Not found — NEXT TICKET" };
  const detail = await getTitle(parsed.type, parsed.id);
  if (!detail) return { title: "Not found — NEXT TICKET" };
  return {
    title: `${detail.title}${detail.year ? ` (${detail.year})` : ""} — NEXT TICKET`,
    description: detail.overview?.slice(0, 180) || `Details, ratings and where to watch ${detail.title}.`,
  };
}

export default async function TitlePage({ params }: Props) {
  const { type, id } = await params;
  const parsed = parse(type, id);
  if (!parsed) notFound();
  const detail = await getTitle(parsed.type, parsed.id);
  if (!detail) notFound();
  return <TitleDetailView detail={detail} />;
}
