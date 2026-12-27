/* L'HÉMICYCLE ENTIER À L'ARRIVÉE (porteur, 22/12/2026) : avec 577 sièges, le dessin complet se voit sans défiler, sur un
 * téléphone courant et sur un petit. La fixture est synthétique (tests/fixtures/assemblee-577.mjs).
 * Usage : node apps/mobile/tests/hemicycle-577-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
import { plan, groupes, TOTAL, GROUPES } from "./fixtures/assemblee-577.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
ok(TOTAL === 577 && plan.sieges.length === 577, `la fixture compte 577 sièges (${plan.sieges.length})`);
const nav = await chromium.launch();
/* La barre du navigateur mange environ 80 px : on exige le dessin entier au-dessus. */
const BARRE = 80;
for (const [w, h] of [[390, 844], [360, 640], [1440, 900]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/deputes-groupes.json", r => r.fulfill({ json: groupes }));
  await ctx.route("**/hemicycle-plan.json", r => r.fulfill({ json: plan }));
  const page = await ctx.newPage();
  await page.goto(BASE + "/scrutins", { waitUntil: "networkidle" });
  const dessin = page.getByTestId("hemicycle-dessin").first();
  await dessin.waitFor({ timeout: 20000 }); await page.waitForTimeout(800);
  const m = await dessin.evaluate(e => { const b = e.getBoundingClientRect(); const pts = [...e.firstElementChild.children].map(x => x.getBoundingClientRect());
    return { bas: Math.round(b.bottom), n: pts.length, hors: pts.filter(p => p.left < b.left - 1 || p.right > b.right + 1 || p.bottom > b.bottom + 1 || p.top < b.top - 1).length }; });
  ok(m.n === 577 && !m.hors, `${w} x ${h} : 577 points dessinés, aucun rogné par le cadre (${m.n}, ${m.hors} rogné(s))`);
  ok(m.bas <= h - BARRE, `${w} x ${h} : l'hémicycle est entier à l'arrivée, sans défiler (bas à ${m.bas} px, limite ${h - BARRE})`);
  /* 27/12/2026 : au téléphone, la légende se déplie. */ { const g = page.getByRole("button", { name: /^Les \d+ groupes\. Voir plus/ }); if (await g.count()) { await g.first().click(); await page.waitForTimeout(300); } }
  ok(await page.getByRole("button", { name: /^ESSAI-.* députés\./ }).count() === GROUPES.length, `${w} x ${h} : chaque groupe est écrit dans la légende`);
  /* 24/12/2026 (P0) : sans la couleur, la forme distingue deux groupes voisins ; le tableau dit les mêmes nombres que la légende. */
  const formes = await page.getByRole("button", { name: /^ESSAI-.* députés\./ }).evaluateAll(l => l.map(e => { const c = getComputedStyle(e.firstElementChild); return c.borderRadius + c.transform; }));
  ok(new Set(formes).size === 3 && formes.every((f, i) => !i || f !== formes[i - 1]), `${w} x ${h} : trois formes, jamais la même pour deux voisins`);
  const bouton = page.getByTestId("tableau-groupes-bouton").first();
  await bouton.click(); await page.waitForTimeout(300);
  const sieges = await page.getByRole("table", { name: /Députés par groupe/ }).getByRole("row").evaluateAll(l => l.slice(1).map(r => Number(r.lastElementChild.textContent)));
  ok(await bouton.getAttribute("aria-expanded") === "true" && sieges.length === GROUPES.length && sieges.reduce((a, b) => a + b, 0) === TOTAL, `${w} x ${h} : le tableau donne ${sieges.length} groupes et ${sieges.reduce((a, b) => a + b, 0)} sièges`);
  if (process.argv[3]) await page.screenshot({ path: `${process.argv[3]}/formes-${w}.png`, fullPage: true });
  await ctx.close();
}
await nav.close();
console.log(echecs ? `\n${echecs} ECHEC(S)` : "\nRESULTAT : l'hémicycle complet se voit à l'arrivée");
process.exit(echecs ? 1 : 0);
