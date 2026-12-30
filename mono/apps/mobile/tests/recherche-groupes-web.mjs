/* RÉSULTATS GROUPÉS (P1.2, porteur, 29/12/2026) : un sommaire « Communes (n) · Élus (n) · … » en tête, un compteur dans le titre de
 * chaque groupe, trois résultats visibles, « Voir tout » qui déplie le groupe sur place.
 * Usage : node apps/mobile/tests/recherche-groupes-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
for (const w of [390, 1440]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: 900 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const p = await ctx.newPage(), t = `${w} px`, erreurs = []; p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(BASE + "/recherche", { waitUntil: "networkidle" }); await p.waitForTimeout(800);
  await p.locator("input").first().fill("saint"); await p.waitForTimeout(2500);
  const sommaire = (await p.getByTestId("sommaire-recherche").innerText().catch(() => "")).replace(/\s+/g, " ");
  ok(/Communes \(\d+\)/.test(sommaire), `${t} : sommaire en tête avec compteurs (« ${sommaire} »)`);
  const groupe = p.locator('[data-testid="groupe-recherche"]').filter({ has: p.locator('[data-testid="voir-tout"]') }).first();
  ok(await groupe.count() === 1, `${t} : au moins un groupe a plus de trois résultats`);
  const titre = (await groupe.getByTestId("titre-groupe").innerText()).trim(), n = Number(/\((\d+)\)/.exec(titre)?.[1] || 0);
  const lignes = async () => (await groupe.locator('[role="button"], [role="link"]').count()) - 2; /* moins l'en-tête et « Voir tout » */
  ok(n > 3 && (await lignes()) === 3, `${t} : « ${titre} » montre 3 résultats sur ${n}`);
  await groupe.getByTestId("voir-tout").click(); await p.waitForTimeout(400);
  ok((await lignes()) === Math.min(n, 50), `${t} : « Voir tout » déplie le groupe (${await lignes()} sur ${n})`);
  ok(/Réduire/.test(await groupe.getByTestId("voir-tout").innerText()), `${t} : le bouton propose de réduire`);
  /* 30/12/2026 : sommaire et « Voir tout » soulignés, comme les autres liens (TYPO.lien) ; noirs et nus, ils ne se lisaient pas comme des liens. */
  const souligne = await p.evaluate(() => [...document.querySelectorAll('[data-testid="sommaire-recherche"] [role="button"] div, [data-testid="voir-tout"] div')].every(e => getComputedStyle(e).textDecorationLine.includes("underline")));
  ok(souligne, `${t} : sommaire et « Voir tout » soulignés comme des liens`);
  ok(erreurs.length === 0, `${t} : aucune erreur JavaScript ${erreurs[0] || ""}`);
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "recherche groupée : zéro échec"); process.exit(echecs ? 1 : 0);
