// Le quiz a son propre écran, atteignable depuis l'accueil (12/11/2026). Usage : node apps/mobile/tests/quiz-ecran-web.mjs http://localhost:8811
import { passerBienvenue } from "./_premier-lancement.mjs";
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, m) => { console.log((c ? "ok    " : "ECHEC ") + m); if (!c) echecs++; };
const nav = await chromium.launch();
const page = await (await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
await page.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", tailleTexte: 16, espacement: 1.5, contraste: "normal", policeDyslexie: false, animationsReduites: true, modeDaltonien: false, masquerImages: false })));
await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page);
/* 02/12/2026 : la carte du quiz, pleine largeur, sous les quatre cartes de l'accueil. */
await page.getByRole("link", { name: /^Quiz civique : testez votre culture civique/ }).first().click();
await page.getByRole("radio").first().waitFor({ timeout: 15000 });
ok(/\/quiz$/.test(page.url()), "l'accueil ouvre /quiz (" + page.url() + ")");
ok(await page.getByRole("radio").count() === 4, "quatre propositions");
ok((await page.getByTestId("quiz-rang").innerText()).trim() === "Question 1 sur 5", "« Question 1 sur 5 »");
/* Tout sur un écran avant la réponse : rien ne défile. */
const defile = await page.evaluate(() => Math.max(...[...document.querySelectorAll("*")].map(e => e.scrollHeight - e.clientHeight)));
ok(defile <= 1, "avant la réponse, rien ne défile (dépassement " + defile + " px)");
ok(await page.getByTestId("quiz-suivante").count() === 0, "« Question suivante » n'existe pas avant la réponse");
const boites = []; for (let i = 0; i < 4; i++) boites.push(await page.getByRole("radio").nth(i).boundingBox());
ok(boites.every((b, i) => b.height >= 44 && (i === 0 || b.y > boites[i - 1].y) && Math.abs(b.x - boites[0].x) < 1), "quatre cartes empilées, de 44 px au moins");
let rates = 0;
for (let i = 0; i < 5; i++) {
  await page.getByRole("radio").first().click();
  await page.waitForTimeout(350);
  const rate = await page.getByTestId("quiz-carte-faux").count(); rates += rate;
  ok(await page.getByTestId("quiz-carte-juste").evaluate(e => getComputedStyle(e).backgroundColor) === "rgb(74, 124, 89)" && await page.getByTestId("quiz-carte-juste").getByText("Juste", { exact: true }).count() === 1, `question ${i + 1} : le mot juste au vert du quiz, et « Juste » écrit`);
  if (rate) ok(await page.getByTestId("quiz-carte-faux").evaluate(e => getComputedStyle(e).backgroundColor) === "rgb(170, 74, 74)" && await page.getByTestId("quiz-carte-faux").getByText("Faux", { exact: true }).count() === 1, `question ${i + 1} : l'erreur au rouge du quiz, et « Faux » écrit`);
  const explication = await page.getByTestId("quiz-explication").innerText();
  ok(explication.length > 60 && /Texte de référence : /.test(explication), `question ${i + 1} : l'explication et son texte de référence`);
  const bs = await page.getByTestId("quiz-suivante").boundingBox();
  ok(bs && bs.y + bs.height <= 844, `question ${i + 1} : « Question suivante » à l'écran sans défiler (bas à ${bs && Math.round(bs.y + bs.height)} px)`);
  if (process.argv[3] && i === 0) await page.screenshot({ path: process.argv[3] + "/quiz-repondu.png" });
  await page.getByTestId("quiz-suivante").click(); await page.waitForTimeout(200);
}
await page.getByTestId("quiz-fin").waitFor({ timeout: 8000 });
ok((await page.getByTestId("quiz-fin").innerText()).trim() === (rates ? "Revoir les notions mal comprises" : "Série terminée"), "fin de série : « " + (await page.getByTestId("quiz-fin").innerText()).trim() + " »");
ok(await page.getByTestId("quiz-notion").count() === rates, `fin de série : ${rates} notion(s) à revoir, une par erreur`);
if (process.argv[3]) await page.screenshot({ path: process.argv[3] + "/quiz-fin.png" });
/* Plus aucun jeu (porteur, 26/12/2026, ADR 0043). */
const texte = (await page.locator("body").innerText()).toLowerCase();
for (const mot of ["points", " pts", "rang", "score", "partager", "bien joué", "bravo", "classement", "palmarès", "meilleur", "trophée", "/ 5"]) ok(!texte.includes(mot), `fin de série : aucun « ${mot.trim()} »`);
const profil = await page.evaluate(() => JSON.parse(localStorage.getItem("repere.profil") || "null"));
ok(profil && !("points" in profil), "rien du quiz n'est écrit dans repere.profil");
const cles = await page.evaluate(() => Object.keys(localStorage).concat(Object.keys(sessionStorage)));
ok(cles.every(k => ["repere.departement", "repere.profil"].includes(k)), "aucune clé de stockage en plus (" + cles.join(",") + ")");
await page.getByTestId("quiz-rejouer").click(); await page.waitForTimeout(400);
ok(await page.getByRole("radio").count() === 4 && await page.getByTestId("quiz-notion").count() === 0, "« Cinq autres questions » : une série neuve, les notions oubliées");
await page.goto(BASE + "/dictionnaire", { waitUntil: "networkidle" });
await page.getByLabel("Rechercher un mot du dictionnaire").first().waitFor({ timeout: 15000 });
ok(await page.getByRole("radio").count() === 0, "le dictionnaire ne contient pas le quiz");
ok(await page.getByTestId("dico-reference").count() >= 30, "le dictionnaire montre le texte de référence des mots relus");
await nav.close();
console.log(echecs ? `quiz : ${echecs} échec(s)` : "quiz : zéro échec");
process.exit(echecs ? 1 : 0);
