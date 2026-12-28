// RECHERCHE GLOBALE, dans un navigateur (V37, bloc 3, 31/10/2026).
// Usage : node apps/mobile/tests/recherche-web.mjs http://localhost:8811   (depuis mono/)
// Vérifie : la loupe de l'accueil ouvre /recherche ; une saisie donne les trois sections ;
// l'état vide dit la phrase et propose « Voir toutes les communes » ; chaque résultat ouvre
// sa fiche (commune, élu, scrutin) ; aucune erreur JavaScript.
// Données : un député (Xavier Breton, 01-1) et le scrutin n° 8706 de data/ (copiés dans dist-web/data).
import { createRequire } from "node:module";
import { passerBienvenue } from "./_premier-lancement.mjs";
const require = createRequire(process.cwd() + "/");
const { chromium } = require("playwright");

const BASE = (process.argv[2] || "http://localhost:8811").replace(/\/$/, "");
let echecs = 0;
const verifier = (ok, message) => {
  console.log((ok ? "ok    " : "ECHEC ") + message);
  if (!ok) echecs++;
};

const navigateur = await chromium.launch();
const contexte = await navigateur.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const page = await contexte.newPage();
const erreurs = [];
page.on("pageerror", e => erreurs.push(e.message));
const texte = async () => page.locator("body").innerText();
/* Les listes se chargent à l'ouverture (communes, élus, scrutins) : on attend le texte attendu, pas un délai. */
const attendre = async (morceau, ms = 12000) => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    if ((await texte()).includes(morceau)) return true;
    await page.waitForTimeout(250);
  }
  return false;
};
const CHAMP = "Rechercher une page, une commune, un élu ou un scrutin";

