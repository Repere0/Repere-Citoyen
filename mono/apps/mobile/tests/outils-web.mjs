// Le Hub des outils citoyens (27/11/2026). Usage : node apps/mobile/tests/outils-web.mjs http://localhost:8811
import { passerBienvenue } from "./_premier-lancement.mjs";
import { createRequire } from "node:module";
import fs from "node:fs";
/* Les attentes se lisent dans la liste publiée elle-même : un service ajouté ne casse pas le test, un service perdu, si. */
const LISTE = JSON.parse(fs.readFileSync(new URL("../src/lib/outils-citoyens.json", import.meta.url), "utf8"));
const N = LISTE.outils.length, N_PRO = LISTE.outils.filter(o => o.public === "pro").length;
/* Un texte coupé (ellipse ou débordement) dans la page : la garde nomme le texte fautif. */
/* Portée : le contenu de la page Outils (couverture, choix, thèmes, sections, fiche), pas le bandeau commun de l'app. */
const ZONES = '[data-testid="couverture-outils"], [data-testid="grille-themes"], [data-testid^="section-"], [data-testid^="panneau-"], [data-testid^="profil-"], [data-testid^="besoin-"]';
const coupes = page => page.evaluate(z => [...document.querySelectorAll(z)].flatMap(r => [...r.querySelectorAll("div[dir=auto], span")])
  .filter(e => e.children.length === 0 && e.innerText.trim() && (getComputedStyle(e).textOverflow === "ellipsis" || getComputedStyle(e).webkitLineClamp !== "none") && e.scrollWidth > e.clientWidth + 1)
  .map(e => e.innerText.trim().slice(0, 40)), ZONES);
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, m) => { console.log((c ? "ok    " : "ECHEC ") + m); if (!c) echecs++; };
const nav = await chromium.launch();
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36";
const erreurs = [];

