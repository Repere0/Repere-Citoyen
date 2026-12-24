/* UNE COMMUNE SANS MAIRE À LA SOURCE (Villecresnes, 24/12/2026) : ses comptes et son député restent, le maire manquant est dit.
 * Usage : node apps/mobile/tests/commune-sans-maire-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0; const dire = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };
const P = await (await fetch(BASE + "/data/departments/94.json")).json(), B = await (await fetch(BASE + "/data/communes-beta.json")).json();
P.communes["94075"] = { ...P.communes["94016"], nom: "Villecresnes", maire: null, adjoints: null }; delete P.manquantes["94075"]; B.communes["94075"] = "Villecresnes"; delete B.manquantes["94075"];
const nav = await chromium.launch();
for (const [vue, W] of [["téléphone", 390], ["ordinateur", 1440]]) {
  const ctx = await nav.newContext({ viewport: { width: W, height: 900 }, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", alertes: [], animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "94", c: "94075" })); });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/data/departments/94.json*", r => r.fulfill({ json: P })); await ctx.route("**/data/communes-beta.json*", r => r.fulfill({ json: B }));
  const p = await ctx.newPage(), erreurs = []; p.on("pageerror", e => erreurs.push(e.message));
  const lire = async u => { await p.goto(BASE + u, { waitUntil: "networkidle" }); await p.waitForTimeout(1500); return (await p.locator("body").innerText()).replace(/\s+/g, " "); };
  dire(/Villecresnes/.test(await lire("/chez-vous")) && /par habitant/i.test(await lire("/chez-vous")), `${vue} : ses comptes s'affichent`);
  const q = await lire("/qui-decide"); dire(/maire/i.test(q) && !/undefined|null/.test(q) && !/Kadir|Hélène DE COMARMOND/i.test(q), `${vue} : « Qui décide » s'ouvre sans maire inventé`);
  console.log("      " + (q.match(/[^.]*maire[^.]*n'est pas[^.]*\./i) || q.match(/[^.]*(?:maire)[^.]*\./i) || [""])[0].slice(0, 200));
  await lire("/finances"); await lire("/elus"); await lire("/pour-vous"); dire(!erreurs.length, `${vue} : aucune erreur JavaScript ${erreurs[0] || ""}`);
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "commune sans maire : zéro échec"); process.exit(echecs ? 1 : 0);
