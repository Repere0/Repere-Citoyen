/* INFOGRAPHIE 2 : L'ÉVOLUTION DU BUDGET (V10.1, 15/12/2026). Test d'acceptation : la tendance se lit en 3 secondes.
 * Téléphone et ordinateur (Finances, vue « Évolution », Melun, comptes locaux : 2021 publié SANS frais de personnel,
 * 2024 et 2025 complets) :
 *   - la phrase à retenir dit le premier et le dernier exercice, les deux montants et la variation (calcul annoncé) ;
 *   - une colonne par exercice publié et complet (2024, 2025), aucune inventée, et 2021 nommé comme incomplet ;
 *   - les colonnes montent avec le total ; la médiane de la strate est tracée sur chaque colonne ;
 *   - les années absentes sont nommées dans les limites ; aucun mot de rang.
 * Usage : node apps/mobile/tests/evolution-budget-web.mjs http://localhost:8811 [dossier de captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3];
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const strate = m => ({ "20000-49999": { mediane: m, n: 131, total: 131 } });
const AGREGATS = { v: 1, regions: { "11": { nom: "Île-de-France", exercices: { "2021": { mediane: 1182, n: 1260, total: 1260, strates: strate(1595) }, "2024": { mediane: 1376, n: 1261, total: 1261, strates: strate(1855) }, "2025": { mediane: 1407, n: 1258, total: 1258, strates: strate(1891) } } } } };
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const [plateforme, W, H, m] of [["téléphone", 390, 844, true], ["ordinateur", 1440, 900, false]]) {
  const ctx = await nav.newContext({ viewport: { width: W, height: H }, isMobile: m, hasTouch: m, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/data/agregats-regionaux.json", r => r.fulfill({ json: AGREGATS }));
  const page = await ctx.newPage();
  await page.goto(BASE + "/finances?detail=1", { waitUntil: "networkidle" }); await page.waitForTimeout(3000);
  await page.getByRole("tab", { name: /Évolution/ }).first().click().catch(async () => page.getByText("Évolution", { exact: true }).first().click());
  await page.waitForTimeout(1500);
  const phrase = (await page.getByTestId("evolution-budget-phrase").innerText().catch(() => "")).replace(/\s+/g, " ");
  verifier(/^De 2024 à 2025, les dépenses de Melun passent de [\d ]+ € à [\d ]+ € par habitant \([+−]\d+ %, calcul Repère\)\.$/.test(phrase), `${plateforme} : la phrase à retenir (« ${phrase} »)`);
  const ans = [];
  for (const an of ["2021", "2022", "2023", "2024", "2025"]) ans.push(await page.getByTestId(`evolution-${an}`).count());
  verifier(ans.join("") === "00011", `${plateforme} : une colonne par exercice publié et complet, rien d'inventé (${ans.join("")})`);
  const hauteurs = [];
  for (const an of ["2024", "2025"]) hauteurs.push(await page.getByTestId(`evolution-${an}`).evaluate(e => { const c = [...e.children].find(x => x.children.length >= 3); return c ? Math.round(c.getBoundingClientRect().height) : 0; }));
  verifier(hauteurs[0] > 0 && hauteurs[0] < hauteurs[1], `${plateforme} : les colonnes montent avec le total (${hauteurs.join(" < ")} px)`);
  const medianes = await Promise.all(["2024", "2025"].map(an => page.getByTestId(`mediane-${an}`).count()));
  verifier(medianes.every(n => n === 1), `${plateforme} : la médiane de la strate tracée sur chaque colonne`);
  /* 24/12/2026 (P0) : un trait plein, et sa valeur écrite avec l'exercice. */
  verifier(await page.getByTestId("mediane-2025").evaluate(e => getComputedStyle(e).borderTopStyle) === "solid", `${plateforme} : la médiane en trait plein`);
  const dite = await page.getByTestId("mediane-valeur").innerText().catch(() => "");
  verifier(/^Médiane des communes de sa taille : [\d\s\u202f\u00a0]+€ par habitant en 2025$/.test(dite), `${plateforme} : la médiane écrite avec sa valeur (${dite})`);
  /* 16/12/2026 (porteur, chantier 2) : la méthode se déplie sous « Comprendre ce graphique » ; le test fait le geste du lecteur. */
  verifier(await page.getByTestId("evolution-budget-methode").count() === 0, `${plateforme} : la méthode n'est plus un pavé sous le dessin (repliée)`);
  const depli = page.getByTestId("evolution-budget").getByRole("button", { name: /Comprendre ce graphique/ });
  verifier(await depli.count() === 1 && await depli.getAttribute("aria-expanded") === "false", `${plateforme} : « Comprendre ce graphique : sources et méthode » se déplie (aria-expanded)`);
  if (await depli.count()) { await depli.click(); await page.waitForTimeout(400); }
  const methode = (await page.getByTestId("evolution-budget-methode").innerText().catch(() => "")).replace(/\s+/g, " ");
  verifier(/2021 : publié sans toutes les lignes/.test(methode) && /inflation/.test(methode), `${plateforme} : l'exercice incomplet et la limite de l'inflation sont écrits (« ${methode.slice(0, 160)} »)`);
  const tout = (await page.getByTestId("evolution-budget").innerText().catch(() => "")).toLowerCase();
  verifier(!/mieux|pire|meilleur|(^|\s)rangs?(?![a-zé])|top /.test(tout), `${plateforme} : aucun mot de rang ni de jugement`);
  if (CAP) { await page.getByTestId("evolution-budget").scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(300); await page.screenshot({ path: `${CAP}/evolution-${W}.png` }); }
  await ctx.close();
}
/* 16/12/2026 (porteur, chantier 2) : PLUS DE TROU MUET. Melun avec 2021 complet (frais de personnel ajoutés à la
   fixture) : colonnes 2021, 2024, 2025 ; 2022 et 2023 manquent dans Repère. Chacune a sa colonne vide marquée
   « absent », et une ligne sous le dessin dit pourquoi. */
