/* CALENDRIER SIMPLIFIÉ (porteur, 09/12/2026 : « trop lourd, l'utilisateur doit scroller pour comprendre »). Écrit AVANT
 * le code. À 390 x 844, agenda d'ESSAI injecté (jamais une donnée réelle) :
 *   - en tête, « Aujourd'hui » et le titre PUBLIÉ, entier, replié sur deux lignes avec « Lire tout » (16/12/2026, brief
 *     UI/UX, chantier 2 : plus de sujet abrégé par « … ») ; la carte ouvre la fiche du rendez-vous ;
 *   - la semaine en cours seulement, un jour par ligne, fermé ; un toucher ouvre le jour (accordéon) ;
 *   - dans un jour, chaque ligne porte le titre publié (deux lignes et « Lire tout ») et ouvre la fiche du rendez-vous ;
 *   - les filtres (institution, thèmes, mois) sont repliés sous « Filtrer ».
 * Usage : node apps/mobile/tests/calendrier-v3-web.mjs http://localhost:8811 [dossier-captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
/* Le texte VU : hors de la carte de partage, préparée hors de l'écran pour l'image (elle garde le titre officiel). */
const texteVu = page => page.evaluate(() => { const c = document.querySelector('[data-testid="carte-story"]'); const s = c && c.parentElement; const st = s ? s.style.display : null; if (s) s.style.display = "none"; const t = document.body.innerText; if (s) s.style.display = st; return t; });
const jourParis = d => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const J = k => jourParis(new Date(Date.now() + k * 864e5));
/* Jours restant dans la semaine en cours (lundi -> dimanche), aujourd'hui compris. */
const rang = (new Date(J(0) + "T12:00:00Z").getUTCDay() + 6) % 7;
const resteSemaine = 7 - rang;
const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block",
  /* Le fuseau du lecteur : ailleurs, une note « à l'heure de Paris » s'ajoute (48 px, vu sur le runner en UTC). */ timezoneId: "Europe/Paris" });
/* L'horloge du navigateur est figée à 10 h (ticket 151) : après 23 h 45, le rendez-vous d'essai du soir était passé et quatre
   contrôles tombaient. HEURE=23:50 rejoue la panne. */
await ctx.clock.setFixedTime(new Date(`${J(0)}T${process.env.HEURE || "10:00"}:00+01:00`));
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
const erreurs = [];
page.on("pageerror", e => erreurs.push(String(e.message || e).slice(0, 160)));
await page.goto(BASE + "/a-venir", { waitUntil: "networkidle" });
await page.getByTestId("cal-prochain").waitFor({ timeout: 15000 }).catch(() => {});
await page.waitForTimeout(800);

