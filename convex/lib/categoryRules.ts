/**
 * Which of OUR categories an Electro Darna product belongs to. Electro Darna's own categories are broad
 * ("Gros Electromenager"), so the product name is read first, then its category as a fallback.
 * Returns a slug; callers only use it if that category exists (nothing is ever created from here).
 */
const NAME_RULES: [RegExp, string][] = [
  [/cong[ée]lateur/i, "congelateurs"],
  [/lave[- ]vaisselle/i, "lave-vaisselle"],
  [/r[ée]frig[ée]rateur|frigo|mini[- ]?bar|combin[ée]/i, "refrigerateurs"],
  [/machine [àa] laver|lave[- ]linge|s[ée]che[- ]linge|\bmal\b/i, "machines-a-laver"],
  [/micro[- ]?ondes?/i, "micro-ondes"],
  [/distributeur d.eau|fontaine/i, "fontaines-a-eau"],
  [/chauffe[- ]?eau|chauffe[- ]bain/i, "chauffe-eau"],
  [/climatiseur|climatisation|\bsplit\b|\binverter\b|\bbtu\b|artcool/i, "climatiseurs"],
  [/ventilateur|air cooler|rafra[iî]chisseur/i, "ventilateurs"],
  [/chauffage|radiateur|convecteur|bain d.huile/i, "chauffages"],
  [/aspirateur/i, "aspirateurs"],
  [/fer [àa] repasser/i, "fers-a-repasser"],
  [/t[ée]l[ée]vis|\bsmart tv\b|\btv\b|google tv|pouces/i, "televiseurs"],
  [/friteuse|air ?fryer/i, "friteuses-sans-huile"],
  [/panini|grill|plancha|planche [ée]lectrique|sandwich/i, "paninis-grills"],
  [/p[ée]trin|machine [àa] p[âa]tes/i, "petrins-robots"],
  [/blender|mixeur|batteur|hachoir/i, "blenders-mixeurs"],
  [/\bmoulin\b|moulinette/i, "moulins"],
  [/caf[ée]|espresso|presse[- ]agrumes/i, "cafe-jus"],
  [/cocotte|po[êe]le/i, "cocottes-poeles"],
  [/\bfours?\b/i, "fours"],
  [/r[ée]chaud|plaque de cuisson|plaque [àa] gaz|cuisini[èe]re|\bfeux?\b/i, "plaques-de-cuisson"],
];

const CATEGORY_FALLBACK: Record<string, string> = {
  televisions: "televiseurs",
  climatisation: "climatiseurs",
  chauffage: "chauffages",
  "chauffe-eau": "chauffe-eau",
  congelateur: "congelateurs",
  "four-cuisson": "fours",
  "petit-electromenager": "petits-appareils",
};

const slugish = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function categorySlugFor(name: string, remoteCategory?: string | null): string | null {
  for (const [re, slug] of NAME_RULES) if (re.test(name)) return slug;
  const key = slugish(remoteCategory ?? "");
  return CATEGORY_FALLBACK[key] ?? null;
}
