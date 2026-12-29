/* LES TRAVAUX DU SÉNAT ET LA FICHE D'UN SÉNATEUR (16/12/2026, conditions du porteur de 16 h 34).
 *
 * Les fichiers sont produits par la fonction de découpage réelle (tests/fixtures/senat-travaux.mjs) et SERVIS PAR
 * LE TEST : le conteneur ne joint pas data.senat.fr. Ce que le test prouve, sur un téléphone de 390 px :
 *  - les huit catégories, dans l'ordre fixe ; une catégorie n'est demandée qu'à son ouverture (condition 5) ;
 *  - « Source : Sénat — Licence Ouverte 2.0 » et la date de mise à jour du Sénat sur chaque écran (condition 1) ;
 *  - l'agenda se dit « agenda des prochaines semaines », ou indisponible quand il l'est (condition 7) ;
 *  - un auteur rattaché ouvre sa fiche, un auteur non rattaché est écrit sans lien (condition 2) ;
 *  - commission d'enquête : résumé du Sénat, lien vers le rapport, « composition non disponible » (conditions 3 et 6) ;
 *  - aucun compteur sur la fiche, ni présence, absence, patrimoine ou rang (invariants 3 et 8) ;
 *  - aucun titre n'est coupé sans « Lire tout », aucune cible tactile sous 44 px, aucun défilement horizontal ;
 *  - la photo vient du fichier du sénateur (Wikimedia Commons) avec son crédit ; aucune image de senat.fr.
 * Usage : node tests/senat-travaux-web.mjs http://localhost:8811 [dossier de captures] */
import { createRequire } from "node:module";
import { fichiers, LISTE, MAT, PHOTO, COURT } from "./fixtures/senat-travaux.mjs";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
let echecs = 0;
const ok = (c, m) => { console.log((c ? "ok    " : "ECHEC ") + m); if (!c) echecs++; };

const nav = await chromium.launch();
async function ouvrir(chemin, { agendaIndisponible = false, sansIndex = false, largeur = 390 } = {}) {
  const servis = fichiers({ agendaIndisponible });
  const ctx = await nav.newContext({ viewport: { width: largeur, height: 844 }, isMobile: largeur < 600, hasTouch: largeur < 600 });
  const page = await ctx.newPage();
  const demandes = [], images = [];
  page.on("request", r => { if (/\/senat\//.test(r.url())) demandes.push(r.url().split("/data/")[1]); if (r.resourceType() === "image") images.push(r.url()); });
  await page.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ tailleTexte: 16, espacement: 1.5, contraste: "normal", policeDyslexie: false, animationsReduites: true, modeDaltonien: false, masquerImages: false, themes: [], mode: "clair", prenom: "Test", prenomRepondu: true })));
  await page.route("**/data/senat/**", r => {
    const c = r.request().url().split("/data/")[1].split("?")[0];
    if (c === "senat/photos/" + MAT.a + ".json") return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(PHOTO) });
    if (sansIndex && c === "senat/travaux/index.json") return r.fulfill({ status: 404, body: "" });
    return servis[c] ? r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(servis[c]) }) : r.fulfill({ status: 404, body: "" });
  });
  await page.route("**/senateurs.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(LISTE) }));
  await page.goto(BASE + chemin, { waitUntil: "networkidle" });
  return { ctx, page, demandes, images };
}
/* Mesuré sur le rendu : la boîte du titre est plus petite que son texte (en hauteur sur plusieurs lignes, en largeur
   sur une seule, où le navigateur coupe par des points de suspension), et la carte n'offre pas
   « Lire tout ». Un titre introuvable compte comme coupé : le contrôle ne passe jamais faute de mesurer. */
const titresCoupes = page => page.evaluate(() => [...document.querySelectorAll('[data-testid="carte-travail"]')].filter(c => {
  const t = c.querySelector('[data-testid="titre-travail"]');
  if (!t) return true;
  return (t.scrollHeight > t.clientHeight + 2 || t.scrollWidth > t.clientWidth + 2) && !/Lire tout/.test(c.textContent);
}).length);
const ciblesPetites = page => page.evaluate(() => [...document.querySelectorAll('[role="button"],[role="link"],a,button,input')]
  .filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.height < 44 || r.width < 44); })
  .map(e => (e.getAttribute("aria-label") || e.textContent || "").slice(0, 40)));
const debordeH = page => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);

