/* LE BUREAU (dashboard desktop, porteur, 25/11/2026) : à 1440 px, barre latérale et tableau de bord ; à 390 px,
 * l'application mobile inchangée (barre d'onglets, pas de barre latérale). Chaque widget dit quelque chose (doctrine
 * du vide) ; le tour guidé se passe et ne revient pas ; aucune clé de stockage ajoutée.
 * Usage : node apps/mobile/tests/bureau-web.mjs http://localhost:8811 [dossier-captures] */
import { passerBienvenue } from "./_premier-lancement.mjs";
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const navigateur = await chromium.launch();
const ouvrir = async (largeur, hauteur, profil, commune = null) => {
  const contexte = await navigateur.newContext({ viewport: { width: largeur, height: hauteur } });
  await contexte.addInitScript(([p, c]) => {
    if (p && !localStorage.getItem("repere.profil")) localStorage.setItem("repere.profil", JSON.stringify(p));
    if (c && !localStorage.getItem("repere.departement")) localStorage.setItem("repere.departement", JSON.stringify(c));
  }, [profil, commune]);
  const page = await contexte.newPage();
  const erreurs = []; page.on("pageerror", e => erreurs.push(String(e.message || e).slice(0, 160)));
  return { contexte, page, erreurs };
};

/* 1. Grand écran, première visite : pas de barrière au prénom, la recherche au centre, le tour guidé. */
{
  const { contexte, page, erreurs } = await ouvrir(1440, 900, null);
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page);
  await page.getByTestId("tableau-de-bord").waitFor({ timeout: 15000 });
  verifier(await page.getByTestId("barre-laterale").isVisible(), "1440 px : la barre latérale est là");
  verifier(!(await page.getByTestId("barriere-bienvenue").isVisible().catch(() => false)), "1440 px : pas de barrière au prénom sur l'accueil");
  verifier(await page.getByPlaceholder(/Votre ville ou code postal/).isVisible(), "1440 px : la recherche de commune est visible");
  /* 02/12/2026 (D-1) : l'étape 1 tient lieu de présentation ; le tour ne s'ouvre plus de lui-même, il reste à un geste. */
  verifier(await page.getByTestId("tour-guide").count() === 0, "première visite, après l'étape 1 : le tour ne double pas la présentation");
  await page.getByTestId("faire-le-tour").click(); await page.waitForTimeout(300);
  verifier(await page.getByTestId("tour-guide").isVisible(), "« Faire le tour » l'ouvre");
  if (CAP) await page.screenshot({ path: CAP + "/bureau-accueil.png" });
  /* Seconde passe (porteur, 25/11/2026) : pas une colonne centrée, un bloc d'accueil, une grille qui prend la largeur. */
  verifier(await page.getByTestId("hero").isVisible(), "le bloc d'accueil (hero) est là");
  const largeur = (await page.getByTestId("tableau-de-bord").boundingBox()).width;
  verifier(largeur >= 1000, `à 1440 px, la grille prend la largeur (${Math.round(largeur)} px, attendu 1000 au moins)`);
  /* Porteur, 26/11/2026 : barre de 240 px, dix entrées dans l'ordre donné ; sans commune, logo et carte d'IDF. */
  verifier(Math.round((await page.getByTestId("barre-laterale").boundingBox()).width) === 240, "la barre latérale fait 240 px");
  const entrees = await page.locator('[data-testid="barre-laterale"] [data-testid^="barre-"][role="link"]').evaluateAll(l => l.map(e => e.getAttribute("aria-label")));
  /* 27/11/2026 (porteur) : « Outils », le Hub des outils citoyens, après le Dictionnaire : onze entrées. */
  verifier(JSON.stringify(entrees) === JSON.stringify(["Accueil", "Commune", "Qui décide", "Finances", "Parlement", "Calendrier", "Quiz", "Dictionnaire", "Outils", "Réglages", "Soutenir"]), "les onze entrées, dans l'ordre : " + entrees.join(", "));
  verifier(await page.getByTestId("hero-logo").isVisible(), "première visite : le logo en tête");
  verifier(await page.getByTestId("widget-carte").isVisible() && await page.getByTestId("widget-budget").count() === 0, "sans commune : la carte d'IDF à la place du budget et de l'agenda");
  const x = async id => (await page.getByTestId(id).boundingBox()).x;
  verifier(Math.abs(await x("dep-92") - await x("dep-95")) < 2 && Math.abs(await x("dep-91") - await x("dep-92")) < 2, "carte : les cases d'une même colonne sont alignées");
  const scr = await page.getByTestId("widget-scrutin").boundingBox(), cle = await page.getByTestId("widget-chiffre").boundingBox();
  const r = (cle.width + 0.0) / scr.width;
  verifier(Math.abs(scr.y - cle.y) < 2 && r > 0.45 && r < 0.55, `xl : scrutin (8 colonnes) et chiffre clé (4) côte à côte (rapport ${r.toFixed(2)})`);
  await page.getByTestId("tour-passer").click(); await page.waitForTimeout(400);
  verifier(await page.getByTestId("tour-guide").count() === 0, "« J'ai compris » ferme le tour guidé");
  await page.reload({ waitUntil: "networkidle" }); await page.getByTestId("tableau-de-bord").waitFor({ timeout: 15000 });
  verifier(await page.getByTestId("tour-guide").count() === 0, "après rechargement, il ne revient pas de lui-même");
  await page.getByTestId("faire-le-tour").click(); await page.waitForTimeout(300);
  verifier(await page.getByTestId("tour-guide").isVisible(), "« Faire le tour » le rouvre");
  await page.getByTestId("faire-le-tour").click(); await page.waitForTimeout(300);
  /* Doctrine du vide : chaque widget porte une phrase sous son titre. */
  const widgets = page.locator('[data-testid^="widget-"]:not([data-testid="widget-source"])');
  const n = await widgets.count();
  verifier(n === 5, `sans commune : scrutin, chiffre clé, carte, hémicycle, mot du jour (${n})`);
  for (let i = 0; i < n; i++) {
    const t = (await widgets.nth(i).innerText()).trim().split("\n").filter(Boolean);
    verifier(t.length >= 2, `widget ${await widgets.nth(i).getAttribute("data-testid")} : il dit quelque chose (« ${(t[1] || "").slice(0, 40)} »)`);
  }
  const cles = await page.evaluate(() => Object.keys(localStorage).sort());
  verifier(cles.every(c => ["repere.departement", "repere.profil"].includes(c)), "aucune clé de stockage ajoutée : " + JSON.stringify(cles));
  verifier(erreurs.length === 0, "bureau : aucune erreur JavaScript" + (erreurs.length ? " (" + erreurs[0] + ")" : ""));
  await contexte.close();
}

