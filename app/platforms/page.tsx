import { PlatformsView } from "@/components/platforms-view";
import { getPlatformDirectory } from "@/lib/data";

export const metadata = {
  title: "Platforms — NEXT TICKET",
  description: "Netflix, Prime Video, Disney+, Hulu and more — see what each service is streaming right now.",
};

// Match the 6 hour TMDB fetch life, so each rebuild is a real change.
export const revalidate = 21600;

export default async function PlatformsPage() {
  const { platforms, configured } = await getPlatformDirectory();
  return <PlatformsView platforms={platforms} configured={configured} />;
}
