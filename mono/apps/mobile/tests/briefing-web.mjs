/* BRIEFING DE LA SEMAINE (porteur, 09/12/2026, lot 2 de la V2) : l'écran « Cette semaine », ouvert depuis le Calendrier.
 * Fichiers simulés aux dates de la semaine (heure de Paris) : 4 votes récents, une délibération de Melun, un
 * vote trop ancien, un fait choisi à la main (qui ne doit pas paraître). La règle garde 5 éléments, dont la délibération, et elle est écrite.
 * Sans rien de récent : une phrase vraie, aucune liste vide (invariant 5).
 * Usage : node apps/mobile/tests/briefing-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const jour = n => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(Date.now() - n * 864e5));
const SCRUTINS = { scrutins: [1, 2, 3, 4].map(n => ({ n: String(4000 + n), d: jour(n % 2), t: `Scrutin public numéro ${n} sur le projet de loi` })).concat([{ n: "3990", d: jour(9), t: "Scrutin ancien" }]) };
/* Un fil choisi à la main, servi exprès : il ne doit plus apparaître (porteur, 26/12/2026). */
const EVENEMENTS = { r: [{ id: "budget-test", d: jour(3), t: "Le budget primitif du département est voté" }] };
const DELIB = { v: 1, maj: jour(0), source: { producteur: "Test", schema: "scdl" }, decisions: [{ id: "d1", insee: "77288", date: jour(2), numero: "2026-120", sujet: "Approbation du plan local d'urbanisme", matiere: null, lien_source: null, jeu: null }] };
const navigateur = await chromium.launch();
for (const avec of [true, false]) {
  const ctx = await navigateur.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const json = o => r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(o) });
  await ctx.route(/\/data\/scrutins\.json/, avec ? json(SCRUTINS) : json({ scrutins: [] }));
  await ctx.route(/\/data\/evenements\.json/, avec ? json(EVENEMENTS) : json({ r: [] }));
  await ctx.route(/\/data\/deliberations\/77\.json/, avec ? json(DELIB) : r => r.fulfill({ status: 404, body: "" }));
  const page = await ctx.newPage();
  const erreurs = []; page.on("pageerror", e => erreurs.push(String(e.message || e).slice(0, 160)));
  if (avec) {
    /* 09/12/2026, 22 h 10 (porteur) : sur l'accueil, à la place du Repère du jour, et l'accueil tient en 2 écrans.
       Sans le paquet de délibérations simulé : avec lui, Melun aurait la carte « Délibérations », qui dépasse les
       2 écrans par décision du porteur (#104) ; ce n'est pas ce que l'on mesure ici. */
    await ctx.unroute(/\/data\/deliberations\/77\.json/);
    await ctx.route(/\/data\/deliberations\/77\.json/, r => r.fulfill({ status: 404, body: "" }));
    await page.goto(BASE + "/chez-vous", { waitUntil: "networkidle" }); await page.waitForTimeout(3000);
    const b = await page.getByTestId("bandeau-semaine").innerText().catch(() => "");
    verifier(/^CETTE SEMAINE · 4 PUBLICATIONS\nVote à l'Assemblée, \d+\s\S+\s20\d\d(?! :)/.test(b), `accueil : le bandeau « Cette semaine » en tête (${b.replace(/\n/g, " | ")})`);
    verifier(await page.getByRole("button", { name: "Ouvrir le Repère du jour" }).count() === 0, "accueil du téléphone : plus de bandeau du Repère du jour");
    const h = await page.evaluate(() => { let e = document.elementFromPoint(195, 420); while (e && !(/(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight)) e = e.parentElement; return e ? e.scrollHeight : 0; });
    verifier(h > 0 && h <= 2 * 844, `accueil de Melun avec 4 publications : 2 écrans au plus (${h} px)`);
    await page.getByTestId("bandeau-semaine").click(); await page.waitForTimeout(2000);
    verifier(/\/semaine$/.test(page.url()), "le bandeau ouvre « Cette semaine »");
    await ctx.unroute(/\/data\/deliberations\/77\.json/);
    await ctx.route(/\/data\/deliberations\/77\.json/, json(DELIB));
    await page.goto(BASE + "/a-venir", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
    await page.getByTestId("lien-semaine").click(); await page.waitForTimeout(2500);
    verifier(/\/semaine$/.test(page.url()), `le Calendrier ouvre « Cette semaine » (${page.url()})`);
  } else {
    await page.goto(BASE + "/semaine", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  }
  const el = page.getByTestId("briefing-element");
  const n = await el.count();
  /* 16/12/2026 : chaque carte commence par l'icône de sa sorte (une police d'icônes : un caractère de la zone privée
     Unicode, U+E000 à U+F8FF, que innerText recopie). On compare le texte lu, sans ces glyphes ni les espaces de bord :
     la carte commence toujours par « Délibération », « Budget »… */
  const textes = (await el.allInnerTexts()).map(t => t.replace(/[\uE000-\uF8FF]/g, "").trim());
  const phrase = await page.getByTestId("briefing-phrase").innerText().catch(() => "");
  if (avec) {
    verifier(n === 5, `5 éléments au plus (${n})`);
    verifier(textes.some(t => /^Délibération/.test(t) && /plan local d'urbanisme/.test(t)), "la délibération de la commune a sa place malgré 4 votes plus récents");
    verifier(!textes.some(t => /budget primitif du département/.test(t)), "le fil choisi à la main n'apparaît pas");
    verifier(!textes.some(t => /Scrutin ancien/.test(t)), "rien d'avant les 7 derniers jours");
    verifier(textes.every(t => /\d{1,2}(er)? [a-zéû]+ 20\d\d/.test(t)), "chaque élément porte sa date en toutes lettres");
    verifier(/Rien n'est classé par importance/.test(await page.getByTestId("briefing-regle").innerText()), "la règle est écrite à l'écran");
    verifier(phrase === "5 publications ces 7 derniers jours.", `phrase de tête (${phrase})`);
    /* 16/12/2026 (porteur, chantier 4.2) : des cartes cliquables, un titre de page à taille de question, la méthode repliée. */
    const liens = await el.evaluateAll(es => es.map(e => ({ liens: e.querySelectorAll('a, [role="link"]').length,
      imbriques: [...e.querySelectorAll('a, [role="link"]')].filter(l => l.querySelector('a, button, [role="link"], [role="button"]')).length,
      nom: (e.querySelector('a, [role="link"]') || {}).getAttribute?.("aria-label") || "" })));
    verifier(liens.every(x => x.liens === 1 && x.imbriques === 0 && /Ouvrir la fiche$/.test(x.nom)), `chaque carte est UN lien vers sa fiche, sans commande imbriquée (${JSON.stringify(liens.map(x => x.liens + "/" + x.imbriques))})`);
    const h1 = page.getByRole("heading", { name: "Publié ces 7 derniers jours" }).first();
    const taille = await h1.evaluate(e => parseFloat(getComputedStyle(e).fontSize)).catch(() => 99);
    verifier(taille <= 28, `le titre de la page n'est plus une affiche (${taille} px, 28 au plus)`);
    const methode = page.getByRole("button", { name: /Comment cette liste est faite/ });
    verifier(await methode.count() === 1 && await methode.getAttribute("aria-expanded") === "false", "la méthode et les sources se déplient (aria-expanded)");
    await page.screenshot({ path: "/tmp/briefing.png" });
  } else {
    verifier(n === 0 && /^Repère n'a rien à montrer pour ces 7 derniers jours[^]*Cela ne signifie pas/.test(phrase), `sans rien de récent : une phrase vraie, aucune liste (${phrase})`);
  }
  verifier(!erreurs.length, `aucune erreur de page (${erreurs.join(" | ")})`);
  await ctx.close();
}
/* 16/12/2026, 12 h 21 (porteur) : « le seuil de caractères ne doit pas remplacer le garde-fou visuel ». Propriété mesurée
   sur le rendu, quelle que soit la règle du composant : un titre coupé à l'écran (contenu plus haut que sa boîte) a
   TOUJOURS « Lire tout » dans sa carte ; un titre sans bouton est entier. Titres : 120 caractères, 60 tout juste, 59, et
   un mot très long sans espace ; texte de 16 px puis réglage de lecture à 24 px, à 390 et 320 px. */
for (const [larg, taille] of [[390, 16], [390, 24], [320, 24]]) {
  const T = ["Projet de loi relatif à la résilience des infrastructures critiques et au renforcement de la cybersécurité nationale",
    "Proposition de loi visant à renforcer la sécurité des piétons",
    "Projet de loi de finances rectificative pour l'année deux mille",
    "Anticonstitutionnellementinterministérielleréglementation"];
  const LONGS = { scrutins: T.map((t, i) => ({ n: String(4100 + i), d: jour(i % 2), t })) };
  const ctx = await navigateur.newContext({ viewport: { width: larg, height: 844 }, serviceWorkers: "block" });
  await ctx.addInitScript(t => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [], tailleTexte: t })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); }, taille);
  await ctx.route(/\/data\/scrutins\.json/, r => r.fulfill({ json: LONGS }));
  await ctx.route(/\/data\/evenements\.json/, r => r.fulfill({ json: { r: [] } }));
  await ctx.route(/\/data\/deliberations\/77\.json/, r => r.fulfill({ status: 404, body: "" }));
  const page = await ctx.newPage();
  await page.goto(BASE + "/semaine", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  const cartes = await page.getByTestId("briefing-element").evaluateAll(es => es.map(e => {
    const t = e.querySelector('[data-testid="briefing-titre"]');
    const coupe = t ? (t.scrollHeight > t.clientHeight + 1 || t.scrollWidth > t.clientWidth + 1) : false;
    const bouton = [...e.querySelectorAll('[role="button"]')].some(b => /Lire tout/.test(b.getAttribute("aria-label") || b.textContent));
    return { n: (t && t.textContent || "").length, coupe, bouton };
  }));
  const fautifs = cartes.filter(c => c.coupe && !c.bouton);
  verifier(cartes.length === T.length && fautifs.length === 0, `${larg} px, texte ${taille} px : aucun titre coupé sans « Lire tout » (${cartes.map(c => `${c.n} car. ${c.coupe ? "coupé" : "entier"}${c.bouton ? " + bouton" : ""}`).join(" ; ")})`);
  await ctx.close();
}
await navigateur.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
