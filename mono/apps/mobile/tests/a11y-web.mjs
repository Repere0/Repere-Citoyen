// ACCESSIBILITÉ WEB (01/12/2026, méga-bench UX v2, lot UX-10). Mesuré dans le DOM rendu, comme un lecteur d'écran le
// reçoit sur le web. Non vérifié ici : VoiceOver et TalkBack réels (à faire sur appareil, par le porteur).
//   - un repère `main` visible par écran, la barre des rubriques dans un repère `navigation` (WCAG 1.3.1) ;
//   - « Aller au contenu » au premier Tab, qui porte le focus dans `main` (WCAG 2.4.1) ;
//   - le lien « Confidentialité » du premier écran se voit comme un lien, par sa forme (WCAG 1.4.1 ; jamais souligné) ;
//   - la barre de vote de l'accueil nomme ses segments en toutes lettres (WCAG 1.4.1).
// Usage : node apps/mobile/tests/a11y-web.mjs http://localhost:8811
import { passerBienvenue } from "./_premier-lancement.mjs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok   " : "ECHEC") + " " + texte); if (!ok) { echecs++; if (process.env.GITHUB_ACTIONS) console.log(`::error title=accessibilité web::${texte}`); } };
const nav = await chromium.launch();
const PROFIL = JSON.stringify({ prenom: "Test", tailleTexte: 16, espacement: 1.5, contraste: "normal" });
const reperes = page => page.evaluate(() => {
  /* Visible ET exposé : les onglets inactifs restent montés sous aria-hidden (mesuré le 01/12/2026), le lecteur d'écran
     ne les voit pas. C'est aussi la réponse à UX-40 : les titres de niveau 1 de ces onglets ne sont pas lus. */
  const vis = e => (e.offsetParent !== null || getComputedStyle(e).position === "fixed") && !e.closest('[aria-hidden="true"]');
  const mains = [...document.querySelectorAll('[role="main"], main')].filter(vis);
  const navs = [...document.querySelectorAll('[role="navigation"], nav')].filter(vis);
  return { mains: mains.length, navOnglets: navs.some(n => n.querySelector('[role="tablist"]') && /Aujourd'hui/.test(n.textContent || "")), navs: navs.length };
});
/* 1. Premier écran, sans commune */
{
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(p => localStorage.setItem("repere.profil", p), PROFIL);
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await passerBienvenue(page); await page.waitForTimeout(1500);
  const r = await reperes(page);
  verifier(r.mains === 1, `premier écran : un repère main visible (${r.mains})`);
  const lien = page.getByRole("link", { name: "Lire la page Confidentialité" });
  /* Un lien se reconnaît à sa forme (décision du porteur du 09/11/2026 : jamais de soulignement) : ici, deux icônes. */
  const icones = await lien.evaluate(e => e.querySelectorAll("svg, [class*='icon'], div[style*='font-family: ionicons']").length + [...e.querySelectorAll("div")].filter(d => /ionicons/i.test(getComputedStyle(d).fontFamily)).length).catch(() => 0);
  verifier(icones >= 2, `premier écran : « Confidentialité » porte la forme d'un lien (cadenas et chevron : ${icones})`);
  await page.keyboard.press("Tab");
  const premier = await page.evaluate(() => document.activeElement && (document.activeElement.getAttribute("aria-label") || document.activeElement.textContent));
  verifier(premier === "Aller au contenu", `premier Tab : « Aller au contenu » (reçu : « ${premier} »)`);
  await page.keyboard.press("Enter"); await page.waitForTimeout(300);
  const dansMain = await page.evaluate(() => !!(document.activeElement && document.activeElement.closest('[role="main"]')));
  verifier(dansMain, "Entrée sur « Aller au contenu » : le focus est dans le contenu (main)");
  await ctx.close();
}
/* 2. Une commune : les onglets dans un repère de navigation, la barre de vote libellée */
{
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(p => { localStorage.setItem("repere.profil", p); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); }, PROFIL);
  const page = await ctx.newPage();
  /* 02/12/2026 : l'application ne s'ouvre plus d'elle-même sur la commune retenue ; on ouvre « Aujourd'hui ». */
  await page.goto(BASE + "/chez-vous", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  for (const onglet of ["Aujourd'hui", "Budget", "Démarches"]) {
    if (onglet !== "Aujourd'hui") { await page.getByRole("tab", { name: new RegExp(onglet) }).first().click(); await page.waitForTimeout(1500); }
    const r = await reperes(page);
    verifier(r.mains === 1 && r.navOnglets, `${onglet} : un main visible (${r.mains}) et la barre des rubriques dans un repère navigation (${r.navOnglets})`);
    if (onglet === "Finances") {
      const autres = await page.evaluate(() => [...document.querySelectorAll('[role="navigation"]')].filter(n => !/Aujourd'hui/.test(n.textContent || "")).length);
      verifier(autres === 0, `${onglet} : les onglets de l'écran (vues du budget) ne deviennent pas un repère de navigation (${autres})`);
    }
  }
  await page.getByRole("tab", { name: /Aujourd'hui/ }).first().click(); await page.waitForTimeout(1200);
  const legende = page.locator('[data-testid="legende-vote"]:visible');
  if (await legende.count()) {
    const t = await legende.first().innerText();
    verifier(/Pour/.test(t) && /Contre/.test(t) && /Abstention/.test(t), `accueil : la barre de vote nomme ses trois segments, même à 0 (10/12/2026) (« ${t.replace(/\s+/g, " ")} »)`);
    /* Les pourcentages : dans la barre pour les grands segments, dans la légende pour les petits ; ensemble, 100. */
    const barre = await legende.first().evaluate(e => (e.previousElementSibling && e.previousElementSibling.innerText) || "");
    const somme = [...(barre + " " + t).matchAll(/(\d+)\s*%/g)].reduce((n, m) => n + Number(m[1]), 0);
    const hauteur = (await legende.first().boundingBox()).height;
    verifier(hauteur <= 24, `accueil : la légende tient sur une ligne (${Math.round(hauteur)} px)`);
    verifier(somme === 100, `accueil : les pourcentages de la légende font 100 %, comme sur l'écran du vote (${somme})`);
  } else {
    verifier(false, "accueil de Melun : la légende de la barre de vote est absente");
  }
  await ctx.close();
}
await nav.close();
console.log(echecs === 0 ? "accessibilité web : zéro échec" : `accessibilité web : ${echecs} échec(s)`);
process.exit(echecs === 0 ? 0 : 1);
