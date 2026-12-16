/* ACCUEIL MOBILE COMPACT (porteur, 16/12/2026 ; ADR 0026). Mesuré avant, à 390 x 844, Melun retenue : 1 629 px
 * (1,9 écran), le Parlement derrière une seule tuile. Propriétés gardées, sur téléphone :
 *   - avec une commune, l'accueil tient en 1 280 px au plus (mesuré : 1 151 px, puis 1 245 px avec le budget de la
 *     commune remis dans sa carte, option A du porteur, 16/12/2026 ; décision du 10/12 gardée) ;
 *   - aucun texte coupé, aucun mot coupé en deux lignes ;
 *   - avec ou sans commune, l'Assemblée nationale et le Sénat sont deux liens directs, dans le premier écran ;
 *   - chacun ouvre « Le Parlement » sur sa chambre (le Sénat : « Le Sénat ») ;
 *   - aucun texte coupé sur l'accueil ; toutes les cibles font 44 px au moins ;
 *   - le carrousel (redit de l'onglet « Aujourd'hui ») n'est plus sur l'accueil du téléphone.
 * Usage : node apps/mobile/tests/accueil-compact-web.mjs http://localhost:8811 [dossier-captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
/* Agrégats d'ESSAI (ceux de comparaison-strate-web.mjs) : la médiane des communes de 20 000 à 49 999 habitants. */
const AGREGATS = { v: 1, regions: { "11": { nom: "Île-de-France", exercices: { "2025": { mediane: 1407, n: 1258, total: 1258,
  strates: { "20000-49999": { mediane: 1891, n: 131, total: 131 } } } } } } };
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const ouvrir = async (commune, agregats = false) => {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(d => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, prenom: "Arthur", mode: "clair", animationsReduites: true, alertes: [] })); if (d) localStorage.setItem("repere.departement", JSON.stringify(d)); }, commune);
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  if (agregats) await ctx.route("**/data/agregats-regionaux.json", r => r.fulfill({ json: AGREGATS }));
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  return { ctx, page };
};
const mesure = page => page.evaluate(() => {
  const sc = [...document.querySelectorAll("*")].filter(e => e.scrollHeight > e.clientHeight + 10 && e.clientHeight > 400).sort((a, b) => b.scrollHeight - a.scrollHeight)[0];
  const visible = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const coupes = [...document.querySelectorAll("*")].filter(e => visible(e) && e.children.length === 0 && e.scrollWidth > e.clientWidth + 1
    && (getComputedStyle(e).textOverflow === "ellipsis" || getComputedStyle(e).webkitLineClamp !== "none")).map(e => e.textContent.slice(0, 40));
  const petites = [...document.querySelectorAll('[role="link"],[role="button"]')].filter(visible).map(e => e.getBoundingClientRect())
    .filter(r => r.height < 44 || r.width < 44).length;
  /* Un mot coupé en deux lignes (« Présidentiell / e », vu sur capture le 16/12) : un nœud de texte d'un seul mot, plus haut
     qu'une ligne. */
  const motsCoupes = [...document.querySelectorAll("*")].filter(e => visible(e) && e.children.length === 0 && /^\S+$/.test((e.textContent || "").trim())
    && (e.textContent || "").trim().length > 3 && e.getBoundingClientRect().height > 1.6 * parseFloat(getComputedStyle(e).lineHeight || "0")).map(e => e.textContent.trim());
  return { h: sc ? sc.scrollHeight : document.documentElement.scrollHeight, coupes, petites, motsCoupes, carrousel: document.querySelectorAll('[data-testid="carte-carrousel"]').length };
});
for (const [nom, commune] of [["Melun retenue", { d: "77", c: "77288" }], ["sans commune", null]]) {
  const { ctx, page } = await ouvrir(commune);
  const m = await mesure(page);
  if (commune) {
    verifier(m.h <= 1280, `${nom} : l'accueil tient en 1 280 px au plus (${m.h} px, soit ${(m.h / 844).toFixed(1)} écran)`);
    verifier(m.carrousel === 0, `${nom} : plus de carrousel sur l'accueil du téléphone (${m.carrousel})`);
  }
  verifier(m.coupes.length === 0, `${nom} : aucun texte coupé (${m.coupes.join(" | ") || "aucun"})`);
  verifier(m.motsCoupes.length === 0, `${nom} : aucun mot coupé en deux lignes (${m.motsCoupes.join(" | ") || "aucun"})`);
  verifier(m.petites === 0, `${nom} : toutes les cibles font 44 px au moins (${m.petites} trop petites)`);
  for (const [chambre, nomLien] of [["an", /^Assemblée nationale/], ["senat", /^Sénat/]]) {
    const lien = page.getByRole("link", { name: nomLien }).first();
    const r = await lien.boundingBox().catch(() => null);
    verifier(!!r && r.y + r.height <= 844, `${nom} : « ${chambre === "an" ? "Assemblée nationale" : "Sénat"} » est un lien direct dans le premier écran (${r ? Math.round(r.y + r.height) + " px" : "absent"})`);
  }
  if (CAP) await page.screenshot({ path: `${CAP}/accueil-compact-${commune ? "commune" : "sans"}.png` });
  if (!commune) {
    await page.getByRole("link", { name: /^Sénat/ }).first().click().catch(() => {}); await page.waitForTimeout(2500);
    const senat = await page.getByText("Le Sénat", { exact: true }).first().isVisible().catch(() => false);
    verifier(/\/scrutins/.test(page.url()) && /chambre=senat/.test(page.url()) && senat, `sans commune : le Sénat s'ouvre en un geste (${page.url().replace(BASE, "")})`);
  }
  await ctx.close();
}
await nav.close();
/* Le budget de la commune, informatif (porteur, 16/12/2026, 3 h 04) : la dépense par habitant, puis l'écart à la médiane
   des communes de sa taille ; « médiane : calcul Repère » n'est écrit que si la médiane est là (jamais une source pour
   un calcul absent). La part des salaires n'y est plus. */
for (const agregats of [true, false]) {
  const nav2 = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  const ctx = await nav2.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  if (agregats) await ctx.route("**/data/agregats-regionaux.json", r => r.fulfill({ json: AGREGATS }));
  else await ctx.route("**/data/agregats-regionaux.json", r => r.fulfill({ status: 404, body: "" }));
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(3500);
  const t = (await page.getByTestId("budget-accueil").innerText().catch(() => "")).replace(/\s+/g, " ");
  if (agregats) verifier(/dépensés à Melun par habitant en \d{4}/.test(t) && /de (plus|moins) par habitant que la médiane des communes de sa taille|Comme la médiane/.test(t) && /médiane : calcul Repère/.test(t) && !/salaires/.test(t),
    `budget informatif : dépense par habitant, écart à la médiane de sa taille, calcul annoncé (« ${t} »)`);
  else verifier(/dépensés à Melun/.test(t) && !/médiane/.test(t), `sans agrégats : pas de médiane, ni écrite ni citée en source (« ${t} »)`);
  await nav2.close();
}
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
console.log("accueil compact : zéro échec");
