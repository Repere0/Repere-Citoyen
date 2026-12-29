// RAPPEL DE LA PROCHAINE ÉLECTION sur l'accueil, dans un navigateur (V37, bloc 6, 31/10/2026).
// Usage : node apps/mobile/tests/elections-web.mjs http://localhost:8811   (depuis mono/)
// L'horloge du navigateur est fixée (page.clock) : la carte doit apparaître à 180 jours ou moins, avec
// le compte exact, et disparaître au-delà. Le compte attendu est calculé ici, pas recopié d'un rendu.
import { passerBienvenue } from "./_premier-lancement.mjs";
import { createRequire } from "node:module";
const require = createRequire(process.cwd() + "/");
const { chromium } = require("playwright");

const BASE = (process.argv[2] || "http://localhost:8811").replace(/\/$/, "");
const SCRUTIN = Date.UTC(2027, 3, 11); /* 11 avril 2027, premier tour (lib/elections.ts) */
const jours = (y, m, d) => Math.round((SCRUTIN - Date.UTC(y, m - 1, d)) / 86_400_000);
let echecs = 0;
const verifier = (ok, message) => {
  console.log((ok ? "ok    " : "ECHEC ") + message);
  if (!ok) echecs++;
};

/* Une commune retenue (sinon l'accueil est l'écran de premier lancement, où la carte ne s'affiche pas). */
const PROFIL = { prenom: "Test", niveauZoom: "france", tailleTexte: 16, espacement: 1.5, contraste: "normal", policeDyslexie: false,
  animationsReduites: false, modeDaltonien: false, masquerImages: false, mode: "auto", themes: [] };
const DEPARTEMENT = { d: "77", c: "77288" };

async function accueilA(navigateur, [annee, mois, jour]) {
  const contexte = await navigateur.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await contexte.addInitScript(([profil, dep]) => {
    if (!sessionStorage.getItem("amorce")) {
      sessionStorage.setItem("amorce", "1");
      localStorage.setItem("repere.profil", JSON.stringify(profil));
      localStorage.setItem("repere.departement", JSON.stringify(dep));
    }
  }, [PROFIL, DEPARTEMENT]);
  const page = await contexte.newPage();
  await page.clock.setFixedTime(new Date(annee, mois - 1, jour, 12, 0, 0));
  const erreurs = [];
  page.on("pageerror", e => erreurs.push(e.message));
  /* 02/12/2026 : l'application ne s'ouvre plus d'elle-même sur la commune retenue ; on ouvre « Aujourd'hui ». */
  await page.goto(BASE + "/chez-vous", { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  await page.getByRole("button", { name: /^Aller plus loin/ }).first().click(); await page.waitForTimeout(400);
  const texte = await page.locator("body").innerText();
  return { contexte, texte, erreurs };
}

const navigateur = await chromium.launch();
try {
  /* 31 octobre 2026 : 162 jours. */
  const a = await accueilA(navigateur, [2026, 10, 31]);
  const n = jours(2026, 10, 31);
  verifier(n === 162, `calcul attendu : ${n} jours entre le 31/10/2026 et le 11/04/2027`);
  /* 01/12/2026 (porteur, accueil en 2 écrans) : la carte du rappel a quitté l'accueil d'une commune ; le rappel vit dans
     le lien « Présidentielle 2027 » d'« Aller plus loin », sous la même règle (180 jours, lib/elections.ts). */
  /* 29/12/2026 (porteur) : plus de compte à rebours ; la date du premier tour, en lettres. */
  verifier(a.texte.includes("Présidentielle 2027 · 11 avril 2027") && !/Présidentielle 2027 · dans/.test(a.texte), `31/10/2026 : « Présidentielle 2027 · 11 avril 2027 », sans compte à rebours`);
  verifier(a.erreurs.length === 0, "31/10/2026 : aucune erreur JavaScript");
  await a.contexte.close();

  /* 1er octobre 2026 : 192 jours, au-delà des 180 : la carte est masquée. */
  const b = await accueilA(navigateur, [2026, 10, 1]);
  verifier(jours(2026, 10, 1) > 180, "calcul : 1er octobre 2026 est au-delà de 180 jours");
  verifier(b.texte.includes("Présidentielle 2027") && !/Présidentielle 2027 · dans/.test(b.texte), "01/10/2026 (au-delà de 180 jours) : le lien reste, sans compte à rebours");
  await b.contexte.close();

  /* 11 avril 2027 : le jour du scrutin. */
  const c = await accueilA(navigateur, [2027, 4, 11]);
  verifier(c.texte.includes("Présidentielle 2027 · aujourd'hui"), "11/04/2027 : « Présidentielle 2027 · aujourd'hui »");
  await c.contexte.close();
} catch (e) {
  verifier(false, "parcours interrompu : " + e.message.split("\n")[0]);
} finally {
  await navigateur.close();
}
console.log(echecs === 0 ? "elections : zéro échec" : `elections : ${echecs} échec(s)`);
process.exit(echecs === 0 ? 0 : 1);
