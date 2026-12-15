"use client";

import { useState, type ReactNode } from "react";
import { IconFilm, IconKey, IconTicket } from "./icons";
import { ROOM_PEOPLE, useIdentity, type RoomPerson } from "./identity";
import { StoreProvider } from "./store";
import { LoveLetter } from "./love-letter";

/** One shared four-digit key, the same for both names. */
const PASSCODE = "0101";

type Door = RoomPerson | "Guest";

function Backdrop() {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.55]"
        style={{
          backgroundImage:
            "radial-gradient(1.1px 1.1px at 18% 22%, rgba(255,208,120,0.55) 50%, transparent 51%)," +
            "radial-gradient(1px 1px at 72% 14%, rgba(255,255,255,0.4) 50%, transparent 51%)," +
            "radial-gradient(1px 1px at 86% 38%, rgba(217,165,102,0.45) 50%, transparent 51%)," +
            "radial-gradient(1.2px 1.2px at 34% 68%, rgba(255,255,255,0.28) 50%, transparent 51%)," +
            "radial-gradient(1px 1px at 62% 84%, rgba(255,208,120,0.35) 50%, transparent 51%)," +
            "radial-gradient(1px 1px at 12% 76%, rgba(255,255,255,0.22) 50%, transparent 51%)," +
            "radial-gradient(1px 1px at 92% 66%, rgba(255,255,255,0.25) 50%, transparent 51%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[-180px] h-[420px] w-[720px] -translate-x-1/2 rounded-full opacity-60 blur-[110px]"
        style={{ background: "radial-gradient(circle, rgba(217,165,102,0.16), transparent 70%)" }}
      />
    </>
  );
}

function EntryGate() {
  const { enter } = useIdentity();
  const [walking, setWalking] = useState<Door>("Whiskeyy");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const guest = walking === "Guest";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (guest) {
      enter({ who: "Guest", guest: true });
      return;
    }
    if (pin !== PASSCODE) {
      setError("That passcode doesn't match. Try again.");
      return;
    }
    enter({ who: walking, guest: false });
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0d0b09]">
      <Backdrop />

      <div className="relative mx-auto flex min-h-screen max-w-[560px] flex-col justify-center px-4 py-14 sm:px-6">
        <div className="text-center">
          <div className="flex items-center justify-center gap-3">
            <span className="grid h-[52px] w-[52px] place-items-center rounded-full bg-accent text-[#171006] shadow-[0_18px_50px_-18px_rgba(217,165,102,0.95)]">
              <IconFilm width={23} height={23} strokeWidth={1.6} />
            </span>
            <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-accent/85">Private screening room</p>
          </div>
          <h1 className="mt-6 font-[family-name:var(--font-display)] text-[clamp(32px,6vw,44px)] leading-[1.05] text-white">
            Our Movieverse
          </h1>
          <p className="mt-3 text-[13.5px] text-white/45">A warm little corner for Whiskeyy + Matildaa.</p>
        </div>

        <form
          onSubmit={submit}
          className="mt-9 rounded-3xl border border-white/10 bg-[#171614] p-5 shadow-[0_44px_120px_-44px_rgba(0,0,0,1)] sm:p-7"
        >
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/45">Who is walking in?</p>
          <div className="mt-2.5 flex rounded-full border border-white/[0.08] bg-[#0d0c0b] p-1">
            {[...ROOM_PEOPLE, "Guest" as const].map((person) => {
              const active = walking === person;
              return (
                <button
                  key={person}
                  type="button"
                  onClick={() => {
                    setWalking(person);
                    setError(null);
                  }}
                  aria-pressed={active}
                  className={`flex-1 rounded-full py-2.5 text-[13px] font-medium transition ${
                    active
                      ? "bg-accent text-[#171006] shadow-[0_10px_26px_-14px_rgba(217,165,102,0.95)]"
                      : "text-white/55 hover:text-white"
                  }`}
                >
                  {person}
                </button>
              );
            })}
          </div>

          {guest ? (
            <p className="mt-6 rounded-xl border border-dashed border-white/12 px-4 py-3 text-[11.5px] leading-relaxed text-white/40">
              No passcode for visitors. A guest gets the whole lobby, and a shelf of their own — nothing from Whiskeyy or
              Matildaa&apos;s corner is mixed in.
            </p>
          ) : (
            <>
              <label
                htmlFor="room-passcode"
                className="mt-6 block text-[10px] font-semibold uppercase tracking-[0.22em] text-white/45"
              >
                Passcode
              </label>
              <div
                className={`mt-2.5 flex items-center gap-2.5 rounded-full border bg-[#0f0e0d] px-4 py-3 transition ${
                  error ? "border-red-400/50" : "border-accent/45 focus-within:border-accent/80"
                }`}
              >
                <IconKey width={16} height={16} className="shrink-0 text-white/40" />
                <input
                  id="room-passcode"
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={4}
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                    setError(null);
                  }}
                  placeholder="Passcode"
                  aria-invalid={Boolean(error)}
                  className="w-full bg-transparent text-[14px] tracking-[0.3em] text-white outline-none placeholder:tracking-normal placeholder:text-white/30"
                />
              </div>
              {error && (
                <p role="alert" className="mt-2 text-[11.5px] text-red-300/85">
                  {error}
                </p>
              )}
            </>
          )}

          <button
            type="submit"
            disabled={!guest && pin.length !== 4}
            className={`mt-4 w-full rounded-full py-3.5 text-[13px] font-semibold tracking-[0.01em] transition ${
              guest || pin.length === 4
                ? "bg-accent text-[#171006] shadow-[0_18px_44px_-20px_rgba(217,165,102,0.95)] hover:bg-accent-2"
                : "cursor-not-allowed bg-accent/25 text-[#171006]/70"
            }`}
          >
            {guest ? "Step in as a guest" : "Open the room"}
          </button>
          <p className="mt-3 text-center text-[11px] text-white/30">
            {guest ? "Guests are always welcome." : "One shared key opens it for both of us."}
          </p>
        </form>

        <p className="mt-8 text-center text-[11px] text-white/30">Made for Whiskeyy + Matildaa, with love.</p>
        <p className="mt-2 inline-flex items-center justify-center gap-1.5 text-center text-[10px] uppercase tracking-[0.24em] text-white/20">
          <IconTicket width={11} height={11} /> Next Ticket · Admit two
        </p>
      </div>
    </div>
  );
}

function Boot() {
  return (
    <div className="grid min-h-screen place-items-center bg-[#0d0b09]">
      <span className="grid h-11 w-11 place-items-center rounded-full bg-accent/90 text-[#171006]">
        <IconTicket width={19} height={19} />
      </span>
    </div>
  );
}

/**
 * The site's front door: nothing inside NEXT TICKET renders until a name is picked.
 * Each identity gets its own store, so the three shelves never mix.
 */
export function RoomGate({ children }: { children: ReactNode }) {
  const { ready, identity } = useIdentity();

  if (!ready) return <Boot />;
  if (!identity) return <EntryGate />;

  return (
    <StoreProvider key={identity.who}>
      {children}
      <LoveLetter who={identity.who} />
    </StoreProvider>
  );
}
