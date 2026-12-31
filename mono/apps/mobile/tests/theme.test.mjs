/* THEME — CONTROLES DETERMINISTES, SANS APPAREIL — 29/10/2026.
 *
 * Ce fichier mesure ce qu'on peut mesurer sans écran : contrastes WCAG,
 * amplitude RGB (invariant 7), valeurs claires inchangées, feuilles de style de
 * module passées par feuille(), couleurs littérales hors du thème, thème du
 * système branché à la racine. Il ne prouve PAS l'aspect visuel : cela reste à
 * vérifier sur appareil (voir AUDIT_THEMES_ACCESSIBILITE.md).
 *
 * Le test importe palette.ts directement (Node 22 exécute le TypeScript sans
 * compilation) : il mesure les vraies valeurs, pas une copie. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ECHELONS } from "@repere/data-utils";
import { ACCENT_INTERFACE_PAR_MODE, ACCENT_BUREAU_CLAIR, BOUTON_ACTION_PAR_MODE, NEUTRES_BUREAU_CLAIR, NEUTRES_PAR_MODE, TEINTES_PAR_MODE, ECHELONS_PAR_MODE, OMBRE_PAR_MODE, TRAIT_FORT, COULEURS_VOTE, COULEURS_VOTE_DALTONIEN, ACCENTS_PAR_MODE, JAUGE_BUDGET_PAR_MODE } from "../src/lib/palette.ts";

const RACINE = path.resolve(import.meta.dirname, "..");
const SRC = path.join(RACINE, "src");

/* ---- mesures WCAG ----------------------------------------------------- */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function luminance(h) {
  const c = hex(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contraste(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
const amplitude = h => { const c = hex(h); return Math.max(...c) - Math.min(...c); };

/* ---- 1. valeurs claires : inchangees par rapport a main -------------- */
test("theme — le clair garde les valeurs de l'application (aucune régression de la version claire)", () => {
  const n = NEUTRES_PAR_MODE.clair;
  assert.deepEqual(
    { sol: n.sol, carte: n.carte, encre: n.encre, sourd: n.sourd, trait: n.trait, voile: n.voile, lien: n.lien },
    /* Refonte premium (porteur, 25/11/2026) : gris froids doux, page gris pâle, cartes blanches. */
    /* Neutralité (porteur, 28/11/2026) : famille Zinc, aucun gris bleuté. */
    { sol: "#FAFAFA", carte: "#FFFFFF", encre: "#18181B", sourd: "#52525B", trait: "#E4E4E7", voile: "#F4F4F5", lien: "#18181B" },
  );
  /* 09/12/2026 (ADR 0020) : teintes de la commune, de l'interco et de la région recalculées sur les teintes bijou. */
  assert.deepEqual(TEINTES_PAR_MODE.clair, {
    ville: "#E0E1E8", agglo: "#D6E7EC", dept: "#f7ece4", region: "#EED9EC", france: "#ecebe8",
  });
  assert.deepEqual(ECHELONS_PAR_MODE.clair, { ...ECHELONS }, "le clair garde les cinq couleurs d'echelon, France comprise");
  assert.equal(OMBRE_PAR_MODE.clair.shadowColor, "#18181B");
});

/* ---- 2. contrastes du texte, dans les deux modes -------------------- */
const PAIRES_TEXTE = [["encre", "sol"], ["encre", "carte"], ["encre", "voile"], ["sourd", "sol"], ["sourd", "carte"], ["sourd", "voile"], ["lien", "carte"]];
/* Aucune exception de texte : une valeur exceptionnelle se déclare ici, mesurée, et le test
   oblige à la relire si elle bouge. */
const EXCEPTIONS_TEXTE = {};
for (const m of ["clair", "sombre"]) {
  test(`theme ${m} — tout texte tient 4,5:1 WCAG AA sur son fond`, () => {
    const n = NEUTRES_PAR_MODE[m];
    const echecs = PAIRES_TEXTE
      .map(([t, f]) => ({ paire: `${t} sur ${f}`, ratio: contraste(n[t], n[f]) }))
      .filter(x => x.ratio < 4.5)
      .filter(x => {
        const e = EXCEPTIONS_TEXTE[`${m}:${x.paire}`];
        if (e === undefined) return true;
        assert.equal(x.ratio.toFixed(2), e.toFixed(2), `exception ${m}:${x.paire} a change : relire la decision`);
        return false;
      })
      .map(x => `${x.paire} = ${x.ratio.toFixed(2)}`);
    assert.deepEqual(echecs, [], `contrastes insuffisants (${m}) : ${echecs.join(" | ")}`);
  });
  test(`theme ${m} — le texte encre tient 4,5:1 sur chaque teinte d'echelon`, () => {
    const n = NEUTRES_PAR_MODE[m];
    const echecs = Object.entries(TEINTES_PAR_MODE[m])
      .map(([k, t]) => ({ k, ratio: contraste(n.encre, t) }))
      .filter(x => x.ratio < 4.5)
      .map(x => `${x.k} = ${x.ratio.toFixed(2)}`);
    assert.deepEqual(echecs, [], `teintes illisibles (${m}) : ${echecs.join(" | ")}`);
  });
}

/* ---- 3. elements non textuels (points, traits, barres) : 3:1 --------- */
/* Exception levée le 09/12/2026 (ADR 0020, teintes bijou) : la région, violette, tombait à 2,49:1 sur la carte sombre ;
   la prune y tient 3,28:1. Plus aucune exception : chaque échelon atteint 3:1 dans les deux thèmes. */
const EXCEPTIONS_NON_TEXTE = {};
for (const m of ["clair", "sombre"]) {
  test(`theme ${m} — chaque echelon atteint 3:1 sur la carte, exception documentee exceptee`, () => {
    const carte = NEUTRES_PAR_MODE[m].carte;
    const echecs = [];
    for (const [k, c] of Object.entries(ECHELONS_PAR_MODE[m])) {
      const r = contraste(c, carte);
      const cle = `${m}:${k}`;
      if (r < 3) {
        if (EXCEPTIONS_NON_TEXTE[cle] === undefined) echecs.push(`${k} = ${r.toFixed(2)}`);
        else assert.equal(r.toFixed(2), EXCEPTIONS_NON_TEXTE[cle].toFixed(2), `exception ${cle} a change : relire la decision`);
      }
    }
    assert.deepEqual(echecs, [], `echelons sous 3:1 (${m}) : ${echecs.join(" | ")}`);
  });
}

/* ---- 4. invariant 7 : neutres et teintes sous l'amplitude 24 --------- */
/* Amendement du porteur (09/11/2026, « tout Stitch ») : l'ardoise et le pétrole (clair), l'ardoise
   et l'or mat (sombre) sont admis, ces valeurs exactement et rien d'autre. */
const NEUTRES_STITCH = {
  clair: { encre: "#" + "0F172A", sourd: "#" + "475569", lien: "#" + "0F172A" },
  sombre: {},
};
for (const m of ["clair", "sombre"]) {
  test(`theme ${m} — neutres et teintes restent sous l'amplitude RGB 24 (invariant 7)`, () => {
    const fautes = [
      ...Object.entries(NEUTRES_PAR_MODE[m]).filter(([k, v]) => amplitude(v) > 24 && NEUTRES_STITCH[m][k] !== v).map(([k, v]) => `${k} ${v}`),
      ...Object.entries(TEINTES_PAR_MODE[m]).filter(([k, v]) => k !== "france" && amplitude(v) > 24).map(([k, v]) => `teinte ${k} ${v}`),
    ];
    assert.deepEqual(fautes, [], `amplitude > 24 (${m}) : ${fautes.join(" | ")}`);
  });
}

/* ---- 5. les neutres restent des gris. Depuis D24 (30/10/2026, ADR 0003), les couleurs
   de vote vivent a part, dans COULEURS_VOTE (palette.ts), controlees par invariants.test.mjs. */
test("theme — encre, sourd et trait restent des neutres, ardoises Stitch exceptees (09/11/2026)", () => {
  for (const m of ["clair", "sombre"]) {
    const n = NEUTRES_PAR_MODE[m];
    for (const c of [n.encre, n.sourd, n.trait].filter(c => !Object.values(NEUTRES_STITCH[m]).includes(c))) {
      const { r, g, b } = { r: hex(c)[0], g: hex(c)[1], b: hex(c)[2] };
      assert.ok(Math.max(r, g, b) - Math.min(r, g, b) <= 24, `${c} n'est pas un neutre (${m})`);
    }
  }
});

/* ---- 6. statique : feuilles de module et couleurs litterales ---------- */
function fichiers(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? fichiers(p) : (/\.tsx?$/.test(e.name) ? [p] : []);
  });
}
const lire = f => fs.readFileSync(f, "utf8");
const sansCommentaires = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");

test("theme — aucune feuille de style de module ne fige une couleur au chargement", () => {
  const fautes = [];
  for (const f of fichiers(SRC)) {
    const s = sansCommentaires(lire(f));
    if (/^const \w+ = StyleSheet\.create\(/m.test(s)) fautes.push(path.relative(RACINE, f));
  }
  assert.deepEqual(fautes, [], "feuilles figees (utiliser feuille(() => StyleSheet.create(...))) : " + fautes.join(", "));
});

test("theme — aucune couleur litterale hors du systeme de theme", () => {
  const exclus = new Set([path.join(SRC, "lib", "palette.ts"), path.join(SRC, "lib", "theme.ts")]);
  const fautes = [];
  for (const f of fichiers(SRC)) {
    if (exclus.has(f)) continue;
    const s = sansCommentaires(lire(f));
    const m = s.match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|rgba?\(/g);
    if (m) fautes.push(`${path.relative(RACINE, f)} : ${m.join(", ")}`);
  }
  assert.deepEqual(fautes, [], "couleurs en dur : " + fautes.join(" | "));
});

test("theme — la racine suit le theme du systeme et adapte la barre d'etat", () => {
  const racine = lire(path.join(SRC, "app", "_layout.tsx"));
  assert.match(racine, /useModeSysteme\(\)/, "la racine doit lire le theme du systeme");
  assert.match(racine, /style=\{mode === "sombre" \? "light" : "dark"\}/, "barre d'etat claire en sombre");
  const app = JSON.parse(lire(path.join(RACINE, "app.json")));
  assert.equal(app.expo.userInterfaceStyle, "automatic", "app.json doit suivre le systeme, pas forcer le clair");
});

/* Invariant 2 : une seule clé locale (repere.departement), lue et écrite par un
   seul module, memoire.ts. Le thème suit le système : il n'a donc aucune clé. */
test("theme — aucune clé de stockage pour le thème ; seul memoire.ts touche au stockage (invariant 2)", () => {
  const fautes = [];
  for (const f of fichiers(SRC)) {
    const s = sansCommentaires(lire(f));
    if (/repere\.theme|theme[A-Za-z]*Cle|CLE_THEME/i.test(s)) fautes.push(`cle de theme dans ${path.relative(RACINE, f)}`);
    const memoire = path.basename(f) === "memoire.ts";
    if (!memoire && /AsyncStorage|localStorage|SecureStore|SQLite/.test(s)) fautes.push(`stockage hors memoire.ts : ${path.relative(RACINE, f)}`);
  }
  assert.deepEqual(fautes, []);
});

/* Un champ de saisie sans couleur de texte prend le noir du système : illisible
   en thème sombre. Chaque champ doit porter `color:` dans son style, ou un style
   nommé qui le porte. */
test("theme — chaque champ de saisie fixe sa couleur de texte (lisible dans les deux thèmes)", () => {
  const fautes = [];
  for (const f of fichiers(SRC)) {
    const s = sansCommentaires(lire(f));
    for (const m of s.matchAll(/<TextInput\b[\s\S]*?\/>/g)) {
      const bloc = m[0];
      const nom = (bloc.match(/style=\{s\.(\w+)\}/) || [])[1];
      let porte = /color:/.test(bloc);
      if (!porte && nom) {
        const def = s.match(new RegExp(`\\b${nom}:\\s*\\{([^}]*)\\}`));
        porte = !!def && /\bcolor:/.test(def[1]);
      }
      if (!porte) fautes.push(`${path.relative(RACINE, f)} : ${bloc.slice(0, 60).replace(/\s+/g, " ")}`);
    }
  }
  assert.deepEqual(fautes, [], "champs sans couleur de texte : " + fautes.join(" | "));
});

test("theme — les cartes de partage ont une palette fixe, sombre (D5), indépendante du thème du téléphone", () => {
  /* Hotfix partage (03/12/2026) : les cartes vivent dans ui/partage/variantes (CartePartage) ; la page « Partager ce
     vote » n'en dessine plus elle-même. Chaque modèle lit NEUTRES_CARTE (palette.ts), jamais le thème courant. */
  const dir = path.join(SRC, "ui", "partage", "variantes");
  for (const f of fs.readdirSync(dir)) {
    const s = lire(path.join(dir, f));
    assert.equal((s.match(/couleurs\./g) || []).length, 0, `${f} lit encore le thème courant`);
    assert.match(s, /NEUTRES_CARTE/, `${f} doit lire NEUTRES_CARTE (palette.ts)`);
  }
  assert.match(lire(path.join(SRC, "ui", "partage", "carte-story.tsx")), /<Logo size=\{26\} c=\{P\} \/>/, "le logo des cartes prend la palette de carte (26 px depuis le 23/12/2026)");
});

/* userInterfaceStyle « automatic » n'agit sur Android qu'avec expo-system-ui
   (avertissement de `expo prebuild`, 29/10/2026). La dépendance doit être déclarée. */
test("theme — userInterfaceStyle exige expo-system-ui, et la dépendance est déclarée", () => {
  const appJson = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "..", "app.json"), "utf8"));
  const pkg = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "..", "package.json"), "utf8"));
  if (appJson.expo && appJson.expo.userInterfaceStyle) {
    assert.ok(pkg.dependencies && pkg.dependencies["expo-system-ui"],
      "userInterfaceStyle est défini sans expo-system-ui : le thème ne suit pas le système sur Android");
  }
});

