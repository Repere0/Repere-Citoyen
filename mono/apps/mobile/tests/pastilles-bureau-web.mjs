/* PASTILLES « CE QUE ÇA DÉCIDE POUR VOUS » (D-3) ET ÉTAPE 1 SUR GRAND ÉCRAN (D-1) — 02/12/2026, décisions du porteur.
 * Qui décide : chaque niveau replié montre au plus trois pastilles, tirées de la phrase source dans son ordre ; Melun
 * (intercommunalité francilienne hors Métropole) : « Les déchets » ; Montreuil (Métropole du Grand Paris) : aucune
 * pastille pour l'intercommunalité. Grand écran : la première ouverture passe par l'étape 1, comme sur téléphone.
 * Usage : node apps/mobile/tests/pastilles-bureau-web.mjs http://localhost:8811 [dossier-captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch();
const quiDecide = async (dep, insee) => {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  await ctx.addInitScript(([d, c]) => {
    localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "sombre" }));
    localStorage.setItem("repere.departement", JSON.stringify({ d, c }));
  }, [dep, insee]);
  const page = await ctx.newPage();
  await page.goto(BASE + "/qui-decide", { waitUntil: "load" });
  await page.locator('[data-testid="legende-niveau"]:visible').first().waitFor({ timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(1500);
  return { ctx, page };
};

/* 1. Melun : des pastilles sur les niveaux repliés, trois au plus, « Les déchets » pour l'intercommunalité */
{
  const { ctx, page } = await quiDecide("77", "77288");
  const blocs = page.locator('[data-testid="pastilles-decide"]:visible');
  const n = await blocs.count();
  verifier(n >= 3, `Melun : des pastilles sur les niveaux repliés (${n} niveaux)`);
  const parBloc = await blocs.evaluateAll(es => es.map(e => e.querySelectorAll('[data-testid="pastille-decide"]').length));
  verifier(parBloc.length > 0 && parBloc.every(k => k >= 1 && k <= 3), `Melun : trois pastilles au plus par niveau (${parBloc.join(", ")})`);
  const textes = (await page.locator('[data-testid="pastille-decide"]:visible').allInnerTexts()).map(t => t.replace(/[^\p{L}\p{N} ',]/gu, " ").replace(/\s+/g, " ").trim());
  verifier(textes.includes("Les déchets") && !textes.some(t => /^Les transports/.test(t)), `Melun : « Les déchets », pas « Les transports » (Île-de-France Mobilités) — ${textes.join(" | ")}`);
  verifier(textes.includes("Les collèges"), "Melun : le département, « Les collèges »");
  if (CAP) await page.screenshot({ path: `${CAP}/pastilles-melun.png` });
  await ctx.close();
}
/* 2. Montreuil (Métropole du Grand Paris) : aucune pastille pour l'intercommunalité */
{
  const { ctx, page } = await quiDecide("93", "93048");
  const textes = (await page.locator('[data-testid="pastille-decide"]:visible').allInnerTexts()).map(t => t.replace(/[^\p{L}\p{N} ',]/gu, " ").replace(/\s+/g, " ").trim());
  verifier(textes.length > 0 && !textes.some(t => /politiques menées/.test(t)), `Montreuil : aucune pastille pour la Métropole (${textes.join(" | ")})`);
  await ctx.close();
}
/* 3. Grand écran : la première ouverture passe par l'étape 1 */
{
  const ctx = await nav.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.getByTestId("barriere-bienvenue").waitFor({ state: "visible", timeout: 10000 }).catch(() => {});
  verifier(await page.getByTestId("barriere-bienvenue").isVisible().catch(() => false), "grand écran : l'étape 1 couvre la première ouverture");
  verifier(await page.getByTestId("promesse").isVisible().catch(() => false) && (await page.getByTestId("promesse").innerText()).trim() === "La vie publique, près de chez vous.", "grand écran : la promesse, visible");
  if (CAP) await page.screenshot({ path: `${CAP}/bureau-etape-1.png` });
  await ctx.close();
}
await nav.close();
console.log(echecs ? `pastilles et grand écran : ${echecs} échec(s)` : "pastilles et grand écran : zéro échec");
process.exit(echecs ? 1 : 0);
