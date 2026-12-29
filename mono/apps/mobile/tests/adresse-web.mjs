// L'adresse partageable : « /finances#melun ». La commune vit après le « # » et n'est jamais envoyée au serveur
// (invariant 2). Usage : node apps/mobile/tests/adresse-web.mjs http://localhost:8811
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, m) => { console.log((c ? "ok    " : "ECHEC ") + m); if (!c) echecs++; };

const nav = await chromium.launch();
const page = await (await nav.newContext({ viewport: { width: 390, height: 844 } })).newPage();
/* 14/11/2026 : sans prénom, la barrière couvre l'application. */
await page.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test" })));
const requetes = [], erreurs = [];
page.on("request", r => requetes.push(r.url())); page.on("pageerror", e => erreurs.push(String(e)));
const aller = async url => { await page.goto(BASE + url, { waitUntil: "networkidle" }); await page.waitForTimeout(1800); };
const chemin = () => page.url().replace(BASE, "");

await aller("/finances#melun");
ok((await page.title()) === "Budget de Melun - Repère", `un lien « #melun » choisit Melun, titre de l'onglet : « ${await page.title()} »`);
ok(/Melun/.test(await page.locator("body").innerText()), "l'écran parle de Melun");
ok(!requetes.some(u => /melun|77288/i.test(u)), "aucune requête réseau ne porte la commune");

const onglet = page.getByRole("tab").filter({ hasText: /Qui décide/i }).first();
if (await onglet.count()) {
  await onglet.click(); await page.waitForTimeout(1200);
  ok(chemin() === "/qui-decide", `le routeur garde son adresse, sans « # » : le bouton retour reste sain (${chemin()})`);
  ok((await page.title()) === "Qui décide à Melun - Repère", `le titre suit l'écran : « ${await page.title()} »`);
} else ok(false, "onglet « Qui décide » introuvable");

await aller("/qui-decide#blandy-91");
ok((await page.title()) === "Qui décide à Blandy - Repère", "un homonyme se distingue par son département");
await aller("/finances#blandy");
ok(chemin() === "/finances", "un nom ambigu ne choisit rien et le « # » est retiré");
await aller("/finances#nimportequoi");
ok(chemin() === "/finances" && (await page.title()) === "Budget - Repère", "un nom inconnu ne choisit rien");

/* LE LIEN PARTAGÉ, DE BOUT EN BOUT (porteur, 28/12/2026). Mesuré en production : une adresse inconnue restait sur l'écran d'ouverture, noir ;
   « /scrutins?n=… » n'ouvrait pas le scrutin sur ordinateur, et le laissait un écran et demi plus bas au téléphone. */
const S = { producteur_affiche: "ESSAI", licence: "Licence Ouverte", url: "https://exemple.invalid", releve_le: "2026-12-28" };
const votes = Array.from({ length: 30 }, (_, i) => ({ n: String(i + 1), d: "2026-12-14", t: `ESSAI : l'ensemble du projet de loi numéro ${i + 1}`, ty: "scrutin public ordinaire", s: "L'Assemblée nationale a adopté",
  dec: { pour: "4", contre: "0", abstentions: "0" }, nv: "4", url: "https://exemple.invalid", lot: 0 }));