/* LOGO DE REPERE (29/10/2026). L'icone iOS doit etre carree, 1024 px, sans
   transparence ; le fond du demarrage et de l'icone adaptative Android suit la
   tuile du logo, et non l'ancien bleu-vert de la commune (retiré le 01/12/2026), qui jurait avec lui.
   Le logo est plein cadre (aucune tuile arrondie intégrée : iOS applique seul son masque). */
test("logo — icone iOS carree 1024 px sans transparence ; fonds du demarrage et Android = tuile du logo", () => {
  const app = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "..", "app.json"), "utf8")).expo;
  const tuile = "#F7F7F9";
  /* V34 (ordre du CEO) : le démarrage passe en sombre, #161513, avec le repère en #F3F0EA
     (BLOCAGES 36). La tuile de l'icône iOS et l'icône adaptative Android restent claires. */
  assert.equal(app.splash.backgroundColor, "#09090B", "fond du demarrage : sol sombre Zinc-950 (neutralité, 28/11/2026)");
  assert.equal(app.android.adaptiveIcon.backgroundColor, tuile, "fond adaptatif Android : tuile du logo");
  const png = fs.readFileSync(path.join(import.meta.dirname, "..", "assets", "icon.png"));
  assert.equal(png.readUInt32BE(16), 1024, "largeur de l'icone");
  assert.equal(png.readUInt32BE(20), 1024, "hauteur de l'icone");
  assert.notEqual(png[25], 4, "icone iOS : canal alpha interdit (type de couleur RGBA)");
  assert.notEqual(png[25], 6, "icone iOS : canal alpha interdit (type de couleur RGBA)");
});

