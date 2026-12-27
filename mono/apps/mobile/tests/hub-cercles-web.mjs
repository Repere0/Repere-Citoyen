/* LE HUB DES CERCLES (porteur, 27/12/2026 : le trait du centre barrait « Explorer »). Aucun trait ne touche un libellé, à chaque largeur, au survol, au
 * focus et au plus grand texte ; Tab va du centre vers le bord et reste dans le dialogue ; Échap ferme et rend le focus au logo.
 * Usage : node apps/mobile/tests/hub-cercles-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0; const verifier = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const NOMS = ["chezvous", "explorer", "quidecide", "scrutins"];
/* La distance entre chaque coin de chaque ligne de texte et chaque trait de cercle : le trait occupe [r - épaisseur, r]. */
const mesurer = page => page.evaluate(noms => {
  const cercles = noms.map(n => { const e = document.querySelector(`[data-testid="hub-${n}"]`), b = e.getBoundingClientRect(); return { n, x: b.x + b.width / 2, y: b.y + b.height / 2, r: b.width / 2, t: parseFloat(getComputedStyle(e).borderTopWidth) }; });
  let min = 1e9, ou = ""; const lignes = [];
  noms.forEach((_, k) => document.querySelectorAll(`[data-testid="hub-libelle-${k}"] > *`).forEach(t => { const g = document.createRange(); g.selectNodeContents(t); const b = g.getBoundingClientRect(); lignes.push([Math.round(b.x), Math.round(b.y)]);
    for (const c of cercles) for (let i = 0; i <= 20; i++) for (const y of [b.top, b.bottom]) { const d = Math.hypot(b.left + (b.width * i) / 20 - c.x, y - c.y), e = d > c.r ? d - c.r : c.r - c.t - d; if (e < min) { min = e; ou = `${t.textContent} / ${c.n}`; } } }));
  return { min: Math.round(min * 10) / 10, ou, lignes: JSON.stringify(lignes) };
}, NOMS);
for (const [w, h, taille] of [[1024, 768, 16], [1280, 720, 16], [1280, 640, 16], [1440, 900, 16], [1920, 1080, 16], [1440, 900, 26]]) {
  const t = `${w} x ${h}, texte ${taille}`, ctx = await nav.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block" });
  await ctx.addInitScript(taille => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", animationsReduites: true, alertes: [], tailleTexte: taille })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); }, taille);
  const page = await ctx.newPage(); await page.goto(BASE + "/scrutins", { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
  await page.getByTestId("barre-logo").click(); await page.waitForTimeout(400);
  const repos = await mesurer(page);
  verifier(repos.min >= 6, `${t} : aucun trait à moins de 6 px d'un libellé (${repos.min} px, ${repos.ou})`);
  for (const [k, n] of NOMS.entries()) {
    const b = await page.getByTestId(`hub-${n}`).boundingBox();
    if (k === 0) await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); else await page.mouse.move(b.x + b.width / 2, b.y + 12);
    await page.waitForTimeout(250); const m = await mesurer(page);
    verifier(m.min >= 6 && m.lignes === repos.lignes, `${t} : au survol de « ${n} », rien ne bouge ni ne se recouvre (${m.min} px)`);
  }
  if (taille === 16) verifier(await page.getByTestId("hub-fermer").evaluate(e => e.getBoundingClientRect().bottom <= innerHeight), `${t} : tout tient sans défiler`);
  /* Le contenu de la page derrière : voile d'au moins 0,9 et flou. */
  verifier(await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('[data-testid="hub-voile"]')).opacity) >= 0.9 && [...document.querySelectorAll('[data-testid="hub-cercles"] *')].some(e => /blur/.test(getComputedStyle(e).backdropFilter))), `${t} : fond assombri et flouté`);
  const ordre = []; for (let i = 0; i < 7; i++) { ordre.push(await page.evaluate(() => document.activeElement?.getAttribute("data-testid"))); await page.keyboard.press("Tab"); }
  verifier(ordre.join() === "hub-chezvous,hub-explorer,hub-quidecide,hub-scrutins,hub-accueil,hub-fermer,hub-chezvous", `${t} : Tab du centre vers le bord, sans sortir (${ordre.join(", ")})`);
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  verifier(await page.getByTestId("hub-cercles").count() === 0 && await page.evaluate(() => document.activeElement?.getAttribute("data-testid")) === "barre-logo", `${t} : Échap ferme et rend le focus au logo`);
  await ctx.close();
}
await nav.close(); console.log(echecs ? `hub des cercles : ${echecs} échec(s)` : "hub des cercles : zéro échec"); process.exit(echecs ? 1 : 0);
