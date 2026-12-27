/* REFONTE UX DESKTOP FINALE (porteur, 08/12/2026, branche fix/desktop-ux-final). Mesurée à 1440 x 900, comme le porteur
 * l'a testée sur son PC. Chaque décision a son contrôle, écrit AVANT le correctif et vu rouge sur main :
 *   1. Thème clair de l'ORDINATEUR (le mobile clair ne bouge pas, décision du 08/12) : fond #FFFFFF, cartes #F4F4F5
 *      avec filet #E4E4E7, texte #000000, liens noirs et gras, boutons d'action #18181B, plus aucun ambre.
 *   2. Logo à une seule couleur, celle du texte autour (« currentColor ») : noir sur fond blanc, blanc sur fond noir.
 *   3. Ma commune : barres de l'évolution visibles (3:1 contre la carte, WCAG 1.4.11) ; Ville et maire à gauche, Budget
 *      au centre, Actu à droite ; les liens d'action sont de vrais boutons ; toujours zéro défilement de page.
 *   4. Qui décide : la phrase du niveau choisi vient MOT POUR MOT de src/lib/echelons-definitions.json.
 *   5. Parlement : la phrase des deux chambres (corrigée, art. 45, décision du 08/12) au-dessus d'un hémicycle réduit
 *      de moitié ; « Assemblée / Sénat » et « Votes / Questions » alignés.
 *   6. Questions au Gouvernement : liste verticale en accordéon, la Question (et son député) puis la Réponse ;
 *      « Lire la réponse complète » lisible dans les deux thèmes.
 * Les groupes de l'Assemblée et les questions sont des DONNÉES D'ESSAI servies ici (page.route), jamais réelles.
 * Usage : node apps/mobile/tests/desktop-ux-final-web.mjs http://localhost:8811 [dossier-captures] */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const { chromium } = createRequire(process.cwd() + "/")("playwright");

const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
if (CAP) fs.mkdirSync(CAP, { recursive: true });
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const DEFINITIONS = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, "../src/lib/echelons-definitions.json"), "utf8"));
const PHRASE_PARLEMENT = "Les deux chambres votent les lois. En cas de désaccord, le Gouvernement peut donner le dernier mot à l'Assemblée.";

/* ---- données d'essai ---- */
const REP = { RN: 123, LFI: 71, EPR: 91, SOC: 66, LR: 49, DEM: 36, HOR: 34, "LÉ": 38, GDR: 17, LIOT: 22, NI: 28 };
const groupes = {}; let k = 0;
for (const [g, n] of Object.entries(REP)) for (let i = 0; i < n; i++) groupes["PA" + String(++k).padStart(5, "0")] = { groupe: g };
const SRC = { producteur: "Assemblée nationale (ESSAI)", licence: "Licence Ouverte 2.0", url: "https://data.assemblee-nationale.fr/", producteur_affiche: "Assemblée nationale (ESSAI)", releve_le: "2026-12-07" };
const q = (uid, n, nom) => ({ uid, n, d: "2026-12-0" + n, auteur: { ref: null, nom }, groupe: { nom: "Groupe d'essai", abrege: null, couleur: "#6B7280" }, ministere: "Ministère d'essai", url: "https://www.assemblee-nationale.fr/dyn/17/questions/" + uid, lot: 0 });
const QS = [q("QAG1", "1", "Député d'essai Alpha"), q("QAG2", "2", "Députée d'essai Bêta"), q("QAG3", "3", "Député d'essai Gamma")];
const LONGUE = "Le Gouvernement a décidé de porter à 1 200 euros par an l'aide à la rénovation des logements anciens. Cette aide s'adresse aux ménages modestes et aux propriétaires occupants, selon le décret n° 2026-12. Elle sera versée par l'Agence nationale de l'habitat, sans avance de frais. Le ministre a rappelé ce calendrier devant la commission. Nous poursuivrons le dialogue avec les collectivités. Les dossiers déposés avant le 1er janvier seront instruits en priorité par l'Agence nationale de l'habitat.";
const LOT = QS.map((x, i) => ({ ...x, question: `ESSAI — Question ${i + 1} : quelles aides pour la rénovation des logements anciens ?`, reponse: "ESSAI — " + LONGUE, reponsePublieeLe: "2026-12-05" }));

