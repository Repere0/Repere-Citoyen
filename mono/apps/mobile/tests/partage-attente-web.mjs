/* PARTAGE : L'ATTENTE SE VOIT (porteur, 29/12/2026, P5.12). Mesuré : toucher « Instagram » dans la feuille de partage
 * fabrique l'image (chargement de html2canvas, puis dessin) sans rien dire ; un second toucher relançait une fabrication.
 * Le chargement de html2canvas est ralenti ici (800 ms) pour rendre l'attente mesurable.
 * Usage : node apps/mobile/tests/partage-attente-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", acceptDownloads: true });
await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
const page = await ctx.newPage();
let chargements = 0;
await page.route(/html2canvas/, async r => { chargements++; await new Promise(f => setTimeout(f, 800)); await r.continue(); });
await page.goto(BASE + "/finances", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
await page.getByRole("button", { name: /^Partager : / }).first().click(); await page.waitForTimeout(600);
const insta = page.getByTestId("reseau-instagram");
verifier(await insta.count() === 1, "la feuille de partage est ouverte");
await insta.click(); await page.waitForTimeout(150);
verifier(await page.getByTestId("partage-en-cours").isVisible().catch(() => false), "pendant la fabrication : « Préparation de l'image… » est affiché");
verifier(await insta.getAttribute("aria-disabled") === "true", "pendant la fabrication : le bouton est désactivé");
await page.waitForTimeout(2500);
verifier(!(await page.getByTestId("partage-en-cours").isVisible().catch(() => false)), "après : la phrase d'attente a disparu");
verifier(await insta.getAttribute("aria-disabled") !== "true", "après : le bouton est de nouveau actif");
/* Le second toucher pendant l'attente est ignoré par le code (garde « occupe ») ; ce test ne sait pas le mesurer, le module
   n'étant chargé qu'une fois de toute façon. */
await ctx.close(); await nav.close();
if (echecs) { console.error(`${echecs} échec(s)`); process.exit(1); }
console.log("partage : l'attente se voit");
