/* LE MANIFESTE ET LA CHARTE DE REFUS À L'ÉCRAN (porteur, 25/12/2026), et leurs liens au bas de chaque page.
 * Usage : node apps/mobile/tests/textes-publics-web.mjs http://localhost:8811 [captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3];
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
for (const [w, h] of [[360, 780], [1440, 900]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const page = await ctx.newPage(), t = `${w} px`, erreurs = []; page.on("pageerror", e => erreurs.push(e.message));
  const a = async u => { await page.goto(BASE + u, { waitUntil: "networkidle" }); await page.waitForTimeout(800); };
  await a("/manifeste"); ok(await page.getByRole("heading", { name: /^[1-8]\. / }).count() === 8, `${t} : huit principes, un titre chacun`);
  if (CAP) await page.screenshot({ path: `${CAP}/manifeste-${w}.png`, fullPage: true });
  for (const [u, attendu] of [["/correction", /48 heures/], ["/incidents", /ce qui était faux/], ["/accessibilite", /non évalué/], ["/gouvernance", /pas encore désigné/], ["/convention", /pas même l'État/]]) {
    await a("/manifeste"); await page.getByRole("link", { name: { "/correction": /corrige une erreur/, "/incidents": /journal des corrections/, "/accessibilite": /accessibilité de Repère/, "/gouvernance": /Qui décide, et comment/, "/convention": /droit de regard/ }[u] }).first().click(); await page.waitForTimeout(700);
    ok(new URL(page.url()).pathname === u && attendu.test(await page.getByTestId(`texte-${u.slice(1)}`).innerText()), `${t} : le Manifeste mène à ${u}`);
    if (CAP) await page.screenshot({ path: `${CAP}/${u.slice(1)}-${w}.png`, fullPage: true });
  }
  await a("/sources"); { const l = page.locator('[data-testid="liens-textes"]:visible').last();
    for (const n of w >= 1024 ? ["Nos règles", "Corrections", "Journal des erreurs", "Accessibilité", "Financement"] : ["Nos règles"]) ok(await l.getByRole("link", { name: n, exact: true }).count() === 1, `${t} : pied de page, « ${n} »`);
    const hauteur = (await l.boundingBox())?.height ?? 999; ok(hauteur <= (w >= 1024 ? 50 : 100), `${t} : les liens du pied tiennent (${Math.round(hauteur)} px)`); }
  await a("/neutralite-2027"); const n = await page.getByTestId("texte-neutralite-2027").innerText();
  ok(/Ce que Repère fait[\s\S]*Ce que Repère refuse[\s\S]*Comment Repère corrige[\s\S]*Si un candidat cite Repère/.test(n), `${t} : l'engagement de neutralité, en entier`);
  await a("/charte-de-refus"); const c = await page.getByTestId("texte-charte-de-refus").innerText();
  ok(/10\./.test(c) && !/11\./.test(c) && /juriste avant sa publication définitive/.test(c), `${t} : dix refus, le onzième à part`);
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${t} : rien ne déborde`);
  for (const u of ["/chez-vous", "/scrutins", "/sources", "/faq", "/reglages", "/confidentialite", "/outils", "/finances"]) {
    await a(u); const l = page.locator('[data-testid="liens-textes"]:visible').last();
    ok(await l.count() === 1 ? await l.getByRole("link", { name: "Manifeste" }).count() === 1 : w >= 1024 && await page.getByTestId("barre-options").count() === 1, `${t} : ${u} mène au Manifeste${await l.count() ? "" : " (menu Options)"}`);
  }
  if (w >= 1024) { await a("/"); await page.getByTestId("barre-options").click(); await page.getByTestId("barre-manifeste").click(); await page.waitForTimeout(600); ok(/\/manifeste/.test(page.url()), `${t} : menu Options, puis Manifeste`); }
  ok(erreurs.length === 0, `${t} : aucune erreur JavaScript ${erreurs[0] || ""}`); await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "textes publics : zéro échec"); process.exit(echecs ? 1 : 0);
