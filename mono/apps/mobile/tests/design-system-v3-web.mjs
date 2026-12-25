/* DESIGN SYSTEM V3 SUR ORDINATEUR (porteur, 10/12/2026, docs/DESIGN.md).
 * 1. Ma commune à 1 440 x 900 : aucune barre de défilement interne, ni dans une carte ni dans la page ; l'accordéon
 *    « Plus de détails sur le budget » montre l'évolution, et la page (pas la carte) défile alors si besoin.
 * 2. Carte de l'Île-de-France : aucune liste défilante ; « Voir 24 communes de plus » allonge la liste.
 * 3. La barre : Réglages, Soutenir et le thème dans le menu « Options », fermé par Échap.
 * 4. L'onboarding de l'ordinateur : une introduction (promesse + 3 points) avant la question du prénom.
 * 5. Les liens textuels ne sont jamais ambre : blancs en sombre, noirs en clair, soulignés.
 * Usage : node apps/mobile/tests/design-system-v3-web.mjs http://localhost:8811 [dossier de captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3];
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const ouvrir = async (mode, profil = { prenom: "Test", prenomRepondu: true }, commune = { d: "77", c: "77288" }) => {
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
  await ctx.addInitScript(([m, p, c]) => {
    localStorage.setItem("repere.profil", JSON.stringify({ ...p, mode: m, animationsReduites: true, alertes: [] }));
    if (c) localStorage.setItem("repere.departement", JSON.stringify(c));
  }, [mode, profil, commune]);
  return { ctx, page: await ctx.newPage() };
};
const aller = async (page, chemin) => { await page.goto(BASE + chemin, { waitUntil: "networkidle" }); await page.waitForTimeout(2000); };
/* Tout élément qui défile vraiment (contenu plus haut que sa boîte, overflow auto ou scroll). */
const defilants = page => page.evaluate(() => [...document.querySelectorAll("*")].filter(e => {
  const s = getComputedStyle(e); return /(auto|scroll)/.test(s.overflowY) && e.clientHeight > 0 && e.scrollHeight > e.clientHeight + 1;
}).map(e => `${e.getAttribute("data-testid") || e.tagName} ${e.clientHeight}/${e.scrollHeight}`));

