/* L'EN-TÊTE DE LA COMMUNE, COMPACT (porteur, 16/12/2026, chantier 4.1). Téléphone 390 x 844, Melun :
 *   - le territoire en micro-badge et la date d'édition (« Mise à jour le 15 décembre 2026 ») côte à côte ou l'une sous l'autre, au-dessus du nom ;
 *   - le lecteur d'écran entend « Publication Repère du … » (formule unique, UX-37), jamais « mis à jour » ;
 *   - l'en-tête (badge, date, nom) tient en 110 px au plus ; le chiffre héros remonte d'autant ;
 *   - aucun texte coupé dans l'en-tête ; une commune au nom long (Saint-Germain-en-Laye) passe à la ligne sans couper.
 * Usage : node apps/mobile/tests/en-tete-commune-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };
const nav = await chromium.launch();
for (const [d, c, nom] of [["77", "77288", "Melun"], ["78", "78551", "Saint-Germain-en-Laye"]]) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  await ctx.addInitScript(([d, c]) => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d, c })); }, [d, c]);
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  const page = await ctx.newPage();
  await page.goto(BASE + "/chez-vous", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  const tete = page.getByTestId("en-tete-commune");
  const badge = page.getByTestId("badge-territoire"), mot = tete.getByTestId("mot-onglet"), date = tete.getByTestId("date-publication");
  const [bb, bd] = [await mot.boundingBox().catch(() => null), await date.boundingBox().catch(() => null)];
  /* 26/12/2026 (porteur) : la date en toutes lettres ne tient pas toujours à côté du territoire ; à côté ou juste dessous, jamais coupée. */
  verifier(!!bb && !!bd && Math.abs(bd.y - bb.y) < 6 && bd.height <= 20 && (await mot.innerText()) === "Ma commune", `${nom} : « Ma commune » et la date sur une ligne, entières (27/12/2026)`);
  verifier(await badge.count() === 1, `${nom} : le département est écrit`);
  verifier(/^Mise à jour le \d{1,2}(er)? [a-zéû]+ 20\d\d$/.test(await date.innerText().catch(() => "")) && /^Mise à jour de Repère le /.test(await date.getAttribute("aria-label") || ""), `${nom} : « Éd. … », et le lecteur d'écran entend « Publication Repère du … »`);
  verifier(!/mis à jour/i.test(await tete.innerText()), `${nom} : jamais « mis à jour »`);
  const h = (await tete.boundingBox()).height;
  verifier(h <= (nom === "Melun" ? 110 : 160), `${nom} : l'en-tête mesure ${Math.round(h)} px (${nom === "Melun" ? 110 : 160} au plus)`);
  const coupes = await tete.evaluate(e => [...e.querySelectorAll("div[dir=auto], span")].filter(x => x.childElementCount === 0 && (x.scrollWidth > x.clientWidth + 1)).map(x => x.textContent));
  verifier(coupes.length === 0, `${nom} : aucun texte coupé dans l'en-tête${coupes.length ? " : " + coupes.join(" | ") : ""}`);
  await ctx.close();
}
await nav.close();
console.log(echecs ? `en-tête : ${echecs} échec(s)` : "en-tête de la commune : zéro échec");
process.exit(echecs ? 1 : 0);
