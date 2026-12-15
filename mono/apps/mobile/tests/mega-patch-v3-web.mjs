/* MÉGA-PATCH V3 (porteur, 09/12/2026, 03 h 33), tableau de bord de l'ordinateur à 1440 x 900. Écrit AVANT le code.
 *   1. « Être prévenu » : en clair, fond doux (carte #F4F4F5), texte foncé, bordure fine (#E4E4E7) ; après une bascule
 *      sombre -> clair dans la même session aussi (le style était figé au chargement du module).
 *   2. Ma commune : la colonne du budget est la plus large ; l'évolution se lit en barres de couleur (commune), pas en noir.
 *   3. Accueil : les anneaux de « Qui décide » mesurent 296 px (porteur, 15/12/2026, levier a : à 346 px, la carte fixait
 *      la hauteur de la rangée et l'accueil de 1 440 x 900 défilait ; avant : « au moins 340 px », 09/12/2026 à 11 h 12),
 *      sans sortir de leur carte, et portent les teintes bijou.
 *   4. Île-de-France : les départements en blocs teintés (teinte du département), pas des carrés gris.
 * Usage : node apps/mobile/tests/mega-patch-v3-web.mjs http://localhost:8811 [dossier-captures] */
import { createRequire } from "node:module";
import fs from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
if (CAP) fs.mkdirSync(CAP, { recursive: true });
let echecs = 0;
const verifier = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };
const nav = await chromium.launch();
async function ouvrir(mode, profil = {}) {
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
  await ctx.addInitScript(([m, p]) => { localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: m, animationsReduites: true, ...p })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); }, [mode, profil]);
  return { ctx, page: await ctx.newPage() };
}
const fond = (page, id) => page.getByTestId(id).first().evaluate(e => { const s = getComputedStyle(e); return { bg: s.backgroundColor, bord: s.borderTopColor, largeurBord: s.borderTopWidth }; }).catch(() => null);

/* 1. La bannière, ouverte en clair, puis après une bascule sombre -> clair */
{
  const { ctx, page } = await ouvrir("clair");
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  const b = await fond(page, "alertes-proposition");
  verifier(b && b.bg === "rgb(244, 244, 245)" && b.bord === "rgb(228, 228, 231)" && b.largeurBord === "1px", `« Être prévenu » en clair : fond #F4F4F5, bordure 1 px #E4E4E7 (${JSON.stringify(b)})`);
  if (CAP) await page.screenshot({ path: `${CAP}/pc-accueil-clair.png` });
  await ctx.close();
}
{
  const { ctx, page } = await ouvrir("sombre");
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  await page.getByTestId("barre-options").click(); await page.waitForTimeout(200); await page.getByTestId("menu-options").getByRole("menuitem", { name: "Passer en mode clair" }).click(); await page.waitForTimeout(600);
  const b = await fond(page, "alertes-proposition");
  verifier(b && b.bg === "rgb(244, 244, 245)", `« Être prévenu » suit la bascule sombre -> clair (${b && b.bg})`);
  await ctx.close();
}

/* 2. Ma commune : la colonne du budget domine ; l'évolution en couleur */
{
  const { ctx, page } = await ouvrir("clair");
  await page.goto(BASE + "/chez-vous", { waitUntil: "networkidle" }); await page.waitForTimeout(2000);
  const l = await page.evaluate(() => ["colonne-1", "colonne-2", "colonne-3"].map(id => { const e = document.querySelector(`[data-testid="${id}"]`); return e ? Math.round(e.getBoundingClientRect().width) : 0; }));
  verifier(l[1] > l[0] && l[1] > l[2] && l[1] >= 1.3 * Math.max(l[0], l[2]), `Ma commune : le budget est la colonne la plus large (ville ${l[0]}, budget ${l[1]}, actu ${l[2]})`);
  /* Colonnes plus étroites : rien ne doit en sortir (le lien « La fiche de … » débordait de 40 px le 09/12). */
  const debord = await page.evaluate(() => ["colonne-1", "colonne-3"].flatMap(id => { const c = document.querySelector(`[data-testid="${id}"]`); if (!c) return [id + " absente"]; const r = c.getBoundingClientRect().right;
    return [...c.querySelectorAll("div[dir], div")].filter(e => e.innerText && e.innerText.trim() && e.children.length === 0 && e.getBoundingClientRect().right > r + 1).map(e => e.innerText.trim().slice(0, 40)); }));
  verifier(debord.length === 0, `Ma commune : aucun texte ne déborde des colonnes latérales (${debord.join(" | ") || "aucun"})`);
  await page.getByTestId("budget-details").click(); await page.waitForTimeout(400); /* 10/12/2026 : l'évolution est dans l'accordéon */
  const barres = await page.locator('[data-testid="barre-evolution"]').evaluateAll(es => es.map(e => getComputedStyle(e).backgroundColor));
  verifier(barres.length >= 2 && barres.every(c => !/^rgb\((0|24|72|82), (0|24|72|82), (0|27|74|91)\)$/.test(c)) && new Set(barres).size >= 1, `Ma commune : l'évolution en barres de couleur (${barres.join(", ")})`);
  if (CAP) await page.screenshot({ path: `${CAP}/pc-commune-clair.png` });
  await ctx.close();
}

