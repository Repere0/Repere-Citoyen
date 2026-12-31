/* LES TROIS CARTES « CE QUI A CHANGÉ EN UN AN » (porteur, 30/12/2026, sur capture). Avant : « CE QU'ELLE DÉPENSE · HAUSSE »
 * en capitales et sans antécédent, « + 8 496 413 € » sans dire de quoi, une flèche dans un rond qui ne disait rien, trois
 * cartes au même rang. Après : « Dette · en hausse de 6,7 % », le montant de l'année en grand, l'écart « par rapport à
 * 2024 », une flèche discrète sans rond ; la dette en pleine largeur, dépenses et recettes côte à côte dessous.
 * Toujours ni vert ni rouge (invariant 7) : le sens est dit en toutes lettres.
 * Usage : node apps/mobile/tests/budget-variations-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
for (const largeur of [360, 390]) { /* sur ordinateur, la page Budget n'a pas d'onglet « Évolution » (vérifié à 1 280 px) : ces cartes ne s'y affichent pas */
  const ctx = await nav.newContext({ viewport: { width: largeur, height: 900 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const p = await ctx.newPage();
  await p.goto(BASE + "/finances", { waitUntil: "networkidle" });
  await p.locator('[role="tab"][aria-label="Évolution"]').first().click(); await p.waitForTimeout(1500);
  const m = await p.evaluate(() => ["dette", "depenses", "recettes"].map(c => {
    const e = document.querySelector(`[data-testid="variation-${c}"]`); if (!e) return null;
    const r = e.getBoundingClientRect(), titre = e.querySelector('[data-testid="variation-titre"]'), sens = e.querySelector('[data-testid="variation-sens"]');
    const ronds = [...e.querySelectorAll("div")].filter(d => { const s = getComputedStyle(d), b = d.getBoundingClientRect(); return b.width >= 40 && Math.abs(b.width - b.height) < 2 && parseFloat(s.borderTopLeftRadius) >= b.width / 2 - 1; }).length;
    return { c, texte: e.innerText, titre: titre ? titre.innerText : "", sens: sens ? sens.innerText : "", majuscules: titre ? getComputedStyle(titre).textTransform : "", gauche: Math.round(r.left), haut: Math.round(r.top), large: Math.round(r.width), ronds };
  }));
  const [dette, dep, rec] = m;
  ok(m.every(Boolean), `${largeur} px : trois cartes (${m.map(x => x ? x.c : "absente").join(", ")})`);
  if (!m.every(Boolean)) continue;
  for (const x of m) {
    ok(!/Ce qu.elle/i.test(x.texte), `${largeur} px ${x.c} : pas de « Ce qu'elle » sans antécédent`);
    /* 31/12/2026 (porteur) : « Dette » en gras sur la 1re ligne, « En hausse de 6,7 % » en régulier dessous. */
    ok(/^(Dette|Dépenses|Recettes)$/.test(x.titre) && /^(En (hausse|baisse) de[\s\u00a0]\d+(,\d+)?[\s\u00a0]%|Stable)$/.test(x.sens) && x.majuscules !== "uppercase", `${largeur} px ${x.c} : nom « ${x.titre} », sens « ${x.sens} »`);
    ok(/par rapport à 20\d\d/.test(x.texte), `${largeur} px ${x.c} : l'écart dit à quelle année il se compare`);
    ok(x.ronds === 0, `${largeur} px ${x.c} : aucune flèche dans un rond`);
  }
  ok(dette.haut < dep.haut && dette.large > dep.large * 1.6, `${largeur} px : la dette d'abord, en pleine largeur (${dette.large} px contre ${dep.large})`);
  ok(Math.abs(dep.haut - rec.haut) <= 2 && rec.gauche > dep.gauche, `${largeur} px : dépenses et recettes côte à côte`);
  /* « de 8,4 % » porte deux espaces insécables (visuels.tsx) : le pourcentage ne se coupe jamais en deux. */
  ok(m.every(x => /\u00a0%/.test(x.sens) || x.sens === "Stable"), `${largeur} px : espace insécable devant « % »`);
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "cartes d'évolution : zéro échec"); process.exit(echecs ? 1 : 0);