/* Un lien touché ouvre un onglet (Linking.openURL → window.open) : on retient l'adresse au lieu de quitter la page. */
async function ouvrir({ largeur = 390, ua } = {}) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: 900 }, serviceWorkers: "block", ...(ua ? { userAgent: ua, isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript(() => {
    localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test" }));
    window.__ouverts = []; window.open = u => { window.__ouverts.push(String(u)); return null; };
  });
  const page = await ctx.newPage(); page.on("pageerror", e => erreurs.push(String(e)));
  return { ctx, page };
}
/* window.open reçoit l'adresse normalisée par le navigateur (« https://www.ameli.fr/ ») : on compare sans la barre finale. */
const ouvert = async page => (await page.evaluate(() => window.__ouverts.slice(-1)[0] || "")).replace(/\/$/, "");

{ /* Téléphone : on arrive par la barre d'onglets. */
  const { ctx, page } = await ouvrir({ ua: IPHONE });
  /* La barre d'onglets vit sous l'accueil de la commune (l'écran « / » est la porte d'entrée, sans barre). */
  await page.goto(BASE + "/chez-vous#melun", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  const onglet = page.getByRole("tab").filter({ hasText: /Outils/ }).first();
  ok(await onglet.count() === 1, "390 px : un onglet « Outils » dans la barre du bas");
  await onglet.click(); await page.waitForTimeout(1200);
  ok(new URL(page.url()).pathname === "/outils", `l'onglet ouvre /outils (${new URL(page.url()).pathname})`);
  const t = (await page.locator("body").innerText()).replace(/\s+/g, " ");
  ok(t.includes("Les outils citoyens"), "le Hub s'ouvre, avec son titre");
  for (const c of ["Identité et connexion", "Démarches et droits", "Impôts", "Santé", "Aides et famille", "Emploi et formation"])
    ok(t.toLowerCase().includes(c.toLowerCase()), `catégorie « ${c} » affichée`);
  ok(await page.locator('[data-testid^="outil-"]').count() === N, `${N} cartes de services (${await page.locator('[data-testid^="outil-"]').count()})`);
  /* 16/12/2026 (porteur) : la phrase de couverture est visible en haut, avant le premier service, pas cachée en bas. */
  const couv = await page.getByTestId("couverture-outils").boundingBox();
  const premiere = await page.locator('[data-testid^="outil-"]').first().boundingBox();
  ok(couv && couv.y < 900 && couv.y < premiere.y, `390 px : la couverture est dans le premier écran, avant les services (y = ${couv && Math.round(couv.y)})`);
  /* 16/12/2026 (brief UI/UX, chantier 3) : la couverture tient sur une ligne (compte réel, « liste non exhaustive ») ; le
     détail est dans « À propos de cette liste ». */
  const couvTexte = await page.getByTestId("couverture-outils").innerText();
  ok(couvTexte.includes(`${N} services publics`) && /non exhaustive/.test(couvTexte), `la couverture dit le compte réel (${N}) et sa limite (« ${couvTexte} »)`);
  ok(couv && couv.height <= 60, `la couverture tient sur une ligne (${couv && Math.round(couv.height)} px)`);
  await page.getByTestId("couverture-outils").click(); await page.waitForTimeout(500);
  const detail = await page.getByTestId("a-propos-outils").innerText().catch(() => "");
  ok(/pas la liste de tous/.test(detail) && /n'est affilié à aucun/.test(detail) && /ne vous connecte à rien/.test(detail), "« À propos de cette liste » : la couverture entière, la non-affiliation et la confidentialité");
  await page.getByRole("button", { name: "Fermer « À propos de cette liste »" }).click(); await page.waitForTimeout(400);
  ok(await page.getByTestId("a-propos-outils").count() === 0, "la feuille se ferme");
  /* Les tuiles par thème viennent avant le choix par profil, replié à l'arrivée. */
  const grilleB = await page.getByTestId("grille-themes").boundingBox(), profilB = await page.getByTestId("ouvrir-profil").boundingBox();
  ok(grilleB && profilB && grilleB.y < profilB.y, "les tuiles par thème d'abord, « Par profil » ensuite");
  ok(await page.getByTestId("profil-particulier").count() === 0 && await page.getByTestId("ouvrir-profil").getAttribute("aria-expanded") === "false", "« Je suis… / Je veux… » est replié à l'arrivée (aria-expanded)");
  ok(grilleB && grilleB.y < 900, `390 px : les tuiles par thème sont dans le premier écran (y = ${grilleB && Math.round(grilleB.y)})`);
  /* Les pros forment une section distincte, après « Pour tous ». */
  const cit = await page.getByTestId("section-citoyen").boundingBox(), pro = await page.getByTestId("section-pro").boundingBox();
  ok(cit && pro && cit.y < pro.y, "deux sections : « Pour tous » puis « Professionnels / par métier »");
  ok(await page.getByTestId("section-pro").locator('[data-testid^="outil-"]').count() === N_PRO, `${N_PRO} services dans la section des pros`);
  ok(await page.getByTestId("section-citoyen").locator('[data-testid="outil-portailpro"]').count() === 0, "aucun service pro mêlé aux services de tous");
  const c1 = await coupes(page);
  ok(c1.length === 0, "aucun texte coupé" + (c1.length ? " : " + c1.join(" | ") : ""));

  /* « Je suis… » → « Je veux… » → services : agriculteur qui déclare. */
  await page.getByTestId("ouvrir-profil").click(); await page.waitForTimeout(300);
  ok(await page.getByTestId("ouvrir-profil").getAttribute("aria-expanded") === "true", "« Par profil » s'ouvre");
  ok(await page.getByTestId("besoin-declarer").count() === 0, "« Je veux… » n'apparaît qu'après « Je suis… »");
  await page.getByTestId("profil-agriculteur").click(); await page.waitForTimeout(400);
  ok(await page.getByTestId("profil-agriculteur").getAttribute("aria-pressed") === "true", "le profil choisi est annoncé (aria-pressed)");
  await page.getByTestId("besoin-declarer").click(); await page.waitForTimeout(400);
  const ids = (await page.locator('[data-testid^="outil-"]').evaluateAll(es => es.map(e => e.dataset.testid.slice(6)))).sort();
  ok(JSON.stringify(ids) === JSON.stringify(["msa", "portailpro", "telepac"]), `agriculteur + déclarer : MSA, Portailpro, Telepac (${ids.join(", ")})`);
  /* Chaque profil mène à au moins un besoin, chaque besoin à au moins un service : jamais d'impasse. */
  let impasses = [];
  for (const [k] of LISTE.profils) {
    await page.getByTestId(`profil-${k}`).click(); await page.waitForTimeout(150);
    const bs = await page.locator('[data-testid^="besoin-"]').count();
    if (!bs) impasses.push(k);
    if (await page.getByTestId(`profil-${k}`).getAttribute("aria-pressed") === "true") { await page.getByTestId(`profil-${k}`).click(); await page.waitForTimeout(150); }
  }
  ok(impasses.length === 0, "chaque « Je suis… » propose au moins un « Je veux… »" + (impasses.length ? " : " + impasses.join(", ") : ""));
  await page.getByTestId("theme-Santé").click(); await page.waitForTimeout(300);
  const sante = await page.locator('[data-testid^="outil-"]').evaluateAll(es => es.map(e => e.dataset.testid.slice(6)));
  ok(sante.length === LISTE.outils.filter(o => o.public !== "pro" && o.categorie === "Santé").length && sante.includes("ameli"), `thème « Santé » : ses seuls services (${sante.join(", ")})`);
  await page.getByTestId("effacer-choix").click(); await page.waitForTimeout(300);
  ok(await page.locator('[data-testid^="outil-"]').count() === N, "« Tout effacer » remet tous les services");
  /* 27/11/2026 : en colonne, un flexBasis de 300 étirait chaque carte à 300 px de haut, du vide sous le texte. */
  const hCarte = (await page.getByTestId("outil-legifrance").boundingBox()).height;
  ok(hCarte < 220, `390 px : une carte garde la hauteur de son contenu (${Math.round(hCarte)} px)`);
  ok(await page.getByTestId("app-franceconnect").count() === 0, "sans application : pas de bouton « Télécharger l'app » (FranceConnect)");
  ok(t.includes("n'est affilié à aucun de ces services"), "la mention de non-affiliation est écrite");
  ok(/Par profil : Agriculteur|Par profil : je suis/.test(await page.getByTestId("ouvrir-profil").innerText()), "le bouton « Par profil » dit le choix en cours");

  /* La recherche : sans accent ni majuscule. */
  const champ = page.getByLabel("Rechercher un service public");
  await champ.fill("IMPOT"); await page.waitForTimeout(300);
  const imp = (await page.locator('[data-testid^="outil-"]').evaluateAll(es => es.map(e => e.dataset.testid.slice(6)))).sort();
  ok(JSON.stringify(imp) === JSON.stringify(["impots", "portailpro"]), `recherche « IMPOT » : impots.gouv et Portailpro (${imp.join(", ")})`);
  await champ.fill("zzzz"); await page.waitForTimeout(300);
  ok((await page.locator("body").innerText()).includes("Aucun service ne correspond"), "recherche sans résultat : une phrase vraie et un lien (invariant 5)");
  await page.getByRole("button", { name: "Effacer la recherche" }).click(); await page.waitForTimeout(300);
  ok(await page.locator('[data-testid^="outil-"]').count() === N, "« Effacer » remet tous les services");

  /* Le clic sur une carte renvoie vers le bon site ; sur iPhone, l'app vers l'App Store. */
  /* 27/11/2026, soir (porteur) : toute la carte ouvre le site ; plus de bouton « Site web ». */
  ok(!t.includes("Site web"), "plus aucun bouton « Site web »");
  await page.getByTestId("lien-ameli").click();
  ok(await ouvert(page) === "https://www.ameli.fr", `la carte d'ameli ouvre https://www.ameli.fr (${await ouvert(page)})`);
  const hLien = (await page.getByTestId("lien-ameli").boundingBox()).height;
  ok(hLien >= 48, `la carte-lien fait 48 px au moins (${Math.round(hLien)} px)`);
  const imbriques = await page.evaluate(() => [...document.querySelectorAll('[data-testid^="lien-"]')]
    .filter(l => l.querySelector('a, button, [role="link"], [role="button"]')).length);
  ok(imbriques === 0, `aucune commande imbriquée dans une carte-lien (${imbriques})`);
  ok((await page.getByTestId("lien-ameli").innerText()).includes("Santé"), "le nom de la catégorie est écrit sur la carte, la couleur n'est jamais seule");
  const filet = await page.getByTestId("outil-ameli").evaluate(e => getComputedStyle(e).borderTopColor);
  ok(filet === "rgb(252, 231, 243)", `filet de la carte à la teinte « Santé » du mode clair (${filet})`);
  await page.getByTestId("app-impots").click();
  ok(await ouvert(page) === "https://apps.apple.com/fr/app/id505488770", `iPhone : « Télécharger l'app » ouvre l'App Store (${await ouvert(page)})`);
  const h = (await page.getByTestId("app-impots").boundingBox()).height;
  ok(h >= 44, `cible tactile de 44 px au moins (${Math.round(h)} px)`);
  ok(await page.getByRole("link", { name: /^ameli, Santé\. .{20,} Site officiel, ouvre un site externe$/ }).count() === 1, "chaque carte-lien a un nom accessible clair");
  await ctx.close();
}
{ /* Réglage « mode daltonien » : la variante Okabe-Ito (ADR 0014). */
  const { ctx, page } = await ouvrir();
  await ctx.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", modeDaltonien: true })));
  await page.goto(BASE + "/outils", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  const filet = await page.getByTestId("outil-ameli").evaluate(e => getComputedStyle(e).borderTopColor);
  ok(filet === "rgb(242, 220, 232)", `mode daltonien : filet « Santé » de la variante (${filet})`);
  await ctx.close();
}
{ /* Android : le Play Store. */
  const { ctx, page } = await ouvrir({ ua: ANDROID });
  await page.goto(BASE + "/outils", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  await page.getByTestId("app-caf").click();
  ok(await ouvert(page) === "https://play.google.com/store/apps/details?id=fr.cnaf.mobile.moncompte", `Android : le Play Store (${await ouvert(page)})`);
  await ctx.close();
}
{ /* Ordinateur : la barre latérale mène au Hub ; l'app ouvre le site officiel. */
  const { ctx, page } = await ouvrir({ largeur: 1440 });
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page); await page.waitForTimeout(1500);
  const entree = page.getByRole("link", { name: /^Outils$/ }).first();
  ok(await entree.count() === 1, "1440 px : une entrée « Outils » dans la barre latérale");
  if (await entree.count()) { await entree.click(); await page.waitForTimeout(1200); }
  ok(new URL(page.url()).pathname === "/outils", "la barre latérale ouvre /outils");
  /* 16/12/2026 (porteur) : trois colonnes côte à côte — choix, résultats, fiche. */
  const cols = [];
  for (const t of ["panneau-parcours", "panneau-resultats", "panneau-fiche"]) cols.push(await page.getByTestId(t).boundingBox());
  ok(cols.every(Boolean) && cols[0].x + cols[0].width <= cols[1].x + 1 && cols[1].x + cols[1].width <= cols[2].x + 1 && Math.abs(cols[0].y - cols[2].y) < 2,
    "1440 px : trois colonnes côte à côte (choix, résultats, fiche)");
  const couvB = await page.getByTestId("couverture-outils").boundingBox();
  ok(couvB && couvB.y < cols[0].y, "1440 px : la couverture au-dessus des colonnes");
  /* Toucher un service l'affiche dans la fiche ; c'est la fiche qui porte le lien. */
  await page.getByTestId("choix-france-travail").click(); await page.waitForTimeout(400);
  ok(await page.getByTestId("choix-france-travail").getAttribute("aria-pressed") === "true", "le service choisi est annoncé (aria-pressed)");
  ok(await page.getByTestId("panneau-fiche").getByTestId("lien-france-travail").count() === 1, "la fiche montre le service choisi");
  /* Un nom de service écrasé lettre par lettre (« Port / ailpr / o ») n'est pas une ellipse : on mesure la largeur de la fiche. */
  const lf = await page.getByTestId("panneau-fiche").getByTestId("lien-france-travail").boundingBox();
  ok(lf && lf.width >= 300, `la fiche laisse 300 px au moins à la carte (${lf && Math.round(lf.width)} px)`);
  const c2 = await coupes(page);
  ok(c2.length === 0, "1440 px : aucun texte coupé" + (c2.length ? " : " + c2.join(" | ") : ""));
  await page.getByTestId("app-france-travail").click();
  ok(await ouvert(page) === "https://www.francetravail.fr", `ordinateur : « Télécharger l'app » ouvre le site officiel (${await ouvert(page)})`);
  const debord = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  ok(!debord, "aucun débordement horizontal à 1440 px");
  await ctx.close();
}
ok(!erreurs.length, "aucune erreur JavaScript" + (erreurs.length ? " : " + erreurs[0] : ""));
await nav.close();
console.log(echecs ? `outils : ${echecs} échec(s)` : "outils : zéro échec");
process.exit(echecs ? 1 : 0);
