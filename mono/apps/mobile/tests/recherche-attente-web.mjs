/* UNE LISTE QUI N'EST PAS ARRIVÉE N'EST PAS UNE COMMUNE ABSENTE (22/12/2026, invariant 5). Sur un réseau lent, l'accueil
 * affirmait « Aucune commune d'Île-de-France ne correspond à « bagnolet » » avant d'avoir reçu la liste.
 * Usage : node apps/mobile/tests/recherche-attente-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
for (const w of [390, 1440]) for (const mode of ["lent", "panne"]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: 900 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, animationsReduites: true })));
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  let laisser; const barriere = new Promise(r => { laisser = r; });
  await ctx.route("**/communes-beta.json", async r => { if (mode === "panne") return r.abort(); await barriere; return r.continue(); });
  const page = await ctx.newPage(), vu = () => page.evaluate(() => document.body.innerText);
  await page.goto(BASE + "/"); 
  const champ = page.getByLabel(/^Où habitez-vous/).first(); await champ.waitFor({ timeout: 15000 });
  for (const saisie of ["93170", "bagnolet"]) {
    await champ.fill(saisie); await page.waitForTimeout(700);
    const t = await vu();
    ok(!/Aucune commune d'Île-de-France|pas encore disponible/.test(t), `${w} px, ${mode}, « ${saisie} » : aucune absence affirmée`);
    ok(mode === "lent" ? /La liste des communes se charge/.test(t) : /Réessayer/.test(t), `${w} px, ${mode}, « ${saisie} » : l'écran dit ce qui se passe`);
  }
  if (mode === "lent") { laisser(); ok(await page.getByText("Bagnolet", { exact: true }).first().waitFor({ timeout: 8000 }).then(() => true, () => false), `${w} px : la liste arrivée, Bagnolet est trouvé sans retaper`);
    await champ.fill("zzzz"); await page.waitForTimeout(500); ok(/Aucune commune d'Île-de-France ne correspond/.test(await vu()), `${w} px : une vraie absence se dit toujours`); }
  await ctx.close();
}
await nav.close();
console.log(echecs ? `\n${echecs} ECHEC(S)` : "\nRESULTAT : l'attente se dit, l'absence ne s'invente pas");
process.exit(echecs ? 1 : 0);
