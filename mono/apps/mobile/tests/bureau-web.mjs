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
  /* 03/12/2026 (porteur, chantier Desktop Dashboard, décision 1) : huit entrées, puis Réglages et Soutenir en bas. */
  verifier(JSON.stringify(entrees) === JSON.stringify(["Accueil", "Ma commune", "Qui décide", "Finances", "Le Parlement", "Le calendrier", "Quiz", "Outils", "Réglages", "Soutenir"]), "les dix entrées, dans l'ordre : " + entrees.join(", "));
  verifier(await page.getByTestId("hero-logo").isVisible(), "première visite : le logo en tête");
  verifier(await page.getByTestId("widget-carte").isVisible() && await page.getByTestId("widget-commune").count() === 0, "sans commune : la carte d'IDF à la place du bloc « Ma commune »");
  const x = async id => (await page.getByTestId(id).boundingBox()).x;
  verifier(Math.abs(await x("dep-92") - await x("dep-95")) < 2 && Math.abs(await x("dep-91") - await x("dep-92")) < 2, "carte : les cases d'une même colonne sont alignées");
  /* Décision 2 : deux colonnes, 8 à gauche (commune, scrutins), 4 à droite (Repère du jour, agenda, raccourcis). */
  const g = await page.getByTestId("colonnes-8").boundingBox(), dr = await page.getByTestId("colonnes-4").boundingBox();
  const r = dr.width / g.width;
  verifier(Math.abs(g.y - dr.y) < 2 && dr.x > g.x && r > 0.45 && r < 0.55, `xl : colonne de 8 et colonne de 4 côte à côte (rapport ${r.toFixed(2)})`);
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
  verifier(n === 5, `sans commune : carte, scrutins, Repère du jour, agenda, raccourcis (${n})`);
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

