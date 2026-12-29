/* NOMS ACCESSIBLES ET TEXTE VISIBLE (WCAG 2.5.3, crunch du 29/12/2026 ; axe-core « label-content-name-mismatch »).
 * Un utilisateur de commande vocale dit ce qu'il voit : le nom accessible d'un bouton doit CONTENIR son texte visible,
 * dans le même ordre. Contrôle sur les boutons relevés par axe le 29/12 et corrigés : la commune de l'en-tête, la tuile du
 * quiz, le bandeau « Cette semaine », « Faire connaître Repère », le quiz de page ; et l'accord de « 1 service ».
 * Usage : node apps/mobile/tests/noms-visibles-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nu = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "sombre", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
const page = await ctx.newPage();
const controle = async (chemin, quoi, trouver) => {
  await page.goto(BASE + chemin, { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  /* Le libellé visible : la première ligne de texte du bouton (le titre ; une description sous le titre n'est pas son nom). */
  const r = await trouver().first().evaluate(e => ({ nom: e.getAttribute("aria-label"), texte: (e.innerText || "").split("\n").map(x => x.trim()).filter(Boolean).slice(0, e.getAttribute("data-testid") === "bandeau-semaine" ? 2 : 1).join(" ") })).catch(() => null);
  verifier(!!r && nu(r.nom).includes(nu(r.texte)), `${quoi} : le nom contient le texte visible (« ${r ? r.texte.replace(/\s+/g, " ").trim() : "absent"} » dans « ${r ? r.nom : ""} »)`);
};
await controle("/chez-vous", "en-tête, commune", () => page.getByRole("button", { name: /changer de commune/i }));
await controle("/", "tuile du quiz", () => page.getByRole("link", { name: /^Quiz civique/ }));
await controle("/chez-vous", "bandeau « Cette semaine »", () => page.getByTestId("bandeau-semaine"));
await controle("/soutenir", "« Faire connaître Repère »", () => page.getByTestId("soutien-partager"));
await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(BASE + "/outils", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
const noms = await page.locator("[data-testid^='theme-']").evaluateAll(es => es.map(e => e.getAttribute("aria-label") || ""));
verifier(noms.length > 0 && !noms.some(n => /\b1 services\b/.test(n)), `outils : « 1 service », jamais « 1 services » (${noms.filter(n => /\b1 /.test(n)).join(" | ") || "aucun thème à un service"})`);
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
