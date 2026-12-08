/* MÉGA-PATCH V1.2 (porteur, 08/12/2026) : la fin du quiz. Le palier Apprenti à 40 points, la phrase de fin à 0 ou 1
 * juste, et « Voir les erreurs » qui liste chaque question ratée avec le mot juste.
 * Usage : node apps/mobile/tests/v1-2-web.mjs http://localhost:8811 [dossier-captures] */
import { createRequire } from "node:module";
import fs from "node:fs";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
if (CAP) fs.mkdirSync(CAP, { recursive: true });
let echecs = 0;
const verifier = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };
const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
await ctx.addInitScript(() => {
  localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, animationsReduites: true, mode: "clair", alertes: [] }));
  localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77284" }));
});
const page = await ctx.newPage();
await page.goto(BASE + "/quiz", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
for (let i = 0; i < 5; i++) {
  if (i) await page.getByRole("button", { name: "Question suivante" }).click();
  await page.getByRole("radio").last().click();
}
await page.getByRole("button", { name: "Voir le résultat" }).click();
await page.getByTestId("quiz-score").waitFor({ timeout: 8000 }); await page.waitForTimeout(400);
const justes = Number((await page.getByTestId("quiz-score").innerText()).split("/")[0].trim());
const faux = 5 - justes;
const phrase = await page.getByTestId("quiz-phrase").innerText();
if (justes <= 1) verifier(phrase === "Pas de panique, c'est en forgeant qu'on devient forgeron. Veux-tu voir les explications ?", `fin à ${justes}/5 : la phrase du porteur (« ${phrase} »)`);
else verifier(!/On recommence/.test(phrase), `fin à ${justes}/5 : plus de « On recommence ? » (« ${phrase} »)`);
verifier(/pour Apprenti/.test(await page.getByTestId("quiz-progression").innerText()) ? /\/ 40 pts pour Apprenti/.test(await page.getByTestId("quiz-progression").innerText()) : true,
  "jauge : Apprenti à 40 points");
if (faux) {
  await page.getByTestId("quiz-voir-erreurs").click(); await page.waitForTimeout(300);
  const n = await page.getByTestId("quiz-erreur").count();
  verifier(n === faux, `Voir les erreurs : ${n} question(s) listée(s) pour ${faux} faute(s)`);
  const t = await page.getByTestId("quiz-erreurs").innerText();
  verifier((t.match(/Le mot juste :/g) || []).length === faux && /Ta réponse :/.test(t), "chaque erreur dit le mot juste et la réponse donnée");
  if (CAP) await page.screenshot({ path: `${CAP}/quiz-erreurs.png`, fullPage: true });
} else verifier(await page.getByTestId("quiz-voir-erreurs").count() === 0, "5/5 : pas de bouton « Voir les erreurs »");
await page.getByTestId("quiz-rejouer").click(); await page.waitForTimeout(500);
verifier(await page.getByTestId("quiz-voir-erreurs").count() === 0, "nouvelle manche : la liste d'erreurs est oubliée");
await nav.close();
console.log(echecs ? `${echecs} échec(s)` : "V1.2, fin du quiz : zéro échec");
process.exit(echecs ? 1 : 0);