const navigateur = await chromium.launch();
async function ouvrir(mode, largeur = 1440, hauteur = 900) {
  const ctx = await navigateur.newContext({ viewport: { width: largeur, height: hauteur }, colorScheme: mode === "clair" ? "light" : "dark", serviceWorkers: "block" });
  await ctx.addInitScript(m => {
    localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, animationsReduites: true, mode: m, alertes: [] }));
    localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77284" }));
  }, mode);
  await ctx.route("**/data/deputes-groupes.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ source: SRC, genere_le: "2026-12-07", groupes }) }));
  await ctx.route("**/data/questions-gouvernement-index.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ v: 1, source: SRC, total: 3, taille_lot: 64, questions: QS }) }));
  await ctx.route("**/data/questions-gouvernement/0000.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ v: 1, source: SRC, lot: 0, questions: LOT }) }));
  const page = await ctx.newPage();
  const erreurs = []; page.on("pageerror", e => erreurs.push(String(e.message || e).slice(0, 160)));
  return { ctx, page, erreurs };
}
const aller = async (page, chemin, attente = 2500) => { await page.goto(BASE + chemin, { waitUntil: "networkidle" }); await page.waitForTimeout(attente); };

/* Outils de mesure, injectés dans la page : couleur calculée, fond effectif (premier ancêtre opaque), contraste WCAG. */
const OUTILS = () => {
  const rgb = c => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(",").map(Number); return { r: v[0], g: v[1], b: v[2], a: v[3] ?? 1 }; };
  const lum = ({ r, g, b }) => { const f = x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const fond = e => { for (let n = e; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c && c.a > 0.5) return c; } return { r: 255, g: 255, b: 255, a: 1 }; };
  const hex = c => "#" + [c.r, c.g, c.b].map(v => v.toString(16).padStart(2, "0")).join("").toUpperCase();
  window.__m = { rgb, contraste, fond, hex };
};
const mesurer = (page, fn, arg) => page.evaluate(([src, a]) => { (0, eval)("(" + src + ")")(); return (0, eval)("(" + a.fn + ")")(a.arg); }, [OUTILS.toString(), { fn: fn.toString(), arg }]);

/* ============ 1 + 2 + 3. Ma commune, clair ============ */
{
  const { ctx, page, erreurs } = await ouvrir("clair");
  await aller(page, "/chez-vous");
  await page.getByTestId("page-commune").waitFor({ timeout: 15000 });
  const t = await mesurer(page, () => {
    const { rgb, hex } = window.__m;
    const html = hex(rgb(getComputedStyle(document.documentElement).backgroundColor));
    const carte = document.querySelector('[data-testid="panneau-budget"]'); const cs = carte ? getComputedStyle(carte) : null;
    const titre = [...document.querySelectorAll('h1, [role="heading"][aria-level="1"]')].find(e => e.getBoundingClientRect().width > 0);
    /* Aucun ambre (ADR 0018, clair et sombre, lus en rgb) : ni texte, ni fond, ni filet, ni icône. */
    const ambre = [...document.querySelectorAll("body *")].filter(e => { const s = getComputedStyle(e); return [s.color, s.backgroundColor, s.borderTopColor, s.fill].some(c => /154, 91, 19|232, 155, 74/.test(c)) && e.getBoundingClientRect().width > 0; }).length;
    const liens = [...document.querySelectorAll('[data-testid="page-commune"] [role="link"]')].filter(e => e.getBoundingClientRect().width > 0 && !e.closest('[data-testid="date-donnee"]') && getComputedStyle(e).backgroundColor === "rgba(0, 0, 0, 0)" && (e.innerText || "").trim().length > 3)
      .map(e => { const txt = [...e.querySelectorAll("*")].filter(n => !n.children.length && (n.innerText || "").trim().length > 2).sort((x, y) => y.innerText.length - x.innerText.length)[0]; const s = txt ? getComputedStyle(txt) : null; return s ? { c: hex(rgb(s.color)), w: /Bold/.test(s.fontFamily) ? 700 : Number(s.fontWeight), t: txt.innerText.trim() } : null; }).filter(Boolean);
    return { html, carte: cs && hex(rgb(cs.backgroundColor)), filet: cs && cs.borderTopWidth + " " + hex(rgb(cs.borderTopColor)), titre: titre && hex(rgb(getComputedStyle(titre).color)), ambre, liens };
  });
  verifier(t.html === "#FFFFFF", `clair ordinateur : fond #FFFFFF (${t.html})`);
  verifier(t.carte === "#F4F4F5" && t.filet === "1px #E4E4E7", `clair ordinateur : carte #F4F4F5 et filet 1 px #E4E4E7 (${t.carte}, ${t.filet})`);
  verifier(t.titre === "#000000", `clair ordinateur : texte #000000 (titre ${t.titre})`);
  verifier(t.ambre === 0, `clair ordinateur : plus aucun ambre ni marron à l'écran (${t.ambre} éléments)`);
  verifier(t.liens.length > 0 && t.liens.every(l => l.c === "#000000" && l.w >= 700), `clair ordinateur : liens noirs et gras (${JSON.stringify(t.liens.slice(0, 4))})`);

  /* Les liens d'action deviennent de vrais boutons, gris très foncé #18181B. */
  const actions = ["Qui décide quoi chez moi", "Voir les élus qui votent ce budget", "Comprendre ce vote", "Le budget en détail"];
  const b = await mesurer(page, noms => noms.map(n => {
    const { rgb, hex } = window.__m;
    const e = [...document.querySelectorAll('[role="button"]')].find(x => (x.innerText || "").trim().startsWith(n) && x.getBoundingClientRect().width > 0);
    if (!e) return { n, absent: true };
    const r = e.getBoundingClientRect();
    return { n, fond: hex(rgb(getComputedStyle(e).backgroundColor)), h: Math.round(r.height) };
  }), actions);
  /* 27/12/2026 (porteur) : une seule action pleine ; les trois autres en contour, même taille. */
  verifier(b.every(x => !x.absent && x.h >= 44) && b.filter(x => x.fond === "#18181B").map(x => x.n).join() === "Voir les élus qui votent ce budget", `Ma commune : une seule action pleine (#18181B), toutes à 44 px au moins (${JSON.stringify(b)})`);

  /* Ordre des colonnes : Ville/Maire à gauche, Budget au centre, Actu à droite ; le Repère du jour est dans l'actu. */
  const o = await mesurer(page, () => {
    const x = id => { const e = document.querySelector(`[data-testid="${id}"]`); return e ? Math.round(e.getBoundingClientRect().left) : null; };
    const dans = (id, txt) => { const e = document.querySelector(`[data-testid="${id}"]`); return !!e && (e.innerText || "").includes(txt); };
    return { qui: x("panneau-qui"), budget: x("panneau-budget"), actu: x("panneau-actus"), repereAdroite: dans("panneau-actus", "REPÈRE DU JOUR") || dans("panneau-actus", "Repère du jour"), maireAgauche: dans("panneau-qui", "Maire") };
  });
  verifier(o.qui < o.budget && o.budget < o.actu && o.maireAgauche && o.repereAdroite, `Ma commune : Ville/Maire à gauche, Budget au centre, Actu (avec le Repère du jour) à droite ${JSON.stringify(o)}`);

  /* Les barres de l'évolution : chacune à 3:1 au moins contre la carte (WCAG 1.4.11). Depuis le 10/12/2026, dans
     l'accordéon « Plus de détails sur le budget » (aucun défilement dans une carte). */
  await page.getByTestId("budget-details").click(); await page.waitForTimeout(400);
  const barres = await mesurer(page, () => {
    const { rgb, contraste, fond } = window.__m;
    const ev = document.querySelector('[data-testid="evolution-depenses"]'); if (!ev) return null;
    return [...ev.querySelectorAll('[data-testid="barre-evolution"]')]
      .map(e => Math.round(contraste(rgb(getComputedStyle(e).backgroundColor), fond(e.parentElement)) * 100) / 100);
  });
  verifier(barres && barres.length >= 2 && barres.every(c => c >= 3), `clair : barres de l'évolution visibles, contraste contre la carte ${JSON.stringify(barres)} (seuil 3:1)`);

  /* Toujours zéro défilement de page, accordéon refermé (ouvert, la page défile : c'est voulu, docs/DESIGN.md). */
  await page.getByTestId("budget-details").click(); await page.waitForTimeout(400);
  const deborde = await page.evaluate(() => { let p = 0; for (const e of document.querySelectorAll("*")) { const r = e.getBoundingClientRect(); if (r.width > innerWidth * 0.6 && e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)) p = Math.max(p, e.scrollHeight - e.clientHeight); } return p; });
  verifier(deborde === 0, `Ma commune : aucun défilement de page à 1440 x 900 (${deborde} px)`);

  /* Le logo : une seule couleur, celle du texte de la barre latérale (noir sur fond blanc). */
  const logo = await mesurer(page, () => {
    const { rgb, hex } = window.__m;
    const barre = document.querySelector('[data-testid="barre-navigation"]');
    const l = barre && barre.querySelector('[data-testid="logo"]'); if (!l) return null;
    const anneau = l.querySelector('[data-testid="logo-anneau"]');
    const point = l.lastElementChild !== anneau ? l.lastElementChild : null;
    const c = x => hex(rgb(x));
    const f = window.__m.fond(barre);
    return { contour: c(getComputedStyle(l).borderTopColor), anneau: anneau ? c(getComputedStyle(anneau).borderTopColor) : null, point: point ? c(getComputedStyle(point).backgroundColor) : null, fond: hex(f), ecart: Math.round(window.__m.contraste(f, { r: 0, g: 0, b: 0 }) * 10) / 10 };
  });
  verifier(logo && logo.contour === "#000000" && logo.anneau === "#000000" && logo.point === "#000000" && logo.ecart >= 15,
    `logo clair : noir sur fond blanc, une seule couleur pour le contour, l'anneau et le point ${JSON.stringify(logo)}`);
  if (CAP) await page.screenshot({ path: `${CAP}/commune-clair.png` });
  verifier(erreurs.length === 0, `Ma commune clair : aucune erreur JavaScript (${erreurs.join(" | ")})`);

  /* 4. Qui décide : la phrase de chaque cercle, mot pour mot depuis la table. */
  await aller(page, "/qui-decide");
  await page.getByTestId("page-qui-decide").waitFor({ timeout: 15000 });
  const NOMS = { ville: "Commune", agglo: "Interco", dept: "Département", region: "Région", france: "Parlement" };
  const vus = [];
  for (const [cle, nom] of Object.entries(NOMS)) {
    const bouton = page.getByTestId("legende-niveau").filter({ hasText: nom }).first();
    if (!(await bouton.count())) { vus.push(`${cle}: pas de cercle`); continue; }
    await bouton.click(); await page.waitForTimeout(300);
    const panneau = await page.getByTestId("panneau-detail-niveau").innerText();
    vus.push(`${cle}: ${panneau.includes(DEFINITIONS[cle].definition) ? "ok" : "ABSENTE"}`);
  }
  verifier(vus.length === 5 && vus.every(v => v.endsWith("ok")), `Qui décide : chaque cercle affiche sa phrase de echelons-definitions.json (${vus.join(", ")})`);
  if (CAP) { await page.getByTestId("legende-niveau").first().click(); await page.waitForTimeout(300); await page.screenshot({ path: `${CAP}/qui-decide-clair.png` }); }

  /* 5. Parlement. */
  await aller(page, "/scrutins");
  await page.getByTestId("page-parlement").waitFor({ timeout: 15000 });
  const p = await mesurer(page, phrase => {
    const tout = [...document.querySelectorAll("body *")].filter(e => !e.children.length && (e.innerText || "").trim() === phrase && e.getBoundingClientRect().width > 0)[0];
    const hemi = document.querySelector('[data-testid="hemicycle-dessin"]');
    const panneau = document.querySelector('[data-testid="panneau-hemicycle"]');
    const ch = document.querySelector('[data-testid="choix-chambre"]'), og = document.querySelector('[data-testid="onglets-parlement"]');
    const r = e => (e ? e.getBoundingClientRect() : null);
    return { phrase: tout ? Math.round(r(tout).bottom) : null, hemiHaut: hemi ? Math.round(r(hemi).top) : null, hemiLarge: hemi ? Math.round(r(hemi).width) : null, panneau: panneau ? Math.round(r(panneau).width) : null,
      chambre: ch ? [Math.round(r(ch).top), Math.round(r(ch).height)] : null, onglets: og ? [Math.round(r(og).top), Math.round(r(og).height)] : null };
  }, PHRASE_PARLEMENT);
  verifier(p.phrase !== null && p.hemiHaut !== null && p.phrase <= p.hemiHaut, `Parlement : la phrase des deux chambres est au-dessus de l'hémicycle ${JSON.stringify(p)}`);
  verifier(p.hemiLarge !== null && p.hemiLarge <= 320, `Parlement : l'hémicycle réduit de moitié (640 → 320 px au plus ; mesuré ${p.hemiLarge})`);
  verifier(p.chambre && p.onglets && Math.abs(p.chambre[0] - p.onglets[0]) <= 1 && Math.abs(p.chambre[1] - p.onglets[1]) <= 1,
    `Parlement : « Assemblée / Sénat » et « Votes / Questions » alignés, même hauteur (${JSON.stringify([p.chambre, p.onglets])})`);
  if (CAP) await page.screenshot({ path: `${CAP}/parlement-clair.png` });
  await ctx.close();
}

