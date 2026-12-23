/* L'OUVERTURE SUR LE WEB (23/12/2026). Mesuré avant sur téléphone lent : page blanche 4,6 s. Ici, dans un vrai navigateur : la
 * page parle avant tout JavaScript ; l'écran part quand l'application est dessinée ; les données lues en avance ne sont pas
 * demandées deux fois ; « Vos élus » n'attend pas les scrutins. Se lance sur le build COMPLET (pwa.mjs), pas sur l'export brut.
 * Usage : node apps/mobile/tests/ouverture-web.mjs http://localhost:8812 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
const ouvrir = async (commune, options = {}) => {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", ...options });
  await ctx.addInitScript(l => { for (const [k, v] of l) localStorage.setItem(k, v); }, [["repere.profil", JSON.stringify({ prenomRepondu: true })], ...(commune ? [["repere.departement", JSON.stringify({ d: "77", c: "77288" })]] : [])]);
  return { ctx, page: await ctx.newPage() };
};
{ /* Le code n'arrive jamais : la page parle quand même, et finit par dire quoi faire. */
  const { ctx, page } = await ouvrir(true);
  await page.route("**/_expo/**", r => r.abort());
  await page.goto(BASE + "/outils", { waitUntil: "domcontentloaded" });
  ok(await page.getByText("La vie publique, près de chez vous.").isVisible(), "sans le code : l'écran d'ouverture est visible, pas une page blanche");
  ok(!await page.getByText("Le chargement est plus long que prévu.").isVisible(), "le message d'attente ne s'affiche pas d'emblée");
  await page.evaluate(() => document.getAnimations().forEach(a => a.finish()));
  ok(await page.getByText("Le chargement est plus long que prévu.").isVisible(), "au-delà de 12 s : une phrase vraie et un geste");
  await ctx.close();
}
{
  const { ctx, page } = await ouvrir(false, { javaScriptEnabled: false });
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  ok(!await page.locator("#ouverture").isVisible(), "JavaScript désactivé : l'écran d'ouverture ne couvre pas le message");
  await ctx.close();
}
{ /* Les scrutins n'arrivent pas : « Vos élus » s'affiche. */
  const { ctx, page } = await ouvrir(true);
  const vues = [];
  page.on("request", r => { if (r.url().includes("/data/")) vues.push(new URL(r.url()).pathname); });
  await page.route("**/data/scrutins.json", () => {});
  await page.addInitScript(() => new MutationObserver(() => { if (document.querySelector('[data-testid="demarrage"]')) window.voileVu = true; }).observe(document, { childList: true, subtree: true }));
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  const la = await page.getByTestId("elus-accueil").waitFor({ timeout: 6000 }).then(() => true).catch(() => false);
  ok(la, "« Vos élus » s'affiche sans attendre les scrutins");
  await page.locator("#ouverture").waitFor({ state: "detached", timeout: 5000 }).catch(() => {});
  ok(await page.evaluate(() => window.voileVu) !== true, "aucun second voile par-dessus une page prête");
  ok(await page.locator("#ouverture").count() === 0, "application dessinée : l'écran d'ouverture est parti");
  const deux = vues.filter((u, i) => /departments|deputes\.json|communes-beta/.test(u) && vues.indexOf(u) !== i);
  ok(vues.includes("/data/departments/77.json") && deux.length === 0, `les données lues en avance ne sont pas demandées deux fois${deux.length ? " : " + deux.join(", ") : ""}`);
  ok(!vues.some(u => u.includes("77288")), "aucune adresse ne porte la commune (invariant 2)");
  await ctx.close();
}
{ /* L'application plante au démarrage : le filet se voit, l'écran d'ouverture ne le cache pas. */
  const { ctx, page } = await ouvrir(true);
  await page.addInitScript(() => { Object.defineProperty(Intl, "DateTimeFormat", { get() { throw new Error("panne provoquée"); } }); });
  await page.goto(BASE + "/a-venir", { waitUntil: "domcontentloaded" });
  const filet = page.getByTestId("filet-erreur");
  await filet.waitFor({ state: "attached", timeout: 8000 }).catch(() => {});
  ok(await filet.count() > 0 && await filet.isVisible() && await page.locator("#ouverture").count() === 0, "panne au démarrage : le message d'erreur est visible");
  await ctx.close();
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
console.log("ouverture : zéro échec");
