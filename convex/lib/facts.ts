// The figures that decide between two appliances, read from the name and the specifications.
// Nothing is estimated: a figure that is not written in the product is simply missing.

export type FactKey = "btu" | "inches" | "size" | "kg" | "litres" | "spin" | "watts" | "energy" | "noise";
/** `n` for figures that can be ranked, `v` for a class ("A+"). */
export type Fact = { k: FactKey; n?: number; v?: string };

type Source = { name: string; specs?: unknown };
type Spec = { label: string; value: string };

const num = (s: string) => Number(s.replace(/[\s  ]/g, "").replace(",", "."));
const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const UNIT: { k: FactKey; re: RegExp; label: RegExp; min: number; max: number }[] = [
  { k: "btu", re: /(?<![\w.,-])(\d{1,2}[\s  ]?\d{3})\s*btu/i, label: /refroidissement|^capacite|^puissance/, min: 5000, max: 60000 },
  { k: "inches", re: /(?<![\w.,-])(\d{2,3})\s*(?:pouces|["”″])/i, label: /taille|ecran|diagonale/, min: 14, max: 110 },
  { k: "kg", re: /(?<![\w.,-])(\d{1,2}(?:[.,]\d)?)\s*kg\b/i, label: /capacite|lavage/, min: 1, max: 25 },
  { k: "litres", re: /(?<![\w.,-])(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:l|litres?)\b(?!\s*\/)/i, label: /^(capacite|volume|bol|reservoir)(?!.*(congel|refrig|lait|poussiere))/, min: 0.2, max: 900 },
  { k: "spin", re: /(?<![\w.,-])(\d[\s  ]?\d{3}|\d{3})\s*(?:tr|tours)\s*\/?\s*(?:min|mn)/i, label: /essorage/, min: 400, max: 1800 },
  { k: "watts", re: /(?<![\w.,-])(\d{1,2}[\s  ]\d{3}|\d{2,4})\s*w\b(?!\s*(?:h|i))/i, label: /^puissance(?!.*(lavage|essorage|sonore|chauffage|refroid))/, min: 20, max: 12000 },
  { k: "noise", re: /(?<![\w.,-])(\d{2}(?:[.,]\d)?)\s*db/i, label: /bruit|sonore/, min: 25, max: 90 },
];

/** Washing machines are the only products whose kilograms are a capacity; elsewhere it is a weight. */
export function factsOf({ name, specs }: Source): Fact[] {
  const list = (Array.isArray(specs) ? specs : []) as Spec[];
  const washer = /lave-linge|machine a laver/.test(plain(name));
  const airCon = /climatiseur/.test(plain(name));
  const fan = /ventilateur/.test(plain(name));
  const out: Fact[] = [];
  for (const u of UNIT) {
    if (u.k === "kg" && !washer) continue;
    if (u.k === "litres" && (washer || airCon)) continue;
    if (u.k === "btu" && !airCon) continue;
    if (u.k === "spin" && !washer) continue;
    const read = (text: string) => {
      const m = text.match(u.re);
      const n = m ? num(m[1]) : NaN;
      return n >= u.min && n <= u.max ? n : null;
    };
    let n = read(name);
    if (n == null) for (const s of list) if (u.label.test(plain(s.label)) && (n = read(s.value)) != null) break;
    // The inches of a fan are its diameter, not a screen.
    if (n != null) out.push({ k: u.k === "inches" && fan ? "size" : u.k, n });
  }
  const energy = list.find((s) => /^classe (energetique|d'efficacite)/.test(plain(s.label)))?.value.trim().match(/^([A-G]\+{0,3})(?![A-Za-z])/)?.[1] ?? name.match(/\b(A\+{1,3})(?=\s|$)/)?.[1];
  if (energy) out.splice(Math.min(2, out.length), 0, { k: "energy", v: energy });
  return out;
}
