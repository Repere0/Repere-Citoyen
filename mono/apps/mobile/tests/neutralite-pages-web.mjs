/* NEUTRALITÉ DES PAGES DE CAMPAGNE ET DE « QUI DÉCIDE » (porteur, 26/12/2026), sur le texte RENDU, téléphone et ordinateur. La question posée à chaque
 * page : un directeur de campagne pourrait-il s'en servir ? Aucun mot qui juge, aucun appel à voter pour ou contre, aucune photo de candidat, aucun
 * bouton pour partager. Les mots cherchés sont prouvés sur un texte témoin. Usage : node apps/mobile/tests/neutralite-pages-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0; const verifier = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };
const JUGE = /(?<![\p{L}])(favoris?|favorites?|outsiders?|challengers?|en tête|devance|grands? candidats?|petits? candidats?|extrême[- ]\p{L}+|populistes?|radical(?:e|es|aux)?|modéré(?:e|s|es)?|polémiques?|controversée?s?|scandales?|promet(?:tent)?|échecs?|succès|meilleure?s?|pires?|sondages?|intentions de vote)(?![\p{L}])/giu;
const APPEL = /votez (pour|contre)|soutenez|rejoignez|faites barrage|mobilisez-vous/i;
/* La page « Nos engagements » cite ce que Repère ne fait pas (« aucun sondage ») : là, seul l'appel au vote est cherché. */
const PAGES = [["/presidentielle-2027", true], ["/candidats", true], ["/presidentielles-passees", true], ["/elections", true], ["/neutralite-2027", false], ["/qui-decide", true]];
verifier("Le favori devance un petit candidat".match(JUGE).length === 3 && APPEL.test("Votez pour elle"), "témoin : les mots interdits sont bien reconnus");
const nav = await chromium.launch();
for (const W of [390, 1440]) {
  const ctx = await nav.newContext({ viewport: { width: W, height: 900 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, animationsReduites: true })); });
  const page = await ctx.newPage();
  for (const [chemin, juge] of PAGES) {
    await page.goto(BASE + chemin, { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
    /* Tous les onglets et accordéons ouverts : on lit aussi ce qui est replié. */
    let texte = await page.locator("body").innerText();
    if (chemin === "/presidentielle-2027") for (const c of ["election", "voter", "institutions", "verifier", "agir", "campagne"]) {
      if (!await page.getByTestId(`etape-ligne-${c}`).count()) await page.getByTestId("parcours-liste").getByRole("button").first().click();
      await page.getByTestId(`etape-ligne-${c}`).click(); await page.waitForTimeout(250);
      for (let b = page.getByTestId(`hub-${c}`).locator('[aria-expanded="false"]'), k = 0; k < 30 && await b.count(); k++) await b.first().click();
      texte += "\n" + await page.getByTestId(`hub-${c}`).innerText(); }
    for (const t of await page.getByRole("tab").all()) { await t.click().catch(() => {}); await page.waitForTimeout(250); texte += "\n" + await page.locator("body").innerText(); }
    for (let k = 0; k < 40; k++) { const b = page.locator('main [aria-expanded="false"], [role="main"] [aria-expanded="false"]').nth(k); if (!(await b.count())) break; await b.click({ timeout: 1500 }).catch(() => {}); }
    texte += "\n" + await page.locator("body").innerText();
    const mots = juge ? [...new Set((texte.match(JUGE) || []).map(x => x.toLowerCase()))] : [];
    verifier(texte.length > 400 && !mots.length, `${W} px ${chemin} : aucun mot qui juge${mots.length ? ` (${mots.join(", ")})` : ""}`);
    verifier(!APPEL.test(texte), `${W} px ${chemin} : aucun appel à voter pour ou contre`);
    /* Une seule carte permise : la date du scrutin (porteur, 25/12/2026), sans candidat ni parti ; son contenu est gardé par cartes.test.mjs. */
    const partages = await page.getByRole("button", { name: /^Partager/ }).evaluateAll(es => es.map(e => e.getAttribute("aria-label") || e.textContent)), images = await page.locator("img").count();
    if (/2027|candidats|passees/.test(chemin)) verifier(images === 0 && partages.every(x => x === "Partager : Présidentielle 2027" || /date|tour/i.test(x)), `${W} px ${chemin} : ni photo, ni partage d'autre chose que la date (${images} image, ${partages.join(" ; ") || "aucun partage"})`);
  }
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} ÉCHEC(S)` : "neutralité des pages : zéro échec"); process.exit(echecs ? 1 : 0);