try {
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await passerBienvenue(page);
  await page.waitForTimeout(2000);
  const loupe = page.getByRole("button", { name: "Ouvrir la recherche : communes, élus, scrutins" });
  verifier((await loupe.count()) > 0, "accueil : la loupe de recherche est présente");
  await loupe.first().click();
  await page.waitForTimeout(1200);
  verifier(page.url().includes("/recherche"), "loupe → écran /recherche");
  const champ = page.getByLabel(CHAMP);
  verifier((await champ.count()) === 1, "recherche : un seul champ de saisie");
  verifier((await texte()).includes("Tapez le nom d'une commune"), "recherche : aide affichée avant la saisie");

  await champ.fill("Melun");
  await attendre("Communes");
  let t = await texte();
  /* Les intitulés de section sont en capitales à l'écran : innerText les rend en majuscules, on compare en minuscules. */
  verifier(t.toLocaleLowerCase("fr").includes("communes") && t.includes("Melun"), "« Melun » → section Communes avec Melun");
  verifier(t.includes("Seine-et-Marne"), "« Melun » → le département (Seine-et-Marne) est écrit à côté");

  await champ.fill("zzqxw");
  await page.waitForTimeout(800);
  t = await texte();
  verifier(t.includes("Aucun résultat pour « zzqxw ».") && t.includes("Voir toutes les communes"), "état vide : phrase exacte + « Voir toutes les communes »");
  verifier(t.includes("ne couvre pas encore tous les élus") && !t.includes("Vérifiez l'orthographe"), "état vide : il dit ce que la recherche ne couvre pas, sans accuser l'orthographe");
  /* 28/12/2026 : « Aucun résultat » et « Vouliez-vous dire » s'affichaient ensemble. */
  await champ.fill("melum");
  await attendre("Vouliez-vous dire");
  t = await texte();
  verifier(t.includes("Vouliez-vous dire") && !t.includes("Aucun résultat pour"), "faute de frappe : la suggestion, sans « Aucun résultat » au-dessus");
  verifier(t.includes("couvre l'Île-de-France en bêta") && t.includes("Voir toutes les communes"), "sous les suggestions : la couverture et la liste complète");

  await champ.fill("Breton");
  await attendre("Xavier Breton");
  t = await texte();
  verifier(t.toLocaleLowerCase("fr").includes("élus") && t.includes("Xavier Breton"), "« Breton » → section Élus : Xavier Breton");
  await page.getByRole("button", { name: /^Xavier Breton, / }).first().click();
  await page.waitForTimeout(1500);
  verifier(page.url().includes("/annuaire-fiche"), "élu → fiche élu (annuaire-fiche)");
  verifier((await texte()).includes("Xavier Breton"), "fiche élu : le nom est affiché");

  await page.goto(BASE + "/recherche", { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.getByLabel(CHAMP).fill("violences sexuelles");
  await attendre("8706");
  t = await texte();
  /* L'index des scrutins (scrutins-index.json) n'existe pas dans le jeu de données local : le même message
     que l'écran Scrutins. La section ne peut alors pas être vérifiée ici ; on le dit au lieu de passer. */
  if (t.includes("Le serveur a répondu, mais pas avec les données attendues.")) {
    console.log("note  scrutins : scrutins-index.json absent du jeu de données local, section non vérifiée ici");
  } else {
    verifier(t.toLocaleLowerCase("fr").includes("scrutins") && t.includes("8706"), "« violences sexuelles » → section Scrutins, n° 8706");
    await page.getByRole("button", { name: /Scrutin n°8706/ }).first().click();
    await page.waitForTimeout(1800);
    verifier(page.url().includes("/scrutins") && page.url().includes("n=8706"), "scrutin → écran Scrutins sur le n° 8706");
  }

  await page.goto(BASE + "/recherche", { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.getByLabel(CHAMP).fill("Melun");
  await attendre("Communes");
  await page.getByRole("button", { name: /^Commune : Melun,/ }).first().click();
  await page.waitForTimeout(1500);
  verifier(!page.url().includes("/recherche"), "commune → quitte la recherche (la recherche reste la même, sans profil)");

  await page.goto(BASE + "/recherche", { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.getByLabel(CHAMP).fill("zzqxw");
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: "Voir toutes les communes" }).click();
  await page.waitForTimeout(1500);
  verifier(!page.url().includes("/recherche"), "« Voir toutes les communes » quitte la recherche");
  /* La liste est triée de A à Z et virtualisée : seul son début est dans le texte rendu. */
  verifier(await attendre("Abbéville-la-Rivière"), "« Voir toutes les communes » : la liste complète est affichée (A → Z)");
} catch (e) {
  verifier(false, "parcours interrompu : " + e.message.split("\n")[0]);
}

/* LES ÉLUS (porteur, 28/12/2026). Mesuré en production : « gondard », « jean-michel arnaud », « valetoux » ne rendaient rien. Le Sénat n'est pas dans
   le jeu du dépôt : un fichier d'essai de la même forme ; les maires et conseillers viennent du vrai fichier du département. */
const SENATEURS = { genere_le: "2026-12-28", senateurs: [{ id: "19034P", nom: "Arnaud", prenom: "Jean-Michel", civilite: "M.", groupe: "UC" }] };
for (const [vue, w, commune] of [["téléphone, Fontainebleau", 390, true], ["ordinateur, Fontainebleau", 1440, true], ["téléphone, sans commune", 390, false]]) {
  const ctx = await navigateur.newContext({ viewport: { width: w, height: 844 }, serviceWorkers: "block" });
  await ctx.addInitScript(avec => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] }));
    if (avec) localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77186" })); }, commune);
  await ctx.route("**/data/senateurs.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SENATEURS) }));
  const p = await ctx.newPage(), adresses = []; p.on("pageerror", e => erreurs.push(e.message)); p.on("request", r => adresses.push(new URL(r.url()).pathname));
  const chercher = async mots => { await p.goto(BASE + "/recherche", { waitUntil: "networkidle" }); await p.getByLabel(CHAMP).fill(mots); await p.waitForTimeout(1500); return p.locator("body").innerText(); };
  const bouton = nom => p.getByRole("button", { name: nom }).first();
  const ouvre = async (nom, chemin, attendu) => { await bouton(nom).click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(1200);
    verifier(p.url().includes(chemin) && attendu.test(await p.locator("body").innerText()), `${vue} : ${nom} ouvre ${chemin}`); };
  await chercher("jean-michel arnaud"); await ouvre(/^Jean-Michel Arnaud, Sénateur/, "/senateur?m=19034P", /./);
  let x = await chercher("valetoux");
  verifier(/élus au nom proche/i.test(x) && await bouton(/^Frédéric Valletoux, Député/).count() === 1 && !/Aucun résultat/.test(x), `${vue} : « valetoux » propose Frédéric Valletoux, comme un nom proche`);
  x = await chercher("gondard");
  if (commune) {
    await ouvre(/^Julien Gondard, Maire, Fontainebleau/, "/annuaire-fiche", /Julien Gondard[\s\S]*Maire[\s\S]*Fontainebleau/);
    verifier(/Ministère de l'Intérieur|Source/.test(await p.locator("body").innerText()), `${vue} : la fiche du maire porte sa source`);
    await chercher("parigi"); verifier(await bouton(/^Jean-François Parigi, Président\(e\) du conseil départemental/).count() === 1 && !/Vouliez-vous dire/.test(await p.locator("body").innerText()), `${vue} : « parigi » trouve le président du conseil départemental`);
    x = await chercher("melun"); verifier(await bouton(/^Commune : Melun,/).count() === 1 && await bouton(/, Maire, Melun\. /).count() === 1 && !/nom proche/i.test(x), `${vue} : « melun » donne la commune et son maire, sans nom approché`);
  } else verifier(!/Gondard/.test(x) && /Choisissez une commune pour chercher aussi les maires/.test(x), `${vue} : « gondard » dit pourquoi le maire n'est pas trouvé`);
  x = await chercher("dictionnaire"); verifier(await bouton(/^Page : Dictionnaire citoyen/).count() === 1, `${vue} : la page Dictionnaire se trouve toujours`);
  verifier(!adresses.some(a => /77186/.test(a)), `${vue} : aucune adresse ne porte le code de la commune`);
  await ctx.close();
}

verifier(erreurs.length === 0, "recherche : aucune erreur JavaScript" + (erreurs.length ? " (" + erreurs.join(" | ") + ")" : ""));
await navigateur.close();
console.log(echecs === 0 ? "recherche : zéro échec" : `recherche : ${echecs} échec(s)`);
process.exit(echecs === 0 ? 0 : 1);