const tete = await page.getByTestId("cal-prochain").innerText().catch(() => "");
verifier(/Aujourd'hui/i.test(tete) && /ESSAI Examen du projet de loi de finances pour 2027/.test(tete), `en tête, « Aujourd'hui » et le titre publié (« ${tete.replace(/\n/g, " | ")} »)`);
verifier(!/…/.test(tete), "aucun titre abrégé par « … » dans l'en-tête");
verifier(await page.getByTestId("cal-prochain").getByRole("button", { name: "Lire tout le titre" }).count() === 1, "le titre long de l'en-tête porte « Lire tout »");
await page.getByTestId("cal-prochain").getByRole("link").first().click(); await page.waitForTimeout(700);
verifier((await page.getByTestId("fiche-rdv-titre").innerText().catch(() => "")) === OFFICIEL, "la carte « Aujourd'hui » ouvre la fiche, titre publié mot pour mot");
verifier(/Heures/.test(await page.getByTestId("fiche-rdv").innerText().catch(() => "")) && /Organe/.test(await page.getByTestId("fiche-rdv").innerText().catch(() => "")), "la fiche dit l'heure et l'organe");
await page.getByRole("button", { name: "Fermer la fiche" }).click(); await page.waitForTimeout(500);

const jours = page.locator('[data-testid="jour-frise"]:visible');
const n = await jours.count();
verifier(n >= 1 && n <= resteSemaine, `seuls les jours de la semaine en cours sont listés (${n}, au plus ${resteSemaine})`);
verifier(!/ESSAI Proposition de loi sur le logement/.test(await texteVu(page)), "un rendez-vous de la semaine suivante n'est pas affiché d'emblée");
verifier(await page.locator('[data-testid="cal-ligne"]:visible').count() === 0, "les jours sont fermés à l'arrivée");

/* 22/12/2026 (porteur : compacter la semaine) : plafonds mesurés à 390 px, texte standard, un seul agenda arrivé.
   Avant : 303 px pour la carte de la semaine, 138 px pour un jour fermé. */
const haut = async t => Math.round((await page.locator(`[data-testid="${t}"]:visible`).first().boundingBox())?.height ?? 9999);
const [hSemaine, hJour] = [await haut("semaine-parlement"), await haut("jour-frise")];
verifier(hSemaine <= 268, `la carte de la semaine tient en 268 px, phrase du Sénat absent comprise (${hSemaine})`);
verifier(hJour <= 112, `un jour fermé tient en 112 px (${hJour})`);
const petits = await page.locator('[data-testid="semaine-jour"]:visible, [data-testid="jour-entete"]:visible').evaluateAll(L => L.map(e => Math.round(e.getBoundingClientRect().height)).filter(h => h < 48));
verifier(!petits.length, `compacter ne réduit aucune cible sous 48 px (${petits.join(", ") || "aucune"})`);

const entete = jours.first().getByTestId("jour-entete");
verifier(await entete.getAttribute("aria-expanded") === "false", "l'en-tête d'un jour est un bouton d'accordéon fermé");
await entete.click(); await page.waitForTimeout(500);
verifier(await entete.getAttribute("aria-expanded") === "true", "un toucher ouvre le jour");
const lignes = page.locator('[data-testid="cal-ligne"]:visible');
verifier(await lignes.count() === 2, `les deux rendez-vous du jour s'affichent (${await lignes.count()})`);
const titres = await page.locator('[data-testid="cal-titre"]:visible').allInnerTexts();
verifier(titres.includes(OFFICIEL) && titres.includes("ESSAI Questions au Gouvernement (séance de 15 heures)"), `chaque ligne porte le titre publié, entier dans le DOM (${titres.join(" | ")})`);
const lireTout = page.locator('[data-testid="cal-ligne"]:visible').getByRole("button", { name: "Lire tout le titre" });
verifier(await lireTout.count() >= 1 && await lireTout.first().getAttribute("aria-expanded") === "false", "un titre long porte « Lire tout », fermé (aria-expanded)");
await lireTout.first().click(); await page.waitForTimeout(300);
verifier(await page.locator('[data-testid="cal-ligne"]:visible').getByRole("button", { name: "Réduire le titre" }).first().getAttribute("aria-expanded") === "true", "« Lire tout » déplie le titre sur place");

verifier(!(await page.getByRole("tablist", { name: "Afficher une institution" }).isVisible().catch(() => false)), "les filtres sont repliés à l'arrivée");
const filtrer = page.getByRole("button", { name: /Filtrer/ });
verifier(await filtrer.count() === 1, "un bouton « Filtrer » les ouvre");
if (await filtrer.count()) { await filtrer.click(); await page.waitForTimeout(400); verifier(await page.getByText("Assemblée", { exact: true }).first().isVisible(), "« Filtrer » montre le choix de l'institution"); }

if (CAP) { await page.screenshot({ path: `${CAP}/calendrier-v3.png`, fullPage: true }); }
verifier(erreurs.length === 0, "aucune erreur JavaScript" + (erreurs[0] ? " (" + erreurs[0] + ")" : ""));
await nav.close();
console.log(echecs ? `calendrier v3 : ${echecs} échec(s)` : "calendrier v3 : zéro échec");
process.exit(echecs ? 1 : 0);
