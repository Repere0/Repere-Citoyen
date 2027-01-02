/* VIDES DATES — CHAQUE CHIFFRE ET CHAQUE ABSENCE DIT SA SOURCE ET SA PERIODE — 29/10/2026.
 *
 * Trois défauts relevés à la lecture du code (AUDIT_PARCOURS_ET_PRIORITES, 29/10) :
 *  A. Le préfet de région s'affiche sans date de contrôle et sans lien vers sa page.
 *  B. « sur les années relevées » ne nomme aucune année ; l'écran « Argent » vide n'a
 *     pas de pastille source. La source porte pourtant ses exercices (2024, 2025).
 *  C. « Aucun vote solennel… n'est porté par le relevé » ne dit ni la période ni
 *     le périmètre : seule la date du relevé et la législature sont connues.
 * Gardes statiques : les fichiers sont lus et leur texte est contrôlé. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const RACINE = path.resolve(import.meta.dirname, "..");
const lire = (...p) => fs.readFileSync(path.join(RACINE, ...p), "utf8");
const prefet = lire("src", "lib", "prefet.ts");
const absences = lire("src", "lib", "absences.ts");
const qui = lire("src", "app", "(onglets)", "qui-decide.tsx");
const argent = lire("src", "ui", "ecran-argent.tsx"); /* l'écran de l'onglet Finances depuis le 16/11/2026 */
const chez = lire("src", "app", "(onglets)", "chez-vous.tsx");
const vote = lire("src", "app", "vote.tsx");

/* ── A. Préfet de région ─────────────────────────────────────────────────── */

test("A — le préfet porte la date de son contrôle (la dernière consignée, pas une date inventée)", () => {
  assert.match(prefet, /titreControleLe:\s*"13\/10\/2026"/, "la date du contrôle du titre doit être dans PREFET_IDF");
});

test("A — le préfet annonce le DERNIER contrôle réussi, sans le présenter comme une vérification du jour", () => {
  assert.match(qui, /Dernier contrôle réussi du titre de la page : \{prefet\.titreControleLe\}/, "formulation explicite du dernier contrôle réussi");
  assert.doesNotMatch(qui, /titre contrôlé le/, "l'ancienne formulation ne doit plus apparaître");
});

