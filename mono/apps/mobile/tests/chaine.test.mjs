// GARDE DE LA CHAINE DE CONTROLES DE L'APPLICATION MOBILE (C2, 29/10/2026).
//
// mobile.yml lance les tests node par une liste ecrite a la main. Un fichier de
// test ajoute sans etre ajoute a cette liste ne tourne jamais, et la CI reste verte.
// Ce garde ne lit aucune liste codee ici : il deduit la couverture du disque et des
// fichiers de workflow, puis exige que chaque test soit execute quelque part.
//
// Repartition attendue :
//   - apps/mobile/tests/*.test.mjs : obligatoirement dans le socle de mobile.yml ;
//   - mono/tests/*.test.mjs : dans le socle de mobile.yml, OU dans `pnpm test`
//     (racine de mono/), que pipeline.sh lance pour toute PR qui ne touche pas
//     seulement apps/mobile (epreuve.yml) ;
//   - une PR qui ne touche que apps/mobile/** declenche mobile.yml, et seulement lui.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ICI = dirname(fileURLToPath(import.meta.url)); // mono/apps/mobile/tests
const MONO = join(ICI, "..", "..", ".."); // mono/
const DEPOT = join(MONO, ".."); // racine du depot

const lire = (chemin) => readFileSync(chemin, "utf8");
const fichiersTest = (dossier) =>
  readdirSync(dossier).filter((f) => f.endsWith(".test.mjs"));
const motsTest = (texte) => texte.match(/[\w/.-]+\.test\.mjs/g) || [];

// Ligne de mobile.yml qui lance node --test : elle donne le socle, chemins relatifs a mono/.
function socleMobile() {
  const yml = lire(join(DEPOT, ".github", "workflows", "mobile.yml"));
  const ligne = yml.split("\n").find((l) => l.includes("node --test"));
  assert.ok(ligne, "mobile.yml : ligne « node --test » introuvable");
  return new Set(motsTest(ligne));
}

// Tests lances par `pnpm test` a la racine de mono/.
function testsRacine() {
  const pkg = JSON.parse(lire(join(MONO, "package.json")));
  return new Set(motsTest(pkg.scripts.test || ""));
}

test("le socle de mobile.yml ne cite aucun fichier absent du disque", () => {
  for (const chemin of socleMobile()) {
    assert.ok(existsSync(join(MONO, chemin)), `fichier fantome dans mobile.yml : ${chemin}`);
  }
});

test("chaque test de l'application mobile est lance par mobile.yml", () => {
  const socle = socleMobile();
  const manquants = fichiersTest(ICI)
    .map((f) => `apps/mobile/tests/${f}`)
    .filter((chemin) => !socle.has(chemin));
  assert.deepEqual(
    manquants,
    [],
    `tests presents mais jamais lances par mobile.yml : ${manquants.join(", ")}`,
  );
});

test("chaque test racine est lance par mobile.yml OU par pnpm test (que pipeline.sh execute)", () => {
  const socle = socleMobile();
  const racine = testsRacine();
  const pipeline = lire(join(DEPOT, "outils", "pipeline.sh"));
  // Sans cette ligne, « pnpm test » ne serait lance par aucune epreuve.
  assert.ok(
    pipeline.includes("cd mono && pnpm test"),
    "pipeline.sh ne lance plus « pnpm test » : la couverture racine tombe",
  );
  const orphelins = fichiersTest(join(MONO, "tests"))
    .map((f) => `tests/${f}`)
    .filter((chemin) => !socle.has(chemin) && !racine.has(chemin));
  assert.deepEqual(
    orphelins,
    [],
    `tests racine lances par aucune chaine : ${orphelins.join(", ")}`,
  );
});

