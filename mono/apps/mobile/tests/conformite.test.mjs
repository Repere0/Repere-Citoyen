/* CONFORMITE APP STORE — non-regression (30/10/2026).
 *
 * Ce qui part dans l'application ou dans les documents de soumission ne doit contenir
 * ni texte de remplissage, ni repere de travail, ni apostrophe typographique, ni
 * couleur ecrite en dur hors de la palette, ni identifiant d'application decide sans
 * le porteur. Les controles portent sur le texte des fichiers, pas sur leur rendu. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const MOBILE = new URL("..", import.meta.url).pathname;     // mono/apps/mobile/
const DOCS = path.resolve(MOBILE, "../../../docs");           // docs/ a la racine du depot

function fichiers(dir, ext) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return fichiers(p, ext);
    return ext.some(x => e.name.endsWith(x)) ? [p] : [];
  });
}
const SRC = fichiers(path.join(MOBILE, "src"), [".ts", ".tsx"]);
const lignes = f => fs.readFileSync(f, "utf8").split("\n").map((texte, i) => ({ f: path.relative(MOBILE, f), n: i + 1, texte }));
const toutes = SRC.flatMap(lignes);
const commentaire = t => /^\s*(\/\*|\*|\/\/|\{\/\*)/.test(t);

test("aucun texte de remplissage ni repere de travail dans le code", () => {
  const trouves = toutes.filter(l => /lorem ipsum|\bTODO\b|\bXXX\b|\bFIXME\b/i.test(l.texte));
  assert.deepEqual(trouves.map(l => `${l.f}:${l.n}`), []);
});

test("aucune apostrophe typographique (U+2019) dans le code", () => {
  const trouves = toutes.filter(l => l.texte.includes("\u2019"));
  assert.deepEqual(trouves.map(l => `${l.f}:${l.n}`), []);
});

test("aucune couleur ecrite en dur hors de palette.ts", () => {
  const hors = toutes.filter(l => l.f !== path.join("src", "lib", "palette.ts")
    && (/#[0-9a-fA-F]{3,8}\b/.test(l.texte) || /\brgba?\(|\bhsla?\(/.test(l.texte)
      || /(color|Color)\s*[:=]\s*["'](white|black|red|green|blue|gray|grey)["']/.test(l.texte)));
  assert.deepEqual(hors.map(l => `${l.f}:${l.n}`), []);
});

test("le nom de l'application garde son accent dans le texte visible", () => {
  /* « Repere » sans accent n'est tolere que dans les commentaires. */
  const trouves = toutes.filter(l => !commentaire(l.texte) && /\bRepere\b/.test(l.texte));
  assert.deepEqual(trouves.map(l => `${l.f}:${l.n}`), []);
});

test("app.json : chiffrement, suivi et identifiant conformes a la decision", () => {
  const expo = JSON.parse(fs.readFileSync(path.join(MOBILE, "app.json"), "utf8")).expo;
  assert.equal(expo.ios.config.usesNonExemptEncryption, false);
  assert.equal(expo.ios.privacyManifests.NSPrivacyTracking, false);
  assert.deepEqual(expo.ios.privacyManifests.NSPrivacyTrackingDomains, []);
  assert.deepEqual(expo.ios.privacyManifests.NSPrivacyCollectedDataTypes, []);
  /* 28/11/2026 (porteur) : la bêta vise les téléphones ; aucune mise en page tablette n'est éprouvée. */
  assert.equal(expo.ios.supportsTablet, false, "supportsTablet doit rester false tant qu'aucune tablette n'est éprouvée");
  /* L'identifiant d'application est un placeholder : il ne doit pas etre ecrit sans accord du porteur. */
  assert.equal("bundleIdentifier" in expo.ios, false);
});