test("A — le préfet dit que la date de nomination n'est pas contrôlée", () => {
  assert.match(qui, /n'est pas contrôlée/, "l'écran doit dire ce qui n'est pas vérifié");
});

test("A — le préfet a un lien vers sa page source, ouvert par ouvrirLien (https seulement, 01/12/2026)", () => {
  assert.match(qui, /import \{ ouvrirLien \} from "\.\.\/\.\.\/lib\/ouvrir-lien"/, "ouvrirLien doit être importé dans qui-decide.tsx");
  assert.match(qui, /ouvrirLien\(prefet\.url\)/, "le lien vers la page de la préfecture doit exister");
});

/* ── B. Projets aidés vides ───────────────────────────────────────────────── */

test("B — « sur les années relevées » n'existe plus : la phrase nomme les exercices de la source", () => {
  assert.doesNotMatch(absences, /sur les années relevées/, "formule vague remplacée par les exercices réels");
  assert.match(absences, /export const projetsAucun = \(nom: string, exercices\?: string\[\]/, "projetsAucun reçoit les exercices");
});

test("B — le texte public parle d'années budgétaires et nomme les années couvertes dans le titre", () => {
  assert.match(absences, /sur les années budgétaires \$\{ex\} couvertes par la source/, "titre avec les années réelles");
  assert.doesNotMatch(absences, /sur les exercices/, "« exercices » ne doit plus apparaître dans le texte public");
  assert.doesNotMatch(absences, /Les autres exercices/, "« exercices » ne doit plus apparaître dans le texte public");
  assert.match(absences, /Les autres années budgétaires ne sont pas couvertes/, "une couverture partielle doit être dite comme telle");
});

test("B — la date de publication de la source est écrite dans le texte, pas seulement derrière la pastille", () => {
  assert.match(absences, /export const projetsAucun = \(nom: string, exercices\?: string\[\], publieLe\?: string\)/, "projetsAucun reçoit la date de publication");
  assert.match(absences, /Données publiées le \$\{dateFr\(publieLe\)\}/, "la date est écrite dans le corps");
  assert.match(argent, /projetsAucun\(nom, [^)]*mis_a_jour_le[^)]*\)/, "argent.tsx passe mis_a_jour_le");
  /* 01/12/2026 : la carte des projets a quitté l'accueil (méga-bench UX, accueil en 2 écrans) ; elle ne vit plus que dans
     Finances (argent), qui passe la date, contrôlé ci-dessus. Garde : l'accueil ne réécrit pas un vide de projets. */
  assert.doesNotMatch(chez, /projetsAucun\(/, "chez-vous.tsx ne montre plus les projets : un seul endroit, Finances");
});

test("B — l'écran « Argent » vide passe les exercices et affiche la pastille source avec sa date", () => {
  assert.match(argent, /projetsAucun\(nom, [^)]*exercices[^)]*\)/, "argent.tsx doit passer les exercices de la source");
  assert.match(argent, /<PastilleSource source=\{srcProjets\(d\)\} \/>[\s\S]{0,20}/, "pastille source sur l'état vide");
  const bloc = argent.slice(argent.indexOf("!listeProjets.length"), argent.indexOf("<PastilleSource source={srcProjets(d, true)}"));
  assert.match(bloc, /PastilleSource source=\{srcProjets\(d\)\}/, "la pastille doit être dans la branche vide, pas seulement dans la liste");
});

test("B — Finances passe les exercices à l'état vide (la carte des projets a quitté l'accueil le 01/12/2026)", () => {
  assert.match(argent, /projetsAucun\(nom, [^)]*exercices[^)]*\)/, "argent.tsx doit passer les exercices");
});

/* ── C. Vote solennel absent : un seul texte, dans le cœur partagé ─────────── */

test("C — le texte du vide des votes n'est plus écrit dans l'application (il vient de @repere/core)", () => {
  assert.doesNotMatch(absences, /Aucun vote solennel|Données récupérées|Ce que couvrent les données/, "la phrase vit dans votesVides.js");
});

test("C — les deux écrans passent l'état du vide, la date et le périmètre de la source", () => {
  assert.match(vote, /copieVoteVide\(d\.etatVote, \{ nom: d\.nomCommune, releve: srcScrutins\(d\)\?\.releve, portee: d\.srcScrutins && d\.srcScrutins\.portee \}\)/, "vote.tsx");
  assert.match(chez, /copieVoteVide\(d\.etatVote, \{ nom, releve: srcScrutins\(d\)\?\.releve, portee: d\.srcScrutins && d\.srcScrutins\.portee \}\)/, "chez-vous.tsx");
});

test("C — un relevé non lu ou incohérent a son propre texte, jamais « aucun vote »", () => {
  assert.match(vote, /copieVoteVide\(ETAT_VOTE\.RELEVE_NON_LU\)/, "vote.tsx : relevé non lu");
  assert.match(chez, /copieVoteVide\(ETAT_VOTE\.RELEVE_NON_LU\)/, "chez-vous.tsx : relevé non lu");
  assert.match(vote, /copieVoteVide\(ETAT_VOTE\.RELEVE_INCOHERENT\)/, "vote.tsx : relevé incohérent");
});

