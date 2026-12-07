import { BrowseView } from "@/components/browse-view";

export const metadata = { title: "Movies — NEXT TICKET" };

export default function MoviesPage() {
  return (
    <BrowseView
      media="movie"
      title="Movies"
      blurb="Every shelf in the lobby — blockbusters, festival darlings and the films nobody told you about."
    />
  );
}
