/* UN ÉLU PAR SA FONCTION (porteur, 29/12/2026, P1.3). Mesuré sur main : « maire melun » trouvait le maire de Melun,
 * « maire de Melun » rien ; « présidente de région » rien. Attendu : les petits mots ne comptent pas, le féminin trouve
 * la forme « Président(e) ». Données locales : maires du département de la commune choisie (Melun, 77).
 * Usage : node apps/mobile/tests/recherche-fonction-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
const page = await ctx.newPage();
await page.goto(BASE + "/recherche", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
const chercher = async q => { await page.locator("input").first().fill(q); await page.waitForTimeout(1500); return page.evaluate(() => document.querySelector("[role=main]").innerText); };
const maire = await chercher("maire melun");
const lignes = maire.split("\n").map(l => l.trim()).filter(Boolean), i = lignes.findIndex(l => /^ÉLUS \(1\)$/i.test(l));
const nom = i >= 0 ? lignes.slice(i + 1).find(l => /[A-Za-zÀ-ÿ]{3}/.test(l)) : null;
verifier(!!nom, `référence : « maire melun » trouve un élu (${nom || "aucun"})`);
const t1 = await chercher("maire de Melun");
verifier(!!nom && t1.includes(nom.trim()), `« maire de Melun » trouve le même élu`);
const t2 = await chercher("présidente de région");
verifier(/ÉLUS \(\d+\)/i.test(t2) && /conseil régional/i.test(t2), "« présidente de région » trouve la présidence d'un conseil régional");
const t3 = await chercher("député de Seine-et-Marne");
/* Non-régression : déjà vrai sur main (le « de » y trouvait « député »). */
verifier(/ÉLUS \(\d+\)/i.test(t3), "« député de Seine-et-Marne » trouve les députés du département");
await ctx.close(); await nav.close();
if (echecs) { console.error(`${echecs} échec(s)`); process.exit(1); }
console.log("recherche : un élu se trouve par sa fonction, avec ou sans petits mots");
