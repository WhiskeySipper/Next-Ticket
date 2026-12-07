import { SearchView } from "@/components/search-view";

export const metadata = { title: "Search — NEXT TICKET" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const sp = await searchParams;
  return <SearchView initialQuery={sp?.q ?? ""} />;
}
