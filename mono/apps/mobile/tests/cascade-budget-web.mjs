/* INFOGRAPHIE 1 : LA CASCADE DU BUDGET (V10.1, 15/12/2026). Test d'acceptation : en 3 secondes, « ma commune encaisse Y,
 * dépense X, écart Z ». Propriétés gardées, téléphone ET ordinateur (Finances, vue « Recettes », Melun) :
 *   - la phrase à retenir écrit les trois nombres, l'écart annoncé comme un calcul ;
 *   - cinq lignes nommées (encaissé, salaires, investissement, autres dépenses, écart), jamais la couleur seule ;
 *   - les barres se posent bout à bout : chaque dépense commence où la précédente s'arrête ;
 *   - le texte de remplacement porte les mêmes nombres ; méthode et limites écrites en clair ; aucun mot de rang ;
 *   - la vue par défaut ne change pas (la cascade n'y est pas).
 * Usage : node apps/mobile/tests/cascade-budget-web.mjs http://localhost:8811 [dossier de captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3];
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const [plateforme, W, H, m] of [["téléphone", 390, 844, true], ["ordinateur", 1440, 900, false]]) {
  const ctx = await nav.newContext({ viewport: { width: W, height: H }, isMobile: m, hasTouch: m, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  const page = await ctx.newPage();
  await page.goto(BASE + "/finances?detail=1", { waitUntil: "networkidle" }); await page.waitForTimeout(3000);
  verifier(await page.getByTestId("cascade-budget").count() === 0, `${plateforme} : la vue par défaut ne change pas (pas de cascade)`);
  await page.getByRole("tab", { name: /Recettes/ }).first().click().catch(async () => page.getByText("Recettes", { exact: true }).first().click());
  await page.waitForTimeout(1200);
  const phrase = (await page.getByTestId("cascade-budget-phrase").innerText().catch(() => "")).replace(/\s+/g, " ");
  verifier(/^Melun a encaissé [\d ]+ € et dépensé [\d ]+ € par habitant en 20\d\d : écart de l'année [+−]?[\d ]+ € \(calcul Repère\)\.$/.test(phrase), `${plateforme} : la phrase à retenir (« ${phrase} »)`);
  const cles = ["recettes", "salaires", "investissement", "autres", "ecart"];
  const lignes = [];
  for (const c of cles) {
    const l = page.getByTestId(`cascade-${c}`);
    lignes.push(await l.count() ? await l.evaluate(e => { const barre = [...e.querySelectorAll("div")].filter(d => d.style.position === "absolute" && d.getBoundingClientRect().height >= 10)[0]; const b = barre ? barre.getBoundingClientRect() : null; return { texte: e.innerText.replace(/\s+/g, " "), g: b ? b.left : null, d: b ? b.right : null }; }) : null);
  }
  verifier(lignes.every(Boolean) && /^Encaissé/.test(lignes[0].texte) && /^Salaires/.test(lignes[1].texte) && /^Investissement/.test(lignes[2].texte) && /^Autres dépenses/.test(lignes[3].texte) && /^Écart de l'année/.test(lignes[4].texte),
    `${plateforme} : cinq lignes nommées (${lignes.map(l => l && l.texte).join(" | ")})`);
  const pres = (a, b) => a !== null && b !== null && Math.abs(a - b) <= 2;
  verifier(lignes.every(Boolean) && pres(lignes[1].d, lignes[0].d) && pres(lignes[2].d, lignes[1].g) && pres(lignes[3].d, lignes[2].g),
    `${plateforme} : les dépenses se posent bout à bout, de la recette vers la dépense`);
  const alt = await page.getByTestId("cascade-budget-dessin").getAttribute("aria-label").catch(() => "");
  verifier(/encaissé \d+ € ; salaires \d+ € ; investissement \d+ € ; autres dépenses \d+ € ; écart de l'année/.test(alt || ""), `${plateforme} : le texte de remplacement porte les nombres`);
  /* 16/12/2026 (ADR 0027, chantier 2) : la méthode se déplie sous « Comprendre ce graphique » ; le test fait le geste. */
  const depli = page.getByTestId("cascade-budget").getByRole("button", { name: /Comprendre ce graphique/ });
  if (await depli.count()) { await depli.click(); await page.waitForTimeout(400); }
  const methode = await page.getByTestId("cascade-budget-methode").innerText().catch(() => "");
  verifier(/^Méthode : .*OFGL.*calculs de Repère.* Limites : /.test(methode.replace(/\s+/g, " ")), `${plateforme} : méthode et limites écrites en clair`);
  const tout = (await page.getByTestId("cascade-budget").innerText()).toLowerCase();
  verifier(!/mieux|pire|meilleur|bon élève|mauvais|rang\b|top /.test(tout), `${plateforme} : aucun mot de rang ni de jugement`);
  if (CAP) { await page.getByTestId("cascade-budget").scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await page.screenshot({ path: `${CAP}/cascade-${W}.png` }); }
  await ctx.close();
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
console.log("cascade du budget : zéro échec");