/* 2. Un onglet sur grand écran : la barre latérale remplace la barre du bas. */
{
  const { contexte, page } = await ouvrir(1440, 900, { prenom: "Test", animationsReduites: true, mode: "clair", alertes: [] }, { d: "77", c: "77284" });
  await page.goto(BASE + "/qui-decide", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  if (CAP) await page.screenshot({ path: CAP + "/bureau-qui-decide.png" });
  verifier(await page.getByTestId("barre-laterale").isVisible(), "1440 px, onglet : barre latérale");
  verifier(await page.getByRole("tab").count() === 0, "1440 px, onglet : plus de barre d'onglets en bas");
  verifier(await page.locator('[data-testid="barre-quidecide"][aria-current="page"]').count() === 1, "l'entrée « Qui décide » est marquée comme page courante");
  /* Pages de détail : deux colonnes de lecture sur ordinateur. */
  const colonnes = await page.evaluate(() => { const e = document.querySelector('[data-bureau-colonnes="1"]'); return e ? getComputedStyle(e).columnCount : null; });
  verifier(colonnes === "2", `page de détail : deux colonnes de lecture (column-count ${colonnes})`);
  await contexte.close();
}

/* 2 bis. Avec une commune : la grille complète, 8 + 4, 6 + 6, 8 + 4 en xl ; en lg, 8 et 4 s'empilent, 6 + 6 reste. */
for (const [larg, large] of [[1440, true], [1100, false]]) {
  const { contexte, page } = await ouvrir(larg, 900, { prenom: "Test", animationsReduites: true, mode: "clair", alertes: [] }, { d: "77", c: "77284" });
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page); await page.waitForTimeout(2000);
  await page.getByTestId("barre-accueil").click();
  const td = page.getByTestId("tableau-de-bord").last();
  await td.waitFor({ timeout: 15000 }); await page.waitForTimeout(800);
  const spans = await td.locator('[data-testid="rangee"]').evaluateAll(rs => rs.map(r => [...r.children].map(c => c.getAttribute("data-testid")).join("+")));
  const attendu = large ? ["colonnes-8+colonnes-4", "colonnes-6+colonnes-6", "colonnes-8+colonnes-4"] : ["colonnes-8", "colonnes-4", "colonnes-6+colonnes-6", "colonnes-8", "colonnes-4"];
  verifier(JSON.stringify(spans) === JSON.stringify(attendu), `${larg} px : rangées ${spans.join(" | ")}`);
  verifier(await td.getByTestId("widget-budget").isVisible() && await td.getByTestId("widget-agenda").count() === 1, `${larg} px : budget et agenda avec la commune`);
  if (large) {
    const h = async id => (await td.getByTestId(id).boundingBox()).height;
    const [sc, ch, he, mo, bu, ag] = [await h("widget-scrutin"), await h("widget-chiffre"), await h("widget-hemicycle"), await h("widget-mot"), await h("widget-budget"), await h("widget-agenda")];
    /* Étirées, les deux cartes d'une rangée 8 + 4 ont la même hauteur. Indépendant des données : sans table des groupes
       (CI), l'hémicycle n'est qu'une phrase, plus courte que le mot du jour. */
    verifier(Math.abs(ch - sc) > 2 && Math.abs(mo - he) > 2, `xl : chiffre clé (${Math.round(ch)} px) et mot du jour (${Math.round(mo)} px) à la hauteur de leur contenu, pas de leur voisine (${Math.round(sc)}, ${Math.round(he)})`);
    verifier(Math.abs(bu - ag) < 2, `xl : budget et agenda (6 + 6) à la même hauteur (${Math.round(bu)}, ${Math.round(ag)})`);
  }
  await contexte.close();
}