for (const [plateforme, W, H, m] of [["téléphone", 390, 844, true], ["ordinateur", 1440, 900, false]]) {
  const ctx = await nav.newContext({ viewport: { width: W, height: H }, isMobile: m, hasTouch: m, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/data/agregats-regionaux.json", r => r.fulfill({ json: AGREGATS }));
  await ctx.route("**/data/departments/77.json", async r => {
    const rep = await r.fetch(); const d = await rep.json();
    const ex = d.communes["77288"].comptes["2021"]; ex[9] = 40000000; ex[10] = 994;
    await r.fulfill({ response: rep, json: d });
  });
  const page = await ctx.newPage();
  await page.goto(BASE + "/finances?detail=1", { waitUntil: "networkidle" }); await page.waitForTimeout(3000);
  await page.getByRole("tab", { name: /Évolution/ }).first().click().catch(async () => page.getByText("Évolution", { exact: true }).first().click());
  await page.waitForTimeout(1500);
  const ans = [];
  for (const an of ["2021", "2022", "2023", "2024", "2025"]) ans.push((await page.getByTestId(`evolution-${an}`).count()) ? "c" : (await page.getByTestId(`evolution-absente-${an}`).count()) ? "a" : "-");
  verifier(ans.join("") === "caacc", `${plateforme}, trou 2022-2023 : colonnes 2021, 2024, 2025 et deux colonnes « absent » à leur place (${ans.join("")})`);
  const note = (await page.getByTestId("evolution-absentes").innerText().catch(() => "")).replace(/\s+/g, " ");
  verifier(/^2022 et 2023 : comptes pas encore repris par Repère/.test(note), `${plateforme} : une ligne dit pourquoi (« ${note} »)`);
  const ordre = await page.evaluate(() => ["2021", "2022", "2023", "2024", "2025"].map(a => { const e = document.querySelector(`[data-testid="evolution-${a}"], [data-testid="evolution-absente-${a}"]`); return e ? Math.round(e.getBoundingClientRect().x) : -1; }));
  verifier(ordre.every((x, i) => x >= 0 && (i === 0 || x > ordre[i - 1])), `${plateforme} : les cinq années dans l'ordre, de gauche à droite (${ordre.join(" < ")})`);
  if (CAP) { await page.getByTestId("evolution-budget").scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(300); await page.screenshot({ path: `${CAP}/evolution-trou-${W}.png` }); }
  await ctx.close();
}
/* 16/12/2026, 12 h 08 (porteur) : après #156, la collecte publie 2022 et 2023. Mesure du runner pour Melun : 2 231 € et
   2 405 € de dépenses par habitant. Fixture : ces deux exercices ajoutés (les autres postes recopiés de 2024, mis à
   l'échelle) ; on attend cinq colonnes pleines et plus aucune colonne « absent ». */
for (const [plateforme, W, H, m] of [["téléphone", 390, 844, true], ["ordinateur", 1440, 900, false]]) {
  const ctx = await nav.newContext({ viewport: { width: W, height: H }, isMobile: m, hasTouch: m, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/data/agregats-regionaux.json", r => r.fulfill({ json: AGREGATS }));
  await ctx.route("**/data/departments/77.json", async r => {
    const rep = await r.fetch(); const d = await rep.json();
    const c = d.communes["77288"].comptes;
    c["2021"][9] = 40000000; c["2021"][10] = 994;
    for (const [an, hab] of [["2022", 2231], ["2023", 2405]]) {
      const k = hab / c["2024"][4];
      c[an] = c["2024"].map((v, i) => (typeof v === "number" && i > 0 ? Math.round(v * k) : v));
      c[an][4] = hab;
    }
    await r.fulfill({ response: rep, json: d });
  });
  const page = await ctx.newPage();
  await page.goto(BASE + "/finances?detail=1", { waitUntil: "networkidle" }); await page.waitForTimeout(3000);
  await page.getByRole("tab", { name: /Évolution/ }).first().click().catch(async () => page.getByText("Évolution", { exact: true }).first().click());
  await page.waitForTimeout(1500);
  const ans = [];
  for (const an of ["2021", "2022", "2023", "2024", "2025"]) ans.push((await page.getByTestId(`evolution-${an}`).count()) ? "c" : (await page.getByTestId(`evolution-absente-${an}`).count()) ? "a" : "-");
  verifier(ans.join("") === "ccccc", `${plateforme}, 2022 et 2023 publiés : cinq colonnes pleines (${ans.join("")})`);
  verifier(await page.getByTestId("evolution-absentes").count() === 0, `${plateforme} : plus de ligne « pas encore repris »`);
  const debord = await page.getByTestId("evolution-budget-dessin").evaluate(e => e.scrollWidth > e.clientWidth + 1);
  verifier(!debord, `${plateforme} : les cinq colonnes tiennent dans la carte, sans débordement`);
  /* 27/12/2026 (porteur) : une pilule par année dessinée ; un appui change le panneau « Détail pour … », rien ne flotte. */
  const panneau = async () => (await page.getByTestId("detail-annee-panneau").innerText().catch(() => "")).replace(/\s+/g, " ");
  const pilules = page.getByTestId("detail-annee-pilules").getByRole("tab");
  verifier((await pilules.allInnerTexts()).join(" ") === "2021 2022 2023 2024 2025", `${plateforme} : cinq pilules, une par année dessinée`);
  verifier(/^Détail pour 2025 /.test(await panneau()), `${plateforme} : la dernière année est ouverte (« ${await panneau()} »)`);
  const tailles = await pilules.evaluateAll(l => l.map(e => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height); }));
  verifier(tailles.length === 5 && tailles.every(t => t >= 44), `${plateforme} : chaque pilule fait 44 px au moins (${tailles.map(Math.round).join(", ")})`);
  if (tailles.length) await pilules.nth(1).click(); await page.waitForTimeout(300);
  const p22 = await panneau();
  const n = p22.replace(/Médiane.*/, "").replace(/^Détail pour \d{4}/, "").match(/\d[\d ]*(?= €)/g)?.map(x => Number(x.replace(/ /g, ""))) ?? [];
  verifier(/^Détail pour 2022 2 231 €/.test(p22) && n.length === 4 && n[1] + n[2] + n[3] === n[0], `${plateforme} : 2022 choisi, les trois parts font le total (${n.join(" ; ")})`);
  if (CAP) { await page.getByTestId("evolution-budget").scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(300); await page.screenshot({ path: `${CAP}/evolution-5-ans-${W}.png` }); }
  await ctx.close();
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
console.log("évolution du budget : zéro échec");
