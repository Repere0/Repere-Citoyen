/* LA PAGE SOURCES SANS COMMUNE CHOISIE (29/12/2026, backlog L) : avant, « Aucune commune n'est choisie » et rien d'autre. Les sources
 * nationales s'affichent, avec leur producteur et leur lien ; une phrase dit que les projets et les votes viennent avec la commune.
 * Usage : node apps/mobile/tests/sources-sans-commune-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
for (const [w, h] of [[390, 844], [1440, 900]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })); });
  const p = await ctx.newPage(), t = `${w} px`, erreurs = []; p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(BASE + "/sources", { waitUntil: "networkidle" }); await p.waitForTimeout(1500);
  const txt = await p.locator('[role="main"]:visible').first().innerText().catch(() => "");
  ok(!/Aucune commune n.est choisie/.test(txt), `${t} : la page ne s'arrête plus à « aucune commune »`);
  ok(/D.où viennent ces informations/.test(txt) && /Les élus/i.test(txt) && /Les comptes des collectivités/i.test(txt), `${t} : les sources nationales sont là`);
  ok(await p.getByTestId("sources-sans-commune").isVisible().catch(() => false), `${t} : une phrase dit que projets et votes viennent avec la commune`);
  ok(erreurs.length === 0, `${t} : aucune erreur JavaScript ${erreurs[0] || ""}`);
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "sources sans commune : zéro échec"); process.exit(echecs ? 1 : 0);
