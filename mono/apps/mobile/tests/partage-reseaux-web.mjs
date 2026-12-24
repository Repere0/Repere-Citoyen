/* LE PARTAGE VERS LES RÉSEAUX (porteur, 03/12/2026, hotfix partage V1.2).
 *
 * Un seul bouton « Partager » par écran ouvre une feuille : l'aperçu de la carte, puis une rangée d'icônes
 * Instagram, TikTok, Snapchat, X, WhatsApp, Autres. Ce test vérifie l'action de chaque bouton :
 *   - X et WhatsApp : un lien de partage direct (twitter.com/intent/tweet, wa.me), avec le texte et le lien ;
 *   - Instagram, TikTok, Snapchat : l'image PNG remise à la feuille de partage du téléphone quand il sait partager
 *     un fichier ; sinon (ordinateur) l'image est enregistrée et l'écran dit d'ouvrir l'application ;
 *   - Autres : la feuille de partage native.
 * L'ancienne page « Partager ce vote » mène au vote, sans carte (24/12/2026).
 * Usage : node tests/partage-reseaux-web.mjs <url> */
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BASE = (process.argv[2] || "http://localhost:8811").replace(/\/$/, "");
const echecs = [];
const verifier = (ok, msg) => { console.log((ok ? "ok    " : "ECHEC ") + msg); if (!ok) echecs.push(msg); };
const PROFIL = { prenom: "Test", prenomRepondu: true, animationsReduites: true, mode: "clair", alertes: [] };
const DEPARTEMENT = { d: "77", c: "77284" };

const nav = await chromium.launch();

async function ouvrir(nom, { largeur, telephone }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: 900 }, acceptDownloads: true, ...(telephone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript(([p, d, tel]) => {
    localStorage.setItem("repere.profil", JSON.stringify(p));
    localStorage.setItem("repere.departement", JSON.stringify(d));
    window.__partages = [];
    /* Les onglets ouverts sont notés, pas chargés : le banc ne joint pas wa.me ni twitter.com. */
    window.__ouverts = []; window.open = (u) => { window.__ouverts.push(String(u)); return null; };
    if (tel) {
      Object.defineProperty(navigator, "share", { configurable: true, value: async x => { window.__partages.push({ fichiers: x.files ? x.files.length : 0, type: x.files && x.files[0] ? x.files[0].type : null, text: x.text || "" }); } });
      Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true });
    } else {
      Object.defineProperty(navigator, "share", { configurable: true, value: undefined });
    }
  }, [PROFIL, DEPARTEMENT, telephone]);
  const page = await ctx.newPage();
  const erreurs = [];
  page.on("pageerror", e => erreurs.push(e.message));
  return { ctx, page, erreurs };
}

for (const [nom, opts] of [["téléphone 390", { largeur: 390, telephone: true }], ["ordinateur 1440", { largeur: 1440, telephone: false }]]) {
  const { ctx, page, erreurs } = await ouvrir(nom, opts);
  await page.goto(BASE + "/finances", { waitUntil: "networkidle" });
  const bouton = page.getByRole("button", { name: /^Partager : Où va l'argent/ }).first();
  try { await bouton.waitFor({ state: "visible", timeout: 20000 }); } catch { verifier(false, `${nom} : l'icône de partage de Finances`); await ctx.close(); continue; }
  await bouton.click();
  const feuille = page.getByTestId("feuille-partage");
  verifier(await feuille.isVisible().catch(() => false), `${nom} : le bouton ouvre la feuille de partage`);
  const apercu = await feuille.getByTestId("carte-story").innerText().catch(() => "");
  verifier(/€/.test(apercu) && /par habitant/.test(apercu) && /Source/.test(apercu), `${nom} : l'aperçu est la carte budget, chiffre clé et source (« ${apercu.replace(/\s+/g, " ").slice(0, 70)} »)`);
  const libelles = ["Partager sur Instagram", "Partager sur TikTok", "Partager sur Snapchat", "Partager sur X", "Partager sur WhatsApp", "Partager avec une autre application"];
  const presents = [];
  for (const l of libelles) if (await feuille.getByLabel(l, { exact: false }).count()) presents.push(l);
  verifier(presents.length === 6, `${nom} : les six boutons (${presents.length} : ${presents.map(x => x.replace("Partager ", "")).join(", ")})`);
  const tailles = await feuille.locator('[data-testid^="reseau-"]').evaluateAll(l => l.map(e => Math.round(Math.min(e.getBoundingClientRect().width, e.getBoundingClientRect().height))));
  verifier(tailles.length === 6 && tailles.every(t => t >= 48), `${nom} : cibles de 48 px au moins (${tailles.join(", ")})`);

  /* X et WhatsApp : un lien direct, dans un nouvel onglet. */
  for (const [reseau, debut] of [["WhatsApp", "https://wa.me/?text="], ["X", "https://twitter.com/intent/tweet?text="]]) {
    await feuille.getByLabel(`Partager sur ${reseau}`, { exact: false }).first().click();
    await page.waitForTimeout(300);
    const url = await page.evaluate(() => window.__ouverts.pop() || "");
    verifier(url.startsWith(debut) && /Meaux/.test(decodeURIComponent(url)) && /\/(finances|chez-vous)/.test(decodeURIComponent(url)) /* ordinateur : /finances mène à Ma commune (03/12/2026) */, `${nom} : ${reseau} ouvre son lien de partage, texte et adresse (${url.slice(0, 60)})`);
  }

  /* Instagram : téléphone, l'image va à la feuille de partage ; ordinateur, elle est enregistrée et l'écran le dit. */
  if (opts.telephone) {
    await feuille.getByLabel("Partager sur Instagram", { exact: false }).first().click();
    await page.waitForFunction(() => window.__partages.length > 0, null, { timeout: 15000 }).catch(() => {});
    const p = await page.evaluate(() => window.__partages[0] || null);
    verifier(!!p && p.fichiers === 1 && p.type === "image/png", `${nom} : Instagram remet l'image PNG à la feuille de partage du téléphone`);
    await feuille.getByLabel("Partager avec une autre application", { exact: false }).first().click();
    await page.waitForFunction(() => window.__partages.length > 1, null, { timeout: 15000 }).catch(() => {});
    verifier(await page.evaluate(() => window.__partages.length) === 2, `${nom} : « Autres » ouvre la feuille de partage native`);
  } else {
    const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 20000 }).catch(() => null), feuille.getByLabel("Partager sur Instagram", { exact: false }).first().click()]);
    verifier(!!dl && /\.png$/.test(dl.suggestedFilename()), `${nom} : Instagram enregistre l'image (${dl ? dl.suggestedFilename() : "rien"})`);
    const dit = await page.getByTestId("partage-resultat").first().innerText().catch(() => "");
    verifier(/Image enregistrée ! Ouvrez Instagram pour la partager en story\./.test(dit), `${nom} : l'écran dit quoi faire (« ${dit} »)`);
  }
  verifier(erreurs.length === 0, `${nom} : aucune erreur de page${erreurs.length ? " : " + erreurs[0] : ""}`);

  /* 24/12/2026 (porteur) : plus de page « Partager ce vote » ; un ancien lien mène au vote. */
  await page.goto(BASE + "/partager", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  verifier(/\/vote/.test(page.url()) && await page.getByRole("button", { name: /^Partager/ }).count() === 0, `${nom} : l'ancien lien mène au vote, sans carte à partager`);
  await ctx.close();
}

await nav.close();
console.log(echecs.length ? `${echecs.length} echec(s)` : "partage vers les réseaux : zéro échec");
process.exit(echecs.length ? 1 : 0);
