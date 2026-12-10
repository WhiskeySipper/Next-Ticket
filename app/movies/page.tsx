import { BrowseView } from "@/components/browse-view";

export const metadata = { title: "Movies — NEXT TICKET" };

export default function MoviesPage() {
  return (
    <BrowseView
      media="movie"
      title="Movies"
      intro="clapper"
      blurb="Every shelf in the lobby — blockbusters, festival darlings and the films nobody told you about."
    />
  );
}
