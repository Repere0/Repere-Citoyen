/* LE PARCOURS DE LA TRANCHE VERTICALE, MESURE DANS UN NAVIGATEUR — 29/09/2026.
 *
 * Sur l'export web de l'application mobile (meme code React Native, rendu par
 * react-native-web), a trois largeurs de telephone : 360, 390, 430 px.
 * Ce n'est pas un telephone : ni VoiceOver, ni TalkBack, ni le clavier natif
 * ne sont eprouves ici. Ce que ce controle mesure vraiment :
 *   1. le parcours accueil -> recherche -> commune -> retour aboutit ;
 *   2. aucune adresse demandee ne porte un code de commune (invariant 2) ;
 *   3. aucun debordement horizontal ;
 *   4. toute cible tactile fait au moins 44 px de haut ;
 *   5. chaque bouton et lien a un nom accessible ;
 *   5b. aucun mot de MOTS_A_ACCENTS n'est affiche sans ses accents ;
 *   6. l'ecran de commune affiche un maire, une source datee et une phrase
 *      pour chaque absence — jamais une carte vide.
 *
 * Usage :
 *   EXPO_PUBLIC_REPERE_DONNEES=/data npx expo export --platform web --output-dir dist-web
 *   cp -r ../../data dist-web/data
 *   node ../../scripts/serveur-statique.mjs dist-web 8811 &
 *   node tests/parcours-web.mjs http://localhost:8811 [dossier-captures]
 */
import { passerBienvenue } from "./_premier-lancement.mjs";
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";

/* Playwright : celui de l'application si elle l'a (CI mobile), sinon celui de
   mono/ (poste de developpement ou il est deja installe par pnpm). */
let chromium;
for (const racine of ["../package.json", "../../../package.json"]) {
  try { ({ chromium } = createRequire(path.resolve(import.meta.dirname, racine))("playwright")); break; } catch { /* suivant */ }
}
if (!chromium) { console.error("playwright introuvable"); process.exit(2); }
const { adresseFautive, MOTS_A_ACCENTS } = await import("../../../packages/data-utils/src/invariants.js");