/* D — le mot « solennel » est expliqué là où il apparaît sur la liste des votes. */
test("D — la liste des votes explique « solennel » là où le mot apparaît", () => {
  assert.doesNotMatch(vote, /Scrutins solennels relevés/, "l'intitulé technique est remplacé");
  assert.match(vote, /Derniers votes solennels récupérés par Repère[^<]*vote d'ensemble d'un texte majeur/, "la liste dit qu'il s'agit des derniers votes récupérés, pas de tous");
  assert.doesNotMatch(vote, /Votes solennels publiés par l'Assemblée/, "« publiés par l'Assemblée » laissait croire à une liste complète");
  assert.doesNotMatch(vote, /adoption ou le rejet formel/, "la paraphrase non étayée est retirée");
});

/* E — le périmètre des votes est dit par la SOURCE (srcScrutins.portee), pas supposé. */
test("E — l'application n'affirme nulle part « pour la législature actuelle »", () => {
  assert.doesNotMatch(vote + chez + absences, /pour la législature actuelle/, "la législature entière n'est pas couverte : les données sont les derniers votes");
});


/* Repli « vote présent, répartition absente » : le texte du vide ne doit jamais
   être pris pour un vote absent. Avant, `vote && rep` tombait sur copieVoteVide
   avec d.etatVote = null, donc sur le texte « Aucun vote solennel trouvé ».
   Garde statique : elle lit le branchement, pas l'écran. */
test("vides — chez-vous : un vote présent n'est jamais rendu comme un vide", async () => {
  const fs = await import("node:fs");
  const path = await import("node:path");
  const src = fs.readFileSync(path.join(import.meta.dirname, "..", "src", "app", "(onglets)", "chez-vous.tsx"), "utf8");
  assert.doesNotMatch(src, /vote && rep \?/, "la branche « vote » ne doit pas dépendre de la répartition");
  /* 01/12/2026 (UX-18) : la répartition reste une preuve optionnelle, absente pour une commune partagée entre circonscriptions. */
  assert.match(src, /preuve=\{rep && d\.nbCircos <= 1 \?/, "la répartition devient une preuve optionnelle");
});

/* La fiche d'un élu : pas de phrase « aucun vote » fixe, et le vote affiché est
   celui de cet élu (filtré sur son nom), jamais celui de la commune. Garde statique. */
test("vides — elu.tsx : aucune phrase « aucun vote » fixe ; le vote est celui de cet élu", async () => {
  const fs = await import("node:fs");
  const path = await import("node:path");
  const src = fs.readFileSync(path.join(import.meta.dirname, "..", "src", "app", "elu.tsx"), "utf8");
  assert.doesNotMatch(src, /Aucun vote publié à montrer/, "phrase fixe : elle ne distingue ni l'échec ni les données non appariées");
  assert.doesNotMatch(src, /r\.d\.dernierVote/, "la fiche ne doit pas lire le dernier vote de la commune");
  assert.doesNotMatch(src, /d\.faits|etatVotePour/, "ni les faits ni l'état du vote de la commune du lecteur (25/12/2026)");
  assert.match(src, /<VotesDepute nom=\{nom\}/); assert.match(fs.readFileSync(path.join(import.meta.dirname, "..", "src", "ui", "votes-depute.tsx"), "utf8"), /votesDuDepute\(/, "la règle partagée, par identifiant");
});

/* 24/12/2026 (porteur) : aucune carte ni bouton de partage par vote ou par élu. Remplace le contrôle de la page « Partager ce vote », retirée. */
test("aucun partage par vote ni par élu : ni modèle de carte, ni bouton, et l'ancienne page mène au vote", async () => {
  const fs = await import("node:fs"), path = await import("node:path"), SRC = path.join(import.meta.dirname, "..", "src");
  const fichiers = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? fichiers(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []));
  for (const f of fichiers(SRC)) {
    const s = fs.readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(s, /VoteStory|ElusStory|Partager ce vote|Un vote concernant|push\("\/partager"\)/, path.relative(SRC, f));
  }
  assert.match(fs.readFileSync(path.join(SRC, "app", "partager.tsx"), "utf8"), /<Redirect href="\/vote" \/>/);
  assert.match(fs.readFileSync(path.join(SRC, "app", "repere-du-jour.tsx"), "utf8"), /faits=\{partageables\.map/, "le Repère du jour partage ses faits de budget et d'histoire, pas ceux des élus");
});

/* ── D. Démarches en ligne de l'écran « Voter » (05/11/2026) ─────────────── */

const elections = lire("src", "lib", "elections.ts");
const voter = lire("src", "ui", "guide-vote.tsx");

/* 24/12/2026 : le scrutin a été avancé d'une semaine et l'application gardait l'ancien second tour, écrit une deuxième fois dans l'écran. */
test("les dates de la présidentielle n'existent qu'à un endroit, et se tiennent entre elles", () => {
  const jour = s => Date.parse(s + "T00:00:00Z") / 86400000, { tour1, tour2, inscription: limite, inscriptionCas } = JSON.parse(lire("src", "lib", "elections-dates.json"));
  assert.equal(inscriptionCas, "2027-04-01"); assert.doesNotMatch(elections.replace(/\/\*[\s\S]*?\*\//g, ""), /2027-\d\d-\d\d/, "elections.ts lit elections-dates.json");
  assert.equal(tour1, "2027-04-11"); assert.equal(jour(tour2) - jour(tour1), 14, "second tour quatorze jours après");
  assert.equal(jour(tour1) - jour(limite), 37, "inscription : le sixième vendredi avant le scrutin");
  for (const f of [["src", "app", "presidentielle-2027.tsx"], ["src", "ui", "guide-vote.tsx"], ["src", "lib", "hub-2027.json"], ["src", "ui", "echeances-civiques.tsx"], ["src", "app", "(onglets)", "a-venir.tsx"]])
    assert.doesNotMatch(lire(...f).replace(/\/\*[\s\S]*?\*\//g, ""), /2027-0[3-6]-\d\d|(avril|mai) 2027/, f.at(-1) + " : aucune date recopiée");
});

/* Relecture du 02/01/2027 contre service-public.gouv.fr (A19184, F1604, F1361) : la date limite des procurations, créée par le décret du 9 décembre 2026,
 * n'était dite nulle part ; et l'application demandait une pièce d'identité « en cours de validité », plus sévère que la règle. */
test("voter : la date limite des procurations et la règle de la pièce d'identité sont dites partout où l'on explique comment voter", () => {
  const jour = s => Date.parse(s + "T00:00:00Z") / 86400000, d = JSON.parse(lire("src", "lib", "elections-dates.json"));
  assert.equal(jour(d.tour1) - jour(d.procuration1), 2, "premier tour : le vendredi qui précède"); assert.equal(jour(d.tour2) - jour(d.procuration2), 2, "second tour : le vendredi qui précède");
  const etape = JSON.parse(lire("src", "lib", "hub-2027.json")).parties.find(p => p.cle === "voter"), texte = JSON.stringify(etape);
  for (const [f, s] of [["l'étape « Qui peut voter »", texte], ["le guide de vote", voter]]) {
    assert.match(s, /au plus tard le vendredi avant chaque tour, à minuit/, f + " : la date limite des procurations");
    assert.match(s, /périmés? depuis moins de cinq ans/, f + " : la pièce d'identité périmée"); assert.match(s, /moins de 1 000 habitants/, f + " : les petites communes");
    assert.doesNotMatch(s, /en cours de validité/, f);
  }
  assert.match(texte, /\{procuration1\}/); assert.match(lire("src", "lib", "echeances.ts"), /PROCURATION\.tour1[\s\S]*PROCURATION\.tour2/, "le Calendrier les porte aussi");
});

/* Deuxième relecture du 02/01/2027, contre la loi du 6 novembre 1962 (article 3) et service-public.gouv.fr (F34852, F1604). */
test("les règles du scrutin sont dites en entier : le dixième, le samedi à l'étranger, la procuration sur papier", () => {
  const p = c => JSON.stringify(JSON.parse(lire("src", "lib", "hub-2027.json")).parties.find(x => x.cle === c));
  assert.match(p("campagne"), /30 départements ou collectivités d'outre-mer, et pas plus d'un dixième d'un même département/);
  assert.match(p("voter"), /continent américain, on y vote la veille, le samedi/); assert.match(p("voter"), /en ligne ou sur un formulaire papier/); assert.match(p("election"), /deux tiers des membres/);
  assert.equal((voter.match(/PROVISOIRES,/g) || []).length, 2, "le guide dit provisoires les dates d'inscription et de procuration");
});

test("échéances civiques : les dates du scrutin ne sont pas recopiées ; ce que l'État n'a pas fixé reste sans date", () => {
  const s = lire("src", "lib", "echeances.ts"), code = s.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(code, /2027-03-05|2027-04-11|2027-04-25/, "une seule adresse : lib/elections.ts");
  for (const f of ["Clôture des parrainages des candidats", "Publication de la liste officielle des candidats"]) assert.match(code, new RegExp(`date: null, fait: "${f}"`));
  assert.match(code, /Dates provisoires, à confirmer après publication du décret de convocation \(attendu fin janvier 2027\)\./);
  for (const u of code.matchAll(/https:\/\/([^/"]+)/g)) assert.match(u[1], /\.gouv\.fr$/, u[1] + " : une source officielle");
});

test("D — les trois démarches pointent vers service-public.gouv.fr, et nulle part ailleurs", () => {
  const urls = [...elections.matchAll(/url:\s*"([^"]+)"/g)].map(m => m[1]).filter(u => /\/R\d+$/.test(u));
  assert.equal(urls.length, 3, "trois liens de démarche attendus (vérifier, s'inscrire, procuration)");
  for (const u of urls) assert.match(u, /^https:\/\/www\.service-public\.gouv\.fr\/particuliers\/vosdroits\/R\d+$/, u);
});

test("D — l'écran affiche les démarches avec leur date de vérification, et ne demande aucune adresse", () => {
  assert.match(voter, /DEMARCHES\.map/, "les démarches doivent être rendues");
  assert.match(voter, /DEMARCHES_VERIFIEES_LE/, "la date de vérification des liens doit être affichée");
  assert.doesNotMatch(voter, /TextInput|geocod|geopf/i, "aucune saisie d'adresse ni géocodage (invariants 1 et 2)");
});

/* ── E. « Ma voix » : accordéons et réponses sourcées (05/11/2026) ───────── */

test("E — chaque réponse sur le conseil municipal porte sa source officielle", () => {
  const v = lire("src", "ui", "guide-vote.tsx");
  for (const titre of ["Comment assister au conseil municipal ?", "Où trouver ce qu'a décidé le conseil ?"]) {
    const i = v.indexOf(titre);
    assert.ok(i > 0, `question absente : ${titre}`);
    const fin = v.indexOf("\n  {", i + 1);
    assert.match(v.slice(i, fin < 0 ? undefined : fin), /source:\s*\{[^}]*url:\s*SOURCE_/, `source manquante : ${titre}`);
  }
  assert.match(v, /accessibilityState=\{\{ expanded: ouvert \}\}/, "l'accordéon annonce son état au lecteur d'écran");
});

/* ── F. « De quoi parle ce texte ? » (05/11/2026) ────────────────────────── */

test("F — la carte n'affirme une absence de dossier que si le relevé a lu le champ", () => {
  const v = lire("src", "app", "vote.tsx");
  assert.match(v, /\{dossier \|\| dossierReleve\(vote\.sc\) \? <Volet carte echelon="france" titre="De quoi parle ce texte \?">/, "la carte doit être conditionnée par dossierReleve");
  assert.match(v, /dossierDuScrutin\(vote\.sc\)/, "l'intitulé vient de la règle partagée de @repere/core");
});

/* ── G. Timeline et « Les étapes de ce texte » (05/11/2026) ──────────────── */
/* Contrôles statiques : l'application n'a pas de moteur de rendu de test (pas de jest).
   La logique (quelles étapes) est testée dans tests/votes-vides.test.mjs (etapesDuScrutin). */

test("G — Timeline ne rend rien pour une liste vide, sans plafond de taille ni emoji", () => {
  const t = lire("src", "ui", "timeline.tsx");
  assert.match(t, /if \(!etapes\.length\) return null;/, "liste vide : rien n'est rendu");
  assert.doesNotMatch(t, /maxFontSizeMultiplier|adjustsFontSizeToFit|allowFontScaling=\{false\}/, "aucun plafond de taille");
  assert.match(t, /POINT_ETAPE/, "le point vient de la palette");
});

test("G — la section n'existe que si le relevé porte des étapes ; sinon le parcours général reste", () => {
  const v = lire("src", "app", "vote.tsx");
  assert.match(v, /const etapes = etapesDuScrutin\(vote\.sc\);/, "les étapes viennent de la règle partagée de @repere/core");
  assert.match(v, /\{etapes\.length \? \(\s*<Volet carte echelon="france" titre="Les étapes de ce texte" sous=/, "section conditionnée par etapes.length");
  assert.match(v, /\{!etapes\.length \? <Volet carte echelon="france" titre="Où en est ce texte \?">/, "parcours général seulement sans étapes");
});

/* 24/12/2026 (porteur, sur iPhone : « problème des étapes, trop de scrolling ») : une ligne par lecture, à déplier. */
test("G — les étapes se rangent par lecture et par chambre, aucune ne se perd", async () => {
  const { etapesDuScrutin, phasesDuTexte, plageDates } = await import("../../../packages/core/src/votes.js");
  const e = (d, l, c, f) => ({ d, l, c, ...(f ? { f } : {}) });
  const et = [e("2026-06-25", "1ère lecture · Renvoi en commission au fond", "SN1-COM-FOND-SAISIE"),
    e("2026-06-25", "1ère lecture · Le gouvernement déclare l'urgence / engage la procédure accélérée", "AN1-PROCACC"),
    e("2026-07-08", "1ère lecture · Décision", "SN1-DEBATS-DEC"), e("2026-07-09", "1ère lecture · Dépôt d'une initiative en navette", "AN1-DEPOT"),
    e("2026-12-04", "Commission Mixte Paritaire · Décision de la CMP", "CMP-DEC"),
    e("2026-12-15", "Nouvelle lecture · Discussion en séance publique", "ANNLEC-DEBATS-SEANCE", "2026-12-18"), e("2026-12-20", "Étape sans code")];
  const p = phasesDuTexte(etapesDuScrutin({ et }));
  assert.deepEqual(p.map(x => [x.titre, x.etapes.length]), [["Sénat · 1ère lecture", 3], ["Assemblée nationale · 1ère lecture", 1],
    ["Commission Mixte Paritaire", 1], ["Assemblée nationale · Nouvelle lecture", 1], ["Étape sans code", 1]]);
  assert.equal(p[0].quand, "du 25 juin au 8 juillet 2026"); assert.equal(p[3].quand, "du 15 au 18 décembre 2026");
  assert.equal(p[3].etapes[0].libelle, "Discussion en séance publique");
  assert.equal(p.flatMap(x => x.etapes).length, et.length, "aucune étape perdue");
  assert.equal(plageDates("2025-12-30", "2026-01-02"), "du 30 décembre 2025 au 2 janvier 2026"); assert.equal(plageDates("2026-01-01", null), "1er janvier 2026");
});

test("photo d'élu : aucune ombre sur l'image (Safari d'iPhone ne la découpe plus en rond)", () => {
  const image = lire("src", "ui", "avatar.tsx").match(/<Image[\s\S]*?\/>/)[0];
  assert.doesNotMatch(image, /OMBRE|shadow/i); assert.match(image, /borderRadius/);
});
