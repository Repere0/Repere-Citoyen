/* PUCES DE THÈMES : L'ÉTAT EST ANNONCÉ (28/11/2026, C-11). accessibilityState={{ selected }} n'émet aucun attribut ARIA
 * sur le web : un lecteur d'écran n'entendait pas quelle puce était choisie. Ce que le test prouve, sur la recherche
 * (mode filtre) : chaque puce porte aria-pressed, « false » d'office, « true » une fois touchée, et une seule à la fois ;
 * la retoucher la retire.
 * Usage : node apps/mobile/tests/chips-themes-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, m) => { console.log((c ? "ok    " : "ECHEC ") + m); if (!c) echecs++; };

const nav = await chromium.launch();
const page = await (await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
const erreurs = []; page.on("pageerror", e => erreurs.push(String(e.message || e).slice(0, 160)));
await page.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", tailleTexte: 16, espacement: 1.5, contraste: "normal", animationsReduites: true })));
await page.goto(BASE + "/recherche", { waitUntil: "networkidle" });
const puces = page.locator('[aria-label^="Thème "]');
await puces.first().waitFor({ timeout: 20000 });
const etats = () => puces.evaluateAll(n => n.map(e => e.getAttribute("aria-pressed")));

const avant = await etats();
ok(avant.length >= 3 && avant.every(x => x === "false"), `chaque puce annonce « non choisie » d'office (${avant.join(",")})`);
await puces.nth(1).click(); await page.waitForTimeout(200);
const apres = await etats();
ok(apres.filter(x => x === "true").length === 1 && apres[1] === "true", `la puce touchée est annoncée choisie, et elle seule (${apres.join(",")})`);
await page.locator('[aria-label$=", choisi : le retirer"]').first().click(); await page.waitForTimeout(200);
ok((await etats()).every(x => x === "false"), "la retoucher la retire");
ok(erreurs.length === 0, "aucune erreur de page" + (erreurs.length ? " : " + erreurs.join(" | ") : ""));
await nav.close();
process.exit(echecs ? 1 : 0);
