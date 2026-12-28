/* LE RETOUR DE LISTE (porteur, 26/12/2026) : ouvrir une fiche puis revenir laisse la liste où elle était, filtre compris.
 * Usage : node apps/mobile/tests/retour-de-liste-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
/* Le défilement du plus grand conteneur visible. */
const defil = p => p.evaluate(() => { const l = [...document.querySelectorAll("*")].filter(e => e.clientHeight > 300 && e.scrollHeight > e.clientHeight + 200 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.checkVisibility?.({ visibilityProperty: true }) && e.getBoundingClientRect().width > 0);
  const e = l.sort((a, b) => b.scrollHeight - a.scrollHeight)[0]; return e ? Math.round(e.scrollTop) : -1; });
const descendre = async p => { await p.mouse.move(195, 500); await p.mouse.wheel(0, 1500); await p.waitForTimeout(700); return defil(p); };
for (const [nom, chemin, ligne] of [
  ["députés", "/elus?f=deputes", p => p.getByRole("button", { name: /, .*,/ })],
]) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const page = await ctx.newPage(); await page.goto(BASE + chemin, { waitUntil: "networkidle" }); await page.waitForTimeout(2000);
  const avant = await descendre(page), depart = page.url();
  const l = ligne(page), n = await l.count(); let ouvert = false;
  for (let i = 0; i < n && !ouvert; i++) { const b = await l.nth(i).boundingBox().catch(() => null); if (!b || b.y < 150 || b.y + b.height > 740) continue; await l.nth(i).click(); await page.waitForTimeout(1500); ouvert = page.url() !== depart; if (!ouvert) break; }
  if (ouvert) { await page.goBack(); await page.waitForTimeout(1500); }
  const apres = await defil(page);
  verifier(avant > 300 && ouvert && page.url() === depart && Math.abs(apres - avant) < 40, `${nom} : au retour, la liste est où on l'a laissée (${avant} px, puis ${apres} px ; fiche ouverte : ${ouvert})`);
  await ctx.close();
}
await nav.close();
console.log(echecs ? `retour de liste : ${echecs} échec(s)` : "retour de liste : zéro échec");
process.exit(echecs ? 1 : 0);
