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
  const onglet = page.getByRole("tab").filter({ hasText: /Démarches/ }).first();
  ok(await onglet.count() === 1, "390 px : un onglet « Démarches » dans la barre du bas");
  /* 27/12/2026 (porteur) : aucun libellé de la barre coupé, ni passé à la ligne au milieu d'un mot. */
  for (const w of [320, 360, 375, 390]) {
    await page.setViewportSize({ width: w, height: 844 }); await page.waitForTimeout(400);
    const mal = await page.evaluate(() => [...document.querySelectorAll('[role="tab"]')].flatMap(t => [...t.querySelectorAll("*")].filter(e => !e.children.length && /[a-zé]{3}/i.test(e.textContent)))
      .filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().height > 16 || e.getBoundingClientRect().left < 0 || e.getBoundingClientRect().right > innerWidth).map(e => e.textContent));
    ok(mal.length === 0, `${w} px : les cinq libellés de la barre tiennent entiers, sur une ligne (${mal.join(", ") || "aucun défaut"})`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await onglet.click(); await page.waitForTimeout(1200);
  ok(new URL(page.url()).pathname === "/outils", `l'onglet ouvre /outils (${new URL(page.url()).pathname})`);
  const t = (await page.locator("body").innerText()).replace(/\s+/g, " ");
  ok(/Services publics Démarches/i.test(t) && !t.includes("Les outils citoyens"), "le Hub s'ouvre, avec son titre");
  for (const c of ["Identité et connexion", "Démarches et droits", "Impôts", "Santé", "Aides et famille", "Emploi et formation"])
    ok(t.toLowerCase().includes(c.toLowerCase()), `catégorie « ${c} » affichée`);
  /* 23/12/2026 (porteur : « trop de scrolling, pas assez clair ») : trois entrées, un thème par ligne qui nomme ses services,
     un service par ligne. La page faisait plusieurs écrans ; elle tient sous deux.
     24/12/2026 : 1 600 au lieu de 1 500, pour la ligne « Élections » ; toujours sous deux écrans. */
  const visibles = async () => (await page.locator('[data-testid^="outil-"]').evaluateAll(es => es.map(e => e.dataset.testid.slice(6)))).sort();
  const citoyens = LISTE.outils.filter(o => o.public !== "pro"), pros = LISTE.outils.filter(o => o.public === "pro");
  const hauteur = await page.evaluate(() => { const z = document.querySelector('[data-testid="grille-themes"]'); let e = z, h = 0; while (e) { h = Math.max(h, e.scrollHeight); e = e.parentElement; } return h; });
  ok(hauteur <= 1600, `390 px : la page tient en moins de deux écrans (${hauteur} px, 1 600 au plus ; deux écrans font 1 688)`);
  const manque = citoyens.filter(o => !t.includes(o.nom)).map(o => o.nom);
  ok(manque.length === 0, "chaque service pour tous est nommé avant même d'ouvrir un thème" + (manque.length ? " ; absents : " + manque.join(", ") : ""));
  const couv = await page.getByTestId("couverture-outils").boundingBox(), grilleB = await page.getByTestId("grille-themes").boundingBox();
  ok(couv && grilleB && couv.y < grilleB.y && grilleB.y < 500, `390 px : la couverture, puis les thèmes, dans le premier écran (thèmes à ${grilleB && Math.round(grilleB.y)} px)`);
  const couvTexte = await page.getByTestId("couverture-outils").innerText();
  ok(couvTexte.includes(`${N} services publics`) && /non exhaustive/.test(couvTexte), `la couverture dit le compte réel (${N}) et sa limite (« ${couvTexte} »)`);
  ok(couv && couv.height <= 60, `la couverture tient sur une ligne (${couv && Math.round(couv.height)} px)`);
  await page.getByTestId("couverture-outils").click(); await page.waitForTimeout(500);
  const detail = await page.getByTestId("a-propos-outils").innerText().catch(() => "");
  ok(/pas la liste de tous/.test(detail) && /n'est affilié à aucun/.test(detail) && /ne vous connecte à rien/.test(detail), "« À propos de cette liste » : la couverture entière, la non-affiliation et la confidentialité");
  await page.getByRole("button", { name: "Fermer « À propos de cette liste »" }).click(); await page.waitForTimeout(400);
  ok(await page.getByTestId("a-propos-outils").count() === 0, "la feuille se ferme");
  ok(t.includes("n'est affilié à aucun de ces services"), "la mention de non-affiliation est écrite sur la page");
  const c1 = await coupes(page);
  ok(c1.length === 0, "aucun texte coupé" + (c1.length ? " : " + c1.join(" | ") : ""));

  /* Ouvrir un thème montre ses services et referme le précédent. */
  const sante = page.getByTestId("theme-Santé");
  await sante.click(); await page.waitForTimeout(300);
  const attendus = citoyens.filter(o => o.categorie === "Santé").map(o => o.id).sort();
  ok(await sante.getAttribute("aria-expanded") === "true" && JSON.stringify(await visibles()) === JSON.stringify(attendus), `thème « Santé » ouvert : ses seuls services (${(await visibles()).join(", ")})`);
  const teinte = await sante.getByTestId("pastille-theme").evaluate(e => getComputedStyle(e).backgroundColor);
  ok(teinte === "rgb(252, 231, 243)", `la pastille porte la teinte « Santé » du mode clair, le nom est écrit à côté (${teinte})`);

  /* Un toucher sur la ligne ouvre le site ; l'application est une commande à part. */
  await page.getByTestId("lien-ameli").click();
  ok(await ouvert(page) === "https://www.ameli.fr", `la ligne d'ameli ouvre https://www.ameli.fr (${await ouvert(page)})`);
  const lien = await page.getByTestId("lien-ameli").boundingBox(), app = await page.getByTestId("app-ameli").boundingBox();
  ok(lien && app && lien.height >= 48 && app.height >= 44 && app.width >= 44, `cibles : ligne ${lien && Math.round(lien.height)} px de haut, application ${app && Math.round(app.width)} x ${app && Math.round(app.height)} px`);
  const imbriques = await page.evaluate(() => [...document.querySelectorAll('[data-testid^="lien-"], [data-testid^="theme-"]')].filter(l => l.querySelector('a, button, [role="link"], [role="button"]')).length);
  ok(imbriques === 0, `aucune commande imbriquée dans une autre (${imbriques})`);
  ok(await page.getByRole("link", { name: /^ameli, Santé\. .{20,} Site officiel, ouvre un site externe$/ }).count() === 1, "chaque ligne a un nom accessible clair");
  await page.getByTestId("theme-Impôts").click(); await page.waitForTimeout(300);
  ok(await sante.getAttribute("aria-expanded") === "false" && JSON.stringify(await visibles()) === JSON.stringify(["impots"]), "ouvrir « Impôts » referme « Santé »");
  await page.getByTestId("app-impots").click();
  ok(await ouvert(page) === "https://apps.apple.com/fr/app/id505488770", `iPhone : « L'app » ouvre l'App Store (${await ouvert(page)})`);
  await page.getByTestId("theme-Identité et connexion").click(); await page.waitForTimeout(300);
  ok(await page.getByTestId("app-franceconnect").count() === 0, "sans application : pas de bouton « L'app » (FranceConnect)");

  /* Les professionnels : une entrée distincte, tous leurs services nommés. */
  await page.getByTestId("vue-pro").click(); await page.waitForTimeout(400);
  const tp = (await page.locator("body").innerText()).replace(/\s+/g, " ");
  const manqueP = pros.filter(o => !tp.includes(o.nom)).map(o => o.nom);
  ok(await page.getByTestId("vue-pro").getAttribute("aria-pressed") === "true" && manqueP.length === 0, `« Professionnels » : les ${N_PRO} services sont nommés` + (manqueP.length ? " ; absents : " + manqueP.join(", ") : ""));
  ok(await page.getByTestId("theme-Santé").count() === 0, "aucun thème de tous mêlé aux professionnels");

  /* Par profil : agriculteur qui déclare ; jamais d'impasse. */
  await page.getByTestId("vue-profil").click(); await page.waitForTimeout(400);
  ok(await page.getByTestId("besoin-declarer").count() === 0, "« Je veux… » n'apparaît qu'après « Je suis… »");
  await page.getByTestId("profil-agriculteur").click(); await page.waitForTimeout(400);
  ok(await page.getByTestId("profil-agriculteur").getAttribute("aria-pressed") === "true", "le profil choisi est annoncé (aria-pressed)");
  await page.getByTestId("besoin-declarer").click(); await page.waitForTimeout(400);
  ok(JSON.stringify(await visibles()) === JSON.stringify(["msa", "portailpro", "telepac"]), `agriculteur + déclarer : MSA, Portailpro, Telepac (${(await visibles()).join(", ")})`);
  const impasses = [];
  for (const [k] of LISTE.profils) {
    if (await page.getByTestId(`profil-${k}`).getAttribute("aria-pressed") !== "true") await page.getByTestId(`profil-${k}`).click();
    await page.waitForTimeout(150);
    if (!await page.locator('[data-testid^="besoin-"]').count() || !(await visibles()).length) impasses.push(k);
  }
  ok(impasses.length === 0, "chaque « Je suis… » mène à un besoin et à un service" + (impasses.length ? " ; impasses : " + impasses.join(", ") : ""));

  /* La recherche porte sur tout, sans accent ni majuscule. */
  const champ = page.getByLabel("Rechercher un service public");
  await champ.fill("IMPOT"); await page.waitForTimeout(300);
  ok(JSON.stringify(await visibles()) === JSON.stringify(["impots", "portailpro"]), `recherche « IMPOT » : impots.gouv et Portailpro (${(await visibles()).join(", ")})`);
  ok((await page.getByTestId("outil-impots").innerText()).includes("Impôts"), "un résultat dit sa rubrique en toutes lettres");
  await champ.fill("zzzz"); await page.waitForTimeout(300);
  ok((await page.locator("body").innerText()).includes("Aucun service ne correspond"), "recherche sans résultat : une phrase vraie et un lien (invariant 5)");
  await page.getByRole("button", { name: "Effacer la recherche" }).click(); await page.waitForTimeout(300);
  ok(await page.getByTestId("choix-vue").count() === 1, "« Effacer » ramène aux trois entrées");
  await ctx.close();
}
{ /* Réglage « mode daltonien » : la variante Okabe-Ito (ADR 0014). */
  const { ctx, page } = await ouvrir();
  await ctx.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", modeDaltonien: true })));
  await page.goto(BASE + "/outils", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  const filet = await page.getByTestId("theme-Santé").getByTestId("pastille-theme").evaluate(e => getComputedStyle(e).backgroundColor);
  ok(filet === "rgb(242, 220, 232)", `mode daltonien : pastille « Santé » de la variante (${filet})`);
  await ctx.close();
}
{ /* Android : le Play Store. */
  const { ctx, page } = await ouvrir({ ua: ANDROID });
  await page.goto(BASE + "/outils", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  await page.getByTestId("theme-Aides et famille").click(); await page.waitForTimeout(300);
  await page.getByTestId("app-caf").click();
  ok(await ouvert(page) === "https://play.google.com/store/apps/details?id=fr.cnaf.mobile.moncompte", `Android : le Play Store (${await ouvert(page)})`);
  await ctx.close();
}
{ /* Ordinateur : la barre latérale mène au Hub ; l'app ouvre le site officiel. */
  const { ctx, page } = await ouvrir({ largeur: 1440 });
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page); await page.waitForTimeout(1500);
  const entree = page.getByRole("link", { name: /^Démarches$/ }).first();
  ok(await entree.count() === 1, "1440 px : une entrée « Démarches » dans la barre latérale");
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
/* 24/12/2026 (porteur, P3) : de 1 024 à 1 280 px, deux colonnes ; chaque service porte sa fiche et son lien. */
for (const largeur of [1024, 1280]) {
  const { ctx, page } = await ouvrir({ largeur });
  await page.goto(BASE + "/outils", { waitUntil: "networkidle" }); await passerBienvenue(page); await page.waitForTimeout(1200);
  const [a, b2] = [await page.getByTestId("panneau-parcours").boundingBox(), await page.getByTestId("panneau-resultats").boundingBox()];
  ok(a && b2 && a.x + a.width <= b2.x + 1 && b2.width > a.width && await page.getByTestId("panneau-fiche").count() === 0, `${largeur} px : deux colonnes, sans la fiche`);
  const l = await page.getByTestId("lien-france-travail").first().boundingBox();
  ok(l && l.width >= 200, `${largeur} px : le service porte son lien (${l && Math.round(l.width)} px)`);
  const c = await coupes(page); ok(!c.length, `${largeur} px : aucun texte coupé${c.length ? " : " + c.join(" | ") : ""}`);
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${largeur} px : aucun débordement`);
  if (process.argv[3]) await page.screenshot({ path: `${process.argv[3]}/outils-${largeur}.png` });
  await ctx.close();
}
ok(!erreurs.length, "aucune erreur JavaScript" + (erreurs.length ? " : " + erreurs[0] : ""));
await nav.close();
console.log(echecs ? `outils : ${echecs} échec(s)` : "outils : zéro échec");
process.exit(echecs ? 1 : 0);
