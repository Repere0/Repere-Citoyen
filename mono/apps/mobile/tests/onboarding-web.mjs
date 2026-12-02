/* PREMIER LANCEMENT (28/11/2026, porteur, hotfix H2 ; avant : 13/11/2026, ADR 0009).
 * L'accueil EST l'onboarding : l'accroche A et la recherche de commune, sans barrière, sans rien garder sur l'appareil.
 * Le prénom, facultatif, se donne à la demande (Réglages, « Personnaliser ») ; ses gardes restent : nettoyé, refusé
 * s'il n'en est pas un, jamais dans une adresse demandée (invariant 2). Ancien en-tête, pour l'histoire :
 * Sans profil, l'accueil laisse la place à « Bienvenue sur Repère ». On vérifie : le voile de démarrage disparaît en
 * 1,5 s au plus et ne capte aucun geste ; tout tient sur un écran d'iPhone sans défiler ; un prénom refusé (chiffres)
 * n'est pas gardé ; un prénom donné est gardé, nettoyé, et l'accueil dit bonjour ; « Passer » n'en garde aucun ;
 * le prénom n'apparaît dans aucune adresse demandée (invariant 2) ; un lien profond n'est pas détourné.
 * Usage : node apps/mobile/tests/onboarding-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
import { passerBienvenue } from "./_premier-lancement.mjs";
const { chromium } = createRequire(process.cwd() + "/")("playwright");

const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const navigateur = await chromium.launch();
const nouveau = async () => {
  const contexte = await navigateur.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await contexte.newPage();
  const erreurs = [], demandees = [];
  page.on("pageerror", e => erreurs.push(String(e.message || e).slice(0, 160)));
  page.on("request", r => demandees.push(r.url()));
  return { contexte, page, erreurs, demandees };
};
const lireProfil = page => page.evaluate(() => JSON.parse(localStorage.getItem("repere.profil") || "null"));

/* 1. Première ouverture : l'accueil, l'accroche, la recherche ; rien de gardé */
{
  const { contexte, page, erreurs } = await nouveau();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.getByTestId("accroche").waitFor({ timeout: 10000 });
  verifier(!(await page.getByTestId("barriere-bienvenue").isVisible().catch(() => false)), "première ouverture : aucune barrière de bienvenue");
  verifier((await page.getByTestId("accroche").innerText()).trim() === "La vie publique, près de chez vous.", "première ouverture : la promesse (V1.1, 02/12/2026)");
  verifier(await page.getByLabel(/Où habitez-vous/).isVisible(), "première ouverture : la recherche de commune est là");
  /* V1.1 (02/12/2026, porteur) : la promesse, ses trois preuves et la recherche, dans le PREMIER écran (390 × 844). */
  const preuves = page.getByTestId("preuve");
  verifier(await preuves.count() === 3, `première ouverture : trois preuves de valeur (${await preuves.count()})`);
  for (const loc of [page.getByTestId("accroche"), preuves.last(), page.getByLabel(/Où habitez-vous/)]) {
    const b = await loc.boundingBox({ timeout: 3000 }).catch(() => null);
    verifier(b && b.y + b.height <= 844, `premier écran : visible sans défiler (bas à ${b && Math.round(b.y + b.height)} px)`);
  }
  verifier(!(await page.getByLabel(/Votre prénom/).isVisible().catch(() => false)), "première ouverture : aucun champ prénom avant la commune");
  verifier(!(await page.getByTestId("bandeau-decouverte").isVisible().catch(() => false)), "ouverture directe : pas de bandeau « Personnaliser » (réservé aux liens partagés)");
  verifier(await lireProfil(page) === null, "première ouverture : rien n'est gardé sur l'appareil");
  if (CAP) await page.screenshot({ path: `${CAP}/accueil-premiere.png` });
  verifier(erreurs.length === 0, "première ouverture : aucune erreur JavaScript" + (erreurs.length ? " (" + erreurs[0] + ")" : ""));
  await contexte.close();
}

