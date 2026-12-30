/* NOMS ABRÉGÉS (29/12/2026, WCAG 2.5.3) : « Vos décideurs » affiche « K. Mebarek » mais le bouton s'appelait « Kadir MEBAREK, Maire :
 * ouvrir sa fiche » ; une commande vocale qui dit ce qui se voit ne le trouvait pas. Le nom commence maintenant par le texte visible.
 * Usage : node apps/mobile/tests/noms-abreges-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
for (const w of [390, 1440]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: 900 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const p = await ctx.newPage(); await p.goto(BASE + "/chez-vous", { waitUntil: "networkidle" }); await p.waitForTimeout(2000);
  const b = await p.locator('[aria-label*="ouvrir la fiche"]:visible, [aria-label*="ouvrir sa fiche"]:visible').evaluateAll(es => es.map(e => {
    const vu = e.innerText.replace(/[\uE000-\uF8FF]/g, "").split("\n").map(x => x.trim()).filter(x => x && !/^[A-ZÀ-Ý]{1,3}$/.test(x)).join(", ");
    return [vu, e.getAttribute("aria-label") || ""];
  }));
  ok(b.length >= 2 && b.every(([vu, nom]) => nom.startsWith(vu)), `${w} px : chaque décideur, le nom commence par le texte visible (${b.map(x => x.join(" → ")).join(" | ").slice(0, 200)})`);
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "noms abrégés : zéro échec"); process.exit(echecs ? 1 : 0);
