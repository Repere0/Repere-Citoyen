/* AUCUN MONTANT BARRÉ (porteur, 31/12/2026, capture de Gagny). Dans « Exercice par exercice », le trait de la médiane,
 * posé à sa hauteur, passait À TRAVERS les totaux écrits au-dessus des colonnes (« 1 643 € », « 1 681 € », « 1 730 € ») :
 * chez une commune qui dépense moins que la médiane de sa taille, le trait tombe là où le total est écrit. Règle :
 * aucun texte n'est traversé par un trait ni ne chevauche une barre (marge de 2 px au moins).
 * Usage : node apps/mobile/tests/infographie-sans-collision-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
/* Les médianes de strate de la production (1 891 € en 2025) : la copie locale des données n'a pas ce fichier. */
const ex = m => ({ mediane: 1400, n: 1258, total: 1258, strates: { "20000-49999": { mediane: m, n: 131, total: 131 } } });
const AGREGATS = { v: 1, regions: { "11": { nom: "Île-de-France", exercices: { "2021": ex(1700), "2022": ex(1760), "2023": ex(1820), "2024": ex(1860), "2025": ex(1891) } } } };
const nav = await chromium.launch();
for (const [largeur, mode] of [[390, "clair"], [360, "sombre"], [800, "clair"], [1440, "sombre"]]) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: 900 }, serviceWorkers: "block" });
  await ctx.addInitScript(m => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: m, animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "93", c: "93032" })); }, mode);
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/data/agregats-regionaux.json", r => r.fulfill({ json: AGREGATS }));
  const p = await ctx.newPage();
  await p.goto(BASE + "/finances?detail=1", { waitUntil: "networkidle" }); /* ?detail=1 : sur ordinateur, le détail du budget (comme evolution-budget-web) */
  const onglet = p.locator('[role="tab"][aria-label="Évolution"]').first();
  if (await onglet.count()) await onglet.click();
  await p.waitForSelector('[data-testid^="evolution-total-"]', { timeout: 15000 }).catch(() => {});
  const r = await p.evaluate(() => [...document.querySelectorAll('[data-testid^="evolution-total-"]')].map(t => {
    const an = t.getAttribute("data-testid").slice("evolution-total-".length), bt = t.getBoundingClientRect();
    const med = document.querySelector(`[data-testid="mediane-${an}"]`), barre = document.querySelector(`[data-testid="evolution-barre-${an}"]`);
    const bm = med ? med.getBoundingClientRect() : null, bb = barre.getBoundingClientRect();
    const croise = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom + 2 && b.top < a.bottom + 2;
    return { an, texte: t.innerText, mediane: bm ? croise(bt, bm) : false, barre: croise(bt, bb) };
  }));
  ok(r.length >= 2, `${largeur} px (${mode}) : ${r.length} colonnes trouvées`);
  for (const x of r) {
    ok(!x.mediane, `${largeur} px ${x.an} : « ${x.texte} » n'est pas traversé par le trait de la médiane`);
    ok(!x.barre, `${largeur} px ${x.an} : « ${x.texte} » ne touche pas sa barre`);
  }
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "infographie sans collision : zéro échec"); process.exit(echecs ? 1 : 0);
