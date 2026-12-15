/* QUI DÉCIDE TIENT EN 2 ÉCRANS SUR TÉLÉPHONE (V10.1 P1-3, décision du porteur du 15/12/2026). Mesuré avant : 2 913 px
 * (3,5 écrans) à 390 x 844 pour Melun ; les cinq niveaux montraient leur carte d'élu, leurs pastilles et leur note,
 * repliés ou non. Propriétés gardées :
 *   - la page ne dépasse pas 1 950 px (mesuré 1 965 avant le préfet sur une ligne, 1 909 après ; objectif du porteur :
 *     1 688, NON atteint ; ADR 0025 : 2,5 écrans acceptés au plus, cercles gardés) ;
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
    /* Objectif du porteur : 1 688 px (2 écrans). Mesuré : 1 965 px après l'accordéon, 1 909 px après le préfet sur une ligne.
       Le reste vient des cercles (400 px), gardés par décision du porteur (ADR 0025). Cette garde empêche de revenir en
       arrière ; elle ne dit PAS que l'objectif est atteint. */
    verifier(h <= 1950, `${plateforme} : Qui décide ne dépasse pas la mesure du 15/12 (${h} px pour 1 950 au plus ; objectif 1 688 non atteint, ADR 0025)`);
    /* Le préfet de région tient sur une ligne (porteur, 15/12/2026, 23 h 48) : la ligne qui ouvre sa fiche porte son nom
       et son titre, et ne dépasse pas une cible tactile ; du haut du bloc (étiquette comprise) au bas de « Source et
       contrôle », 150 px au plus (mesuré : 200 px avec la carte d'élu, 144 px sur une ligne). La source reste à un geste. */
    const prefet = await page.evaluate(() => {
      const ligne = [...document.querySelectorAll("[aria-label]")].find(e => /préfet de la région/i.test(e.getAttribute("aria-label")));
      if (!ligne) return null;
      const src = [...document.querySelectorAll("[aria-expanded]")].find(e => /Source et contrôle/.test(e.textContent || ""));
      let bloc = ligne; while (bloc.parentElement && !(src && bloc.contains(src))) bloc = bloc.parentElement;
      const r = ligne.getBoundingClientRect(), b = bloc.getBoundingClientRect();
      /* Le titre se lit en entier : aucun texte de la ligne n'est coupé par une ellipse (vu sur capture le 15/12, 23 h 55). */
      const coupe = [...ligne.querySelectorAll("*")].some(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow === "ellipsis");
      return { ligne: Math.round(r.height), bloc: Math.round(b.height), texte: (ligne.textContent || "").replace(/\s+/g, " ").trim(), source: !!src, coupe };
    });
    verifier(prefet && prefet.ligne <= 64 && /Préfet de région/.test(prefet.texte) && prefet.bloc <= 150 && prefet.source && !prefet.coupe,
      `${plateforme} : préfet sur une ligne, source à un geste (${prefet ? `ligne ${prefet.ligne} px, bloc ${prefet.bloc} px, « ${prefet.texte} », source ${prefet.source}, coupé ${prefet.coupe}` : "ligne du préfet introuvable"})`);
    const noms = (await replies.allInnerTexts()).map(t => t.trim());
    verifier(noms.length === 4, `${plateforme} : quatre niveaux repliés, titre et élu (${noms.join(" | ")})`);
    const titres = page.locator('[aria-expanded]').filter({ hasText: /·|Département|Région|État|Intercommunalité|Commune/ });
    const n = await titres.count();
    const etats = await titres.evaluateAll(es => es.map(e => e.getAttribute("aria-expanded")));
    verifier(n >= 5 && etats.filter(x => x === "true").length === 1, `${plateforme} : un seul niveau déplié (${etats.join(",")})`);
    /* Déplier le département : il s'ouvre, la commune se replie, rien ne disparaît. */
    const dep = page.locator('[aria-label*="Département"][aria-expanded]').first();
    if (await dep.count()) { await dep.click(); await page.waitForTimeout(600); }
    const apres = await titres.evaluateAll(es => es.map(e => (e.getAttribute("aria-label") || "").split(":")[0] + "=" + e.getAttribute("aria-expanded")));
    verifier(apres.filter(x => /=true$/.test(x)).length === 1 && apres.some(x => /Département.*=true$/.test(x)) && (await replies.count()) === 4,
      `${plateforme} : accordéon, le département s'ouvre et la commune se replie (${apres.join(" ; ")})`);
  } else {
    verifier(await replies.count() === 0, `${plateforme} : rien ne change (aucun niveau en forme repliée courte)`);
  }
  await ctx.close();
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
console.log("Qui décide court : zéro échec");