/* ============ 6. Questions au Gouvernement, dans les deux thèmes ============ */
for (const mode of ["clair", "sombre"]) {
  const { ctx, page } = await ouvrir(mode);
  await aller(page, "/scrutins");
  await page.getByRole("tab", { name: "Questions au Gouvernement" }).click(); await page.waitForTimeout(1500);
  verifier(await page.getByTestId("page-parlement").count() === 1, `${mode} : les Questions restent dans la page Parlement de l'ordinateur (pas la page du téléphone)`);
  const liste = await mesurer(page, () => {
    const items = [...document.querySelectorAll('[data-testid="question-accordeon"]')].map(e => e.getBoundingClientRect());
    const carrousel = [...document.querySelectorAll('[data-testid="page-parlement"] *')].some(e => /auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 2);
    return { n: items.length, x: [...new Set(items.map(r => Math.round(r.left)))], vertical: items.every((r, i) => i === 0 || r.top > items[i - 1].top), carrousel };
  });
  verifier(liste.n === 3 && liste.x.length === 1 && liste.vertical && !liste.carrousel, `${mode} : questions en liste verticale, plus de carrousel horizontal ${JSON.stringify(liste)}`);
  await page.getByTestId("question-accordeon").first().click({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(1200);
  const ouverte = await mesurer(page, () => {
    const a = document.querySelector('[data-testid="question-accordeon"][aria-expanded="true"]');
    const q = document.querySelector('[data-testid="question-texte"]'), r = document.querySelector('[data-testid="question-reponse"]');
    return { ouvert: !!a, ordre: q && r ? q.getBoundingClientRect().top < r.getBoundingClientRect().top : false, auteur: q ? q.innerText : "" };
  });
  verifier(ouverte.ouvert && ouverte.ordre && /Gamma/.test(ouverte.auteur) && /ESSAI — Question 3/.test(ouverte.auteur),
    `${mode} : l'accordéon ouvre la Question (avec le nom du député) puis la Réponse (${JSON.stringify({ ...ouverte, auteur: ouverte.auteur.slice(0, 80) })})`);
  const bouton = await mesurer(page, () => {
    const { rgb, contraste, fond } = window.__m;
    const b = [...document.querySelectorAll('[role="button"]')].find(e => (e.innerText || "").trim() === "Lire la réponse complète");
    if (!b) return null;
    const txt = [...b.querySelectorAll("*")].find(n => !n.children.length) || b;
    const f = rgb(getComputedStyle(b).backgroundColor);
    return { texte: Math.round(contraste(rgb(getComputedStyle(txt).color), f) * 10) / 10, fond: Math.round(contraste(f, fond(b.parentElement)) * 10) / 10 };
  });
  verifier(bouton && bouton.texte >= 4.5 && bouton.fond >= 3, `${mode} : « Lire la réponse complète » lisible (texte ${bouton?.texte}:1, bouton contre la carte ${bouton?.fond}:1)`);
  if (CAP) await page.screenshot({ path: `${CAP}/questions-${mode}.png` });

  if (mode === "sombre") {
    /* Logo sombre : blanc sur fond noir, une seule couleur. Barres de l'évolution visibles en sombre aussi. */
    await aller(page, "/chez-vous");
    await page.getByTestId("budget-details").click(); await page.waitForTimeout(400);
    const s = await mesurer(page, () => {
      const { rgb, hex, contraste, fond } = window.__m;
      const l = document.querySelector('[data-testid="barre-navigation"] [data-testid="logo"]');
      const anneau = l && l.querySelector('[data-testid="logo-anneau"]');
      const ev = document.querySelector('[data-testid="evolution-depenses"]');
      const barres = ev ? [...ev.querySelectorAll('[data-testid="barre-evolution"]')]
        .map(e => Math.round(contraste(rgb(getComputedStyle(e).backgroundColor), fond(e.parentElement)) * 100) / 100) : null;
      return { contour: l ? hex(rgb(getComputedStyle(l).borderTopColor)) : null, anneau: anneau ? hex(rgb(getComputedStyle(anneau).borderTopColor)) : null, barres };
    });
    verifier(s.contour === "#FAFAFA" && s.anneau === "#FAFAFA", `logo sombre : blanc sur fond noir, une seule couleur ${JSON.stringify(s)}`);
    verifier(s.barres && s.barres.length >= 2 && s.barres.every(c => c >= 3), `sombre : barres de l'évolution visibles ${JSON.stringify(s.barres)} (seuil 3:1)`);
    if (CAP) await page.screenshot({ path: `${CAP}/commune-sombre.png` });
  }
  await ctx.close();
}

/* ============ Le téléphone ne bouge pas (décision du 08/12 : ordinateur seulement) ============ */
{
  const { ctx, page } = await ouvrir("clair", 390, 844);
  await aller(page, "/chez-vous");
  const fond = await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  verifier(fond === "rgb(250, 250, 250)", `téléphone clair : fond inchangé #FAFAFA (${fond})`);
  await ctx.close();
}

await navigateur.close();
console.log(echecs ? `${echecs} échec(s)` : "refonte desktop finale : zéro échec");
process.exit(echecs ? 1 : 0);
