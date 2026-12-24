/* REFONTE « QUI DÉCIDE » ET « CALENDRIER » (02/12/2026, porteur, spec claude/Repere_Spec_Refonte_Qui_Decide_Calendrier_02_12_2026.md).
 * Qui décide : cinq anneaux autour de chez vous, en écho au logo, de MÊME épaisseur (la taille ne dit que la distance :
 * aucun niveau ne commande aux autres, art. 72 de la Constitution) ; une légende de cinq boutons qui montre la carte d'un
 * niveau. Calendrier : la semaine toujours visible, un nœud par jour, l'institution écrite sur chaque ligne, le jalon de
 * la prochaine élection tiré de lib/elections.ts.
 * Usage : node apps/mobile/tests/refonte-pouvoirs-web.mjs http://localhost:8811 [dossier-captures] */
import { createRequire } from "node:module";
import { deplierCalendrier } from "./_outil-calendrier.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch();
const jourParis = d => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const J = k => jourParis(new Date(Date.now() + k * 864e5));
const ouvrir = async chemin => {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  /* Agenda d'ESSAI injecté (comme calendrier-themes-web.mjs) : jamais une donnée réelle. */
  await ctx.route("**/data/agenda-an.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
    source: { producteur: "Assemblée nationale (ESSAI)", licence: "Licence ouverte", url: "https://www.assemblee-nationale.fr/dyn/agenda", releve_le: J(0) },
    evenements: [
      { debut: `${J(1)}T09:30`, titre: "ESSAI Projet de loi de finances pour 2027", categorie: "Séance publique" },
      { debut: `${J(1)}T11:00`, titre: "ESSAI Audition en commission des finances", categorie: "Commission" },
      { debut: `${J(2)}T15:00`, titre: "ESSAI Proposition de loi sur le logement", categorie: "Séance publique" },
    ] }) }));
  await ctx.route("**/data/calendrier-senat.json", r => r.abort());
  await ctx.addInitScript(() => {
    localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "sombre", alertes: [] }));
    localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" }));
  });
  const page = await ctx.newPage();
  const erreurs = [];
  page.on("pageerror", e => erreurs.push(String(e.message || e).slice(0, 160)));
  await page.goto(BASE + chemin, { waitUntil: "load" });
  await page.waitForTimeout(3000);
  return { ctx, page, erreurs };
};

/* 1. Qui décide */
{
  const { ctx, page, erreurs } = await ouvrir("/qui-decide");
  /* 23/12/2026 (porteur, ADR 0030) : le grand dessin laisse la place à la liste ; chaque niveau porte ses anneaux en repère. */
  await page.getByTestId("repere-niveau").first().waitFor({ timeout: 15000 }).catch(() => {});
  verifier(await page.locator('[data-testid="cercles-pouvoirs"]:visible').count() === 0, "qui décide : plus de grand dessin sur téléphone");
  const reperes = await page.locator('[data-testid="repere-niveau"]:visible').evaluateAll(l => l.map(e => { const a = [...e.children].filter(x => /anneau/.test(x.dataset.testid || "")); const ici = a.filter(x => x.dataset.testid === "anneau-ici"); return { n: a.length, ici: ici.map(x => Math.round(x.getBoundingClientRect().width)) }; }));
  verifier(reperes.length === 5 && reperes.every(r => r.n === 5 && r.ici.length === 1) && reperes.every((r, i) => !i || r.ici[0] > reperes[i - 1].ici[0]), `qui décide : cinq niveaux, cinq anneaux chacun, l'anneau du niveau de plus en plus loin (${reperes.map(r => r.ici.join()).join(", ")})`);
  const lignes = page.getByRole("button", { name: /(déplier|replier) ce que ce niveau décide$/ });
  const tailles = await lignes.evaluateAll(l => l.map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
  verifier(tailles.length === 5 && tailles.every(([w, h]) => w >= 250 && h >= 44), `qui décide : chaque niveau s'ouvre sur toute sa ligne, 44 px au moins (${tailles.map(t => t.join("x")).join(", ")})`);
  verifier(/Aucun niveau ne commande aux autres/.test(await page.locator("body").innerText()), "qui décide : la phrase « Aucun niveau ne commande aux autres »");
  const hAvant = await page.evaluate(() => document.documentElement.scrollHeight);
  if (CAP) await page.screenshot({ path: `${CAP}/qui-decide.png` });
  await lignes.nth(2).click(); await page.waitForTimeout(600);
  verifier(await lignes.nth(2).getAttribute("aria-expanded") === "true" && await lignes.nth(0).getAttribute("aria-expanded") === "false", "qui décide : ouvrir un niveau replie les autres, et le dit au lecteur d'écran");
  const pressee = async l => await l.getAttribute("aria-pressed");
  const puces = page.getByRole("button", { name: /: qui s'en occupe \?$/ });
  verifier(await puces.count() === 4, `qui décide : quatre puces de sujet (${await puces.count()})`);
  await puces.nth(0).click().catch(() => {});
  await page.waitForTimeout(400);
  verifier(await pressee(puces.nth(0)) === "true" && await pressee(puces.nth(1)) === "false", `qui décide : la puce de sujet choisie est annoncée au lecteur d'écran (aria-pressed ${await pressee(puces.nth(0))} / ${await pressee(puces.nth(1))})`);
  console.log(`info  qui décide, Melun : ${hAvant} px`);
  verifier(erreurs.length === 0, "qui décide : aucune erreur JavaScript" + (erreurs[0] ? " (" + erreurs[0] + ")" : ""));
  await ctx.close();
}

/* 2. Calendrier */
{
  const { ctx, page, erreurs } = await ouvrir("/a-venir");
  /* La semaine est déjà visible en tête (« Cette semaine au Parlement », décision C8) : la refonte ne la double pas. */
  await page.locator('[data-testid="jour-frise"]:visible').first().waitFor({ timeout: 15000 }).catch(() => {});
  await deplierCalendrier(page);
  verifier(/Cette semaine au Parlement/i.test(await page.locator("body").innerText()), "calendrier : la semaine au Parlement reste en tête");
  const jours = page.locator('[data-testid="jour-frise"]:visible');
  verifier(await jours.count() >= 1, `calendrier : un nœud par jour sur la frise (${await jours.count()})`);
  const lignes = await page.locator('[data-testid="cal-ligne"]:visible').evaluateAll(es => es.map(e => e.innerText));
  verifier(lignes.length > 0 && lignes.every(t => /Assemblée nationale|Sénat/.test(t)), `calendrier : l'institution écrite sur chaque ligne (${lignes.length} lignes)`);
  const jalon = page.locator('[data-testid="jalon-election"]:visible');
  verifier(await jalon.count() === 1 && /11 avril 2027/.test(await jalon.first().innerText().catch(() => "")), "calendrier : le jalon de la présidentielle, au 11 avril 2027 (lib/elections.ts)");
  verifier(await page.getByTestId("maj-agenda").count() >= 1, "calendrier : la date du relevé de l'agenda reste");
  if (CAP) await page.screenshot({ path: `${CAP}/calendrier.png`, fullPage: true });
  verifier(erreurs.length === 0, "calendrier : aucune erreur JavaScript" + (erreurs[0] ? " (" + erreurs[0] + ")" : ""));
  await ctx.close();
}
await nav.close();
console.log(echecs ? `refonte : ${echecs} échec(s)` : "refonte : zéro échec");
process.exit(echecs ? 1 : 0);
