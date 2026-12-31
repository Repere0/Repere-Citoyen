/* LE MANIFESTE ET LA CHARTE DE REFUS À L'ÉCRAN (porteur, 25/12/2026), et leurs liens au bas de chaque page.
 * Usage : node apps/mobile/tests/textes-publics-web.mjs http://localhost:8811 [captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3];
/* 27/12/2026 (porteur : « réduire le scrolling au max ») : hauteurs repliées à 360 px. Avant la refonte, à 390 px : 2 298, 1 423 et 1 947. */
const PLAFOND = { manifeste: 1250, "charte-de-refus": 1560, "neutralite-2027": 1900 };
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
for (const [w, h] of [[360, 780], [1440, 900]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const page = await ctx.newPage(), t = `${w} px`, erreurs = []; page.on("pageerror", e => erreurs.push(e.message));
  const a = async u => { await page.goto(BASE + u, { waitUntil: "networkidle" }); await page.waitForTimeout(800); };
  await a("/manifeste"); ok(await page.getByRole("heading", { level: 3, name: /^Numéro 0[1-8], / }).count() === 8, `${t} : huit principes, un titre chacun`);
  if (CAP) await page.screenshot({ path: `${CAP}/manifeste-${w}.png`, fullPage: true });
  for (const [u, attendu] of [["/correction", /48 heures/], ["/incidents", /ce qui était faux/], ["/accessibilite", /non évalué/], ["/gouvernance", /pas encore désigné/], ["/convention", /pas même l'État/]]) {
    await a("/manifeste"); await page.getByRole("button", { name: /^Tenir parole/ }).click(); await page.waitForTimeout(300); await page.getByRole("link", { name: { "/correction": /corrige une erreur/, "/incidents": /journal des corrections/, "/accessibilite": /accessibilité de Repère/, "/gouvernance": /Qui décide, et comment/, "/convention": /droit de regard/ }[u] }).first().click(); await page.waitForTimeout(700);
    ok(new URL(page.url()).pathname === u && attendu.test(await page.getByTestId(`texte-${u.slice(1)}`).innerText()), `${t} : le Manifeste mène à ${u}`);
    if (CAP) await page.screenshot({ path: `${CAP}/${u.slice(1)}-${w}.png`, fullPage: true });
  }
  await a("/sources"); { const l = page.locator('[data-testid="liens-textes"]:visible').last();
    for (const n of w >= 1024 ? ["Nos règles", "Corrections", "Journal des erreurs", "Accessibilité", "Financement", "Kit média"] : ["Nos règles"]) ok(await l.getByRole("link", { name: n, exact: true }).count() === 1, `${t} : pied de page, « ${n} »`);
    const hauteur = (await l.boundingBox())?.height ?? 999; /* Ordinateur : 50 px (une ligne) jusqu'au 30/12/2026 ; le porteur a demandé trois groupes nommés (pied-groupes-web), d'où 110 px au plus (100 mesurés). */
    ok(hauteur <= (w >= 1024 ? 110 : 100), `${t} : les liens du pied tiennent (${Math.round(hauteur)} px)`); }
  /* 29/12/2026 : le kit média, ses chiffres datés, et six liens internes qui s'ouvrent. */
  for (const [nom, u] of [["Le Manifeste", "/manifeste"], ["Nos refus", "/charte-de-refus"], ["Neutralité 2027", "/neutralite-2027"], ["La couverture des données", "/donnees-etat"], ["Le journal des corrections", "/incidents"]]) {
    await a("/kit-media"); const k = page.getByTestId("texte-kit-media");
    if (u === "/manifeste") { ok(/au 29 décembre 2026[\s\S]*1 266 communes/.test(await k.innerText()), `${t} : le kit média ouvre sur des chiffres datés`); if (CAP) await page.screenshot({ path: `${CAP}/kit-media-${w}.png`, fullPage: true }); }
    await k.getByRole("link", { name: nom }).first().click(); await page.waitForTimeout(700); ok(new URL(page.url()).pathname === u, `${t} : le kit média mène à ${u}`);
  }
  /* Un lecteur venu du kit n'a pas choisi de commune : « Sources » lui répondrait « Aucune commune n'est choisie ». Le lien mène à la liste publique ; les autres pages s'ouvrent. */
  { const neuf = await nav.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block" }), q = await neuf.newPage(); await q.goto(BASE + "/kit-media", { waitUntil: "networkidle" });
    ok(await q.getByRole("link", { name: /Les sources et leurs licences/ }).count() === 1, `${t} : le kit donne la liste des sources`);
    for (const u of ["/donnees-etat", "/incidents", "/manifeste", "/neutralite-2027"]) { await q.goto(BASE + u, { waitUntil: "networkidle" }); await q.waitForTimeout(900); ok(!/Aucune commune n'est choisie/.test(await q.locator("body").innerText()), `${t} : ${u} s'ouvre sans commune choisie`); }
    await neuf.close(); }
  await a("/neutralite-2027"); const n = await page.getByTestId("texte-neutralite-2027").innerText();
  ok(/Ce que Repère fera[\s\S]*Ce que Repère ne fera jamais[\s\S]*Comment Repère corrige[\s\S]*Si un candidat cite Repère/.test(n), `${t} : l'engagement de neutralité, en entier`);
  await a("/charte-de-refus"); await page.getByRole("button", { name: /^Un point de plus/ }).click(); await page.waitForTimeout(300); const c = await page.getByTestId("texte-charte-de-refus").innerText();
  ok(/(^|\n)13(\n|$)/.test(c) && !/(^|\n)14(\n|$)/.test(c) && /juriste avant sa publication définitive/.test(c), `${t} : treize refus, le point à relire à part`);
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${t} : rien ne déborde`);
  /* 27/12/2026 (porteur) : les cartes numérotées. Clavier, état annoncé, détail montré puis retiré ; la phrase clé en 34 px ; deux colonnes sur ordinateur. */
  for (const [u, n, liens] of [["manifeste", 8, ["charte-de-refus", "neutralite-2027"]], ["charte-de-refus", 13, ["manifeste", "neutralite-2027"]], ["neutralite-2027", 16, ["charte-de-refus", "manifeste"]]]) {
    await a("/" + u); const cartes = page.getByTestId("tete-carte"), z = page.getByTestId("phrase-hero").getByRole("heading", { level: 1 });
    ok(await cartes.count() === n && await z.evaluate(e => getComputedStyle(e).fontSize) === "34px", `${t} : /${u}, ${n} cartes (${await cartes.count()}) et une phrase en 34 px`);
    const b = page.getByRole("button", { name: /^Numéro \d\d, / }).first(), avant = await page.getByTestId("detail-carte").count();
    await b.focus(); const etat0 = await b.getAttribute("aria-expanded"); await page.keyboard.press("Enter"); await page.waitForTimeout(300);
    const etat1 = await b.getAttribute("aria-expanded"), d = await page.getByTestId("detail-carte").count(); await page.keyboard.press("Space"); await page.waitForTimeout(300);
    ok(etat0 === "false" && etat1 === "true" && avant === 0 && d === 1 && await page.getByTestId("detail-carte").count() === 0 && await b.getAttribute("aria-expanded") === "false", `${t} : /${u}, la carte s'ouvre à Entrée et se ferme à Espace, l'état est annoncé`);
    const [p, q] = [await cartes.nth(0).boundingBox(), await cartes.nth(1).boundingBox()];
    ok(w >= 1024 ? Math.abs(p.y - q.y) < 2 && q.x > p.x : q.y > p.y, `${t} : /${u}, ${w >= 1024 ? "deux colonnes" : "une colonne"}`);
    for (const l of await page.getByRole("button", { name: /^Numéro \d\d, / }).all()) await l.click();
    await page.waitForTimeout(300); const T = await page.getByTestId(`texte-${u}`).innerText();
    ok(!/undefined|;$/m.test(T) && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${t} : /${u}, tout déplié, rien ne déborde`);
    if (w < 1024) { await a("/" + u); const H = await page.evaluate(() => Math.max(...[...document.querySelectorAll("*")].filter(e => e.clientHeight > 400 && getComputedStyle(e).overflowY !== "visible").map(e => e.scrollHeight)));
      ok(H <= PLAFOND[u], `${t} : /${u} tient en ${H} px (plafond ${PLAFOND[u]})`); }
    if (CAP) await page.screenshot({ path: `${CAP}/${u}-deplie-${w}.png`, fullPage: true });
    for (const [i, l] of liens.entries()) { await a("/" + u); await (w >= 1024 ? page.getByTestId("lire-aussi").getByRole("link").nth(i) : page.locator('[data-testid="liens-textes"]:visible').last().getByRole("link", { name: { "manifeste": "Manifeste", "charte-de-refus": "Nos refus", "neutralite-2027": "Neutralité 2027" }[l], exact: true })).click(); await page.waitForTimeout(700); ok(new URL(page.url()).pathname === "/" + l, `${t} : de /${u} à /${l}`); }
  }
  for (const u of ["/chez-vous", "/scrutins", "/sources", "/faq", "/reglages", "/confidentialite", "/outils", "/finances"]) {
    await a(u); const l = page.locator('[data-testid="liens-textes"]:visible').last();
    ok(await l.count() === 1 ? await l.getByRole("link", { name: "Manifeste" }).count() === 1 : w >= 1024 && await page.getByTestId("barre-options").count() === 1, `${t} : ${u} mène au Manifeste${await l.count() ? "" : " (menu Options)"}`);
  }
  if (w >= 1024) { await a("/"); await page.getByTestId("barre-options").click(); await page.getByTestId("barre-manifeste").click(); await page.waitForTimeout(600); ok(/\/manifeste/.test(page.url()), `${t} : menu Options, puis Manifeste`); }
  ok(erreurs.length === 0, `${t} : aucune erreur JavaScript ${erreurs[0] || ""}`); await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "textes publics : zéro échec"); process.exit(echecs ? 1 : 0);
