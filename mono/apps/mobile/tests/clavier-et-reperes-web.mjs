/* CLAVIER, REPÈRES, ZOOM ET FEUILLES SUR VINGT-CINQ ÉCRANS (porteur, 24/12/2026, P0 ; WCAG 2.2 : 1.3.1, 1.4.10, 2.1.2, 2.4.3, 2.4.7,
 * 2.4.11, 2.4.13). Mesuré avant : anneau du navigateur (1 px) partout, focus caché par la barre d'onglets sur cinq écrans, deux
 * titres principaux sur l'accueil, aucun sur les travaux du Sénat sans données, pas de repère au quiz, cinq débordements à 320 px.
 * Ne remplace pas VoiceOver, TalkBack ni NVDA. */
import { chromium } from "playwright";
const URL_ = process.argv[2] || "http://localhost:8811";
const ECRANS = ["/", "/chez-vous", "/finances", "/qui-decide", "/a-venir", "/outils", "/scrutins", "/elus", "/dictionnaire", "/recherche", "/sources", "/reglages", "/presidentielle-2027",
  "/repere-du-jour", "/quiz", "/demarches", "/aides-consultations", "/elections", "/manifeste", "/avant-de-commencer", "/charte-de-refus", "/correction", "/incidents", "/accessibilite", "/gouvernance", "/convention", "/kit-media", "/neutralite-2027", "/candidats", "/presidentielles-passees", "/faq", "/a-propos", "/explorer", "/senat-travaux", "/rapports-publics", "/budget-territoire", "/argent", "/pour-vous", "/semaine", "/confort-lecture"];
const b = await chromium.launch(); let rouge = 0;
const dire = (ok, t) => { console.log(`${ok ? "ok" : "ECHEC"} ${t}`); if (!ok) { rouge++; if (process.env.GITHUB_ACTIONS) console.log(`::error title=clavier et repères::${t}`); } };
const ouvrir = async (largeur, hauteur, mode, plus = {}) => {
  const c = await b.newContext({ viewport: { width: largeur, height: hauteur }, serviceWorkers: "block", reducedMotion: "reduce", ...plus });
  await c.addInitScript(m => { localStorage.setItem("repere.profil", JSON.stringify({ prenom: "T", prenomRepondu: true, alertes: [], mode: m })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); }, mode);
  return c;
};
const debords = p => p.evaluate(() => { const vis = e => { const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0 && !e.closest('[aria-hidden="true"]'); };
  const defile = e => { for (let q = e.parentElement; q; q = q.parentElement) if (["auto", "scroll"].includes(getComputedStyle(q).overflowX) && q.scrollWidth > q.clientWidth + 1 && getComputedStyle(q).flexDirection === "row") return true; return [...function* () { for (let q = e.parentElement; q; q = q.parentElement) yield q; }()].some(q => getComputedStyle(q).overflowX === "auto" && getComputedStyle(q).overflowY === "hidden"); };
  return [...document.querySelectorAll("body *")].filter(e => !e.children.length && vis(e) && e.getBoundingClientRect().right > innerWidth + 1 && !defile(e)).map(e => (e.textContent || e.tagName).slice(0, 30)); });

/* 1. Un écran étroit (320 px : 400 % de zoom sur un écran de 1 280), puis la structure et le clavier sur téléphone. */
const etroit = await ouvrir(320, 640, "sombre"), tel = await ouvrir(390, 844, "sombre");
for (const u of ECRANS) {
  const e = await etroit.newPage(); await e.goto(URL_ + u, { waitUntil: "networkidle" }); await e.waitForTimeout(700);
  const d = await debords(e); dire(!d.length, `${u} : rien ne dépasse à 320 px ${JSON.stringify(d.slice(0, 2))}`); await e.close();
  const p = await tel.newPage(); await p.goto(URL_ + u, { waitUntil: "networkidle" }); await p.waitForTimeout(700);
  const s = await p.evaluate(() => { const vis = e => { const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0 && !e.closest('[aria-hidden="true"]'); };
    const niveaux = [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].filter(vis).map(e => Number(e.getAttribute("aria-level") || e.tagName[1]));
    return { h1: niveaux.filter(n => n === 1).length, main: [...document.querySelectorAll('main,[role="main"]')].filter(vis).length, saut: niveaux.some((n, i) => i && n - niveaux[i - 1] > 1) }; });
  dire(s.h1 === 1 && s.main === 1 && !s.saut, `${u} : un titre principal, un repère de contenu, aucun niveau sauté (${JSON.stringify(s)})`);
  const fautes = [];
  for (let i = 0; i < 45; i++) {
    await p.keyboard.press("Tab");
    const f = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const st = getComputedStyle(e.closest("[data-champ]") || e), q = e.getBoundingClientRect(), nom = (e.getAttribute("aria-label") || e.textContent || e.tagName).slice(0, 40);
      /* Caché : aucun de ses points (haut, milieu, bas) n'est à l'écran, au-dessus du reste (2.4.11). */
      const x = (Math.max(0, q.left) + Math.min(innerWidth, q.right)) / 2; /* une carte d'une rangée qui défile peut n'être visible qu'en partie */
      const vu = q.right > 0 && q.left < innerWidth && [0.15, 0.5, 0.85].some(r => { const t = document.elementFromPoint(x, q.y + q.height * r); return t && (e.contains(t) || t.contains(e)); });
      return { nom, anneau: st.outlineStyle === "solid" && parseFloat(st.outlineWidth) >= 2, vu }; });
    if (!f) break;
    if (!f.anneau) fautes.push(`sans anneau : ${f.nom}`); if (!f.vu) fautes.push(`caché : ${f.nom}`);
  }
  dire(!fautes.length, `${u} : chaque élément atteint au clavier se voit, avec un anneau de 2 px ${JSON.stringify(fautes.slice(0, 3))}`);
  await p.close();
}
await etroit.close();

