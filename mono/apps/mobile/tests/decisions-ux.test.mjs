// Décisions C4 à C10 du porteur (01/12/2026, méga-bench UX). Garde statique : lue dans le code, jamais recopiée d'un rendu.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ECHELONS } from "../../../packages/data-utils/src/invariants.js";

const ICI = path.dirname(fileURLToPath(import.meta.url));
const lire = f => fs.readFileSync(path.join(ICI, "../src", f), "utf8");

test("C4 : les étincelles des résumés de votes disent « IA, relue », jamais le calcul du budget", () => {
  const s = lire("ui/resume-clair.tsx");
  assert.match(s, /IA, relue/);
  assert.match(s, /icone: "calculator-outline"/);
});

test("C6 : plus d'option de contraste « Très élevé »", () => {
  const s = lire("app/confort-lecture.tsx");
  assert.doesNotMatch(s, /Très élevé/);
});

test("C7 : sans commune choisie, l'annuaire s'appelle « Trouver mes élus », pas « Mes élus »", () => {
  const s = lire("app/index.tsx");
  assert.doesNotMatch(s, /texte: "Mes élus"/);
  assert.match(s, /Trouver mes élus/);
});

test("C8 : la carte « Cette semaine au Parlement » vit dans l'onglet « Le calendrier »", () => {
  assert.match(lire("app/(onglets)/a-venir.tsx"), /<SemaineParlement\b/);
});

/* C9 (01/12/2026, « aucun bleu ni bleu-sarcelle ») est remplacée par l'ADR 0020 (porteur, 09/12/2026, teintes bijou :
   l'interco devient pétrole). Ce qui reste : aucune teinte d'échelon ne reprend une couleur de vote. */
test("ADR 0020 (remplace C9) : aucune couleur d'échelon n'est une couleur de vote", async () => {
  const { COULEURS_VOTE, COULEURS_VOTE_DALTONIEN } = await import("../src/lib/palette.ts");
  const votes = [...Object.values(COULEURS_VOTE), ...Object.values(COULEURS_VOTE_DALTONIEN)].map(c => String(c).toLowerCase());
  for (const [nom, hex] of Object.entries(ECHELONS)) assert.ok(!votes.includes(hex.toLowerCase()), `${nom} ${hex} est une couleur de vote`);
});

test("C10 : « Calendrier » dans la barre d'onglets, et en titre de l'écran (27/12/2026)", async () => {
  const s = lire("app/(onglets)/_layout.tsx");
  assert.match(s, /name="a-venir" options=\{\{ title: LIBELLES\.calendrierOnglet, tabBarLabel: etiquette\(LIBELLES\.calendrierOnglet\)/);
  assert.equal((await import("../../../packages/core/src/libelles.js")).LIBELLES.calendrierOnglet, "Calendrier");
});

/* C14 (01/12/2026, « la commune en gris ») est remplacée par l'ADR 0020 (ardoise). Ce qui reste : la commune ne
   reprend aucune couleur de la jauge du budget. */
test("ADR 0020 (remplace C14) : la commune ne reprend aucune couleur de la jauge du budget", async () => {
  const { JAUGE_BUDGET_PAR_MODE } = await import("../src/lib/palette.ts");
  const hex = ECHELONS.ville.toLowerCase();
  const jauge = Object.values(JAUGE_BUDGET_PAR_MODE).flatMap(m => Object.values(m)).map(c => String(c).toLowerCase());
  assert.ok(!jauge.includes(hex), `la commune ${hex} reprend une couleur de la jauge (${jauge.join(", ")})`);
});

/* Porteur (10/12/2026, docs/DESIGN.md § 3.2) : l'ambre est à ΔE 16 de l'orange du groupe DEM. Il ne colore plus aucun
   texte cliquable ; un lien est blanc ou noir, souligné (TYPO.lien). L'ambre reste permis pour les icônes et les filets. */
test("10/12 : aucun texte ne prend l'accent ambre ; les liens textuels passent par TYPO.lien", () => {
  const fichiers = [];
  const parcourir = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) parcourir(p); else if (p.endsWith(".tsx")) fichiers.push(p); } };
  parcourir(path.join(ICI, "../src"));
  const fautes = [];
  for (const f of fichiers) fs.readFileSync(f, "utf8").split("\n").forEach((l, i) => { if (/<Text\b/.test(l) && /couleurs\.accent/.test(l)) fautes.push(`${path.relative(ICI, f)}:${i + 1}`); });
  assert.deepEqual(fautes, []);
  assert.match(lire("lib/theme.ts"), /lien: \{[^}]*textDecorationLine: "underline"/);
});

/* Porteur (10/12/2026, docs/DESIGN.md § 3.3) : aucune couleur de donnée ou d'interface hors des groupes ne doit
   ressembler à une couleur de groupe politique. Seuil : ΔE (CIE76) de 20. Mesuré avant : filet du badge « déclaration »
   à 5,7 du DEM, or des salaires à 15,1 de l'EPR. */