/* 3 et 4. Accueil : anneaux plus grands, teintes bijou ; Île-de-France teintée */
{
  const { ctx, page } = await ouvrir("sombre", { alertes: [] });
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(2000);
  const d = await page.locator('[data-testid="anneau"]').evaluateAll(es => Math.max(...es.map(e => Math.round(e.getBoundingClientRect().width))));
  verifier(d >= 290 && d <= 296, `accueil : les anneaux de « Qui décide » mesurent 296 px au plus et 290 au moins (${d})`);
  /* Plus grands, mais jamais hors de leur carte (padding compris), ici et sur un écran de 1280 px. */
  const dedans = async () => page.evaluate(() => { const w = document.querySelector('[data-testid="widget-qui-decide"]').getBoundingClientRect();
    const a = [...document.querySelectorAll('[data-testid="anneau"]')].map(e => e.getBoundingClientRect()); return a.every(r => r.left >= w.left + 16 && r.right <= w.right - 16); });
  verifier(await dedans(), "accueil 1440 : les anneaux restent dans leur carte, marge comprise");
  /* L'étiquette « Parlement », posée sur le haut de l'anneau extérieur, ne doit pas être rognée par la boîte mesurée. */
  const rogne = await page.evaluate(() => { const w = document.querySelector('[data-testid="widget-qui-decide"]');
    const e = [...w.querySelectorAll("div")].find(x => x.children.length === 0 && x.textContent === "Parlement"); if (!e) return "absente";
    const r = e.getBoundingClientRect(); let p = e.parentElement;
    while (p && p !== w) { const cs = getComputedStyle(p); if (/hidden|clip/.test(cs.overflow + cs.overflowY)) { const q = p.getBoundingClientRect(); if (r.top < q.top - 0.5 || r.bottom > q.bottom + 0.5) return "rognée de " + Math.round(q.top - r.top) + " px"; } p = p.parentElement; }
    return ""; });
  verifier(rogne === "", `accueil : l'étiquette « Parlement » est entière (${rogne || "entière"})`);
  await page.setViewportSize({ width: 1280, height: 800 }); await page.waitForTimeout(800);
  verifier(await dedans(), "accueil 1280 : les anneaux restent dans leur carte, marge comprise");
  await page.setViewportSize({ width: 1440, height: 900 }); await page.waitForTimeout(800);
  const bords = await page.locator('[data-testid="anneau"]').evaluateAll(es => es.map(e => getComputedStyle(e).borderTopColor));
  verifier(bords.includes("rgb(14, 116, 144)") && bords.includes("rgb(168, 64, 158)"), `accueil : teintes bijou (pétrole, prune) sur les anneaux (${bords.join(", ")})`);
  if (CAP) await page.screenshot({ path: `${CAP}/pc-accueil-sombre.png`, fullPage: true });
  await ctx.close();
}
/* 4. Sans commune choisie, l'accueil montre la carte de l'Île-de-France à la place de « Ma commune » */
{
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "clair", animationsReduites: true })));
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(2000);
  const blocs = await page.locator('[data-testid^="dep-"]').evaluateAll(es => es.map(e => getComputedStyle(e).backgroundColor));
  verifier(blocs.length === 8 && blocs.every(c => c === blocs[0]) && blocs[0] === "rgb(247, 236, 228)", `Île-de-France : huit blocs, une même teinte légère (${blocs.length}, ${blocs[0]})`);
  if (CAP) await page.screenshot({ path: `${CAP}/pc-idf-clair.png` });
  await ctx.close();
}
await nav.close();
console.log(echecs ? `méga-patch v3 : ${echecs} échec(s)` : "méga-patch v3 : zéro échec");
process.exit(echecs ? 1 : 0);
