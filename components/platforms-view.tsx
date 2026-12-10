import Link from "next/link";
import type { PlatformCard } from "@/lib/platforms";
import { PLATFORM_REGION_LABEL } from "@/lib/platforms";
import { IconFilm } from "./icons";
import { PageIntro } from "./screen-intro";

/**
 * The "Channels & Apps" board: every service as its own rounded logo tile,
 * named underneath — the reference layout, built from TMDB provider art.
 */
export function PlatformsView({
  platforms,
  configured,
}: {
  platforms: PlatformCard[];
  configured: boolean;
}) {
  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-16 pt-8 sm:px-6">
      <PageIntro label="Platforms" art="platforms" />

      <header className="max-w-2xl">
        <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-accent/80">
          <IconFilm width={13} height={13} /> Platforms
        </p>
        <h1 className="mt-3 font-[family-name:var(--font-display)] text-[clamp(32px,4.6vw,52px)] font-medium leading-[1.02] tracking-[-0.015em] text-white">
          Every channel, one lobby.
        </h1>
        <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-white/45">
          Netflix, Prime Video, Disney+, Hulu and the rest of the dial. Pick a service and see what it is streaming
          right now — movies and series, no guesswork.
        </p>
      </header>

      <section className="mt-9">
        <div className="mb-4 flex items-end justify-between gap-4">
          <h2 className="font-[family-name:var(--font-display)] text-[20px] leading-tight text-white sm:text-[23px]">
            Channels &amp; Apps
          </h2>
          <p className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/30">
            Streaming in {PLATFORM_REGION_LABEL}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-x-3 gap-y-7 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8">
          {platforms.map((platform) => (
            <Link
              key={platform.slug}
              href={`/platform/${platform.slug}`}
              className="group flex flex-col items-center gap-2.5 rounded-2xl px-1 py-1 text-center outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
            >
              <span className="grid aspect-square w-full max-w-[92px] place-items-center overflow-hidden rounded-[20px] border border-white/[0.08] bg-[#131110] transition duration-300 ease-out group-hover:-translate-y-1 group-hover:border-accent/40 group-hover:shadow-[0_18px_40px_-24px_rgba(0,0,0,0.95)]">
                {platform.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={platform.logo}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="px-1 text-[10.5px] font-semibold leading-tight text-white/65">{platform.name}</span>
                )}
              </span>
              <span className="max-w-[104px] text-[11.5px] font-medium leading-tight text-white/75 transition group-hover:text-white">
                {platform.name}
              </span>
            </Link>
          ))}
        </div>

        {!configured && (
          <p className="mt-6 max-w-xl text-[11px] leading-relaxed text-white/35">
            No catalogue key is configured, so the logos and shelves are still placeholders. Add{" "}
            <code className="rounded bg-white/[0.06] px-1 py-0.5 font-mono text-accent/80">TMDB_API_KEY</code> for live
            availability.
          </p>
        )}
      </section>

      <p className="mt-10 text-[11px] leading-relaxed text-white/25">
        Availability by region from TMDB · platform logos belong to their services.
      </p>
    </div>
  );
}
