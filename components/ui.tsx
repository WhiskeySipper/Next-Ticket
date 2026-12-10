"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { IconChevronRight, IconSearch } from "./icons";

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton rounded-lg ${className}`} />;
}

export function CardSkeleton() {
  return (
    <div className="w-[46vw] shrink-0 sm:w-[180px] lg:w-[196px]">
      <Skeleton className="aspect-[2/3] w-full rounded-[18px]" />
      <Skeleton className="mt-3 h-3.5 w-4/5" />
      <Skeleton className="mt-2 h-3 w-1/2" />
    </div>
  );
}

export function RowSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="no-scrollbar flex gap-4 overflow-hidden">
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

export function PageHeader({
  icon,
  eyebrow,
  title,
  blurb,
  align = "left",
  className = "",
}: {
  icon?: ReactNode;
  eyebrow: string;
  title: ReactNode;
  blurb?: string;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <header className={`${align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"} ${className}`}>
      <p className="mb-3 inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-accent/80">
        {icon}
        {eyebrow}
      </p>
      <h1 className="text-[clamp(28px,4.2vw,44px)] font-semibold leading-[1.08] tracking-[-0.02em] text-white">
        {title}
      </h1>
      {blurb && <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-white/45">{blurb}</p>}
    </header>
  );
}

export function EmptyState({
  title,
  body,
  action,
  icon,
}: {
  title: string;
  body: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/10 bg-[#111111]/60 px-6 py-16 text-center">
      <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl border border-white/10 bg-white/[0.03] text-accent">
        {icon ?? <IconSearch width={24} height={24} />}
      </div>
      <h3 className="font-[family-name:var(--font-display)] text-2xl text-white">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  blurb,
  href,
  linkLabel = "See all",
}: {
  eyebrow?: string;
  title: string;
  blurb?: string;
  href?: string;
  linkLabel?: string;
  /** kept for call-site compatibility; headings are typographic now */
  emoji?: string;
}) {
  return (
    <div className="mb-3.5 flex items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-accent/80">{eyebrow}</p>
        )}
        <h2 className="truncate font-[family-name:var(--font-display)] text-[20px] leading-[1.15] tracking-[-0.01em] text-white sm:text-[23px]">
          {title}
        </h2>
        {blurb && <p className="mt-1 max-w-xl truncate text-[11.5px] text-white/40">{blurb}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="group inline-flex shrink-0 items-center gap-1 rounded-full border border-white/[0.09] bg-white/[0.03] px-3 py-1.5 text-[11px] font-medium text-white/55 transition hover:border-accent/40 hover:text-accent"
        >
          {linkLabel}
          <IconChevronRight width={12} height={12} className="transition group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 flex items-baseline gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
        {label}
        {hint && <span className="text-[10px] font-normal normal-case tracking-normal text-white/35">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

export const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#141312] px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-accent/60 focus:bg-[#171614]";

export const selectClass =
  "w-full appearance-none rounded-xl border border-white/10 bg-[#141312] px-4 py-3 text-sm text-white outline-none transition focus:border-accent/60";

export const selectCompact =
  "w-full appearance-none rounded-lg border border-white/10 bg-[#0f0e0d] px-3 py-2 text-[12px] text-white outline-none transition focus:border-accent/50";

export function Pill({
  active,
  children,
  onClick,
  size = "md",
}: {
  active?: boolean;
  children: ReactNode;
  onClick?: () => void;
  size?: "sm" | "md";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border transition ${
        size === "sm"
          ? "min-h-[38px] px-3 py-2 text-[12.5px] sm:min-h-0 sm:px-3 sm:py-1.5 sm:text-[11px]"
          : "min-h-[38px] px-4 py-2 text-[13px] sm:min-h-0 sm:text-xs"
      } font-medium ${
        active
          ? "border-accent bg-accent text-[#171006] shadow-[0_6px_20px_-8px_rgba(217,165,102,0.8)]"
          : "border-white/10 bg-white/[0.02] text-white/70 hover:border-white/25 hover:text-white"
      }`}
    >
      {children}
    </button>
  );
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-[0.2em] text-white/35">{label}</p>
      <p className="mt-1 text-sm text-white/90">{value}</p>
    </div>
  );
}
