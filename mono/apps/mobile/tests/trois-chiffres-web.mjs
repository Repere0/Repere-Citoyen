/* « MA COMMUNE » SUR ORDINATEUR : TROIS CHIFFRES, UNE TENDANCE, UN LIEN (porteur, 24/12/2026). Les comptes de Melun sont modifiés à la
 * volée : tout publié ; un, deux ou trois chiffres absents ; un zéro publié ; population changée ; année précédente absente.
 * Usage : node apps/mobile/tests/trois-chiffres-web.mjs http://localhost:8811 [dossier de captures] */
import { chromium } from "playwright";
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3];
const b = await chromium.launch(); let rouge = 0;
const dire = (ok, t) => { console.log(`${ok ? "ok" : "ECHEC"} ${t}`); if (!ok) { rouge++; if (process.env.GITHUB_ACTIONS) console.log(`::error title=trois chiffres::${t}`); } };
const AGREGATS = { v: 1, regions: { "11": { nom: "Île-de-France", exercices: { "2025": { mediane: 1400, n: 1261, total: 1261, strates: { "20000-49999": { mediane: 1891, n: 131, total: 131 } } } } } } };
/* Positions du tableau plat : dépenses 3-4, dette 5-6, investissement 7-8 ; population 0. */
const vider = (...is) => c => { for (const i of is) { c["2025"][i] = null; c["2025"][i + 1] = null; } };
const CAS = [
  ["tout publié", () => {}, { n: 3, manque: null, tendance: /^2024 → 2025 : ([+−][\d,]+ %|stable) \(calcul Repère\)$/ }],
  ["dette absente", vider(5), { n: 2, manque: "Dette non publiée pour cette commune. Voir le budget", tendance: /2024 → 2025/ }],
  ["investissement et dette absents", vider(5, 7), { n: 1, manque: "Investissement et dette non publiés pour cette commune. Voir le budget", tendance: /2024 → 2025/ }],
  ["dépenses absentes", vider(3), { n: 2, manque: "Dépenses non publiées pour cette commune. Voir le budget", tendance: null }],
  ["dette publiée à zéro", c => { c["2025"][5] = 0; c["2025"][6] = 0; }, { n: 3, manque: null, tendance: /2024 → 2025/, zero: /Fin 2025, les comptes publiés ne portent aucune dette\./ }],
  ["population changée", c => { c["2024"][0] = 20000; }, { n: 3, manque: null, tendance: /^2024 → 2025 : pas de comparaison, la population publiée a trop changé\.$/ }],
  ["2024 absent", c => { delete c["2024"]; }, { n: 3, manque: null, tendance: /^2024 → 2025 : pas de comparaison, les dépenses 2024 ne sont pas publiées\.$/ }],
];
for (const [largeur, hauteur] of [[1440, 900], [1024, 768]]) for (const [nom, changer, attendu] of CAS) {
  if (largeur === 1024 && !/tout|investissement et/.test(nom)) continue;
  const c = await b.newContext({ viewport: { width: largeur, height: hauteur }, serviceWorkers: "block", reducedMotion: "reduce" });
  await c.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, alertes: [], mode: "sombre" })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await c.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await c.route("**/data/agregats-regionaux.json", r => r.fulfill({ json: AGREGATS }));
  await c.route("**/data/departments/77.json", async r => { const rep = await r.fetch(), d = await rep.json(); changer(d.communes["77288"].comptes); await r.fulfill({ response: rep, json: d }); });
  const p = await c.newPage(), erreurs = []; p.on("pageerror", e => erreurs.push(e.message));
  await p.goto(BASE + "/chez-vous", { waitUntil: "networkidle" }); await p.waitForTimeout(1500);
  const net = s => (s || "").replace(/\s+/g, " ").trim(), t = `${largeur} px, ${nom}`;
  const panneau = p.getByTestId("panneau-budget"), texte = net(await panneau.innerText());
  const n = await p.locator('[data-testid^="phrase-"]').count();
  const manque = await p.getByTestId("chiffre-manquant").count() ? net(await p.getByTestId("chiffre-manquant").innerText()) : null;
  const tendance = await p.getByTestId("tendance-depenses").count() ? net(await p.getByTestId("tendance-depenses").innerText()) : null;
  dire(n === attendu.n && manque === attendu.manque, `${t} : ${n} chiffre(s), ${manque || "rien ne manque"}`);
  dire(attendu.tendance === null ? tendance === null : attendu.tendance.test(tendance || ""), `${t} : tendance « ${tendance} »`);
  const phrases = (await p.locator('[data-testid^="phrase-"]').allInnerTexts()).map(net);
  dire(phrases.every(x => /^(En|Fin) 2025, .+\.$/.test(x)) && !/(^| )0 €/.test(texte) && !/national/i.test(texte) && !/Recettes/.test(texte), `${t} : une phrase datée par chiffre, aucun « 0 € »`);
  if (attendu.zero) dire(phrases.some(x => attendu.zero.test(x)), `${t} : le zéro publié se dit en toutes lettres`);
  if (nom === "tout publié") dire(/contre une médiane de 1 891 € en Île-de-France \(communes de même taille\)\.$/.test(phrases[0]), `${t} : ${phrases[0]}`);
  dire(await p.getByRole("button", { name: /^Le budget en détail/ }).count() === 1 && !erreurs.length, `${t} : un lien vers le détail, aucune erreur ${erreurs[0] || ""}`);
  dire(await p.evaluate(() => { const r = document.querySelector('[data-testid="panneau-budget"]').getBoundingClientRect(); return [...document.querySelectorAll('[data-testid="panneau-budget"] *')].every(e => e.getBoundingClientRect().right <= r.right + 1); }), `${t} : rien ne dépasse de la carte`);
  if (CAP) await p.screenshot({ path: `${CAP}/trois-${largeur}-${nom.replace(/\s+/g, "-")}.png`, fullPage: true });
  await c.close();
}
await b.close(); console.log(rouge ? `${rouge} échec(s)` : "zéro échec"); process.exit(rouge ? 1 : 0);