/* ---- A2 (30/10/2026) : couleurs de vote conformes WCAG AA --------------------------
   Les barres et signes de vote sont poses sur les cartes. Carte claire : 4,5:1 au moins
   (seuil AA du texte, plus exigeant que les 3:1 des elements graphiques). Carte sombre :
   3:1 au moins (WCAG 1.4.11) ; ces couleurs n'y servent jamais pour du texte. */
test("theme — couleurs de vote : 4,5:1 sur la carte claire, 3:1 sur la carte sombre (A2)", () => {
  const lum = h => { const c = hex(h).map(v => v / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const r = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const fautes = [];
  /* Couleurs Stitch (09/11/2026, porteur, « tout Stitch ») : sous les seuils, MESURÉES et figées.
     Elles ne servent qu'à remplir des barres et des pastilles ; le vote est écrit dans l'encre.
     La variante daltonienne, elle, garde les seuils A2. */
  /* 25/11/2026 (refonte premium, carte sombre #171D26) : le sombre gagne un peu partout (pour 5,68, contre 2,69, abstention 6,60). */
  /* 28/11/2026 (neutralité, carte sombre Zinc-900 #18181B) : le sombre gagne encore (pour 5,94, contre 2,82, abstention 6,91). */
  const MESURES_STITCH = { votePour: [2.98, 5.94], voteContre: [6.29, 2.82], voteAbstention: [2.56, 6.91] };
  for (const [nom, c] of Object.entries(COULEURS_VOTE)) {
    const clair = r(c, NEUTRES_PAR_MODE.clair.carte), sombre = r(c, NEUTRES_PAR_MODE.sombre.carte);
    assert.deepEqual([clair.toFixed(2), sombre.toFixed(2)], MESURES_STITCH[nom].map(x => x.toFixed(2)), `contraste de ${nom} a change : relire la decision du 09/11/2026`);
  }
  for (const [nom, c] of Object.entries(COULEURS_VOTE_DALTONIEN).map(([n, v]) => ["daltonien " + n, v])) {
    const clair = r(c, NEUTRES_PAR_MODE.clair.carte), sombre = r(c, NEUTRES_PAR_MODE.sombre.carte);
    if (clair < 4.5) fautes.push(`${nom} ${c} sur carte claire : ${clair.toFixed(2)}:1`);
    if (sombre < 3) fautes.push(`${nom} ${c} sur carte sombre : ${sombre.toFixed(2)}:1`);
  }
  assert.deepEqual(fautes, [], fautes.join(" | "));
});

/* ---- Décision du porteur (09/11/2026, PR #181) : les couleurs de vote ne portent JAMAIS de
   texte. Elles remplissent des barres, des pastilles et des fonds de badge ; le mot et le nombre
   restent dans l'encre ou le gris (texteSur sur un fond de vote). Garde statique : aucune
   propriété `color:` ne lit une couleur de vote. Vue rouge le 09/11/2026 en posant
   `color: COULEUR[x]` dans un écran. */
test("votes — aucune couleur de vote n'est employée comme couleur de texte", () => {
  const VOTE = /\bcolor:\s*(?:COULEUR_VOTE|COULEURS_VOTE|COULEUR|C)\s*[.[]/;
  const fautes = [];
  for (const f of fichiers(SRC)) {
    const lignes = fs.readFileSync(f, "utf8").split("\n");
    lignes.forEach((l, i) => { if (VOTE.test(l)) fautes.push(`${path.relative(RACINE, f)}:${i + 1}`); });
  }
  assert.deepEqual(fautes, [], `couleur de vote en texte : ${fautes.join(", ")}`);
});

/* ---- Décision du porteur (09/11/2026) : aucun texte souligné dans l'application. Un lien se
   reconnaît à sa forme (carte, pastille, chevron, icône), pas au soulignement.
   REMPLACÉE en partie (porteur, 10/12/2026, docs/DESIGN.md § 3.2) : le lien textuel, retiré de l'ambre, est souligné.
   Le soulignement n'existe qu'à un endroit, le style TYPO.lien de lib/theme.ts ; nulle part ailleurs. */
test("liens — le soulignement n'existe que dans TYPO.lien", () => {
  const fautes = [];
  for (const f of fichiers(SRC)) {
    fs.readFileSync(f, "utf8").split("\n").forEach((l, i) => { if (/textDecorationLine\s*:/.test(l) && /underline/.test(l) && !/^\s*lien: \{/.test(l)) fautes.push(`${path.relative(RACINE, f)}:${i + 1}`); });
  }
  assert.deepEqual(fautes, [], `texte souligné hors de TYPO.lien : ${fautes.join(", ")}`);
});

/* ---- Fixtures fictives (09/11/2026) : elles vivent dans mono/tests/fixtures, jamais dans mono/data
   (ce que l'application publie). Aucun fichier publié ne porte « fictif: true ». */
test("fixtures — aucune donnée fictive dans les données publiées", () => {
  const DATA = path.resolve(RACINE, "../../data");
  const fautes = [];
  const marche = d => { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) marche(p); else if (e.name.endsWith(".json") && /"fictif"\s*:\s*true/.test(fs.readFileSync(p, "utf8"))) fautes.push(path.relative(DATA, p));
  } };
  marche(DATA);
  assert.deepEqual(fautes, [], `données fictives publiées : ${fautes.join(", ")}`);
});

/* ---- UN SEUL AVATAR (porteur, 09/11/2026) : tout avatar passe par ui/avatar.tsx, et aucun écran ne
   lui impose une couleur (« fond ») ni une variante (« doux ») : la règle est dans teinteAvatar. */
test("avatar — un seul composant, aucune couleur ni variante imposée par un écran", () => {
  const fautes = [];
  for (const f of fichiers(SRC)) {
    const s = fs.readFileSync(f, "utf8");
    for (const m of s.matchAll(/<Avatar(?:Elu)?\b[^>]*>/g)) if (/\b(fond|doux|couleur)=/.test(m[0]) || /\bdoux\b/.test(m[0])) fautes.push(`${path.relative(RACINE, f)} : ${m[0].slice(0, 60)}`);
    if (!/ui[\\/]avatar\.tsx$/.test(f) && /borderRadius:\s*taille\s*\/\s*2/.test(s)) fautes.push(`${path.relative(RACINE, f)} : un rond d'avatar hors de ui/avatar.tsx`);
  }
  assert.deepEqual(fautes, [], fautes.join(" | "));
});

/* ---- UNE PHOTO, SON CRÉDIT SUR LE MÊME ÉCRAN (porteur, 09/11/2026 ; D27, CC BY-SA). Tout fichier qui
   affiche une photo d'élu (AvatarElu, ou Avatar avec « photo= ») affiche aussi son crédit
   (CreditPhotoElu ou CreditPhoto). Seule exception écrite : la longue liste « Élus », qui annonce
   en pied que l'auteur et la licence sont sur la fiche de chaque élu, à un geste. */
test("photos — tout écran qui montre une photo d'élu en montre le crédit", () => {
  const fautes = [];
  for (const f of fichiers(SRC)) {
    const rel = path.relative(RACINE, f).split(path.sep).join("/");
    if (rel === "src/ui/avatar.tsx") continue;
    const s = fs.readFileSync(f, "utf8");
    if (!/<AvatarElu\b|<Avatar\b[^>]*\bphoto=/.test(s)) continue;
    if (rel === "src/app/elus.tsx") {
      if (!/L'auteur et la licence de chaque photo sont sur la fiche/.test(s)) fautes.push(rel + " : la liste n'annonce plus où est le crédit");
      continue;
    }
    if (!/<CreditPhotoElu\b|<CreditPhoto\b|<CreditDe\b/.test(s)) fautes.push(rel + " : photo sans crédit");
  }
  assert.deepEqual(fautes, [], fautes.join(" | "));
});

/* ---- 12/11/2026 : les douze couleurs de groupes restent douze teintes distinctes ---- */
test("groupes — aucune paire de couleurs trop proche (distance RVB >= 60), sinon l'hémicycle devrait cerner un groupe", async () => {
  const { COULEURS_GROUPES } = await import("../src/lib/palette.ts");
  const rvb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const noms = Object.keys(COULEURS_GROUPES);
  /* 28/11/2026 (porteur, hotfix H5, ADR 0001 amendé) : treize teintes, UDR a la sienne. */
  assert.equal(noms.length, 13);
  for (let i = 0; i < noms.length; i++) for (let j = i + 1; j < noms.length; j++) {
    const a = rvb(COULEURS_GROUPES[noms[i]]), b = rvb(COULEURS_GROUPES[noms[j]]);
    const d = Math.hypot(...a.map((v, k) => v - b[k]));
    assert.ok(d >= 60, `${noms[i]} et ${noms[j]} sont trop proches (${d.toFixed(0)})`);
  }
});

/* ---- 28/11/2026 (porteur, hotfix H5) : les sigles de la 17e législature ont leur couleur ---- */
test("groupes — EcoS, Dem, DR et UDR ont chacun une couleur, distincte, jamais le gris « Inconnu »", async () => {
  const { couleurDuGroupe, COULEURS_GROUPES } = await import("../src/lib/palette.ts");
  const vus = ["EcoS", "Dem", "DR", "UDR"].map(s => couleurDuGroupe(s));
  for (const c of vus) assert.notEqual(c, COULEURS_GROUPES.Inconnu);
  assert.equal(new Set(vus).size, 4, "quatre couleurs distinctes : " + vus.join(" "));
  assert.equal(couleurDuGroupe("DR"), COULEURS_GROUPES.LR, "DR est la famille LR (même couleur, décision du 20/10)");
  assert.equal(couleurDuGroupe("EcoS"), COULEURS_GROUPES["LÉ"], "EcoS est la famille écologiste (vert, décision du 13/10)");
  assert.equal(couleurDuGroupe("Dem"), COULEURS_GROUPES.DEM, "Dem est la famille centre (orange, décision du 20/10)");
  assert.equal(couleurDuGroupe("Sigle inventé"), COULEURS_GROUPES.Inconnu, "un sigle inconnu reste gris, rien n'est deviné");
});

/* NEUTRALITÉ (porteur, 28/11/2026) : « zéro bleu dans l'interface générale ». Le graphite #0D1117 / #171D26 se lisait
   « bleu foncé ». Garde : dans chaque neutre et chaque accent d'interface, le canal bleu ne dépasse pas le rouge de plus
   de 9 (Zinc #A1A1AA : 9 ; l'ancienne carte #171D26 : 15). Les couleurs de vote, d'échelon et de groupe ne sont pas des
   neutres : elles codent une donnée (invariant 7) et restent hors de cette garde. */
test("neutralité — aucun neutre ni accent d'interface ne tire vers le bleu (28/11/2026)", () => {
  const fautes = [];
  for (const m of ["clair", "sombre"]) {
    for (const [k, v] of [...Object.entries(NEUTRES_PAR_MODE[m]), ...Object.entries(ACCENTS_PAR_MODE[m])]) {
      const [r, , b] = hex(v);
      if (b - r > 9) fautes.push(`${m}.${k} ${v} (bleu +${b - r})`);
    }
  }
  assert.deepEqual(fautes, [], fautes.join(" | "));
});

/* JAUGE DU BUDGET EN SOMBRE (porteur, 28/11/2026, ADR 0015) : l'indigo 818CF8 des investissements était le bleu le plus
   visible de l'application. Remplacé par un gris neutre. Garde : il ne tire pas vers le bleu, il se voit sur la carte
   (3:1, WCAG 1.4.11) et il se distingue du segment « autres » (3:1), la légende écrite portant toujours le sens. */
test("jauge du budget (sombre) — investissements en gris neutre, visible et distinct des autres segments (ADR 0015)", () => {
  const lum = h => { const c = hex(h).map(v => v / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const r = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const j = JAUGE_BUDGET_PAR_MODE.sombre, carte = NEUTRES_PAR_MODE.sombre.carte;
  const [rr, , bb] = hex(j.investissement);
  assert.ok(bb - rr <= 9, `investissements ${j.investissement} tire vers le bleu (+${bb - rr})`);
  assert.ok(r(j.investissement, carte) >= 3, `investissements sur la carte : ${r(j.investissement, carte).toFixed(2)}:1`);
  assert.ok(r(j.investissement, j.autres) >= 3, `investissements contre autres : ${r(j.investissement, j.autres).toFixed(2)}:1`);
  /* 28/11/2026, 19 h 14 (porteur) : « autres » perd aussi son ardoise bleutée (ADR 0015 complété). */
  const [ra, , ba] = hex(j.autres);
  assert.ok(ba - ra <= 9, `autres ${j.autres} tire vers le bleu (+${ba - ra})`);
  assert.ok(r(j.autres, carte) >= 3, `autres sur la carte : ${r(j.autres, carte).toFixed(2)}:1`);
});

/* Logo (porteur, 08/12/2026, remplace l'anneau gris du 03/12) : « currentColor », une seule couleur pour le contour,
   l'anneau et le point — celle du texte autour, l'encre du thème actif à défaut. Plus aucun gris propre au logo. */
test("logo — une seule couleur, celle du texte (currentColor)", () => {
  const logo = fs.readFileSync(path.join(import.meta.dirname, "../src/ui/logo.tsx"), "utf8");
  assert.match(logo, /const encre = couleur \?\? c\?\.encre \?\? .*couleurs\.encre\);/, "le logo prend la couleur passée, sinon l'encre du thème");
  assert.doesNotMatch(logo, /anneauLogo|ANNEAU_LOGO|t\.sourd|couleurs\.sourd/, "aucun gris propre au logo");
  assert.equal((logo.match(/borderColor: encre|backgroundColor: encre/g) || []).length, 3, "contour, anneau et point : la même couleur");
});

/* LE CLAIR DE L'ORDINATEUR (porteur, 08/12/2026) : les valeurs demandées, et les contrastes qu'elles doivent tenir. */
test("clair ordinateur — fond #FFFFFF, carte #F4F4F5, filet #E4E4E7, texte #000000, liens noirs, boutons #18181B", () => {
  assert.equal(NEUTRES_BUREAU_CLAIR.sol, "#FFFFFF");
  assert.equal(NEUTRES_BUREAU_CLAIR.carte, "#F4F4F5");
  assert.equal(NEUTRES_BUREAU_CLAIR.trait, "#E4E4E7");
  assert.equal(NEUTRES_BUREAU_CLAIR.encre, "#000000");
  assert.equal(ACCENT_BUREAU_CLAIR, "#000000");
  assert.equal(BOUTON_ACTION_PAR_MODE.clair.fond, "#18181B");
  for (const fond of [NEUTRES_BUREAU_CLAIR.sol, NEUTRES_BUREAU_CLAIR.carte]) {
    assert.ok(contraste(NEUTRES_BUREAU_CLAIR.encre, fond) >= 4.5, `encre sur ${fond}`);
    assert.ok(contraste(NEUTRES_BUREAU_CLAIR.sourd, fond) >= 4.5, `sourd sur ${fond} : ${contraste(NEUTRES_BUREAU_CLAIR.sourd, fond).toFixed(2)}:1`);
    assert.ok(contraste(BOUTON_ACTION_PAR_MODE.clair.fond, fond) >= 3, `bouton contre ${fond}`);
  }
  for (const m of ["clair", "sombre"]) assert.ok(contraste(BOUTON_ACTION_PAR_MODE[m].texte, BOUTON_ACTION_PAR_MODE[m].fond) >= 4.5, `texte du bouton ${m}`);
  /* Le téléphone clair, validé et en test, ne bouge pas. */
  assert.equal(NEUTRES_PAR_MODE.clair.sol, "#FAFAFA");
});

/* ADR 0018 (porteur, 03/12/2026) : l'accent ambre de l'interface est lisible en texte (4,5:1) sur le fond et la carte
   des deux thèmes, et ne se confond pas avec l'or des salaires de la jauge (teinte éloignée d'au moins 10°). */
test("accent d'interface (ADR 0018) : lisible et distinct de l'or de la jauge", () => {
  for (const m of ["clair", "sombre"]) {
    const a = ACCENT_INTERFACE_PAR_MODE[m], n = NEUTRES_PAR_MODE[m];
    for (const fond of [n.sol, n.carte]) assert.ok(contraste(a, fond) >= 4.5, `${m} : ${a} sur ${fond} = ${contraste(a, fond).toFixed(2)}:1`);
  }
  const teinte = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); const M = Math.max(r, g, b), x = Math.min(r, g, b), d = M - x;
    if (!d) return 0; const t = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return (t * 60 + 360) % 360; };
  /* 10/12/2026 : l'or des salaires devient un bronze désaturé, dont la teinte (35°) est proche de l'ambre mais
     la saturation bien moindre : la teinte seule ne dit plus rien. On mesure l'écart perceptuel (ΔE CIE76 ≥ 20). */
  const or = JAUGE_BUDGET_PAR_MODE.sombre.salaires;
  const lin = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const lab = h => { const [r, g, b] = [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255)); const f = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const X = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047), Y = f(r * 0.2126 + g * 0.7152 + b * 0.0722), Z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
    return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; };
  const dE = Math.hypot(...lab(ACCENT_INTERFACE_PAR_MODE.sombre).map((v, i) => v - lab(or)[i]));
  assert.ok(dE >= 20, `accent ${ACCENT_INTERFACE_PAR_MODE.sombre} contre salaires ${or} : ΔE ${dE.toFixed(1)} (teintes ${teinte(ACCENT_INTERFACE_PAR_MODE.sombre).toFixed(0)}° / ${teinte(or).toFixed(0)}°)`);
});

