"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { MediaType, TitleLite } from "@/lib/types";
import { useIdentity } from "./identity";

export const keyOf = (t: { id: number; type: MediaType }) => `${t.type}-${t.id}`;

export type SavedTitle = {
  key: string;
  id: number;
  type: MediaType;
  title: string;
  year: string | null;
  poster: string | null;
  overview: string;
  vote: number | null;
  addedAt: number;
  watched: boolean;
  myRating: number | null;
  lists: string[];
};

export type CustomList = { id: string; name: string; createdAt: number };

/** A heart. Kept per identity, so the room knows who liked which film. */
export type LikedTitle = {
  key: string;
  id: number;
  type: MediaType;
  title: string;
  year: string | null;
  poster: string | null;
  genres: string[];
  vote: number | null;
  likedAt: number;
};
export type RecentEntry = { key: string; id: number; type: MediaType; title: string; poster: string | null; year: string | null };

type State = {
  items: SavedTitle[];
  verse: SavedTitle[];
  lists: CustomList[];
  recent: RecentEntry[];
  searches: string[];
  likes: LikedTitle[];
};

const EMPTY: State = { items: [], verse: [], lists: [], recent: [], searches: [], likes: [] };
const LEGACY_KEY = "next-ticket.v1";

/** Each identity gets its own shelf: Whiskeyy, Matildaa and Guest never share data. */
const storageKeyFor = (who: string) =>
  who === "Guest" ? "next-ticket.v1.guest" : `next-ticket.v1.${who.toLowerCase()}`;

function toSaved(t: TitleLite, listIds: string[] = []): SavedTitle {
  return {
    key: keyOf(t),
    id: t.id,
    type: t.type,
    title: t.title,
    year: t.year,
    poster: t.poster,
    overview: t.overview,
    vote: t.vote,
    addedAt: Date.now(),
    watched: false,
    myRating: null,
    lists: listIds,
  };
}

function toLiked(t: TitleLite): LikedTitle {
  return {
    key: keyOf(t),
    id: t.id,
    type: t.type,
    title: t.title,
    year: t.year,
    poster: t.poster,
    genres: t.genres ?? [],
    vote: t.vote ?? null,
    likedAt: Date.now(),
  };
}

type Ctx = {
  ready: boolean;
  state: State;
  hasWatch: (t: { id: number; type: MediaType }) => boolean;
  hasVerse: (t: { id: number; type: MediaType }) => boolean;
  hasLike: (t: { id: number; type: MediaType }) => boolean;
  toggleLike: (t: TitleLite) => boolean;
  toggleWatch: (t: TitleLite, listId?: string) => void;
  addWatch: (t: TitleLite, listId?: string) => void;
  removeWatch: (key: string) => void;
  addVerse: (t: TitleLite) => void;
  removeVerse: (key: string) => void;
  setWatched: (key: string, watched: boolean) => void;
  setMyRating: (key: string, rating: number | null) => void;
  setLists: (key: string, listIds: string[]) => void;
  createList: (name: string) => CustomList;
  renameList: (id: string, name: string) => void;
  deleteList: (id: string) => void;
  recordView: (t: TitleLite) => void;
  pushSearch: (q: string) => void;
  reset: () => void;
  restore: (next: Partial<State>) => void;
  missingIds: number[];
};

const StoreContext = createContext<Ctx | null>(null);

