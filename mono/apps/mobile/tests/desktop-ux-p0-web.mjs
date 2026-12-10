/* GIGA PATCH UX DESKTOP P0 (porteur, 10/12/2026).
 * 1. Aucune carte ne défile à l'intérieur (page Commune, 1440 x 900 et 1280 x 800) ; à 1440 x 900, la page Commune de
 *    Melun tient sans défiler ; les projets aidés sont dans la colonne de gauche.
 * 2. La carte d'Île-de-France : une grille 3 x 3 de petites cases alignées, Paris au centre, noms entiers.
 * 3. Première visite sur l'ordinateur : une introduction en trois points, puis « Commencer » mène au prénom.
 * 4. La barre du haut : Réglages, Soutenir et le thème dans un menu à droite ; plus de doublon dans l'en-tête.
 * Usage : node apps/mobile/tests/desktop-ux-p0-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch();
const P = { prenom: "Test", prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] };
const ouvrir = async (w, h, profil, dep, chemin) => {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block" });
  await ctx.addInitScript(([p, d]) => { if (p) localStorage.setItem("repere.profil", JSON.stringify(p)); if (d) localStorage.setItem("repere.departement", JSON.stringify(d)); }, [profil, dep]);
  const page = await ctx.newPage(); await page.goto(BASE + chemin, { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  return { ctx, page };
};
/* Un conteneur qui défile et qui couvre moins de 60 % de la largeur : une carte (la page, elle, peut défiler en repli). La liste « Voir les N
   communes » de la carte d'IDF (sans barre visible, décision du 09/12) est la seule exception. */
const internes = page => page.evaluate(() => [...document.querySelectorAll("*")].filter(e => { const s = getComputedStyle(e);
  return /(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 2 && e.clientHeight > 0 && e.getBoundingClientRect().width < innerWidth * 0.6 && e.getAttribute("data-testid") !== "idf-defilement"; })
  .map(e => (e.getAttribute("data-testid") || e.tagName) + " " + e.clientHeight + "/" + e.scrollHeight));
const depasse = page => page.evaluate(() => { let p = 0; for (const e of document.querySelectorAll("*")) { const r = e.getBoundingClientRect(); if (r.width > innerWidth * 0.6 && e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)) p = Math.max(p, e.scrollHeight - e.clientHeight); } return p; });

for (const [w, h] of [[1440, 900], [1280, 800]]) {
  const { ctx, page } = await ouvrir(w, h, P, { d: "77", c: "77288" }, "/chez-vous");
  const i = await internes(page);
  verifier(i.length === 0, `${w} x ${h}, Ma commune : aucune carte ne défile à l'intérieur (${i.join(" | ") || "aucune"})`);
  if (w === 1440) {
    verifier(await depasse(page) === 0, `1440 x 900, Ma commune (Melun) : la page tient sans défiler (${await depasse(page)} px)`);
    verifier(/Projets aidés/i.test(await page.getByTestId("panneau-qui").innerText()), "les projets aidés sont dans la colonne de gauche");
    const doublons = await page.getByRole("button", { name: /Passer en mode (clair|sombre)/ }).count();
    verifier(doublons === 0, `le thème n'est plus répété dans l'en-tête de l'écran (${doublons})`);
  }
  await ctx.close();
}
{
  const { ctx, page } = await ouvrir(1440, 900, P, { d: "77", c: "77288" }, "/");
  verifier(await depasse(page) === 0, `1440 x 900, tableau de bord : tient sans défiler (${await depasse(page)} px)`);
  const o = await page.getByTestId("filigrane-cercles").evaluate(e => Math.max(...[...e.children].map(c => Number(getComputedStyle(c).opacity))));
  verifier(o <= 0.3, `filigrane des cercles discret (opacité ${o})`);
  verifier(await page.getByTestId("barre-navigation").getByRole("link", { name: "Réglages" }).count() === 0, "barre : Réglages n'est plus visible hors du menu");
  await page.getByTestId("barre-menu").click(); await page.waitForTimeout(300);
  const m = await page.getByTestId("barre-menu-liste").innerText();
  verifier(/Réglages/.test(m) && /Soutenir/.test(m) && /Passer en mode sombre/.test(m), `barre : le menu regroupe Réglages, Soutenir et le thème (${m.replace(/\n/g, " | ")})`);
  await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  verifier(await page.getByTestId("barre-menu-liste").count() === 0, "Échap ferme le menu");
  await ctx.close();
}
{
  const { ctx, page } = await ouvrir(1440, 900, P, null, "/");
  const b = await page.locator("[data-testid^='dep-']").evaluateAll(es => Object.fromEntries(es.map(e => { const r = e.getBoundingClientRect(); return [e.getAttribute("data-testid").slice(4), [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]]; })));
  const cols = [["78", "92", "91"], ["95", "75", "94"], ["93", "77"]], rangs = [["78", "95", "93"], ["92", "75", "77"], ["91", "94"]];
  const aligne = (g, k) => g.every(l => l.every(c => Math.abs(b[c][k] - b[l[0]][k]) < 2));
  verifier(Object.keys(b).length === 8 && aligne(cols, 0) && aligne(rangs, 1), `carte IDF : grille 3 x 3 alignée, Paris au centre (${JSON.stringify(b["75"])})`);
  verifier(Object.values(b).every(([, , w2, h2]) => w2 <= 110 && h2 <= 70), "carte IDF : de petites cases (110 x 70 au plus)");
  const t = await page.getByTestId("dep-93").innerText();
  verifier(/Seine-.?Saint-.?Denis/.test(t.replace(/​|\n/g, "")), `carte IDF : le nom entier, jamais abrégé (${t.replace(/\n/g, " ")})`);
  await ctx.close();
}
{
  const { ctx, page } = await ouvrir(1440, 900, null, null, "/");
  verifier(await page.getByTestId("intro-bureau").isVisible() && await page.getByTestId("intro-point").count() === 3, "première visite (ordinateur) : l'introduction en trois points d'abord");
  verifier(await page.getByLabel("Votre prénom, facultatif").count() === 0, "le prénom n'est pas demandé d'emblée");
  await page.getByTestId("intro-commencer").click(); await page.waitForTimeout(600);
  verifier(await page.getByLabel("Votre prénom, facultatif").isVisible(), "« Commencer » mène au prénom");
  await ctx.close();
}
{
  const { ctx, page } = await ouvrir(390, 844, null, null, "/");
  verifier(await page.getByTestId("intro-bureau").count() === 0 && await page.getByLabel("Votre prénom, facultatif").isVisible(), "téléphone : inchangé, le prénom d'emblée");
  await ctx.close();
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
