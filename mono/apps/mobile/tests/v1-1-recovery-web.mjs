/* V1.1 RECODÉE (porteur, 08/12/2026 ; la série du 06/12 n'avait jamais atteint main). Écrit AVANT le code :
 *   1. Ctrl+K : la recherche globale, depuis la barre latérale de l'ordinateur (1440 x 900).
 *   2. Liens profonds « #meaux-77/2024 » : Finances ouvre l'année du lien, ou dit qu'elle n'est pas publiée.
 *   3. « Copier la citation » sur Finances et sur le vote du député : phrase, source, date, lien.
 *   4. États vides illustrés sur téléphone, en gris neutre (l'ambre reste réservé à l'ordinateur, ADR 0018).
 * Usage : node apps/mobile/tests/v1-1-recovery-web.mjs http://localhost:8811 [dossier-captures] */
import { createRequire } from "node:module";
import fs from "node:fs";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
if (CAP) fs.mkdirSync(CAP, { recursive: true });
let echecs = 0;
const verifier = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };
const nav = await chromium.launch();
async function ouvrir(l, h) {
  const ctx = await nav.newContext({ viewport: { width: l, height: h }, serviceWorkers: "block", permissions: ["clipboard-read", "clipboard-write"] });
  await ctx.addInitScript(() => {
    localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, animationsReduites: true, mode: "clair", alertes: [] }));
    localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77284" }));
  });
  return { ctx, page: await ctx.newPage() };
}
const texte = p => p.locator("body").innerText();

/* 1. Ctrl+K */
{
  const { ctx, page } = await ouvrir(1440, 900);
  await page.goto(BASE + "/chez-vous", { waitUntil: "networkidle" }); await page.waitForTimeout(2000);
  const entree = page.getByTestId("barre-recherche");
  verifier(await entree.isVisible().catch(() => false) && /Ctrl\s*K/.test(await entree.innerText().catch(() => "")), "Ctrl+K : la barre latérale propose « Rechercher » avec son raccourci");
  await page.keyboard.press("Control+k"); await page.waitForTimeout(1500);
  verifier(new URL(page.url()).pathname === "/recherche", `Ctrl+K : ouvre la recherche globale (${new URL(page.url()).pathname})`);
  if (CAP) await page.screenshot({ path: `${CAP}/ctrl-k.png` });
  /* Un lien profond sur ordinateur ouvre bien Finances, pas Ma commune (sinon l'année se perd). */
  await page.goto(BASE + "/finances#meaux-77/2024", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  verifier(new URL(page.url()).pathname === "/finances" && /dépensés par habitant en 2024/.test(await texte(page)), "ordinateur : « /finances#meaux-77/2024 » ouvre Finances, année 2024");
  await ctx.close();
}

/* 2 + 3 + 4. Téléphone */
{
  const { ctx, page } = await ouvrir(390, 844);
  await page.goto(BASE + "/finances#meaux-77/2024", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  let t = await texte(page);
  verifier(/dépensés par habitant en 2024/.test(t) && !/ne sont pas publiés/.test(t), "lien profond : « #meaux-77/2024 » ouvre les comptes 2024");
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.goto(BASE + "/finances#meaux-77/2019", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  t = await texte(page);
  verifier(/Les comptes 2019 de Meaux ne sont pas publiés/.test(t) && /dépensés par habitant en 2025/.test(t), "lien profond : une année non publiée le dit, et montre la dernière publiée");
  if (CAP) await page.screenshot({ path: `${CAP}/annee-non-publiee.png` });
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.goto(BASE + "/finances#meaux", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  verifier(/dépensés par habitant en 2025/.test(await texte(page)), "lien profond : l'ancien « #meaux » reste valide (dernière année)");

  for (const [chemin, attendu] of [["/finances", /Meaux.*Source : .*données publiées le/], ["/vote", /Source : Assemblée nationale/]]) {
    await page.goto(BASE + chemin, { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
    await page.getByRole("button", { name: /D'où vient cette information/ }).first().click(); await page.waitForTimeout(500);
    const bouton = page.getByRole("button", { name: "Copier la citation" });
    const vu = await bouton.isVisible().catch(() => false);
    if (vu) { await bouton.click(); await page.waitForTimeout(400); }
    const copie = vu ? await page.evaluate(() => navigator.clipboard.readText()).catch(() => "") : "";
    verifier(vu && /^« .+ » Source : /.test(copie) && attendu.test(copie) && /Via Repère : https?:\/\//.test(copie), `${chemin} : « Copier la citation » copie phrase, source, date et lien (${copie.slice(0, 110)})`);
    if (vu && CAP) await page.screenshot({ path: `${CAP}/citation${chemin.replace("/", "-")}.png` });
  }

  /* 4. Un état vide (Parlement sans les groupes de l'Assemblée) : illustré, sans ambre. */
  await page.goto(BASE + "/scrutins", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  const ill = await page.evaluate(() => {
    const e = document.querySelector('[data-testid="illustration-vide"]');
    if (!e) return null;
    const ambre = [e, ...e.querySelectorAll("*")].some(n => { const s = getComputedStyle(n); return [s.color, s.borderTopColor].some(c => /154, 91, 19|232, 155, 74/.test(c)); });
    return { ambre };
  });
  verifier(!!ill && !ill.ambre, `téléphone : l'état vide est illustré, en gris neutre (${JSON.stringify(ill)})`);
  if (CAP) await page.screenshot({ path: `${CAP}/etat-vide-telephone.png` });
  await ctx.close();
}

await nav.close();
console.log(echecs ? `${echecs} échec(s)` : "V1.1 : zéro échec");
process.exit(echecs ? 1 : 0);
