// Version web : le thème de l'appareil par défaut (27/12/2026, porteur ; avant, toujours sombre), bascule clair/sombre dans l'en-tête,
// barre de recherche dont le focus entoure toute la barre, recherche de Melun qui aboutit.
// Usage : node apps/mobile/tests/fix-web-web.mjs http://localhost:8811 [dossier-captures]
import { createRequire } from "node:module";
import { passerBienvenue } from "./_premier-lancement.mjs";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
let echecs = 0;
const ok = (c, m) => { console.log((c ? "ok    " : "ECHEC ") + m); if (!c) echecs++; };
const rgb = s => (s.match(/\d+/g) || []).slice(0, 3).join(",");

const nav = await chromium.launch();
// Première visite : l'application suit l'appareil.
for (const [scheme, attendu] of [["light", false], ["dark", true]]) {
  const c = await nav.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme }); const pg = await c.newPage();
  await pg.goto(BASE, { waitUntil: "networkidle" }); await pg.waitForTimeout(1500);
  const f = await pg.evaluate(() => { let e = document.elementFromPoint(4, 420); while (e) { const c = getComputedStyle(e).backgroundColor; if (c && c !== "rgba(0, 0, 0, 0)") return c; e = e.parentElement; } return ""; });
  ok((rgb(f) === "9,9,11") === attendu, `première visite, appareil en ${scheme === "dark" ? "sombre" : "clair"} : l'application suit (fond ${f})`); await c.close();
}
const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, colorScheme: "dark" });
const page = await ctx.newPage();
const erreurs = []; page.on("pageerror", e => erreurs.push(String(e)));
await page.goto(BASE, { waitUntil: "networkidle" });
await passerBienvenue(page);
await page.waitForTimeout(1200);
const fond = async () => rgb(await page.evaluate(() => { let e = document.elementFromPoint(4, 420); while (e) { const c = getComputedStyle(e).backgroundColor; if (c && c !== "rgba(0, 0, 0, 0)") return c; e = e.parentElement; } return "0,0,0"; }));
ok((await fond()) === "9,9,11", `appareil en sombre : l'application est sombre (fond ${await fond()})`);
const bascule = page.getByRole("button", { name: "Passer en mode clair" });
ok(await bascule.count() === 1, "la bascule « Passer en mode clair » est dans l'en-tête");
if (CAP) await page.screenshot({ path: CAP + "/web-sombre.png" });
await bascule.click(); await page.waitForTimeout(600);
ok((await fond()) !== "9,9,11", "la bascule passe en clair");
ok(await page.getByRole("button", { name: "Passer en mode sombre" }).count() === 1, "le bouton propose alors le mode sombre");
await page.getByRole("button", { name: "Passer en mode sombre" }).click(); await page.waitForTimeout(600);
ok((await fond()) === "9,9,11", "et revient en sombre");

const champ = page.getByPlaceholder(/Votre ville ou code postal/);
await champ.click(); await page.waitForTimeout(300);
const r = await champ.evaluate(el => { const p = el.parentElement; return { style: getComputedStyle(el).outlineStyle, bordure: getComputedStyle(p).borderTopColor, repos: null }; });
await page.evaluate(() => document.activeElement.blur()); await page.waitForTimeout(300);
const repos = await champ.evaluate(el => getComputedStyle(el.parentElement).borderTopColor);
ok(r.style === "none", `le trait de focus interne a disparu (outline-style ${r.style})`);
ok(rgb(r.bordure) !== rgb(repos), `au focus, la barre entière change de bordure (${r.bordure} contre ${repos})`);
if (CAP) { await champ.click(); await page.screenshot({ path: CAP + "/web-recherche-focus.png" }); }

await champ.fill("Melun"); await page.waitForTimeout(1500);
const texte = await page.locator("body").innerText();
ok(/Melun/.test(texte) && !/pas avec les données attendues|pas réussi à joindre/.test(texte), "la recherche de Melun aboutit, sans message d'erreur du serveur");
ok(!erreurs.length, "aucune erreur JavaScript" + (erreurs.length ? " : " + erreurs[0] : ""));
await nav.close();
console.log(echecs ? `web : ${echecs} échec(s)` : "web : zéro échec");
process.exit(echecs ? 1 : 0);
