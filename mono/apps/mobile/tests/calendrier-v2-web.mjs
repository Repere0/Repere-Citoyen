/* CALENDRIER V2 (02/12/2026, porteur, point 7) : la bande de la semaine devient interactive (un toucher affiche ce
 * jour-là sur la frise) ; l'institution dont l'agenda n'est pas arrivé est dite une seule fois. Agenda d'ESSAI injecté
 * (Assemblée seule, Sénat coupé), jamais une donnée réelle.
 * Usage : node apps/mobile/tests/calendrier-v2-web.mjs http://localhost:8811 [dossier-captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const jourParis = d => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const J = k => jourParis(new Date(Date.now() + k * 864e5));
const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
await ctx.route("**/data/agenda-an.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
  source: { producteur: "Assemblée nationale (ESSAI)", licence: "Licence ouverte", url: "https://www.assemblee-nationale.fr/dyn/agenda", releve_le: J(0) },
  evenements: [
    { debut: `${J(1)}T09:30`, titre: "ESSAI Projet de loi de finances pour 2027", categorie: "Séance publique" },
    { debut: `${J(2)}T15:00`, titre: "ESSAI Proposition de loi sur le logement", categorie: "Séance publique" },
  ] }) }));
await ctx.route("**/data/calendrier-senat.json", r => r.abort());
await ctx.addInitScript(() => {
  localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "sombre" }));
  localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" }));
});
const page = await ctx.newPage();
const erreurs = [];
page.on("pageerror", e => erreurs.push(String(e.message || e).slice(0, 160)));
await page.goto(BASE + "/a-venir", { waitUntil: "load" });
await page.locator('[data-testid="jour-frise"]:visible').first().waitFor({ timeout: 15000 }).catch(() => {});
await page.waitForTimeout(800);
const texte = await page.locator("body").innerText();
const fois = (texte.match(/calendrier du Sénat n'est pas arrivé/g) || []).length;
verifier(fois === 1, `l'agenda du Sénat absent est dit une seule fois (${fois})`);
const jours = page.locator('[data-testid="semaine-jour"]:visible');
verifier(await jours.count() === 7, `la bande compte sept jours (${await jours.count()})`);
const demain = jours.nth(1);
verifier(/Afficher ce jour/.test(await demain.getAttribute("aria-label") || ""), "un jour de la bande est un bouton qui affiche ce jour");
await demain.click();
await page.waitForTimeout(800);
const apres = await page.locator("body").innerText();
verifier(/1 rendez-vous publié ce jour-là/.test(apres), "le toucher sur demain affiche ce jour-là (1 rendez-vous)");
verifier(await demain.getAttribute("aria-selected") === "true" && await jours.nth(0).getAttribute("aria-selected") === "false", "le jour choisi est marqué dans la bande, aujourd'hui ne l'est plus");
verifier(/ESSAI Projet de loi de finances/.test(apres) && !/ESSAI Proposition de loi sur le logement/.test(apres), "seul le rendez-vous de ce jour est affiché");
if (CAP) await page.screenshot({ path: `${CAP}/calendrier-v2.png` });
verifier(erreurs.length === 0, "aucune erreur JavaScript" + (erreurs[0] ? " (" + erreurs[0] + ")" : ""));
await nav.close();
console.log(echecs ? `calendrier v2 : ${echecs} échec(s)` : "calendrier v2 : zéro échec");
process.exit(echecs ? 1 : 0);
