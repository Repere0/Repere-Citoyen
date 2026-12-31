/* PROJETS AIDÉS PAR L'ÉTAT, L'APERÇU (porteur, 31/12/2026, capture de Gagny ; testé sur Melun, 22 projets dans les données locales) : la 2e carte coupée net sans indice, un
 * grand vide dans la 1re entre le titre et la barre (les cartes prenaient la hauteur de la plus haute), « Voir les 7
 * projets » trop discret. Après : chaque carte à la hauteur de son contenu, la barre juste sous le titre ; la carte
 * suivante dépasse nettement (au moins 32 px) pour dire qu'on peut faire défiler ; un vrai bouton pour la liste.
 * Titres toujours entiers. Usage : node apps/mobile/tests/projets-apercu-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
for (const [largeur, mode] of [[390, "clair"], [360, "sombre"]]) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: 900 }, serviceWorkers: "block" });
  await ctx.addInitScript(m => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: m, animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); }, mode);
  const p = await ctx.newPage();
  await p.goto(BASE + "/finances", { waitUntil: "networkidle" });
  await p.waitForSelector('[data-testid="apercu-projets"]', { timeout: 15000 }).catch(() => {});
  await p.locator('[data-testid="apercu-projets"]').scrollIntoViewIfNeeded().catch(() => {});
  const m = await p.evaluate(() => {
    const cartes = [...document.querySelectorAll('[data-testid="exemple-projet"]')];
    const vides = cartes.map(c => { const t = c.querySelector('[data-testid="titre-projet"]'), b = c.querySelector('[data-testid="barre-part"]'), rc = c.getBoundingClientRect();
      const rg = document.createRange(); if (t) rg.selectNodeContents(t); const bas = t ? rg.getBoundingClientRect().bottom : rc.top; /* le bas du TEXTE, pas de sa boîte étirée */ const haut = b ? b.getBoundingClientRect().top : rc.bottom; return Math.round(haut - bas); });
    const r = cartes.map(c => c.getBoundingClientRect()), bouton = document.querySelector('[data-testid="voir-projets"]');
    const sb = bouton ? getComputedStyle(bouton) : null;
    return { n: cartes.length, vides, premiere: r[0] ? { gauche: Math.round(r[0].left), droite: Math.round(r[0].right) } : null,
      peek: r[1] ? Math.round(Math.min(innerWidth, r[1].right) - r[1].left) : 0, largeur: innerWidth,
      bouton: bouton ? { haut: Math.round(bouton.getBoundingClientRect().height), bord: parseFloat(sb.borderTopWidth) } : null,
      coupe: cartes.some(c => [...c.querySelectorAll("div")].some(d => getComputedStyle(d).webkitLineClamp && getComputedStyle(d).webkitLineClamp !== "none")) };
  });
  ok(m.n >= 2, `${largeur} px : ${m.n} cartes de projet`);
  if (m.n < 2) continue;
  ok(m.vides.every(v => v >= 0 && v <= 16), `${largeur} px : la barre suit le titre, sans vide (${m.vides.join(", ")} px)`);
  ok(m.premiere.droite <= m.largeur && m.peek >= 32, `${largeur} px : la 1re carte entière, la 2e dépasse de ${m.peek} px`);
  ok(m.bouton && m.bouton.haut >= 44 && m.bouton.bord >= 1, `${largeur} px : « Voir les projets » est un bouton visible (${m.bouton ? `${m.bouton.haut} px, bord ${m.bouton.bord}` : "absent"})`);
  ok(!m.coupe, `${largeur} px : aucun titre coupé`);
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "aperçu des projets : zéro échec"); process.exit(echecs ? 1 : 0);
