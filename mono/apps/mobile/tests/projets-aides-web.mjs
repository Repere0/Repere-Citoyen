/* LES PROJETS AIDÉS PAR L'ÉTAT (porteur, 16/12/2026, chantier 1 ; ADR 0027). Melun, données du dépôt (22 projets).
 * Téléphone 390 x 844 :
 *   - l'aperçu est remonté sous le chiffre héros, avant « Détails du calcul », avec le compteur, la somme annoncée comme
 *     calcul Repère et deux projets au titre accentué ;
 *   - la liste : aucun en-tête en capitales « AIDE DOTATION… » ; la phrase « L'État a engagé » n'est plus répétée sous
 *     chaque projet (une seule fois, dans le projet ouvert) ; l'intitulé officiel reste lisible mot pour mot ;
 *   - filtres thème et année : le compte suit, aucun filtre ne mène à vide ; chaque ligne s'ouvre (aria-expanded,
 *     aria-controls vers un panneau qui existe) ; aucun texte coupé.
 * Les nombres attendus se lisent dans data/projets/77.json servi (la collecte en ajoute des exercices).
 * Ordinateur 1 440 x 900 : sur Ma commune, une ligne visible (hors accordéon) mène à la liste complète.
 * Usage : node apps/mobile/tests/projets-aides-web.mjs http://localhost:8811 [dossier de captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3];
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
/* Les attendus se lisent dans la donnée servie : la collecte peut ajouter des exercices (#156, 2018 à 2025). */
const P77 = await (await fetch(BASE + "/data/projets/77.json")).json();
const MELUN = P77.communes["77288"] || [];
const N = MELUN.length;
const AN = Math.max(...MELUN.map(p => p.annee)) - 1;          /* l'avant-dernier exercice : un filtre qui garde un sous-ensemble */
const N_AN = MELUN.filter(p => p.annee === AN).length;
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const contexte = async (W, H, m) => {
  const ctx = await nav.newContext({ viewport: { width: W, height: H }, isMobile: m, hasTouch: m, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  return ctx;
};
/* Les lignes visibles de la liste et leur nombre affiché. */
const compte = async p => Number(((await p.getByTestId("compte-projets").innerText().catch(() => "")).match(/^(\d+)/) || [])[1] ?? -1);
const lignes = p => p.getByTestId("ligne-projet");

{ /* Téléphone */
  const ctx = await contexte(390, 844, true);
  const p = await ctx.newPage(); const erreurs = []; p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(BASE + "/finances", { waitUntil: "networkidle" }); await p.waitForTimeout(3000);
  const apercu = p.getByTestId("apercu-projets");
  verifier(await apercu.count() === 1, "téléphone : un aperçu « Projets aidés par l'État » dans Finances");
  const yA = (await apercu.boundingBox().catch(() => null))?.y ?? 1e9;
  const yD = (await p.getByRole("button", { name: /^Détails du calcul/ }).first().boundingBox().catch(() => null))?.y ?? -1;
  verifier(yA < yD, `téléphone : l'aperçu est remonté au-dessus de « Détails du calcul » (${Math.round(yA)} < ${Math.round(yD)} px)`);
  const ta = (await apercu.innerText().catch(() => "")).replace(/\s+/g, " ");
  verifier(new RegExp(`${N} projets financés à Melun`).test(ta) && /somme : calcul Repère/.test(ta), `téléphone : compteur et somme annoncée comme calcul (« ${ta.slice(0, 110)} »)`);
  verifier(/Sécurisation et modernisation des espaces publics/.test(ta), "téléphone : les exemples ont leur titre accentué");
  await p.getByRole("button", { name: new RegExp(`^Voir les ${N} projets aidés par l'État`) }).first().click(); await p.waitForTimeout(1500);
  const t = (await p.locator("body").innerText()).replace(/\u00a0/g, " ");
  verifier(!/AIDE DOTATION/.test(t) && !/· aide Dotation/i.test(t), "téléphone, liste : plus d'en-tête « 2025 · AIDE DOTATION… »");
  const phrases = (t.match(/L'État a engagé/g) || []).length;
  verifier(phrases === 1, `téléphone, liste : « L'État a engagé » une seule fois (dans le projet ouvert), plus sous chaque projet (${phrases})`);
  verifier(t.includes("Intitulé officiel : « Securisation et modernisation des espaces publics »") && /accents ajoutés par Repère/.test(t), "téléphone, liste : l'intitulé officiel reste mot pour mot, et l'ajout des accents est dit");
  verifier(/regroupement fait par Repère/.test(t), "téléphone, liste : le thème est annoncé comme un regroupement fait par Repère");
  verifier(await lignes(p).count() === N && await compte(p) === N, `téléphone, liste : ${N} lignes, compte ${N} (${await lignes(p).count()}, ${await compte(p)})`);
  /* Filtres. */
  await p.getByRole("button", { name: "Thème Sport" }).click(); await p.waitForTimeout(400);
  const sport = await lignes(p).allInnerTexts();
  verifier(sport.length >= 1 && sport.length === await compte(p) && sport.every(x => /· Sport/.test(x)), `téléphone, filtre « Sport » : ${sport.length} ligne(s), toutes du thème, compte juste`);
  await p.getByRole("button", { name: "Tous les thèmes" }).click(); await p.waitForTimeout(300);
  await p.getByRole("button", { name: `Année ${AN}` }).click(); await p.waitForTimeout(400);
  const n24 = await lignes(p).count();
  verifier(n24 === N_AN && await compte(p) === N_AN && (await lignes(p).allInnerTexts()).every(x => x.includes(`${AN} ·`)), `téléphone, filtre ${AN} : ${N_AN} projets (${n24})`);
  const vides = [];
  for (const b of await p.getByRole("button", { name: /^Thème / }).all()) { await b.click(); await p.waitForTimeout(150); if (await lignes(p).count() === 0 && !/Aucun projet publié pour Melun ne correspond/.test(await p.locator("body").innerText())) vides.push(await b.innerText()); await b.click(); await p.waitForTimeout(150); }
  verifier(vides.length === 0, `téléphone, filtre ${AN} combiné aux thèmes : toute combinaison vide est dite par une phrase${vides.length ? " (muettes : " + vides.join(", ") + ")" : ""}`);
  await p.getByRole("button", { name: `Année ${AN}` }).click(); await p.waitForTimeout(300);
  /* Accordéon : la deuxième ligne s'ouvre, son panneau existe. */
  const b2 = lignes(p).nth(1).getByRole("button").first();
  verifier(await b2.getAttribute("aria-expanded") === "false", "téléphone : une ligne fermée l'annonce (aria-expanded=false)");
  await b2.click(); await p.waitForTimeout(400);
  const ctrl = await b2.getAttribute("aria-controls");
  verifier(await b2.getAttribute("aria-expanded") === "true" && !!ctrl && await p.locator(`#${ctrl}`).count() === 1, `téléphone : ouverte, elle pointe vers son panneau (${ctrl})`);
  const coupes = await p.evaluate(() => [...document.querySelectorAll('[data-testid="ligne-projet"] div[dir=auto]')].filter(e => e.childElementCount === 0 && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow === "ellipsis").map(e => e.textContent.slice(0, 40)));
  verifier(coupes.length === 0, "téléphone, liste : aucun titre coupé" + (coupes.length ? " : " + coupes.join(" | ") : ""));
  if (CAP) await p.screenshot({ path: `${CAP}/projets-liste-390.png` });
  verifier(!erreurs.length, "téléphone : aucune erreur JavaScript" + (erreurs.length ? " : " + erreurs[0] : ""));
  await ctx.close();
}
{ /* Ordinateur : Ma commune */
  const ctx = await contexte(1440, 900, false);
  const p = await ctx.newPage();
  await p.goto(BASE + "/finances", { waitUntil: "networkidle" }); await p.waitForTimeout(3000);
  const ligne = p.getByTestId("ligne-projets-bureau");
  verifier(await ligne.count() === 1 && await ligne.isVisible(), "ordinateur, Ma commune : la ligne des projets est visible sans ouvrir « Plus de détails »");
  const tl = (await ligne.innerText().catch(() => "")).replace(/\s+/g, " ");
  verifier(new RegExp(`${N} projets aidés par l.État`).test(tl), `ordinateur : le compteur est écrit (« ${tl} »)`);
  if (await ligne.count()) { await ligne.click(); await p.waitForTimeout(2500); }
  verifier(await p.getByTestId("recherche-projets").count() >= 1 && await lignes(p).count() === N, `ordinateur : la ligne ouvre la liste complète (${N} projets)`);
  if (CAP) await p.screenshot({ path: `${CAP}/projets-liste-1440.png` });
  await ctx.close();
}
/* 16/12/2026, 12 h 08 (porteur) : « vérifie que l'UI tient avec 86 projets pour Melun ». La collecte de #156 relève
   2018 à 2025 : mesure du runner, 86 projets pour Melun. La donnée du dépôt n'en a que 22 ; on sert donc une liste de 86
   projets, construite sur les intitulés réels de Melun répartis sur les huit exercices (sans inventer de montant : ceux
   de la source). Gardé : l'aperçu reste compact (deux exemples, pas un mur), la liste s'ouvre vite, les huit années
   sont des filtres, la recherche et les filtres répondent. */
{
  const ANS = [2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018];
  const long = Array.from({ length: 86 }, (_, i) => ({ ...MELUN[i % MELUN.length], annee: ANS[i % ANS.length] }));
  const ctx = await contexte(390, 844, true);
  await ctx.route("**/data/projets/77.json", r => r.fulfill({ json: { ...P77, exercices: ANS.map(String), communes: { ...P77.communes, "77288": long } } }));
  const p = await ctx.newPage(); const erreurs = []; p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(BASE + "/finances", { waitUntil: "networkidle" }); await p.waitForTimeout(3000);
  const apercu = p.getByTestId("apercu-projets");
  const ta = (await apercu.innerText().catch(() => "")).replace(/\s+/g, " ");
  const hA = (await apercu.boundingBox().catch(() => null))?.height ?? 9999;
  verifier(/86 projets financés à Melun/.test(ta) && /de 2018 à 2025/.test(ta), `86 projets : l'aperçu dit le compte et la période (« ${ta.slice(0, 90)} »)`);
  verifier(await apercu.getByRole("button").count() <= 3 + 1 && hA < 420, `86 projets : l'aperçu reste compact, deux exemples et « Voir » (${Math.round(hA)} px)`);
  const t0 = Date.now();
  await p.getByRole("button", { name: /^Voir les 86 projets aidés par l'État/ }).first().click();
  await p.getByTestId("compte-projets").waitFor({ timeout: 5000 });
  const ms = Date.now() - t0;
  verifier(ms < 2500 && await compte(p) === 86, `86 projets : la liste s'ouvre en ${ms} ms (moins de 2,5 s), compte 86`);
  const annees = await p.getByRole("button", { name: /^Année \d{4}$/ }).count();
  verifier(annees === 8, `86 projets : huit filtres d'année (${annees})`);
  await p.getByRole("button", { name: "Année 2019" }).click(); await p.waitForTimeout(400);
  verifier(await compte(p) === long.filter(x => x.annee === 2019).length && await lignes(p).count() === await compte(p), `86 projets, filtre 2019 : ${await compte(p)} projets`);
  await p.getByRole("button", { name: "Année 2019" }).click(); await p.waitForTimeout(300);
  await p.getByTestId("recherche-projets").fill("ecole"); await p.waitForTimeout(600);
  const nEcole = long.filter(x => /ecole/i.test(x.intitule.normalize("NFD").replace(/[\u0300-\u036f]/g, ""))).length;
  verifier(await compte(p) === nEcole && nEcole > 0, `86 projets, recherche « ecole » : ${await compte(p)} sur ${nEcole} attendus`);
  verifier(!erreurs.length, "86 projets : aucune erreur JavaScript" + (erreurs.length ? " : " + erreurs[0] : ""));
  if (CAP) await p.screenshot({ path: `${CAP}/projets-86-390.png` });
  await ctx.close();
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
console.log("projets aidés : zéro échec");
