"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_LIST, type ListState, type Need } from "@/lib/list";

// The list and recently viewed products, kept in the visitor's browser.
// Only product ids or slugs are stored: names, prices and stock are always re-read from the catalog
// (see /api/products), so a saved product never shows a stale price.

const MAX_RECENT = 12;

interface RecentState {
  ids: string[];
  push: (id: string) => void;
}

export const useRecentlyViewed = create<RecentState>()(
  persist(
    (set, get) => ({
      ids: [],
      push: (id) => set({ ids: [id, ...get().ids.filter((x) => x !== id)].slice(0, MAX_RECENT) }),
    }),
    { name: "sh-recent", version: 1, storage: createJSONStorage(() => localStorage) },
  ),
);

interface ListStore extends ListState {
  /** Products chosen by hand for a need: the builder never replaces them. */
  locked: Partial<Record<Need, string>>;
  /** Products that answer no need of the builder, or a second one of the same kind. */
  extras: string[];
  /** Needs the budget does not cover yet, as last computed. */
  waiting: Need[];
  set: (patch: Partial<Pick<ListStore, "people" | "budget" | "waiting">>) => void;
  toggleNeed: (need: Need) => void;
  choose: (need: Need, slug: string) => void;
  /** From a product card: in the list or out of it. */
  toggle: (item: { slug: string; need: Need | null }) => "added" | "removed";
  drop: (slug: string) => void;
  load: (list: ListState & { locked?: Partial<Record<Need, string>>; extras?: string[] }) => void;
}

/** "Ma liste", kept in the visitor's browser. Only slugs are stored, so prices are always current. */
export const useList = create<ListStore>()(
  persist(
    (set, get) => ({
      ...DEFAULT_LIST,
      locked: {},
      extras: [],
      waiting: [],
      set: (patch) => set(patch),
      toggleNeed: (need) =>
        set((s) => {
          const { [need]: _gone, ...locked } = s.locked;
          return s.needs.includes(need) ? { needs: s.needs.filter((n) => n !== need), locked } : { needs: [...s.needs, need] };
        }),
      choose: (need, slug) => set((s) => ({ locked: { ...s.locked, [need]: slug }, needs: s.needs.includes(need) ? s.needs : [...s.needs, need] })),
      toggle: ({ slug, need }) => {
        const s = get();
        if (s.extras.includes(slug) || Object.values(s.locked).includes(slug)) {
          s.drop(slug);
          return "removed";
        }
        if (need && !s.locked[need]) s.choose(need, slug);
        else set({ extras: [...s.extras, slug].slice(-30) });
        return "added";
      },
      drop: (slug) =>
        set((s) => {
          const need = (Object.keys(s.locked) as Need[]).find((n) => s.locked[n] === slug);
          if (!need) return { extras: s.extras.filter((x) => x !== slug) };
          const { [need]: _gone, ...locked } = s.locked;
          return { locked, needs: s.needs.filter((n) => n !== need) };
        }),
      load: ({ people, budget, needs, locked = {}, extras = [] }) => set({ people, budget, needs: [...needs], locked, extras, waiting: [] }),
    }),
    { name: "sh-list", version: 1, storage: createJSONStorage(() => localStorage) },
  ),
);

/** Number of products in the list, for the badge of the header. */
export const listCount = (s: Pick<ListStore, "needs" | "waiting" | "extras">) => s.needs.filter((n) => !s.waiting.includes(n)).length + s.extras.length;

/** Drawer and search state shared by the header and the mobile bottom navigation. */
export const useStoreUi = create<{ menuOpen: boolean; setMenuOpen: (open: boolean) => void }>()((set) => ({
  menuOpen: false,
  setMenuOpen: (menuOpen) => set({ menuOpen }),
}));
