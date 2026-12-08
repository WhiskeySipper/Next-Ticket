import { PlatformsView } from "@/components/platforms-view";
import { getPlatformDirectory } from "@/lib/data";

export const metadata = {
  title: "Platforms — NEXT TICKET",
  description: "Netflix, Prime Video, Disney+, Hulu and more — see what each service is streaming right now.",
};

export const revalidate = 3600;

export default async function PlatformsPage() {
  const { platforms, configured } = await getPlatformDirectory();
  return <PlatformsView platforms={platforms} configured={configured} />;
}
