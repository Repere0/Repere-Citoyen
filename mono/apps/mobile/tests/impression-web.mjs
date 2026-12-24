/* UNE PAGE IMPRIMÉE (porteur, 24/12/2026, P0) : mesurée en média « print », depuis le mode sombre, téléphone et ordinateur.
 *   - fond blanc, texte noir ; navigation, champs et boutons de partage absents ;
 *   - la date d'extraction en tête, chaque source avec son adresse à la fin ; l'adresse de la page ne porte jamais la commune ;
 *   - la page entière sort (pas un seul écran) ; après l'impression, rien ne reste dans la page.
 * Et les états vides : toujours une action (lien ou bouton). Usage : node apps/mobile/tests/impression-web.mjs http://localhost:8811 */
import { chromium } from "playwright";
const URL_ = process.argv[2] || "http://localhost:8811";
const b = await chromium.launch(); let rouge = 0;
const dire = (ok, t) => { console.log(`${ok ? "ok" : "ECHEC"} ${t}`); if (!ok) { rouge++; if (process.env.GITHUB_ACTIONS) console.log(`::error title=impression::${t}`); } };
const ouvrir = async (width, height, commune = true) => {
  const c = await b.newContext({ viewport: { width, height }, serviceWorkers: "block" });
  await c.addInitScript(k => { localStorage.setItem("repere.profil", JSON.stringify({ prenom: "T", prenomRepondu: true, alertes: [], mode: "sombre" })); if (k) localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); }, commune);
  return c;
};
for (const [nom, l, h] of [["téléphone", 390, 844], ["ordinateur", 1440, 900]]) {
  const c = await ouvrir(l, h);
  for (const u of ["/finances#melun", "/chez-vous"]) {
    const p = await c.newPage(); await p.goto(URL_ + u, { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
    const ecran = await p.evaluate(() => [...document.querySelectorAll('[role="main"]')].find(e => e.getClientRects().length && !e.closest('[aria-hidden="true"]'))?.scrollHeight || 0);
    await p.evaluate(() => window.dispatchEvent(new Event("beforeprint"))); await p.emulateMedia({ media: "print" }); await p.waitForTimeout(300);
    const m = await p.evaluate(() => {
      const main = document.querySelector('[data-cadre][role="main"]'); if (!main) return null;
      const vu = e => e.getClientRects().length > 0, papier = [...document.querySelectorAll("[data-papier]")];
      const textes = [...main.querySelectorAll('[dir="auto"]')].filter(vu);
      return { fond: getComputedStyle(main).backgroundColor, clairs: textes.filter(e => getComputedStyle(e).color !== "rgb(0, 0, 0)").length, n: textes.length,
        reste: [...document.querySelectorAll('nav,input,[role="tablist"],[role="navigation"],[aria-label^="Partager"]')].filter(vu).length,
        hauteur: document.body.scrollHeight, tete: papier[0]?.textContent, sources: papier[1]?.textContent || "", nb: main.querySelectorAll("[data-source]").length }; });
    const t = `${u}, ${nom}`;
    dire(!!m, `${t} : le contenu est trouvé`); if (!m) { await p.close(); continue; }
    dire(m.fond === "rgb(255, 255, 255)" && m.n > 5 && !m.clairs, `${t} : fond blanc, ${m.n} textes noirs (${m.clairs} autre(s))`);
    dire(m.reste === 0, `${t} : ni navigation, ni champ, ni partage (${m.reste})`);
    dire(m.hauteur >= Math.min(ecran, h) * 0.6 && m.hauteur > 600 && m.hauteur < ecran * 4, `${t} : la page entière est dépliée (${m.hauteur} px imprimés, ${ecran} à l'écran)`);
    dire(/^Repère\. Page extraite le (1er|\d+) \S+ \d{4} : https?:\/\/[^#?]+$/.test(m.tete || "") && !/melun|77288/i.test(m.tete), `${t} : date d'extraction, sans commune dans l'adresse (${m.tete})`);
    dire(m.nb > 0 && /^Sources/.test(m.sources) && /https:\/\//.test(m.sources) && /Données (publiées|relevées) le/.test(m.sources), `${t} : les sources écrites, avec date et adresse (${m.nb} pastilles)`);
    await p.emulateMedia({ media: "screen" }); await p.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    await p.waitForTimeout(400); const apres = await p.evaluate(() => [...document.querySelectorAll('[role="main"]')].find(e => e.getClientRects().length && !e.closest('[aria-hidden="true"]'))?.scrollHeight || 0);
    dire(Math.abs(apres - ecran) <= 2, `${t} : l'écran retrouve sa hauteur (${ecran}, puis ${apres})`);
    dire(await p.evaluate(() => document.querySelectorAll("[data-papier],[data-cadre],[data-hors],[data-deroule]").length) === 0, `${t} : rien ne reste après l'impression`);
    await p.close();
  }
  await c.close();
}
/* États vides : données coupées, chaque phrase de vide finit par une action. */
const c = await ouvrir(390, 844); await c.route("**/data/**", r => (/index\.json|communes-beta|departments/.test(r.request().url()) ? r.continue() : r.fulfill({ status: 404, body: "" })));
let vides = 0;
for (const u of ["/scrutins", "/a-venir", "/senat-travaux", "/pour-vous", "/actus", "/presidentielle-2027", "/groupe?g=X", "/demarches", "/elus"]) {
  const p = await c.newPage(); await p.goto(URL_ + u, { waitUntil: "networkidle" }); await p.waitForTimeout(900);
  const r = await p.evaluate(() => [...document.querySelectorAll('[data-testid="illustration-vide"]')].filter(e => e.getClientRects().length).map(e => e.parentElement).map(e => [e.textContent.slice(0, 60), !!e.querySelector('a,[role="link"],button,[role="button"]')]));
  vides += r.length; dire(r.every(x => x[1]), `${u} : ${r.length} état(s) vide(s), chacun avec une action ${JSON.stringify(r.filter(x => !x[1]))}`); await p.close();
}
dire(vides >= 5, `${vides} états vides mesurés`);
await b.close(); console.log(rouge ? `${rouge} échec(s)` : "zéro échec"); process.exit(rouge ? 1 : 0);
