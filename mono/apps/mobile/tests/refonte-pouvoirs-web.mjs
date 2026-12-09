/* REFONTE « QUI DÉCIDE » ET « CALENDRIER » (02/12/2026, porteur, spec claude/Repere_Spec_Refonte_Qui_Decide_Calendrier_02_12_2026.md).
 * Qui décide : cinq anneaux autour de chez vous, en écho au logo, de MÊME épaisseur (la taille ne dit que la distance :
 * aucun niveau ne commande aux autres, art. 72 de la Constitution) ; une légende de cinq boutons qui montre la carte d'un
 * niveau. Calendrier : la semaine toujours visible, un nœud par jour, l'institution écrite sur chaque ligne, le jalon de
 * la prochaine élection tiré de lib/elections.ts.
 * Usage : node apps/mobile/tests/refonte-pouvoirs-web.mjs http://localhost:8811 [dossier-captures] */
import { createRequire } from "node:module";
import { deplierCalendrier } from "./_outil-calendrier.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch();
const jourParis = d => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const J = k => jourParis(new Date(Date.now() + k * 864e5));
const ouvrir = async chemin => {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  /* Agenda d'ESSAI injecté (comme calendrier-themes-web.mjs) : jamais une donnée réelle. */
  await ctx.route("**/data/agenda-an.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
    source: { producteur: "Assemblée nationale (ESSAI)", licence: "Licence ouverte", url: "https://www.assemblee-nationale.fr/dyn/agenda", releve_le: J(0) },
    evenements: [
      { debut: `${J(1)}T09:30`, titre: "ESSAI Projet de loi de finances pour 2027", categorie: "Séance publique" },
      { debut: `${J(1)}T11:00`, titre: "ESSAI Audition en commission des finances", categorie: "Commission" },
      { debut: `${J(2)}T15:00`, titre: "ESSAI Proposition de loi sur le logement", categorie: "Séance publique" },
    ] }) }));
  await ctx.route("**/data/calendrier-senat.json", r => r.abort());
  await ctx.addInitScript(() => {
    localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "sombre", alertes: [] }));
    localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" }));
  });
  const page = await ctx.newPage();
  const erreurs = [];
  page.on("pageerror", e => erreurs.push(String(e.message || e).slice(0, 160)));
  await page.goto(BASE + chemin, { waitUntil: "load" });
  await page.waitForTimeout(3000);
  return { ctx, page, erreurs };
};

