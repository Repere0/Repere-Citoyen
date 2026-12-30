/* LE FOND DE LA PAGE AVANT JAVASCRIPT (contrôle du 30/12/2026, demande du porteur). La page web est une coquille vide
 * (<div id="root"></div>) jusqu'à l'exécution de JavaScript : la balise repere-ios (scripts/pwa.mjs) peignait html et body en sombre pour
 * tout le monde : en mode clair, le lecteur voyait un éclair noir à chaque chargement. Un petit script du <head> lit le mode dans repere.profil (rien
 * n'est transmis, invariant 2) et pose le fond du thème avant la première peinture. On bloque ici le code de l'app :
 * ce qui reste est exactement ce que le navigateur peint avant JavaScript.
 * Usage : node apps/mobile/tests/theme-avant-js-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const SOMBRE = "rgb(9, 9, 11)", CLAIR = "rgb(250, 250, 250)";
const nav = await chromium.launch();
const cas = [
  { nom: "mode sombre choisi", profil: { mode: "sombre" }, systeme: "light", attendu: SOMBRE },
  { nom: "mode clair choisi, système sombre", profil: { mode: "clair" }, systeme: "dark", attendu: CLAIR },
  { nom: "mode automatique, système sombre", profil: { mode: "auto" }, systeme: "dark", attendu: SOMBRE },
  { nom: "sans profil, système sombre", profil: null, systeme: "dark", attendu: SOMBRE },
  { nom: "sans profil, système clair", profil: null, systeme: "light", attendu: CLAIR },
];
for (const c of cas) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, colorScheme: c.systeme, serviceWorkers: "block" });
  if (c.profil) await ctx.addInitScript(p => localStorage.setItem("repere.profil", p), JSON.stringify(c.profil));
  const p = await ctx.newPage();
  await p.route(/\.js(\?|$)/, r => r.abort()); /* aucun script externe : seul le <head> agit */
  for (const route of ["/", "/elus"]) {
    await p.goto(BASE + route, { waitUntil: "load" });
    const f = await p.evaluate(() => ({ html: getComputedStyle(document.documentElement).backgroundColor, body: getComputedStyle(document.body).backgroundColor }));
    ok(f.html === c.attendu && f.body === c.attendu, `${c.nom}, ${route} : fond avant JavaScript html ${f.html}, body ${f.body} (attendu ${c.attendu})`);
  }
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "fond avant JavaScript : zéro échec"); process.exit(echecs ? 1 : 0);