for (const [vue, w, h] of [["téléphone", 390, 844], ["ordinateur", 1440, 900]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block" });
  await ctx.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })));
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/data/scrutins-index.json", r => r.fulfill({ json: { v: 1, source: S, total_source: 30, total_publics: 30, taille_lot: 50, scrutins: votes } }));
  await ctx.route("**/data/scrutins-details/0000.json", r => r.fulfill({ json: { v: 1, source: S, scrutins: votes.map(x => ({ ...x, groupes: [] })) } }));
  const p = await ctx.newPage(); p.on("pageerror", e => erreurs.push(String(e)));
  const va = async u => { await p.goto(BASE + u, { waitUntil: "networkidle" }); await p.waitForTimeout(1500); };
  await va("/elu?nom=Kadir%20MEBAREK&role=Maire&echelon=ville&lieu=Melun");
  ok(/Cette fiche s'ouvre avec sa commune\./.test(await p.locator("body").innerText()), `${vue} : une fiche d'élu reçue sans commune dit pourquoi, et quoi faire`);
  ok(await p.getByRole("heading", { level: 1, name: /Cette fiche s'ouvre/ }).count() === 1, `${vue} : cette page porte un titre principal`);
  await va("/elu?nom=Kadir%20MEBAREK&role=Maire&echelon=commune&lieu=Melun#melun-77");
  ok(!/n'a pas pu s'afficher/.test(await p.locator("body").innerText()), `${vue} : un échelon inconnu dans l'adresse ne fait pas planter la fiche`);
  await va("/cette-page-nexiste-pas");
  const introuvable = p.getByTestId("page-introuvable");
  ok(await introuvable.isVisible().catch(() => false) && await p.locator("#ouverture").count() === 0 && /Cette page n'existe pas ou a été déplacée\./.test(await introuvable.innerText()), `${vue} : une adresse inconnue le dit, sans rester sur l'écran d'ouverture`);
  ok(await p.title() === "Page introuvable - Repère", `${vue} : l'onglet du navigateur le dit aussi (${await p.title()})`);
  const noms = await introuvable.getByRole("link").evaluateAll(l => l.map(x => x.getAttribute("aria-label")));
  ok(["Rechercher", "Accueil", "Ma commune", "Qui décide", "Budget", "Calendrier", "Démarches"].every(n => noms.includes(n)), `${vue} : la recherche et les cinq onglets (${noms.join(", ")})`);
  await introuvable.getByRole("link", { name: "Budget" }).click().catch(() => {}); await p.waitForTimeout(1000);
  ok(new URL(p.url()).pathname === "/finances", `${vue} : « Budget » y mène`);
  await va("/scrutins?n=7");
  const fiche = p.getByTestId("fiche-scrutin"), b = await fiche.boundingBox().catch(() => null);
  ok(!!b && b.y < h / 2 && /scrutin n° 7\b/i.test(await fiche.innerText()), `${vue} : le lien d'un scrutin ouvre ce scrutin, à l'écran (y ${b ? Math.round(b.y) : "absent"})`);
  await va("/scrutins"); await p.getByRole("button", { name: /^Scrutin n°29,/ }).click(); await p.waitForTimeout(800);
  ok(new URL(p.url()).searchParams.get("n") === "29", `${vue} : l'adresse suit le scrutin choisi, « Copier le lien » le désigne (${p.url().replace(BASE, "")})`);
  await va("/scrutins?n=999999");
  ok(/Le scrutin n° 999999 n'est pas dans l'archive publiée/.test(await p.locator("body").innerText()), `${vue} : un numéro inconnu le dit`);
  await p.getByRole("button", { name: "Voir le dernier scrutin" }).click().catch(() => {}); await p.waitForTimeout(800);
  ok(/scrutin n° 30\b/i.test(await fiche.innerText().catch(() => "")), `${vue} : et mène au dernier scrutin`);
  /* 28/12/2026 (porteur) : une donnée illisible est annoncée comme une alerte ; un écran qui va bien n'en porte aucune. */
  const panne = "Les scrutins ne sont pas encore sur cet appareil";
  await va("/scrutins");
  ok(await p.getByRole("alert").filter({ hasText: panne }).count() === 0, `${vue} : aucune alerte quand les scrutins sont lus`);
  await ctx.close();
  /* Un appareil neuf : le précédent garde sa copie et n'est pas en panne. */
  const neuf = await nav.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block" });
  await neuf.route("**/data/scrutins*.json", r => r.abort());
  const q = await neuf.newPage(); q.on("pageerror", e => erreurs.push(String(e)));
  await q.goto(BASE + "/scrutins", { waitUntil: "networkidle" }); await q.waitForTimeout(1500);
  ok(await q.getByRole("alert").filter({ hasText: panne }).count() === 1, `${vue} : des scrutins illisibles sont annoncés comme une alerte`);
  await neuf.close();
}
ok(!erreurs.length, "aucune erreur JavaScript" + (erreurs.length ? " : " + erreurs[0] : ""));
await nav.close();
console.log(echecs ? `adresse : ${echecs} échec(s)` : "adresse : zéro échec");
process.exit(echecs ? 1 : 0);
