import Link from "next/link";
import { IconTicket } from "@/components/icons";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-6 text-center">
      <span className="mb-6 grid h-16 w-16 place-items-center rounded-2xl border border-white/10 bg-white/[0.03] text-accent">
        <IconTicket width={28} height={28} />
      </span>
      <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-accent/70">Ticket not found</p>
      <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl text-white">This screening has ended.</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        The title you were looking for isn&apos;t in the lobby — it may have been removed, or the link may be from another region.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link href="/" className="rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-[#171006] transition hover:bg-accent-2">
          Back to Discover
        </Link>
        <Link href="/pick" className="rounded-xl border border-white/12 px-5 py-3 text-sm font-medium text-white/80 transition hover:border-accent/40 hover:text-accent">
          Pick something for me
        </Link>
      </div>
    </div>
  );
}
