/* LES DEUX HÉMICYCLES, MÊME TAILLE SUR ORDINATEUR (porteur, 16/12/2026 : « infographie Sénat et Assemblée pas de la même
 * taille »). Mesuré à 1 440 x 900 avec les fichiers d'essai ci-dessous : l'Assemblée plafonnait à 320 px
 * (ui/hemicycle.tsx, « réduis de moitié », 08/12) et le Sénat à 640 px (ui/senat.tsx), deux règles écrites à deux
 * endroits. Propriétés gardées :
 *   - sur ordinateur, les deux dessins ont la même largeur (à 2 px près), dans un panneau de gauche de même largeur ;
 *   - aucun ne déborde de son panneau.
 * Fichiers d'essai, jamais une donnée réelle : 577 sièges à l'Assemblée, 348 au Sénat.
 * Usage : node apps/mobile/tests/hemicycles-bureau-web.mjs http://localhost:8811 [dossier-captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const REP = { RN: 123, LFI: 71, EPR: 91, SOC: 66, LR: 49, DEM: 36, HOR: 34, "LÉ": 38, GDR: 17, LIOT: 22, NI: 30 };
const groupesAN = {}; let k = 0;
for (const [g, n] of Object.entries(REP)) for (let i = 0; i < n; i++) groupesAN["PA" + String(++k).padStart(5, "0")] = { groupe: g };
const SRC = { producteur: "Assemblée nationale (ESSAI)", licence: "Licence Ouverte 2.0", url: "https://data.assemblee-nationale.fr/", releve_le: "2026-12-07" };
const GROUPES_SENAT = [["CRCE-K", 18], ["ECOLO", 16], ["INDEP", 20], ["Les Républicains", 132], ["RDPI", 24], ["RDSE", 16], ["SER", 65], ["UCI", 57]];
const senateurs = []; let i = 0;
for (const [g, n] of GROUPES_SENAT) for (let j = 0; j < n; j++, i++) senateurs.push({ id: "M" + i, nom: "Nom" + i, prenom: "Prénom", civilite: "M.", siege: i + 1, groupe: g, groupeLibelle: g, commission: "Commission des lois", fiche: "https://www.senat.fr/senateur/exemple" + i + ".html" });
const SENAT = { v: 1, genere_le: "2026-12-07", source: { producteur: "Sénat (ESSAI)", licence: "Licence Ouverte 2.0", url: "https://exemple.invalid/senateurs.json" }, groupes: GROUPES_SENAT.map(([sigle, sieges]) => ({ sigle, sieges, libelle: sigle })), senateurs };

const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
await ctx.route("**/data/deputes-groupes.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ source: SRC, genere_le: "2026-12-07", groupes: groupesAN }) }));
await ctx.route("**/senateurs.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SENAT) }));
const page = await ctx.newPage();
const mesures = {};
for (const ch of ["an", "senat"]) {
  await page.goto(`${BASE}/scrutins?chambre=${ch}`, { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  mesures[ch] = await page.evaluate(() => {
    /* Le dessin : par son identifiant, ou (avant le 16/12) le parent des sièges du Sénat. */
    const s0 = document.querySelector('[data-testid="siege-senat"]');
    const d = document.querySelector('[data-testid="hemicycle-dessin"]') || (s0 && s0.parentElement && s0.parentElement.parentElement);
    if (!d) return null;
    const r = d.getBoundingClientRect();
    const siege = [...d.querySelectorAll("div")].map(e => e.getBoundingClientRect()).filter(x => x.width > 0 && x.width < 30 && Math.abs(x.width - x.height) < 1)[0];
    let p = d.parentElement; while (p && p.getAttribute("data-testid") !== "panneau-hemicycle" && p !== document.body) p = p.parentElement;
    const pr = p && p !== document.body ? p.getBoundingClientRect() : null;
    return { largeur: Math.round(r.width), panneau: pr ? Math.round(pr.width) : null, siege: siege ? Math.round(siege.width * 10) / 10 : 0, deborde: !!pr && (r.left < pr.left - 1 || r.right > pr.right + 1) };
  });
  if (CAP) await page.screenshot({ path: `${CAP}/hemicycle-bureau-${ch}.png` });
}
const { an, senat } = mesures;
verifier(!!an && !!senat, `les deux dessins sont là (Assemblée : ${JSON.stringify(an)} ; Sénat : ${JSON.stringify(senat)})`);
if (an && senat) {
  verifier(Math.abs(an.largeur - senat.largeur) <= 2, `même largeur sur ordinateur (Assemblée ${an.largeur} px, Sénat ${senat.largeur} px)`);
  verifier(an.panneau !== null && an.panneau === senat.panneau, `même mise en page : le dessin dans un panneau de gauche de même largeur (Assemblée ${an.panneau} px, Sénat ${senat.panneau} px)`);
  verifier(!an.deborde && !senat.deborde, `aucun dessin ne déborde de son panneau (Assemblée ${an.deborde}, Sénat ${senat.deborde})`);
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
console.log("hémicycles sur ordinateur : zéro échec");