/* 2. Le prénom, à la demande (Réglages) : refusé s'il n'en est pas un, nettoyé, jamais transmis */
{
  const { contexte, page, erreurs, demandees } = await nouveau();
  await page.goto(BASE + "/reglages", { waitUntil: "networkidle" });
  await page.getByTestId("changer-prenom").click();
  await page.getByTestId("barriere-bienvenue").waitFor({ state: "visible", timeout: 10000 });
  verifier(await page.getByText("Comment souhaitez-vous qu'on vous appelle ?").count() === 1, "à la demande : la question du prénom, un seul écran");
  for (const nom of [/^Continuer$/, /^Continuer sans prénom/]) {
    const b = await page.getByRole("button", { name: nom }).boundingBox({ timeout: 3000 }).catch(() => null);
    verifier(b && b.height >= 44, `bienvenue : cible tactile de 44 px au moins (${String(nom)} : ${b && Math.round(b.height)} px)`);
  }
  const champ = page.getByLabel(/Votre prénom/);
  await champ.fill("R2-D2 <script>");
  verifier(await page.getByText("Un prénom : des lettres", { exact: false }).count() === 1, "bienvenue : une saisie refusée est dite au lecteur");
  await champ.fill("  marie-Hélène  ");
  if (CAP) await page.screenshot({ path: `${CAP}/bienvenue.png` });
  await page.getByTestId("continuer-1").click();
  await page.getByTestId("barriere-bienvenue").waitFor({ state: "detached", timeout: 10000 });
  const profil = await lireProfil(page);
  verifier(profil && profil.prenom === "marie-Hélène", "« Continuer » garde le prénom, nettoyé, dans repere.profil (" + JSON.stringify(profil && profil.prenom) + ")");
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.getByTestId("bonjour").waitFor({ timeout: 10000 });
  verifier((await page.getByTestId("bonjour").innerText()).trim() === "Bonjour marie-Hélène", "accueil : « Bonjour marie-Hélène » remplace l'accroche");
  const cles = await page.evaluate(() => Object.keys(localStorage));
  verifier(cles.every(k => k === "repere.profil" || k === "repere.departement"), "aucune autre clé de stockage (" + cles.join(", ") + ")");
  verifier(!demandees.some(u => /marie|H%C3%A9l/i.test(u)), "le prénom n'apparaît dans aucune adresse demandée (" + demandees.length + " requêtes)");
  /* AU LANCEMENT SUIVANT, le voile de démarrage : bref, et il ne capte aucun geste. */
  await page.goto(BASE + "/", { waitUntil: "commit" });
  const voile = page.getByTestId("demarrage");
  await voile.waitFor({ state: "attached", timeout: 10000 });
  const pointeur = await voile.evaluate(e => getComputedStyle(e).pointerEvents);
  const vu = Date.now();
  await voile.waitFor({ state: "detached", timeout: 5000 });
  const duree = Date.now() - vu;
  verifier(pointeur === "none", "lancement suivant : le voile ne capte aucun geste (pointer-events " + pointeur + ")");
  verifier(duree <= 1500, "lancement suivant : le voile part en 1,5 s au plus (" + duree + " ms)");
  verifier(erreurs.length === 0, "aucune erreur JavaScript" + (erreurs.length ? " (" + erreurs[0] + ")" : ""));
  await contexte.close();
}

/* 3. « Pas de prénom », et une saisie refusée : AUCUN prénom gardé (V1.1, 02/12/2026, porteur : plus de « Citoyen »,
   masculin par défaut qui faisait croire à un prénom donné). La réponse est gardée (prenomRepondu, ADR 0017). */
for (const [saisie, quoi] of [[null, "« Passer »"], ["12345", "une saisie refusée"]]) {
  const { contexte, page } = await nouveau();
  await page.goto(BASE + "/reglages", { waitUntil: "networkidle" });
  await page.getByTestId("changer-prenom").click();
  await page.getByTestId("barriere-bienvenue").waitFor({ state: "visible", timeout: 10000 });
  if (saisie === null) await page.getByRole("button", { name: /^Continuer sans prénom/ }).click();
  else { await page.getByLabel(/Votre prénom/).fill(saisie); await page.getByTestId("continuer-1").click(); }
  await page.getByTestId("barriere-bienvenue").waitFor({ state: "detached", timeout: 10000 });
  await page.waitForTimeout(500);
  const profil = await lireProfil(page);
  verifier(profil && profil.prenom === "" && profil.prenomRepondu === true && profil.tailleTexte === 16, `${quoi} : aucun prénom gardé, la réponse gardée, réglages par défaut (${JSON.stringify(profil && [profil.prenom, profil.prenomRepondu])})`);
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.getByTestId("accroche").waitFor({ timeout: 10000 });
  verifier(await page.getByTestId("bonjour").count() === 0, `${quoi} : l'accueil ne dit pas « Bonjour Citoyen »`);
  await contexte.close();
}

