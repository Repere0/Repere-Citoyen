/* « AVANT DE COMMENCER » (porteur, 02/01/2027) : les engagements de Repère, proposés à un nouveau visiteur, jamais imposés (ADR 0042).
 * Téléphone : quatre étapes ; ordinateur : une page. Rien n'est gardé sur l'appareil ; un seul geste pour passer.
 * Usage : node apps/mobile/tests/avant-de-commencer-web.mjs http://localhost:8811 [captures] */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3];
const T = JSON.parse(readFileSync(new URL("../src/lib/textes-publics.json", import.meta.url), "utf8"));
const typo = t => t.replace(/\u00a0/g, " ");
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
for (const [w, h, mode] of [[360, 640, "clair"], [390, 844, "sombre"], [1440, 900, "clair"]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block", reducedMotion: "reduce", colorScheme: mode === "sombre" ? "dark" : "light" });
  const page = await ctx.newPage(), t = `${w} px`, erreurs = []; page.on("pageerror", e => erreurs.push(e.message)); page.setDefaultTimeout(6000);
  const aller = async () => { await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.getByTestId("vers-avant").click(); await page.getByTestId("avant-de-commencer").waitFor(); };
  const titre = async () => typo(await page.getByTestId("avant-de-commencer").getByRole("heading", { level: 1 }).innerText());
  const capture = async n => { if (CAP) await page.screenshot({ path: `${CAP}/avant-${w}-${n}.png` }); };
  try {
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const lien = await page.getByTestId("vers-avant").boundingBox();
    ok(lien.height >= 44 && lien.y + lien.height <= h, `${t} : le lien est dans le premier écran de l'accueil (bas à ${Math.round(lien.y + lien.height)} px)`);
    await capture("accueil");
    await aller(); await page.waitForTimeout(300);
    const z = page.getByTestId("avant-de-commencer"); let lu = "";
    if (w < 1024) {
      for (let i = 1; i <= 4; i++) {
        const texte = typo(await z.innerText()); lu += texte + "\n";
        ok(texte.includes(`Étape ${i} sur 4`) && await z.getByRole("heading", { level: 1 }).count() === 1, `${t} : étape ${i} sur 4, un seul titre de niveau 1`);
        /* Les boutons d'étape ne défilent jamais ; le prénom, facultatif, est à la fin du contenu. */
        for (const b of await z.locator('[data-testid="avant-passer"],[data-testid="avant-precedent"],[data-testid="avant-suite"]').all()) { const r = await b.boundingBox(); ok(r.height >= 44 && r.y >= 0 && r.y + r.height <= h, `${t} : étape ${i}, « ${await b.innerText()} » visible sans défiler`); }
        await capture(i);
        if (i < 4) { await z.locator('[aria-live="polite"]').evaluate(e => { window.annonce = e; });
          await page.getByTestId("avant-suite").press("Enter"); await page.waitForTimeout(300);
          ok(await page.evaluate(n => window.annonce.isConnected && window.annonce.textContent.includes(`Étape ${n} sur 4`), i + 1), `${t} : l'étape ${i + 1} s'écrit dans la même zone annoncée`);
          ok(await page.evaluate(() => document.activeElement?.getAttribute("aria-level") === "1" || document.activeElement?.tagName === "H1"), `${t} : au clavier, le titre de l'étape ${i + 1} reçoit le focus`); }
      }
      await page.getByTestId("avant-precedent").click(); await page.waitForTimeout(200); ok(/Étape 3 sur 4/.test(await z.innerText()), `${t} : « Précédent » revient d'une étape`);
      await page.getByTestId("avant-suite").click(); await page.waitForTimeout(200);
    } else { lu = typo(await z.innerText()); await capture("page"); ok(!/Étape \d/.test(lu) && await z.getByRole("heading", { level: 1 }).count() === 1 && await z.getByRole("heading", { level: 2 }).count() === 3, `${t} : une seule page, un titre et trois parties`); }
    ok(/gratuit, neutre, sans compte, sans traceur, sans publicité/.test(lu), `${t} : la promesse`);
    ok(T.manifeste.sections[0].cartes.every(c => lu.includes(c.titre)), `${t} : les huit principes du Manifeste, mot pour mot`);
    const nb = (cle, s) => T[cle].sections[s].cartes.filter(c => lu.includes(c.titre)).length;
    ok(nb("charte-de-refus", 0) === 6, `${t} : six refus (${nb("charte-de-refus", 0)})`);
    ok(nb("neutralite-2027", 1) === 4 && lu.includes(T["neutralite-2027"].phrase), `${t} : quatre règles de Neutralité 2027 (${nb("neutralite-2027", 1)})`);
    ok(!/undefined|%|score|points? gagn/i.test(lu) && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${t} : rien ne manque, rien ne déborde`);
    await page.getByTestId("avant-suite").click(); await page.waitForTimeout(600);
    ok(new URL(page.url()).pathname === "/" && await page.getByTestId("barriere-bienvenue").count() === 0, `${t} : « Compris, entrer » mène à l'accueil, sans autre écran`);
    await aller(); await page.getByTestId("avant-passer").click(); await page.waitForTimeout(600);
    ok(new URL(page.url()).pathname === "/", `${t} : « Passer », un seul geste`);
    ok(await page.evaluate(() => localStorage.length) === 0, `${t} : rien n'est gardé sur l'appareil (invariant 2)`);
    /* Le prénom reste facultatif et à la demande (ADR 0042). */
    await aller(); if (w < 1024) for (let i = 0; i < 3; i++) { await page.getByTestId("avant-suite").click(); await page.waitForTimeout(200); }
    await page.getByTestId("avant-prenom").click(); await page.getByTestId("barriere-bienvenue").waitFor();
    await page.getByRole("button", { name: /^Continuer sans prénom/ }).click(); await page.waitForTimeout(900);
    ok(new URL(page.url()).pathname === "/" && await page.getByTestId("barriere-bienvenue").count() === 0, `${t} : après le prénom (ou sans), l'accueil`);
    ok(await page.getByTestId("vers-avant").count() === 0, `${t} : le lien ne se répète pas à qui a déjà répondu`);
    /* Relecture du 02/01/2027 : en lien direct, le bouton du prénom ne menait nulle part pour qui a déjà répondu. */
    await page.goto(BASE + "/avant-de-commencer", { waitUntil: "networkidle" }); await z.waitFor();
    if (w < 1024) for (let i = 0; i < 3; i++) { await page.getByTestId("avant-suite").click(); await page.waitForTimeout(200); }
    ok(await page.getByTestId("avant-prenom").count() === 0, `${t} : le prénom n'est plus proposé à qui a déjà répondu`);
    if (w === 390) { await page.getByTestId("avant-precedent").click(); await page.setViewportSize({ width: 1180, height: 820 }); await page.waitForTimeout(400); await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(400);
      ok(/Étape 3 sur 4/.test(await z.innerText()), `${t} : l'étape survit à la rotation`); }
  } catch (e) { ok(false, `${t} : ${String(e.message).split("\n")[0]}`); }
  ok(erreurs.length === 0, `${t} : aucune erreur JavaScript ${erreurs[0] || ""}`); await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "avant de commencer : zéro échec"); process.exit(echecs ? 1 : 0);
