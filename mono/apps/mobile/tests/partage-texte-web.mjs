// PARTAGE TEXTE DES ÉCRANS DE DÉTAIL, dans un navigateur (V37, bloc 7, 31/10/2026).
// Usage : node apps/mobile/tests/partage-texte-web.mjs http://localhost:8811   (depuis mono/)
// Pour chaque écran (budget, mes élus, actualités, calendrier) : le bouton « Partager » est dans l'en-tête ;
// ce qui part vers le partage est le lien https de l'écran (23/11/2026 : plus
// « repere:// », qui ne s'ouvre que dans l'application native), aucun code INSEE (le nom de la commune va après le « # ») et aucune phrase (porteur, 25/12/2026 : Repère ne prépare jamais de texte pré-écrit). Le partage du navigateur est simulé : on lit
// ce qui lui serait remis.
import { createRequire } from "node:module";
const require = createRequire(process.cwd() + "/");
const { chromium } = require("playwright");

const BASE = (process.argv[2] || "http://localhost:8811").replace(/\/$/, "");
let echecs = 0;
const verifier = (ok, message) => {
  console.log((ok ? "ok    " : "ECHEC ") + message);
  if (!ok) echecs++;
};

const PROFIL = { prenom: "Test", niveauZoom: "france", tailleTexte: 16, espacement: 1.5, contraste: "normal", policeDyslexie: false,
  animationsReduites: false, modeDaltonien: false, masquerImages: false, mode: "auto", themes: [] };
const DEPARTEMENT = { d: "77", c: "77288" };
/* Chemin, et l'adresse publique attendue si elle diffère. */
const ECRANS = [
  /* La carte budget (03/12/2026) partage l'adresse publique de l'écran, « /finances » (adresse-web.mjs). */
  { chemin: "argent", lien: "finances" },
  { chemin: "actus" },
  { chemin: "a-venir" },
];

const navigateur = await chromium.launch();
try {
  for (const { chemin, lien } of ECRANS) {
    const contexte = await navigateur.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await contexte.addInitScript(([profil, dep]) => {
      if (!sessionStorage.getItem("amorce")) {
        sessionStorage.setItem("amorce", "1");
        localStorage.setItem("repere.profil", JSON.stringify(profil));
        localStorage.setItem("repere.departement", JSON.stringify(dep));
      }
      window.__partages = [];
      Object.defineProperty(navigator, "share", { configurable: true, value: async (donnees) => { window.__partages.push(donnees); } });
    }, [PROFIL, DEPARTEMENT]);
    const page = await contexte.newPage();
    const erreurs = [];
    page.on("pageerror", e => erreurs.push(e.message));
    await page.goto(`${BASE}/${chemin}`, { waitUntil: "networkidle" });
    const bouton = page.getByRole("button", { name: /^Partager : / }).first();
    try {
      await bouton.waitFor({ state: "visible", timeout: 15000 });
      verifier(true, `${chemin} : le bouton « Partager » est dans l'en-tête`);
      await bouton.click();
      /* Hotfix partage (03/12/2026) : là où l'écran a une carte (Finances), l'icône ouvre la feuille ; « Autres » passe
         par la même chaîne de partage, après la capture de la carte. */
      const autres = page.getByRole("button", { name: "Partager avec une autre application" });
      if (await autres.count()) { await autres.click(); await page.waitForFunction(() => window.__partages.length > 0, null, { timeout: 15000 }).catch(() => {}); }
      await page.waitForTimeout(500);
      const recus = await page.evaluate(() => window.__partages);
      verifier(recus.length === 1, `${chemin} : un partage est remis au navigateur`);
      const message = recus.length ? JSON.stringify(recus[0]) : "";
      const r0 = recus[0] || {}, url = String(r0.url || r0.text || "");
      verifier(/^https?:\/\/\S+$/.test(url) && (!r0.text || r0.text === url) && !r0.title, `${chemin} : l'adresse seule, aucune phrase (${message.slice(0, 120)})`);
      verifier(url.startsWith(`${BASE}/${lien || chemin}`), `${chemin} : le lien est l'adresse https de l'écran (${url})`);
      verifier(!message.includes("repere://"), `${chemin} : plus aucun lien repere://`);
      verifier(!message.includes("77288"), `${chemin} : aucun code de commune dans le lien ou le message`);
    } catch (e) {
      verifier(false, `${chemin} : bouton « Partager » introuvable (${e.message.split("\n")[0]})`);
    }
    verifier(erreurs.length === 0, `${chemin} : aucune erreur JavaScript`);
    await contexte.close();
  }
  /* 25/12/2026 (porteur) : « vérifier que Copier le lien reste bien présent ». Élus et Parlement n'ont pas le pied commun : ils l'avaient perdu. */
  const contexte = await navigateur.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  await contexte.addInitScript(([profil, dep]) => { localStorage.setItem("repere.profil", JSON.stringify({ ...profil, prenomRepondu: true })); localStorage.setItem("repere.departement", JSON.stringify(dep));
    window.__copies = []; Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async t => { window.__copies.push(t); } } }); }, [PROFIL, DEPARTEMENT]);
  const page = await contexte.newPage();
  for (const u of ["elus", "scrutins", "vote", "deliberations", "elu?" + new URLSearchParams({ nom: "Arnaud Saint-Martin", echelon: "france", role: "Député", niveau: "Assemblée nationale" })]) {
    await page.goto(`${BASE}/${u}`, { waitUntil: "networkidle" }); const b = page.getByRole("button", { name: "Copier le lien de cette page" }).first();
    await b.waitFor({ timeout: 15000 }).catch(() => {}); if (await b.count()) await b.click();
    const copie = await page.evaluate(() => window.__copies.pop() || "");
    verifier(copie.startsWith(`${BASE}/${u.split("?")[0]}`) && !/\s/.test(copie), `${u.split("?")[0]} : « Copier le lien » copie l'adresse seule (${copie.slice(0, 60)})`);
    verifier(!(await page.getByRole("button", { name: /^(Partager|Tweeter|Copier la citation)/ }).count()), `${u.split("?")[0]} : aucun bouton de partage ni texte prêt`);
  }
  await contexte.close();
} finally {
  await navigateur.close();
}
console.log(echecs === 0 ? "partage-texte : zéro échec" : `partage-texte : ${echecs} échec(s)`);
process.exit(echecs === 0 ? 0 : 1);
