/* « VOS ÉLUS » SUR L'ACCUEIL, SANS LE BUDGET (porteur, 16/12/2026, brief UI/UX, chantier 4).
 * Les attentes sont LUES dans les fichiers servis (fiche de la commune, deputes.json), jamais écrites ici : un maire
 * élu demain ne casse pas le test. À 390 px :
 *   - une ligne « Vos élus » : le maire et le député, leur rôle écrit, des initiales (aucune photo, aucun rang) ;
 *     toucher la ligne ouvre l'annuaire des élus ;
 *   - une commune partagée entre plusieurs circonscriptions ne désigne pas « un » député ;
 *   - le budget n'est plus sur l'accueil (porteur, 16/12/2026, 20 h 38) : il est dans Finances ;
 *   - l'accueil reste sous 1 280 px (ADR 0026), élus compris.
 * Usage : node apps/mobile/tests/accueil-elus-web.mjs http://localhost:8811 [captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const servi = async f => { try { const r = await fetch(BASE + "/data/" + f); return r.ok ? await r.json() : null; } catch { return null; } };
const DEPUTES = (await servi("deputes.json"))?.deputes || {};
const nav = await chromium.launch();

async function accueil(d, c) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  await ctx.addInitScript(([d, c]) => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d, c })); }, [d, c]);
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(3000);
  return { ctx, page };
}
const propre = n => n.toLowerCase().replace(/(^|[\s-])\p{L}/gu, m => m.toUpperCase());

for (const [d, c] of [["91", "91340"], ["77", "77288"]]) {
  const fiche = (await servi(`departments/${d}.json`))?.communes?.[c];
  const { ctx, page } = await accueil(d, c);
  const ligne = page.getByTestId("elus-accueil");
  verifier(await ligne.count() === 1, `${fiche.nom} : une ligne « Vos élus » sur la carte de la commune`);
  const texte = (await ligne.innerText()).replace(/\s+/g, " ");
  const maire = propre(fiche.maire.nom);
  verifier(texte.includes(`${maire}, maire`), `${fiche.nom} : le maire, nom et rôle écrits (« ${texte} »)`);
  const dep = DEPUTES[`${d}-${fiche.circo}`];
  verifier(dep && texte.includes(`${dep.prenom} ${dep.nom}, Assemblée nationale`), `${fiche.nom} : le député de la ${fiche.circo}e circonscription, lu dans deputes.json`);
  verifier(!/\b\d+\s*(votes?|interventions?|%)/.test(texte) && await ligne.locator("img").count() === 0, `${fiche.nom} : ni compteur ni photo dans la ligne`);
  const nom = await ligne.getAttribute("aria-label");
  verifier(nom && nom.includes(maire) && /Ouvrir l'annuaire des élus$/.test(nom), "le nom du lien porte les élus en entier et dit où il mène");
  const h = (await ligne.boundingBox()).height;
  verifier(h >= 44 && h <= 72, `${fiche.nom} : la ligne est compacte (${Math.round(h)} px) et touchable`);
  /* 16/12/2026, 20 h 38 (porteur) : les représentants, et pas le budget. */
  verifier(await page.getByTestId("budget-accueil").count() === 0, `${fiche.nom} : pas de budget sur l'accueil`);
  /* Même mesure qu'accueil-compact : le plus grand conteneur qui défile. */
  const hPage = await page.evaluate(() => { const sc = [...document.querySelectorAll("*")].filter(e => e.scrollHeight > e.clientHeight + 10 && e.clientHeight > 400).sort((a, b) => b.scrollHeight - a.scrollHeight)[0]; return sc ? sc.scrollHeight : document.documentElement.scrollHeight; });
  verifier(hPage <= 1280, `${fiche.nom} : l'accueil tient en 1 280 px au plus (${hPage} px)`);
  if (CAP) await page.screenshot({ path: `${CAP}/accueil-elus-${c}.png` });
  /* 23/12/2026 (porteur) : « Projets aidés par l'État (N) », une ligne ; N est le compte publié, l'écran s'ouvre sur la liste. */
  const projets = page.getByTestId("projets-accueil"), servis = (await servi(`projets/${d}.json`))?.communes?.[c];
  await page.waitForFunction(() => /\(\d+\)/.test(document.querySelector('[data-testid="projets-accueil"]')?.textContent || ""), null, { timeout: 8000 }).catch(() => {});
  const compte = Number(((await projets.innerText()).match(/\((\d+)\)/) || [])[1]);
  verifier(Array.isArray(servis) && compte === servis.length, `${fiche.nom} : le compte des projets est celui du fichier publié (${compte}, fichier : ${servis && servis.length})`);
  verifier((await projets.boundingBox()).height >= 44, `${fiche.nom} : la ligne des projets se touche`);
  await ligne.click(); await page.waitForTimeout(1500);
  verifier(new URL(page.url()).pathname === "/elus", `toucher la ligne ouvre l'annuaire des élus (${new URL(page.url()).pathname})`);
  await page.goBack(); await page.waitForTimeout(800);
  await projets.click(); await page.waitForTimeout(1500);
  verifier(new URL(page.url()).pathname === "/finances" && await page.getByRole("dialog", { name: "Projets aidés par l'État" }).count() > 0, "toucher « Projets aidés » ouvre leur liste dans Finances");
  await ctx.close();
}
{ /* Une commune partagée entre deux circonscriptions : pas « un » député. */
  const fiche = (await servi("departments/78.json"))?.communes?.["78646"];
  const { ctx, page } = await accueil("78", "78646");
  const texte = (await page.getByTestId("elus-accueil").innerText().catch(() => "")).replace(/\s+/g, " ");
  verifier(new RegExp(`${fiche.circo.length} députés \\(commune partagée\\)`).test(texte) && !/, Assemblée nationale/.test(texte), `Versailles : « ${fiche.circo.length} députés (commune partagée) », aucun député désigné (« ${texte} »)`);
  await ctx.close();
}
await nav.close();
console.log(echecs ? `accueil, élus : ${echecs} échec(s)` : "accueil, élus : zéro échec");
process.exit(echecs ? 1 : 0);