/* ───── 1. L'écran « Travaux du Sénat » ───── */
{
  const { ctx, page, demandes, images } = await ouvrir("/senat-travaux");
  await page.getByTestId("categories-senat").waitFor({ timeout: 20000 });
  await page.getByTestId("carte-travail").first().waitFor({ timeout: 15000 });
  const puces = (await page.getByTestId("categories-senat").getByRole("button").allInnerTexts()).map(t => t.trim());
  ok(JSON.stringify(puces) === JSON.stringify(["Séances publiques", "Textes et propositions de loi", "Rapports", "Auditions", "Commissions d'enquête", "Questions", "Ordre du jour", "Travaux en commission"]),
    "les huit catégories, dans l'ordre fixe : " + puces.join(" | "));
  ok(!demandes.some(d => /questions-|rapports-|enquetes|seances|senateurs\//.test(d)), "à l'ouverture, seuls l'index et la catégorie ouverte sont demandés : " + demandes.join(", "));
  ok(demandes.includes("senat/travaux/textes-2026.json") && !demandes.includes("senat/travaux/textes-2025.json"), "les textes : l'année la plus récente seulement, l'autre à la demande");
  const src = await page.getByTestId("source-senat").innerText();
  ok(/^Source : Sénat — Licence Ouverte 2\.0 · mise à jour par le Sénat le .*2026\.$/.test(src), "la source et la date de mise à jour du Sénat sont écrites : " + src);
  const datesTextes = await page.getByTestId("carte-travail").evaluateAll(cs => cs.map(c => c.getAttribute("data-date")));
  ok(datesTextes.length > 2 && datesTextes.every((d, i) => !i || datesTextes[i - 1] >= d), "les travaux publiés : du plus récent au plus ancien");
  ok(await titresCoupes(page) === 0, "aucun titre n'est coupé sans « Lire tout »");
  const court = page.getByTestId("carte-travail").filter({ hasText: COURT });
  ok(await court.count() === 1 && !/Lire tout/.test(await court.innerText()), "un titre court s'affiche en entier, sans « Lire tout »");
  ok(await page.getByTestId("carte-travail").filter({ hasText: "Lire tout" }).count() >= 1, "un titre long porte « Lire tout »");
  ok(!(await debordeH(page)), "aucun défilement horizontal de la page");
  const petites = await ciblesPetites(page);
  ok(petites.length === 0, "aucune cible tactile sous 44 px : " + petites.join(" / "));
  if (CAP) await page.screenshot({ path: `${CAP}/senat-travaux-textes.png`, fullPage: true });

  /* COMPACT (porteur, 16/12/2026) : moins de 200 px entre le haut du contenu de l'écran et la première carte, mesurés
     sous la date de publication commune à tous les écrans (du titre de l'écran au haut de la première carte). */
  const hauteurAvant = await page.evaluate(() => {
    const h1 = document.querySelector('[data-testid="titre-senat-travaux"]');
    const c = document.querySelector('[data-testid="carte-travail"]');
    return h1 && c ? Math.round(c.getBoundingClientRect().top - h1.getBoundingClientRect().top) : 9999;
  });
  ok(hauteurAvant < 200, `moins de 200 px du titre à la première carte (${hauteurAvant} px)`);
  const depuisHaut = await page.evaluate(() => Math.round(document.querySelector('[data-testid="carte-travail"]').getBoundingClientRect().top));
  console.log(`info  haut de la première carte à ${depuisHaut} px du haut de la fenêtre (barre de navigation et date de publication comprises)`);
  ok(/\b2026\b/.test(await page.getByTestId("ouvrir-filtres").innerText()), "le bouton des filtres dit la période affichée");
  ok(await page.getByTestId("filtres-actifs").count() === 0, "aucune rangée de filtres actifs quand aucun filtre n'est choisi");

  /* Filtres : recherche, puis la feuille (thème, période, sénateur). */
  const filtres = async () => { await page.getByTestId("ouvrir-filtres").click(); await page.getByTestId("feuille-filtres").waitFor(); };
  const fermer = async () => { await page.getByTestId("voir-resultats").click(); await page.waitForTimeout(500); };
  /* 27/12/2026 : dix entrées à la fois ; on déplie tout pour compter. */
  const compter = async () => { const v = page.getByTestId("voir-plus-senat"); while (await v.count()) { await v.click(); await page.waitForTimeout(80); } return page.getByTestId("carte-travail").count(); };
  ok(await page.getByTestId("carte-travail").count() === 10, "dix entrées d'abord");
  const avant = await compter();
  await page.getByTestId("recherche-senat").fill("eau potable");
  await page.waitForTimeout(300);
  ok(await page.getByTestId("carte-travail").count() === 1, "la recherche réduit la liste au titre cherché");
  await page.getByTestId("recherche-senat").fill("");
  await filtres();
  await page.waitForTimeout(700);
  if (CAP) await page.screenshot({ path: `${CAP}/senat-travaux-filtres.png` });
  await page.getByRole("button", { name: "Thème Environnement" }).click();
  await fermer();
  const apresTheme = await compter();
  ok(apresTheme > 0 && apresTheme < avant, `le filtre de thème réduit la liste (${avant} -> ${apresTheme})`);
  ok(/Environnement/.test(await page.getByTestId("filtres-actifs").innerText()), "le thème choisi revient en puce amovible");
  await page.getByRole("button", { name: "Retirer le thème Environnement" }).click();
  await page.waitForTimeout(300);
  ok(await compter() === avant, "retirer la puce rend toute la liste");
  await filtres();
  await page.getByTestId("filtre-senateur").fill("Lamb");
  await page.getByRole("button", { name: "Filtrer sur Claire Lambert" }).click();
  await fermer();
  const lambert = await compter();
  ok(lambert > 0 && lambert < avant, `le filtre par sénateur réduit la liste (${lambert})`);
  ok(/· 1$/.test((await page.getByTestId("ouvrir-filtres").innerText()).trim()), "le bouton dit qu'un filtre de plus est actif");
  await page.getByTestId("filtres-actifs").getByRole("button", { name: "Retirer le filtre sur le sénateur" }).click();
  await filtres();
  await page.getByRole("button", { name: "Période : 2025" }).click();
  await fermer();
  await page.waitForTimeout(500);
  ok(demandes.includes("senat/travaux/textes-2025.json"), "l'année 2025 n'est demandée qu'au choix de la période");
  await filtres();
  await page.getByRole("button", { name: "Période : 2026" }).click();
  await fermer();

  /* La fiche détaillée d'un texte : auteurs rattachés (liens) et non rattachés (sans lien), source. */
  await page.getByTestId("carte-travail").filter({ hasText: COURT }).getByRole("link").first().click();
  const detail = page.getByTestId("detail-travail");
  await detail.waitFor({ timeout: 5000 });
  ok(await detail.getByRole("link", { name: "Fiche de Claire Lambert dans Repère" }).count() === 1, "un auteur rattaché ouvre sa fiche");
  ok(await detail.getByText("Jean Dupont").count() === 1 && await detail.getByRole("link", { name: /Jean Dupont/ }).count() === 0, "un auteur non rattaché est écrit tel que publié, sans lien");
  ok(/Licence Ouverte 2\.0/.test(await detail.getByTestId("source-senat-detail").innerText()), "la fiche détaillée porte sa source");
  await page.waitForTimeout(700);
  if (CAP) await page.screenshot({ path: `${CAP}/senat-travaux-detail.png` });
  await page.getByRole("button", { name: "Fermer la fiche" }).click();

  /* Commission d'enquête : résumé, lien vers le rapport, composition non disponible. */
  await page.getByTestId("cat-enquetes").click();
  /* 25/12/2026 : deux documents du même rapport, UNE carte ; la date est celle du dépôt, jamais celle d'une « ouverture ». */
  const dossier = page.getByTestId("carte-dossier"); await dossier.waitFor();
  const td = await dossier.innerText();
  ok(await dossier.count() === 1 && td.split("L'eau de laboratoire").length === 2, "un même rapport en deux documents : une seule carte, le titre une fois");
  ok(/Commission d'enquête : Laboratoire · rapport déposé le 7 septembre 2026/.test(td) && !/ouverte/.test(td), "la carte dit la commission et la date de dépôt : " + td.split("\n")[0]);
  ok(JSON.stringify((await page.getByTestId("document-dossier").allInnerTexts()).map(t => t.split("\n")[0].replace(/[\uE000-\uF8FF]/g, "").trim())) === JSON.stringify(["Rapport et annexes", "Comptes rendus"]), "ses documents, le rapport d'abord");
  ok(/Commission d'enquête · rapport déposé le 8 juillet 2026/.test(await page.getByTestId("carte-travail").first().innerText()), "un rapport seul dit aussi que sa date est celle du dépôt");
  if (CAP) await page.screenshot({ path: `${CAP}/senat-dossier.png` });
  await page.getByTestId("document-dossier").nth(1).click(); await detail.waitFor();
  ok(/mieux la protéger - Comptes rendus/.test(await detail.innerText()) && /Date de dépôt/.test(await detail.innerText()), "un document ouvre sa fiche, qui rappelle son dossier");
  await page.getByRole("button", { name: "Fermer la fiche" }).click();
  await page.getByTestId("carte-travail").first().waitFor();
  await page.getByTestId("carte-travail").first().getByRole("link").first().click();
  await detail.waitFor();
  ok(await detail.getByText("Résumé publié par le Sénat").count() === 1, "commission d'enquête : le résumé publié par le Sénat est proposé");
  ok(await detail.getByRole("link", { name: /Lire le rapport et ses comptes rendus/ }).count() === 1, "commission d'enquête : lien vers le rapport");
  ok(/non disponible dans les données actuelles/.test(await detail.getByTestId("composition-indisponible").innerText()), "commission d'enquête : la composition est dite non disponible, rien n'est déduit");
  await page.getByRole("button", { name: "Fermer la fiche" }).click();

  /* Questions : par mois. */
  await page.getByTestId("cat-questions").click();
  await page.getByTestId("carte-travail").first().waitFor();
  ok(demandes.includes("senat/travaux/questions-2026-12.json") && !demandes.includes("senat/travaux/questions-2026-11.json"), "les questions : le mois le plus récent seulement");
  ok(/décembre 2026/.test(await page.getByTestId("ouvrir-filtres").innerText()), "le bouton dit le mois affiché");
  await filtres();
  ok(await page.getByRole("button", { name: /Période : novembre 2026/ }).count() === 1, "les autres mois sont proposés par leur nom");
  await page.getByRole("button", { name: "Fermer les filtres" }).click();
  await page.waitForTimeout(500);

  /* Agenda : « agenda des prochaines semaines », sa licence telle qu'elle est. */
  await page.getByTestId("cat-auditions").click();
  await page.getByTestId("carte-travail").first().waitFor();
  const fen = await page.getByTestId("fenetre-agenda").innerText();
  ok(/^Agenda des prochaines semaines, du 17 décembre 2026 au 29 décembre 2026 : ce n'est pas un historique complet\.$/.test(fen), "l'agenda dit sa fenêtre (toutes catégories de l'agenda) : " + fen);
  ok(/licence non précisée par le Sénat pour ce flux/.test(await page.getByTestId("source-senat").innerText()), "la source de l'agenda dit que sa licence n'est pas précisée, sans l'inventer");
  await page.getByTestId("carte-travail").first().getByRole("link").first().click();
  await detail.waitFor();
  ok(await detail.getByText(/n'est pas publié en données ouvertes/).count() === 1 && await detail.getByText("Résumé publié par le Sénat").count() === 0, "audition : titre, date et lien, sans résumé ni recopie");
  await page.getByRole("button", { name: "Fermer la fiche" }).click();
  ok(!images.some(u => /senat\.fr/.test(u)), "aucune image de senat.fr");
  await ctx.close();
}

/* ───── 2. Agenda injoignable à la collecte, index absent ───── */
{
  const { ctx, page } = await ouvrir("/senat-travaux?cat=seances", { agendaIndisponible: true });
  await page.getByTestId("fenetre-agenda").waitFor({ timeout: 20000 });
  ok(/n'a pas pu être relevé/.test(await page.getByTestId("fenetre-agenda").innerText()), "agenda injoignable : l'écran le dit, au lieu d'une liste vide muette");
  await ctx.close();
}
{
  const { ctx, page } = await ouvrir("/senat-travaux", { sansIndex: true });
  await page.getByText("Les travaux du Sénat ne sont pas encore sur cet appareil.").waitFor({ timeout: 20000 });
  ok(await page.getByRole("link", { name: /senat\.fr/i }).count() >= 1, "sans index : une phrase vraie et un lien vers senat.fr (invariant 5)");
  await ctx.close();
}

/* ───── 3. La fiche d'un sénateur ───── */
{
  const { ctx, page, demandes, images } = await ouvrir("/senateur?m=" + MAT.a);
  await page.getByTestId("tete-senateur").waitFor({ timeout: 20000 });
  await page.getByTestId("faits-recents").waitFor({ timeout: 15000 });
  /* 25/12/2026 : quatre temps. Deux responsabilités visibles, les autres à un geste ; cinq faits datés, tous types mêlés. */
  /* 29/12/2026 (porteur, P3.9) : au téléphone, une phrase de synthèse, la liste entière à un geste. */
  ok(await page.getByTestId("responsabilite").count() === 0 && /^Siège dans 3 organismes du Sénat, dont la commission des finances\.$/i.test((await page.getByTestId("synthese-responsabilites").innerText().catch(() => "")).trim()), `téléphone : une phrase de synthèse, la liste repliée (« ${(await page.getByTestId("synthese-responsabilites").innerText().catch(() => "")).trim()} »)`);
  if (CAP) await page.screenshot({ path: `${CAP}/senateur-haut.png` });
  await page.getByTestId("autres-responsabilites").click();
  ok(await page.getByTestId("responsabilite").count() === 3 && /Commission permanente[\s\S]*Délégation[\s\S]*Mission/i.test(await page.getByTestId("appartenances").innerText()), "les autres se déplient, rangées par nature");
  /* 26/12/2026 (porteur) : trois à l'arrivée au téléphone, les suivants à un geste. */
  const cartesRecentes = page.getByTestId("faits-recents").locator('[data-testid="carte-travail"],[data-testid="carte-dossier"]');
  ok(await cartesRecentes.count() === 3, `trois faits récents à l'arrivée (${await cartesRecentes.count()})`);
  await page.getByTestId("recents-suite").click();
  const recents = await page.getByTestId("faits-recents").locator('[data-testid="carte-travail"],[data-testid="carte-dossier"]').evaluateAll(cs => cs.map(c => c.getAttribute("data-date").trim()));
  ok(recents.length === 5 && recents.every((d, i) => !i || recents[i - 1] >= d), "cinq faits récents, du plus récent au plus ancien : " + recents.join(", "));
  const types = new Set((await page.getByTestId("faits-recents").getByTestId("carte-travail").allInnerTexts()).map(t => t.split(" · ")[0].trim()));
  ok(types.size >= 1 && await page.getByTestId("voir-aussi").getByRole("link").count() >= 2, "des suites nommées au bas de la fiche");
  await page.getByRole("button", { name: /^Ses travaux par type/ }).click(); await page.getByTestId("travaux-textes").waitFor({ timeout: 5000 });
  const texte = await page.locator("body").innerText();
  ok(/Claire Lambert/.test(texte) && /Sénatrice · Essonne/.test(texte) && /Groupe : Groupe de laboratoire A/.test(texte) && /Sénatrice : participe au vote des lois/.test(texte), "nom, civilité, circonscription et groupe");
  ok(/Mandat en cours depuis le 2 octobre 2023/.test(texte), "début du mandat en cours");
  ok(/Commission des finances/.test(await page.getByTestId("appartenances").innerText()), "les organismes dont elle est membre");
  ok(/Photo : Photographe de laboratoire · CC BY-SA 4\.0 · Wikimedia Commons/.test(texte), "la photo libre porte son crédit (D27)");
  ok(images.some(u => /^data:image/.test(u)) || await page.locator('img[src^="data:image"]').count() >= 1, "la photo vient du fichier du sénateur");
  { const dit = await page.locator('[data-testid="tete-senateur"] [role="img"][aria-label^="Portrait"], [data-testid="tete-senateur"] img[alt^="Portrait"]').first().evaluate(e => e.getAttribute("aria-label") || e.getAttribute("alt")).catch(() => null);
    ok(/^Portrait d(e |')\S+ .+, sénat(eur|rice), \S+/.test(dit || ""), `le portrait se nomme : personne, fonction, circonscription (${dit})`); }
  ok(demandes.includes("senat/photos/" + MAT.a + ".json") && !demandes.some(d => /photos\.json$/.test(d)), "la fiche ne demande que SA photo, jamais un fichier de toutes les photos");
  ok(demandes.includes("senat/senateurs/" + MAT.a + ".json") && !demandes.some(d => /senat\/senateurs\/(?!19591F)/.test(d)), "la fiche ne demande que son fichier");
  ok(/Texte · .* · (premier signataire|cosignataire)/.test(await page.getByTestId("travaux-textes").innerText()), "chaque texte dit s'il est premier signataire ou cosignataire");
  /* Aucun compteur : ni nombre de textes, de questions ou d'interventions, ni présence, absence, patrimoine, rang. */
  ok(!/\b\d+\s+(textes?|questions?|rapports?|interventions?|travaux|propositions?)\b/i.test(texte), "aucun compteur de travaux sur la fiche (invariants 3 et 8)");
  ok(!/présence|absence|patrimoine|classement|\brang\b|score/i.test(texte), "ni présence, ni absence, ni patrimoine, ni rang");
  ok(/^Voir plus$/.test((await page.getByTestId("travaux-textes").getByRole("button", { name: /Voir plus/ }).innerText()).trim()), "« Voir plus » ne dit pas combien il en reste");
  ok(/^Source : Sénat — Licence Ouverte 2\.0 · mise à jour par le Sénat le/.test(await page.getByTestId("source-senat").innerText()), "la fiche porte la source et la date de mise à jour du Sénat");
  ok(await page.getByTestId("fiche-officielle").getByText(/fiche officielle sur senat\.fr/).count() === 1, "le lien vers la fiche officielle sur senat.fr");
  ok(await titresCoupes(page) === 0, "fiche : aucun titre coupé sans « Lire tout »");
  ok(!(await debordeH(page)), "fiche : aucun défilement horizontal");
  const petites = await ciblesPetites(page);
  ok(petites.length === 0, "fiche : aucune cible tactile sous 44 px : " + petites.join(" / "));
  if (CAP) await page.screenshot({ path: `${CAP}/senateur-fiche.png`, fullPage: true });
  await ctx.close();
}
/* Ordinateur (25/12/2026) : les responsabilités en colonne, toutes visibles ; les filtres des travaux en colonne, sans feuille. */
{
  const { ctx, page } = await ouvrir("/senateur?m=" + MAT.a, { largeur: 1440 });
  await page.getByTestId("colonne-responsabilites").waitFor({ timeout: 20000 });
  const [c, f] = await Promise.all(["colonne-responsabilites", "faits-recents"].map(t => page.getByTestId(t).boundingBox()));
  ok(await page.getByTestId("responsabilite").count() === 3 && c.x > f.x + f.width - 5 && Math.abs(c.y - f.y) < 40, "1440 px : les responsabilités à droite des faits récents");
  if (CAP) await page.screenshot({ path: `${CAP}/senateur-pc.png` });
  await page.getByTestId("vers-travaux").click(); await page.getByTestId("filtres-colonne").waitFor({ timeout: 15000 }); await page.waitForTimeout(600);
  ok(await page.getByTestId("ouvrir-filtres").count() === 0 && await page.getByTestId("filtres-colonne").getByTestId("periodes-senat").count() === 1, "1440 px : les filtres en colonne, pas de feuille à ouvrir");
  const [k, l] = await Promise.all(["filtres-colonne", "liste-travaux"].map(t => page.getByTestId(t).boundingBox()));
  ok(l.x > k.x + k.width - 1, "1440 px : la liste à droite des filtres");
  if (CAP) await page.screenshot({ path: `${CAP}/senat-travaux-pc.png` });
  await ctx.close();
}
{
  const { ctx, page } = await ouvrir("/senateur?m=" + MAT.c);
  await page.getByTestId("tete-senateur").waitFor({ timeout: 20000 });
  ok(await page.locator('img[src^="data:image"]').count() === 0 && /LP/.test(await page.getByTestId("tete-senateur").innerText()), "sans photo libre : les initiales");
  await ctx.close();
}

/* ───── 4. Le parcours : Parlement -> Sénat -> une carte -> sa fiche -> tous les travaux ───── */
{
  const { ctx, page } = await ouvrir("/scrutins");
  await page.getByRole("tab", { name: "Sénat" }).click();
  await page.getByTestId("vers-travaux-senat").waitFor({ timeout: 20000 });
  await page.getByRole("link", { name: /^Claire Lambert, .*Ouvrir sa fiche/ }).click();
  await page.getByTestId("tete-senateur").waitFor({ timeout: 20000 });
  ok(/\/senateur/.test(page.url()), "toucher une carte de sénateur ouvre sa fiche dans Repère");
  if (CAP) await page.screenshot({ path: `${CAP}/senat-parcours-fiche.png` });
  await page.getByTestId("vers-travaux").click();
  await page.getByTestId("categories-senat").waitFor({ timeout: 20000 });
  ok(/Claire Lambert/.test(await page.getByTestId("filtres-actifs").innerText()), "« Tous les travaux du Sénat » s'ouvre filtré sur ce sénateur");
  await ctx.close();
}

await nav.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nTout est vert.");
process.exit(echecs ? 1 : 0);
