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

{ /* Un projet sans coût total publié (porteur, 24/12/2026) : sa fiche s'ouvre, dit ce qui manque, et n'offre aucune carte. */
  const ctx = await contexte(390, 844, true);
  const faux = structuredClone(P77); faux.communes["77288"] = [{ ...MELUN[0], cout: undefined }];
  await ctx.route("**/data/projets/77.json*", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(faux) }));
  const p = await ctx.newPage(); await p.goto(BASE + "/finances", { waitUntil: "networkidle" }); await p.waitForTimeout(2500);
  await p.getByTestId("exemple-projet").first().click(); const fiche = p.getByTestId("fiche-projet"); await fiche.waitFor();
  const dit = await fiche.getByTestId("projet-incomplet").innerText().catch(() => "");
  verifier(/^Données incomplètes : le coût total/.test(dit) && await fiche.getByRole("button", { name: /^Partager/ }).count() === 0, `projet sans coût : aucune carte, et la raison écrite (« ${dit} »)`);
  await ctx.close();
}

{ /* Téléphone */
  const ctx = await contexte(390, 844, true);
  const p = await ctx.newPage(); const erreurs = []; p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(BASE + "/finances", { waitUntil: "networkidle" }); await p.waitForTimeout(3000);
  const apercu = p.getByTestId("apercu-projets");
  verifier(await apercu.count() === 1, "téléphone : un aperçu « Projets aidés par l'État » dans Finances");
  await p.getByRole("button", { name: /^Détail\. / }).first().click(); await p.waitForTimeout(400);
  const yA = (await apercu.boundingBox().catch(() => null))?.y ?? 1e9;
  const yD = (await p.getByRole("button", { name: /^Détails du calcul/ }).first().boundingBox().catch(() => null))?.y ?? -1;
  verifier(yA < yD, `téléphone : l'aperçu est remonté au-dessus de « Détails du calcul » (${Math.round(yA)} < ${Math.round(yD)} px)`);
  const ta = (await apercu.innerText().catch(() => "")).replace(/\s+/g, " ");
  verifier(new RegExp(`${N} projets financés à Melun`).test(ta) && /somme : calcul Repère/.test(ta), `téléphone : compteur et somme annoncée comme calcul (« ${ta.slice(0, 110)} »)`);
  verifier(/Sécurisation et modernisation des espaces publics/.test(ta), "téléphone : les exemples ont leur titre accentué");
  await p.getByRole("button", { name: new RegExp(`^Voir les ${N} projets aidés par l'État`) }).first().click(); await p.waitForTimeout(1500);
  const t = (await p.locator("body").innerText()).replace(/\u00a0/g, " ");
  verifier(!/AIDE DOTATION/.test(t) && !/· aide Dotation/i.test(t), "téléphone, liste : plus d'en-tête « 2025 · AIDE DOTATION… »");
  /* 23/12/2026 (ADR 0029) : la liste se parcourt, le détail vit dans la fiche. Avant : un seul projet visible à l'arrivée. */
  const vues = await lignes(p).evaluateAll(l => l.filter(e => e.getBoundingClientRect().bottom <= 844).length);
  verifier(vues >= 6, `téléphone, liste : au moins six projets visibles sans défiler (${vues})`);
  verifier(!/L'État a engagé/.test(t), "téléphone, liste : aucune phrase répétée sous les projets");
  await lignes(p).first().click(); await p.waitForTimeout(500);
  const fiche = p.getByTestId("fiche-projet"), tf = (await fiche.innerText()).replace(/\u00a0/g, " ");
  verifier(/L'État a engagé [\d\s\u202f]+€ à Melun en \d{4}/.test(tf) && /\d+ € sur 100 €/.test(tf) && /calcul Repère/.test(tf), "téléphone, fiche : la phrase du site, et la part du coût annoncée comme un calcul");
  verifier(tf.includes("Intitulé officiel : « Securisation et modernisation des espaces publics »") && /accents ajoutés par Repère/.test(tf), "téléphone, fiche : l'intitulé officiel reste mot pour mot, et l'ajout des accents est dit");
  verifier(await fiche.getByRole("button", { name: /^Partager : / }).count() === 1, "téléphone, fiche : ce projet se partage");
  const carte = (await fiche.getByTestId("carte-story").first().innerText()).replace(/[\u00a0\u202f]/g, " ");
  verifier(/d'aide de l'État/.test(carte) && /du coût total, [\d ]+€/.test(carte) && /Dotation /.test(carte) && /DGCL, \d/.test(carte), `téléphone, carte : aide, coût total, type d'aide et date de la source (« ${carte.replace(/\s+/g, " ").slice(0, 200)} »)`);
  const chevauche = await fiche.getByTestId("carte-story").first().evaluate(e => {
    const bas = Math.max(...["carte-titre", "carte-part", "carte-aide"].map(i => e.querySelector(`[data-testid="${i}"]`)?.getBoundingClientRect().bottom ?? 0));
    return Math.round(bas - e.querySelector('[data-testid="carte-source"]').getBoundingClientRect().top);
  });
  verifier(chevauche <= 0, `téléphone, carte : rien ne passe sur la source (${chevauche} px)`);
  if (CAP) await p.screenshot({ path: `${CAP}/projets-fiche-390.png` });
  await p.getByRole("button", { name: "Revenir à tous les projets" }).click(); await p.waitForTimeout(300);
  await p.getByTestId("ouvrir-filtres").click(); await p.waitForTimeout(300);
  verifier(/regroupement fait par Repère/.test(await p.getByTestId("filtres-projets").innerText()), "téléphone, liste : le thème est annoncé comme un regroupement fait par Repère");
  verifier(await lignes(p).count() === N && await compte(p) === N, `téléphone, liste : ${N} lignes, compte ${N} (${await lignes(p).count()}, ${await compte(p)})`);
  /* Filtres. */
  await p.getByRole("button", { name: "Thème Sport" }).click(); await p.waitForTimeout(400);
  const sport = await lignes(p).allInnerTexts();
  verifier(sport.length >= 1 && sport.length === await compte(p) && sport.every(x => /Sport/.test(x)), `téléphone, filtre « Sport » : ${sport.length} ligne(s), toutes du thème, compte juste`);
  await p.getByRole("button", { name: "Tous les thèmes" }).click(); await p.waitForTimeout(300);
  await p.getByRole("button", { name: `Année ${AN}` }).click(); await p.waitForTimeout(400);
  const n24 = await lignes(p).count();
  verifier(n24 === N_AN && await compte(p) === N_AN && (await lignes(p).evaluateAll(l => l.map(e => e.getAttribute("aria-label")))).every(x => x.includes(`. ${AN}, `)), `téléphone, filtre ${AN} : ${N_AN} projets (${n24})`);
  const vides = [];
  for (const b of await p.getByRole("button", { name: /^Thème / }).all()) { await b.click(); await p.waitForTimeout(150); if (await lignes(p).count() === 0 && !/Aucun projet publié pour Melun ne correspond/.test(await p.locator("body").innerText())) vides.push(await b.innerText()); await b.click(); await p.waitForTimeout(150); }
  verifier(vides.length === 0, `téléphone, filtre ${AN} combiné aux thèmes : toute combinaison vide est dite par une phrase${vides.length ? " (muettes : " + vides.join(", ") + ")" : ""}`);
  await p.getByRole("button", { name: `Année ${AN}` }).click(); await p.waitForTimeout(300);
  /* Chaque ligne ouvre SA fiche ; l'aperçu aussi, directement. */
  const nom2 = await lignes(p).nth(1).getAttribute("aria-label");
  await lignes(p).nth(1).click(); await p.waitForTimeout(400);
  const titre2 = await p.getByTestId("fiche-projet-titre").innerText();
  verifier(nom2.startsWith(titre2 + "."), `téléphone : la deuxième ligne ouvre la fiche du même projet (« ${titre2.slice(0, 40)} »)`);
  await p.getByRole("button", { name: "Fermer les projets" }).click(); await p.waitForTimeout(500);
  const ex = p.getByTestId("exemple-projet").nth(0), nomEx = await ex.getAttribute("aria-label"); await ex.click(); await p.waitForTimeout(700);
  verifier(nomEx.startsWith(await p.getByTestId("fiche-projet-titre").innerText()), "téléphone : un exemple de l'aperçu ouvre directement sa fiche");
  await p.getByRole("button", { name: "Revenir à tous les projets" }).click(); await p.waitForTimeout(400);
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
  verifier(await apercu.getByRole("button").count() <= 3 + 2 && hA < 420, `86 projets : l'aperçu reste compact, trois exemples au plus, « Voir » et la bulle de la source (${Math.round(hA)} px)`);
  const t0 = Date.now();
  await p.getByRole("button", { name: /^Voir les 86 projets aidés par l'État/ }).first().click();
  await p.getByTestId("compte-projets").waitFor({ timeout: 5000 });
  const ms = Date.now() - t0;
  verifier(ms < 2500 && await compte(p) === 86, `86 projets : la liste s'ouvre en ${ms} ms (moins de 2,5 s), compte 86`);
  await p.getByTestId("ouvrir-filtres").click(); await p.waitForTimeout(300);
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