test("10/12 : la jauge du budget et le badge « déclaration » restent loin de toute couleur de groupe", async () => {
  const { JAUGE_BUDGET_PAR_MODE, BADGE_DECLARATION_PAR_MODE, COULEURS_GROUPES } = await import("../src/lib/palette.ts");
  const lin = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const rvb = h => [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255));
  const lab = h => { const [r, g, b] = rvb(h); const f = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const X = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047), Y = f(r * 0.2126 + g * 0.7152 + b * 0.0722), Z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
    return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; };
  const dE = (a, b) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));
  const lum = h => { const [r, g, b] = rvb(h); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  /* NI (non-inscrits) et « Inconnu » sont des gris : ils ne disent aucun bord ; un gris d'interface peut leur ressembler. */
  const groupes = Object.entries(COULEURS_GROUPES).filter(([k]) => k !== "Inconnu" && k !== "NI");
  const fautes = [];
  for (const [mode, j] of Object.entries(JAUGE_BUDGET_PAR_MODE)) for (const [part, c] of Object.entries(j))
    for (const [g, cg] of groupes) if (dE(c, cg) < 20) fautes.push(`jauge ${mode} ${part} ${c} ~ ${g} (ΔE ${dE(c, cg).toFixed(1)})`);
  for (const [mode, b] of Object.entries(BADGE_DECLARATION_PAR_MODE)) {
    for (const c of [b.texte, b.filet]) for (const [g, cg] of groupes) if (dE(c, cg) < 20) fautes.push(`badge ${mode} ${c} ~ ${g} (ΔE ${dE(c, cg).toFixed(1)})`);
    if (contraste(b.texte, b.fond) < 4.5) fautes.push(`badge ${mode} : texte ${contraste(b.texte, b.fond).toFixed(2)}:1`);
    if (contraste(b.filet, b.fond) < 3) fautes.push(`badge ${mode} : filet ${contraste(b.filet, b.fond).toFixed(2)}:1`);
  }
  assert.deepEqual(fautes, []);
});

/* Porteur (10/12/2026, « zéro bleu », ADR 0021) : aucune part de la jauge du budget ne tire vers le bleu, dans aucun
   thème. Mesuré avant : les salaires en clair (lavande) avaient 56 de bleu de plus que de rouge. */
test("10/12 : aucune part de la jauge du budget ne tire vers le bleu", async () => {
  const { JAUGE_BUDGET_PAR_MODE } = await import("../src/lib/palette.ts");
  const fautes = [];
  for (const [mode, j] of Object.entries(JAUGE_BUDGET_PAR_MODE)) for (const [part, c] of Object.entries(j)) {
    const r = parseInt(c.slice(1, 3), 16), b = parseInt(c.slice(5, 7), 16);
    if (b - r > 9) fautes.push(`${mode} ${part} ${c} (+${b - r} de bleu)`);
  }
  assert.deepEqual(fautes, []);
});

/* Porteur (10/12/2026, neutralité) : la légende de la barre de vote nomme toujours les trois positions, même à 0.
   Mesuré : la CI du 10/12 lisait « Pour Abstention 0 % » sur un vote sans aucun « contre » (la légende filtrait les
   positions à 0). Garde statique : la légende parcourt tous les segments, pas seulement ceux qui ont des voix. */
test("10/12 : la légende du vote affiche Pour, Contre et Abstention, même à 0", () => {
  const s = lire("ui/visuels.tsx");
  const legende = (s.match(/testID="legende-vote"[\s\S]*?<\/View>\n      \) : null\}/) || [""])[0];
  assert.ok(legende.length > 0, "légende introuvable");
  assert.match(legende, /\{segments\.map\(x =>/, "la légende doit parcourir tous les segments");
  assert.doesNotMatch(legende, /vus\.map/, "la légende ne doit pas filtrer les positions à 0");
});

/* Porteur (10/12/2026, 16 h, ADR 0021) : la part des salaires de la jauge claire tient 3:1 (WCAG 1.4.11) sur la carte
   du téléphone et sur celle de l'ordinateur. Mesuré avant : le bronze du sombre y faisait 2,97:1 sur #F4F4F5. */
test("10/12 : les salaires de la jauge claire tiennent 3:1 sur les cartes claires", async () => {
  const { JAUGE_BUDGET_PAR_MODE, NEUTRES_PAR_MODE, NEUTRES_BUREAU_CLAIR } = await import("../src/lib/palette.ts");
  const lin = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const lum = h => { const [r, g, b] = [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ct = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const s = JAUGE_BUDGET_PAR_MODE.clair.salaires;
  for (const fond of [NEUTRES_PAR_MODE.clair.carte, NEUTRES_PAR_MODE.clair.sol, NEUTRES_BUREAU_CLAIR.carte, NEUTRES_BUREAU_CLAIR.sol])
    assert.ok(ct(s, fond) >= 3, `salaires ${s} sur ${fond} : ${ct(s, fond).toFixed(2)}:1`);
});