test("la politique de confidentialite existe, et l'ecran et le document disent la meme chose", () => {
  const doc = fs.readFileSync(path.join(DOCS, "privacy-policy.md"), "utf8");
  const ecran = fs.readFileSync(path.join(MOBILE, "src", "app", "confidentialite.tsx"), "utf8");
  /* 28/11/2026 (porteur) : tout ce que garde repere.profil est nommé (prénom, thèmes, sujets d'alerte),
     et les deux hébergeurs qui voient l'adresse IP aussi. */
  for (const cle of ["repere.departement", "Oublier", "Ce que Repère ne fait pas", "sujets d'alerte", "thèmes d'intérêt", "adresse IP", "Netlify", "Cloudflare", "Version du 29 décembre 2026", "Oui, retenir", "Choisir un prénom", "répondu à la question du prénom"]) {
    assert.ok(doc.includes(cle), `docs/privacy-policy.md ne contient pas « ${cle} »`);
    assert.ok(ecran.includes(cle), `confidentialite.tsx ne contient pas « ${cle} »`);
  }
  /* 01/12/2026 (méga-bench UX v2, UX-30 ; C15) : la page décrit l'application telle qu'elle est. Depuis C1, la commune se
     retient par la question « Retenir … ? · Oui, retenir », pas par une case ; depuis le 28/11, aucun prénom n'est demandé. */
  /* 01/12/2026 (porteur) : aucune promesse d'un signalement que l'application ne fait pas. */
  for (const perime of ["cochez", "Au premier lancement", "signalée dans l'application"]) {
    assert.ok(!doc.includes(perime), `docs/privacy-policy.md décrit encore « ${perime} »`);
    assert.ok(!ecran.includes(perime), `confidentialite.tsx décrit encore « ${perime} »`);
  }
  /* Step Up (25/11/2026) : la roue (ui/reglages.tsx) ouvre l'écran Réglages (app/reglages.tsx), qui porte les liens. */
  assert.ok(fs.readFileSync(path.join(MOBILE, "src", "ui", "reglages.tsx"), "utf8").includes('"/reglages"'), "la roue n'ouvre plus l'écran Réglages");
  const reglages = fs.readFileSync(path.join(MOBILE, "src", "app", "reglages.tsx"), "utf8");
  assert.ok(reglages.includes('"/confidentialite"'), "le lien Confidentialité des reglages ne mene pas a l'ecran");
});

test("les mentions légales existent, l'écran et le document disent la même chose, et les réglages y mènent", () => {
  const doc = fs.readFileSync(path.join(DOCS, "mentions-legales.md"), "utf8");
  const ecran = fs.readFileSync(path.join(MOBILE, "src", "app", "mentions-legales.tsx"), "utf8");
  /* 28/11/2026 (porteur, option B) : l'éditeur affiché est « L'équipe Repère », de la même façon dans les deux textes ;
     la phrase légale (personne physique, identité confiée à l'hébergeur, LCEN) reste : c'est elle qui rend l'anonymat légal. */
  for (const cle of ["L'équipe Repère", "personne physique, qui a communiqué son identité à l'hébergeur", "à titre non professionnel", "repere0@protonmail.com", "Netlify, Inc.", "101 2nd Street", "Cloudflare, Inc.", "AGPL-3.0", "Wikimedia Commons"]) {
    assert.ok(doc.includes(cle), `docs/mentions-legales.md ne contient pas « ${cle} »`);
    assert.ok(ecran.includes(cle), `mentions-legales.tsx ne contient pas « ${cle} »`);
  }
  /* 23/11/2026 (porteur) : Vercel ne sert plus rien ; le citer comme hébergeur serait faux. */
  assert.ok(!doc.includes("Vercel Inc."), "docs/mentions-legales.md cite encore Vercel comme hébergeur");
  /* Option B (28/11/2026) : aucun nom de personne dans les mentions. */
  assert.ok(!doc.includes("Pinard") && !ecran.includes("Pinard"), "les mentions légales nomment une personne : décision du 28/11, « L'équipe Repère » seulement");
  assert.ok(!ecran.includes("Vercel Inc."), "mentions-legales.tsx cite encore Vercel comme hébergeur");
  /* Step Up (25/11/2026) : la roue (ui/reglages.tsx) ouvre l'écran Réglages (app/reglages.tsx), qui porte les liens. */
  assert.ok(fs.readFileSync(path.join(MOBILE, "src", "ui", "reglages.tsx"), "utf8").includes('"/reglages"'), "la roue n'ouvre plus l'écran Réglages");
  const reglages = fs.readFileSync(path.join(MOBILE, "src", "app", "reglages.tsx"), "utf8");
  assert.ok(reglages.includes('"/mentions-legales"'), "les réglages ne mènent pas aux mentions légales");
});