/* 2. Les feuilles : le focus y entre, n'en sort pas, Échap ferme, et le focus revient au bouton qui l'a ouverte. */
for (const [u, bouton, nom] of [["/finances", p => p.getByRole("button", { name: /D'où vient cette information/ }).first(), "la source"], ["/outils", p => p.getByRole("button", { name: /À propos/ }).first(), "à propos des outils"], ["/a-venir", p => p.locator('[data-testid^="evenement"],[data-testid^="rdv"]').first(), "un rendez-vous"], ["/finances", p => p.getByRole("button", { name: /Partager/ }).first(), "le partage"]]) {
  const p = await tel.newPage(); await p.goto(URL_ + u, { waitUntil: "networkidle" }); await p.waitForTimeout(900);
  const c = bouton(p); if (!(await c.count())) { console.log(`--   ${nom} : pas de bouton dans ces données, non mesuré`); await p.close(); continue; }
  await c.focus(); const avant = await p.evaluate(() => { window.__avant = document.activeElement; return !!document.activeElement; }); await p.keyboard.press("Enter");
  const f = p.locator('[aria-modal="true"]').first();
  if (!(await f.waitFor({ timeout: 4000 }).then(() => true, () => false))) { console.log(`--   ${nom} : n'ouvre pas de feuille, non mesuré`); await p.close(); continue; }
  await p.waitForTimeout(400); let dehors = 0;
  for (let i = 0; i < 25; i++) { await p.keyboard.press("Tab"); if (!(await p.evaluate(() => !!document.activeElement?.closest('[aria-modal="true"]')))) dehors++; }
  dire(avant && dehors === 0, `${nom} : le focus reste dans la feuille (${dehors} sortie(s) sur 25)`);
  await p.keyboard.press("Escape"); await p.waitForTimeout(500);
  dire(!(await f.count()) && await p.evaluate(() => document.activeElement === window.__avant), `${nom} : Échap ferme, le focus revient au bouton`);
  await p.close();
}
/* 2 bis. « Lire tout » déplie sur place : le focus reste sur le bouton, et Tab avance vers la suite. */
{ const p = await tel.newPage(); await p.goto(URL_ + "/scrutins", { waitUntil: "networkidle" }); await p.waitForTimeout(900);
  const l = p.getByTestId("lire-tout").first();
  if (!(await l.count())) console.log("--   lire tout : aucun titre long dans ces données, non mesuré");
  else { await l.focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(300);
    const r = await p.evaluate(() => { const e = document.activeElement; window.__l = e; return { id: e?.getAttribute("data-testid"), ouvert: e?.getAttribute("aria-expanded") }; });
    await p.keyboard.press("Tab"); const apres = await p.evaluate(() => !!(window.__l.compareDocumentPosition(document.activeElement) & Node.DOCUMENT_POSITION_FOLLOWING));
    dire(r.id === "lire-tout" && r.ouvert === "true" && apres, `lire tout : le focus reste sur le bouton, puis avance ${JSON.stringify(r)}`); }
  await p.close(); }
await tel.close();

/* 2 ter. Sur ordinateur aussi : un titre principal et un repère de contenu (quatre écrans n'en avaient pas : « Aller au contenu » n'y menait nulle part). */
const large = await ouvrir(1440, 900, "sombre");
for (const u of ["/", "/chez-vous", "/qui-decide", "/a-venir", "/outils", "/scrutins", "/elus", "/dictionnaire", "/sources", "/senat-travaux"]) {
  const p = await large.newPage(); await p.goto(URL_ + u, { waitUntil: "networkidle" }); await p.waitForTimeout(700);
  const s = await p.evaluate(() => { const vis = e => e.getClientRects().length > 0 && !e.closest('[aria-hidden="true"]'); return [[...document.querySelectorAll("h1")].filter(vis).length, [...document.querySelectorAll('[role="main"]')].filter(vis).length]; });
  dire(s[0] === 1 && s[1] === 1, `${u}, ordinateur : un titre principal et un repère de contenu (${s})`); await p.close();
}
await large.close();

/* 3. Mode clair : l'anneau suit le thème. Contraste demandé au système : le texte secondaire prend la couleur du texte. */
const clair = await ouvrir(390, 844, "clair"); { const p = await clair.newPage(); await p.goto(URL_ + "/reglages", { waitUntil: "networkidle" }); await p.keyboard.press("Tab"); await p.keyboard.press("Tab");
  await p.waitForTimeout(300); const o = await p.evaluate(() => [document.activeElement.textContent.slice(0, 30), getComputedStyle(document.activeElement).outlineColor]); dire(o[1] === "rgb(24, 24, 27)", `mode clair : anneau sombre sur fond clair ${JSON.stringify(o)}`); } await clair.close();
const contraste = await ouvrir(390, 844, "sombre", { contrast: "more" }); { const p = await contraste.newPage(); await p.goto(URL_ + "/sources", { waitUntil: "networkidle" }); await p.waitForTimeout(700);
  dire(!(await p.evaluate(() => [...document.querySelectorAll('[role="main"] [dir="auto"]')].some(e => getComputedStyle(e).color === "rgb(161, 161, 170)"))), "plus de contraste demandé au système : aucun texte gris"); } await contraste.close();
await b.close(); console.log(rouge ? `${rouge} échec(s)` : "zéro échec"); process.exit(rouge ? 1 : 0);
