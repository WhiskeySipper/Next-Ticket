import { BrowseView } from "@/components/browse-view";

export const metadata = { title: "TV Shows — NEXT TICKET" };

export default function TvPage() {
  return (
    <BrowseView
      media="tv"
      title="TV Shows"
      intro="camera"
      blurb="Long-form stories worth clearing a weekend for. Miniseries, slow burns and the shows people won't stop quoting."
    />
  );
}
