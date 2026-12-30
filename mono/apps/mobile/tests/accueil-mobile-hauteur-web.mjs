/* L'ACCUEIL DU TÉLÉPHONE TIENT EN DEUX ÉCRANS (porteur, 10/12/2026).
 * Mesuré avant (390 x 844, Melun, données du 10/12) : 2 585 px, soit 3,06 écrans. Les thèmes passés à la ligne le
 * 08/12 (bench fictif) en avaient ajouté 112. Cible : 1 688 px au plus (deux écrans de 844).
 * Gardes : la hauteur défilable, en clair et en sombre ; aucune cible touchable visible sous 44 px ; rien de ce qui
 * était à l'accueil n'a disparu (thèmes, élection, dernières publications, confidentialité restent joignables ; le budget est passé dans Finances le 16/12/2026).
 * Usage : node apps/mobile/tests/accueil-mobile-hauteur-web.mjs http://localhost:8811 [dossier de captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3];
const PLAFOND = 1688;
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});

/* 23/12/2026 : « Dernières publications » s'efface, exprès, quand la plus récente a 7 jours. Le Parlement en pause et les données
   du dépôt fixes, la date du jour suffisait à faire échouer toutes les PR. L'horloge se cale au lendemain de la plus récente. */
const lireJson = async f => { const r = await fetch(`${BASE}/data/${f}`); return r.ok ? r.json() : {}; };
const jours = [...((await lireJson("scrutins.json")).scrutins || []), ...((await lireJson("evenements.json")).r || [])].map(x => x.d).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
const HORLOGE = new Date(Date.parse(jours[jours.length - 1] + "T10:00:00Z") + 864e5);
console.log(`horloge du test : ${HORLOGE.toISOString()}`);

for (const mode of ["sombre", "clair"]) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  await ctx.addInitScript(m => {
    localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Léa", prenomRepondu: true, mode: m, animationsReduites: true, alertes: [] }));
    localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" }));
  }, mode);
  const page = await ctx.newPage();
  await page.clock.setFixedTime(HORLOGE);
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(3000);
  const m = await page.evaluate(() => {
    const sc = [...document.querySelectorAll("*")].filter(e => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.clientHeight > 300)
      .sort((a, b) => b.scrollHeight - a.scrollHeight)[0];
    const petites = [...document.querySelectorAll('[role="button"], [role="link"], a, button, input')].filter(e => {
      const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden" && (r.height < 43.5 || r.width < 43.5);
    }).map(e => `${(e.getAttribute("aria-label") || e.innerText || e.tagName).slice(0, 40)} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`);
    return { h: sc ? sc.scrollHeight : document.documentElement.scrollHeight, petites, texte: document.body.innerText };
  });
  verifier(m.h <= PLAFOND, `${mode} : l'accueil fait ${m.h} px (${(m.h / 844).toFixed(2)} écrans), plafond ${PLAFOND}`);
  verifier(m.petites.length === 0, `${mode} : aucune cible touchable sous 44 px (${m.petites.slice(0, 4).join(" ; ") || "aucune"})`);
  for (const [nom, motif] of [["les thèmes", /Santé/], ["l'élection", /Présidentielle (le \d+|aujourd'hui)|lection présidentielle/], ["les dernières publications", /Dernières publications/],
    ["la confidentialité", /Aucun compte/]])
    verifier(motif.test(m.texte), `${mode} : ${nom} reste à l'accueil`);
  /* 16/12/2026, 20 h 38 (porteur) : sur l'accueil, les représentants et pas le budget (remplace la règle du 10/12). */
  verifier(!/dépensés à Melun/.test(m.texte), `${mode} : le budget de la commune n'est plus sur l'accueil (il est dans Finances)`);
  if (CAP) { await page.setViewportSize({ width: 390, height: Math.min(m.h + 40, 4000) }); await page.waitForTimeout(600); await page.screenshot({ path: `${CAP}/accueil-mobile-${mode}.png` }); }
  await ctx.close();
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
console.log("accueil du téléphone en deux écrans : zéro échec");
