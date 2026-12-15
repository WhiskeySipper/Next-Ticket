import { DiscoverHome, type RowsPayload } from "@/components/home/discover-home";
import { getRows, heroBackdrop, ratingsLive } from "@/lib/data";

// Match the 6 hour TMDB fetch life. A shorter rebuild makes the same HTML
// again and wastes a KV write.
export const revalidate = 21600;

export default async function HomePage() {
  let initial: RowsPayload | null = null;
  try {
    const [rows, hero] = await Promise.all([getRows(), heroBackdrop()]);
    initial = { ...rows, hero, ratingsLive };
  } catch {
    // Fall through: the client shell still knows how to fetch and show its
    // skeleton/error state if the server render found nothing.
  }
  return <DiscoverHome initial={initial} />;
}