const BASE = process.argv[2] || "http://localhost:8811";
const CAPTURES = process.argv[3] || null;
if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });
const COMMUNE = { saisie: "meaux", nom: "Meaux" };
/* Le nom du maire, lu dans les donnees servies (jamais recopie ici). */
const MAIRE = await (async () => {
  try { const r = await fetch(BASE + "/data/departments/77.json"); const j = await r.json(); return j.communes["77284"].maire.nom.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  catch { return "Maire introuvable dans les données servies"; }
})();
/* Le calendrier attendu, recalcule par le socle sur les fichiers servis (07/10/2026) :
   « a venir » vient de deriverAujourdhui lui-meme, jamais d'une regle recopiee ici. */
const CAL = await (async () => {
  const { regrouperParJour, ageReleve, AGE_RELEVE_NORMAL } = await import("../../../packages/core/src/calendrier.js");
  const { jourParis, deriverAujourdhui } = await import("../../../packages/core/src/aujourdhui.js");
  const lire = async f => { try { const r = await fetch(BASE + "/data/" + f); return r.ok ? await r.json() : null; } catch { return null; } };
  const cal = await lire("calendrier-senat.json"), agendaAN = await lire("agenda-an.json");
  const vieux = [];
  for (const [de, j] of [["du Sénat", cal], ["de l'Assemblée nationale", agendaAN]]) {
    const age = j && j.source ? ageReleve(j.source.releve_le) : null;
    if (age !== null && age > AGE_RELEVE_NORMAL) vieux.push({ de, age });
  }
  const { aVenir } = deriverAujourdhui({ fiche: { nom: "x", circo: null }, commune: "00000", dep: "77", index: { agregats: [], sources: {} },
    projets: null, cat: null, pos: null, deputes: null, cal, agendaAN, evenements: null, maintenant: new Date() });
  const limite = jourParis(new Date(Date.now() + 14 * 864e5));
  let proches = aVenir.filter(e => e.debut.slice(0, 10) < limite);
  if (!proches.length) proches = aVenir.slice(0, 5);
  return { lignes: regrouperParJour(proches).length, vieux };
})();
/* Les elus du canton de Meaux, lus dans les donnees servies (07/10/2026). */
/* 01/12/2026 : les noms s'affichent en casse d'usage (nomPropre du socle, décision n° 4 du porteur). */
const { nomPropre: nomPropreSocle } = await import("../../../packages/core/src/langue.js");
const ELUS_CANTON = await (async () => {
  try { const r = await fetch(BASE + "/data/departments/77.json"); const j = await r.json(); const f = j.communes["77284"]; return (j.conseil_departemental || []).filter(e => (f.canton || []).includes(e.canton)).map(e => nomPropreSocle(e.nom)); }
  catch { return []; }
})();
/* La semaine au Parlement attendue, calculee par le socle sur les fichiers servis
   (07/10/2026). Un fichier absent n'est pas compte, comme dans l'application. */
const { semaineParlement, jourParis } = await import("../../../packages/core/src/aujourdhui.js");
const servi = async f => { try { const r = await fetch(BASE + "/data/" + f); return r.ok ? await r.json() : null; } catch { return null; } };
const SEMAINE = semaineParlement({ agendaAN: await servi("agenda-an.json"), cal: await servi("calendrier-senat.json"), maintenant: new Date() });
const lireSemaine = page => page.evaluate(() => {
  /* La carte visible : un écran caché de la pile peut en garder un exemplaire monté. */
  const c = [...document.querySelectorAll('[data-testid="semaine-parlement"]')].find(e => e.offsetParent);
  if (!c) return null;
  const reps = [...document.querySelectorAll('[data-testid="reponse"]')].filter(e => e.offsetParent);
  const ordre = { haut: Math.round(c.getBoundingClientRect().top), basReponses: reps.map(e => Math.round(e.getBoundingClientRect().bottom)) };
  return {
    sous: reps.length > 0 && ordre.basReponses.every(b => b <= ordre.haut), ordre,
    jours: [...c.querySelectorAll('[data-testid="semaine-jour"]')].map(e => e.getAttribute("aria-label")),
    votes: c.querySelectorAll('[data-testid="semaine-vote"]').length,
    texte: c.innerText,
  };
});
let echecs = 0;
/* 07/10/2026 : sur GitHub, chaque echec devient une annotation du run - le
   journal complet n'est lisible ni depuis le conteneur de travail ni depuis un
   telephone (meme principe que banc() dans outils/pipeline.sh). */
const verifier = (ok, texte) => {
  console.log((ok ? "ok   " : "ECHEC") + " " + texte);
  if (!ok) { echecs++; if (process.env.GITHUB_ACTIONS) console.log("::error title=parcours mobile::" + String(texte).replace(/\r?\n/g, " ").slice(0, 900)); }
};

const navigateur = await chromium.launch();
/* GARDE-TEMPS — 08/10/2026. Le 07/10, la CI mobile de #94 a tourne 24 minutes
   sans un seul echec, puis a ete coupee par la limite du travail (25 min) : rien
   ne disait ou elle s'etait arretee. Un parcours normal dure 3 a 5 minutes. Passe
   ce delai, le parcours s'arrete de lui-meme et NOMME le dernier controle passe,
   en annotation lisible sans les journaux. */
const LIMITE_MS = Number(process.env.REPERE_PARCOURS_LIMITE_MS || 12 * 60e3);
let dernierControle = "(aucun controle encore)";
const ecrire = console.log;
console.log = (...a) => { dernierControle = a.join(" ").slice(0, 200); ecrire(...a); };
setTimeout(() => {
  const msg = `parcours bloque depuis ${Math.round(LIMITE_MS / 1000)} s ; dernier controle passe : ${dernierControle}`;
  ecrire(process.env.GITHUB_ACTIONS ? `::error title=parcours mobile::${msg}` : "ECHEC " + msg);
  process.exit(3);
}, LIMITE_MS).unref();
/* Le champ « Où habitez-vous » n'apparait qu'après « Chercher une commune » (accueil).
   On ouvre la recherche si le champ manque, puis on saisit. Aucune modification du
   composant ni du défilement : seul le parcours de test change. */
async function ouvrirRecherche(page) {
  if (!(await page.getByLabel(/Où habitez-vous/).isVisible())) {
    await page.getByRole("button", { name: "Chercher une commune" }).first().click();
  }
}

async function chercher(page, texte) {
  await ouvrirRecherche(page);
  await page.getByLabel(/Où habitez-vous/).fill(texte);
}

for (const largeur of [360, 390, 430]) {
  const page = await navigateur.newPage({ viewport: { width: largeur, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const demandees = [];
  page.on("request", r => demandees.push(r.url()));
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page);

  /* 28/11/2026 (porteur, hotfix H2) : premier lancement sans profil -> l'accueil EST l'onboarding. Pas de barrière,
     l'accroche A, et rien n'est gardé sur l'appareil tant que le lecteur n'a rien choisi. Le prénom, facultatif, se
     donne à la demande (onboarding-web.mjs le vérifie). */
  await page.getByTestId("accroche").waitFor({ timeout: 10000 });
  verifier(!(await page.getByTestId("barriere-bienvenue").isVisible().catch(() => false)), "premier lancement : pas de barrière, l'accueil d'abord");
  /* 26/12/2026 (ADR 0042) : l'accueil d'abord ; rien n'est gardé sur l'appareil. */
  verifier((await page.getByTestId("accroche").innerText()).trim() === "Où habitez-vous ?", "accueil : « Où habitez-vous ? »");
  verifier(await page.evaluate(() => localStorage.getItem("repere.profil") === null && localStorage.getItem("repere.departement") === null), "premier lancement : rien n'est gardé sur l'appareil");

  await chercher(page, COMMUNE.saisie);
  const resultat = page.getByRole("button", { name: new RegExp("^" + COMMUNE.nom + ",") }).first();
  await resultat.waitFor({ timeout: 10000 });
  if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, `accueil-${largeur}.png`), fullPage: true });
  await resultat.click();

  await page.getByText("Aller plus loin").first().waitFor({ timeout: 15000 });
  await page.waitForLoadState("networkidle");
  /* Le ScrollView de React Native defile a l'interieur de la page : une capture
     « pleine page » n'en montrerait que le haut. On le fait defiler. */
  if (CAPTURES) {
    for (let i = 0; i < 6; i++) {
      await page.screenshot({ path: path.join(CAPTURES, `chez-vous-${largeur}-${i}.png`) });
      const fini = await page.evaluate(() => {
        const el = [...document.querySelectorAll("div")].filter(e => e.scrollHeight > e.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(e).overflowY))
          .sort((x, y) => y.scrollHeight - x.scrollHeight)[0];
        if (!el) return true;
        const avant = el.scrollTop; el.scrollTop += el.clientHeight - 120; return el.scrollTop === avant;
      });
      if (fini) break;
      await page.waitForTimeout(150);
    }
  }

  /* Mesure d'un ecran : debordement, cibles, noms accessibles, texte (avec et
     sans capitales de style). Appliquee a l'accueil ET aux trois ecrans de
     detail depuis la refonte du 30/09/2026. */
  const mesurer = () => page.evaluate(() => {
    const d = document.documentElement;
    const cibles = [...document.querySelectorAll('[role="button"],[role="link"],button,a,input')]
      .filter(e => e.offsetParent !== null);
    return {
      deborde: d.scrollWidth > d.clientWidth + 1,
      petites: cibles.map(e => ({ t: (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 40), h: e.getBoundingClientRect().height }))
        .filter(c => c.h < 44),
      sansNom: cibles.filter(e => !(e.getAttribute("aria-label") || e.textContent || "").trim()).length,
      texte: document.body.innerText,
      etiquettes: [...document.querySelectorAll("[aria-label]")].map(e => e.getAttribute("aria-label")).join(" | "),
      /* CONTRASTE AA MESURE SUR LE RENDU (spike du 30/09/2026) : chaque texte
         visible contre le premier fond opaque de ses parents. 4,5:1, ou 3:1 pour
         le grand texte (24 px, ou 18,66 px gras). Il a trouve, au premier tour,
         les libelles d'echelon de la chaine : l'intercommunalite a 3,21:1. */
      contrastes: (() => {
        const rgb = x => (x.match(/[\d.]+/g) || []).map(Number);
        const lum = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
          .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
        const fond = e => { for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length >= 3 && (c.length < 4 || c[3] > 0.5)) return c; } return [255, 255, 255]; };
        const out = new Set();
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n; (n = w.nextNode());) {
          const t = n.textContent.trim(), e = n.parentElement;
          if (!t || !e || e.offsetParent === null) continue;
          const st = getComputedStyle(e), c = rgb(st.color);
          if (c.length >= 4 && c[3] < 1) continue;
          const [a, b] = [lum(c), lum(fond(e))].sort((x, y) => y - x);
          const r = (a + 0.05) / (b + 0.05), px = parseFloat(st.fontSize);
          const seuil = px >= 24 || (Number(st.fontWeight) >= 700 && px >= 18.66) ? 3 : 4.5;
          if (r < seuil) out.add(`${r.toFixed(2)}:1 « ${t.slice(0, 30)} »`);
        }
        return [...out];
      })(),
      /* Le texte SANS les capitales de style : sous textTransform, « DEPUTE »
         echappait a la recherche de « depute » (29/09/2026). */
      brut: (() => {
        const st = document.createElement("style");
        st.textContent = "*{text-transform:none!important}";
        document.head.appendChild(st);
        const t = document.body.innerText;
        st.remove();
        return t;
      })(),
    };
  });
  const communs = (m, ecran) => {
    verifier(!m.deborde, `${largeur}px · ${ecran} : aucun débordement horizontal`);
    verifier(m.petites.length === 0, `${largeur}px · ${ecran} : cibles tactiles >= 44 px ${JSON.stringify(m.petites)}`);
    verifier(m.sansNom === 0, `${largeur}px · ${ecran} : chaque contrôle a un nom accessible (${m.sansNom} sans nom)`);
    verifier(m.contrastes.length === 0, `${largeur}px · ${ecran} : tout texte visible atteint le contraste AA ${JSON.stringify(m.contrastes)}`);
    const sansAccents = MOTS_A_ACCENTS.filter(x => new RegExp("(^|[^\\p{L}])" + x + "($|[^\\p{L}])", "u").test(m.brut));
    verifier(sansAccents.length === 0, `${largeur}px · ${ecran} : aucun mot affiché sans ses accents ${JSON.stringify(sansAccents)}`);
  };

  /* L'ACCUEIL « AUJOURD'HUI » (« Chez vous » avant le 07/10/2026) : cinq questions, chacune avec sa source */
  const mesure = await mesurer();
  communs(mesure, "Aujourd'hui");
  /* 01/12/2026 : le nom en casse d'usage (« Copé » publié « COPE » : la source n'accentue pas, Repère n'invente pas
     d'accent), et sur l'accueil seulement dans « Vos décideurs » (les étapes du budget sont dans Finances). */
  const nomFamille = MAIRE.split(" ").pop().toLowerCase();
  verifier(new RegExp(nomFamille, "i").test(mesure.texte) && !new RegExp(MAIRE).test(mesure.texte), `${largeur}px : le maire est nommé, en casse d'usage (${MAIRE})`);
  /* 16/12/2026 (porteur, chantier 4.1) : l'en-tête de la commune porte la date en micro-badge « Mise à jour le 15 décembre 2026 », comme
     l'accueil (ADR 0026) ; le lecteur d'écran entend « Mise à jour de Repère le … ». La date reste
     dite : à l'oeil comme à l'oreille. */
  const badgeDate = await page.getByTestId("en-tete-commune").getByTestId("date-publication").first();
  const dateDite = /Publication Repère du \d/.test(mesure.texte)
    || (await badgeDate.count() && /^Mise à jour le \d/.test(await badgeDate.innerText()) && /^Mise à jour de Repère le \d/.test(await badgeDate.getAttribute("aria-label") || ""));
  verifier(!!dateDite, `${largeur}px : la date de la publication affichée est dite`);
  verifier((mesure.etiquettes.match(/D'où vient cette information/g) || []).length >= 3, `${largeur}px : chaque réponse de l'accueil porte sa source`);
  verifier(/a voté (pour|contre|l'abstention)/.test(mesure.texte) && /députés ayant pris part au vote/.test(mesure.etiquettes),
    `${largeur}px : le vote du député s'affiche, et sa répartition se lit aussi en phrase`);
  /* 28/11/2026 (porteur) : la phrase « En 2025, X a dépensé N € par habitant. » redisait le chiffre héros et le
     Repère du jour : retirée de l'ÉCRAN, gardée comme nom du titre de la carte pour le lecteur d'écran. */
  const texteHeros = await page.evaluate(() => { const c = [...document.querySelectorAll('[data-testid="reponse"]')].filter(e => e.offsetParent)[0]; return c ? c.innerText : ""; });
  verifier(texteHeros && !/a dépensé [\d\s\u202f\u00a0]+€ par habitant/.test(texteHeros), `${largeur}px : la carte héros n'affiche plus la phrase qui redit son chiffre`);
  verifier(/a dépensé [\d\s\u202f\u00a0]+€ par habitant/.test(mesure.etiquettes), `${largeur}px : le lecteur d'écran entend toujours l'argent de la commune en une phrase`);
  /* « Réponses d'abord » (30/09/2026) : une reponse, pas une rubrique ; jamais
     une donnee de presence, jamais « dernier ». */
  verifier(!/a participé|n'a pas participé|dernier vote/i.test(mesure.brut), `${largeur}px : aucune donnée de présence, aucun « dernier vote »`);
  /* Spike du 30/09/2026 : la source devient discrete, mais un calcul se dit
     calcul A L'OEIL (invariant 4), pas seulement dans la feuille. */
  verifier(/Calcul Repère/.test(mesure.texte), `${largeur}px : un chiffre calculé se dit calculé sans ouvrir la feuille`);
  /* 01/12/2026 (C8) : la carte « ce qui arrive » vit dans l'onglet « Le calendrier », éprouvée plus bas. */
  /* LA SEMAINE AU PARLEMENT (PR B, 07/10/2026) : sous les trois reponses, jamais
     parmi elles ; nationale, dite comme telle ; ce qu'elle compte est recalcule
     ici depuis les fichiers SERVIS, par la meme fonction du socle. */
  /* 01/12/2026 (porteur, accueil en 2 écrans) : la semaine au Parlement a quitté l'accueil (onglet « Le calendrier »).
     Garde : elle n'y revient pas. Ce qu'elle montrait reste éprouvé sur l'onglet par calendrier-themes-web.mjs. */
  verifier(!(await lireSemaine(page)), `${largeur}px · semaine : la carte n'est plus sur l'accueil`);
  const fautives = demandees.filter(u => adresseFautive(u));
  verifier(fautives.length === 0, `${largeur}px : aucune adresse ne porte un code de commune ${JSON.stringify(fautives)}`);
  verifier(!/77284/.test(page.url()), `${largeur}px : l'adresse de la page ne porte pas le code de la commune`);

  /* LA FEUILLE DE SOURCE (niveau 4) */
  await page.getByRole("button", { name: /D'où vient cette information/ }).first().click();
  await page.getByText("Comment Repère l'utilise").first().waitFor({ timeout: 5000 });
  const feuille = await page.evaluate(() => document.body.innerText);
  verifier(/Données publiées le \d/.test(feuille) && /↗/.test(feuille),
    `${largeur}px : une pastille ouvre la feuille de source : producteur, date, usage et lien vers la donnée originale`);
  verifier(/Traitées par Repère le \d/.test(feuille), `${largeur}px : la feuille distingue la date de la source de celle du traitement par Repère`);
  await page.getByRole("button", { name: "Fermer" }).first().click();
  await page.waitForTimeout(400);

  /* LES QUESTIONS SUIVANTES : trois depuis les reponses, deux depuis « Aller plus loin » */
  for (const [action, question, preuve] of [
    /* Phrase issue de rapports() de @repere/core (V50-A, 03/11/2026) : « X € de salaires ». */
    ["Où va cet argent ?", /Où va l'argent de Meaux/, /Sur 100 € dépensés : \d+ € de salaires/],
    /* 07/11/2026 : quand l'Assemblée publie le dossier, la frise « Les étapes de ce texte » répond à la place. */
    ["Comprendre ce vote", /Qu'a voté votre député/, /Le parcours d'une loi|Où en est ce texte|Les étapes de ce texte/],
    /* 09/11/2026 : ce que décide la commune est une grille (« Décide », puis un élément par case). */
    ["Qui décide", /Qui décide pour Meaux/, /Décide[\s\S]*La cantine/],
    /* L'écran du calendrier porte, depuis le canevas du 13/10/2026, le titre « Calendrier »
       et la phrase « Les séances annoncées… » : c'est elle qui répond à la question. */
    ["Le calendrier", /Les séances annoncées à l'Assemblée nationale/, /concernent tout le pays/],
    ["Sources", /Repère a traité ces fichiers/, /Repère a traité ces fichiers le \d.*Données publiées le \d.*Données relevées le \d/s],
  ]) {
    /* 11/11/2026 : « Qui décide » et « Le calendrier » sont des onglets ; leurs tuiles, qui les doublaient
       dans « Aller plus loin », sont retirées. Le geste du lecteur est l'onglet de la barre basse. */
    const onglet = action === "Qui décide" || action === "Le calendrier";
    /* 01/12/2026 (C10) : dans la barre, l'onglet s'appelle « Calendrier » ; l'écran garde « Le calendrier ». */
    /* 27/12/2026 : « Aller plus loin » est une ligne à ouvrir. */
    if (!onglet) { const v = page.locator('[aria-expanded="false"]').filter({ hasText: /^Aller plus loin/ }).filter({ visible: true }); if (await v.count()) { await v.first().click(); await page.waitForTimeout(400); } }
    await page.getByRole(onglet ? "tab" : "button", { name: action === "Le calendrier" ? "Calendrier" : action, exact: !onglet }).first().click();
    await page.getByText(question).first().waitFor({ timeout: 10000 });
    await page.waitForTimeout(800);
    const m = await mesurer();
    communs(m, action);
    if (action === "Le calendrier") {
      /* PAR JOURNEE (07/10/2026) : autant de lignes que de groupes calcules par le
         socle sur les fichiers servis, pour les deux prochaines semaines. */
      /* 13/11/2026 : la liste s'ouvre sur trois jours ; « Voir les N jours suivants » montre le reste. */
      const voirSuite = page.getByRole("button", { name: /^Voir les \d+ jours suivants$/ });
      if (await voirSuite.count()) { await voirSuite.first().click(); await page.waitForTimeout(400); }
      const lignes = await page.evaluate(() => document.querySelectorAll('[data-testid="cal-ligne"]').length);
      verifier(lignes === CAL.lignes, `${largeur}px · Le calendrier : une ligne par texte et par jour (${lignes} affichées, ${CAL.lignes} attendues)`);
      verifier(CAL.vieux.every(x => new RegExp("Agenda " + x.de + ", dernière mise à jour\\s*: .+ \\(il y a " + x.age + " jours\\)").test(m.brut)),
        `${largeur}px · Le calendrier : un relevé ancien le dit, avec sa date ${JSON.stringify(CAL.vieux)}`);
    }
    if (action === "Qui décide") {
      /* 15/12/2026 (V10.1 P1-3, accordéon) : sur téléphone, l'intercommunalité est repliée par défaut ; sa phrase sur les
         transports est dans le niveau déplié. Le lecteur l'ouvre d'un geste : le test fait ce geste, puis relit l'écran. */
      const interco = page.locator('[aria-label*="Intercommunalité"][aria-expanded="false"]').first();
      if (await interco.count()) { await interco.click(); await page.waitForTimeout(600); }
      const brut = (await mesurer()).brut;
      verifier(/Île-de-France Mobilités/.test(brut) && !/Décide : les transports/.test(brut), `${largeur}px · Qui décide : en Île-de-France, l'intercommunalité ne « décide » pas des transports`);
    }
    verifier(preuve.test(m.brut), `${largeur}px · ${action} : l'écran répond à sa question`);
    if (action === "Sources") verifier(/Licence : /.test(m.brut) && /Les noms des députés/.test(m.brut), `${largeur}px · Sources : chaque source dit sa licence, et la source des noms des députés est citée`);
    if (action === "Qui décide") verifier(ELUS_CANTON.length >= 2 && ELUS_CANTON.every(n => m.brut.includes(n)), `${largeur}px · Qui décide : tous les élus du canton sont nommés ${JSON.stringify(ELUS_CANTON)}`);
    if (action !== "Sources") verifier(/D'où vient cette information/.test(m.etiquettes) || /Le calendrier n'est arrivé/.test(m.texte), `${largeur}px · ${action} : la source est à portée de doigt`);
    if (/argent/.test(action)) {
      verifier(/Calculé par Repère · source/.test(m.texte), `${largeur}px · ${action} : les parts calculées se disent calculées`);
      /* 08/10/2026 (audit) : chaque carte de chiffres dit l'annee de ses comptes */
      /* 01/12/2026 (C11) : « Où vont 100 € dépensés » devient « Répartition » ; la moyenne par jour entre dans le détail du calcul. */
      const titres = (m.brut.match(/(Dépenses \d{4}|Répartition, comptes|Où vont 100 € dépensés|D'où vient l'argent|Sa dette|Chaque jour, en moyenne)[^\n]*/g) || []);
      verifier(titres.length > 0 && titres.every(t => /\d{4}/.test(t)), `${largeur}px · ${action} : chaque carte de chiffres porte l'année de ses comptes ${JSON.stringify(titres)}`);
      await page.getByRole("button", { name: /^Détail\. / }).first().click(); await page.waitForTimeout(400);
      await page.getByRole("button", { name: "Détails du calcul" }).first().click();
      await page.getByText(/ce n'est pas un chiffre publié/).first().waitFor({ timeout: 5000 });
      verifier(true, `${largeur}px · ${action} : le détail du calcul s'ouvre`);
    }
    /* Qui décide et Le calendrier sont des onglets (13/10/2026) : on y revient par la
       barre basse, pas par un bouton « Revenir ». Les autres écrans gardent le bouton. */
    /* 16/11/2026 (audit UI, vague 2) : « Où va cet argent ? » ouvre l'onglet Finances, plus un écran empilé. */
    if (action === "Qui décide" || action === "Le calendrier" || /argent/.test(action)) {
      await page.getByText("Aujourd'hui", { exact: true }).last().click();
    } else {
      await page.getByRole("button", { name: "Revenir à l'écran Aujourd'hui" }).last().click();
    }
    await page.getByText("Aller plus loin").first().waitFor({ timeout: 5000 });
  }

  await page.getByRole("button", { name: "Revenir à l'accueil" }).last().click();
  /* UN SEUL ACCUEIL DANS LA PILE APRES LE RETOUR (29/10/2026). Un router.replace("/")
     empilait un second accueil sous le premier : le retour arriere ramenait a un ecran
     identique. On COMPTE tous les accueils (cachés compris), pas seulement le visible :
     un accueil caché sous l'autre est justement le defaut. Le contrôle vient AVANT
     l'attente de l'accueil visible, pour que l'échec dise « deux accueils », pas « délai ». */
  await page.waitForTimeout(400);
  const accueils = await page.getByPlaceholder("Votre ville ou code postal").count();
  verifier(accueils === 1, `${largeur}px : un seul accueil après « Revenir à l'accueil » (trouvé : ${accueils})`);
  await page.getByText("Où habitez-vous ?").filter({ visible: true }).first().waitFor({ timeout: 5000 });
  verifier(true, `${largeur}px : retour à l'accueil`);
  await page.close();
}
/* UNE DETTE NULLE PUBLIEE SE DIT — 08/10/2026 (audit). Bassevelle (77024) publie
   un encours de dette nul : la carte disparaissait sans un mot. */
{
  const page = await navigateur.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await page.addInitScript(() => { if (!localStorage.getItem("repere.profil")) localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", niveauZoom: "tout", tailleTexte: 16, espacement: 1.5, contraste: "normal", policeDyslexie: false, animationsReduites: false, modeDaltonien: false, masquerImages: false })); });  /* V26 : profil deja repondu, l'accueil ne pose pas les 3 questions */
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page);
  await chercher(page, "bassevelle");
  await page.getByRole("button", { name: /^Bassevelle,/ }).first().click();
  await page.getByText("Aller plus loin").first().waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: "Où va cet argent ?", exact: true }).first().click();
  await page.getByText(/Où va l'argent de Bassevelle/).first().waitFor({ timeout: 10000 });
  /* 09/11/2026 (maquette Stitch) : la dette vit dans la vue « Recettes » du budget. */
  await page.getByRole("tab", { name: /^Recettes/ }).first().click();
  await page.waitForTimeout(800);
  const t = await page.evaluate(() => document.body.innerText);
  verifier(/publie un encours de dette nul pour Bassevelle en \d{4}, sur le budget principal : aucun emprunt n'y reste à rembourser/.test(t), "argent : une dette nulle publiée se dit, la carte ne disparaît pas");
  await page.close();
}
/* LE DICTIONNAIRE SE TROUVE DEPUIS « AUJOURD'HUI » (29/10/2026) : une entree dans
   « Aller plus loin ». Le contrôle ouvre l'écran, il ne se contente pas du libellé. */
{
  const page = await navigateur.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await page.addInitScript(() => { if (!localStorage.getItem("repere.profil")) localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", niveauZoom: "tout", tailleTexte: 16, espacement: 1.5, contraste: "normal", policeDyslexie: false, animationsReduites: false, modeDaltonien: false, masquerImages: false })); });  /* V26 : profil deja repondu, l'accueil ne pose pas les 3 questions */
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page);
  await chercher(page, "bassevelle");
  await page.getByRole("button", { name: /^Bassevelle,/ }).first().click();
  await page.getByText("Aller plus loin").first().waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: /^Aller plus loin/ }).first().click(); await page.waitForTimeout(400);
  await page.getByRole("button", { name: "Dictionnaire citoyen", exact: true }).first().click();
  /* 12/11/2026 : le quiz a son propre écran (/quiz) ; le dictionnaire ne montre que la liste des mots. */
  const champ = page.getByLabel("Rechercher un mot du dictionnaire").first();
  await champ.waitFor({ timeout: 8000 });
  verifier(await champ.isVisible(), "le dictionnaire s'ouvre depuis « Aujourd'hui » (Aller plus loin) : la liste des mots, sans quiz");
  await page.close();
}
/* HORS D'ILE-DE-FRANCE — 08/10/2026 : une commune d'ailleurs n'est jamais dite
   introuvable ; la phrase dit que la beta ne la couvre pas encore. */
{
  const page = await navigateur.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await page.addInitScript(() => { if (!localStorage.getItem("repere.profil")) localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", niveauZoom: "tout", tailleTexte: 16, espacement: 1.5, contraste: "normal", policeDyslexie: false, animationsReduites: false, modeDaltonien: false, masquerImages: false })); });  /* V26 : profil deja repondu, l'accueil ne pose pas les 3 questions */
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page);
  await chercher(page, "Lyon");
  await page.waitForTimeout(800);
  const t = await page.evaluate(() => document.body.innerText);
  verifier(/Aucune commune d'Île-de-France ne correspond à «\s?Lyon\s?»/.test(t) && /pas encore disponibles ici/.test(t) && !/Rien ne correspond/.test(t),
    "recherche : hors d'Île-de-France, la couverture de la bêta est dite, jamais une absence");
  await page.close();
}
/* LES PANNES PARTIELLES DISENT « PAS ARRIVE », JAMAIS « ABSENT » — audit de
   #45, 29/09/2026. Avant correction, un fichier de projets ou de votes coupe
   faisait afficher « Aucun projet ... n'est publie » : une phrase fausse. */
async function ouvrirAvecPanne(motif, onglet = null) {
  const page = await navigateur.newPage({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
  await page.addInitScript(() => { if (!localStorage.getItem("repere.profil")) localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", niveauZoom: "tout", tailleTexte: 16, espacement: 1.5, contraste: "normal", policeDyslexie: false, animationsReduites: false, modeDaltonien: false, masquerImages: false })); });  /* V26 : profil deja repondu, l'accueil ne pose pas les 3 questions */
  await page.route(motif, r => r.abort());
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page);
  await chercher(page, COMMUNE.saisie);
  await page.getByRole("button", { name: new RegExp("^" + COMMUNE.nom + ",") }).first().click();
  await page.waitForTimeout(1500);
  if (onglet) { await page.getByRole("tab", { name: new RegExp(onglet) }).first().click(); await page.waitForTimeout(1500); }
  await page.waitForLoadState("networkidle");
  const texte = await page.evaluate(() => document.body.textContent);
  await page.close();
  return texte;
}
{
  /* 01/12/2026 : le projet aidé a quitté l'accueil ; sa phrase d'absence se lit dans Finances. */
  const t = await ouvrirAvecPanne("**/data/projets/**", "Budget");
  verifier(/projets financés par l'État sont momentanément indisponibles/.test(t) && !/Aucun projet financé/.test(t),
    "panne des projets : « pas arrivés », jamais « aucun projet »");
  verifier(/Sur 100 € dépensés/.test(t), "panne des projets : le reste de l'écran s'affiche");
}
{
  const t = await ouvrirAvecPanne("**/data/scrutins/**");
  verifier(/votes de l'Assemblée nationale sont momentanément indisponibles/.test(t) && !/Aucun vote solennel/.test(t),
    "panne des votes : « pas arrivés », jamais « aucun vote »");
}
{
  const t = await ouvrirAvecPanne("**/data/departments/**");
  verifier(/n'a pas réussi à joindre le serveur/.test(t) && /Réessayer/.test(t),
    "panne du département : phrase d'échec et bouton Réessayer");
}

/* MOUVEMENT REDUIT (refonte du 30/09/2026) : quand le systeme demande moins
   d'animations, le montant s'affiche d'emblee a sa valeur finale. Mesure a
   100 ms, bien avant la fin d'une animation (520 ms). Et sans reduction, le
   compteur part bien de plus bas : preuve que le controle voit la difference. */
async function montantA100ms(reduit) {
  const ctx = await navigateur.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true, reducedMotion: reduit ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  await page.addInitScript(() => { if (!localStorage.getItem("repere.profil")) localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", niveauZoom: "tout", tailleTexte: 16, espacement: 1.5, contraste: "normal", policeDyslexie: false, animationsReduites: false, modeDaltonien: false, masquerImages: false })); });  /* V26 : profil deja repondu, l'accueil ne pose pas les 3 questions */
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page);
  await chercher(page, COMMUNE.saisie);
  await page.getByRole("button", { name: new RegExp("^" + COMMUNE.nom + ",") }).first().click();
  /* Depuis le spike du 30/09/2026, le compteur anime vit sur l'ecran « Où va l'argent ». */
  /* Premiere valeur affichee au montage du compteur, relevee par un observateur :
     mesurer 100 ms apres l'apparition ratait souvent l'animation (520 ms) sur le
     navigateur de la CI, qui la finissait avant la lecture. */
  await page.evaluate(() => {
    window.__premier = null;
    new MutationObserver(() => {
      /* 01/12/2026 (C11) : la moyenne par jour est entrée dans le détail du calcul ; le compteur mesuré est le chiffre héros. */
      const e = document.querySelector('[aria-label*="par habitant et par an"]');
      if (e && window.__premier === null) window.__premier = e.innerText.split("\n")[0];
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  });
  await page.getByRole("button", { name: "Où va cet argent ?" }).first().click();
  const cible = page.locator('[aria-label*="par habitant et par an"]').first();
  await cible.waitFor({ timeout: 15000 });
  await page.waitForTimeout(100);
  const r = await cible.evaluate(e => ({ final: e.getAttribute("aria-label"), vu: e.innerText }));
  const premier = await page.evaluate(() => window.__premier);
  await ctx.close();
  const chiffres = t => Number(String(t).replace(/[^\d]/g, "").slice(0, 12));
  /* Le libellé continue par « soit X € par mois » : seul le montant annuel est comparé. */
  return { final: chiffres(r.final.split("soit")[0]), vu: chiffres(r.vu.split("\n")[0]), premier: premier === null ? null : chiffres(premier) };
}
{
  const a = await montantA100ms(true);
  verifier(a.vu === a.final, `mouvement réduit : le montant est final d'emblée (${a.vu} / ${a.final})`);
  const b = await montantA100ms(false);
  verifier(b.premier !== null && b.premier < b.final, `sans réduction, le compteur se révèle (premier affiché ${b.premier} < ${b.final}) : le contrôle ci-dessus mesure bien quelque chose`);
}

/* SE SOUVENIR DE LA COMMUNE, SEULEMENT SI LE LECTEUR LE DEMANDE — D-M3,
   29/09/2026. Mesure sur la version web de l'application (sur telephone, le
   meme code ecrit un fichier du cache, voir lib/memoire.ts) :
   rien n'est garde avant la demande ; apres, une seule cle, deux codes
   publics ; la commune est proposee au retour ; « Oublier » efface tout ;
   et aucune requete ne porte jamais le code de la commune. */
{
  const ctx = await navigateur.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.addInitScript(() => { if (!localStorage.getItem("repere.profil")) localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", niveauZoom: "tout", tailleTexte: 16, espacement: 1.5, contraste: "normal", policeDyslexie: false, animationsReduites: false, modeDaltonien: false, masquerImages: false })); });  /* V26 : profil deja repondu, l'accueil ne pose pas les 3 questions */
  const demandees = [];
  page.on("request", r => demandees.push(r.url()));
  const stockage = () => page.evaluate(() => ({
    ls: Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])),
    ss: sessionStorage.length, cookies: document.cookie,
  }));
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page);
  await chercher(page, COMMUNE.saisie);
  await page.getByRole("button", { name: new RegExp("^" + COMMUNE.nom + ",") }).first().click();
  await page.getByText("Aller plus loin").first().waitFor({ timeout: 15000 });
  let st = await stockage();
  verifier(Object.keys(st.ls).filter(k => k !== "repere.profil").length === 0, "mémoire : la commune n'est pas gardée tant que le lecteur ne l'a pas demandée (le profil est à part, D45)" + JSON.stringify(st.ls));
  /* 01/12/2026 (C1) : la question « Retenir Meaux sur cet appareil ? » vient juste après le choix. */
  await page.getByRole("button", { name: "Oui, retenir Meaux" }).click();
  await page.getByText(/Meaux est retenue sur cet appareil/).waitFor({ timeout: 5000 });
  st = await stockage();
  verifier(st.ls["repere.departement"] === '{"d":"77","c":"77284"}' && Object.keys(st.ls).every(k => k === "repere.departement" || k === "repere.profil"),
    "mémoire : deux codes publics pour la commune, et seul « repere.profil » à côté (ADR 0006) " + JSON.stringify(st.ls));
  verifier(st.ss === 0 && st.cookies === "", "mémoire : ni sessionStorage, ni cookie");
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page);
  /* 02/12/2026 (onboarding en 3 étapes) : avec une commune gardée, l'application rouvre sur l'accueil (le tableau de
     bord) ; Meaux y est, à un geste. */
  await page.getByRole("button", { name: /^Voir ce qui se passe à Meaux/ }).first().click({ timeout: 15000 });
  await page.getByText("Aller plus loin").first().waitFor({ timeout: 15000 });
  verifier(/Meaux/.test(await page.locator("body").innerText()), "mémoire : l'accueil rouvre avec Meaux, à un geste");
  /* 01/12/2026 (C1) : « Oublier » vit dans Réglages. */
  await page.goto(BASE + "/reglages", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Oublier Meaux sur cet appareil/ }).click();
  await page.waitForTimeout(300);
  st = await stockage();
  verifier(Object.keys(st.ls).filter(k => k !== "repere.profil").length === 0, "mémoire : « Oublier » efface la commune " + JSON.stringify(st.ls));
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page);
  await ouvrirRecherche(page);
  await page.getByText("Où habitez-vous ?").first().waitFor({ timeout: 10000 });
  verifier(await page.getByText("Votre commune, sur cet appareil").count() === 0, "mémoire : oubliée, elle n'est plus proposée");
  /* Une valeur trafiquee n'est jamais affichee : elle est effacee. */
  await page.evaluate(() => localStorage.setItem("repere.departement", '{"d":"77","c":"<script>"}'));
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page);
  await ouvrirRecherche(page);
  await page.getByText("Où habitez-vous ?").first().waitFor({ timeout: 10000 });
  st = await stockage();
  verifier(Object.keys(st.ls).filter(k => k !== "repere.profil").length === 0 && await page.getByText("Votre commune, sur cet appareil").count() === 0,
    "mémoire : une valeur mal formée est effacée, jamais affichée");
  /* Un departement qui n'est pas celui de la commune (07/10/2026) : « 97 » pour
     97101 passait, parce que seuls les deux premiers chiffres etaient compares. */
  await page.evaluate(() => localStorage.setItem("repere.departement", '{"d":"97","c":"97101"}'));
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page);
  await ouvrirRecherche(page);
  await page.getByText("Où habitez-vous ?").first().waitFor({ timeout: 10000 });
  st = await stockage();
  verifier(Object.keys(st.ls).filter(k => k !== "repere.profil").length === 0 && await page.getByText("Votre commune, sur cet appareil").count() === 0,
    "mémoire : un département qui n'est pas celui de la commune (97 pour 97101) est effacé");
  const fautives = demandees.filter(u => adresseFautive(u) || /77284/.test(u));
  verifier(fautives.length === 0, "mémoire : aucune requête ne porte le code de la commune " + JSON.stringify(fautives));
  await ctx.close();
}

/* LA SEMAINE, CAS FABRIQUES — 07/10/2026. Un agenda de l'Assemblee construit a
   partir d'aujourd'hui (heure de Paris), le Senat coupe, un telephone regle en
   Guadeloupe. Ce que la carte doit dire : le texte du vote mot pour mot, le
   Senat manquant nomme, « agenda pas encore publié » au-dela du dernier jour
   publie (jamais « aucune séance »), l'heure de Paris dite. Puis les deux
   institutions coupees : la phrase d'absence. */
async function ouvrirSemaine({ agenda, senatCoupe, fuseau }) {
  /* 01/12/2026 (porteur, décision C8) : la carte vit dans l'onglet « Le calendrier », au téléphone. */
  const ctx = await navigateur.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce", ...(fuseau ? { timezoneId: fuseau } : {}) });
  await ctx.route("**/data/agenda-an.json", r => agenda ? r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(agenda) }) : r.abort());
  if (senatCoupe) await ctx.route("**/data/calendrier-senat.json", r => r.abort());
  const page = await ctx.newPage();
  await page.addInitScript(() => { if (!localStorage.getItem("repere.profil")) localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", niveauZoom: "tout", tailleTexte: 16, espacement: 1.5, contraste: "normal", policeDyslexie: false, animationsReduites: false, modeDaltonien: false, masquerImages: false })); });  /* V26 : profil deja repondu, l'accueil ne pose pas les 3 questions */
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page);
  await chercher(page, COMMUNE.saisie);
  await page.getByRole("button", { name: new RegExp("^" + COMMUNE.nom + ",") }).first().click();
  await page.getByText("Aller plus loin").first().waitFor({ timeout: 15000 });
  await page.getByRole("tab", { name: /Calendrier/ }).first().click();
  await page.locator('[data-testid="semaine-parlement"]:visible').first().waitFor({ timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(600);
  /* Sans aucun agenda arrivé, la carte s'efface : la phrase d'absence est celle de l'écran (une seule fois). */
  const vu = (await lireSemaine(page)) || { jours: [], votes: 0, texte: await page.evaluate(() => document.body.innerText) };
  const m = await page.evaluate(() => ({ deborde: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }));
  await ctx.close();
  return { ...vu, ...m };
}
/* 01/12/2026 (porteur, décision C8) : la carte de la semaine est revenue, dans l'onglet « Le calendrier ». */
{
  const J = k => jourParis(new Date(Date.now() + k * 864e5));
  const seance = (jour, heure, titre, description = null) => ({ debut: `${jour}T${heure}`, titre, description, categorie: "Séance publique" });
  const agenda = {
    source: { producteur: "Assemblée nationale", licence: "Licence ouverte", url: "https://www.assemblee-nationale.fr/dyn/agenda", releve_le: J(0) },
    evenements: [
      seance(J(1), "15:00", "Questions au Gouvernement", "Également à l'ordre du jour : Vote solennel sur le projet de loi témoin relatif aux essais ; Débat d'orientation"),
      seance(J(1), "17:00", "Vote solennel sur la proposition de loi A"),
      seance(J(2), "09:30", "Vote solennel sur la proposition de loi B"),
    ],
  };
  const vu = await ouvrirSemaine({ agenda, senatCoupe: true, fuseau: "America/Guadeloupe" });
  verifier(vu && /Vote solennel sur le projet de loi témoin relatif aux essais/.test(vu.texte), "semaine (cas fabriqué) : le vote solennel est cité mot pour mot");
  verifier(vu && vu.votes === 2 && /Et 1 autre vote solennel dans le calendrier/.test(vu.texte), "semaine (cas fabriqué) : deux votes montrés, le troisième compté, pas tu");
  verifier(vu && /Le calendrier du Sénat n'est pas arrivé\s: seules les séances de l'Assemblée nationale sont comptées/.test(vu.texte), "semaine (cas fabriqué) : le Sénat manquant est nommé");
  verifier(vu && vu.jours.length === 7 && vu.jours.slice(3).every(l => /agenda pas encore publié/.test(l)) && /aucune séance publique annoncée/.test(vu.jours[0]),
    "semaine (cas fabriqué) : au-delà du dernier jour publié, « agenda pas encore publié », jamais « aucune séance » " + JSON.stringify(vu && vu.jours));
  verifier(vu && /: 2 séances publiques/.test(vu.jours[1]) && /: 1 séance publique/.test(vu.jours[2]), "semaine (cas fabriqué) : les séances sont comptées par jour");
  verifier(vu && /à l'heure de Paris/.test(vu.texte), "semaine (cas fabriqué) : réglé hors de Paris, le téléphone dit que les heures sont celles de Paris");
  verifier(vu && !vu.deborde, "semaine (cas fabriqué) : aucun débordement horizontal");
  const coupe = await ouvrirSemaine({ agenda: null, senatCoupe: true });
  verifier(coupe && /Le calendrier du Parlement est momentanément indisponible/.test(coupe.texte) && coupe.jours.length === 0,
    "semaine (cas fabriqué) : les deux calendriers coupés, une phrase vraie, aucune semaine prétendue");
  const paris = await ouvrirSemaine({ agenda, senatCoupe: true, fuseau: "Europe/Paris" });
  verifier(paris && !/à l'heure de Paris/.test(paris.texte), "semaine (cas fabriqué) : à Paris, la précision d'heure n'encombre pas la carte");
}

/* RÉPONSES D'ABORD — 30/09/2026. A 390 x 844 (iPhone 12 a 16), les trois
   reponses de Meaux tiennent entieres dans le premier ecran, sans defiler.
   Mesure honnete des limites, ecrite dans docs/ux/reponses-dabord-2026.md :
   a 360 x 740, deux reponses seulement ; un intitule de projet tres long
   (Boulogne-Billancourt) repousse la troisieme de 36 px. */
{
  const HAUTEUR = Number(process.env.REPERE_HAUTEUR_PLI || 844);
  const page = await navigateur.newPage({ viewport: { width: 390, height: HAUTEUR }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await page.addInitScript(() => { if (!localStorage.getItem("repere.profil")) localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", niveauZoom: "tout", tailleTexte: 16, espacement: 1.5, contraste: "normal", policeDyslexie: false, animationsReduites: false, modeDaltonien: false, masquerImages: false })); });  /* V26 : profil deja repondu, l'accueil ne pose pas les 3 questions */
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page);
  await chercher(page, COMMUNE.saisie);
  await page.getByRole("button", { name: new RegExp("^" + COMMUNE.nom + ",") }).first().click();
  await page.getByText("Aller plus loin").first().waitFor({ timeout: 15000 });
  await page.waitForTimeout(600);
  const bas = await page.evaluate(() => [...document.querySelectorAll('[data-testid="reponse"]')].filter(e => e.offsetParent).map(e => Math.round(e.getBoundingClientRect().bottom)));
  /* VARIANTE A (porteur, 11/11/2026) : la règle de densité change. Avant : les trois réponses dans le
     premier écran. Maintenant : UNE réponse héros entière dans le premier écran, avec son bouton ; les
     deux autres se lisent en défilant. Trois réponses existent toujours. */
  /* 28/11/2026 (porteur, quick win C-7) : au moins 24 px de marge sous la réponse héros, pour qu'un petit écart
     (nom de commune plus long, police) ne la coupe pas. Elle finissait à 844 px pour un pli à 844. */
  const MARGE = 24;
  /* 01/12/2026 (porteur, accueil en 2 écrans) : le projet aidé est parti dans Finances ; deux réponses restent. */
  verifier(bas.length === 2 && bas[0] <= HAUTEUR - MARGE, `390 x ${HAUTEUR} : deux réponses, et la réponse héros finit ${MARGE} px au moins avant le bas de l'écran ${JSON.stringify(bas)}`);
  /* Le VRAI pli est le haut de la barre d'onglets (777 px à 390 x 844), pas le bas de l'écran : avant ce correctif, le
     bouton de la carte héros finissait vers 820 px, caché dessous. Ce contrôle garde le bouton visible pour Meaux. Depuis le retrait de la phrase
     redondante (28/11), un nom long sur deux lignes (Boulogne-Billancourt) laisse aussi 25 px (mesuré). */
  const pli = await page.evaluate(() => { const t = [...document.querySelectorAll('[role="tablist"], [role="tab"]')].map(e => e.getBoundingClientRect().top); return t.length ? Math.round(Math.min(...t)) : null; });
  const basBouton = await page.evaluate(() => { const c = [...document.querySelectorAll('[data-testid="reponse"]')].filter(e => e.offsetParent)[0]; return c ? Math.round(Math.max(...[...c.querySelectorAll('[role="button"]')].map(e => e.getBoundingClientRect().bottom))) : null; });
  verifier(pli !== null && basBouton !== null && basBouton <= pli - MARGE, `390 x ${HAUTEUR} : le bouton de la réponse héros finit ${MARGE} px au moins au-dessus de la barre d'onglets (bouton ${basBouton} px, barre ${pli} px ; 28/11 : 25 px mesurés pour Boulogne-Billancourt)`);
  await page.close();
}

/* INVARIANT 9 — FRAICHEUR (30/09/2026). Serveur injoignable apres une premiere
   lecture : la donnee gardee reste lisible, mais l'ecran ne pretend pas qu'elle
   est a jour. En ligne, aucun bandeau : rien a signaler. */
{
  const ctx = await navigateur.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.addInitScript(() => { if (!localStorage.getItem("repere.profil")) localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", niveauZoom: "tout", tailleTexte: 16, espacement: 1.5, contraste: "normal", policeDyslexie: false, animationsReduites: false, modeDaltonien: false, masquerImages: false })); });  /* V26 : profil deja repondu, l'accueil ne pose pas les 3 questions */
  const ouvrir = async () => {
    await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page);
    await chercher(page, COMMUNE.saisie);
    await page.getByRole("button", { name: new RegExp("^" + COMMUNE.nom + ",") }).first().click();
    await page.getByText("Aller plus loin").first().waitFor({ timeout: 15000 });
    await page.waitForTimeout(600);
    return { texte: await page.evaluate(() => document.body.innerText), bandeau: await page.getByTestId("fraicheur").count() };
  };
  const enLigne = await ouvrir();
  verifier(enLigne.bandeau === 0, "fraîcheur : en ligne, publication vérifiée, aucun bandeau");
  await ctx.route("**/data/**", r => r.abort("internetdisconnected"));
  const coupe = await ouvrir();
  verifier(coupe.bandeau === 1 && /n'a pas pu vérifier s'il existe une publication plus récente/.test(coupe.texte),
    "fraîcheur : serveur injoignable, l'écran dit que la publication n'a pas pu être vérifiée");
  /* 01/12/2026 : le maire s'affiche en casse d'usage ; la donnée gardée se reconnaît à son nom de famille. */
  verifier(new RegExp(MAIRE.split(" ").pop(), "i").test(coupe.texte), "fraîcheur : serveur injoignable, la donnée gardée reste lisible");
  verifier(!/Mis à jour/.test(coupe.texte), "fraîcheur : aucun « mis à jour » affiché quand rien n'a pu être vérifié");
  await ctx.close();
}


/* LA MASCOTTE REPÈRE (Codex, 07/12/2026 ; corrigée le 08/12/2026, décision du porteur). Contexte séparé : les
   explications publiées sont des DONNÉES D'ESSAI servies ici. Doctrine du vide (invariant 5) : sans explication
   VALIDÉE, aucune mascotte ; sur Finances, jamais (pas d'IA sur les budgets, porteur, 26/11/2026) ; vouvoiement. */
{
  const scrutins = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, "../../../data/scrutins.json"), "utf8")).scrutins || [];
  const valide = { valide: true, valide_le: "2026-12-08", modele: "ia:mistral-small-latest", resume: "ESSAI — Ce texte change une règle. Il a été adopté.",
    source: { producteur: "Assemblée nationale", url: "https://www.assemblee-nationale.fr/", releve_le: "2026-12-07" } };
  for (const [nom, publie] of [["sans explication validée", false], ["avec une explication validée", true]]) {
    const ctx = await navigateur.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    await ctx.addInitScript(() => {
      localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, animationsReduites: true, alertes: [] }));
      localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77284" }));
    });
    const resumes = {};
    if (publie) for (const sc of scrutins) { resumes["scrutin:" + sc.n] = valide; if (sc.dr) resumes[sc.dr] = valide; }
    else for (const sc of scrutins) resumes["scrutin:" + sc.n] = { ...valide, valide: false };
    await ctx.route("**/resumes-clairs.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ resumes }) }));
    const p = await ctx.newPage();
    await p.goto(BASE + "/vote", { waitUntil: "networkidle" }); await p.waitForTimeout(2500);
    const aDuVote = await p.getByText("Votre député", { exact: false }).count() > 0;
    const n = await p.getByTestId("mascotte-repere").count();
    if (!publie) verifier(n === 0, `mascotte ${nom} : absente de l'écran Vote (${n})`);
    else {
      verifier(aDuVote && n === 1, `mascotte ${nom} : présente sur l'écran Vote (${n}, écran du vote : ${aDuVote})`);
      if (n === 1) {
        await p.getByTestId("mascotte-repere").click(); await p.waitForTimeout(300);
        const t = await p.getByTestId("mascotte-message").innerText();
        verifier(/ESSAI — Ce texte change une règle/.test(t) && /Généré par IA \(Mistral\)/.test(t) && /Relu et validé par Repère/.test(t),
          "mascotte : le clic montre l'explication validée et ses deux mentions (IA, relecture)");
        verifier(!/\b(tu|te|t'|toi|ton|ta|tes)\b/i.test(t), "mascotte : vouvoiement (aucun tutoiement)");
      }
    }
    await p.goto(BASE + "/finances?detail=1", { waitUntil: "networkidle" }); await p.waitForTimeout(2000);
    verifier(await p.getByTestId("mascotte-repere").count() === 0, `mascotte ${nom} : jamais sur Finances`);
    await ctx.close();
  }
}

await navigateur.close();
if (CAPTURES) console.log("captures : " + fs.readdirSync(CAPTURES).filter(f => f.endsWith(".png")).join(", "));
console.log(echecs ? `${echecs} échec(s)` : "parcours complet, zéro échec");
process.exit(echecs ? 1 : 0);
