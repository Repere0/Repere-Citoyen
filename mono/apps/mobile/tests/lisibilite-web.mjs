/* LISIBILITÉ (porteur, 26/12/2026) : trois rangs de surface, une phrase vraie en tête de page, la commune nommée une seule fois à l'accueil.
 * Les chiffres attendus sont LUS dans les fichiers servis, jamais écrits ici. L'horloge est figée où une date est comparée.
 * Usage : node apps/mobile/tests/lisibilite-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };
const servi = async f => { const r = await fetch(BASE + "/data/" + f); return r.ok ? r.json() : null; };
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
async function ouvrir(chemin, commune, jour, mode = "sombre") {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(([c, mode]) => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode, animationsReduites: true, alertes: [] }));
    if (c) localStorage.setItem("repere.departement", JSON.stringify({ d: c.slice(0, 2), c })); }, [commune, mode]);
  const page = await ctx.newPage();
  if (jour) await page.clock.setFixedTime(new Date(jour));
  await page.goto(BASE + chemin, { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  return { ctx, page };
}
const texteDe = async l => (await l.innerText().catch(() => "")).replace(/\s+/g, " ");
const JUGEMENTS = /ma[iî]tris|élevé|important|mieux|pire|bonne?\b|mauvais|record/i;

{ /* 1. Accueil : l'en-tête nomme, la carte répond. */
  const fiche = (await servi("departments/77.json")).communes["77288"];
  const { ctx, page } = await ouvrir("/", "77288");
  const sel = page.getByTestId("selecteur-commune"), carte = page.getByTestId("synthese-commune");
  const t = await texteDe(carte);
  verifier(/^Melun/.test(await texteDe(sel)) && (await sel.boundingBox()).height >= 44, "accueil : l'en-tête est le choix de la commune, 44 px au moins");
  verifier(/En 20\d\d, la commune a dépensé [\d\s]+ € par habitant/.test(t) && !/Melun/i.test(t), `accueil : la carte répond sans redire le nom (« ${t} »)`);
  verifier(!/médiane/.test(t) || /médiane des communes de sa taille/.test(t), "accueil : la médiane dit de quelles communes");
  verifier(!JUGEMENTS.test(t), "accueil : aucun jugement");
  verifier(/OFGL, comptes 20\d\d/.test(t), "accueil : la source et l'année sont écrites");
  verifier(await page.getByText("Melun", { exact: true }).count() === 1, "accueil : « Melun » est écrit une seule fois");
  verifier(await page.getByLabel(/Où habitez-vous/).count() === 0, "accueil : le champ ne s'interpose plus entre la commune et la réponse");
  await sel.click(); await page.waitForTimeout(300); verifier(await page.evaluate(() => document.activeElement?.tagName) === "INPUT", "accueil : toucher le nom mène au champ");
  verifier(!!fiche, "la fiche de Melun est servie");
  await ctx.close();
}
{ /* 2. Ma commune s'ouvre sur la réponse, jamais sur « rien à montrer ». */
  const { ctx, page } = await ouvrir("/chez-vous", "77288");
  const rep = await page.getByTestId("reponse").first().boundingBox();
  const vide = page.getByText(/rien à montrer/i).first(), v = await vide.count() ? await vide.boundingBox() : null;
  verifier(!!rep && (!v || v.y > rep.y + rep.height - 1), `Ma commune : la réponse vient avant le vide (réponse ${Math.round(rep?.y)}, vide ${v ? Math.round(v.y) : "absent"})`);
  const b = page.getByTestId("bandeau-semaine"), tb = await texteDe(b);
  verifier(!/rien à montrer/i.test(tb) || (tb.match(/rien à montrer/gi) || []).length === 1 && await b.evaluate(e => [...e.querySelectorAll("*")].every(x => x.scrollWidth <= x.clientWidth + 1)), `Ma commune : « Cette semaine » sans rien se dit une fois, sans être coupé (« ${tb.trim()} »)`);
  const f = await page.evaluate(() => { const c = [...document.querySelectorAll('[data-testid="reponse"]')].map(e => getComputedStyle(e).borderTopColor); return c; });
  verifier(f.length > 1 && f[0] !== f[1], `les rangs se voient : le filet de la réponse n'est pas celui des autres cartes (${f.join(" / ")})`);
  await ctx.close();
}
for (const [jour, attendu] of [["2026-12-26T12:00:00Z", /Prochaine date : 5 mars 2027/], ["2027-04-12T12:00:00Z", /Prochaine date : 23 avril 2027\. Dernier jour pour faire une procuration/], ["2027-04-24T12:00:00Z", /Prochaine date : 25 avril 2027/], ["2027-04-27T12:00:00Z", null]]) {
  const { ctx, page } = await ouvrir("/presidentielle-2027", null, jour);
  const t = await texteDe(page.getByTestId("prochaine-date"));
  verifier(attendu ? attendu.test(t) : t === "", `Hub, le ${jour.slice(0, 10)} : ${t || "aucune prochaine date"}`);
  if (jour > "2027-04-11") verifier(!/attendue/.test(t), `Hub, le ${jour.slice(0, 10)} : la liste officielle n'est plus « attendue »`);
  await ctx.close();
}
{ /* 29/12/2026 (porteur) : la phrase des dates civiques en tête du Calendrier est retirée ; la carte « À retenir maintenant » la remplace. */
  const { ctx, page } = await ouvrir("/a-venir", "77288", "2026-12-26T12:00:00Z");
  verifier(await page.getByTestId("phrase-calendrier").count() === 0 && await page.getByTestId("carte-echeance").count() > 0, "Calendrier : plus de phrase en tête, la carte de l'échéance la remplace");
  await ctx.close();
}
{ /* 5. Délibérations : la phrase dit le nombre et la période, et la liste arrive tôt (paquet d'essai : le test ne dépend pas de la collecte). */
  const decisions = Array.from({ length: 12 }, (_, i) => ({ id: `d${i}`, insee: "77288", commune: "Melun", date: `2026-${String(i + 1).padStart(2, "0")}-10`, sujet: `Décision d'essai ${i + 1}`, numero: String(i + 1), jeu: "https://www.data.gouv.fr/" }));
  const { ctx, page } = await ouvrir("/", "77288");
  await ctx.route(/\/data\/deliberations\/\d+\.json/, r => r.fulfill({ json: { version: 1, departement: "77", maj: "2026-12-20", decisions, licences: { 77288: ["Licence Ouverte"] } } }));
  await page.goto(BASE + "/deliberations", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  const t = await texteDe(page.getByTestId("phrase-deliberations"));
  verifier(t === "12 délibérations du conseil municipal publiées, du 10 janvier 2026 au 10 décembre 2026.", `Délibérations : ${t}`);
  const y = (await page.getByTestId("deliberation").first().boundingBox({ timeout: 5000 }).catch(() => null))?.y;
  verifier(y <= 440, `Délibérations : la première est à ${Math.round(y)} px (488 avant)`);
  await ctx.close();
}
{ /* Qui décide : après un nom et une virgule, la fonction est en minuscule. */
  const { ctx, page } = await ouvrir("/qui-decide", "77288");
  const t = (await page.locator("body").innerText()).replace(/\s+/g, " ");
  verifier(/, vos 2 conseillers/.test(t) && !/, (Vos|À l'Assemblée)/.test(t), "Qui décide : pas de majuscule au milieu d'une phrase");
  await ctx.close();
}
/* 6. Roissy-en-France dépense 8 fois la médiane : les trois écrans le disent ainsi, jamais « +705 % » (médiane d'essai). */
for (const chemin of ["/", "/chez-vous", "/finances"]) {
  const { ctx, page } = await ouvrir("/a-propos", "95527");
  await ctx.route("**/data/agregats-regionaux.json", r => r.fulfill({ json: { v: 1, regions: { 11: { nom: "Île-de-France", exercices: { 2025: { mediane: 1407, n: 1258, total: 1258, strates: { "2000-3499": { mediane: 1341, n: 131, total: 131 } } } } } } } }));
  await page.goto(BASE + chemin, { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  const t = (await page.locator("body").innerText()).replace(/\s+/g, " ");
  verifier(/\d(,\d)? fois (la|cette) médiane/.test(t) && !/\+\d{3,} ?%/.test(t), `${chemin} : un écart de plus du double se dit en nombre de fois (${(t.match(/[^.]*fois (la|cette) médiane/) || ["absent"])[0].slice(-60)})`);
  await ctx.close();
}
await nav.close();
console.log(echecs ? `lisibilité : ${echecs} échec(s)` : "lisibilité : zéro échec");
process.exit(echecs ? 1 : 0);