test("la politique de confidentialité ne dit plus qu'aucune photo d'élu n'est publiée (D27, ADR 0004)", () => {
  for (const f of [path.join(DOCS, "privacy-policy.md"), path.join(MOBILE, "src", "app", "confidentialite.tsx")]) {
    const t = fs.readFileSync(f, "utf8");
    assert.doesNotMatch(t, /ne publie ni photo/, f);
    assert.match(t, /Wikimedia Commons/, f);
  }
});

test("les documents de soumission ne contiennent pas de remplissage", () => {
  for (const nom of ["privacy-policy.md", "app-store-metadata.md", "mentions-legales.md"]) {
    const t = fs.readFileSync(path.join(DOCS, nom), "utf8");
    assert.doesNotMatch(t, /lorem ipsum|\bTODO\b|\bXXX\b/i, nom);
    assert.doesNotMatch(t, /\u2019/, nom);
  }
});

test("l'entrée d'écran dure entre 100 et 300 ms (règle des animations)", () => {
  /* 26/12/2026 : la durée est dans theme.ts (DUREE.entree) ; l'écran doit bien s'en servir. */
  assert.match(fs.readFileSync(path.join(MOBILE, "src", "ui", "entree.tsx"), "utf8"), /duree = DUREE\.entree/, "entree.tsx ne lit plus DUREE.entree");
  const m = /DUREE = \{[^}]*entree:\s*(\d+)/.exec(fs.readFileSync(path.join(MOBILE, "src", "lib", "theme.ts"), "utf8"));
  assert.ok(m, "durée d'entrée absente de src/lib/theme.ts");
  const ms = Number(m[1]);
  assert.ok(ms <= 300, `durée ${ms} ms : plus de 300 ms`);
  assert.ok(ms >= 100, `durée ${ms} ms : moins de 100 ms`);
});

/* ZERO EMOJI (05/11/2026) : les icones sont des Ionicons (@expo/vector-icons). Les signes de
   texte (coche, croix, fleche) restent permis : ils n'ont pas de presentation emoji par defaut. */
test("aucun emoji dans le code de l'application", () => {
  /* 27/11/2026 : l'ancienne liste de plages laissait passer ✨ (U+2728, Dingbats) et ⭐ (U+2B50). Desormais tout
     pictogramme Unicode (Extended_Pictographic) est refuse, sauf les fleches (U+2190-21FF, dont ↗ utilise 12 fois)
     et © ® ™, signes de texte. Le bouton « Expliquer simplement » dessine son etincelle avec Ionicons. */
  const EMOJI = /(?![\u{2190}-\u{21FF}\u{00A9}\u{00AE}\u{2122}])[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}]/u;
  const fautifs = fichiers(path.join(MOBILE, "src"), [".ts", ".tsx"]).flatMap(f =>
    fs.readFileSync(f, "utf8").split("\n").map((l, i) => (EMOJI.test(l) ? `${path.relative(MOBILE, f)}:${i + 1}` : null)).filter(Boolean));
  assert.deepEqual(fautifs, [], "emoji(s) trouvé(s) : " + fautifs.join(", "));
});

/* PAS DE PLAFOND DE TAILLE DE TEXTE (05/11/2026, D-5) : le Dynamic Type d'iOS et le reglage
   « Confort de lecture » doivent agrandir tout le texte. Exceptions : le libelle des onglets,
   borne pour que la barre basse reste utilisable (onglets/_layout.tsx) ; et, depuis l'ADR 0019
   (porteur, 08/12/2026, Martine), les grands titres de l'accueil et le bouton « Commencer », par
   les deux plafonds nommes PLAFOND_TEXTE, dans bienvenue.tsx et app/index.tsx seulement. */