test("epreuve.yml n'ignore que apps/mobile, et mobile.yml se declenche sur ce chemin", () => {
  const epreuve = lire(join(DEPOT, ".github", "workflows", "epreuve.yml"));
  const bloc = epreuve.split("paths-ignore:")[1] || "";
  const ignores = bloc.split("\n").slice(1, 4).filter((l) => l.trim().startsWith("-"));
  assert.deepEqual(
    ignores.map((l) => l.trim()),
    ['- "mono/apps/mobile/**"'],
    "epreuve.yml doit ignorer exactement mono/apps/mobile/**",
  );
  const mobile = lire(join(DEPOT, ".github", "workflows", "mobile.yml"));
  assert.ok(
    mobile.includes('"mono/apps/mobile/**"'),
    "mobile.yml ne se declenche plus sur mono/apps/mobile/** : une PR mobile ne serait verifiee nulle part",
  );
});

// LACUNE FERMEE (29/10/2026). Le filtre `.test.mjs` ignorait les scripts de
// controle qui ne portent pas ce suffixe (ex. parcours-web.mjs, le parcours
// navigateur a 200 %) : un script ajoute sans etre cite dans mobile.yml ne tournait
// jamais, et la CI restait verte. Tout .mjs du dossier de tests doit etre cite
// quelque part dans mobile.yml, sauf les aides explicitement listees ici.
/* Les aides : du code partage par plusieurs tests, jamais lance seul. Le nom commence par « _ ». */
const AIDES_NON_LANCEES = new Set(["_premier-lancement.mjs", "_outil-calendrier.mjs"]);
test("chaque script .mjs de apps/mobile/tests est cite par mobile.yml (pas seulement les *.test.mjs)", () => {
  const yml = lire(join(DEPOT, ".github", "workflows", "mobile.yml"));
  const scripts = readdirSync(ICI).filter((f) => f.endsWith(".mjs") && !f.endsWith(".test.mjs") && !AIDES_NON_LANCEES.has(f));
  const orphelins = scripts.filter((f) => !yml.includes(f));
  assert.deepEqual(orphelins, [], `scripts presents mais jamais cites par mobile.yml : ${orphelins.join(", ")}`);
});

/* ─── 13/11/2026 : UN FICHIER PUBLIE QUE L'APPLICATION NE RECOIT PAS ────────────────────────────────────
 * L'application servie sur le web lit SA PROPRE ORIGINE (/data, invariants 1 et 2). dist/data est rempli
 * par deux voies, et deux seulement : l'extraction du fichier autonome, ou le miroir des fichiers publics
 * (scripts/miroir-donnees.mjs). Un fichier publie par la chaine mais absent des deux n'arrive jamais a
 * l'ecran — et l'ecran applique alors la doctrine du vide en disant « pas encore publie », ce qui est FAUX.
 * C'est arrive deux fois : les photos des candidats (12/11), puis les senateurs et le plan de l'hemicycle
 * (13/11, trouve par un test sur iPhone, pas par le banc). Cette garde le refuse. */
test("tout fichier entier servi a l'application arrive jusqu'a dist/data", async () => {
  const { FICHIERS } = await import("../scripts/miroir-donnees.mjs");
  /* Produits par `extract-html.js` depuis le fichier autonome, puis copies tels quels dans dist/data. */
  const PRODUITES_PAR_EXTRACTION = new Set([
    "index.json", "communes-beta.json", "deputes.json", "scrutins.json", "evenements.json",
    "comptes-regions.json", "decoupage-idf.json",
  ]);
  const client = lire(join(DEPOT, "mono", "packages", "data-utils", "src", "client.js"));
  /* Les adresses de FICHIER ENTIER : celles qui ne portent aucun parametre (`${d}`, `${lotPadded}`...).
     Les autres (par departement, par lot) sont prises en charge par les boucles du miroir. */
  const entieres = [...new Set([...client.matchAll(/\$\{BASE_DONNEES\}\/([A-Za-z0-9_.-]+\.json)\b/g)].map(m => m[1]))];
  assert.ok(entieres.length >= 20, `trop peu d'adresses lues dans client.js (${entieres.length}) : la lecture a change de forme`);
  /* 01/12/2026 (mega-patch securite) : le manifeste d'empreintes est calcule par build-web.mjs sur dist/data. */
  const PRODUITES_PAR_LE_BUILD = ["empreintes.json", "publication.json"];
  const couvertes = new Set([...FICHIERS, ...PRODUITES_PAR_EXTRACTION, ...PRODUITES_PAR_LE_BUILD]);
  const orphelines = entieres.filter(f => !couvertes.has(f));
  assert.deepEqual(orphelines, [],
    "ces fichiers sont demandes par l'application mais n'arrivent jamais dans dist/data : "
    + orphelines.join(", ") + ". Ajoutez-les a FICHIERS dans apps/mobile/scripts/miroir-donnees.mjs "
    + "(ou a PRODUITES_PAR_EXTRACTION ici s'ils sortent du fichier autonome).");
});

