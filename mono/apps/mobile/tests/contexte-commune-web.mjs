/* LIGNE DE CONTEXTE DE LA COMMUNE (porteur, 09/12/2026, lot 2 de la V2). Écrit AVANT le composant.
 * Fichier Insee de test servi à la place de /data/insee-idf.json. Melun, mobile 390 x 844 et ordinateur 1440 x 900 :
 * la population (table des communes) et le chômage AU SENS DU RECENSEMENT, avec sa source ; au bureau, la France entière ;
 * sans fichier, la population seule ; l'accueil du téléphone tient en 2 écrans. 15/12/2026 (audit V4, R3) : la
 * population du calcul de l'OFGL peut suivre celle de l'Insee, quand elles diffèrent.
 * Usage : node apps/mobile/tests/contexte-commune-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };
const INSEE = JSON.stringify({ v: 1, maj: "2026-12-09", annee: "2023", source: { producteur: "Insee, recensement de la population (via data.gouv.fr)", url: "https://www.data.gouv.fr/datasets/taux-de-chomage-au-sens-du-recensement", licence: "ODbL" },
  france: { taux: 11.4, territoire: "France entière (hors Mayotte)" }, communes: { "77288": 14.6 } });
const nav = await chromium.launch();
for (const [nom, vue, avec] of [["mobile", { width: 390, height: 844 }, true], ["ordinateur", { width: 1440, height: 900 }, true], ["mobile sans fichier", { width: 390, height: 844 }, false]]) {
  const ctx = await nav.newContext({ viewport: vue, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route(/\/data\/insee-idf\.json/, r => avec ? r.fulfill({ status: 200, contentType: "application/json", body: INSEE }) : r.fulfill({ status: 404, body: "" }));
  const page = await ctx.newPage();
  await page.goto(BASE + "/chez-vous", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  /* 16/12/2026 (porteur, chantier 4.1) : sur le téléphone, la ligne se déplie sous « Données et sources de Melun ».
     Repliée, elle ne montre ni chômage ni population ; dépliée, tout ce qui suit est vérifié comme avant. */
  /* La hauteur se mesure à l'arrivée, repli fermé : c'est l'écran que le lecteur voit d'abord (2 écrans au plus). */
  const hArrivee = await page.evaluate(() => { let e = document.elementFromPoint(195, 420); while (e && !(/(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight)) e = e.parentElement; return e ? e.scrollHeight : 0; });
  if (nom !== "ordinateur") {
    const d = page.getByRole("button", { name: /^Données et sources de Melun/ });
    verifier(await d.count() === 1 && await d.getAttribute("aria-expanded") === "false" && await page.getByTestId("contexte-commune").count() === 0,
      `${nom} : la ligne de contexte est repliée sous « Données et sources de Melun » (aria-expanded)`);
    if (await d.count()) { await d.click(); await page.waitForTimeout(600); }
  }
  const l = page.getByTestId("contexte-commune");
  const t = await l.innerText().catch(() => "");
  if (avec) {
    verifier(nom === "ordinateur" ? /^[\d  ]+ habitants( \(Insee\) · [\d  ]+ habitants retenus par l'OFGL pour les comptes)? · 14,6 % de chômage \(recensement 2023/.test(t) : /^[\d  ]+ hab\.( \(Insee\) · [\d  ]+ hab\. pour les comptes \(OFGL\))? · chômage 14,6 % \(recensement 2023\)/.test(t), `${nom} : population et chômage au sens du recensement (${t.replace(/\n/g, " | ")})`);
    verifier(nom === "ordinateur" ? /France entière : 11,4 %/.test(t) : !/France/.test(t), `${nom} : la France entière ${nom === "ordinateur" ? "comparée" : "pas sur le téléphone (une ligne)"}`);
    verifier(await l.getByRole("button", { name: /Source|Insee/ }).count() >= 1 || /Insee/.test(t), `${nom} : la source est donnée`);
    /* 15/12/2026 (porteur, V8) : le chômage vient d'un fichier sous ODbL : la mention est VISIBLE (pas derrière la
       pastille), avec un lien vers la licence. */
    const m = page.getByTestId("mention-odbl");
    verifier(await m.isVisible().catch(() => false) && /^Source : Insee, données sous licence ODbL/.test(await m.innerText()), `${nom} : « Source : Insee, données sous licence ODbL » est visible`);
    verifier(await page.getByRole("link", { name: /licence ODbL.*site externe/ }).count() === 1, `${nom} : la mention est un lien vers la licence`);
  } else {
    verifier(/^[\d  ]+ hab\.( \(Insee\) · [\d  ]+ hab\. pour les comptes \(OFGL\))?$/.test(t.split("\n")[0]) && !/chômage/.test(t), `${nom} : la population seule, jamais un chômage inventé (${t.replace(/\n/g, " | ")})`);
    verifier(await page.getByTestId("mention-odbl").count() === 0, `${nom} : sans chômage affiché, pas de mention ODbL`);
  }
  if (nom === "mobile") {
    const h = hArrivee;
    verifier(h > 0 && h <= 2 * 844, `mobile : l'accueil de Melun tient en 2 écrans à l'arrivée, repli fermé (${h} px)`);
  }
  await ctx.close();
}
await nav.close();
console.log(echecs ? `contexte : ${echecs} échec(s)` : "contexte : zéro échec");
process.exit(echecs ? 1 : 0);
