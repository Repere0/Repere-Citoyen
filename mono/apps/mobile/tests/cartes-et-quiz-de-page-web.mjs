/* LES CARTES ET LE QUIZ DE PAGE (porteur, 26/12/2026, ADR 0044).
 *   - la carte-résumé d'une commune : les mêmes lignes pour toutes, source et date, ni élu ni parti ; rien ne se dessine avant l'ouverture ;
 *   - une carte par mot du dictionnaire dont la référence a été relue : aucune ligne n'en recouvre une autre, sur TOUTES les cartes ;
 *   - trois questions en bas d'une page : repliées, sans résultat chiffré, chaque réponse renvoie au mot.
 * Usage : node apps/mobile/tests/cartes-et-quiz-de-page-web.mjs http://localhost:8811 [dossier de captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3];
let echecs = 0; const ok = (c, m) => { console.log((c ? "ok    " : "ECHEC ") + m); if (!c) echecs++; };
const nav = await chromium.launch();
/* Du haut de chaque bloc au bas du précédent : rien ne se recouvre, sur la carte à sa vraie taille (celle qu'on capture). */
const recouvre = (page, haut) => page.evaluate(h => { const c = [...document.querySelectorAll('[data-testid="carte-story"]')].sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0];
  if (!c) return "aucune carte"; const d = c.querySelector(`[data-testid="${h}"]`), s = c.querySelector('[data-testid="carte-source"]'), e = c.querySelector('[data-testid="carte-etiquette"]');
  const p = [...c.querySelectorAll('[data-testid="carte-terme"], [data-testid="carte-commune"]')][0], m = d.getBoundingClientRect().bottom - s.getBoundingClientRect().top, n = e.getBoundingClientRect().bottom - p.getBoundingClientRect().top;
  return m > 0 || n > 8 ? `dépasse de ${Math.round(Math.max(m, n))} px` : ""; }, haut);
for (const [insee, nom] of [["77288", "Melun"], ["78551", "Saint-Germain-en-Laye"]]) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  await ctx.addInitScript(c => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: c.slice(0, 2), c })); }, insee);
  const p = await ctx.newPage(); await p.goto(BASE + "/chez-vous", { waitUntil: "networkidle" }); await p.waitForTimeout(2000);
  ok(await p.getByTestId("carte-story").count() === 0, `${nom} : aucune carte dessinée avant l'ouverture`);
  await p.getByRole("button", { name: `Partager le résumé : ${nom}` }).click(); await p.waitForTimeout(700);
  const t = (await p.getByTestId("carte-story").last().innerText()).replace(/\s+/g, " ");
  ok(t.includes(nom) && /€ dépensés par habitant en 20\d\d/.test(t) && /Source : OFGL, \d/.test(t), `${nom} : la formule, la source et sa date`);
  ok(!/maire|député|sénat|parti |vote/i.test(t), `${nom} : ni élu, ni parti, ni vote`);
  const r = await recouvre(p, await p.getByTestId("carte-fait").count() ? "carte-fait" : "carte-mediane"); ok(!r, `${nom} : rien ne se recouvre ${r}`);
  if (CAP) await p.locator('[aria-label="Aperçu de la carte"]').screenshot({ path: `${CAP}/carte-${insee}.png` });
  await ctx.close();
}
{ /* Paris : commune et département, aucune carte. */
  const c = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  await c.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "75", c: "75056" })); });
  const p = await c.newPage(); await p.goto(BASE + "/chez-vous", { waitUntil: "networkidle" }); await p.waitForTimeout(1500);
  ok(/Paris/.test(await p.locator("body").innerText()) && await p.getByRole("button", { name: /^Partager le résumé/ }).count() === 0, "Paris : pas de carte-résumé");
  await c.close();
}
const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
await ctx.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })));
const p = await ctx.newPage(); await p.goto(BASE + "/dictionnaire", { waitUntil: "networkidle" }); await p.waitForTimeout(1000);
const boutons = p.getByRole("button", { name: /^Partager ce mot : / }), n = await boutons.count(), mauvais = [];
ok(n >= 30, `${n} mots ont une carte (au moins 30)`);
/* 29/12/2026 (WCAG 2.5.3) : le nom commence par le texte visible, « Partager ce mot » ; il disait « Partager le mot … ». */
const debuts = await boutons.evaluateAll(es => es.map(e => [e.innerText.replace(/[\uE000-\uF8FF]/g, "").replace(/\s+/g, " ").trim(), e.getAttribute("aria-label") || ""]));
ok(debuts.length >= 30 && debuts.every(([t, nom]) => nom.startsWith(t)), `le nom de chaque bouton commence par son texte visible (${debuts.find(([t, nom]) => !nom.startsWith(t))?.join(" ≠ ") || "ok"})`);
for (let i = 0; i < n; i++) {
  await boutons.nth(i).evaluate(e => e.click()); await p.getByTestId("feuille-partage").waitFor({ timeout: 5000 }); await p.waitForTimeout(80);
  const r = await recouvre(p, "carte-definition"), mot = await p.getByTestId("carte-terme").first().innerText(); if (r) mauvais.push(`${mot} (${r})`);
  if (CAP && i % 8 === 0) await p.locator('[aria-label="Aperçu de la carte"]').screenshot({ path: `${CAP}/terme-${i}.png` });
  await p.getByRole("button", { name: "Fermer", exact: true }).click(); await p.getByTestId("feuille-partage").waitFor({ state: "detached", timeout: 5000 });
}
ok(!mauvais.length, `aucune carte du dictionnaire ne se recouvre ${mauvais.join(" ; ")}`);
for (const u of ["/procedure", "/elections", "/presidentielle-2027", "/finances#melun", "/qui-decide#melun"]) {
  await p.goto(BASE + "/sources"); await p.goto(BASE + u, { waitUntil: "networkidle" }); await p.waitForTimeout(u.includes("#") ? 3000 : 800);
  /* 02/01/2027 : au téléphone, les questions de 2027 sont dans chaque étape. */
  if (u === "/presidentielle-2027" && !await p.getByTestId("quiz-de-page").count()) await p.getByTestId("etape-ligne-election").click();
  ok(await p.getByTestId("quiz-reponses").count() === 0, `${u} : le quiz de page est replié`);
  await p.getByTestId("quiz-de-page").getByRole("button").first().click();
  for (let i = 0; i < 3; i++) {
    await p.getByTestId("quiz-reponses").getByRole("radio").first().click();
    ok(await p.getByTestId("quiz-reference").count() === 1 && await p.getByTestId("quiz-explication").getByRole("link", { name: /ouvrir le dictionnaire/ }).count() === 1, `${u}, question ${i + 1} : le texte officiel et le mot`);
    await p.getByTestId("quiz-de-page-suivante").click(); await p.waitForTimeout(150);
    ok(await p.evaluate(() => /^quiz-de-page-(question|fin)$/.test(document.activeElement?.getAttribute("data-testid") || "")), `${u}, question ${i + 1} : le focus suit, il ne retombe pas en haut de page`);
  }
  const t = await p.getByTestId("quiz-de-page-fin").innerText().catch(() => "");
  ok(t.length > 5 && !/\d\s*(\/|sur)\s*3|point|score|bravo/i.test(t), `${u} : la fin ne chiffre rien`);
}
ok(await p.evaluate(() => Object.keys(localStorage).every(k => k === "repere.profil" || k === "repere.departement")), "rien de plus n'est gardé sur l'appareil");
await nav.close();
console.log(echecs ? `${echecs} échec(s)` : "cartes et quiz de page : zéro échec");
process.exit(echecs ? 1 : 0);