/* 2 bis. Avec une commune : en xl, une rangée 8 + 4 ; en lg (moins de 1280 px), la colonne de 4 passe sous celle de 8. */
for (const [larg, large] of [[1440, true], [1100, false]]) {
  const { contexte, page } = await ouvrir(larg, 900, { prenom: "Test", animationsReduites: true, mode: "clair", alertes: [] }, { d: "77", c: "77284" });
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page); await page.waitForTimeout(2000);
  await page.getByTestId("barre-accueil").click();
  const td = page.getByTestId("tableau-de-bord").last();
  await td.waitFor({ timeout: 15000 }); await page.waitForTimeout(800);
  const spans = await td.locator('[data-testid="rangee"]').evaluateAll(rs => rs.map(r => [...r.children].map(c => c.getAttribute("data-testid")).join("+")));
  const attendu = large ? ["colonnes-8+colonnes-4"] : ["colonnes-8", "colonnes-4"];
  verifier(JSON.stringify(spans) === JSON.stringify(attendu), `${larg} px : rangées ${spans.join(" | ")}`);
  const dans = async (col, ids) => (await td.getByTestId(col).locator('[data-testid^="widget-"]:not([data-testid="widget-source"])').evaluateAll(l => l.map(e => e.getAttribute("data-testid")))).join(",") === ids.join(",");
  verifier(await dans("colonnes-8", ["widget-commune", "widget-scrutin"]), `${larg} px : à gauche, « Ma commune » puis les derniers scrutins`);
  verifier(await dans("colonnes-4", ["widget-repere-jour", "widget-agenda", "widget-raccourcis"]), `${larg} px : à droite, Repère du jour, agenda, raccourcis`);
  verifier(await td.getByTestId("chiffre-cle").isVisible(), `${larg} px : le chiffre clé de la commune est visible`);
  if (large && CAP) await page.screenshot({ path: CAP + "/bureau-accueil-commune.png" });
  if (large) {
    /* Décision 4 : au survol, fond légèrement changé, main, transition de 150 ms. Jamais sur téléphone (pointer: fine). */
    const carte = td.getByTestId("widget-repere-jour");
    const avant = await carte.evaluate(e => getComputedStyle(e).boxShadow);
    await carte.hover(); await page.waitForTimeout(250);
    const [apres, curseur, duree] = await carte.evaluate(e => { const c = getComputedStyle(e); return [c.boxShadow, c.cursor, c.transitionDuration]; });
    verifier(avant === "none" && apres.includes("inset"), `survol : le fond change (${avant} → ${apres.slice(0, 40)})`);
    verifier(curseur === "pointer", `survol : curseur main (${curseur})`);
    verifier(duree.split(",").every(d => d.trim() === "0.15s"), `survol : transition de 150 ms (${duree})`);
    const lien = page.getByTestId("barre-scrutins");
    await lien.hover(); await page.waitForTimeout(250);
    verifier((await lien.evaluate(e => getComputedStyle(e).boxShadow)).includes("inset"), "survol : une entrée de la barre latérale change aussi de fond");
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

/* 2 quater. Le Parlement en deux panneaux (décision 5) : en xl, la liste à gauche, le détail à droite, sans changer de
   page ; en lg, la liste puis le détail, comme sur téléphone. Scrutins servis par le test (absents du conteneur). */
{
  const SOURCE = { producteur_affiche: "Assemblée nationale (essai)", licence: "Licence Ouverte 2.0", url: "https://exemple.invalid", releve_le: "2026-11-28" };
  const scrutins = ["101", "102", "103"].map((n, i) => ({ n, d: `2026-11-${10 + i}`, t: `l'ensemble du projet de loi relatif à l'essai numéro ${n} (première lecture).`, ty: "scrutin public solennel", s: "adopté",
    dec: { pour: 300, contre: 200, abstentions: 10 }, url: "https://exemple.invalid/scrutin/" + n, lot: 0 }));
  const index = { v: 2, source: SOURCE, total_source: 3, total_publics: 3, taille_lot: 64, scrutins };
  const paquet = { v: 2, source: SOURCE, lot: 0, scrutins: scrutins.map(x => ({ ...x, u: "VTS" + x.n, groupes: [] })) };
  for (const [larg, large] of [[1440, true], [1100, false]]) {
    const { contexte, page, erreurs } = await ouvrir(larg, 900, { prenom: "Test", animationsReduites: true, mode: "clair", alertes: [] }, { d: "77", c: "77284" });
    await page.route("**/scrutins-index.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(index) }));
    await page.route("**/scrutins-details/0000.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(paquet) }));
    await page.goto(BASE + "/scrutins", { waitUntil: "networkidle" });
    const cartes = page.locator('[aria-label^="Scrutin n°"]');
    await cartes.first().waitFor({ timeout: 20000 });
    await page.getByTestId("fiche-scrutin").waitFor({ timeout: 10000 });
    const l = await page.getByTestId("liste-scrutins").boundingBox(), f = await page.getByTestId("fiche-scrutin").boundingBox();
    if (large) {
      verifier(f.x >= l.x + l.width - 1 && f.y < l.y + l.height, `xl : la liste à gauche, le détail à droite (liste ${Math.round(l.x)}–${Math.round(l.x + l.width)}, détail dès ${Math.round(f.x)})`);
      const url = page.url();
      await cartes.nth(2).click(); await page.waitForTimeout(500);
      verifier(page.url() === url && (await page.getByTestId("fiche-scrutin").innerText()).includes("101"), "xl : un clic dans la liste change le détail, sans changer de page");
      if (CAP) await page.screenshot({ path: CAP + "/bureau-parlement.png" });
    } else {
      verifier(f.y >= l.y + l.height - 1, `lg : le détail sous la liste (${Math.round(l.y + l.height)}, ${Math.round(f.y)})`);
    }
    verifier(erreurs.length === 0, `${larg} px, Parlement : aucune erreur JavaScript` + (erreurs.length ? " (" + erreurs[0] + ")" : ""));
    await contexte.close();
  }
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
