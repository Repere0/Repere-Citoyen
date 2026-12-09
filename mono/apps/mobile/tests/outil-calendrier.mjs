/* CALENDRIER SIMPLIFIÉ (09/12/2026) : les parcours qui lisent les rendez-vous font ce que fera le lecteur. Ils ouvrent
 * « Filtrer » (si demandé), chaque jour (accordéon) et, si demandé, chaque « Voir le texte officiel ». */
export async function deplierCalendrier(page, { filtres = false, officiels = false } = {}) {
  await page.getByTestId("jour-entete").first().waitFor({ timeout: 20000 }).catch(() => {});
  if (filtres) { const f = page.getByRole("button", { name: /^Filtrer/ }); if (await f.count()) { await f.first().click(); await page.waitForTimeout(300); } }
  for (const e of await page.getByTestId("jour-entete").all()) {
    if (await e.getAttribute("aria-expanded") === "false") { await e.click(); await page.waitForTimeout(150); }
  }
  if (officiels) for (const b of await page.getByRole("button", { name: /^Voir le texte officiel/ }).all()) {
    if (await b.getAttribute("aria-expanded") !== "true") { await b.click().catch(() => {}); await page.waitForTimeout(80); }
  }
  /* Ouvrir les jours fait défiler la page : on la remet en haut, comme à l'arrivée. */
  await page.evaluate(() => { for (const e of document.querySelectorAll('[role="main"], div')) if (e.scrollTop) e.scrollTop = 0; });
  await page.waitForTimeout(150);
}
