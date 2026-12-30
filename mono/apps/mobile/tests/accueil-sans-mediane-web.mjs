/* L'ACCUEIL SANS MÉDIANE (30/12/2026). Quand la médiane des communes de sa taille ne peut pas être calculée (fichier des médianes
 * absent ou en échec), l'accueil réservait 122 px pour une phrase qui ne viendrait jamais : un trou de 60 px sous
 * « OFGL, comptes 2025 ». La place se libère dès que le calcul est fini sans résultat.
 * Usage : node apps/mobile/tests/accueil-sans-mediane-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
for (const w of [360, 390]) /* au téléphone ; l'ordinateur a son propre accueil */ {
  const ctx = await nav.newContext({ viewport: { width: w, height: 900 }, serviceWorkers: "block" });
  /* Le fichier des médianes régionales ne répond pas : l'accueil ne recalcule pas (premier lancement léger), le calcul finit sans résultat. */
  await ctx.route("**/data/agregats-regionaux.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const p = await ctx.newPage(); await p.goto(BASE + "/", { waitUntil: "networkidle" }); await p.waitForTimeout(2500);
  const s = p.locator('[data-testid="synthese-commune"]').first();
  const b = await s.boundingBox(), texte = (await s.innerText().catch(() => "")).replace(/\s+/g, " ");
  ok(/a dépensé/.test(texte), `${w} px : la phrase du budget est là (« ${texte.slice(0, 70)} »)`);
  ok(b && b.height < 100, `${w} px : sans médiane, aucune place réservée pour rien (hauteur ${b && Math.round(b.height)} px, avant 122)`);
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "accueil sans médiane : zéro échec"); process.exit(echecs ? 1 : 0);
