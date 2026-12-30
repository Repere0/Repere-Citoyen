/* DICTIONNAIRE : LA PASTILLE DES CHIFFRES (30/12/2026). « 49.3 » faisait une pastille « 4 » entre « Tous » et « A », qu'on lisait
 * comme un nombre. Les mots qui commencent par un chiffre sont rangés sous « 0-9 », et la pastille le dit au lecteur d'écran.
 * Usage : node apps/mobile/tests/dictionnaire-chiffres-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
await ctx.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })));
const p = await ctx.newPage(); await p.goto(BASE + "/dictionnaire", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
const pastilles = await p.getByRole("tab").allInnerTexts();
ok(!pastilles.some(t => /^\d$/.test(t.trim())), `aucune pastille d'un seul chiffre (${pastilles.slice(0, 4).join(", ")}…)`);
const chiffres = p.getByRole("tab", { name: "Mots qui commencent par un chiffre" });
ok(await chiffres.count() === 1 && (await chiffres.innerText()).trim() === "0-9", "une pastille « 0-9 », nommée pour le lecteur d'écran");
if (await chiffres.count()) { await chiffres.click(); await p.waitForTimeout(400); }
ok(await chiffres.count() > 0 && /49\.3/.test(await p.locator('[role="main"]').first().innerText()), "elle montre « 49.3 »");
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "dictionnaire, chiffres : zéro échec"); process.exit(echecs ? 1 : 0);
