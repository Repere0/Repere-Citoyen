/* CALENDRIER SIMPLIFIÉ (porteur, 09/12/2026 : « trop lourd, l'utilisateur doit scroller pour comprendre »). Écrit AVANT
 * le code. À 390 x 844, agenda d'ESSAI injecté (jamais une donnée réelle) :
 *   - en tête, une phrase : « Aujourd'hui : <sujet court> » ;
 *   - la semaine en cours seulement, un jour par ligne, fermé ; un toucher ouvre le jour (accordéon) ;
 *   - dans un jour, le sujet court se lit d'abord ; le titre officiel est derrière « Voir le texte officiel » ;
 *   - les filtres (institution, thèmes, mois) sont repliés sous « Filtrer ».
 * Usage : node apps/mobile/tests/calendrier-v3-web.mjs http://localhost:8811 [dossier-captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
const MAINTENANT = new Date("2026-12-16T12:00:00+01:00");
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
/* Le texte VU : hors de la carte de partage, préparée hors de l'écran pour l'image (elle garde le titre officiel). */
const texteVu = page => page.evaluate(() => { const c = document.querySelector('[data-testid="carte-story"]'); const s = c && c.parentElement; const st = s ? s.style.display : null; if (s) s.style.display = "none"; const t = document.body.innerText; if (s) s.style.display = st; return t; });
const jourParis = d => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const J = k => jourParis(new Date(MAINTENANT.getTime() + k * 864e5));
/* Jours restant dans la semaine en cours (lundi -> dimanche), aujourd'hui compris. */
const rang = (new Date(J(0) + "T12:00:00Z").getUTCDay() + 6) % 7;
const resteSemaine = 7 - rang;
const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
const OFFICIEL = "ESSAI Examen du projet de loi de finances pour 2027 : seconde partie, articles non rattachés";
await ctx.route("**/data/agenda-an.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
  source: { producteur: "Assemblée nationale (ESSAI)", licence: "Licence ouverte", url: "https://www.assemblee-nationale.fr/dyn/agenda", releve_le: J(0) },
  evenements: [
    { debut: `${J(0)}T23:30`, titre: OFFICIEL, categorie: "Séance publique" },
    { debut: `${J(0)}T23:45`, titre: "ESSAI Questions au Gouvernement (séance de 15 heures)", categorie: "Séance publique" },
    { debut: `${J(10)}T15:00`, titre: "ESSAI Proposition de loi sur le logement", categorie: "Séance publique" },
  ] }) }));
await ctx.route("**/data/calendrier-senat.json", r => r.abort());
await ctx.addInitScript(() => {
  localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "sombre", animationsReduites: true }));
  localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" }));
});
const page = await ctx.newPage();
await page.clock.setFixedTime(MAINTENANT);
const erreurs = [];
page.on("pageerror", e => erreurs.push(String(e.message || e).slice(0, 160)));
await page.goto(BASE + "/a-venir", { waitUntil: "networkidle" });
await page.getByTestId("cal-prochain").waitFor({ timeout: 15000 }).catch(() => {});
await page.waitForTimeout(800);

const tete = await page.getByTestId("cal-prochain").innerText().catch(() => "");
verifier(/Aujourd'hui/.test(tete) && /ESSAI Examen du PLF 2027/.test(tete), `en tête, « Aujourd'hui : » et le sujet court (« ${tete.replace(/\n/g, " | ")} »)`);
verifier(!/seconde partie/.test(tete), "le titre officiel n'est pas dans l'en-tête");

const jours = page.locator('[data-testid="jour-frise"]:visible');
const n = await jours.count();
verifier(n >= 1 && n <= resteSemaine, `seuls les jours de la semaine en cours sont listés (${n}, au plus ${resteSemaine})`);
verifier(!/ESSAI Proposition de loi sur le logement/.test(await texteVu(page)), "un rendez-vous de la semaine suivante n'est pas affiché d'emblée");
verifier(await page.locator('[data-testid="cal-ligne"]:visible').count() === 0, "les jours sont fermés à l'arrivée");

const entete = jours.first().getByTestId("jour-entete");
verifier(await entete.getAttribute("aria-expanded") === "false", "l'en-tête d'un jour est un bouton d'accordéon fermé");
await entete.click(); await page.waitForTimeout(500);
verifier(await entete.getAttribute("aria-expanded") === "true", "un toucher ouvre le jour");
const lignes = page.locator('[data-testid="cal-ligne"]:visible');
verifier(await lignes.count() === 2, `les deux rendez-vous du jour s'affichent (${await lignes.count()})`);
const titres = await page.locator('[data-testid="cal-titre"]:visible').allInnerTexts();
verifier(titres.includes("ESSAI Examen du PLF 2027") && titres.includes("ESSAI Questions au Gouvernement"), `le sujet court se lit d'abord (${titres.join(" | ")})`);
verifier(!(await texteVu(page)).includes(OFFICIEL), "le titre officiel est replié");
await page.getByRole("button", { name: /Voir le texte officiel/ }).first().click(); await page.waitForTimeout(400);
verifier((await texteVu(page)).includes(OFFICIEL), "« Voir le texte officiel » montre le titre publié, mot pour mot");

verifier(!(await page.getByRole("tablist", { name: "Afficher une institution" }).isVisible().catch(() => false)), "les filtres sont repliés à l'arrivée");
const filtrer = page.getByRole("button", { name: /Filtrer/ });
verifier(await filtrer.count() === 1, "un bouton « Filtrer » les ouvre");
if (await filtrer.count()) { await filtrer.click(); await page.waitForTimeout(400); verifier(await page.getByText("Assemblée", { exact: true }).first().isVisible(), "« Filtrer » montre le choix de l'institution"); }

if (CAP) { await page.screenshot({ path: `${CAP}/calendrier-v3.png`, fullPage: true }); }
verifier(erreurs.length === 0, "aucune erreur JavaScript" + (erreurs[0] ? " (" + erreurs[0] + ")" : ""));
await nav.close();
console.log(echecs ? `calendrier v3 : ${echecs} échec(s)` : "calendrier v3 : zéro échec");
process.exit(echecs ? 1 : 0);