test("theme : TRAIT_FORT (bord d'un champ, axe, en-tête de tableau) tient 3:1 sur chaque fond des deux thèmes (WCAG 1.4.11)", () => {
  for (const [m, n] of [...Object.entries(NEUTRES_PAR_MODE), ["bureau clair", NEUTRES_BUREAU_CLAIR]])
    for (const fond of ["sol", "carte", "voile"]) assert.ok(contraste(TRAIT_FORT, n[fond]) >= 3, `${m}, ${fond} : ${contraste(TRAIT_FORT, n[fond]).toFixed(2)}`);
});

test("ETAT.attenue : un texte atténué reste lisible, 4,5:1 au moins sur la carte des deux thèmes (ADR 0032)", () => {
  const theme = fs.readFileSync(path.join(SRC, "lib", "theme.ts"), "utf8"), a = Number(/ETAT = \{[^}]*attenue: ([\d.]+)/.exec(theme)?.[1]);
  const melange = (t, f) => "#" + [1, 3, 5].map(i => Math.round(parseInt(t.slice(i, i + 2), 16) * a + parseInt(f.slice(i, i + 2), 16) * (1 - a)).toString(16).padStart(2, "0")).join("");
  for (const [m, n] of [...Object.entries(NEUTRES_PAR_MODE), ["bureau clair", NEUTRES_BUREAU_CLAIR]])
    for (const t of ["encre", "sourd"]) assert.ok(contraste(melange(n[t], n.carte), n.carte) >= 4.5, `${m}, ${t} : ${contraste(melange(n[t], n.carte), n.carte).toFixed(2)}`);
});

