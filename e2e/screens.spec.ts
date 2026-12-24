import { test } from "@playwright/test";

// Full-page screenshots of the key storefront pages, per stage: STAGE=1 npx playwright test screens
const STAGE = process.env.STAGE ?? "0-before";
const PAGES: [string, string][] = [
  ["home", "/"],
  ["category", "/categorie/refrigerateurs"],
  ["list", "/liste"],
  ["product", "/produit/refrigerateur-alaska-150-l-2-portes-silver-alkreg-15"],
  ["cart", "/panier"],
  ["checkout", "/commande"],
];
const LANGS = (process.env.LANGS ?? "fr").split(",");

for (const lang of LANGS) {
  for (const [name, path] of PAGES) {
    test(`screenshot ${lang} ${name}`, async ({ page }, info) => {
      if (name === "cart" || name === "checkout") {
        await page.goto((lang === "ar" ? "/ar" : "") + PAGES[3][1]);
        await page.getByRole("button", { name: /ajouter au panier|أضف إلى السلة/i }).first().click();
      }
      await page.goto((lang === "ar" ? `/ar${path === "/" ? "" : path}` : path), { waitUntil: "networkidle" });
      await page.screenshot({ path: `screenshots/${STAGE}/${lang}-${name}-${info.project.name}.png`, fullPage: true });
    });
  }
}
