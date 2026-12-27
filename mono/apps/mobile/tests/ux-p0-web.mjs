/* PATCH UX P0 ET LANGUE (01/12/2026, porteur ; méga-bench UX du 01/12/2026, UX-01 à UX-08, UX-12).
 * Usage : node apps/mobile/tests/ux-p0-web.mjs http://localhost:8811 [dossier-captures]
 * Ce qui est vérifié, dans un vrai navigateur, à 390 x 844 :
 *   - C1 : la question « Retenir … sur cet appareil ? » est EN TÊTE, dans le premier écran ; « Oui » garde la commune
 *     (elle revient au rechargement) ; « Pas maintenant » ne garde rien ;
 *   - l'accueil tient en 2 hauteurs d'écran au plus (Melun, Paris, Amponville) ;
 *   - la phrase « ne compare jamais deux communes » a disparu ;
 *   - l'intercommunalité : fléchage dit pour Melun (1 000 habitants et plus), ordre du tableau pour Amponville ;
 *   - la langue : « d'Amponville », « Kadir Mebarek », nom d'intercommunalité lisible ;
 *   - à 26 px, le chiffre héros tient sur une ligne et le bandeau « Cette semaine » n'est pas coupé. */
import { passerBienvenue } from "./_premier-lancement.mjs";
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch();
const ecran = async (profil) => {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: "dark", locale: "fr-FR" });
  if (profil) await ctx.addInitScript(p => localStorage.setItem("repere.profil", p), JSON.stringify(profil));
  const page = await ctx.newPage();
  return { ctx, page };
};
const choisir = async (page, nom) => {
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page);
  if (!(await page.getByLabel(/Où habitez-vous/).isVisible().catch(() => false))) await page.getByRole("button", { name: "Chercher une commune" }).first().click();
  await page.getByLabel(/Où habitez-vous/).fill(nom);
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: new RegExp("^" + nom) }).first().click();
  await page.waitForTimeout(1500);
};
/* Le conteneur qui défile, sous le centre de l'écran (l'application ne fait pas défiler la page elle-même). */
const contenu = page => page.evaluate(() => {
  let e = document.elementFromPoint(195, 420);
  while (e && !(/(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight)) e = e.parentElement;
  return e ? { h: e.scrollHeight, texte: e.innerText } : { h: 0, texte: document.body.innerText };
});
const onglet = async (page, nom) => { await page.getByText(nom, { exact: true }).last().click(); await page.waitForTimeout(1200); };
/* 15/12/2026 (V10.1 P1-3, accordéon) : sur téléphone, l'intercommunalité est repliée par défaut ; son mode d'élection est
   écrit dans le niveau déplié. Le test fait le geste du lecteur (l'ouvrir), puis relit l'écran. */
const ouvrirInterco = async page => { const n = page.locator('[aria-label*="Intercommunalité"][aria-expanded="false"]').first(); if (await n.count()) { await n.click(); await page.waitForTimeout(600); } };
const dep = page => page.evaluate(() => localStorage.getItem("repere.departement"));

/* 1. C1 : la question en tête ; « Oui » retient, le rechargement retrouve la commune */
{
  const { ctx, page } = await ecran();
  await choisir(page, "Melun");
  const q = page.getByTestId("question-retenir");
  verifier(await q.isVisible().catch(() => false), "C1 : « Retenir Melun sur cet appareil ? » est posée après le choix");
  const b = await q.boundingBox().catch(() => null);
  /* Le vrai pli est le haut de la barre d'onglets, pas le bas de l'écran : le bouton « Oui » doit finir au-dessus. */
  const pli = await page.evaluate(() => { const t = [...document.querySelectorAll('[role="tablist"], [role="tab"]')].map(e => e.getBoundingClientRect().top); return t.length ? Math.round(Math.min(...t)) : 844; });
  const oui = await page.getByRole("button", { name: "Oui, retenir Melun" }).boundingBox().catch(() => null);
  verifier(!!b && !!oui && oui.y + oui.height <= pli, `C1 : la question et son bouton « Oui » sont dans le premier écran (bouton à ${oui ? Math.round(oui.y + oui.height) : "?"} px, barre d'onglets à ${pli} px)`);
  verifier(await dep(page) === null, "C1 : avant la réponse, rien n'est gardé sur l'appareil");
  if (CAP) await page.screenshot({ path: `${CAP}/ux-p0-question-retenir.png` });
  await page.getByRole("button", { name: "Oui, retenir Melun" }).click();
  await page.waitForTimeout(500);
  verifier(/77288/.test(String(await dep(page))), "C1 : « Oui » garde la commune (repere.departement)");
  await page.reload({ waitUntil: "networkidle" }); await page.waitForTimeout(1800);
  const t = (await contenu(page)).texte;
  verifier(!/Aucune commune n'est choisie/.test(t) && /Melun/.test(t), "C1 : au rechargement, Melun est retrouvée");
  verifier(!(await page.getByTestId("question-retenir").isVisible().catch(() => false)), "C1 : une commune retenue n'est plus redemandée");
  await page.goto(BASE + "/reglages", { waitUntil: "networkidle" }); await page.waitForTimeout(800);
  verifier(await page.getByRole("button", { name: /Oublier Melun sur cet appareil/ }).isVisible().catch(() => false), "C1 : « Oublier Melun » est dans Réglages");
  await ctx.close();
}
/* 2. « Pas maintenant » ne garde rien, et ne redemande pas dans la session */
{
  const { ctx, page } = await ecran();
  await choisir(page, "Melun");
  await page.getByRole("button", { name: "Pas maintenant" }).click(); await page.waitForTimeout(400);
  verifier(!(await page.getByTestId("question-retenir").isVisible().catch(() => false)), "C1 : « Pas maintenant » retire la question");
  verifier(await dep(page) === null, "C1 : « Pas maintenant » ne garde rien");
  await onglet(page, "Budget"); await onglet(page, "Aujourd'hui");
  verifier(!(await page.getByTestId("question-retenir").isVisible().catch(() => false)), "C1 : la question ne revient pas dans la session");
  await ctx.close();
}
/* 3. L'accueil en 2 écrans au plus, la langue, la phrase retirée */
for (const nom of ["Melun", "Paris", "Amponville"]) {
  const { ctx, page } = await ecran();
  await choisir(page, nom);
  /* Première visite, question posée : la réponse héros (le chiffre) reste dans le premier écran. */
  const chiffre = await page.locator("[aria-label$='euros']").first().boundingBox().catch(() => null);
  verifier(!!chiffre && chiffre.y + chiffre.height <= 844 - 90, `accueil ${nom === "Amponville" ? "d'" : "de "}${nom}, première visite : le chiffre est dans le premier écran (bas à ${chiffre ? Math.round(chiffre.y + chiffre.height) : "?"} px)`);
  await page.getByRole("button", { name: "Pas maintenant" }).click(); await page.waitForTimeout(500);
  const c = await contenu(page);
  verifier(c.h > 0 && c.h <= 2 * 844, `accueil ${nom === "Amponville" ? "d'" : "de "}${nom} : ${c.h} px, soit ${(c.h / 844).toFixed(1)} écran(s), pour 2 au plus`);
  verifier(!/ne compare jamais deux communes/.test(c.texte), `accueil de ${nom} : la promesse contredite a disparu`);
  verifier(/Aller plus loin/i.test(c.texte), `accueil de ${nom} : « Aller plus loin » reste là`);
  if (CAP) await page.screenshot({ path: `${CAP}/ux-p0-accueil-${nom.toLowerCase()}.png` });
  /* 01/12/2026 (porteur, décision C11) : Finances aussi en 2 écrans au plus, le chiffre héros d'abord. */
  {
    await onglet(page, "Budget");
    const f = await contenu(page);
    /* 16/12/2026 (ADR 0027) : l'aperçu des projets aidés remonte sous le chiffre héros ; avec des projets publiés, le
       plafond passe à 1 900 px (mesure : Melun 1 853, Paris 1 833). Sans projet, il reste à deux écrans. */
    const aProjets = await page.getByTestId("apercu-projets").count() > 0;
    const plafond = aProjets ? 1900 : 2 * 844;
    verifier(f.h > 0 && f.h <= plafond, `Finances ${nom === "Amponville" ? "d'" : "de "}${nom} : ${f.h} px, soit ${(f.h / 844).toFixed(1)} écran(s), pour ${plafond} px au plus${aProjets ? " (aperçu des projets, ADR 0027)" : ""}`);
    const chiffreF = await page.locator("[aria-label*='par habitant et par an']").filter({ visible: true }).first().boundingBox().catch(() => null);
    verifier(!!chiffreF && chiffreF.y + chiffreF.height <= 777, `Finances ${nom === "Amponville" ? "d'" : "de "}${nom} : le chiffre héros est dans le premier écran (bas à ${chiffreF ? Math.round(chiffreF.y + chiffreF.height) : "?"} px)`);
    if (CAP) await page.screenshot({ path: `${CAP}/ux-p0-finances-${nom.toLowerCase()}.png` });
    await onglet(page, "Aujourd'hui");
  }
  /* Le lecteur qui revient (le cas le plus long) : commune retenue, prénom gardé, la proposition d'alertes affichée. */
  {
    const r = await ecran({ prenom: "Test", tailleTexte: 16, espacement: 1.5, contraste: "normal" });
    await choisir(r.page, nom);
    await r.page.getByRole("button", { name: `Oui, retenir ${nom}` }).click(); await r.page.waitForTimeout(400);
    await r.page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(r.page); await r.page.waitForTimeout(2000);
    /* 02/12/2026 (onboarding en 3 étapes) : l'application rouvre sur le tableau de bord ; la commune est à un geste.
       La longueur du tableau de bord est écrite au journal ; la règle des 2 écrans reste celle de l'accueil de la commune. */
    console.log(`info  tableau de bord, ${nom} retenue : ${(await contenu(r.page)).h} px`);
    await r.page.getByRole("button", { name: new RegExp("^Voir ce qui se passe à " + nom) }).first().click(); await r.page.waitForTimeout(2000);
    /* Règle mesurée : 2 écrans au plus une fois les questions en attente répondues (retenir, alertes) ; une question
       posée une fois, qui disparaît à la réponse, est mesurée et écrite au journal, sans bloquer. */
    const avec = (await contenu(r.page)).h;
    /* Deux exemplaires dans le DOM (l'accueil général reste monté, caché, sous la page de la commune) : le visible. */
    const proposee = await r.page.locator('[data-testid="alertes-proposition"]:visible').count() === 1;
    console.log(`info  accueil ${nom === "Amponville" ? "d'" : "de "}${nom}, rouvert, proposition d'alertes affichée : ${avec} px`);
    verifier(proposee, `accueil ${nom === "Amponville" ? "d'" : "de "}${nom}, commune retenue et rouverte : la proposition d'alertes est là`);
    if (proposee) { await r.page.getByRole("button", { name: "Être prévenu de ce qui change ?" }).filter({ visible: true }).first().click(); await r.page.waitForTimeout(400); await r.page.locator('[data-testid="alertes-refuser"]:visible').first().click(); await r.page.waitForTimeout(500); }
    const h = (await contenu(r.page)).h;
    verifier(h > 0 && h <= 2 * 844, `accueil ${nom === "Amponville" ? "d'" : "de "}${nom}, commune retenue et rouverte, alertes répondues : ${h} px, pour ${2 * 844} au plus`);
    await r.ctx.close();
  }
  if (nom === "Amponville") {
    verifier(!/\bde Amponville|que Amponville/i.test(c.texte), "élision : jamais « de Amponville » ni « que Amponville » sur l'accueil");
    await onglet(page, "Budget");
    const f = (await contenu(page)).texte;
    verifier(/d'Amponville/i.test(f) && !/\bde Amponville/i.test(f), "élision : « Où va l'argent d'Amponville ? »");
    /* 01/12/2026 (C11) : le titre « Ce qu'Amponville a dépensé » devient « Dépenses 2025 » ; l'élision reste gardée par la
       question de l'écran, ci-dessus, et par voix-web.mjs sur tous les écrans. */
  }
  if (nom === "Melun") {
    await onglet(page, "Qui décide");
    const q = (await contenu(page)).texte;
    await ouvrirInterco(page);
    const qi = (await contenu(page)).texte;
    verifier(/suffrage universel direct/.test(qi) && /fléchés/.test(qi), "intercommunalité (1 000 habitants et plus) : élus au suffrage universel direct, fléchage");
    verifier(!/Vous ne l'élisez pas directement/.test(qi), "intercommunalité : la phrase fausse a disparu");
    verifier(/Communauté d'agglomération Melun Val de Seine/i.test(q), "intercommunalité : le nom se lit (« Communauté d'agglomération Melun Val de Seine »)");
    verifier(/Kadir Mebarek/.test(q) && !/MEBAREK/.test(q), "nom propre : « Kadir Mebarek », jamais « MEBAREK »");
    if (CAP) await page.screenshot({ path: `${CAP}/ux-p0-qui-decide-melun.png` });
  }
  await ctx.close();
}
/* 3 bis. Moins de 1 000 habitants avec une intercommunalité publiée : Boissettes (440 habitants, CA Melun Val de Seine) */
{
  const { ctx, page } = await ecran();
  await choisir(page, "Boissettes");
  await onglet(page, "Qui décide");
  await ouvrirInterco(page);
  const q = (await contenu(page)).texte;
  verifier(/ordre du tableau/.test(q) && !/pas directement/.test(q) && !/suffrage universel direct/.test(q), "intercommunalité (moins de 1 000 habitants) : « ordre du tableau », pas de fléchage");
  await ctx.close();
}
/* 3 ter. Les deux étapes du budget sont passées dans Finances */
{
  const { ctx, page } = await ecran();
  await choisir(page, "Melun");
  verifier(!(await page.getByTestId("etapes-budget").first().isVisible().catch(() => false)), "accueil : les étapes du budget n'y sont plus");
  await onglet(page, "Budget");
  await page.getByRole("button", { name: /^Détail\. / }).filter({ visible: true }).first().click(); await page.waitForTimeout(400);
  verifier(/Le maire propose le budget/.test((await contenu(page)).texte), "Finances : « Le maire propose le budget », avec le nom du maire");
  await ctx.close();
}
/* 4. À 26 px (André) : le chiffre héros tient sur une ligne ; le Repère du jour n'est pas coupé */
{
  const { ctx, page } = await ecran({ niveauZoom: "france", tailleTexte: 26, espacement: 1.5, contraste: "normal", policeDyslexie: false, animationsReduites: false, modeDaltonien: false, masquerImages: false, mode: "sombre", themes: [], prenom: "", points: 0, alertes: null });
  await choisir(page, "Melun");
  await page.getByRole("button", { name: "Pas maintenant" }).click().catch(() => {});
  await page.waitForTimeout(400);
  const m = await page.evaluate(() => {
    const chiffre = [...document.querySelectorAll("[aria-label$='euros']")][0];
    const lh = chiffre ? parseFloat(getComputedStyle(chiffre).lineHeight) : 0;
    /* 01/12/2026 (lot UX-12) : le fait change chaque jour ; on lit le texte le plus long du bandeau, quel qu'il soit
       (avant : un motif sur « augmenté de », « par habitant » ou « comptes », qui ne trouvait rien un jour de vote). */
    /* 09/12/2026 (porteur) : « Cette semaine » a pris la place du Repère du jour en haut de l'accueil ; même règle. */
    const bandeau = [...document.querySelectorAll("[data-testid='bandeau-semaine']")].find(e => e.offsetParent);
    const texte = bandeau ? [...bandeau.querySelectorAll("div")].filter(d => !d.children.length && (d.textContent || "").length > 20).sort((a, b) => b.textContent.length - a.textContent.length)[0] : null;
    return { h: chiffre ? chiffre.getBoundingClientRect().height : -1, lh, coupe: texte ? texte.scrollHeight > texte.clientHeight + 2 : null };
  });
  verifier(m.h > 0 && m.h <= m.lh * 1.3, `26 px : le chiffre héros tient sur une ligne (${Math.round(m.h)} px pour une ligne de ${Math.round(m.lh)} px)`);
  /* 01/12/2026 (C11) : à 26 px, le chiffre des Finances reste dans le premier écran (avant : sous la barre d'onglets). */
  await onglet(page, "Budget");
  const f26 = await page.locator("[aria-label*='par habitant et par an']").filter({ visible: true }).first().boundingBox().catch(() => null);
  verifier(!!f26 && f26.y + f26.height <= 777, `26 px · Finances : le chiffre héros est dans le premier écran (bas à ${f26 ? Math.round(f26.y + f26.height) : "?"} px)`);
  await onglet(page, "Aujourd'hui");
  verifier(m.coupe === false, "26 px : le bandeau « Cette semaine » n'est pas coupé");
  if (CAP) await page.screenshot({ path: `${CAP}/ux-p0-a26.png` });
  await ctx.close();
}
await nav.close();
console.log(echecs ? `${echecs} échec(s)` : "ux p0 : zéro échec");
process.exit(echecs ? 1 : 0);
