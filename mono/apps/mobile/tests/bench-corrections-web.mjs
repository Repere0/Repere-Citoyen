/* CORRECTIONS DU BENCH FICTIF (porteur, 08/12/2026 ; Léa sur Pixel 7, Claire sur Pixel Tablet). Écrit AVANT le code.
 * Ce que le web mesure : le clavier en paysage (fenêtre basse), la feuille de source (bouton, largeur), la recherche
 * (largeur, aide qui s'efface), le score du quiz (couleur neutre et mots écrits). Le reste (barre d'état Android,
 * tablette native en mise en page ordinateur, texte réellement partagé) : bench-corrections.test.mjs.
 * Usage : node apps/mobile/tests/bench-corrections-web.mjs http://localhost:8811 [dossier-captures] */
import { createRequire } from "node:module";
import fs from "node:fs";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
if (CAP) fs.mkdirSync(CAP, { recursive: true });
let echecs = 0;
const verifier = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };
const nav = await chromium.launch();
async function ouvrir(l, h, profil = true) {
  const ctx = await nav.newContext({ viewport: { width: l, height: h }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  await ctx.addInitScript(p => {
    if (p) localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, animationsReduites: true, mode: "clair", alertes: [] }));
    if (p) localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77284" }));
  }, profil);
  return { ctx, page: await ctx.newPage() };
}

/* 2. Clavier : tablette en paysage, clavier ouvert = 1280 x 360. Toucher le champ amène « Commencer » à l'écran, sans geste. */
{
  const { ctx, page } = await ouvrir(1280, 360, false);
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  /* 10/12/2026 : à 1 280 px, l'introduction en trois points précède le prénom. */
  if (await page.getByTestId("intro-commencer").isVisible().catch(() => false)) { await page.getByTestId("intro-commencer").click(); await page.waitForTimeout(500); }
  await page.getByLabel("Votre prénom, facultatif").click(); await page.waitForTimeout(700);
  const b = await page.getByTestId("continuer-1").boundingBox();
  verifier(!!b && b.y >= 0 && b.y + b.height <= 360 + 1, `clavier : toucher le prénom amène « Commencer » à l'écran (${b ? Math.round(b.y) + "→" + Math.round(b.y + b.height) : "absent"} pour 360 px)`);
  if (CAP) await page.screenshot({ path: `${CAP}/clavier-paysage.png` });
  await ctx.close();
}

/* 3. Feuille de source sur tablette (800 x 1280) : bouton plein (pas le gris de l'échelon commune), largeur plafonnée. */
{
  const { ctx, page } = await ouvrir(800, 1280);
  await page.goto(BASE + "/finances", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  await page.getByRole("button", { name: /D'où vient cette information/ }).first().click(); await page.waitForTimeout(600);
  const m = await page.evaluate(() => {
    const b = [...document.querySelectorAll('[role="link"]')].find(e => /Voir la donnée originale/.test(e.innerText || ""));
    if (!b) return null;
    const r = b.getBoundingClientRect();
    return { fond: getComputedStyle(b).backgroundColor, largeur: Math.round(r.width) };
  });
  verifier(m && m.fond === "rgb(24, 24, 27)", `feuille de source : « Voir la donnée originale » est un bouton plein (${m && m.fond})`);
  verifier(m && m.largeur <= 720, `feuille de source : largeur plafonnée sur tablette (${m && m.largeur} px)`);
  if (CAP) await page.screenshot({ path: `${CAP}/feuille-source-tablette.png` });

  /* 4. Recherche : largeur plafonnée ; l'aide s'efface dès la saisie, « Recherche… » ou des résultats à la place. */
  await page.goto(BASE + "/recherche", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  const champ = page.getByRole("searchbox").or(page.locator("input")).first();
  const lc = Math.round((await champ.boundingBox()).width);
  verifier(lc <= 720, `recherche : champ plafonné sur tablette (${lc} px)`);
  await champ.fill("Montreuil"); await page.waitForTimeout(80);
  const t = await page.locator("body").innerText();
  verifier(!/Tapez le nom d'une commune/.test(t) && (/Recherche…/.test(t) || /Montreuil/.test(t.replace(/Montreuil$/m, ""))), "recherche : l'aide s'efface dès la saisie (« Recherche… » ou des résultats)");
  await ctx.close();
}

/* 5. Quiz : le score en couleur neutre, et « juste » / « fausse » écrits (ADR 0009 : la couleur ne juge jamais seule). */
{
  const { ctx, page } = await ouvrir(390, 844);
  await page.goto(BASE + "/quiz", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  await page.getByRole("radio").first().click();
  for (let i = 0; i < 4; i++) { await page.getByRole("button", { name: "Question suivante" }).click(); await page.getByRole("radio").first().click(); }
  await page.getByRole("button", { name: "Voir le résultat" }).click();
  await page.getByTestId("quiz-score").waitFor({ timeout: 8000 }); await page.waitForTimeout(400);
  const couleur = await page.getByTestId("quiz-score").evaluate(e => getComputedStyle(e).color);
  const detail = await page.getByTestId("quiz-detail").innerText().catch(() => "");
  verifier(!/74, 124, 89|170, 74, 74/.test(couleur), `quiz : le score n'est ni vert ni rouge (${couleur})`);
  verifier(/\d+ (réponse )?justes?/.test(detail) && /\d+ fausses?/.test(detail), `quiz : « juste » et « fausse » sont écrits (« ${detail} »)`);
  if (CAP) await page.screenshot({ path: `${CAP}/quiz-resultat.png` });
  await ctx.close();
}

await nav.close();
console.log(echecs ? `${echecs} échec(s)` : "corrections du bench : zéro échec");
process.exit(echecs ? 1 : 0);
