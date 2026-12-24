import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/fr";
import { fmt } from "@/i18n/fmt";
import { formatPrice } from "@/lib/money";
import type { RoomSlug } from "./rooms";

/** Generated title, description and intro of a budget page (used when Admin left them empty). */
export function budgetCopy(t: Dictionary, locale: Locale, amount: number, room: RoomSlug) {
  const a = formatPrice(amount * 100, locale);
  const roomName = t.budget.rooms[room];
  const title =
    room === "toute-la-maison"
      ? fmt(t.budget.metaTitleHouse, { amount: a })
      : room === "cuisine"
        ? fmt(t.budget.metaTitleKitchen, { amount: a })
        : fmt(t.budget.metaTitleRoom, { room: roomName, amount: a });
  return {
    title,
    h1: fmt(t.budget.title, { amount: a, room: t.budget.roomsIn[room] }),
    description: fmt(t.budget.metaDescription, { amount: a, roomIn: t.budget.roomsIn[room] }),
    intro: fmt(t.budget.intro, { amount: a }),
  };
}
