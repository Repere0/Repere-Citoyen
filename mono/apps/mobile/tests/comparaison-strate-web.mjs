/* LA COMPARAISON PAR STRATE À L'ÉCRAN (V10.1 P1-4, décision du porteur du 15/12/2026).
 * Avant : « Médiane Île-de-France : 1 407 € », Melun comparée à toutes les communes d'Île-de-France, de Paris aux
 * villages. Propriétés gardées, téléphone ET ordinateur, données servies par le test :
 *   - Finances : la strate écrite (« Communes de 20 000 à 49 999 habitants d'Île-de-France »), sa médiane, l'écart en %,
 *     et la mention du calcul (« comparaison factuelle : aucune commune n'est rangée ») ;
 *   - la médiane brute de la région n'apparaît plus nulle part comme point de comparaison ;
 *   - Paris : une phrase vraie, aucun chiffre comparé ;
 *   - l'accueil (téléphone) ne porte plus le budget depuis le 16/12/2026 (porteur, 20 h 38) : aucune comparaison n'y est écrite.
 * Usage : node apps/mobile/tests/comparaison-strate-web.mjs http://localhost:8811 [dossier de captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3];
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
/* Médianes réelles du relevé du 15/12/2026 pour 2025 : brute 1 407 €, strate 20 000 à 49 999 : 1 891 € (131 communes). */
const AGREGATS = { v: 1, regions: { "11": { nom: "Île-de-France", exercices: { "2025": { mediane: 1407, n: 1258, total: 1258,
  strates: { "20000-49999": { mediane: 1891, n: 131, total: 131 } } } } } } };
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const [plateforme, W, H, m] of [["téléphone", 390, 844, true], ["ordinateur", 1440, 900, false]]) {
  for (const [commune, dep, nom] of [["77288", "77", "Melun"], ["75056", "75", "Paris"]]) {
    const ctx = await nav.newContext({ viewport: { width: W, height: H }, isMobile: m, hasTouch: m, serviceWorkers: "block", timezoneId: "Europe/Paris" });
    await ctx.addInitScript(([c, d]) => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d, c })); }, [commune, dep]);
    await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
    await ctx.route("**/data/agregats-regionaux.json", r => r.fulfill({ json: AGREGATS }));
    const page = await ctx.newPage();
    await page.goto(BASE + "/finances?detail=1", { waitUntil: "networkidle" }); await page.waitForTimeout(3000);
    const bloc = page.getByTestId("comparaison-strate").first();
    const t = (await bloc.innerText().catch(() => "")).replace(/\s+/g, " ");
    const tout = (await page.locator("body").innerText()).replace(/\s+/g, " ");
    if (process.env.DEBUG) console.log(nom, t);
    if (nom === "Melun") {
      /* 31/12/2026 (porteur, capture de Cachan) : la phrase d'ouverture tenait sur 6 à 7 lignes. Deux lignes courtes ; la
         mention « calcul Repère » reste visible (invariant 4, ADR 0002) ; la strate exacte et « aucune commune n'est
         rangée » se déplient juste dessous. */
      const ph = (await page.getByTestId("phrase-budget").first().innerText()).replace(/\s+/g, " ");
      /* 31/12/2026, au matin (porteur) : la carte est la source unique du chiffre ; la phrase « En 2025, Melun : 2 495 € » est retirée, la comparaison est DANS la carte. */
      verifier(!/2[\s\u00a0]495/.test(ph), `${plateforme}, ${nom} : le chiffre n'est pas répété hors de la carte`);
      verifier(/Plus que la médiane des communes de sa taille : 1 891 €, soit \+32 % \(calcul Repère\)/.test(ph), `${plateforme}, ${nom} : la médiane, l'écart et la mention du calcul, visibles sans déplier`);
      verifier(!/aucune commune n'est rangée/.test(ph) && !/20 000 à 49 999/.test(ph), `${plateforme}, ${nom} : le détail de méthode n'encombre plus la phrase`);
      await page.getByTestId("phrase-budget").first().getByRole("button", { name: /Comment c.est calculé/ }).click(); await page.waitForTimeout(300);
      const det = (await page.getByTestId("phrase-budget").first().innerText()).replace(/\s+/g, " ");
      verifier(/aucune commune n'est rangée/.test(det) && /20 000 à 49 999/.test(det), `${plateforme}, ${nom} : la strate et la règle de neutralité, dépliées juste sous la phrase`);
    } else {
      verifier(/Paris est à la fois une commune et un département/.test(t) && !/médiane \d/.test(t), `${plateforme}, ${nom} : une phrase vraie, aucun chiffre comparé (« ${t.slice(0, 80)} »)`);
    }
    verifier(!/1 407/.test(tout) && !/commune médiane d'Île-de-France/.test(tout), `${plateforme}, ${nom} : la médiane brute d'Île-de-France n'est plus affichée`);
    if (CAP) await page.screenshot({ path: `${CAP}/strate-${nom}-${W}.png`, fullPage: true });
    if (m && nom === "Melun") {
      await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(3000);
      const acc = (await page.locator("body").innerText()).replace(/\s+/g, " ");
      /* 16/12/2026, 20 h 38 (porteur) : sur l'accueil du téléphone, les représentants et plus le budget ; la comparaison par
         strate reste dans Finances (contrôlée ci-dessus). L'accueil ne compare donc plus rien, et surtout pas à la médiane brute. */
      verifier(!/par habitant que la médiane/.test(acc) && !/commune médiane d'Île-de-France/.test(acc), `${plateforme}, accueil de ${nom} : plus de budget ni de comparaison sur l'accueil (ils sont dans Finances)`);
    }
    await ctx.close();
  }
}
/* Le fichier publié AVANT les strates (la collecte ne l'a pas encore refait) : aucune comparaison, et surtout pas
   la phrase « moins de 5 communes », qui serait fausse ; jamais de repli sur la médiane brute. */
{
  const ancien = { v: 1, regions: { "11": { nom: "Île-de-France", exercices: { "2025": { mediane: 1407, n: 1258, total: 1258 } } } } };
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/data/agregats-regionaux.json", r => r.fulfill({ json: ancien }));
  const page = await ctx.newPage();
  await page.goto(BASE + "/finances?detail=1", { waitUntil: "networkidle" }); await page.waitForTimeout(3000);
  const tout = (await page.locator("body").innerText()).replace(/\s+/g, " ");
  verifier(await page.getByTestId("comparaison-strate").count() === 0 && !/Moins de 5 communes/.test(tout) && !/1 407/.test(tout),
    "fichier sans strates : aucune comparaison, aucune phrase fausse, aucun repli sur la médiane brute");
  await ctx.close();
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
console.log("comparaison par strate : zéro échec");
