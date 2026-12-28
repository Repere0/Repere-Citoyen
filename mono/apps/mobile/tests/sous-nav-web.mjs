/* LA SOUS-NAVIGATION DES FICHES D'ÉLU, L'ORDINATEUR SANS MOITIÉ VIDE, LE RETOUR ENTRE ONGLETS (porteur, 28/12/2026).
 * Trois élus (député, sénatrice, maire) : quatre pilules de 48 px, collées en haut, la pilule active dite au lecteur d'écran.
 * Usage : node apps/mobile/tests/sous-nav-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
import { fichiers, LISTE, MAT } from "./fixtures/senat-travaux.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811", servis = fichiers();
let echecs = 0;
const verifier = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const ouvrir = async (chemin, l, h, reduites = true) => {
  const c = await nav.newContext({ viewport: { width: l, height: h }, serviceWorkers: "block", timezoneId: "Europe/Paris", reducedMotion: reduites ? "reduce" : "no-preference" });
  await c.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await c.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await c.route("**/data/senat/**", r => { const x = r.request().url().split("/data/")[1].split("?")[0]; return servis[x] ? r.fulfill({ json: servis[x] }) : r.fulfill({ status: 404, body: "" }); });
  await c.route("**/senateurs.json", r => r.fulfill({ json: LISTE }));
  const p = await c.newPage(); await p.goto(BASE + chemin, { waitUntil: "networkidle" }); await p.waitForTimeout(1200); return p;
};
const lireJson = async f => (await fetch(`${BASE}/data/${f}`)).json();
const dep = (await lireJson("deputes.json")).deputes["77-1"], maire = (await lireJson("departments/77.json")).communes["77288"].maire;
const q = o => "?" + new URLSearchParams(o);
const FICHES = [
  ["député", "/elu" + q({ nom: [dep.prenom, dep.nom].filter(Boolean).join(" "), echelon: "france", role: "Député", niveau: "Assemblée nationale" })],
  ["sénatrice", "/senateur?m=" + MAT.a],
  ["maire", "/elu" + q({ nom: maire.nom, echelon: "ville", role: "Maire", lieu: "Melun", niveau: "Ville" })],
];
const etat = p => p.evaluate(() => {
  const n = document.querySelector('[data-testid="sous-nav"]'), m = n.closest('[role="main"]');
  const pil = [...n.querySelectorAll('[role="link"], a')];
  return { haut: Math.round(n.getBoundingClientRect().top - m.getBoundingClientRect().top), bas: Math.round(n.getBoundingClientRect().bottom), defile: Math.round(m.scrollTop), reste: Math.round(m.scrollHeight - m.clientHeight - m.scrollTop),
    actives: pil.filter(e => e.getAttribute("aria-current")).map(e => e.textContent), textes: pil.map(e => e.textContent), petites: pil.filter(e => { const b = e.getBoundingClientRect(); return b.height < 48 || b.width < 48; }).length,
    deborde: pil.some(e => e.getBoundingClientRect().right > innerWidth + 1 || e.scrollWidth > e.clientWidth + 1), focus: document.activeElement?.getAttribute("data-testid") };
});
for (const [nom, chemin] of FICHES) for (const [l, h] of [[390, 844], [320, 640]]) {
  const p = await ouvrir(chemin, l, h), d = await etat(p);
  verifier(d.textes.join() === "Qui,Rôle,Activité,Vérifier" && d.petites === 0 && !d.deborde, `${nom}, ${l} px : quatre pilules de 48 px au moins, sans débordement (${d.textes.join(", ")})`);
  verifier(d.actives.join() === "Qui", `${nom}, ${l} px : à l'ouverture, « Qui » seule est active (${d.actives.join()})`);
  for (const [cle, texte] of [["verifier", "Vérifier"], ["role", "Rôle"], ["activite", "Activité"], ["qui", "Qui"]]) {
    await p.getByTestId(`pilule-${cle}`).click(); await p.waitForTimeout(400);
    const e = await etat(p), haut = await p.evaluate(c => Math.round(document.querySelector(`[data-testid="section-${c}"]`).getBoundingClientRect().top), cle);
    verifier(e.actives.join() === texte && e.focus === `section-${cle}`, `${nom}, ${l} px : « ${texte} » touchée, active et lue (${e.actives.join()}, ${e.focus})`);
    if (cle !== "qui") verifier(e.haut >= 0 && (haut >= e.bas - 1) && (haut < e.bas + 40 || e.reste <= 2), `${nom}, ${l} px : « ${texte} » arrive sous les pilules, sans être cachée (section ${haut}, pilules ${e.bas}, reste ${e.reste})`);
    else verifier(e.defile === 0, `${nom}, ${l} px : « Qui » remonte en haut (${e.defile})`);
  }
  await p.mouse.move(l / 2, h / 2); await p.mouse.wheel(0, 9000); await p.waitForTimeout(500);
  const f = await etat(p);
  verifier(f.haut === 0 && f.actives.join() === "Vérifier", `${nom}, ${l} px : en bas de page, les pilules restent collées et « Vérifier » est active (${f.haut}, ${f.actives.join()})`);
  await p.context().close();
}
/* Le rôle est plus près de ses responsabilités que du bloc suivant (l'inverse a été livré puis corrigé, 28/12/2026). */
{
  const p = await ouvrir(FICHES[1][1], 390, 844);
  const [dedans, apres] = await p.evaluate(() => { const b = t => document.querySelector(`[data-testid="${t}"]`).getBoundingClientRect(); return [b("appartenances").top - b("role-senateur").bottom, b("faits-recents").top - b("section-role").bottom].map(Math.round); });
  verifier(dedans > 0 && apres >= 2 * dedans, `sénatrice : ${dedans} px entre le rôle et ses responsabilités, ${apres} px avant « Publié récemment »`);
  await p.context().close();
}
/* Le saut est immédiat si l'appareil demande moins de mouvement ; animé sinon. */
for (const reduites of [true, false]) {
  const p = await ouvrir(FICHES[0][1], 390, 844, reduites);
  const v = await p.evaluate(() => { const vus = []; const o = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function (a) { vus.push(a?.behavior); return o.call(this, a); }; document.querySelector('[data-testid="pilule-verifier"]').click(); return vus; });
  verifier(v.join() === (reduites ? "auto" : "smooth"), `mouvement ${reduites ? "réduit : saut immédiat" : "normal : défilement animé"} (${v.join()})`);
  await p.context().close();
}
/* Ordinateur : pas de pilules, et la moitié droite sert. */
for (const l of [1280, 1440]) for (const [nom, chemin] of [...FICHES, ["hub 2027", "/presidentielle-2027"],
  ["maire dans l'annuaire", "/annuaire-fiche" + q({ nom: maire.nom, fonction: "Maire", lieu: "Melun", depuis: "2026-03-20", producteur: "Ministère de l'Intérieur" })]]) {
  const p = await ouvrir(chemin, l, 900);
  const r = await p.evaluate(() => { const m = [...document.querySelectorAll('[role="main"]')].pop(), milieu = innerWidth / 2 + 40;
    const t = [...m.querySelectorAll("*")].filter(e => !e.children.length && e.textContent.trim()).map(e => e.getBoundingClientRect()).filter(b => b.width > 2 && b.top > 60 && b.top < 1200);
    const vides = [...m.querySelectorAll('[role="region"], [data-testid="deux-colonnes"] > *')].filter(e => !e.textContent.trim()).length;
    return { vides, gauche: t.filter(b => b.left < innerWidth / 2 - 300).length, droite: t.filter(b => b.left > milieu && b.top > 150).length, nav: !!document.querySelector('[data-testid="sous-nav"]'), large: m.scrollWidth > m.clientWidth + 1 }; });
  verifier(r.droite >= (chemin.startsWith("/annuaire") ? 1 : 3) && r.gauche >= 2 && !r.vides && !r.nav && !r.large, `${nom}, ${l} px : ni colonne ni section vide (${r.gauche} textes à gauche, ${r.droite} à droite, ${r.vides} vide), sans pilules ni débordement`);
  await p.context().close();
}
/* Retour : on revient à l'onglet d'où l'on vient, pas à Ma commune. */
{
  const p = await ouvrir("/finances", 390, 844);
  await p.locator('[role="main"]').last().getByText("Qui vote ce budget").first().click(); await p.waitForTimeout(800); const la = new URL(p.url()).pathname;
  await p.goBack(); await p.waitForTimeout(800);
  verifier(la === "/qui-decide" && new URL(p.url()).pathname === "/finances", `Finances, « Qui vote ce budget », retour : on revient à Finances (${la}, puis ${new URL(p.url()).pathname})`);
  await p.context().close();
}
await nav.close();
console.log(echecs ? `sous-nav : ${echecs} échec(s)` : "sous-nav : zéro échec");
process.exit(echecs ? 1 : 0);
