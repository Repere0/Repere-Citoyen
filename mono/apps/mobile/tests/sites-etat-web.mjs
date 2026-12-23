/* LES SITES DE L'ÉTAT (SIG) À L'ÉCRAN (22/12/2026) : bloc à part, replié, fichier demandé à l'ouverture seulement ; producteur,
 * licence et date écrits ; ordre alphabétique ; absence dite. Donnée d'essai servie ici. Usage : … http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3];
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const releve = { v: 1, genere_le: "2026-12-22", source: { producteur: "Service d'information du Gouvernement (SIG) (ESSAI)", licence: "Licence Ouverte 2.0", url: "https://www.data.gouv.fr/", maj: "2026-12-01" },
  sites: ["essai-a", "essai-b", "seine-et-marne", "yvelines"].map(x => ({ site: `${x}.gouv.fr`, url: `https://${x}.gouv.fr`, description: `Site d'essai ${x}, avec une description assez longue pour passer sur plusieurs lignes au téléphone, comme les vraies` })) };
const nav = await chromium.launch();
for (const [w, present] of [[390, true], [1440, true], [390, false]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: 900 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  let demandes = 0;
  await ctx.route("**/sites-etat.json", r => { demandes++; return present ? r.fulfill({ json: releve }) : r.fulfill({ status: 404, body: "" }); });
  const page = await ctx.newPage(), bloc = page.getByTestId("bloc-sites-etat");
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.goto(BASE + "/outils", { waitUntil: "networkidle" }); await page.waitForTimeout(700);
  ok(demandes === 0, `${w} px : ni l'accueil ni Outils ne demandent la liste (${demandes})`);
  const b = page.getByTestId("ouvrir-sites-etat");
  ok(await b.getAttribute("aria-expanded") === "false" && /Sites de l'État \(SIG\) — Licence Ouverte/i.test(await b.innerText()) && await bloc.evaluate(e => !e.closest('[data-testid^="section-"],[data-testid="bloc-demarches"]')), `${w} px : bloc nommé, replié, à part`);
  await b.click(); await page.waitForTimeout(present ? 900 : 4000);
  const t = await bloc.innerText();
  if (!present) { ok(/n'est pas encore sur cet appareil/.test(t) && /data\.gouv\.fr/.test(t), "liste absente : une phrase vraie et la source"); await ctx.close(); continue; }
  ok(demandes === 1 && await page.getByTestId("site-etat").count() === 4, `${w} px : l'ouverture charge la liste, une fois`);
  ok(/SIG/.test(t) && /Licence Ouverte 2\.0/.test(t) && /mise à jour le 1er décembre 2026/.test(t), `${w} px : producteur, licence et date écrits`);
  const m = await page.getByTestId("site-etat").evaluateAll(L => ({ noms: L.map(e => e.innerText.split("\n")[0]), bas: Math.min(...L.map(e => e.getBoundingClientRect().height)), coupe: L.flatMap(e => [...e.querySelectorAll("*")]).filter(e => !e.children.length && e.clientWidth && e.scrollWidth > e.clientWidth + 1).length }));
  /* 23/12/2026 : « Île-de-France » ne chapeaute que les préfectures ; un site national n'y est jamais rangé. */
  const groupes = await page.getByTestId("groupe-sites-etat").evaluateAll(L => L.map(g => [g.querySelector("h3")?.textContent, [...g.querySelectorAll('[data-testid="site-etat"]')].map(e => e.innerText.split("\n")[0])]));
  ok(JSON.stringify(groupes) === JSON.stringify([["Services Île-de-France (bêta)", ["seine-et-marne.gouv.fr", "yvelines.gouv.fr"]], ["Services pour toute la France", ["essai-a.gouv.fr", "essai-b.gouv.fr"]]]), `${w} px : les préfectures à part, les sites nationaux ailleurs (${JSON.stringify(groupes)})`);
  ok(/Paris n'y est pas : la liste du SIG ne décrit pas/.test(t), `${w} px : l'absence de Paris est expliquée`);
  ok(groupes.every(([, n]) => JSON.stringify(n) === JSON.stringify([...n].sort())) && m.bas >= 48 && !m.coupe, `${w} px : ordre alphabétique, cibles de 48 px, rien de coupé`);
  if (CAP) { await bloc.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${CAP}/sites-etat-${w}.png` }); }
  await b.click(); await b.click(); await page.waitForTimeout(300); ok(demandes === 1, `${w} px : rouvrir ne redemande rien`);
  await ctx.close();
}
await nav.close();
console.log(echecs ? `\n${echecs} ECHEC(S)` : "\nRESULTAT : les sites de l'État, à part, datés, chargés à la demande");
process.exit(echecs ? 1 : 0);