for (const mode of ["clair", "sombre"]) {
  /* 1. Ma commune */
  const { ctx, page } = await ouvrir(mode);
  await aller(page, "/chez-vous");
  await page.getByTestId("page-commune").waitFor({ timeout: 15000 });
  const d = await defilants(page);
  verifier(d.length === 0, `${mode} : Ma commune tient à 1 440 x 900, sans aucun défilement (${d.join(", ") || "aucun"})`);
  if (CAP) await page.screenshot({ path: `${CAP}/v3-commune-${mode}.png` });
  const details = page.getByTestId("budget-details");
  verifier(await details.getAttribute("aria-expanded") === "false" && await page.getByTestId("evolution-depenses").count() === 0, `${mode} : l'évolution est repliée par défaut`);
  await details.click(); await page.waitForTimeout(400);
  verifier(await page.getByTestId("evolution-depenses").count() === 1, `${mode} : « Plus de détails sur le budget » montre l'évolution`);
  const ouvert = await defilants(page);
  verifier(ouvert.every(x => x.startsWith("page-commune")), `${mode} : accordéon ouvert, seule la page défile, jamais une carte (${ouvert.join(", ") || "rien ne défile"})`);

  /* 5. Liens : jamais ambre, soulignés, blancs ou noirs. */
  const liens = await page.evaluate(() => [...document.querySelectorAll('[data-testid="page-commune"] [role="link"] div[dir], [data-testid="budget-details"] div[dir]')]
    .filter(e => e.getBoundingClientRect().width > 0 && /underline/.test(getComputedStyle(e).textDecorationLine))
    .map(e => ({ t: e.innerText.trim().slice(0, 30), c: getComputedStyle(e).color })));
  const attendu = mode === "sombre" ? "rgb(250, 250, 250)" : "rgb(0, 0, 0)";
  verifier(liens.length >= 2 && liens.every(l => l.c === attendu), `${mode} : liens textuels soulignés en ${attendu} (${JSON.stringify(liens.slice(0, 3))})`);
  const ambreTexte = await page.evaluate(() => [...document.querySelectorAll("body *")].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
    && !/ionicons/i.test(getComputedStyle(e).fontFamily) /* une icône est un glyphe : l'ambre y reste permis */
    && /232, 155, 74|154, 91, 19/.test(getComputedStyle(e).color) && e.getBoundingClientRect().width > 0).map(e => e.innerText.slice(0, 30)));
  verifier(ambreTexte.length === 0, `${mode} : aucun texte ambre à l'écran (${ambreTexte.join(", ") || "aucun"})`);

  /* 3. Le menu Options */
  const barre = page.getByTestId("barre-navigation");
  verifier(await page.getByRole("button", { name: /^Passer en mode/ }).count() === 0 && await page.getByRole("link", { name: "Réglages" }).count() === 0
    && await barre.getByTestId("barre-options").count() === 1, `${mode} : ni la barre ni l'en-tête n'affichent Réglages ou le thème en direct ; un seul bouton « Options »`);
  await page.getByTestId("barre-options").click(); await page.waitForTimeout(300);
  const menu = page.getByTestId("menu-options");
  const items = await menu.getByRole("menuitem").allInnerTexts();
  verifier(/* 25/12/2026 (porteur) : les textes qui engagent Repère, à la place du pied de page sur ordinateur. */ items.length >= 5 && items.length <= 6 && /Réglages/.test(items[0]) && /Soutenir/.test(items[1]) && /Manifeste/.test(items[2]) && /Passer en mode/.test(items.at(-1)), `${mode} : Options contient Réglages, Soutenir, le thème (${items.map(t => t.replace(/\s+/g, " ").trim()).join(" | ")})`);
  if (CAP && mode === "clair") await page.screenshot({ path: `${CAP}/v3-options-${mode}.png` });
  await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  verifier(await page.getByTestId("menu-options").count() === 0, `${mode} : Échap ferme le menu`);
  await ctx.close();

  /* 2. La carte de l'Île-de-France (accueil sans commune) */
  {
    const { ctx, page } = await ouvrir(mode, { prenom: "Test", prenomRepondu: true }, null);
    await aller(page, "/");
    await page.getByTestId("dep-77").click(); await page.waitForTimeout(500);
    await page.getByTestId("idf-plus").click(); await page.waitForTimeout(500);
    verifier(await page.getByTestId("idf-commune").count() === 29, `${mode} : cinq communes, puis « Voir 24 communes de plus » en ajoute 24 (${await page.getByTestId("idf-commune").count()})`);
    /* 10/12/2026 (porteur : « grille 3 x 3 propre, tuiles entières ») : 3 colonnes, 3 rangées, cases de même hauteur,
       chacune entière dans la carte et sous la barre de navigation une fois la carte à l'écran. */
    await page.getByTestId("widget-carte").evaluate(w => w.scrollIntoView({ block: "start" })); await page.waitForTimeout(300);
    const g = await page.evaluate(() => {
      const w = document.querySelector('[data-testid="widget-carte"]').getBoundingClientRect();
      const barre = document.querySelector('[data-testid="barre-navigation"]').getBoundingClientRect().bottom;
      const t = [...document.querySelectorAll('[data-testid^="dep-"]')].map(e => e.getBoundingClientRect());
      return { n: t.length, cols: new Set(t.map(r => Math.round(r.left))).size, rangs: new Set(t.map(r => Math.round(r.top))).size,
        hauteurs: new Set(t.map(r => Math.round(r.height))).size, dedans: t.every(r => r.left >= w.left && r.right <= w.right && r.top >= w.top), sousBarre: t.every(r => r.top >= barre) };
    });
    verifier(g.n === 8 && g.cols === 3 && g.rangs === 3 && g.hauteurs === 1 && g.dedans && g.sousBarre, `${mode} : 8 départements en grille 3 x 3, cases entières et de même hauteur ${JSON.stringify(g)}`);
    const dc = await page.getByTestId("widget-carte").evaluate(w => [...w.querySelectorAll("*")].filter(e => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1).length);
    verifier(dc === 0, `${mode} : aucune liste défilante dans la carte de l'Île-de-France`);
    if (CAP) await page.getByTestId("widget-carte").screenshot({ path: `${CAP}/v3-idf-${mode}.png` });
    await ctx.close();
  }

  /* 4. L'onboarding de l'ordinateur */
  {
    const { ctx, page } = await ouvrir(mode, {}, null);
    await aller(page, "/");
    verifier(await page.getByTestId("intro-bureau").count() === 1 && await page.getByTestId("intro-point").count() === 3, `${mode} : l'introduction et ses 3 points avant le prénom`);
    verifier(await page.getByLabel("Votre prénom, facultatif").count() === 0, `${mode} : le prénom n'est pas encore demandé`);
    if (CAP) await page.screenshot({ path: `${CAP}/v3-intro-${mode}.png` });
    await page.getByTestId("intro-commencer").click(); await page.waitForTimeout(600);
    verifier(await page.getByLabel("Votre prénom, facultatif").count() === 1, `${mode} : « Commencer » mène à la question du prénom`);
    const stockage = await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith("repere.")).sort().join(","));
    verifier(stockage === "repere.profil", `${mode} : aucune clé de stockage nouvelle (${stockage})`);
    await ctx.close();
  }
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
console.log("design system v3 sur ordinateur : zéro échec");
