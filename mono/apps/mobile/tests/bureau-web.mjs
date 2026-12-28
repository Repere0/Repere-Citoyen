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

/* Le défilement de la PAGE : le plus grand dépassement d'un conteneur qui défile et qui couvre plus de 60 % de la
   largeur de la fenêtre (un panneau de colonne qui défile seul n'en couvre jamais autant). */
const depassement = page => page.evaluate(() => { let pire = 0; for (const e of document.querySelectorAll("*")) { const r = e.getBoundingClientRect(); if (r.width > window.innerWidth * 0.6 && e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)) pire = Math.max(pire, e.scrollHeight - e.clientHeight); } return pire; });

/* 1. Grand écran, première visite : pas de barrière au prénom, la recherche au centre, le tour guidé. */
{
  const { contexte, page, erreurs } = await ouvrir(1440, 900, null);
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page);
  await page.getByTestId("tableau-de-bord").waitFor({ timeout: 15000 });
  verifier(await page.getByTestId("barre-navigation").isVisible(), "1440 px : la barre latérale est là");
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
  /* 10/12/2026 (porteur, « A + B + C ») : la barre latérale de 240 px devient une barre en haut, sur toute la largeur. */
  { const b = await page.getByTestId("barre-navigation").boundingBox(); verifier(Math.round(b.height) === 56 && Math.round(b.width) === 1440 && Math.round(b.y) === 0, `la barre de navigation est en haut, sur toute la largeur (${Math.round(b.width)} x ${Math.round(b.height)})`); }
  const entrees = await page.locator('[data-testid="barre-navigation"] [data-testid^="barre-"][role="link"]').evaluateAll(l => l.map(e => e.getAttribute("aria-label")));
  /* 03/12/2026 (porteur, chantier Desktop Dashboard, décision 1) : huit entrées, puis Réglages et Soutenir en bas. */
  /* Refonte desktop (porteur, 03/12/2026) : Finances quitte la barre (le budget est dans « Ma commune »). */
  /* 10/12/2026 (porteur) : Réglages et Soutenir passent dans le menu « Options » (tests/design-system-v3-web.mjs). */
  verifier(JSON.stringify(entrees) === JSON.stringify(["Accueil", "Ma commune", "Explorer les données", "Qui décide", "Le Parlement", "Calendrier", "Quiz", "Démarches"]), "les huit destinations dans l'ordre, Réglages et Soutenir dans Options : " + entrees.join(", "));
  verifier(await page.getByTestId("hero-logo").isVisible(), "première visite : le logo en tête");
  verifier(await page.getByTestId("widget-carte").isVisible() && await page.getByTestId("widget-commune").count() === 0, "sans commune : la carte d'IDF à la place du bloc « Ma commune »");
  const x = async id => (await page.getByTestId(id).boundingBox()).x;
  /* 10/12/2026 (porteur) : grille 3 x 3 ; colonne 1 : 78, 92, 91 ; colonne 2 : 95, 75, 94. */
  verifier(Math.abs(await x("dep-78") - await x("dep-92")) < 2 && Math.abs(await x("dep-91") - await x("dep-92")) < 2
    && Math.abs(await x("dep-95") - await x("dep-75")) < 2 && Math.abs(await x("dep-94") - await x("dep-75")) < 2, "carte : les cases d'une même colonne sont alignées");
  /* Cockpit (décision 4, amendée par le porteur le 09/12/2026 : « l'infographie prime sur la symétrie ») : ligne 1 en
     4 + 5 + 4, la carte « Qui décide » au milieu, plus large ; les deux autres de même largeur, sur la même ligne. */
  const l1 = await page.getByTestId("rangee").first().evaluate(r => [...r.children].map(e => { const b = e.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), e.dataset.testid]; }));
  verifier(l1.length === 3 && l1.every(([, y]) => Math.abs(y - l1[0][1]) < 2) && Math.abs(l1[0][2] - l1[2][2]) < 3 && l1[1][2] > l1[0][2] * 1.2 && l1[1][3] === "colonnes-5" && l1[0][0] < l1[1][0] && l1[1][0] < l1[2][0],
    `xl : ligne 1 en 4 + 5 + 4, « Qui décide » au milieu et plus large (${JSON.stringify(l1)})`);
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
  verifier(n === 5, `sans commune : carte, qui décide, derniers votes, agenda, le saviez-vous (${n})`);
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
  verifier(await page.getByTestId("barre-navigation").isVisible(), "1440 px, onglet : barre latérale");
  verifier(await page.getByRole("tab").count() === 0, "1440 px, onglet : plus de barre d'onglets en bas");
  verifier(await page.locator('[data-testid="barre-quidecide"][aria-current="page"]').count() === 1, "l'entrée « Qui décide » est marquée comme page courante");
  /* Pages de détail (hors écrans en panneaux) : deux colonnes de lecture sur ordinateur. */
  await page.goto(BASE + "/sources", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  const colonnes = await page.evaluate(() => { const e = document.querySelector('[data-bureau-colonnes="1"]'); return e ? getComputedStyle(e).columnCount : null; });
  verifier(colonnes === "2", `page de détail : deux colonnes de lecture (column-count ${colonnes})`);
  await contexte.close();
}

