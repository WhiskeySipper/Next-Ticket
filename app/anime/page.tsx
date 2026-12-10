import { BrowseView } from "@/components/browse-view";

export const metadata = { title: "Anime — NEXT TICKET" };

export default function AnimePage() {
  return (
    <BrowseView
      media="anime"
      title="Anime"
      intro="anime"
      blurb="Hand-drawn worlds, devastating endings and the occasional talking cat. Japanese animation, from comfort rewatches to full-heartbreak territory."
    />
  );
}