/* ─── 13/11/2026 : UNE REDIRECTION AU MONTAGE NE PASSE PAS PAR `router` ────────────────────────────────
 * Vu sur iPhone : au premier lancement, la question du prenom ne s'affichait jamais. La cause etait un
 * `router.replace` lance depuis un effet du PREMIER rendu : l'ordre part avant que la pile d'ecrans soit
 * prete, et expo-router le perd SANS BRUIT. En navigateur de bureau, la pile etait prete a temps et le
 * banc restait vert — c'est pour cela que cette garde lit le code, et pas l'ecran. */
test("la barriere du prenom est posee par la coquille, sans aucune redirection ni ordre de navigation", () => {
  const accueil = lire(join(ICI, "..", "src", "app", "index.tsx"));
  assert.doesNotMatch(accueil, /\/bienvenue/, "l'accueil ne redirige plus vers /bienvenue : la barriere vit dans _layout.tsx");
  const coque = lire(join(ICI, "..", "src", "app", "_layout.tsx"));
  /* 02/12/2026 (ADR 0017) : la barriere tient a un seul fait, la question du prenom sans reponse, decide une fois (lib/profil.tsx). */
  assert.match(coque, /const barriere = etatProfil\.absent;/, "la barriere tient a un seul fait : la question du prenom sans reponse");
  const profil = lire(join(ICI, "..", "src", "lib", "profil.tsx"));
  assert.match(profil, /absent: !\(profil && \(profil\.prenom \|\| profil\.prenomRepondu\)\)/, "absent = ni prenom ni reponse (ADR 0017)");
  assert.match(coque, /testID="barriere-bienvenue"/, "la barriere doit etre reperable");
  assert.match(coque, /<Bienvenue accueil=\{!demandee\} \/>/, "la barriere montre l'ecran de bienvenue (étape 1 à la première ouverture, la seule question à la demande)");
  assert.doesNotMatch(coque, /router\.(replace|push)\(/, "la coque ne navigue pas : un ordre au lancement se perd sur iPhone");
});

/* ─── 23/11/2026 (porteur, ADR 0012) : UN LIEN PARTAGÉ OUVRE SON CONTENU ─────────────────────────────────
 * La bienvenue couvre l'accueil (ouverture directe) ou ce que le lecteur a demandé, jamais une page ouverte par
 * un lien. Une seule fonction le décide ; la coquille l'appelle. */
test("la bienvenue ne couvre que l'accueil ou la demande du lecteur, jamais un lien partagé", async () => {
  const coque = lire(join(ICI, "..", "src", "app", "_layout.tsx"));
  assert.match(coque, /const dressee = bienvenueDressee\(barriere, chemin, demandee, sansCommune\)/, "la coquille doit passer par bienvenueDressee");
  const src = lire(join(ICI, "..", "src", "lib", "bienvenue.tsx"));
  const corps = /export function bienvenueDressee[^{]*\{([\s\S]*?)\n\}/.exec(src);
  assert.ok(corps, "bienvenueDressee introuvable");
  const f = new Function("barriere", "chemin", "demandee", "sansCommune", corps[1]);
  /* 02/12/2026 (porteur, onboarding en 3 étapes) : à la PREMIÈRE ouverture (ni réponse au prénom, ni commune retenue),
     l'étape 1 couvre l'accueil. Un lien partagé ouvre toujours son contenu (ADR 0012). */
  assert.equal(f(true, "/", false, true), true, "première ouverture sur l'accueil : l'étape 1 (bienvenue)");
  assert.equal(f(true, "/", false, false), false, "commune déjà retenue : pas d'étape 1");
  assert.equal(f(true, "/finances", false, true), false, "lien partagé sans prénom : le contenu d'abord");
  assert.equal(f(true, "/confidentialite", false, true), false, "confidentialité lisible avant le prénom");
  assert.equal(f(true, "/finances", true, true), true, "« Personnaliser » : bienvenue");
  assert.equal(f(false, "/", true, true), false, "question du prénom répondue : jamais de bienvenue");
});

/* ─── 13/11/2026 : UNE SEULE FAÇON DE TRAVERSER L'ÉCRAN DE BIENVENUE ──────────────────────────────────
 * L'écran de bienvenue a changé deux fois en une journée (une question, puis trois écrans). Les deux
 * fois, tests/meme-verite.mjs l'a appris par une CI rouge, parce qu'il gardait sa propre copie du
 * parcours. Il importe maintenant la même aide que les tests de apps/mobile. Cette garde refuse qu'une
 * deuxième copie réapparaisse. */
test("un seul parcours de l'écran de bienvenue, partagé par tous les bancs", () => {
  const aide = join(ICI, "_premier-lancement.mjs");
  assert.ok(existsSync(aide), "l'aide _premier-lancement.mjs a disparu");
  const parcours = lire(join(DEPOT, "mono", "tests", "meme-verite.mjs"));
  assert.match(parcours, /import \{ passerBienvenue \}/, "meme-verite.mjs doit importer l'aide, pas la recopier");
  assert.doesNotMatch(parcours, /getByRole\("button", \{ name: \/\^Passer/,
    "meme-verite.mjs refait le parcours de bienvenue à la main : il divergera au prochain changement");
});

/* ─── 13/11/2026 : TOUT CONTENEUR QUI DÉFILE PORTE LE MARQUEUR iOS ───────────────────────────────────
 * Le CSS défensif de Safari (-webkit-overflow-scrolling, overscroll-behavior) s'applique par un
 * marqueur posé sur chaque conteneur de défilement. Marquer à la main, c'est en oublier : cette garde
 * refuse qu'un ScrollView ou une FlatList VERTICALE apparaisse sans lui. Les listes horizontales
 * (carrousels, puces de thèmes) n'en veulent pas : un geste horizontal n'a rien à contenir. */
const BALISE_DEFILEMENT = /<(ScrollView|FlatList)\b((?:[^>"'{]|"[^"]*"|'[^']*'|\{[^}]*\})*?)(?:\/?>)/g;

test("tout conteneur de défilement vertical porte le marqueur iOS", () => {
  assert.equal([...`<ScrollView test={{}} />`.matchAll(BALISE_DEFILEMENT)].length, 1);
  const racine = join(ICI, "..", "src");
  const fichiers = [];
  const parcourir = d => { for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) parcourir(p); else if (/\.tsx$/.test(e.name)) fichiers.push(p);
  } };
  parcourir(racine);
  const oublies = [];
  for (const f of fichiers) {
    const src = lire(f);
    if (f.endsWith("defilement-ios.ts")) continue;
    for (const [, balise] of src.matchAll(/<(ScrollView|FlatList)\b([^>]*)>/g)) { void balise; }
    for (const m of src.matchAll(BALISE_DEFILEMENT)) {
      const attrs = m[2] || "";
      if (/\bhorizontal\b/.test(attrs)) continue;          /* un carrousel n'a rien a contenir */
      if (/MARQUE_DEFILEMENT/.test(attrs)) continue;
      oublies.push(`${f.slice(f.indexOf("src/"))} : <${m[1]}>`);
    }
  }
  assert.deepEqual(oublies, [],
    "ces conteneurs defilent verticalement sans le marqueur iOS : " + oublies.join(" ; ")
    + ". Ajoutez {...MARQUE_DEFILEMENT} (lib/defilement-ios.ts).");
});

/* ─── 02/12/2026 (audit de fraîcheur) : les maires relevés chaque jour portent LEUR date ─────────────────────────
 * outils/rne.py relève les maires chaque nuit ; la source des élus ne doit pas les dater du bloc figé. */
test("source des élus : chaque date est écrite pour ce qu'elle couvre (maires, autres élus, replis)", async () => {
  const { srcElus } = await import("../src/lib/sources.ts");
  const base = { producteur: "Ministère de l'Intérieur", licence: "ODbL 1.0", maj: "2026-08-11", url: "https://x",
    maires_maj: "2026-11-20", maires_releves_le: "2026-12-02" };
  /* Sans relevé des autres élus : le bloc daté du 11/08 pour eux. */
  assert.match(srcElus(base).usage, /Maires et adjoints : table publiée le 20 novembre 2026, relevée par Repère le 2 décembre 2026\. Autres élus : version du 11 août 2026\./);
  /* Relevé complet : une seule date pour les trois, rien de la version figée. */
  const locaux = { releve_le: "2026-12-02", intercos_maj: "2026-11-20", departements_maj: "2026-11-20", regions_maj: "2026-11-20",
    departements_gardes: {}, departements_gardes_ailleurs: 0, regions_gardees: {} };
  const u = srcElus({ ...base, locaux }).usage;
  assert.match(u, /Intercommunalités, conseils départementaux et conseils régionaux : table publiée le 20 novembre 2026, relevée par Repère le 2 décembre 2026\./);
  assert.doesNotMatch(u, /11 août/);
  /* Un département gardé : la version figée est dite, pour lui seul, avec la raison en clair. */
  const g = srcElus({ ...base, locaux: { ...locaux, departements_gardes: { "77": { nom: "Seine-et-Marne", raison: "1 canton(s) du relevé non retrouvé(s) (X)" }, "93": { nom: null, raison: "absent du relevé" } } } }).usage;
  assert.match(g, /Conseil départemental de Seine-et-Marne \(77\) : version du 11 août 2026, son relevé n'a pas pu être rapproché canton par canton\./);
  assert.match(g, /Conseil départemental du département 93 : version du 11 août 2026/, "un département sans nom garde son code, aucun nom inventé");
  assert.match(g, /Intercommunalités, conseils départementaux et conseils régionaux : table publiée le 20 novembre 2026/, "les autres départements restent datés du relevé");
  /* Une section non relevée garde sa date. */
  const r = srcElus({ ...base, locaux: { ...locaux, regions_maj: null } }).usage;
  assert.match(r, /Intercommunalités et conseils départementaux : table publiée le 20 novembre 2026, relevée par Repère le 2 décembre 2026\. Conseils régionaux : version du 11 août 2026\./);
});

/* LES PARCOURS EN PARALLÈLE (22/12/2026, #207) : chaque partie lance sa part de la même liste. Un parcours lancé hors de
 * `p` tournerait quatre fois ; un numéro de partie oublié laisserait un quart des tests sans lancement, CI verte. */
test("mobile.yml : les parts couvrent toute la liste, et le résultat unique attend tout le monde", () => {
  const yml = lire(join(DEPOT, ".github", "workflows", "mobile.yml"));
  const parties = Number(/^ {6}PARTIES: "?(\d+)"?$/m.exec(yml)?.[1]);
  assert.deepEqual(JSON.parse(/partie: (\[[\d, ]+\])/.exec(yml)?.[1] || "[]"), Array.from({ length: parties }, (_, i) => i), "une partie manque ou se répète");
  const bloc = yml.slice(yml.indexOf("- name: Parcours dans un navigateur"), yml.indexOf("- name: Garder les captures des parcours"));
  const lignes = bloc.split("\n").map((l) => l.trim());
  assert.ok(lignes.filter((l) => /^p apps\/mobile\/tests\/\S+-web\.mjs /.test(l)).length > 90, "la liste des parcours n'est plus lue");
  assert.deepEqual(lignes.filter((l) => /^node apps\/mobile\/tests\//.test(l)), [], "parcours lancé hors de la répartition");
  const fin = yml.slice(yml.indexOf("\n  mobile:\n"));
  assert.match(fin, /needs: \[socle, parcours\]/);
  assert.match(fin, /if: always\(\)/, "sans always(), un échec laisserait le résultat « ignoré », donc accepté");
});