/* 2 bis. Avec une commune : le cockpit. En xl, ligne 1 en 4 + 4 + 4 et ligne 2 en 8 + 4 ; en lg, les cartes passent à la ligne. */
for (const [larg, large] of [[1440, true], [1100, false]]) {
  const { contexte, page } = await ouvrir(larg, 900, { prenom: "Test", animationsReduites: true, mode: "clair", alertes: [] }, { d: "77", c: "77284" });
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page); await page.waitForTimeout(2000);
  await page.getByTestId("barre-accueil").click();
  const td = page.getByTestId("tableau-de-bord").last();
  await td.waitFor({ timeout: 15000 }); await page.waitForTimeout(800);
  const spans = await td.locator('[data-testid="rangee"]').evaluateAll(rs => rs.map(r => [...r.children].map(c => c.getAttribute("data-testid")).join("+")));
  const attendu = ["colonnes-4+colonnes-5+colonnes-4", "colonnes-8+colonnes-4"];
  verifier(JSON.stringify(spans) === JSON.stringify(attendu), `${larg} px : rangées ${spans.join(" | ")}`);
  const ids = await td.locator('[data-testid^="widget-"]:not([data-testid="widget-source"])').evaluateAll(l => l.map(e => e.getAttribute("data-testid")));
  verifier(JSON.stringify(ids) === JSON.stringify(["widget-commune", "widget-qui-decide", "widget-votes", "widget-agenda", "widget-mot"]), `${larg} px : les cinq widgets du cockpit, dans l'ordre (${ids.join(", ")})`);
  verifier(await td.getByTestId("chiffre-cle").isVisible(), `${larg} px : le chiffre clé de la commune est visible`);
  if (!large) {
    const [a, c] = await Promise.all(["widget-commune", "widget-votes"].map(id => td.getByTestId(id).boundingBox()));
    verifier(c.y > a.y + 10, `lg : la troisième carte passe à la ligne (${Math.round(a.y)} → ${Math.round(c.y)})`);
  }
  if (large && CAP) await page.screenshot({ path: CAP + "/bureau-accueil-commune.png" });
  if (large) {
    /* Survol d'une carte (03/12/2026, décisions 4 et 6) : la carte monte de 2 px, filet ambre, main, 150 ms. */
    const carte = td.getByTestId("widget-mot");
    await carte.hover(); await page.waitForTimeout(250);
    /* 24/12/2026 (P0) : ce lecteur a demandé moins de mouvement ; la transition est alors coupée, et revient à 150 ms sans ce réglage. */
    const coupee = await carte.evaluate(e => getComputedStyle(e).transitionDuration);
    verifier(coupee.split(",").every(d => parseFloat(d) <= 0.001), `survol : aucune transition quand le lecteur demande moins de mouvement (${coupee})`);
    await page.evaluate(() => { delete document.documentElement.dataset.mouvement; });
    const [tr, ombre, curseur, duree] = await carte.evaluate(e => { const c = getComputedStyle(e); return [c.transform, c.boxShadow, c.cursor, c.transitionDuration]; });
    verifier(/matrix\(1, 0, 0, 1, 0, -2\)/.test(tr), `survol : la carte monte de 2 px (${tr})`);
    verifier(/0px 0px 0px 1px/.test(ombre), `survol : filet d'accent autour de la carte (${ombre.slice(0, 60)})`);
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

/* 2 quater. Le Parlement (décision 8) : dès 1024 px, l'hémicycle à gauche (60 %), le fil des votes à droite (40 %) ;
   un vote cliqué s'ouvre dans le panneau de droite, sans changer d'adresse ; « Tous les votes » ramène au fil.
   Scrutins servis par le test (absents du conteneur). */
{
  const SOURCE = { producteur_affiche: "Assemblée nationale (essai)", licence: "Licence Ouverte 2.0", url: "https://exemple.invalid", releve_le: "2026-11-28" };
  const scrutins = Array.from({ length: 14 }, (_, i) => String(101 + i)).map((n, i) => ({ n, d: `2026-11-${String(10 + i).padStart(2, "0")}`, t: `l'ensemble du projet de loi relatif à l'essai numéro ${n} (première lecture).`, ty: "scrutin public solennel", s: "adopté",
    dec: { pour: 300, contre: 200, abstentions: 10 }, url: "https://exemple.invalid/scrutin/" + n, lot: 0 }));
  const index = { v: 2, source: SOURCE, total_source: 14, total_publics: 14, taille_lot: 64, scrutins };
  const paquet = { v: 2, source: SOURCE, lot: 0, scrutins: scrutins.map(x => ({ ...x, u: "VTS" + x.n, groupes: [] })) };
  for (const larg of [1440, 1100]) {
    const { contexte, page, erreurs } = await ouvrir(larg, 900, { prenom: "Test", animationsReduites: true, mode: "clair", alertes: [] }, { d: "77", c: "77284" });
    await page.route("**/scrutins-index.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(index) }));
    await page.route("**/scrutins-details/0000.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(paquet) }));
    await page.goto(BASE + "/scrutins", { waitUntil: "networkidle" });
    const cartes = page.locator('[aria-label^="Scrutin n°"]');
    await cartes.first().waitFor({ timeout: 20000 });
    const g = await page.getByTestId("panneau-hemicycle").boundingBox(), d = await page.getByTestId("panneau-votes").boundingBox();
    const r = d.width / g.width;
    verifier(d.x > g.x + g.width - 1 && r > 0.6 && r < 0.72, `${larg} px : hémicycle à gauche, votes à droite, 60 / 40 (rapport ${r.toFixed(2)})`);
    verifier(await page.getByTestId("fiche-scrutin").count() === 0, `${larg} px : d'abord le fil des votes`);
    /* 28/12/2026 : même page ; seul le numéro du scrutin entre dans l'adresse, pour que « Copier le lien » le désigne. */
    const sansN = u => { const x = new URL(u); x.searchParams.delete("n"); return x.href; }, url = sansN(page.url());
    await cartes.nth(2).click(); await page.waitForTimeout(600);
    const fiche = page.getByTestId("panneau-votes").getByTestId("fiche-scrutin");
    verifier(sansN(page.url()) === url && new URL(page.url()).searchParams.get("n") === "112" && await fiche.isVisible() && (await fiche.innerText()).includes("112"), `${larg} px : le vote s'ouvre dans le panneau de droite, sans changer de page`);
    await page.getByTestId("retour-fil").click(); await page.waitForTimeout(300);
    verifier(await page.getByTestId("liste-scrutins").isVisible(), `${larg} px : « Tous les votes » ramène au fil`);
    if (larg === 1440) {
      verifier(await depassement(page) === 0, `1440 x 900, Parlement : la page ne défile pas (dépasse de ${await depassement(page)} px)`);
      if (CAP) await page.screenshot({ path: CAP + "/bureau-parlement.png" });
    }
    verifier(erreurs.length === 0, `${larg} px, Parlement : aucune erreur JavaScript` + (erreurs.length ? " (" + erreurs[0] + ")" : ""));
    await contexte.close();
  }
}

/* 2 quinquies. Zéro défilement de page à 1 440 x 900 (décision 2), et la mise en page de chaque écran clé. */
{
  const { contexte, page, erreurs } = await ouvrir(1440, 900, { prenom: "Test", animationsReduites: true, mode: "sombre", alertes: [] }, { d: "77", c: "77284" });
  for (const chemin of ["/", "/chez-vous", "/qui-decide", "/quiz"]) {
    await page.goto(BASE + chemin, { waitUntil: "networkidle" }); await page.waitForTimeout(2000);
    const dep = await depassement(page);
    /* 15/12/2026 (porteur) : l'accueil tient en semaine normale et tolère 200 px en semaine exceptionnellement chargée ;
       ce banc lit l'agenda réel du jour, d'où la tolérance sur « / » seulement. La semaine normale à zéro est gardée
       par bureau-accueil-agenda-web.mjs, qui sert ses deux semaines. Les autres écrans restent à zéro. */
    const plafond = chemin === "/" ? 200 : 0;
    verifier(dep <= plafond, `1440 x 900, ${chemin} : la page ne défile pas au-delà de ${plafond} px (dépasse de ${dep} px)`);
    if (CAP) await page.screenshot({ path: `${CAP}/bureau-${chemin === "/" ? "cockpit" : chemin.slice(1)}.png` });
    if (chemin === "/chez-vous") {
      const w = await page.getByTestId("colonnes-commune").locator(':scope > [data-testid^="colonne-"]').evaluateAll(es => es.map(e => e.getBoundingClientRect().width));
      const t = w.reduce((a, b) => a + b, 0);
      /* 09/12/2026 (porteur, mega-patch v3 : le budget plus large) : 3 / 5 / 3, soit 27 / 45 / 27 (au lieu de 30 / 40 / 30). */
      verifier(w.length === 3 && Math.abs(w[0] / t - 3 / 11) < 0.02 && Math.abs(w[1] / t - 5 / 11) < 0.02, `Ma commune : trois colonnes 27 / 45 / 27 (${w.map(x => Math.round(x / t * 100)).join(" / ")})`);
      verifier(await page.getByTestId("chiffre-dette").isVisible() && await page.getByTestId("chiffre-heros").isVisible(), "Ma commune : le chiffre héros et la dette par habitant, sans défiler");
      /* V10 P0-2 bis (audit § 4.4 bis) : la dette est un STOCK, les recettes et l'investissement des FLUX d'une année ;
         trois lignes identiques les faisaient comparer comme des grandeurs de même nature. */
      const tuiles = (await page.getByTestId("panneau-budget").innerText()).replace(/\s+/g, " ");
      verifier(/En \d{4}, [^.]+ a investi/.test(tuiles) && !/Recettes/.test(tuiles), "Ma commune : l'investissement dit son année ; les recettes sont dans Finances");
      verifier(/Fin \d{4}, [^.]+ devait encore/.test(tuiles), "Ma commune : la dette dit qu'elle reste due à la fin de l'année (un stock, pas une dépense de l'année)");
    }
    if (chemin === "/qui-decide") {
      await page.getByTestId("legende-niveau").nth(2).click(); await page.waitForTimeout(300);
      verifier(/Département|départemental/i.test(await page.getByTestId("panneau-detail-niveau").innerText()), "Qui décide : un cercle choisi montre son détail à droite");
    }
    if (chemin === "/quiz") {
      const pos = await page.getByTestId("quiz-reponses").locator('[role="radio"]').evaluateAll(es => es.map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.height)]; }));
      const xs = new Set(pos.map(p => p[0])), ys = new Set(pos.map(p => p[1]));
      verifier(pos.length === 4 && xs.size === 2 && ys.size === 2 && pos.every(p => p[2] >= 96), `Quiz : réponses en grille 2 x 2, 96 px de haut (${JSON.stringify(pos)})`);
    }
  }
  await page.goto(BASE + "/finances", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  verifier(/\/chez-vous/.test(page.url()), `/finances mène à Ma commune sur ordinateur (${page.url().replace(BASE, "")})`);
  verifier(erreurs.length === 0, "1440 px, écrans clés : aucune erreur JavaScript" + (erreurs.length ? " (" + erreurs[0] + ")" : ""));
  await contexte.close();
}