/* 4. Un lien partagé ouvre son contenu (23/11/2026, porteur, ADR 0012). */
{
  const { contexte, page } = await nouveau();
  await page.goto(BASE + "/finances#melun", { waitUntil: "networkidle" });
  await page.waitForTimeout(1800);
  verifier(page.url().includes("/finances"), "lien partagé sans profil : l'adresse demandée n'est pas détournée");
  verifier(!(await page.getByTestId("barriere-bienvenue").isVisible().catch(() => false)), "lien partagé sans profil : aucune bienvenue ne couvre la page");
  verifier(/Où va l'argent de Melun/.test(await page.locator("body").innerText()), "lien partagé sans profil : le contenu (Finances de Melun) est lu tout de suite");
  verifier(await page.getByTestId("bandeau-decouverte").isVisible(), "lien partagé sans profil : un bandeau propose de personnaliser");
  verifier(await lireProfil(page) === null, "lien partagé : rien n'est gardé sur l'appareil sans que le lecteur le demande");
  await page.getByRole("button", { name: /^Personnaliser Repère/ }).click();
  await page.getByTestId("barriere-bienvenue").waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
  verifier(await page.getByTestId("barriere-bienvenue").isVisible(), "« Personnaliser » pose la bienvenue par-dessus la page");
  await passerBienvenue(page);
  verifier(page.url().includes("/finances") && !(await page.getByTestId("bandeau-decouverte").isVisible().catch(() => false)), "après la bienvenue : on reste sur Finances, le bandeau a disparu");
  await contexte.close();
}

/* 5. La carte du prénom (V1.1, 02/12/2026) : jamais à la première ouverture ; à la suivante si la commune est retenue,
   sans prénom ni réponse, une fois la question des alertes réglée (une seule proposition à la fois). « Non merci » est
   définitif. */
{
  const { contexte, page } = await nouveau();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.getByLabel(/Où habitez-vous/).fill("Melun");
  await page.getByRole("button", { name: /^Melun/ }).first().click();
  await page.getByTestId("question-retenir").waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: /^Oui, retenir Melun/ }).click();
  await page.waitForTimeout(800);
  verifier(await page.getByTestId("carte-prenom").count() === 0, "carte du prénom : absente à la première ouverture, même commune retenue");
  /* La question des alertes réglée (« Pas maintenant » garde []), comme un lecteur qui y a déjà répondu. */
  await page.evaluate(() => { const p = JSON.parse(localStorage.getItem("repere.profil") || "{}"); p.alertes = []; localStorage.setItem("repere.profil", JSON.stringify(p)); });
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.getByTestId("carte-prenom").waitFor({ timeout: 15000 }).catch(() => {});
  verifier(await page.getByTestId("carte-prenom").isVisible().catch(() => false), "carte du prénom : proposée à l'ouverture suivante");
  if (CAP) await page.screenshot({ path: `${CAP}/carte-prenom.png` });
  const b = await page.getByTestId("carte-prenom").boundingBox().catch(() => null);
  verifier(b && b.y + b.height <= 844 * 2, `carte du prénom : dans les deux premiers écrans (bas à ${b && Math.round(b.y + b.height)} px)`);
  await page.getByRole("button", { name: /^Non merci/ }).click();
  await page.waitForTimeout(500);
  const p = await lireProfil(page);
  verifier(p && p.prenomRepondu === true && p.prenom === "", "« Non merci » : la réponse est gardée, aucun prénom");
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  verifier(await page.getByTestId("carte-prenom").count() === 0, "« Non merci » : la carte ne revient pas");
  const cles = await page.evaluate(() => Object.keys(localStorage));
  verifier(cles.every(k => k === "repere.profil" || k === "repere.departement"), "carte du prénom : aucune autre clé (" + cles.join(", ") + ")");
  await contexte.close();
}

await navigateur.close();
console.log(echecs === 0 ? "onboarding : zéro échec" : `onboarding : ${echecs} échec(s)`);
process.exit(echecs === 0 ? 0 : 1);
