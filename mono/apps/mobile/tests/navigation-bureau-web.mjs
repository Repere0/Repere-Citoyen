/* LA NAVIGATION DE L'ORDINATEUR (porteur, 10/12/2026, « A + B + C »).
 * A. Barre en haut : de 1 024 à 1 920 px, les destinations tiennent entre le logo et la recherche, sans chevauchement.
 * B. Le logo ouvre le hub des cercles (dialogue), Échap le ferme, un anneau mène à sa page.
 * C. Ctrl K ouvre la recherche, qui trouve aussi les pages (« budget » : Ma commune et Explorer les données).
 * Et le motif des cercles en filigrane de l'accueil, caché aux lecteurs d'écran.
 * Usage : node apps/mobile/tests/navigation-bureau-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch();
const contexte = async w => {
  const ctx = await nav.newContext({ viewport: { width: w, height: 900 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const page = await ctx.newPage(); await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(2000);
  return { ctx, page };
};
for (const w of [1024, 1280, 1440, 1920]) {
  const { ctx, page } = await contexte(w);
  const L = await page.getByTestId("barre-logo").boundingBox(), R = await page.getByTestId("barre-recherche").boundingBox();
  const p = await page.locator("[data-testid='barre-destinations'] > *").evaluateAll(es => es.map(e => { const r = e.getBoundingClientRect(); return [r.left, r.right]; }));
  verifier(p.length === 8 && p[0][0] >= L.x + L.width && p[p.length - 1][1] <= R.x, `${w} px : les 8 destinations entre le logo et la recherche (${Math.round(p[0][0])} → ${Math.round(p[p.length - 1][1])}, logo ${Math.round(L.x + L.width)}, recherche ${Math.round(R.x)})`);
  await ctx.close();
}
{
  const { ctx, page } = await contexte(1440);
  const f = page.getByTestId("filigrane-cercles");
  verifier(await f.count() === 1 && await f.getAttribute("aria-hidden") === "true", "accueil : le motif des cercles en filigrane, caché aux lecteurs d'écran");
  const b = await page.getByTestId("barre-logo").boundingBox();
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(500);
  verifier(await page.getByRole("dialog").count() === 1 && await page.getByTestId("hub-chezvous").isVisible(), "le logo ouvre le hub des cercles (dialogue)");
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  verifier(await page.getByTestId("hub-cercles").count() === 0, "Échap ferme le hub");
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(500);
  await page.getByTestId("hub-quidecide").click({ position: { x: 190, y: 30 } }); await page.waitForTimeout(1500);
  verifier(/\/qui-decide$/.test(page.url()) && await page.getByTestId("hub-cercles").count() === 0, `un anneau mène à sa page et ferme le hub (${page.url()})`);
  await page.keyboard.press("Control+k"); await page.waitForTimeout(1500);
  verifier(/\/recherche$/.test(page.url()), "Ctrl K ouvre la recherche");
  await page.getByLabel(/Rechercher une page/).fill("budget"); await page.waitForTimeout(800);
  const t = await page.getByText("Explorer les données").count() + await page.getByText("Ma commune").count();
  verifier(t >= 2, "la recherche trouve les pages (« budget » : Ma commune, Explorer les données)");
  await ctx.close();
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
