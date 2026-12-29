import { expect, test } from "@playwright/test";
import { cmsApps, cmsSiteDocs } from "./cms";

test("a Ukrainian page with an English-only body says so and marks the body lang=en", async ({ page }) => {
  const doc = (await cmsSiteDocs()).find((d) => d.hasEn && !d.hasUk);
  test.skip(!doc, "no English-only site document in the CMS");
  await page.goto(`/uk/legal/${doc!.slug}`);
  await expect(page.locator(".doc-lang-note")).toHaveText("Цей документ поки доступний лише англійською.");
  await expect(page.locator('.doc-wrap [lang="en"]')).not.toBeEmpty();
});

test("a document in the page language has no fallback note", async ({ page }) => {
  const doc = (await cmsSiteDocs()).find((d) => d.hasEn);
  test.skip(!doc, "no English site document in the CMS");
  await page.goto(`/en/legal/${doc!.slug}`);
  await expect(page.locator(".doc-lang-note")).toHaveCount(0);
  await expect(page.locator('.doc-wrap [lang]')).toHaveCount(0);
});

for (const locale of ["en", "uk"]) {
  test(`legal documents show no raw Markdown marks and do not scroll sideways in ${locale}`, async ({ page }) => {
    const paths = [
      ...(await cmsSiteDocs()).filter((d) => d.hasEn || d.hasUk).map((d) => `/${locale}/legal/${d.slug}`),
      ...(await cmsApps()).flatMap((app) => app.docs.map((doc) => `/${locale}/apps/${app.slug}/${doc}`)),
    ];
    test.skip(!paths.length, "no legal documents in the CMS");
    for (const path of paths) {
      await page.goto(path);
      const text = await page.locator(".doc-wrap").last().innerText();
      expect(text, path).not.toMatch(/\*\*|^#{1,6} |^\s*[-*] |^\s*\|/m);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });
}
