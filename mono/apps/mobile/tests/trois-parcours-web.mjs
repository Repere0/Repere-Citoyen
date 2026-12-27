/* TROIS PARCOURS, SANS IMPASSE (porteur, 24/12/2026 : « trois parcours testés par Playwright, moins de 3 clics par étape »).
 *   1. commune → élus → député → derniers votes ;
 *   2. commune → budget → projets aidés → la source du budget (OFGL) ;
 *   3. Parlement → scrutin → texte officiel → fiche d'un député.
 * Chaque étape compte ses clics : trois au plus. Rien n'est atteint en tapant une adresse, sauf le départ. Téléphone et ordinateur.
 * Le relevé des scrutins n'est pas dans le dépôt : un scrutin d'essai est servi, avec des députés réels de deputes.json.
 * Usage : node apps/mobile/tests/trois-parcours-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0; const verifier = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };
const deputes = Object.values((await (await fetch(BASE + "/data/deputes.json")).json()).deputes).filter(d => d.acteurRef).slice(0, 2);
const nomDe = d => `${d.prenom} ${d.nom}`;
const SOURCE = { producteur: "Assemblée nationale (essai)", producteur_affiche: "Assemblée nationale (essai)", licence: "Licence Ouverte 2.0", url: "https://exemple.invalid", releve_le: "2026-12-14" };
const sc = { n: "10426", d: "2026-12-14", t: "l'ensemble du projet de loi d'essai", ty: "scrutin public solennel", s: "l'Assemblée nationale a adopté", dec: { pour: "2", contre: "0", abstentions: "0" }, nv: "2", url: "https://exemple.invalid/10426", lot: 0 };
const detail = { ...sc, u: "x", dl: "Texte d'essai", dr: "DLR5L17N54445", groupes: [{ ref: "PO1", nom: "Groupe d'essai", couleur: "", pour: 2, contre: 0, abstentions: 0, positions: deputes.map(d => ({ a: d.acteurRef, n: nomDe(d), p: "p" })) }] };
const nav = await chromium.launch();
for (const [vue, W, H] of [["téléphone", 390, 844], ["ordinateur", 1440, 900]]) {
  const ctx = await nav.newContext({ viewport: { width: W, height: H }, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); if (!localStorage.getItem("repere.departement")) localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/deputes-groupes.json", r => r.fulfill({ json: { v: 1, genere_le: "2026-12-14", source: SOURCE, groupes: Object.fromEntries(deputes.map(d => [d.acteurRef, { groupe: "EPR", nom: nomDe(d) }])) } }));
  await ctx.route("https://www.assemblee-nationale.fr/**", r => r.fulfill({ body: "essai" }));
  await ctx.route("**/scrutins-index.json", r => r.fulfill({ json: { v: 2, source: SOURCE, total_source: 1, total_publics: 1, taille_lot: 100, scrutins: [sc] } }));
  await ctx.route("**/scrutins-details/0000.json", r => r.fulfill({ json: { v: 1, source: SOURCE, scrutins: [detail] } }));
  const p = await ctx.newPage(); const erreurs = []; p.on("pageerror", e => erreurs.push(e.message));
  const partir = async () => { await p.goto(BASE + "/chez-vous", { waitUntil: "networkidle" }); await p.waitForTimeout(1500); };
  /* Une étape : une suite de cibles touchées une à une ; la preuve d'arrivée est lue à l'écran. */
  const etape = async (nom, cibles, arrivee) => {
    let clics = 0;
    try { for (const c of cibles) { await c().filter({ visible: true }).first().click({ timeout: 8000 }); clics++; await p.waitForTimeout(900); }
      await arrivee().filter({ visible: true }).first().waitFor({ timeout: 8000 }); verifier(clics <= 3, `${vue} · ${nom} : ${clics} clic(s)`); }
    catch (e) { verifier(false, `${vue} · ${nom} : impasse après ${clics} clic(s) (${String(e.message).split("\n")[0].slice(0, 90)})`); }
  };
  const barre = n => () => p.getByRole(W >= 1024 ? "link" : "tab", { name: n });
  await partir();
  await etape("1a. commune → élus", [barre(/Qui décide/)], () => p.getByRole("button", { name: /^Assemblée nationale|^Parlement/ }));
  await etape("1b. élus → député", W >= 1024 ? [() => p.getByRole("button", { name: /^Parlement, Assemblée/ }), () => p.getByRole("link", { name: /À l'Assemblée nationale/ })] : [() => p.getByRole("link", { name: /À l'Assemblée nationale/ })], () => p.getByRole("button", { name: /^Questions écrites/ }));
  await etape("1c. député → derniers votes", [], () => p.getByRole("button", { name: /^Comprendre ce vote/ }));
  await partir();
  await etape("2a. commune → budget", W >= 1024 ? [() => p.getByRole("button", { name: /^Le budget en détail/ })] : [barre(/Budget/)], () => p.getByText(/Sur 100/));
  await etape("2b. budget → projets aidés", [() => p.getByRole("button", { name: /^Voir les \d+\sprojets aidés/ })], () => p.getByTestId("ligne-projet"));
  await etape("2c. projets → source du budget", [() => p.getByRole("button", { name: /^Fermer/ }), () => p.getByRole("button", { name: /Observatoire des finances/ })], () => p.getByRole("link", { name: /ouvre|site|source|jeu/i }));
  await partir();
  await etape("3a. commune → Parlement", W >= 1024 ? [barre(/Le Parlement/)] : [() => p.getByRole("button", { name: /^Aller plus loin/ }), () => p.getByRole("button", { name: /^Le Parlement/ })], () => p.getByRole("button", { name: /^Scrutin n°10426/ }));
  await etape("3b. Parlement → scrutin", [() => p.getByRole("button", { name: /^Scrutin n°10426/ })], () => p.getByTestId("decompte-scrutin"));
  const texte = p.getByRole("link", { name: /dossier/i }).filter({ visible: true });
  const [ouvert] = await Promise.all([ctx.waitForEvent("page", { timeout: 6000 }).catch(() => null), texte.first().click({ timeout: 6000 }).catch(() => {})]);
  if (ouvert) await ouvert.waitForURL(/dossiers/, { timeout: 8000 }).catch(() => {});
  verifier(!!ouvert && /assemblee-nationale\.fr\/dyn\/17\/dossiers\/DLR5L17N54445/.test(ouvert.url()), `${vue} · 3c. scrutin → texte officiel : le dossier s'ouvre (${ouvert ? ouvert.url() : "rien"})`);
  if (ouvert) await ouvert.close();
  await etape("3d. scrutin → fiche d'un député", [() => p.getByTestId("groupe-cellule"), () => p.getByRole("link", { name: new RegExp(nomDe(deputes[0])) })], () => p.getByRole("heading", { name: new RegExp(deputes[0].nom, "i") }));
  verifier(!erreurs.length, `${vue} : aucune erreur JavaScript${erreurs.length ? " : " + erreurs[0] : ""}`);
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "trois parcours : zéro échec"); process.exit(echecs ? 1 : 0);
