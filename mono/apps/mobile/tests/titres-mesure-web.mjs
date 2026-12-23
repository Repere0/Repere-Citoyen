/* TITRES DÉPLIABLES : LA MESURE DU RENDU, PAS SEULEMENT LE SEUIL (porteur, 16/12/2026, brief UI/UX, chantier 1).
 * Un titre de MOINS de 60 caractères peut dépasser deux lignes : grande police du confort de lecture, écran étroit.
 * Avant ce correctif, il s'affichait sur trois ou quatre lignes sans bouton. Désormais il est mesuré une fois rendu : au-
 * delà de deux lignes, il est replié et « Lire tout » apparaît ; le lecteur d'écran lit toujours le titre entier.
 * Agenda d'ESSAI injecté (jamais une donnée réelle). Usage : node apps/mobile/tests/titres-mesure-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
import { deplierCalendrier } from "./_outil-calendrier.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const jourParis = d => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const J = k => jourParis(new Date(Date.now() + k * 864e5));
const COURT_MAIS_LARGE = "ESSAI Audition conjointe des rapporteurs départementaux";   /* 55 caractères */
const nav = await chromium.launch();

for (const [largeur, taille] of [[390, 16], [320, 24]]) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: 800 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  /* Horloge à 10 h : le rendez-vous d'essai est à 23 h 50 (échec de #238 à 23 h 51, 23/12/2026). */
  await ctx.clock.setFixedTime(new Date(`${J(0)}T10:00:00+01:00`));
  await ctx.route("**/data/agenda-an.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
    source: { producteur: "Assemblée nationale (ESSAI)", licence: "Licence ouverte", url: "https://www.assemblee-nationale.fr/dyn/agenda", releve_le: J(0) },
    evenements: [{ debut: `${J(0)}T23:50`, titre: COURT_MAIS_LARGE, categorie: "Commission" }] }) }));
  await ctx.route("**/data/calendrier-senat.json", r => r.abort());
  await ctx.addInitScript(t => {
    localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, animationsReduites: true, tailleTexte: t }));
    localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" }));
  }, taille);
  const page = await ctx.newPage();
  await page.goto(BASE + "/a-venir", { waitUntil: "networkidle" });
  await deplierCalendrier(page);
  await page.getByTestId("cal-ligne").first().waitFor({ timeout: 20000 });
  await page.waitForTimeout(600);
  const m = await page.getByTestId("cal-ligne").first().evaluate(l => {
    const t = l.querySelector('[data-testid="cal-titre"]');
    const lh = parseFloat(getComputedStyle(t).lineHeight) || 24;
    /* Combien de lignes le titre prendrait-il sans limite ? Mesuré sur un clone hors limite. */
    const c = t.cloneNode(true); c.style.cssText += ";-webkit-line-clamp:unset;display:block;overflow:visible;max-height:none;position:absolute;visibility:hidden;width:" + t.clientWidth + "px";
    t.parentElement.appendChild(c); const brut = Math.round(c.getBoundingClientRect().height / lh); c.remove();
    return { brut, vu: Math.round(t.getBoundingClientRect().height / lh), bouton: /Lire tout/.test(l.textContent),
      coupe: t.scrollHeight > t.clientHeight + 2 || t.scrollWidth > t.clientWidth + 2, aria: l.querySelector('[aria-label*="' + "Audition conjointe" + '"]') !== null };
  });
  if (m.brut > 2) {
    verifier(m.vu <= 2 && m.bouton, `${largeur} px, texte ${taille} px : un titre de ${COURT_MAIS_LARGE.length} caractères qui prendrait ${m.brut} lignes est replié sur ${m.vu} avec « Lire tout »`);
  } else {
    verifier(!m.bouton && !m.coupe, `${largeur} px, texte ${taille} px : le titre tient sur ${m.brut} ligne(s), en entier, sans bouton`);
  }
  verifier(m.aria, `${largeur} px : le nom du lien porte le titre entier (lecteur d'écran)`);
  await ctx.close();
}
await nav.close();
console.log(echecs ? `titres mesurés : ${echecs} échec(s)` : "titres mesurés : zéro échec");
process.exit(echecs ? 1 : 0);