/* 2 sexies. L'INTERFACE VIVANTE (porteur, 03/12/2026) : aucune page plus large que l'écran, cartes avec ombre, section
   « Explorer », info-bulles au survol, lien vers la fiche du député, illustration des états vides, logo des deux thèmes. */
{
  for (const [larg, mode] of [[1440, "sombre"], [1024, "clair"]]) {
    const { contexte, page, erreurs } = await ouvrir(larg, 900, { prenom: "Test", animationsReduites: true, mode, alertes: [] }, { d: "77", c: "77284" });
    for (const chemin of ["/", "/chez-vous", "/qui-decide", "/scrutins", "/quiz", "/outils", "/elus", "/a-venir", "/sources", "/presidentielle-2027"]) {
      await page.goto(BASE + chemin, { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
      const [l, f] = await page.evaluate(() => [Math.max(document.documentElement.scrollWidth, document.body.scrollWidth), window.innerWidth]);
      verifier(l <= f, `${larg} px, ${chemin} : aucun défilement horizontal (${l} px pour ${f})`);
    }
    await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
    const anneau = await page.getByTestId("barre-navigation").getByTestId("logo-anneau").evaluate(e => getComputedStyle(e).borderTopColor);
    /* 08/12/2026 (porteur, « currentColor ») : une seule couleur, celle du texte (noir en clair d'ordinateur, ivoire en sombre). */
    const attendu = mode === "sombre" ? "rgb(250, 250, 250)" : "rgb(0, 0, 0)";
    verifier(anneau === attendu, `${mode} : l'anneau du logo a la couleur du texte (${anneau}, attendu ${attendu})`);
    if (larg === 1440) {
      verifier(await page.getByTestId("explorer-sujet").count() === 5, `Explorer : cinq sujets (${await page.getByTestId("explorer-sujet").count()})`);
      const ombres = await page.locator("[data-carte]").evaluateAll(es => es.filter(e => getComputedStyle(e).boxShadow !== "none").length);
      verifier(ombres >= 5, `les cartes du cockpit ont une ombre (${ombres})`);
      await page.goto(BASE + "/chez-vous", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
      await page.getByTestId("info-bulle").first().hover(); await page.waitForTimeout(300);
      const bulle = await page.getByTestId("info-bulle-texte").first().innerText().catch(() => "");
      verifier(bulle.length > 20, `info-bulle au survol : « ${bulle.slice(0, 50)} »`);
      if (await page.getByTestId("lien-depute").count()) {
        await page.getByTestId("lien-depute").click(); await page.waitForTimeout(800);
        verifier(/\/elu/.test(page.url()), `le nom du député mène à sa fiche (${page.url().replace(BASE, "")})`);
      } else console.log("note  pas de vote du député dans ces données : lien non contrôlé");
      await page.goto(BASE + "/scrutins", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
      verifier(await page.getByTestId("illustration-vide").first().isVisible(), "état vide : une illustration, pas seulement du texte");
    }
    verifier(erreurs.length === 0, `${larg} px, interface vivante : aucune erreur JavaScript` + (erreurs.length ? " (" + erreurs[0] + ")" : ""));
    await contexte.close();
  }
}

/* 3. Mobile : rien ne change. */
{
  const { contexte, page } = await ouvrir(390, 844, { prenom: "Test", animationsReduites: true, mode: "clair", alertes: [] });
  await page.goto(BASE + "/qui-decide", { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
  verifier(await page.getByTestId("barre-navigation").count() === 0, "390 px : pas de barre latérale");
  verifier(await page.getByRole("tab").count() >= 4, "390 px : la barre d'onglets est là");
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page); await page.waitForTimeout(1200);
  verifier(await page.getByTestId("tableau-de-bord").count() === 0, "390 px : l'accueil mobile, pas le tableau de bord");
  await contexte.close();
}
/* 3 bis. Refonte desktop (03/12/2026) : à 390 px, aucun écran en panneaux ; /finances reste l'écran du budget. */
{
  const { contexte, page } = await ouvrir(390, 844, { prenom: "Test", animationsReduites: true, mode: "clair", alertes: [] }, { d: "77", c: "77284" });
  for (const [chemin, id] of [["/chez-vous", "page-commune"], ["/qui-decide", "page-qui-decide"], ["/scrutins", "page-parlement"]]) {
    await page.goto(BASE + chemin, { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
    verifier(await page.getByTestId(id).count() === 0, `390 px, ${chemin} : l'écran mobile, pas les panneaux`);
  }
  await page.goto(BASE + "/finances", { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
  verifier(/\/finances/.test(page.url()), "390 px : /finances reste l'écran du budget");
  await page.goto(BASE + "/quiz", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  const xs = await page.locator('[role="radio"]').evaluateAll(es => new Set(es.map(e => Math.round(e.getBoundingClientRect().x))).size);
  verifier(xs === 1, `390 px, quiz : réponses en liste verticale (${xs} colonne)`);
  await contexte.close();
}

await navigateur.close();
console.log(echecs === 0 ? "bureau : zéro échec" : `bureau : ${echecs} échec(s)`);
process.exit(echecs === 0 ? 0 : 1);