/* 2 ter. Pages en deux colonnes : deux paragraphes qui se suivent ne se collent pas (26/11/2026, Soutenir). */
{
  const { contexte, page } = await ouvrir(1440, 900, { prenom: "Test", animationsReduites: true, mode: "clair", alertes: [] }, { d: "77", c: "77284" });
  await page.goto(BASE + "/soutenir", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  const [a, b] = await Promise.all([page.getByText(/^Bientôt disponible/).first().boundingBox(), page.getByText(/^Repère ne collecte aujourd/).first().boundingBox()]);
  verifier(a && b && b.y >= a.y + a.height - 1, `Soutenir à 1440 px : « Repère ne collecte… » commence sous « Bientôt disponible… » (${a && Math.round(a.y + a.height)}, ${b && Math.round(b.y)})`);
  await contexte.close();
}

/* 3. Mobile : rien ne change. */
{
  const { contexte, page } = await ouvrir(390, 844, { prenom: "Test", animationsReduites: true, mode: "clair", alertes: [] });
  await page.goto(BASE + "/qui-decide", { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
  verifier(await page.getByTestId("barre-laterale").count() === 0, "390 px : pas de barre latérale");
  verifier(await page.getByRole("tab").count() >= 4, "390 px : la barre d'onglets est là");
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page); await page.waitForTimeout(1200);
  verifier(await page.getByTestId("tableau-de-bord").count() === 0, "390 px : l'accueil mobile, pas le tableau de bord");
  await contexte.close();
}

await navigateur.close();
console.log(echecs === 0 ? "bureau : zéro échec" : `bureau : ${echecs} échec(s)`);
process.exit(echecs === 0 ? 0 : 1);
