import { expect, test, type Page } from "@playwright/test";

const total = async (page: Page) => Number(await page.locator("[data-list-total]").first().getAttribute("data-list-total"));
const lines = (page: Page) => page.locator("[data-line-price]");

test("the list stays within the budget at every step and adds up", async ({ page }) => {
  await page.goto("/");
  const range = page.locator("#list-budget");
  for (const budget of [3000, 6500, 12000, 21000, 40000]) {
    await range.fill(String(budget));
    await expect(range).toHaveValue(String(budget));
    const sum = (await lines(page).evaluateAll((els) => els.map((e) => Number((e as HTMLElement).dataset.linePrice)))).reduce((a, b) => a + b, 0);
    expect(await total(page)).toBe(sum);
    expect(sum).toBeLessThanOrEqual(budget * 100);
    expect(sum).toBeGreaterThan(0);
  }
});

test("a line can be removed, put back and swapped; the choice survives a reload", async ({ page }) => {
  await page.goto("/liste");
  const n = await lines(page).count();
  await page.getByRole("button", { name: /^Retirer.*Téléviseur/ }).click();
  await expect(page.getByRole("button", { name: /^Retirer.*Téléviseur/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Téléviseur", exact: true }).click();
  await expect(lines(page)).toHaveCount(n);
  await page.getByRole("button", { name: /Réfrigérateur/ }).filter({ hasText: "Changer" }).click();
  const option = page.getByRole("dialog").getByRole("button", { pressed: false }).nth(1);
  const name = (await option.locator("span.line-clamp-2").textContent())!.trim();
  await option.click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByRole("link", { name }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole("link", { name }).first()).toBeVisible();
});

test("the whole list goes to the cart at the same total", async ({ page }) => {
  await page.goto("/liste/premier-logement");
  const n = await lines(page).count();
  const sum = await total(page);
  await page.getByRole("button", { name: "Tout mettre au panier" }).click();
  await page.goto("/panier");
  const shown = new Intl.NumberFormat("fr-FR").format(sum / 100).replace(/\s/g, "\\s");
  await expect(page.getByText(new RegExp(`${shown}\\s?DH`)).first()).toBeVisible();
  expect(n).toBeGreaterThan(3);
});

test("a shared link shows the sender's list and is not indexed", async ({ page }) => {
  await page.goto("/liste/mariage");
  const slugs = await page.locator("li:has([data-line-price]) a").evaluateAll((as) => as.slice(0, 3).map((a) => a.getAttribute("href")!.split("/produit/")[1]));
  await page.goto(`/liste?p=2&b=20000&i=${slugs.join(",")}`);
  await expect(lines(page)).toHaveCount(3);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  // Unknown products and nonsense values never break the page.
  expect((await page.goto("/liste?p=abc&b=-5&i=inconnu,%3Cscript%3E"))?.status()).toBe(200);
});

test("Arabic list, and an unknown ready-made list is a 404", async ({ page }) => {
  await page.goto("/ar/liste/mariage");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  expect(await total(page)).toBeGreaterThan(0);
  expect((await page.goto("/liste/nimporte"))?.status()).toBe(404);
});
