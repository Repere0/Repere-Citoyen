/* LES ÉTAPES D'UN TEXTE, EN QUELQUES LIGNES (porteur, 24/12/2026, iPhone : « trop de scrolling »).
 * Une ligne par lecture et par chambre ; la carte fermée tient dans deux tiers d'écran de téléphone ; dépliée, une lecture
 * montre toutes ses étapes ; au clavier aussi. La photo d'élu n'a aucun filtre (Safari ne la découpait plus en rond).
 * Usage : node apps/mobile/tests/etapes-texte-web.mjs http://localhost:8811 [dossier de captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3];
let echecs = 0; const verifier = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };
const deputes = (await (await fetch(BASE + "/data/deputes.json")).json()).deputes;
const PIXEL = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const PHOTOS = Object.fromEntries(Object.values(deputes).filter(d => d.acteurRef).map(d => [d.acteurRef, { data: PIXEL, auteur: "ESSAI", licence: "CC BY 3.0" }]));
const nav = await chromium.launch();
for (const [vue, W, H] of [["téléphone", 390, 844], ["ordinateur", 1440, 900]]) {
  const ctx = await nav.newContext({ viewport: { width: W, height: H }, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  /* Une photo d'essai (un pixel) pour chaque député : les données locales n'en portent pas toujours. */
  await ctx.route("**/data/photos-elus/*.json*", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ photos: PHOTOS }) }));
  const p = await ctx.newPage(); await p.goto(BASE + "/vote", { waitUntil: "networkidle" });
  /* 27/12/2026 : au téléphone, la section est un volet ; sa ligne dit déjà la dernière étape. */
  if (W < 1024) { const v = p.getByRole("button", { name: /^Les étapes de ce texte\. Dernière étape publiée : .{4,}/ }); await v.waitFor({ timeout: 20000 }); verifier(await v.getAttribute("aria-expanded") === "false", `${vue} : volet fermé, la dernière étape est écrite sur sa ligne`); await v.click(); }
  const bloc = p.getByTestId("phases-texte"); await bloc.waitFor({ timeout: 20000 });
  const lignes = bloc.getByTestId("phase"), n = await lignes.count(), h = Math.round((await bloc.boundingBox()).height);
  verifier(n >= 1 && h <= H * 2 / 3, `${vue} : ${n} lectures, ${h} px, deux tiers d'écran au plus`);
  verifier((await bloc.getByTestId("derniere-etape").innerText()).length > 3, `${vue} : la dernière étape publiée est écrite sans rien toucher`);
  const attendues = Number((await lignes.first().getAttribute("aria-label")).match(/(\d+)\sétapes?$/)[1]);
  await lignes.first().focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(300);
  verifier(await lignes.first().getAttribute("aria-expanded") === "true" && await bloc.locator('[role="group"] [role="group"]').count() === attendues, `${vue} : au clavier, la première lecture montre ses ${attendues} étapes`);
  if (CAP) await bloc.screenshot({ path: `${CAP}/etapes-${W}.png` });
  const photos = await p.evaluate(() => [...document.querySelectorAll("*")].filter(e => /url\(/.test(getComputedStyle(e).backgroundImage)).length);
  verifier(photos >= 1, `${vue} : une photo d'élu est à l'écran (${photos})`);
  const filtres = await p.evaluate(() => [...document.querySelectorAll("*")].filter(e => /url\(/.test(getComputedStyle(e).backgroundImage) && getComputedStyle(e).filter !== "none").length);
  verifier(filtres === 0, `${vue} : aucune photo ne porte de filtre (${filtres})`);
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "étapes d'un texte : zéro échec"); process.exit(echecs ? 1 : 0);
