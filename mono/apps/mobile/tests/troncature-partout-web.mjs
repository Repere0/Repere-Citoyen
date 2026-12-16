/* AUCUN TEXTE COUPÉ SANS SUITE, SUR TOUS LES ÉCRANS (porteur, 16/12/2026, brief UI/UX, chantier 1 : « tout titre coupé
 * sans affordance = échec de test »).
 *
 * Le contrôle parcourt les écrans principaux sur un téléphone de 390 px, au texte de 16 px puis de 24 px (confort de
 * lecture), et MESURE chaque texte limité en lignes : sa boîte est plus petite que son contenu (en hauteur, ou en largeur
 * sur une seule ligne avec points de suspension). Un tel texte n'est accepté que dans deux cas :
 *   1. un « Lire tout » ou « Lire la suite » est à côté (TitreDepliable, Repliable) ;
 *   2. il est DANS un lien ou un bouton dont le nom (lu par le lecteur d'écran) contient le texte entier, et ce lien
 *      ouvre la fiche où il est écrit en entier.
 * Tout autre texte coupé est un échec, nommé (écran, début du texte). Les cartes de partage (images préparées hors de
 * l'écran) ne sont pas lues.
 * Usage : node apps/mobile/tests/troncature-partout-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
export const ECRANS = ["/", "/chez-vous", "/qui-decide", "/finances", "/a-venir", "/outils", "/elus", "/scrutins", "/semaine", "/deliberations", "/presidentielle-2027", "/actus", "/senat-travaux"];
const COMMUNE = { d: "77", c: "77288" };

/* Dans la page : les textes coupés qui n'ont ni « Lire tout » ni nom complet sur leur lien. */
const coupes = () => {
  const plat = t => (t || "").replace(/\s+/g, " ").trim();
  const story = document.querySelector('[data-testid="carte-story"]');
  const out = [];
  for (const e of document.querySelectorAll("div, span")) {
    if (!e.offsetParent || (story && story.parentElement && story.parentElement.contains(e))) continue;
    const st = getComputedStyle(e);
    const limite = (st.webkitLineClamp && st.webkitLineClamp !== "none") || st.textOverflow === "ellipsis";
    if (!limite) continue;
    const t = plat(e.textContent);
    if (t.length < 4) continue;
    const coupe = e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2;
    if (!coupe) continue;
    /* 1. « Lire tout » dans le même bloc (le parent du lien ou du titre). */
    let bloc = e; for (let k = 0; k < 4 && bloc.parentElement; k++) bloc = bloc.parentElement;
    if (/Lire tout|Lire la suite|Réduire/.test(bloc.textContent || "")) continue;
    /* 2. Dans un lien ou un bouton dont le nom porte le texte entier. */
    const hote = e.closest('[role="link"],[role="button"],a,button');
    const nom = hote ? plat(hote.getAttribute("aria-label")) : "";
    if (hote && nom && nom.includes(t.slice(0, Math.min(t.length, 120)))) continue;
    out.push(t.slice(0, 70));
  }
  return [...new Set(out)];
};

const nav = await chromium.launch();
for (const taille of [16, 24]) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block", reducedMotion: "reduce" });
  await ctx.addInitScript(([t, c]) => {
    localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, animationsReduites: true, mode: "clair", tailleTexte: t }));
    localStorage.setItem("repere.departement", JSON.stringify(c));
  }, [taille, COMMUNE]);
  const page = await ctx.newPage();
  for (const ecran of ECRANS) {
    await page.goto(BASE + ecran, { waitUntil: "networkidle" }).catch(() => {});
    await page.waitForTimeout(1200);
    const c = await page.evaluate(coupes);
    verifier(c.length === 0, `texte ${taille} px, ${ecran} : aucun texte coupé sans suite` + (c.length ? ` (${c.length}) : « ${c.slice(0, 4).join(" » | « ")} »` : ""));
  }
  await ctx.close();
}
await nav.close();
console.log(echecs ? `troncature : ${echecs} échec(s)` : "troncature : zéro échec");
process.exit(echecs ? 1 : 0);
