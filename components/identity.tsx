"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

/** The two ticket-holders. Guests are a separate, third identity. */
export const ROOM_PEOPLE = ["Whiskeyy", "Matildaa"] as const;
export type RoomPerson = (typeof ROOM_PEOPLE)[number];
export type RoomIdentity = { who: RoomPerson | "Guest"; guest: boolean };

const STORAGE_KEY = "next-ticket.identity.v1";

type Ctx = {
  ready: boolean;
  identity: RoomIdentity | null;
  enter: (identity: RoomIdentity) => void;
  leave: () => void;
};

const IdentityContext = createContext<Ctx | null>(null);

function parse(raw: string | null): RoomIdentity | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<RoomIdentity>;
    if (parsed.who === "Guest") return { who: "Guest", guest: true };
    if (parsed.who && (ROOM_PEOPLE as readonly string[]).includes(parsed.who)) {
      return { who: parsed.who as RoomPerson, guest: false };
    }
  } catch {
    /* corrupt session — treat as a locked door */
  }
  return null;
}

export function IdentityProvider({ children }: { children: ReactNode }) {
  const [identity, setIdentity] = useState<RoomIdentity | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setIdentity(parse(window.localStorage.getItem(STORAGE_KEY)));
    } catch {
      /* storage blocked — the door stays shut */
    }
    setReady(true);
  }, []);

  const enter = useCallback((next: RoomIdentity) => {
    setIdentity(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* private mode — the visit still works, it just won't be remembered */
    }
  }, []);

  const leave = useCallback(() => {
    setIdentity(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* nothing to clear */
    }
  }, []);

  const value = useMemo<Ctx>(() => ({ ready, identity, enter, leave }), [ready, identity, enter, leave]);

  return <IdentityContext.Provider value={value}>{children}</IdentityContext.Provider>;
}

export function useIdentity(): Ctx {
  const ctx = useContext(IdentityContext);
  if (!ctx) throw new Error("useIdentity must be used inside <IdentityProvider>");
  return ctx;
}
