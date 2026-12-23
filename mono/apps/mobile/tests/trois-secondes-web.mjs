/* LA GARDE « 3 SECONDES » DU CALENDRIER (porteur, 22/12/2026). Propriété : sur un téléphone, le SUJET d'un rendez-vous se
 * lit dans les deux premières lignes de texte qui suivent l'heure, sans rien toucher. On mesure les caractères
 * réellement visibles (rendu du navigateur), pas la présence du texte dans la page.
 * Et : le titre officiel entier reste à un geste (« Lire tout », aria-expanded), et le lecteur d'écran l'entend.
 * Intitulés réels de l'Assemblée, dates d'ESSAI. Usage : node apps/mobile/tests/trois-secondes-web.mjs http://localhost:8811 [captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3] || null;
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const J = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date());
const CAS = [
  ["Discussion de la proposition de loi visant à mettre fin au devoir conjugal", "devoir conjugal"],
  ["Discussion du projet de loi relatif à la protection des enfants", "protection des enfants"],
  ["Suite de la discussion du projet de loi de finances pour 2027", "Projet de budget de l'État"],
  ["PLF pour 2027 – Examen des amendements de séance sur la mission « Écologie, développement et mobilité durables » (et articles 81 et 82)", "Écologie"],
  ["Discussion de la proposition de loi visant à garantir l'information et la protection effective des victimes de violences sexistes et sexuelles lors de la libération de leur agresseur", "garantir l'information"],
];
const nav = await chromium.launch();
for (const [largeur, mobile] of [[390, true], [1440, false]]) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: 844 }, isMobile: mobile, hasTouch: mobile, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  /* Horloge à 10 h : les rendez-vous d'essai sont à 23 h 50, et la CI de #238 est passée à 23 h 51 (23/12/2026). */
  await ctx.clock.setFixedTime(new Date(`${J}T10:00:00+01:00`));
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/data/calendrier-senat.json", r => r.abort());
  await ctx.route("**/data/agenda-an.json", r => r.fulfill({ json: { source: { producteur: "Assemblée nationale (ESSAI)", licence: "Licence ouverte", url: "https://www.assemblee-nationale.fr/dyn/agenda", releve_le: J },
    evenements: CAS.map(([titre], i) => ({ debut: `${J}T23:5${i}`, titre, categorie: "Séance publique" })) } }));
  const page = await ctx.newPage();
  await page.goto(BASE + "/a-venir", { waitUntil: "networkidle" });
  await page.getByTestId("jour-entete").first().waitFor({ timeout: 20000 });
  for (const e of await page.getByTestId("jour-entete").all()) if (await e.getAttribute("aria-expanded") === "false") { await e.click(); await page.waitForTimeout(300); }
  const lignes = await page.evaluate(() => [...document.querySelectorAll('[data-testid="cal-titre"]')].map(t => {
    const lien = t.closest('[role="link"]'), vues = new Map();
    const blocs = lien.querySelector('[data-testid="cal-clair"]') ? [lien.querySelector('[data-testid="cal-clair"]'), t] : [t];
    for (const b of blocs) { const bas = b.getBoundingClientRect().bottom; const w = document.createTreeWalker(b, 4); let n;
      while ((n = w.nextNode())) for (let i = 0; i < n.length; i++) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const q = r.getBoundingClientRect();
        if (q.height && q.bottom <= bas + 2) { const y = Math.round(q.top); vues.set(y, (vues.get(y) || "") + n.data[i]); } } }
    return { deux: [...vues].sort((a, b) => a[0] - b[0]).slice(0, 2).map(x => x[1]).join(" ").replace(/\s+/g, " "), nom: lien.getAttribute("aria-label") || "" };
  }));
  ok(lignes.length === CAS.length, `${largeur} px : ${lignes.length} rendez-vous sur ${CAS.length}`);
  CAS.forEach(([officiel, sujet]) => {
    const l = lignes.find(x => x.nom.includes(officiel));
    ok(!!l && l.deux.toLowerCase().includes(sujet.toLowerCase()), `${largeur} px : « ${sujet} » se lit d'emblée (vu : « ${l ? l.deux : "ligne ou titre officiel introuvable"} »)`);
  });
  const hauteurs = await page.getByTestId("cal-clair").evaluateAll(es => es.map(e => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight))));
  ok(hauteurs.length === CAS.length + 1 && hauteurs.every(h => h <= 2), `${largeur} px : la ligne en clair (carte « Aujourd'hui » comprise) tient sur deux lignes au plus (${hauteurs.join(", ")})`);
  const lire = page.getByTestId("lire-tout").last();
  ok(await lire.getAttribute("aria-expanded") === "false", `${largeur} px : « Lire tout » annonce qu'il est replié`);
  await lire.click();
  ok(await lire.getAttribute("aria-expanded") === "true", `${largeur} px : « Lire tout » annonce qu'il est déplié`);
  if (CAP) await page.screenshot({ path: `${CAP}/trois-secondes-${largeur}.png` });
  await ctx.close();
}
await nav.close();
console.log(echecs ? `trois secondes : ${echecs} échec(s)` : "trois secondes : zéro échec");
process.exit(echecs ? 1 : 0);
