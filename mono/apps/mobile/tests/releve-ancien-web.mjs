/* QUESTIONS, SÉNATEURS ET PHOTOS QUI NE SONT PAS DU JOUR LE DISENT (porteur, 22/12/2026), et la recherche des questions
 * écrites HORS LIGNE. Données d'essai servies par le test ; hors ligne = toute adresse /data/ coupée, puis page rechargée :
 * seul le magasin de l'appareil peut répondre. Usage : node apps/mobile/tests/releve-ancien-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fichiers, LISTE, MAT, PHOTO } from "./fixtures/senat-travaux.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const RACINE = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const FIX = path.join(RACINE, "tests/fixtures/questions-ecrites");
const D = fs.mkdtempSync(path.join(os.tmpdir(), "releve-"));
execFileSync("node", [path.join(RACINE, "scripts/collecte-questions-ecrites.mjs"), D, path.join(FIX, "json"), path.join(FIX, "acteur"), "--recentes=3", "--tranche=5"], { stdio: "pipe" });
const J = k => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(Date.now() + k * 864e5));
const deputes = JSON.parse(fs.readFileSync(path.join(RACINE, "data/deputes.json"), "utf8")).deputes;
const REF = Object.values(deputes).find(d => d.prenom === "Arnaud" && d.nom === "Saint-Martin").acteurRef;
const QAG = le => ({ v: 1, total: 1, source: { producteur_affiche: "ESSAI", licence: "Licence Ouverte", url: "https://exemple.invalid", releve_le: le },
  questions: [{ uid: "QG1", n: "1", d: "2026-12-16", auteur: { nom: "ESSAI Député" }, ministere: "Essai", lot: 0 }] });
const nav = await chromium.launch();
async function contexte(w, le) {
  const ctx = await nav.newContext({ viewport: { width: w, height: 900 }, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const senat = fichiers({}), etat = { coupe: false };
  await ctx.route("**/data/**", r => {
    if (etat.coupe) return r.abort();
    const p = new URL(r.request().url()).pathname.split("/data/")[1], json = x => r.fulfill({ json: x });
    if (p === "empreintes.json") return r.fulfill({ status: 404, body: "" });
    if (p.startsWith("questions-ecrites")) { const f = path.join(D, p); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: "" });
      const x = JSON.parse(fs.readFileSync(f, "utf8").replaceAll("PA900003", REF)); if (x.source) x.source.releve_le = le; return json(x); }
    if (p === "questions-gouvernement-index.json") return json(QAG(le));
    if (p === "senateurs.json") return json({ ...LISTE, genere_le: le });
    if (p === `senat/photos/${MAT.a}.json`) return json({ ...PHOTO, genere_le: le });
    if (senat[p]) return json(p === "senat/travaux/index.json" ? { ...senat[p], genere_le: le } : senat[p]);
    return r.continue();
  });
  return { ctx, etat, page: await ctx.newPage() };
}
const signaux = page => page.locator('[data-testid="releve-ancien"]:visible').allInnerTexts();
const fiche = BASE + "/elu?" + new URLSearchParams({ nom: "Arnaud Saint-Martin", role: "Député", echelon: "france", niveau: "Parlement", institution: "Assemblée nationale" });
for (const w of [390, 1440]) for (const age of [0, 3]) {
  const { ctx, page } = await contexte(w, J(-age));
  const voir = async (url, quoi, nom, geste) => {
    await page.goto(url, { waitUntil: "networkidle" }); await page.waitForTimeout(1200); if (geste) { await geste(); await page.waitForTimeout(1200); }
    const t = await signaux(page), n = t.filter(x => x.startsWith(quoi + ", dernière mise à jour")).length;
    ok(age ? n === 1 && /il y a 3 jours/.test(t.join()) : t.length === 0, `${w} px, ${nom}, relevé ${age ? "de 3 jours : le signal, une fois" : "du jour : aucun signal"} (${t.join(" | ") || "rien"})`);
  };
  await voir(BASE + "/scrutins?mode=qe", "Questions écrites", "questions écrites");
  await voir(BASE + "/scrutins?mode=qag", "Questions au Gouvernement", "questions au Gouvernement");
  await voir(fiche, "Questions écrites", "questions d'un député", () => page.getByRole("button", { name: /^Questions écrites au Gouvernement/ }).click());
  await voir(BASE + "/elus", "Liste des sénateurs", "annuaire, filtre Sénateurs", () => page.getByRole("tab", { name: "Sénateurs" }).click());
  await voir(BASE + "/senateur?m=" + MAT.a, "Photo", "photo d'un sénateur");
  await voir(BASE + "/senateur?m=" + MAT.a, "Travaux du Sénat", "fiche d'un sénateur");
  await voir(BASE + "/senat-travaux", "Travaux du Sénat", "travaux du Sénat");
  await ctx.close();
}
/* HORS LIGNE : d'abord une recherche en ligne, puis plus aucune donnée ; ensuite un appareil qui n'a que les récentes. */
for (const cherche of [true, false]) {
  const { ctx, page, etat } = await contexte(390, J(-3));
  await page.goto(BASE + "/scrutins?mode=qe", { waitUntil: "networkidle" }); await page.waitForTimeout(1000);
  if (cherche) { await page.getByTestId("qe-recherche").fill("chloe"); await page.waitForTimeout(2000); }
  etat.coupe = true;
  await page.goto(BASE + "/scrutins?mode=qe", { waitUntil: "domcontentloaded" }); await page.waitForTimeout(4000);
  const items = page.getByTestId("qe-item");
  ok(await items.count() === 3, `hors ligne : les questions récentes restent lisibles (${await items.count()})`);
  ok((await signaux(page)).some(x => /^Questions écrites, dernière mise à jour/.test(x)), "hors ligne : la date du relevé est dite");
  await page.getByTestId("qe-recherche").fill("saint-martin"); await page.waitForTimeout(500);
  await page.getByTestId("qe-recherche").fill("chloe"); await page.waitForTimeout(4000);
  if (cherche) ok(await items.count() === 4 && await page.getByTestId("qe-panne").count() === 0, `hors ligne, liste déjà reçue : la recherche trouve les 4 questions, anciennes comprises (${await items.count()})`);
  else ok(await page.getByTestId("qe-panne").isVisible() && await page.getByTestId("qe-aucun").count() === 0, "hors ligne, liste jamais reçue : l'écran dit que seules les récentes sont cherchées, sans affirmer une absence");
  const cles = await page.evaluate(async () => { const o = []; for (const b of await indexedDB.databases()) { const db = await new Promise((r, x) => { const q = indexedDB.open(b.name); q.onsuccess = () => r(q.result); q.onerror = x; });
    for (const s of db.objectStoreNames) o.push(...await new Promise(r => { const q = db.transaction(s).objectStore(s).getAllKeys(); q.onsuccess = () => r(q.result.map(String)); })); db.close(); } return o; });
  const qet = cles.filter(c => c.includes("QET")).sort();
  ok(cherche ? qet.join() === "socle:QET:0,socle:QET:1,socle:QET:2" : qet.length === 0, `magasin : les tranches sous leur clé, rien de plus (${qet.join() || "aucune"})`);
  ok(!cles.some(c => /chloe|saint-martin/i.test(c)) && await page.evaluate(() => Object.keys(localStorage).sort().join()) === "repere.departement,repere.profil", "aucune recherche gardée ; deux clés de stockage local seulement");
  await ctx.close();
}
await nav.close();
console.log(echecs ? `\n${echecs} ECHEC(S)` : "\nRESULTAT : un relevé ancien dit sa date, et les questions se cherchent hors ligne");
process.exit(echecs ? 1 : 0);
