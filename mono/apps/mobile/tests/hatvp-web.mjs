/* LA LIGNE HATVP À L'ÉCRAN (28/12/2026, ADR 0047) : la même pour tous, un lien, jamais « non déclaré ». La liste est servie par le test : les vraies
 * personnes n'y sont liées à rien. Usage : node apps/mobile/tests/hatvp-web.mjs http://localhost:8811 [dossier de captures] */
import { createRequire } from "node:module";
import { fichiers, LISTE, MAT } from "./fixtures/senat-travaux.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3] || null;
let echecs = 0; const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const LISTE_HATVP = { v: 1, genere_le: "2026-12-28", source: { producteur: "Haute Autorité pour la transparence de la vie publique", licence: "Licence Ouverte", url: "https://exemple.invalid/liste.csv", maj: "2026-12-23" },
  deputes: { PA000001: "essai-iñaki-1" }, senateurs: { [MAT.a]: "essai-senat-2" } };
const servis = fichiers(), nav = await chromium.launch();
async function lire(chemin, { liste = LISTE_HATVP, largeur = 390, nom } = {}) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: 844 }, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" }));
    window.__ouverts = []; window.open = u => { window.__ouverts.push(String(u)); return null; }; });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/data/senat/**", r => { const c = r.request().url().split("/data/")[1].split("?")[0]; return servis[c] ? r.fulfill({ json: servis[c] }) : r.fulfill({ status: 404, body: "" }); });
  await ctx.route("**/senateurs.json", r => r.fulfill({ json: LISTE }));
  await ctx.route("**/data/hatvp.json", r => (liste ? r.fulfill({ json: liste }) : r.fulfill({ status: 404, body: "" })));
  const page = await ctx.newPage(); await page.goto(BASE + chemin, { waitUntil: "networkidle" });
  const l = page.getByTestId("ligne-hatvp"); await l.first().waitFor({ timeout: 15000 }).catch(() => {});
  const n = await l.count(), texte = n ? await l.first().innerText() : "", lien = page.getByTestId("lien-hatvp").first();
  const boite = n ? await lien.boundingBox() : null, large = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const haut = await page.evaluate(() => Math.max(...[...document.querySelectorAll('[role="main"]')].map(e => e.scrollHeight), 0));
  if (CAP && nom) { await l.first().scrollIntoViewIfNeeded(); await page.screenshot({ path: `${CAP}/hatvp-${nom}.png` }); }
  if (n) await lien.click();
  const ouvert = await page.evaluate(() => window.__ouverts[0] || ""); await ctx.close();
  return { haut, n, texte, boite, large, ouvert };
}
const RECHERCHE = "https://www.hatvp.fr/consulter-les-declarations/", dep = r => "/annuaire-fiche?" + new URLSearchParams({ nom: "Essai Iñaki", fonction: "Député", ref: r, dep: "77" });
const cas = {};
await Promise.all([["page", dep("PA000001"), {}], ["absent", dep("PA000002"), {}], ["panne", dep("PA000001"), { liste: null }], ["senateur", "/senateur?m=" + MAT.a, {}], ["senateurAbsent", "/senateur?m=" + MAT.a, { liste: { ...LISTE_HATVP, senateurs: {} } }],
  ["autre", "/annuaire-fiche?" + new URLSearchParams({ nom: "Essai Région", fonction: "Conseillère régionale" }), {}], ["etroit", dep("PA000002"), { largeur: 320 }]].map(async ([k, c, o]) => { cas[k] = await lire(c, { ...o, nom: k }); }));
for (const [k, c] of Object.entries(cas)) {
  ok(c.n === 1 && c.boite?.height >= 48 && c.large <= 0, `${k} : une ligne, cible d'au moins 48 px, rien ne déborde`);
  ok(!/non déclaré|n'a pas déclaré|déclaration : /i.test(c.texte) && /Haute Autorité pour la transparence/.test(c.texte), `${k} : le nom de l'autorité ; ni « non déclaré », ni contenu`);
}
ok(cas.page.ouvert === "https://www.hatvp.fr/fiche-nominative/?declarant=essai-i%C3%B1aki-1", `député trouvé : sa page officielle (${cas.page.ouvert})`);
ok(cas.senateur.ouvert.endsWith("declarant=essai-senat-2"), "sénateur trouvé : sa page officielle");
ok(cas.page.texte === cas.senateur.texte, "un député et un sénateur lisent exactement les mêmes mots");
ok(/liste du 23 décembre 2026/.test(cas.page.texte) && /Licence Ouverte/.test(cas.page.texte), "producteur, licence et date de la liste");
ok(/jamais le contenu d'une déclaration/.test(cas.page.texte), "la fiche dit que Repère ne montre pas le contenu");
for (const k of ["absent", "senateurAbsent"]) ok(/Non trouvé dans la liste, ce qui ne prouve rien\./.test(cas[k].texte) && /liste du 23 décembre 2026/.test(cas[k].texte) && cas[k].ouvert === RECHERCHE, `${k} : « Non trouvé dans la liste », et la recherche officielle`);
ok(/Adresse exacte indisponible/.test(cas.panne.texte) && !/Non trouvé/.test(cas.panne.texte), "liste absente : jamais « non trouvé »");
ok(/députés et les sénateurs seulement/.test(cas.autre.texte) && cas.autre.ouvert === RECHERCHE, "autre fonction : aucun rapprochement");
for (const k of ["senateur", "senateurAbsent"]) ok(cas[k].haut > 300 && cas[k].haut <= 2000, `${k} : ${cas[k].haut} px, 2 000 au plus (hauteurs-web)`);
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "hatvp : zéro échec"); process.exit(echecs ? 1 : 0);
