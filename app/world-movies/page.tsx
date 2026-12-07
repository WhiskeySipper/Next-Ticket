import { WorldMoviesView } from "@/components/world-movies-view";

export const metadata = {
  title: "World Movies — NEXT TICKET",
  description: "Spin a 3D globe and find films by the country that produced them.",
};

export default function WorldMoviesPage() {
  return <WorldMoviesView />;
}