function usePersistentState(who: string) {
  const [state, setState] = useState<State>(EMPTY);
  const [ready, setReady] = useState(false);
  const storageKey = storageKeyFor(who);

  useEffect(() => {
    try {
      // Data saved before the room existed belongs to the two, not to guests.
      const raw =
        window.localStorage.getItem(storageKey) ??
        (who === "Guest" ? null : window.localStorage.getItem(LEGACY_KEY));
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<State>;
        setState({
          items: parsed.items ?? [],
          verse: parsed.verse ?? [],
          lists: parsed.lists ?? [],
          recent: parsed.recent ?? [],
          searches: parsed.searches ?? [],
          likes: parsed.likes ?? [],
        });
      }
    } catch {
      /* corrupt storage is not fatal */
    }
    setReady(true);
  }, [storageKey, who]);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      /* quota — ignore */
    }
  }, [state, ready, storageKey]);

  return { state, setState, ready } as const;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const { identity } = useIdentity();
  const { state, setState, ready } = usePersistentState(identity?.who ?? "Guest");

  const hasWatch = useCallback(
    (t: { id: number; type: MediaType }) => state.items.some((i) => i.key === keyOf(t)),
    [state.items],
  );
  const hasVerse = useCallback(
    (t: { id: number; type: MediaType }) => state.verse.some((i) => i.key === keyOf(t)),
    [state.verse],
  );
  const hasLike = useCallback(
    (t: { id: number; type: MediaType }) => state.likes.some((i) => i.key === keyOf(t)),
    [state.likes],
  );

  /** Returns the new state, so the caller can word its toast to match. */
  const toggleLike = useCallback(
    (t: TitleLite) => {
      const liked = state.likes.some((i) => i.key === keyOf(t));
      setState((s) =>
        liked
          ? { ...s, likes: s.likes.filter((i) => i.key !== keyOf(t)) }
          : { ...s, likes: [toLiked(t), ...s.likes.filter((i) => i.key !== keyOf(t))] },
      );
      return !liked;
    },
    [state.likes, setState],
  );

  const addWatch = useCallback((t: TitleLite) => {
    setState((s) =>
      s.items.some((i) => i.key === keyOf(t)) ? s : { ...s, items: [toSaved(t), ...s.items] },
    );
  }, [setState]);

  const removeWatch = useCallback((key: string) => {
    setState((s) => ({ ...s, items: s.items.filter((i) => i.key !== key) }));
  }, [setState]);

  const toggleWatch = useCallback((t: TitleLite) => {
    setState((s) =>
      s.items.some((i) => i.key === keyOf(t))
        ? { ...s, items: s.items.filter((i) => i.key !== keyOf(t)) }
        : { ...s, items: [toSaved(t), ...s.items] },
    );
  }, [setState]);

  const addVerse = useCallback((t: TitleLite) => {
    setState((s) =>
      s.verse.some((i) => i.key === keyOf(t)) ? s : { ...s, verse: [toSaved(t), ...s.verse] },
    );
  }, [setState]);

  const removeVerse = useCallback((key: string) => {
    setState((s) => ({ ...s, verse: s.verse.filter((i) => i.key !== key) }));
  }, [setState]);

  const setWatched = useCallback((key: string, watched: boolean) => {
    setState((s) => ({
      ...s,
      items: s.items.map((i) => (i.key === key ? { ...i, watched } : i)),
    }));
  }, [setState]);

  const setMyRating = useCallback((key: string, rating: number | null) => {
    setState((s) => ({
      ...s,
      items: s.items.map((i) => (i.key === key ? { ...i, myRating: rating } : i)),
    }));
  }, [setState]);

  const setLists = useCallback((key: string, listIds: string[]) => {
    setState((s) => ({
      ...s,
      items: s.items.map((i) => (i.key === key ? { ...i, lists: listIds } : i)),
    }));
  }, [setState]);

  const createList = useCallback((name: string) => {
    const list: CustomList = {
      id: `l_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim().slice(0, 40) || "New list",
      createdAt: Date.now(),
    };
    setState((s) => ({ ...s, lists: [...s.lists, list] }));
    return list;
  }, [setState]);

  const renameList = useCallback((id: string, name: string) => {
    setState((s) => ({
      ...s,
      lists: s.lists.map((l) => (l.id === id ? { ...l, name: name.trim().slice(0, 40) || l.name } : l)),
    }));
  }, [setState]);

  const deleteList = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      lists: s.lists.filter((l) => l.id !== id),
      items: s.items.map((i) => ({ ...i, lists: i.lists.filter((x) => x !== id) })),
    }));
  }, [setState]);

  const recordView = useCallback((t: TitleLite) => {
    setState((s) => {
      const entry: RecentEntry = {
        key: keyOf(t),
        id: t.id,
        type: t.type,
        title: t.title,
        poster: t.poster,
        year: t.year,
      };
      return { ...s, recent: [entry, ...s.recent.filter((r) => r.key !== entry.key)].slice(0, 12) };
    });
  }, [setState]);

  const pushSearch = useCallback((q: string) => {
    const term = q.trim();
    if (!term) return;
    setState((s) => ({ ...s, searches: [term, ...s.searches.filter((x) => x !== term)].slice(0, 8) }));
  }, [setState]);

  const reset = useCallback(() => setState(EMPTY), [setState]);

  const restore = useCallback((next: Partial<State>) => {
    setState({
      items: next.items ?? [],
      verse: next.verse ?? [],
      lists: next.lists ?? [],
      recent: next.recent ?? [],
      searches: next.searches ?? [],
      likes: next.likes ?? [],
    });
  }, [setState]);

  const missingIds = useMemo(
    () => Array.from(new Set([...state.items.map((i) => i.id), ...state.verse.map((i) => i.id)])),
    [state.items, state.verse],
  );

  const value = useMemo<Ctx>(
    () => ({
      ready,
      state,
      hasWatch,
      hasVerse,
      hasLike,
      toggleLike,
      toggleWatch,
      addWatch,
      removeWatch,
      addVerse,
      removeVerse,
      setWatched,
      setMyRating,
      setLists,
      createList,
      renameList,
      deleteList,
      recordView,
      pushSearch,
      reset,
      restore,
      missingIds,
    }),
    [ready, state, hasWatch, hasVerse, hasLike, toggleLike, toggleWatch, addWatch, removeWatch, addVerse, removeVerse, setWatched, setMyRating, setLists, createList, renameList, deleteList, recordView, pushSearch, reset, restore, missingIds],
  );

  return (
    <StoreContext.Provider value={value}>
      <ToastProvider>{children}</ToastProvider>
    </StoreContext.Provider>
  );
}

export function useStore(): Ctx {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}

/* ------------------------------- toasts ------------------------------- */

type Toast = { id: number; title: string; detail?: string; tone?: "default" | "success" | "error" };
type ToastCtx = { push: (t: string, detail?: string, tone?: Toast["tone"]) => void };

const ToastContext = createContext<ToastCtx | null>(null);

function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const counter = useRef(0);

  const push = useCallback((title: string, detail?: string, tone: Toast["tone"] = "default") => {
    counter.current += 1;
    const id = counter.current;
    setToasts((t) => [...t.slice(-2), { id, title, detail, tone }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      <div className="pointer-events-none fixed bottom-5 left-1/2 z-[120] flex w-[min(92vw,420px)] -translate-x-1/2 flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="anim-pop pointer-events-auto flex items-start gap-3 rounded-2xl border border-white/10 bg-[#191817]/95 px-4 py-3 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.9)] backdrop-blur"
          >
            <span
              className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full ${
                t.tone === "error"
                  ? "bg-red-500/15 text-red-300"
                  : t.tone === "success"
                    ? "bg-accent/15 text-accent"
                    : "bg-white/10 text-white"
              }`}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                {t.tone === "error" ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="m4 12.5 5 5L20 6.5" />}
              </svg>
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white">{t.title}</p>
              {t.detail && <p className="mt-0.5 text-xs leading-relaxed text-muted">{t.detail}</p>}
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <StoreProvider>");
  return ctx;
}