/* 1. Qui décide */
{
  const { ctx, page, erreurs } = await ouvrir("/qui-decide");
  const cercles = page.locator('[data-testid="cercles-pouvoirs"]:visible');
  await cercles.first().waitFor({ timeout: 15000 }).catch(() => {});
  verifier(await cercles.count() === 1, "qui décide : l'infographie « Autour de chez vous » est là");
  const anneaux = page.locator('[data-testid="anneau"]:visible');
  const n = await anneaux.count();
  verifier(n === 5, `qui décide : cinq anneaux (${n})`);
  const epaisseurs = await anneaux.evaluateAll(es => es.map(e => getComputedStyle(e).borderTopWidth));
  verifier(epaisseurs.length === 5 && new Set(epaisseurs).size === 1, `qui décide : tous les anneaux ont la même épaisseur (${epaisseurs.join(", ")})`);
  /* Le vrai pli est le haut de la barre d'onglets. */
  const pli = await page.evaluate(() => { const t = [...document.querySelectorAll('[role="tablist"], [role="tab"]')].map(e => e.getBoundingClientRect().top).filter(y => y > 400); return t.length ? Math.round(Math.min(...t)) : 844; });
  const b = await page.locator('[data-testid="dessin-anneaux"]:visible').first().boundingBox().catch(() => null);
  verifier(b && b.y + b.height <= pli, `qui décide : le dessin des cercles tient dans le premier écran (bas à ${b && Math.round(b.y + b.height)} px, onglets à ${pli} px)`);
  const l0 = await page.locator('[data-testid="legende-niveau"]:visible').first().boundingBox().catch(() => null);
  verifier(l0 && l0.y < pli, `qui décide : la légende commence dans le premier écran (${l0 && Math.round(l0.y)} px)`);
  verifier(/Aucun niveau ne commande aux autres/.test(await page.locator("body").innerText()), "qui décide : la phrase « Aucun niveau ne commande aux autres »");
  /* V2 (02/12/2026) : chaque anneau porte son nom, lisible sans la légende. */
  const noms = await page.locator('[data-testid="nom-anneau"]:visible').allInnerTexts();
  verifier(noms.length === 5 && ["Commune", "Interco", "Département", "Région", "Parlement"].every(n => noms.includes(n)), `qui décide : chaque anneau porte son nom (${noms.join(", ")})`);
  const boites = await page.locator('[data-testid="nom-anneau"]:visible').evaluateAll(es => es.map(e => e.getBoundingClientRect()).map(r => [r.top, r.bottom]));
  const tri = boites.sort((a, b) => a[0] - b[0]);
  verifier(tri.every((b, i) => i === 0 || b[0] >= tri[i - 1][1] - 0.5), "qui décide : les noms des anneaux ne se chevauchent pas");
  const legende = page.locator('[data-testid="legende-niveau"]:visible');
  verifier(await legende.count() === 5, `qui décide : une légende de cinq niveaux (${await legende.count()})`);
  const hauteurs = await legende.evaluateAll(es => es.map(e => e.getBoundingClientRect().height));
  verifier(hauteurs.every(h => h >= 44), `qui décide : légende, 44 px au moins (${hauteurs.map(Math.round).join(", ")})`);
  const hAvant = await page.evaluate(() => document.documentElement.scrollHeight);
  if (CAP) await page.screenshot({ path: `${CAP}/qui-decide.png` });
  await legende.nth(2).click().catch(() => {});
  await page.waitForTimeout(800);
  verifier(await page.getByRole("button", { name: "Montrer tous les niveaux" }).isVisible().catch(() => false), "qui décide : un toucher sur un niveau montre sa carte, et « Montrer tous les niveaux » revient");
  // 02/12/2026 : sur le web, accessibilityState n'émet aucun attribut ; l'état « choisi » d'un bouton passe par aria-pressed.
  const pressee = async l => await l.getAttribute("aria-pressed");
  verifier(await pressee(legende.nth(2)) === "true" && await pressee(legende.nth(0)) === "false", `qui décide : le niveau choisi est annoncé au lecteur d'écran (aria-pressed ${await pressee(legende.nth(2))} / ${await pressee(legende.nth(0))})`);
  const puces = page.getByRole("button", { name: /: qui s'en occupe \?$/ });
  verifier(await puces.count() === 4, `qui décide : quatre puces de sujet (${await puces.count()})`);
  await puces.nth(0).click().catch(() => {});
  await page.waitForTimeout(400);
  verifier(await pressee(puces.nth(0)) === "true" && await pressee(puces.nth(1)) === "false", `qui décide : la puce de sujet choisie est annoncée au lecteur d'écran (aria-pressed ${await pressee(puces.nth(0))} / ${await pressee(puces.nth(1))})`);
  console.log(`info  qui décide, Melun : ${hAvant} px`);
  verifier(erreurs.length === 0, "qui décide : aucune erreur JavaScript" + (erreurs[0] ? " (" + erreurs[0] + ")" : ""));
  await ctx.close();
}

/* 2. Calendrier */
{
  const { ctx, page, erreurs } = await ouvrir("/a-venir");
  /* La semaine est déjà visible en tête (« Cette semaine au Parlement », décision C8) : la refonte ne la double pas. */
  await page.locator('[data-testid="jour-frise"]:visible').first().waitFor({ timeout: 15000 }).catch(() => {});
  await deplierCalendrier(page);
  verifier(/Cette semaine au Parlement/i.test(await page.locator("body").innerText()), "calendrier : la semaine au Parlement reste en tête");
  const jours = page.locator('[data-testid="jour-frise"]:visible');
  verifier(await jours.count() >= 1, `calendrier : un nœud par jour sur la frise (${await jours.count()})`);
  const lignes = await page.locator('[data-testid="cal-ligne"]:visible').evaluateAll(es => es.map(e => e.innerText));
  verifier(lignes.length > 0 && lignes.every(t => /Assemblée nationale|Sénat/.test(t)), `calendrier : l'institution écrite sur chaque ligne (${lignes.length} lignes)`);
  const jalon = page.locator('[data-testid="jalon-election"]:visible');
  verifier(await jalon.count() === 1 && /18 avril 2027/.test(await jalon.first().innerText().catch(() => "")), "calendrier : le jalon de la présidentielle, au 18 avril 2027 (lib/elections.ts)");
  verifier(await page.getByTestId("maj-agenda").count() >= 1, "calendrier : la date du relevé de l'agenda reste");
  if (CAP) await page.screenshot({ path: `${CAP}/calendrier.png`, fullPage: true });
  verifier(erreurs.length === 0, "calendrier : aucune erreur JavaScript" + (erreurs[0] ? " (" + erreurs[0] + ")" : ""));
  await ctx.close();
}
await nav.close();
console.log(echecs ? `refonte : ${echecs} échec(s)` : "refonte : zéro échec");
process.exit(echecs ? 1 : 0);
