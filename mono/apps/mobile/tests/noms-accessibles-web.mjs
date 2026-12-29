/* CE QUI SE VOIT S'ENTEND (audit du 22/12/2026 ; WCAG 2.5.3 et 4.1.2).
 * 1. Un aria-label REMPLACE le contenu d'un bouton pour le lecteur d'écran : le fait du « Repère du jour », la définition
 *    du « Saviez-vous » et la description de chaque outil n'étaient jamais lus. Tout mot visible doit être dans le nom.
 * 2. Toute feuille ouverte (role=dialog) porte un nom.
 * 3. Aucun libellé sur un élément sans rôle (ticket 210).
 * Tolérés : les initiales d'un avatar et d'un prénom (trois lettres au plus), les nombres d'une date (relue en toutes lettres).
 * Usage : node apps/mobile/tests/noms-accessibles-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
import { fichiers, LISTE } from "./fixtures/senat-travaux.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
const SENAT = fichiers({});
const PAGES = ["/", "/chez-vous", "/finances?detail=1", "/qui-decide", "/a-venir", "/outils", "/elus", "/scrutins", "/senat-travaux", "/rapports-publics", "/budget-territoire", "/recherche", "/repere-du-jour", "/presidentielle-2027", "/procedure", "/faq", "/quiz"];
let lus = 0;
for (const largeur of [390, 1440]) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: 900 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/data/senat/**", r => { const c = r.request().url().split("/data/")[1].split("?")[0]; return SENAT[c] ? r.fulfill({ json: SENAT[c] }) : r.fulfill({ status: 404, body: "" }); });
  await ctx.route("**/senateurs.json", r => r.fulfill({ json: LISTE }));
  const page = await ctx.newPage();
  const ouvrir = async u => { await page.goto(BASE + u, { waitUntil: "networkidle" }); await page.waitForTimeout(1000); };
  for (const u of PAGES) {
    await ouvrir(u);
    const r = await page.evaluate(() => {
      const mots = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
      const tous = [...document.querySelectorAll('[role="button"][aria-label],[role="link"][aria-label],[role="tab"][aria-label],a[aria-label],button[aria-label]')].filter(e => e.getBoundingClientRect().height > 0 && (e.innerText || "").trim());
      const muets = tous.map(e => { const nom = new Set(mots(e.getAttribute("aria-label")));
        return { nom: e.getAttribute("aria-label").slice(0, 70), manque: [...new Set(mots(e.innerText))].filter(m => m.length > 3 && !/^\d+$/.test(m) && !nom.has(m)) }; }).filter(x => x.manque.length);
      /* 3. Un aria-label sur un élément sans rôle est interdit par la norme (ARIA 1.2) : bien des lecteurs l'ignorent (ticket 210). */
      const NATIFS = "a,button,input,select,textarea,img,svg,main,nav,header,footer,aside,section,form,dialog,iframe,h1,h2,h3,h4,h5,h6,ul,ol,table";
      const sansRole = [...document.querySelectorAll("[aria-label]")].filter(e => !e.hasAttribute("role") && !e.matches(NATIFS) && e.getBoundingClientRect().height > 0).map(e => e.getAttribute("aria-label").slice(0, 60));
      /* 4. (28/12/2026) Un geste réduit à une icône porte un nom ; la page est en français, avec un seul titre principal et aucun niveau sauté. */
      const vu = e => { const b = e.getBoundingClientRect(); return b.height > 0 && b.width > 0 && !e.closest('[aria-hidden="true"]'); };
      const nomDe = e => (e.getAttribute("aria-label") || (e.getAttribute("aria-labelledby") || "").split(" ").map(i => document.getElementById(i)?.innerText || "").join("") || e.innerText || "").replace(/[\uE000-\uF8FF\u{F0000}-\u{10FFFF}]/gu, "").trim();
      const sansNom = [...document.querySelectorAll('a,button,[role="button"],[role="link"],[role="tab"],[role="switch"],[role="checkbox"],[role="radio"],input,textarea')].filter(e => vu(e) && !nomDe(e)).map(e => e.outerHTML.slice(0, 90));
      const niveaux = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6,[role="heading"]')].filter(vu).map(e => +(e.getAttribute("aria-level") || e.tagName[1]));
      const structure = document.documentElement.lang === "fr" && niveaux[0] === 1 && niveaux.filter(x => x === 1).length === 1 && niveaux.every((x, i) => !i || x <= niveaux[i - 1] + 1);
      return { n: tous.length, muets, sansRole, sansNom, structure, niveaux: niveaux.join("") };
    });
    lus += r.n;
    ok(!r.sansNom.length, `${largeur} px, ${u} : chaque geste a un nom${r.sansNom.length ? ` — ${r.sansNom.length} sans nom, ex. ${r.sansNom[0]}` : ""}`);
    ok(r.structure, `${largeur} px, ${u} : page en français, un titre principal, aucun niveau sauté (${r.niveaux})`);
    ok(!r.sansRole.length, `${largeur} px, ${u} : aucun libellé posé sur un élément sans rôle${r.sansRole.length ? ` — ${r.sansRole.length}, ex. « ${r.sansRole.slice(0, 3).join(" | ")} »` : ""}`);
    ok(!r.muets.length, `${largeur} px, ${u} : ${r.n} élément(s), tout mot visible est lu${r.muets.length ? ` — ${r.muets.length} muet(s), ex. « ${r.muets[0].nom} » tait : ${r.muets[0].manque.slice(0, 6).join(", ")}` : ""}`);
  }
  const dialogue = async (quoi, attendu) => {
    const nom = await page.locator('[role="dialog"]').last().getAttribute("aria-label", { timeout: 5000 }).catch(() => null);
    ok(!!nom && attendu.test(nom), `${largeur} px, ${quoi} : la feuille a un nom (« ${nom} »)`);
  };
  await ouvrir("/chez-vous"); await page.getByRole("button", { name: /D'où vient cette information/ }).first().click(); await page.waitForTimeout(600); await dialogue("source", /D'où vient cette information/);
  if (largeur === 390) {
    await ouvrir("/outils"); await page.getByRole("button", { name: /À propos/ }).first().click(); await page.waitForTimeout(600); await dialogue("À propos des outils", /À propos de cette liste/);
    await ouvrir("/senat-travaux"); await page.getByRole("button", { name: /Filtre/ }).first().click(); await page.waitForTimeout(600); await dialogue("filtres du Sénat", /Filtres/);
  }
  await ctx.close();
}
ok(lus > 100, `${lus} éléments mesurés (le contrôle n'est pas vide)`);
await nav.close();
console.log(echecs ? `\n${echecs} ECHEC(S)` : "\nRESULTAT : tout ce qui se voit s'entend, chaque feuille a un nom");
process.exit(echecs ? 1 : 0);
