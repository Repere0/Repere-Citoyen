// VOS ÉLUS D'ABORD (01/12/2026, porteur, décision C12 du méga-bench UX v2). Avec une commune retenue, l'annuaire des élus
// s'ouvre sur ses élus (avant : 2 318 noms de toute la France, « Abdelkader Lahmar · Député · Rhône » en tête) ; sans
// commune, l'annuaire seul. Le maire attendu est lu dans les données servies, jamais recopié.
// Usage : node apps/mobile/tests/vos-elus-web.mjs http://localhost:8811
import { createRequire } from "node:module";
import { nomPropre } from "../../../packages/core/src/langue.js";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok   " : "ECHEC") + " " + texte); if (!ok) { echecs++; if (process.env.GITHUB_ACTIONS) console.log(`::error title=vos élus::${texte}`); } };
const MAIRE = await (async () => { try { const j = await (await fetch(BASE + "/data/departments/77.json")).json(); return nomPropre(j.communes["77288"].maire.nom); } catch { return null; } })();
const nav = await chromium.launch();
const PROFIL = JSON.stringify({ prenom: "Test", tailleTexte: 16, espacement: 1.5, contraste: "normal" });
async function ouvrir(commune) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await ctx.addInitScript(([p, c]) => { localStorage.setItem("repere.profil", p); if (c) localStorage.setItem("repere.departement", c); }, [PROFIL, commune ? JSON.stringify(commune) : null]);
  const page = await ctx.newPage();
  /* « load », puis l'attente de l'écran : en CI, l'annuaire (2 318 fiches) n'atteint pas toujours « networkidle » en 30 s. */
  await page.goto(BASE + "/elus", { waitUntil: "load", timeout: 60000 });
  await page.getByText(/élus? affichés?/).first().waitFor({ timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(2500);
  return { ctx, page };
}
{
  const { ctx, page } = await ouvrir({ d: "77", c: "77288" });
  const bloc = page.locator('[data-testid="vos-elus"]:visible');
  verifier(await bloc.count() === 1, "Melun retenue : l'annuaire s'ouvre sur « Vos élus à Melun »");
  /* Les intertitres sont en capitales par le style : la recherche ignore la casse. */
  const texte = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ").toLowerCase();
  const iVos = texte.indexOf("vos élus à melun"), iMaire = MAIRE ? texte.indexOf(MAIRE.toLowerCase()) : -1, iTout = texte.indexOf("tout l'annuaire");
  verifier(MAIRE !== null && iVos >= 0 && iMaire > iVos && iMaire < iTout, `le maire (${MAIRE}) est en tête, avant tout l'annuaire`);
  verifier(/député(e|\(e\))?, 1re circonscription/.test(texte.slice(iVos, iTout)) && /département/.test(texte.slice(iVos, iTout)), "le député et les conseillers départementaux suivent, avant l'annuaire national");
  const haut = await bloc.boundingBox().catch(() => null);
  verifier(!!haut && haut.y < 844, `« Vos élus » commence dans le premier écran (haut à ${haut ? Math.round(haut.y) : "?"} px)`);
  await ctx.close();
}
{
  const { ctx, page } = await ouvrir(null);
  verifier(await page.locator('[data-testid="vos-elus"]:visible').count() === 0, "sans commune : l'annuaire seul, sans « Vos élus »");
  await ctx.close();
}
await nav.close();
console.log(echecs === 0 ? "vos élus : zéro échec" : `vos élus : ${echecs} échec(s)`);
process.exit(echecs === 0 ? 0 : 1);
