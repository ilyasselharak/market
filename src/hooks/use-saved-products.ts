"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { RoomSlug } from "@/lib/budget/rooms";

// The last budget and recently viewed products, kept in the visitor's browser.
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
    { name: "me-recent", version: 1, storage: createJSONStorage(() => localStorage) },
  ),
);

interface BudgetStore {
  /** Last budget the shopper searched with, in dirhams (null = none yet). */
  amount: number | null;
  room: RoomSlug | null;
  remember: (amount: number, room?: RoomSlug) => void;
}

/** The shopper's last budget, kept in the browser: product pages use it for "Ce qui va avec". */
export const useBudgetMemory = create<BudgetStore>()(
  persist(
    (set) => ({
      amount: null,
      room: null,
      remember: (amount, room) => set((s) => ({ amount, room: room ?? s.room })),
    }),
    { name: "me-budget", version: 1, storage: createJSONStorage(() => localStorage) },
  ),
);

/** Drawer and search state shared by the header and the mobile bottom navigation. */
export const useStoreUi = create<{ menuOpen: boolean; setMenuOpen: (open: boolean) => void }>()((set) => ({
  menuOpen: false,
  setMenuOpen: (menuOpen) => set({ menuOpen }),
}));