/* JAUGE SABLE (porteur, 31/12/2026, ADR 0049) : en sombre, salaires et investissements ne tiennent que 1,5:1 entre eux,
   et 3:1 y est impossible avec les gardes de l'ADR 0015 (carte -> autres -> investissements -> salaires à 3:1 chacun
   demanderait une luminance au-delà du blanc). Décision : un séparateur entre segments, qui contraste à 3:1 au moins
   avec chacun (WCAG 1.4.11), et la légende écrite. Garde : l'espace existe dans chaque jauge empilée, et sa couleur
   (le voile du rail, ou la carte derrière les colonnes) tient 3:1 face aux salaires et aux investissements. */
test("jauge du budget — un séparateur contrasté entre salaires et investissements (ADR 0049)", () => {
  for (const m of ["clair", "sombre"]) {
    const j = JAUGE_BUDGET_PAR_MODE[m], n = NEUTRES_PAR_MODE[m];
    for (const [nom, fond] of [["voile", n.voile], ["carte", n.carte]]) {
      for (const seg of ["salaires", "investissement"]) {
        const x = contraste(j[seg], fond);
        assert.ok(x >= 3, `${m} : séparateur ${nom} ${fond} contre ${seg} ${j[seg]} : ${x.toFixed(2)}:1`);
      }
    }
  }
  const JAUGES = [["src/ui/visuels.tsx", /flexDirection: "row", gap: 2, height: hauteur/], ["src/app/index.tsx", /barre: \{[^}]*gap: 2/],
    ["src/ui/infographie.tsx", /flexDirection: "column-reverse", gap: 2/], ["src/ui/partage/variantes/budget.story.tsx", /height: 14, borderRadius: 7, overflow: "hidden", gap: 3/]];
  for (const [f, motif] of JAUGES) assert.match(fs.readFileSync(path.join(RACINE, f), "utf8"), motif, `${f} : l'espace entre segments a disparu`);
});