export function plafondsInterdits(source, fichier) {
  if (/adjustsFontSizeToFit/.test(source)) return ["adjustsFontSizeToFit"];
  const permis = /(^|[\\/])(bienvenue\.tsx|app[\\/]index\.tsx)$/.test(fichier);
  return [...source.matchAll(/maxFontSizeMultiplier=\{([^}]*)\}/g)].map(m => m[1])
    .filter(v => !(permis && /^PLAFOND_TEXTE\.(grandTitre|actionCritique)$/.test(v)));
}
test("aucun plafond de taille de texte hors des libelles d'onglets et des deux plafonds de l'ADR 0019", () => {
  const fautifs = fichiers(path.join(MOBILE, "src"), [".tsx"])
    .filter(f => !f.endsWith(path.join("(onglets)", "_layout.tsx")))
    .filter(f => plafondsInterdits(fs.readFileSync(f, "utf8"), f).length)
    .map(f => path.relative(MOBILE, f));
  assert.deepEqual(fautifs, [], "plafond trouvé : " + fautifs.join(", "));
});
test("la garde des plafonds attrape un plafond interdit (preuve)", () => {
  assert.deepEqual(plafondsInterdits('<Text maxFontSizeMultiplier={1.2}>', "src/ui/carte.tsx"), ["1.2"]);
  assert.deepEqual(plafondsInterdits('<Text maxFontSizeMultiplier={PLAFOND_TEXTE.grandTitre}>', "src/ui/carte.tsx"), ["PLAFOND_TEXTE.grandTitre"], "hors des deux fichiers permis");
  assert.deepEqual(plafondsInterdits('<Text maxFontSizeMultiplier={3}>', "src/ui/bienvenue.tsx"), ["3"], "un nombre nu, même dans un fichier permis");
  assert.deepEqual(plafondsInterdits('<Text maxFontSizeMultiplier={PLAFOND_TEXTE.grandTitre}>', "src/ui/bienvenue.tsx"), []);
  assert.deepEqual(plafondsInterdits('<Text adjustsFontSizeToFit>', "src/ui/bienvenue.tsx"), ["adjustsFontSizeToFit"]);
});

/* SIGNALER UNE ERREUR (05/11/2026) : chaque fiche porte le lien en bas de page. */
test("chaque fiche porte « Signaler une erreur »", () => {
  const FICHES = ["(onglets)/chez-vous.tsx", "(onglets)/qui-decide.tsx", "../ui/ecran-argent.tsx", "vote.tsx", "elu.tsx"];
  const manquantes = FICHES.filter(f => !/<SignalerErreur\b/.test(fs.readFileSync(path.join(MOBILE, "src", "app", f), "utf8")));
  assert.deepEqual(manquantes, [], "fiche(s) sans signalement : " + manquantes.join(", "));
});

/* POIDS DU PREMIER CHARGEMENT (17/11/2026, sprint « stores »). Importer « @expo/vector-icons » par sa racine embarque
   les tables de TOUTES les familles d'icônes (MaterialCommunityIcons 186 Ko, FontAwesome6 47 Ko…) alors que
   l'application n'utilise qu'Ionicons. Mesuré : le paquet commun passe de 787 à 360 Ko (236 à 103 Ko compressés). */
test("les icônes s'importent par leur famille, jamais par la racine de @expo/vector-icons", () => {
  const racine = [];
  const parcourir = d => { for (const n of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, n.name);
    if (n.isDirectory()) parcourir(f);
    else if (/\.tsx?$/.test(n.name) && /from "@expo\/vector-icons"/.test(fs.readFileSync(f, "utf8"))) racine.push(path.relative(MOBILE, f));
  } };
  parcourir(path.join(MOBILE, "src"));
  assert.deepEqual(racine, [], "import par la racine : " + racine.join(", "));
});
