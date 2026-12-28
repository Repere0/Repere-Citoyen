/* QUI DÉCIDE TIENT EN 2 ÉCRANS SUR TÉLÉPHONE (V10.1 P1-3, décision du porteur du 15/12/2026). Mesuré avant : 2 913 px
 * (3,5 écrans) à 390 x 844 pour Melun ; les cinq niveaux montraient leur carte d'élu, leurs pastilles et leur note,
 * repliés ou non. Propriétés gardées :
 *   - la page ne dépasse pas 1 950 px (mesuré 1 875 le 23/12, ADR 0030 ; plafond de l'ADR 0025 : 2 110 px) ;
 *   - replié : pastilles (trois au plus), nom de l'élu en lien direct, aucun interactif imbriqué, aucun texte coupé,
 *     chaque bouton d'accordéon désigne son panneau ; commune -> député en un geste, sans ouvrir l'accordéon ;
 *   - le préfet de région tient sur une ligne, la source à un geste ;
 *   - la commune est dépliée ; les quatre autres niveaux, repliés, montrent leur titre et le nom de leur élu ;
 *   - déplier un niveau replie les autres (accordéon), et aucun niveau ne disparaît de la liste ;
 *   - l'ordinateur ne change pas (aucun niveau en forme repliée courte).
 * Usage : node apps/mobile/tests/qui-decide-court-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const hauteur = p => p.evaluate(() => Math.max(...[...document.querySelectorAll("*")].filter(e => e.scrollHeight > e.clientHeight + 10 && e.clientHeight > 400).map(e => e.scrollHeight), document.documentElement.scrollHeight));
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const [plateforme, W, H, m] of [["téléphone", 390, 844, true], ["ordinateur", 1440, 900, false]]) {
  const ctx = await nav.newContext({ viewport: { width: W, height: H }, isMobile: m, hasTouch: m, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  const page = await ctx.newPage();
  await page.goto(BASE + "/qui-decide", { waitUntil: "networkidle" }); await page.waitForTimeout(3500);
  const replies = page.getByTestId("niveau-replie");
  if (m) {
    const h = await hauteur(page);
    /* Objectif du porteur : 1 688 px (2 écrans). Mesuré : 1 965 px après l'accordéon, 1 909 px après le préfet sur une ligne,
       2 339 px après le retour des pastilles D-3 et du lien direct sur les niveaux repliés (porteur, 16/12/2026). C'est
       AU-DESSUS du plafond de l'ADR 0025 (2,5 écrans, 2 110 px) : écart documenté dans l'ADR, D-3 gardée. Cette garde
       empêche seulement de revenir en arrière ; elle ne dit PAS que le plafond est tenu. */
    /* 23/12/2026 (ADR 0030) : sans le grand dessin, 1 875 px ; le plafond de l'ADR 0025 est de nouveau tenu. */
    /* 27/12/2026 (porteur, « réduire le scrolling ») : préfet et conseil municipal repliés, compétences en une phrase. */
    /* 28/12/2026 (porteur) : 1 900 px. La ligne « Tous les élus, Assemblée, Sénat » ajoute 62 px. Mesuré à 390 px sur les 1 266 communes,
       données réelles du 28/12 : 1 881 px au plus (Saint-Germain-en-Laye), Melun 1 812 px. La commune la plus haute est donc mesurée ici aussi :
       la hauteur vient des noms qui passent à la ligne, pas du nombre d'élus. */
    verifier(h > 900 && h <= 1900, `${plateforme} : Qui décide tient sous 1 900 px à Melun (${h} px ; plafond ADR 0025 : 2 110 px)`);
    const haute = await ctx.newPage();
    await haute.addInitScript(() => localStorage.setItem("repere.departement", JSON.stringify({ d: "78", c: "78551" })));
    await haute.goto(BASE + "/qui-decide", { waitUntil: "networkidle" }); await haute.waitForTimeout(3500);
    const hh = await hauteur(haute), nomme = await haute.title();
    verifier(/Saint-Germain-en-Laye/.test(nomme) && hh > 900 && hh <= 1900, `${plateforme} : et à la commune la plus haute mesurée (${nomme}, ${hh} px)`);
    await haute.close();
    await page.getByRole("button", { name: /^L'État : préfet de région\. / }).click(); await page.waitForTimeout(400);
    /* Le préfet de région tient sur une ligne (porteur, 15/12/2026, 23 h 48) : la ligne qui ouvre sa fiche porte son nom
       et son titre, et ne dépasse pas une cible tactile ; du haut du bloc (étiquette comprise) au bas de « Source et
       contrôle », 150 px au plus (mesuré : 200 px avec la carte d'élu, 144 px sur une ligne). La source reste à un geste. */
    const prefet = await page.evaluate(() => {
      const ligne = [...document.querySelectorAll("[aria-label]")].find(e => /^Voir la fiche.*préfet de la région/i.test(e.getAttribute("aria-label")));
      if (!ligne) return null;
      const src = [...document.querySelectorAll("[aria-expanded]")].find(e => /Source et contrôle/.test(e.textContent || ""));
      let bloc = ligne; while (bloc.parentElement && !(src && bloc.contains(src))) bloc = bloc.parentElement;
      const r = ligne.getBoundingClientRect(), b = bloc.getBoundingClientRect();
      /* Le titre se lit en entier : aucun texte de la ligne n'est coupé par une ellipse (vu sur capture le 15/12, 23 h 55). */
      const coupe = [...ligne.querySelectorAll("*")].some(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow === "ellipsis");
      return { ligne: Math.round(r.height), bloc: Math.round(b.height), texte: (ligne.textContent || "").replace(/\s+/g, " ").trim(), source: !!src, coupe };
    });
    verifier(prefet && prefet.ligne <= 64 && /Préfet de région/.test(prefet.texte) && prefet.bloc <= 180 /* déplié */ && prefet.source && !prefet.coupe,
      `${plateforme} : préfet sur une ligne, source à un geste (${prefet ? `ligne ${prefet.ligne} px, bloc ${prefet.bloc} px, « ${prefet.texte} », source ${prefet.source}, coupé ${prefet.coupe}` : "ligne du préfet introuvable"})`);
    /* D-3 et parcours direct (porteur, 16/12/2026) : replié, un niveau garde ses pastilles (trois au plus) et le nom de
       son élu est un LIEN vers sa fiche, frère du bouton d'accordéon (jamais imbriqué) ; aucun texte coupé. */
    const replie = await page.evaluate(() => {
      const visible = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      const pastilles = [...document.querySelectorAll('[data-testid="pastilles-decide"]')].filter(visible)
        .map(b => b.querySelectorAll('[data-testid="pastille-decide"]').length);
      const liens = [...document.querySelectorAll('[data-testid="niveau-replie"]')].filter(e => e.getAttribute("role") === "link").length;
      const inter = '[role="button"],[role="link"],a[href],button';
      const imbriques = [...document.querySelectorAll(inter)].filter(e => e.querySelector(inter))
        .map(e => (e.getAttribute("aria-label") || e.textContent || "").slice(0, 50));
      const zone = document.querySelector('[data-testid="page-qui-decide"]') || document.body;
      const coupes = [...zone.querySelectorAll("*")].filter(e => visible(e) && e.children.length === 0 && e.scrollWidth > e.clientWidth + 1
        && (getComputedStyle(e).textOverflow === "ellipsis" || getComputedStyle(e).webkitLineClamp !== "none")).map(e => e.textContent.slice(0, 40));
      const controles = [...document.querySelectorAll("[aria-controls]")].filter(visible);
      const orphelins = controles.filter(e => !document.getElementById(e.getAttribute("aria-controls"))).map(e => e.getAttribute("aria-controls"));
      return { pastilles, liens, imbriques, coupes, controles: controles.length, orphelins };
    });
    verifier(replie.pastilles.length >= 3 && replie.pastilles.every(k => k >= 1 && k <= 3), `${plateforme} : pastilles sur les niveaux repliés, trois au plus (${replie.pastilles.join(", ") || "aucune"})`);
    verifier(replie.liens >= 3, `${plateforme} : replié, le nom de l'élu est un lien vers sa fiche (${replie.liens} liens)`);
    verifier(replie.imbriques.length === 0, `${plateforme} : aucun élément interactif imbriqué dans un autre (${replie.imbriques.join(" | ") || "aucun"})`);
    verifier(replie.coupes.length === 0, `${plateforme} : aucun texte coupé dans Qui décide (${replie.coupes.join(" | ") || "aucun"})`);
    verifier(replie.controles >= 5 && replie.orphelins.length === 0, `${plateforme} : chaque bouton d'accordéon désigne son panneau (aria-controls : ${replie.controles}, orphelins : ${replie.orphelins.join(", ") || "aucun"})`);
    const noms = (await replies.allInnerTexts()).map(t => t.trim());
    verifier(noms.length === 4, `${plateforme} : quatre niveaux repliés, titre et élu (${noms.join(" | ")})`);
    const titres = page.getByRole("button", { name: /(déplier|replier) ce que ce niveau décide$/ });
    const n = await titres.count();
    const etats = await titres.evaluateAll(es => es.map(e => e.getAttribute("aria-expanded")));
    verifier(n >= 5 && etats.filter(x => x === "true").length === 1, `${plateforme} : un seul niveau déplié (${etats.join(",")})`);
    /* Déplier le département : il s'ouvre, la commune se replie, rien ne disparaît. */
    const dep = page.locator('[aria-label*="Département"][aria-expanded]').first();
    if (await dep.count()) { await dep.click(); await page.waitForTimeout(600); }
    const apres = await titres.evaluateAll(es => es.map(e => (e.getAttribute("aria-label") || "").split(":")[0] + "=" + e.getAttribute("aria-expanded")));
    verifier(apres.filter(x => /=true$/.test(x)).length === 1 && apres.some(x => /Département.*=true$/.test(x)) && (await replies.count()) === 4,
      `${plateforme} : accordéon, le département s'ouvre et la commune se replie (${apres.join(" ; ")})`);
    /* Commune -> député en UN geste (V11, porteur 16/12/2026) : depuis Qui décide rechargé (commune dépliée, Assemblée
       repliée), toucher le nom du député ouvre sa fiche ; au retour, l'Assemblée est toujours repliée (le lien n'a pas
       ouvert l'accordéon). */
    await page.goto(BASE + "/qui-decide", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
    const lienDepute = page.locator('[data-testid="niveau-replie"][role="link"]').filter({ hasText: /Assemblée nationale/ }).first();
    const aDepute = await lienDepute.count();
    if (aDepute) { await lienDepute.click(); await page.waitForTimeout(2500); }
    const fiche = /\/elu/.test(page.url()) && await page.getByText("Publié récemment", { exact: false }).first().isVisible().catch(() => false);
    verifier(aDepute === 1 && fiche, `${plateforme} : commune -> député en un geste (${aDepute ? page.url().replace(BASE, "") : "aucun lien replié vers le député"})`);
    if (aDepute) { await page.goBack(); await page.waitForTimeout(2500); }
    const an = await page.locator('[aria-label*="Assemblée nationale"][aria-expanded]').first().getAttribute("aria-expanded").catch(() => null);
    verifier(an === "false", `${plateforme} : le lien n'a pas ouvert l'accordéon de l'Assemblée (aria-expanded=${an})`);
  } else {
    verifier(await replies.count() === 0, `${plateforme} : rien ne change (aucun niveau en forme repliée courte)`);
  }
  /* 25/12/2026 (porteur) : « Qui décide pour mon collège ? » : la réponse, sa source et le niveau concerné, dès l'arrivée par ?sujet=college. */
  await page.goto(BASE + "/qui-decide?sujet=college", { waitUntil: "networkidle" }); await page.getByTestId("reponse-sujet").waitFor({ timeout: 15000 });
  const rep = await page.getByTestId("reponse-sujet").innerText();
  verifier(/Le collège : le département/.test(rep) && /DGCL/.test(rep) && await page.getByRole("button", { name: "Collège : qui s'en occupe ?" }).getAttribute("aria-pressed") === "true", `${plateforme} : le collège, sa réponse et sa source`);
  await page.getByRole("button", { name: "École : qui s'en occupe ?" }).click(); await page.waitForTimeout(500);
  await page.getByTestId("sujet-vers").click(); await page.waitForTimeout(1500);
  verifier(/finances/.test(page.url()), `${plateforme} : l'école mène au budget de la commune`);
  await ctx.close();
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
console.log("Qui décide court : zéro échec");
