/* EXPLORER DES SCRUTINS — lecture d'abord, détail ensuite.
 *
 * Principe UX : en moins de 5 secondes, le lecteur doit voir :
 * 1. ce qui a été voté ;
 * 2. le résultat ;
 * 3. la position des groupes ;
 * 4. puis seulement les positions individuelles et la source.
 *
 * Les couleurs de groupes servent uniquement à reconnaître les groupes.
 * Elles ne codent jamais Pour / Contre / Abstention.
 */
import { QuizDePage } from "../ui/quiz-de-page";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { BoutonCopierLien } from "../ui/partage/partager-texte";
import { CeQueCaVeutDire } from "../ui/ce-que-ca-veut-dire";
import { defilerVers, poserPosition, positionLue } from "../ui/defiler";
import { useBureau } from "../lib/bureau";
import { Colonnes, EcranBureau, Panneau } from "../ui/bureau/panneaux";
import { router, Stack, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { SquelettesListe } from "../ui/squelette";
import { useCompteur, useMouvementReduit } from "../ui/mouvement";
import { textePropre, ReponseResumee } from "../ui/reponse-an";
import { QuestionsEcrites } from "../ui/questions-ecrites";
import {
  chargerQuestionsGouvernementIndex,
  chargerQuestionGouvernementLot,
  chargerScrutinsIndex,
  chargerScrutinLot,
  ETATS,
} from "../lib/donnees";
import { Page } from "../ui/page";
import { ResumeClairDuVote } from "../ui/resume-clair";
import { Hemicycle, LARGEUR_HEMICYCLE_BUREAU } from "../ui/hemicycle";
import { PanneauSenat } from "../ui/senat";
import { Onglets as SegmentsStitch } from "../ui/stitch";

type Chambre = "an" | "senat";
import { couleurGroupe, GROUPE_INCONNU, sigleDuNom, useFichierGroupes } from "../lib/groupes";
import { StatCard } from "../ui/donnees";
import { useCouleurVote } from "../lib/couleur-vote";
import { LienSortant, Vide } from "../lib/composants";
import { ouvrirDepute, useDepartementParRef } from "../lib/fiche-depute";
import { useSelection } from "../lib/selection";
import { PastilleSource } from "../ui/source";
import { LienFleche } from "../ui/liens-premium";
import { ReleveAncien } from "../ui/releve-ancien";
import { FILET, BOUTON, feuille, PAS, TYPO, couleurs, CIBLE, RAYON, OMBRE, POLICE } from "../lib/theme";
import { TRAIT_FORT } from "../lib/palette";
import { niveauTitre } from "../ui/titre";
import { dateFr, phraseDuVote, titreLisible, nombreDecompte, resultatDecompteCourt, natureDuScrutin, NATURES_SCRUTIN, dossierDuScrutin, issueDuScrutin, decompteLisible, phraseVotants } from "@repere/core";
import { enfonce } from "../ui/mouvement";
import { useTheme } from "../lib/themeChoix";

type Resume = {
  n: string; d: string; t: string; ty: string; s: string;
  dec: { pour: string | number; contre: string | number; abstentions: string | number };
  nv?: string | number; url: string; lot: number;
};
type Position = { a: string; n: string | null; p: "p" | "c" | "a" };
type Groupe = {
  ref: string; nom: string; couleur: string;
  pour: number | null; contre: number | null; abstentions: number | null;
  positions: Position[];
};
type Detail = Resume & { u: string; dl?: string; dr?: string; groupes: Groupe[] };
type Paquet = {
  v: number;
  source: { producteur_affiche: string; licence: string; url: string; releve_le: string };
  scrutins: Detail[];
};
type QagResume = {
  uid: string; n: string; d: string;
  auteur: { ref: string | null; nom: string | null };
  groupe: { nom: string; abrege: string | null; couleur: string };
  ministere: string | null; url: string; lot: number;
};
type Qag = QagResume & { question: string | null; reponse: string | null; reponsePublieeLe: string | null };
type QagIndex = {
  v: number; source: { producteur_affiche: string; licence: string; url: string; releve_le: string };
  total: number; taille_lot: number; questions: QagResume[];
};
type QagPaquet = {
  v: number; source: QagIndex["source"]; lot: number; questions: Qag[];
};
type Index = {
  v: number;
  source: { producteur_affiche: string; licence: string; url: string; releve_le: string };
  total_source: number;
  total_publics: number; tranches?: number;
  taille_lot: number;
  scrutins: Resume[];
};

const position = (p: string) => p === "p" ? "Pour" : p === "c" ? "Contre" : "Abstention";

/* Porteur, 08/12/2026, formulation corrigée (art. 45 de la Constitution ; vie-publique.fr, « procédure législative »). */
const PHRASE_DEUX_CHAMBRES = "Les deux chambres votent les lois. En cas de désaccord, le Gouvernement peut donner le dernier mot à l'Assemblée.";

const MOIS_FR = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

/* 12/11/2026 : le compteur des questions posées, en grand. Compté dans le relevé (un calcul Repère), pour le dernier
   mois dont le relevé contient des questions ; le mois est écrit, et dit s'il n'est pas fini. Sans date, rien. */
function CompteurQuestions({ questions, releve }: { questions: { d: string }[]; releve?: string }) {
  const dates = questions.map(q => q.d).filter(d => /^\d{4}-\d{2}/.test(d)).sort();
  const mois = dates.length ? dates[dates.length - 1].slice(0, 7) : null;
  const n = mois ? dates.filter(d => d.startsWith(mois)).length : 0;
  const affiche = useCompteur(n);
  if (!mois || !n) return null;
  const [a, m] = mois.split("-").map(Number);
  const libelle = `${MOIS_FR[m - 1]} ${a}`;
  const enCours = releve ? releve.slice(0, 7) === mois : false;
  return (
    <View role="group" accessible accessibilityLabel={`${n} question${n > 1 ? "s" : ""} posée${n > 1 ? "s" : ""} au Gouvernement en ${libelle}${enCours ? ", mois en cours" : ""}. Calcul Repère sur le relevé de l'Assemblée nationale.`}
      style={{ flexDirection: "row", alignItems: "center", gap: PAS * 4, padding: PAS * 6, borderRadius: RAYON.carte, backgroundColor: couleurs.carte }}>
      <Ionicons name="chatbubbles-outline" size={28} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
      <View style={{ flex: 1 }}>
        <Text style={[TYPO.chiffre, { fontVariant: ["tabular-nums"] }]}>{affiche.toLocaleString("fr-FR")}</Text>
        <Text style={TYPO.corps}>question{n > 1 ? "s" : ""} posée{n > 1 ? "s" : ""} en {libelle}{enCours ? " (mois en cours)" : ""}</Text>
        <Text style={TYPO.micro}>Calcul Repère sur le relevé de l'Assemblée nationale.</Text>
      </View>
    </View>
  );
}

/* 07/11/2026 : les trois nombres en grand, comme sur l'écran du vote (StatCard, couleurs de vote D24). */
function StatutVote({ detail }: { detail: Detail }) {
  const COULEUR = useCouleurVote();
  return (
    /* V10 (15/12/2026) : seules les parts réellement décomptées. Motion de censure : « pour » seulement (decompteLisible). */
    <View role="group" style={{ flexDirection: "row", gap: PAS * 3 }} accessible accessibilityLabel={decompteLisible(detail).phrase}>
      {decompteLisible(detail).parts.map(p => (
        <StatCard key={p.cle} valeur={p.valeur} libelle={p.cle === "pour" ? "Pour" : p.cle === "contre" ? "Contre" : "Abstention"}
          couleur={p.cle === "pour" ? COULEUR.p : p.cle === "contre" ? COULEUR.c : COULEUR.a} />
      ))}
    </View>
  );
}

/* LA GRILLE DES GROUPES (13/11/2026, retour d'un test sur iPhone : « la liste prend toute la hauteur de
 * l'écran, on doit scroller pendant 3 minutes »).
 *
 * Une liste verticale de dix à douze groupes faisait 700 px et plus sur un iPhone ; la grille à deux
 * colonnes la ramène à six lignes. Chaque cellule porte la pastille du groupe, son nom (tronqué s'il est
 * long) et le décompte sur une deuxième ligne, en plus petit.
 *
 * Les positions individuelles ne tiennent pas dans une cellule de demi-largeur : elles s'ouvrent SOUS la
 * grille, en pleine largeur. Un seul groupe ouvert à la fois — c'est ce qui garde l'écran court.
 * Les couleurs servent à reconnaître un groupe, jamais à dire un vote (invariant 7) : le décompte reste
 * écrit en toutes lettres dans la cellule. */
/* Le decompte d'un groupe. Distinct de `decompte` de @repere/core, qui blanchit TOUT le decompte des
   qu'une part manque : ici, une position absente n'est simplement pas comptee, et ce qui est publie reste
   affiche. `court` n'abrege QUE pour l'oeil ; un lecteur d'ecran entend toujours « abstentions ». */
function decompteDuGroupe(groupe: Groupe, court: boolean, censure = false) {
  const mot = court ? "abst." : "abstentions";
  /* V10.1 P0-1 : pour une motion de censure, seuls les « pour » sont comptés ; « 0 contre » n'est pas un fait. */
  if (censure) return groupe.pour != null ? `${groupe.pour} pour` : "décompte non publié";
  return [groupe.pour != null ? `${groupe.pour} pour` : null, groupe.contre != null ? `${groupe.contre} contre` : null,
    groupe.abstentions != null ? `${groupe.abstentions} ${mot}` : null].filter(Boolean).join(" · ") || "décompte non publié";
}

const censureDe = (sc: { ty?: string } | null | undefined) => /motion de censure/i.test(String((sc && sc.ty) || ""));

function GroupeCellule({ groupe, ouvert, onPress, censure = false }: { groupe: Groupe; ouvert: boolean; onPress: () => void; censure?: boolean }) {
  /* Dans une demi-largeur, « Rassemblement National » devient « Rassemblemen… », qui en dit MOINS que
     « RN ». On affiche donc le sigle quand il est connu (meme table que l'hemicycle, lib/groupes.ts), et
     le nom tronque sinon : un sigle n'est jamais devine, et « Inconnu » n'est jamais montre comme un nom.
     Le nom entier reste lu par un lecteur d'ecran, dans l'etiquette ci-dessous. */
  const sigle = sigleDuNom(groupe.nom);
  const etiquette = sigle === GROUPE_INCONNU ? groupe.nom : sigle;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ expanded: ouvert }}
      aria-expanded={ouvert}
      accessibilityLabel={`${groupe.nom}, ${decompteDuGroupe(groupe, false, censure)}`}
      testID="groupe-cellule"
      style={({ pressed }) => [s.cellule, ouvert && s.celluleOuverte, pressed && enfonce(true)]}
    >
      <View style={s.celluleTete}>
        <View style={[s.groupePoint, { backgroundColor: couleurGroupe(sigle) }]} />
        {/* 26/11/2026 : un nom sans sigle connu passe sur deux lignes au lieu d'être coupé. */}
        <Text style={[s.celluleNom, ouvert && { fontFamily: POLICE.titre }, !censure && sigle !== GROUPE_INCONNU && { flex: 0 }]}>{etiquette}</Text>
        {/* La micro-barre sur la ligne du sigle : une ligne de moins par tuile. Nom sans sigle connu : la barre passe dessous. */}
        {!censure && sigle !== GROUPE_INCONNU ? <View style={{ flex: 1 }}><MicroBarre groupe={groupe} /></View> : null}
      </View>
      {/* 16/12/2026 (porteur, chantier 4.3) : plus de trois colonnes « nombre au-dessus du mot » qui laissaient de grands
          vides. Une micro-barre proportionnelle (pour, contre, abstention, couleurs de vote : un FAIT, invariant 7), puis le
          décompte dense sur une ligne, chaque nombre suivi de son mot écrit (« 12 pour · 3 contre · 1 abst. ») : la
          couleur n'est jamais seule (groupes-grille-web.mjs). Censure : seuls les « pour » sont comptés, pas de barre. */}
      {groupe.pour == null && groupe.contre == null && groupe.abstentions == null
        ? <Text style={s.celluleStats}>décompte non publié</Text>
        : (
          <View style={{ gap: PAS }} accessible={false}>
            {!censure && sigle === GROUPE_INCONNU ? <MicroBarre groupe={groupe} /> : null}
            {/* Espaces insécables dans « 123 pour » : la ligne ne se coupe qu'entre deux positions, jamais entre un nombre
                et son mot. */}
            <Text style={[s.celluleStats, { color: couleurs.encre, fontVariant: ["tabular-nums"] }]}>{decompteDuGroupe(groupe, true, censure).replace(/(\d) /g, "$1\u00a0")}</Text>
          </View>
        )}
    </Pressable>
  );
}

/* La micro-barre d'un groupe : trois segments bout à bout, chacun large de sa part des voix exprimées du groupe. Une
   part nulle ou non publiée n'a pas de segment (jamais une barre minuscule pour un zéro, invariant 5). */
function MicroBarre({ groupe }: { groupe: Groupe }) {
  const COULEUR = useCouleurVote();
  const parts = ([["p", groupe.pour], ["c", groupe.contre], ["a", groupe.abstentions]] as const).filter(([, n]) => typeof n === "number" && n > 0) as [keyof typeof COULEUR, number][];
  const total = parts.reduce((t, [, n]) => t + n, 0);
  if (!total) return null;
  return (
    <View testID="groupe-microbarre" style={{ flexDirection: "row", height: 5, borderRadius: 3, overflow: "hidden", gap: 1 }}>
      {parts.map(([k, n]) => <View key={k} style={{ flex: n / total, backgroundColor: COULEUR[k] }} />)}
    </View>
  );
}

/* Les positions individuelles du groupe ouvert, sous la grille, en pleine largeur. */
function PositionsDuGroupe({ groupe, onFermer, censure = false }: { groupe: Groupe; onFermer: () => void; censure?: boolean }) {
  const fichier = useFichierGroupes(), depParRef = useDepartementParRef(), { choix } = useSelection();
  return (
    <View style={s.positions}>
      <Pressable onPress={onFermer} accessibilityRole="button" accessibilityLabel={`Fermer les positions du groupe ${groupe.nom}`}
        style={({ pressed }) => [s.positionsTete, pressed && enfonce(true)]}>
        <View style={[s.groupePoint, { backgroundColor: couleurGroupe(sigleDuNom(groupe.nom)) }]} />
        <Text style={[s.groupeNom, { flex: 1 }]}>{groupe.nom}</Text>
        <Text style={s.chevron}>−</Text>
      </Pressable>
      <Text style={[s.groupeStats, { paddingHorizontal: PAS * 4 }]}>{decompteDuGroupe(groupe, false, censure)}</Text>
      {groupe.positions.map((p, i) => (
        /* 24/12/2026 : le nom ouvre la fiche. Avant, un nom lu ici était une impasse. Sans nom ou sans table des groupes, texte simple. */
        <Pressable key={p.a + i} disabled={!p.n || !fichier} accessibilityRole={p.n && fichier ? "link" : "text"} accessibilityLabel={`${p.n || p.a}, ${position(p.p)}`}
          onPress={() => { if (p.n && fichier) router.push(ouvrirDepute({ ref: p.a, nom: p.n }, depParRef[p.a], fichier, !!choix)); }}
          style={({ pressed }) => [s.positionLigne, pressed && enfonce(true)]}>
          <Text style={s.positionNom}>{p.n || p.a}</Text>
          <Text style={s.positionValeur}>{position(p.p)}</Text>
          {p.n && fichier ? <Ionicons name="chevron-forward" size={16} color={couleurs.sourd} accessible={false} importantForAccessibility="no" /> : null}
        </Pressable>
      ))}
      {!groupe.positions.length ? <Text style={[TYPO.note, { paddingHorizontal: PAS * 4 }]}>Aucune position individuelle publiée pour ce groupe sur ce scrutin.</Text> : null}
    </View>
  );
}

/* SEGMENTED CONTROL (07/11/2026, style iOS) : une pilule grise, l'onglet actif en blanc cassé.
   Libellés courts à l'écran (une ligne), nom complet pour le lecteur d'écran. */
type Mode = "votes" | "qag" | "qe";
function Onglets({ mode, setMode }: { mode: Mode; setMode: (m: Mode) => void }) {
  const ONGLETS = [
    { cle: "votes" as const, texte: "Votes publics", etiquette: "Votes publics" },
    { cle: "qag" as const, texte: "Orales", etiquette: "Orales : questions au Gouvernement" },
    /* 09/12/2026 (porteur) : les questions écrites des députés, à côté des Questions au Gouvernement. */
    { cle: "qe" as const, texte: "Écrites", etiquette: "Questions écrites" },
  ];
  return (
    <View style={s.onglets} accessibilityRole="tablist">
      {ONGLETS.map(o => (
        <Pressable key={o.cle} onPress={() => setMode(o.cle)} accessibilityRole="tab" accessibilityLabel={o.etiquette}
          accessibilityState={{ selected: mode === o.cle }} aria-selected={mode === o.cle} style={({ pressed }) => [s.onglet, mode === o.cle && s.ongletActif, pressed && enfonce(true)]}>
          <Text style={[s.ongletTexte, mode === o.cle && s.ongletTexteActif]} numberOfLines={1}>{o.texte}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/* Le terme à expliquer sous l'objet d'un vote : sa nature, lue dans l'intitulé officiel. */
const motDuScrutin = (x: Detail) => (/motion de censure/i.test(`${x.ty} ${x.t}`) ? "motion de censure" : ["amendement", "sous-amendement"].includes(natureDuScrutin(x.t)) ? "amendement"
  : /solennel/i.test(x.ty || "") ? "scrutin solennel" : "scrutin");

export default function Scrutins() {
  /* V10.1 P0-2 : l'effectif en exercice, lu dans le fichier des groupes, avec sa date (phraseVotants). */
  const fichierGroupes = useFichierGroupes();
  const effectif = fichierGroupes && fichierGroupes.groupes && fichierGroupes.genere_le
    ? { membres: Object.keys(fichierGroupes.groupes).length, date: fichierGroupes.genere_le } : null;
  /* P0 du 09/12/2026 : l'écran s'abonne au thème ; sans cela, la bascule clair / sombre ne le redessinait pas. */
  useTheme();
  const params = useLocalSearchParams<{ mode?: string; n?: string; question?: string; chambre?: string; q?: string }>();
  const [mode, setMode] = useState<Mode>(params.mode === "qag" ? "qag" : params.mode === "qe" ? "qe" : "votes");
  /* 13/11/2026 (porteur) : « Le Parlement » — une chambre à la fois, l'Assemblée d'abord. */
  const [chambre, setChambreBrut] = useState<Chambre>(params.chambre === "senat" ? "senat" : "an");
  /* 27/12/2026 : l'adresse suit la chambre affichée, et avec elle le titre de l'onglet du navigateur. */
  const setChambre = (c: Chambre) => { setChambreBrut(c); router.setParams({ chambre: c === "senat" ? "senat" : undefined, n: undefined }); };
  const [etat, setEtat] = useState(ETATS.EN_COURS);
  const [qagIndex, setQagIndex] = useState<QagIndex | null>(null);
  const [qagDetail, setQagDetail] = useState<Qag | null>(null);
  const [qagSelection, setQagSelection] = useState<string | null>(null);
  const [qagRecherche, setQagRecherche] = useState("");
  const [index, setIndex] = useState<Index | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  /* V37 bloc 3 : la recherche globale ouvre un scrutin précis (paramètre n). */
  const [selection, setSelection] = useState<string | null>(params.n ?? null);
  const [recherche, setRecherche] = useState("");
  /* 28/11/2026 (retour du testeur William A.) : filtrer par nature de ce qui est voté, lue dans le titre officiel. */
  const [nature, setNature] = useState("tous");
  /* 13/11/2026 : un seul groupe ouvert a la fois — c'est ce qui garde l'ecran court. */
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [chargementDetail, setChargementDetail] = useState(false);
  const [chargementQag, setChargementQag] = useState(false);
  const [qagCharge, setQagCharge] = useState(false);
  /* L'accordéon des questions sur ordinateur (porteur, 08/12/2026) : toutes fermées au départ, une seule ouverte. */
  const [qagOuverte, setQagOuverte] = useState<string | null>(null);

  useEffect(() => {
    chargerScrutinsIndex({ complet: false }).then(r => {
      setEtat(r.etat);
      const d = r.donnees as Index | null;
      setIndex(d);
      if (d?.scrutins?.length) setSelection(prev => prev ?? d.scrutins[d.scrutins.length - 1].n);
    });
  }, []);

  /* 23/12/2026 (ticket 212) : 719 Ko lus sur téléphone alors qu'on regarde les votes ; demandés à l'ouverture de leur onglet. */
  const veutQag = mode === "qag" && chambre === "an";
  useEffect(() => {
    if (!veutQag || qagCharge) return;
    chargerQuestionsGouvernementIndex().then(r => {
      const d = r.donnees as QagIndex | null;
      setQagIndex(d);
      setQagCharge(true);
      if (d?.questions?.length) setQagSelection((params.question && d.questions.find(x => x.uid === params.question)?.uid) || d.questions[d.questions.length - 1].uid);
    });
  }, [veutQag, qagCharge]);

  useEffect(() => {
    if (!qagIndex || !qagSelection) return;
    const resume = qagIndex.questions.find(x => x.uid === qagSelection);
    if (!resume) return;
    let vivant = true;
    setChargementQag(true);
    chargerQuestionGouvernementLot(resume.lot).then(r => {
      if (!vivant) return;
      const paquet = r.donnees as QagPaquet | null;
      setQagDetail(paquet?.questions.find(x => x.uid === qagSelection) || null);
      setChargementQag(false);
    });
    return () => { vivant = false; };
  }, [qagIndex, qagSelection]);

  /* 23/12/2026 (ticket 212) : à l'arrivée, les 200 derniers scrutins (l'index entier : 4,4 Mo à lire). Il part quand on cherche,
     qu'on filtre, ou qu'un lien ouvre un scrutin plus ancien. D'ici là, aucune absence n'est affirmée (invariant 5). */
  const partiel = !!index && !!index.tranches && index.scrutins.length < index.total_publics;
  const veutTout = !!recherche.trim() || nature !== "tous" || (!!index && !!selection && !index.scrutins.some(x => x.n === selection));
  const [panneIndex, setPanneIndex] = useState(false);
  const [essaiIndex, setEssaiIndex] = useState(0);
  useEffect(() => {
    if (!partiel || !veutTout) return;
    let vivant = true;
    setPanneIndex(false);
    chargerScrutinsIndex().then(r => { if (!vivant) return; if (r.donnees) setIndex(r.donnees as Index); else setPanneIndex(true); }, () => { if (vivant) setPanneIndex(true); });
    return () => { vivant = false; };
  }, [partiel, veutTout, essaiIndex]);

  useEffect(() => {
    if (!index || !selection || detail?.n === selection) return;
    const resume = index.scrutins.find(x => x.n === selection);
    if (!resume) return;
    let vivant = true;
    setChargementDetail(true);
    chargerScrutinLot(resume.lot).then(r => {
      if (!vivant) return;
      const paquet = r.donnees as Paquet | null;
      setDetail(paquet?.scrutins.find(x => x.n === selection) || null);
      setChargementDetail(false);
    });
    return () => { vivant = false; };
  }, [index, selection]);

  const visibles = useMemo(() => {
    if (!index) return [];
    const q = recherche.trim().toLocaleLowerCase("fr");
    const parNature = nature === "tous" ? index.scrutins : index.scrutins.filter(x => natureDuScrutin(x.t) === nature);
    const source = q
      ? parNature.filter(x => (x.n + " " + x.t + " " + x.ty).toLocaleLowerCase("fr").includes(q))
      : parNature.slice(-16);
    return source.slice().reverse();
  }, [index, recherche, nature]);

  const qagVisibles = useMemo(() => {
    if (!qagIndex) return [];
    const q = qagRecherche.trim().toLocaleLowerCase("fr");
    const source = q
      ? qagIndex.questions.filter(x => (x.n + " " + (x.auteur.nom || "") + " " + (x.ministere || "")).toLocaleLowerCase("fr").includes(q))
      : qagIndex.questions.slice(-12);
    return source.slice().reverse();
  }, [qagIndex, qagRecherche]);

  const { bureau: panneaux } = useBureau();
  /* 28/12/2026 (lien partagé, mesuré en production) : « /scrutins?n=8706 » n'ouvrait rien sur ordinateur, et la fiche était un écran et demi
     plus bas au téléphone. Le scrutin demandé s'ouvre ; et l'adresse suit le scrutin choisi, pour que « Copier le lien » le désigne. */
  const [ficheOuverte, setFicheOuverte] = useState(!!params.n);
  /* 15/12/2026 (V10.1) : choisir le scrutin DÉJÀ sélectionné (le dernier, ouvert d'office) vidait la fiche sur ordinateur :
     setDetail(null) sans changement de sélection, donc sans rechargement. Panneau vide, mesuré. La fiche ne se vide
     plus que pour un autre scrutin. */
  /* 26/12/2026 (porteur) : la position du fil est gardée quand un vote s'ouvre à sa place, et rendue au retour. */
  const panneauVotes = useRef<ComponentRef<typeof View>>(null), positionDuFil = useRef(0);
  useLayoutEffect(() => { if (panneaux) poserPosition(panneauVotes, ficheOuverte ? 0 : positionDuFil.current); }, [ficheOuverte, panneaux]);
  const choisir = (n: string) => { if (!ficheOuverte) positionDuFil.current = positionLue(panneauVotes); if (n !== selection) { setSelection(n); setDetail(null); } setOuvert(null); setFicheOuverte(true); router.setParams({ n }); };
  const inconnu = !!index && !partiel && !!selection && !index.scrutins.some(x => x.n === selection);
  const demande = useRef(params.n), ancreFiche = useRef<ComponentRef<typeof View>>(null), reduit = useMouvementReduit();
  useEffect(() => {
    if (panneaux || !demande.current || !(inconnu || detail?.n === demande.current)) return;
    demande.current = undefined;
    defilerVers(ancreFiche, reduit);
  }, [panneaux, inconnu, detail, reduit]);
  /* LE PARLEMENT EN DEUX PANNEAUX (porteur, 03/12/2026, décision 5) : en xl (1280 px et plus), la liste des votes à
     gauche, le détail à droite, sans changer de page ; en dessous, la liste puis le détail, comme sur téléphone. */
  /* LE PARLEMENT SUR ORDINATEUR (refonte desktop, porteur, 03/12/2026, décision 8) : dès 1 024 px, l'hémicycle en
     grand à gauche (60 %), le fil des votes à droite (40 %) qui défile seul ; un vote cliqué s'ouvre DANS le panneau
     de droite (retour au fil d'un geste), sans quitter la page. Sur téléphone, la liste puis le détail, comme avant. */
  const liste = index ? (<>
            {/* 27/12/2026 : au téléphone, le nombre de scrutins est déjà dans la phrase d'en-tête ; il ne se répète plus dans une carte. */}
            {panneaux ? <View style={s.resumeEntete}>
                <Text style={TYPO.etiquette}>Votes publics</Text>
                <Text style={s.resumeNombre}>{index.total_publics.toLocaleString("fr-FR")}</Text>
                <Text style={s.resumePhrase}>scrutins publics accessibles dans l'archive</Text>
                {/* 26/12/2026 (porteur) : le producteur et la date à côté du nombre. */}
                <Text style={TYPO.micro}>{index.source.producteur_affiche}, relevé du {dateFr(index.source.releve_le)}</Text>
              </View> : <Text style={TYPO.micro}>{index.source.producteur_affiche}, relevé du {dateFr(index.source.releve_le)}</Text>}

            <TextInput autoComplete="off" inputMode="search" returnKeyType="search"
              value={recherche}
              onChangeText={setRecherche}
              placeholder="Rechercher un scrutin ou un texte"
              placeholderTextColor={couleurs.sourd}
              accessibilityLabel="Rechercher un scrutin"
              style={s.recherche}
            />

            <ScrollView role="group" horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: PAS * 2 }} testID="filtre-nature"
              accessibilityLabel="Filtrer par nature du vote">
              {NATURES_SCRUTIN.map(n => {
                const actif = n.cle === nature;
                return (
                  <Pressable key={n.cle} onPress={() => setNature(n.cle)} accessibilityRole="button" accessibilityState={{ selected: actif }} aria-pressed={actif}
                    accessibilityLabel={`Afficher : ${n.libelle}`}
                    style={({ pressed }) => [s.puce, actif && s.puceActive, pressed && enfonce(true)]}>
                    <Text style={[TYPO.note, { color: actif ? couleurs.sol : couleurs.encre, fontWeight: "600" }]}>{n.libelle}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={TYPO.etiquette}>{recherche || nature !== "tous" ? `${visibles.length}${!recherche && visibles.length === 16 ? " derniers" : ""} résultat${visibles.length > 1 ? "s" : ""}` : "Scrutins récents"}</Text>
            {partiel && veutTout ? (panneIndex ? (
              <LienFleche role="button" testID="scrutins-panne" texte="La liste complète n'est pas arrivée : seuls les plus récents sont cherchés. Réessayer" onPress={() => setEssaiIndex(n => n + 1)} />
            ) : <Text testID="scrutins-attente" style={TYPO.note} accessibilityLiveRegion="polite">{`Recherche dans les plus récents ; la liste complète (${index.total_publics.toLocaleString("fr-FR")}) se charge…`}</Text>) : null}
            {visibles.length === 0 && !partiel ? (
              <Text style={TYPO.note}>Aucun scrutin de cette nature{recherche ? " pour cette recherche" : ""} dans l'archive publiée.</Text>
            ) : null}
            <ScrollView horizontal={!panneaux} showsHorizontalScrollIndicator={false} contentContainerStyle={s.scroller}>
              {visibles.map(x => (
                <Pressable
                  key={x.n}
                  onPress={() => choisir(x.n)}
                  accessibilityRole="button"
                  accessibilityLabel={`Scrutin n°${x.n}, ${dateFr(x.d)} : ${titreLisible(x.t)}`}
                  style={({ pressed }) => [s.selectionCard, panneaux && { width: "100%", minHeight: 88 }, x.n === selection && s.selectionCardActive, pressed && enfonce(true)]}
                >
                  <Text style={TYPO.micro}>{dateFr(x.d)} · n° {x.n}{issueDuScrutin(x) ? ` · ${issueDuScrutin(x)!.libelle}` : ""}</Text>
                  <Text style={s.selectionTitre}>{titreLisible(x.t)}</Text>
                </Pressable>
              ))}
            </ScrollView>
  </>) : null;
  const fiche = inconnu ? (
    <Vide icone="file-tray-outline" titre={`Le scrutin n° ${selection} n'est pas dans l'archive publiée.`} corps="Le numéro est peut-être mal recopié. Repère ne publie que les scrutins de la législature en cours."
      action="Voir le dernier scrutin" onAction={() => index && choisir(index.scrutins[index.scrutins.length - 1].n)} />
  ) : (<>
            {chargementDetail ? (
              <SquelettesListe n={2} hauteur={88} />
            ) : detail ? (
              <View style={s.detail}>
                <Text style={TYPO.etiquette}>{detail.ty} · {dateFr(detail.d)} · scrutin n° {detail.n}</Text>
                <Text style={s.detailTitre} testID="phrase-du-vote" {...niveauTitre(2)}>{phraseDuVote(detail)}</Text>
                <CeQueCaVeutDire mot={motDuScrutin(detail)} />

                <View style={s.blocLecture}>
                  <Text style={TYPO.etiquette}>En bref</Text>
                  {/* V10 (15/12/2026) : le RÉSULTAT d'abord, lu dans le champ publié (jamais déduit des nombres). */}
                  {issueDuScrutin(detail) ? <Text testID="issue-scrutin" style={s.phraseResultat}>{issueDuScrutin(detail)!.libelle}</Text> : null}
                  <Text testID="decompte-scrutin" style={TYPO.corps}>{decompteLisible(detail).phrase}</Text>
                  {/* V10.1 P0-2 (porteur, 15/12/2026) : « X députés ont voté », et l'effectif daté ; jamais d'absents calculés
                      (invariant 8, ADR 0024 non appliquée). */}
                  {phraseVotants(detail, effectif) ? <Text testID="votants-scrutin" style={TYPO.note}>{phraseVotants(detail, effectif)}</Text> : null}
                  <StatutVote detail={detail} />
                  {decompteLisible(detail).note ? <Text testID="note-censure" style={TYPO.note}>{decompteLisible(detail).note}</Text> : null}
                </View>

                {/* « Expliquer simplement » (27/11/2026) : seulement si une explication validée est publiée pour CE scrutin,
                    jamais celle d'un autre texte ; la source officielle reste sous le détail. */}
                {/* 28/11/2026 : la collecte ne reprend PAS le texte des amendements (seulement le titre du scrutin).
                    On le dit, avec le lien officiel ; on ne reconstruit rien. Tâche de collecte au backlog V1.1. */}
                {["amendement", "sous-amendement"].includes(natureDuScrutin(detail.t)) ? (
                  <View style={s.absence} testID="amendement-contenu">
                    <Text style={[TYPO.corps, { fontWeight: "700" }]}>Le contenu de cet amendement n'est pas encore repris par Repère</Text>
                    <Text style={TYPO.note}>L'Assemblée nationale publie son texte et son exposé des motifs. Ouvrez la source officielle du scrutin, en bas de cette fiche, pour le lire.</Text>
                  </View>
                ) : null}

                <ResumeClairDuVote scrutin={detail.n} lienOfficiel={/^https:\/\//.test(detail.url || "") ? detail.url : undefined} />

                <Text style={TYPO.etiquette}>Position des groupes</Text>
                <Text style={TYPO.note}>Touchez un groupe pour voir les députés dont la position est publiée.</Text>
                <View style={s.grille}>
                  {detail.groupes.map(g => (
                    <GroupeCellule key={g.ref} groupe={g} ouvert={ouvert === g.ref} censure={censureDe(detail)}
                      onPress={() => setOuvert(o => (o === g.ref ? null : g.ref))} />
                  ))}
                </View>
                {(() => { const g = detail.groupes.find(x => x.ref === ouvert); return g ? <PositionsDuGroupe groupe={g} censure={censureDe(detail)} onFermer={() => setOuvert(null)} /> : null; })()}

                {(() => { const d = dossierDuScrutin(detail); return d && d.url ? (
                  <View testID="texte-du-scrutin" style={{ gap: PAS }}>
                    <Text style={TYPO.etiquette}>Le texte</Text>
                    <Text style={TYPO.corps}>{d.intitule}</Text>
                    <LienSortant url={d.url} texte="Le dossier complet : texte, rapports, étapes" />
                  </View>
                ) : null; })()}

                <PastilleSource court source={{
                  producteur: index?.source.producteur_affiche,
                  licence: index?.source.licence,
                  url: detail.url,
                  releve: index?.source.releve_le,
                  usage: "Repère reprend les positions individuelles publiées par l'Assemblée nationale pour ce scrutin. Les non-votants et les mises au point ne sont pas republies.",
                }} />
              </View>
            ) : null}
  </>);
  const choisirQag = (uid: string) => { setQagSelection(uid); setQagDetail(null); };

  const enTete = <Stack.Screen options={{ title: "Le Parlement", headerRight: () => <BoutonCopierLien icone /> }} />;
  /* Questions au Gouvernement sur ordinateur (porteur, 08/12/2026) : une LISTE VERTICALE en accordéon (plus de
     carrousel horizontal). Ouverte, une question montre d'abord la Question, avec le nom du député, puis la Réponse. */
  const questionsBureau = !qagIndex ? (
    qagCharge ? (
      <Vide panne titre="Les questions au Gouvernement ne sont pas encore sur cet appareil."
        corps="Repère les republie chaque jour ; elles restent consultables sur le site officiel."
        lien={{ texte: "Voir la source des questions (Assemblée nationale)", url: "https://data.assemblee-nationale.fr/questions/questions-au-gouvernement" }} />
    ) : <SquelettesListe n={3} hauteur={88} />
  ) : (
    <View style={{ gap: PAS * 3 }}>
      <ReleveAncien quoi="Questions au Gouvernement" date={qagIndex.source.releve_le} />
      <TextInput autoComplete="off" inputMode="search" returnKeyType="search" value={qagRecherche} onChangeText={setQagRecherche} placeholder="Rechercher un député ou un ministère"
        placeholderTextColor={couleurs.sourd} accessibilityLabel="Rechercher une question au Gouvernement" style={[s.recherche, { borderWidth: 1, borderColor: TRAIT_FORT, color: couleurs.encre }]} />
      <Text style={TYPO.etiquette}>{qagRecherche ? `${qagVisibles.length} résultat${qagVisibles.length > 1 ? "s" : ""}` : "Questions récentes"}</Text>
      {qagVisibles.map(x => {
        const on = qagOuverte === x.uid;
        const detailPret = on && !chargementQag && qagDetail && qagDetail.uid === x.uid ? qagDetail : null;
        return (
          <View key={x.uid} style={{ borderRadius: RAYON.bloc, borderWidth: 1, borderColor: on ? couleurs.encre : couleurs.trait, backgroundColor: couleurs.sol, overflow: "hidden" }}>
            <Pressable testID="question-accordeon" onPress={() => { if (on) setQagOuverte(null); else { setQagOuverte(x.uid); if (x.uid !== qagSelection) choisirQag(x.uid); } }}
              accessibilityRole="button" accessibilityState={{ expanded: on }} aria-expanded={on}
              accessibilityLabel={`Question de ${x.auteur.nom || "auteur non identifié"}, ${x.ministere || "ministère non précisé"}, ${x.d ? dateFr(x.d) : "date non fournie"}, n° ${x.n}`}
              style={({ pressed }) => [{ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 3, padding: PAS * 4 }, pressed && enfonce(true)]}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras }]}>{x.auteur.nom || "Auteur non identifié"}</Text>
                <Text style={TYPO.note}>{x.ministere || "Ministère non précisé"} · {x.d ? dateFr(x.d) : "Date non fournie"} · n° {x.n}</Text>
              </View>
              <Ionicons name={on ? "chevron-up" : "chevron-down"} size={18} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
            </Pressable>
            {on ? (
              <View style={{ paddingHorizontal: PAS * 4, paddingBottom: PAS * 4, gap: PAS * 4 }}>
                {chargementQag || !detailPret ? <SquelettesListe n={2} hauteur={64} /> : (
                  <>
                    <View testID="question-texte" style={{ gap: PAS * 2 }}>
                      <Text style={TYPO.etiquette}>La question</Text>
                      <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras }]}>{detailPret.auteur.nom || "Auteur non identifié"}{detailPret.groupe?.nom ? ` (${detailPret.groupe.nom})` : ""}</Text>
                      {detailPret.question ? <Text style={TYPO.corps}>{textePropre(detailPret.question)}</Text> : (
                        <Text style={TYPO.note}>Question non disponible dans les données ouvertes. Repère ne la reconstruit pas à partir d'une autre source.</Text>
                      )}
                    </View>
                    <View testID="question-reponse" style={{ gap: PAS * 2 }}>
                      <Text style={TYPO.etiquette}>Réponse du Gouvernement</Text>
                      {detailPret.reponse ? <ReponseResumee plein texte={textePropre(detailPret.reponse) || ""} />
                        : <Text style={TYPO.note}>Aucune réponse textuelle n'est fournie dans ce relevé.</Text>}
                    </View>
                    <PastilleSource court source={{ producteur: qagIndex.source.producteur_affiche, licence: qagIndex.source.licence, url: detailPret.url,
                      releve: qagIndex.source.releve_le, usage: "Repère reprend les informations publiées par l'Assemblée nationale pour cette Question au Gouvernement." }} />
                  </>
                )}
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );

  /* 16/12/2026 (porteur) : sur ordinateur, le Sénat a la même mise en page que l'Assemblée : le sélecteur de chambre à la
     même place, la composition à gauche (même largeur de dessin), la liste des sénateurs à droite. */
  if (panneaux && chambre === "senat") return (
    <EcranBureau testID="page-parlement">
      {enTete}
      <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 6 }}>
        <View style={{ flex: 1, maxWidth: 440 }}>
          <SegmentsStitch testID="choix-chambre" valeurs={[{ cle: "an" as Chambre, texte: "Assemblée nationale" }, { cle: "senat" as Chambre, texte: "Sénat" }]}
            actif={chambre} choisir={setChambre} etiquette="Choisir une chambre du Parlement" />
        </View>
        <LienFleche testID="vers-rapports-publics" icone="reader-outline" texte="Les rapports publics" onPress={() => router.push("/rapports-publics")} />
      </View>
      <PanneauSenat panneaux tete={
        <View style={s.intro}>
          <Text style={TYPO.question} {...niveauTitre(1)}>Le Sénat</Text>
          <Text style={TYPO.note}>348 sièges. Les sénateurs sont élus par environ 160 000 grands électeurs, par moitié tous les trois ans.</Text>
        </View>
      } />
    </EcranBureau>
  );

  if (panneaux && chambre === "an") return (
    <EcranBureau testID="page-parlement">
      {enTete}
      {/* 08/12/2026 (porteur : « fix l'alignement ») : les deux sélecteurs sont le même composant, même hauteur, même ligne. */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 6 }}>
        <View style={{ flex: 1, maxWidth: 440 }}>
          <SegmentsStitch testID="choix-chambre" valeurs={[{ cle: "an" as Chambre, texte: "Assemblée nationale" }, { cle: "senat" as Chambre, texte: "Sénat" }]}
            actif={chambre} choisir={setChambre} etiquette="Choisir une chambre du Parlement" />
        </View>
        <View style={{ flex: 1, maxWidth: 440 }}>
          <SegmentsStitch testID="onglets-parlement" valeurs={[{ cle: "votes" as const, texte: "Votes publics" }, { cle: "qag" as const, texte: "Questions au Gouvernement" }, { cle: "qe" as const, texte: "Questions écrites" }]}
            actif={mode} choisir={setMode} etiquette="Votes, questions au Gouvernement ou questions écrites" />
        </View>
        <LienFleche testID="vers-rapports-publics" icone="reader-outline" texte="Les rapports publics" onPress={() => router.push("/rapports-publics")} />
      </View>
      <Colonnes parts={[6, 4]} testID="colonnes-parlement">
        <Panneau nu testID="panneau-hemicycle">
          <View style={s.intro}>
            <Text style={TYPO.question} {...niveauTitre(1)}>Les votes de l'Assemblée</Text>
            <Text style={TYPO.note}>{index ? `${index.total_publics.toLocaleString("fr-FR")} scrutins publics depuis le début de la législature.` : "Les scrutins publics de la XVIIe législature."}</Text>
          </View>
          {/* La phrase des deux chambres (porteur, 08/12/2026). Formulation corrigée avec son accord : le dernier mot de
              l'Assemblée n'est pas automatique, c'est le Gouvernement qui peut le lui donner (Constitution, art. 45). */}
          <View testID="phrase-deux-chambres" style={{ gap: PAS }}>
            <Text style={[TYPO.corps, { fontFamily: POLICE.texteMoyen }]}>{PHRASE_DEUX_CHAMBRES}</Text>
            <Text style={TYPO.micro}>Constitution, article 45.</Text>
          </View>
          <Hemicycle largeurMax={LARGEUR_HEMICYCLE_BUREAU} siVide={<Vide panne icone="pie-chart-outline" titre="La répartition des sièges n'est pas encore sur cet appareil."
            corps="Repère dessine l'hémicycle d'après la liste officielle des groupes de l'Assemblée ; elle n'a pas pu être chargée cette fois-ci."
            lien={{ texte: "Voir la composition sur le site de l'Assemblée", url: "https://www.assemblee-nationale.fr/dyn/les-groupes-politiques" }} />} />
        </Panneau>
        <Panneau testID="panneau-votes">
          <View ref={panneauVotes} style={{ marginBottom: -PAS * 4 }} />
          {mode === "qe" ? <QuestionsEcrites saisieInitiale={typeof params.q === "string" ? params.q : ""} /> : mode === "qag" ? questionsBureau : !index ? (
          etat === ETATS.EN_COURS ? <SquelettesListe n={3} hauteur={88} /> : (
            <Vide panne icone="file-tray-outline" titre="Les scrutins ne sont pas encore sur cet appareil."
              corps="Sans le relevé détaillé de l'Assemblée, Repère n'affiche aucune position. Les scrutins restent consultables sur le site officiel."
              lien={{ texte: "Voir les scrutins sur le site de l'Assemblée", url: "https://www.assemblee-nationale.fr/dyn/17/scrutins" }} />
          )
          ) : ficheOuverte && selection ? (
            <>
              <Pressable onPress={() => { setFicheOuverte(false); router.setParams({ n: undefined }); }} accessibilityRole="button" testID="retour-fil"
                style={({ pressed }) => [{ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, alignSelf: "flex-start" }, pressed && enfonce(true)]}>
                <Ionicons name="arrow-back" size={18} color={couleurs.lien} accessible={false} importantForAccessibility="no" />
                <Text style={[TYPO.corps, { color: couleurs.lien, fontFamily: POLICE.texteMoyen }]}>Tous les votes</Text>
              </Pressable>
              <View testID="fiche-scrutin">{fiche}</View>
            </>
          ) : <View testID="liste-scrutins" style={{ gap: PAS * 4 }}>{liste}<QuizDePage page="parlement" /></View>}
        </Panneau>
      </Colonnes>
    </EcranBureau>
  );
  return (
    <Page colonnes={!panneaux}>
      {enTete}

      {/* 13/11/2026 (porteur) : une chambre à la fois. Les deux assemblées votent la loi ; l'écran les met
          côte à côte sans les comparer (invariant 3 : aucun rang, aucune note). */}
      <SegmentsStitch valeurs={[{ cle: "an" as Chambre, texte: "Assemblée nationale" }, { cle: "senat" as Chambre, texte: "Sénat" }]}
        actif={chambre} choisir={setChambre} etiquette="Choisir une chambre du Parlement" />

      {chambre === "senat" ? (
        <>
          <View style={s.intro}>
            <Text style={TYPO.question} {...niveauTitre(1)}>Le Sénat</Text>
            <Text style={TYPO.note}>348 sièges. Les sénateurs sont élus par environ 160 000 grands électeurs, par moitié tous les trois ans.</Text>
          </View>
          <PanneauSenat />
          <LienFleche testID="vers-rapports-publics" icone="reader-outline" texte="Les rapports publics" onPress={() => router.push("/rapports-publics")} />
        </>
      ) : (
      <>
      <View style={s.intro}>
        <Text style={TYPO.question} {...niveauTitre(1)}>Les votes de l'Assemblée</Text>
        <Text style={TYPO.note}>
          {index ? `${index.total_publics.toLocaleString("fr-FR")} scrutins publics depuis le début de la législature.`
            : "Les scrutins publics de la XVIIe législature."}
        </Text>
      </View>

      {/* 09/12/2026 (porteur : « je n'ai toujours pas accès aux questions des députés ») : les onglets Votes / Questions
          passent AVANT l'hémicycle ; ils étaient cachés sous lui, un écran plus bas. L'hémicycle reste aux votes. */}
      <Onglets mode={mode} setMode={setMode} />

      {mode === "votes" ? <Hemicycle /> : null}
      {/* 28/12/2026 : sous l'hémicycle, qui reste entier au premier écran d'un petit téléphone (hemicycle-577-web, 360 x 640). */}
      <LienFleche testID="vers-rapports-publics" icone="reader-outline" texte="Les rapports publics" onPress={() => router.push("/rapports-publics")} />
      {mode === "qe" ? <QuestionsEcrites saisieInitiale={typeof params.q === "string" ? params.q : ""} /> : null}

      {mode === "qag" ? (
        !qagIndex ? (
          /* Avant le 11/11/2026 : « Chargement » restait affiché pour toujours quand le relevé n'arrivait pas. */
          qagCharge ? (
            <Vide panne titre="Les questions au Gouvernement ne sont pas encore sur cet appareil."
              corps="Repère les republie chaque jour ; elles restent consultables sur le site officiel."
              lien={{ texte: "Voir la source des questions (Assemblée nationale)", url: "https://data.assemblee-nationale.fr/questions/questions-au-gouvernement" }} />
          ) : <SquelettesListe n={3} hauteur={88} />
        ) : (
          <>
            <View style={s.resumeEntete}>
              <Text style={TYPO.etiquette}>À l'Assemblée</Text>
              <Text style={s.resumeNombre}>{qagIndex.total.toLocaleString("fr-FR")}</Text>
              <Text style={s.resumePhrase}>questions au Gouvernement dans le relevé officiel</Text>
              <ReleveAncien quoi="Questions au Gouvernement" date={qagIndex.source.releve_le} />
            </View>

            <TextInput autoComplete="off" inputMode="search" returnKeyType="search"
              value={qagRecherche}
              onChangeText={setQagRecherche}
              placeholder="Rechercher un député ou un ministère"
              placeholderTextColor={couleurs.sourd}
              accessibilityLabel="Rechercher une question au Gouvernement"
              style={s.recherche}
            />

            {!qagRecherche ? <CompteurQuestions questions={qagIndex.questions} releve={qagIndex.source.releve_le} /> : null}
            <Text style={TYPO.etiquette}>{qagRecherche ? `${qagVisibles.length} résultat${qagVisibles.length > 1 ? "s" : ""}` : "Questions récentes"}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.scroller}>
              {qagVisibles.map(x => (
                <Pressable key={x.uid} onPress={() => choisirQag(x.uid)} accessibilityRole="button"
                  style={({ pressed }) => [s.selectionCard, x.uid === qagSelection && s.selectionCardActive, pressed && enfonce(true)]}>
                  <Text style={TYPO.micro}>{x.d ? dateFr(x.d) : "Date non fournie"} · n° {x.n}</Text>
                  <Text style={s.selectionTitre}>{x.auteur.nom || "Auteur non identifié"}</Text>
                  <Text style={TYPO.note}>{x.ministere || "Ministère non précisé"}</Text>
                </Pressable>
              ))}
            </ScrollView>

            {chargementQag ? <SquelettesListe n={2} hauteur={88} /> : qagDetail ? (
              <View style={s.detail}>
                <Text style={TYPO.etiquette}>Question au Gouvernement · n° {qagDetail.n}</Text>
                <Text style={s.detailTitre}>{qagDetail.auteur.nom || "Auteur non identifié"}</Text>
                <Text style={TYPO.note}>{qagDetail.groupe.nom} · {qagDetail.ministere || "Ministère non précisé"} · {dateFr(qagDetail.d)}</Text>

                {qagDetail.question ? (
                  <View style={s.blocLecture}>
                    <Text style={TYPO.etiquette}>La question</Text>
                    <Text style={TYPO.corps}>{textePropre(qagDetail.question)}</Text>
                  </View>
                ) : (
                  <View style={s.absence}>
                    <Text style={[TYPO.corps, { fontWeight: "700" }]}>Question non disponible dans les données ouvertes</Text>
                    <Text style={TYPO.note}>Repère ne la reconstruit pas à partir d'une autre source.</Text>
                  </View>
                )}

                <View style={s.reponseBloc}>
                  <Text style={TYPO.etiquette}>Réponse du Gouvernement</Text>
                  {qagDetail.reponse ? <ReponseResumee texte={textePropre(qagDetail.reponse) || ""} />
                    : <Text style={TYPO.note}>Aucune réponse textuelle n'est fournie dans ce relevé.</Text>}
                </View>

                <PastilleSource court source={{
                  producteur: qagIndex.source.producteur_affiche,
                  licence: qagIndex.source.licence,
                  url: qagDetail.url,
                  releve: qagIndex.source.releve_le,
                  usage: "Repère reprend les informations publiées par l'Assemblée nationale pour cette Question au Gouvernement.",
                }} />
              </View>
            ) : null}
          </>
        )
      ) : mode === "qe" ? null : (
        !index ? (
          etat === ETATS.EN_COURS ? <SquelettesListe n={3} hauteur={88} /> : (
            <Vide panne icone="file-tray-outline" titre="Les scrutins ne sont pas encore sur cet appareil."
              corps="Sans le relevé détaillé de l'Assemblée, Repère n'affiche aucune position. Les scrutins restent consultables sur le site officiel."
              lien={{ texte: "Voir les scrutins sur le site de l'Assemblée", url: "https://www.assemblee-nationale.fr/dyn/17/scrutins" }} />
          )
        ) : (
          <View style={{ gap: PAS * 4 }}>
            <View testID="liste-scrutins" style={{ gap: PAS * 4 }}>{liste}</View>
            <View ref={ancreFiche} testID="fiche-scrutin">{fiche}</View>
            <QuizDePage page="parlement" />
          </View>
        )
      )}
      </>
      )}
    </Page>
  );
}


const s = feuille(() => StyleSheet.create({
  intro: { gap: PAS, paddingTop: PAS * 2 },
  onglets: { flexDirection: "row", backgroundColor: couleurs.voile, borderRadius: RAYON.pastille, padding: 4 },
  /* 29/12/2026 : à 320 px, trois tiers égaux coupaient « Votes publics » (90 px de texte, 77 de place) en « Votes pu… ».
     Chaque onglet part de la largeur de son texte, puis la place restante se partage. */
  onglet: { minHeight: CIBLE, flexGrow: 1, flexShrink: 1, flexBasis: "auto", borderRadius: RAYON.pastille, alignItems: "center", justifyContent: "center", paddingHorizontal: PAS * 2 },
  ongletActif: { backgroundColor: couleurs.encre, ...OMBRE },
  ongletTexte: { fontFamily: POLICE.texteMoyen, fontSize: 14, lineHeight: 18, color: couleurs.sourd, textAlign: "center" },
  ongletTexteActif: { color: couleurs.sol },
  resumeEntete: {
    backgroundColor: couleurs.carte, borderRadius: RAYON.carte, padding: PAS * 6, gap: 2, ...OMBRE,
  },
  resumeNombre: { ...TYPO.stat, marginTop: PAS },
  resumePhrase: { fontSize: 16, lineHeight: 22, color: couleurs.sourd },
  puce: {
    minHeight: CIBLE, paddingHorizontal: PAS * 4, borderRadius: RAYON.pastille, borderWidth: 1, borderColor: couleurs.trait,
    alignItems: "center", justifyContent: "center", backgroundColor: couleurs.carte,
  },
  puceActive: { backgroundColor: couleurs.encre, borderColor: couleurs.encre },
  recherche: {
    minHeight: CIBLE, backgroundColor: couleurs.carte, borderWidth: 1, borderColor: TRAIT_FORT,
    borderRadius: RAYON.bloc, paddingHorizontal: PAS * 4, color: couleurs.encre, fontSize: 16,
  },
  scroller: { gap: PAS * 2, paddingRight: PAS * 2 },
  selectionCard: {
    width: 230, minHeight: 112, padding: PAS * 4, borderRadius: RAYON.bloc,
    backgroundColor: couleurs.carte, justifyContent: "space-between",
  },
  selectionCardActive: { borderColor: couleurs.encre, borderWidth: 1.5 },
  selectionTitre: { fontFamily: POLICE.titre, fontSize: 16, lineHeight: 21, color: couleurs.encre, marginTop: PAS * 2 },
  detail: { gap: PAS * 4 },
  detailTitre: { fontFamily: POLICE.affiche, fontSize: 28, lineHeight: 32, color: couleurs.encre, letterSpacing: -0.4 },
  blocLecture: {
    backgroundColor: couleurs.carte, borderRadius: RAYON.carte, padding: PAS * 6, gap: PAS * 3, ...OMBRE,
  },
  phraseResultat: { fontFamily: POLICE.titre, fontSize: 20, lineHeight: 26, color: couleurs.encre },
  /* 13/11/2026 : deux colonnes. « 48,5 % » laisse 3 % de gouttiere ; sous 340 px de large, une cellule
     descend d'elle-meme sur sa ligne. La hauteur minimale de 64 px tient la cible tactile. */
  grille: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: PAS * 2 },
  cellule: {
    width: "48.5%", minHeight: 64, justifyContent: "center", gap: PAS,
    backgroundColor: couleurs.carte, borderRadius: RAYON.bloc, borderWidth: 1, borderColor: FILET.n2,
    paddingHorizontal: PAS * 3, paddingVertical: PAS * 2,
  },
  celluleOuverte: { borderWidth: 2, borderColor: couleurs.encre },
  celluleTete: { flexDirection: "row", alignItems: "center", gap: PAS * 2 },
  celluleNom: { flex: 1, fontSize: 16, lineHeight: 20, fontWeight: "700", color: couleurs.encre },
  celluleStats: { fontSize: 14, lineHeight: 17, color: couleurs.sourd },
  groupeTete: { minHeight: 68, flexDirection: "row", alignItems: "center", paddingHorizontal: PAS * 4, paddingVertical: PAS * 3, gap: PAS * 3 },
  groupePoint: { width: 12, height: 12, borderRadius: 6 },
  groupeTexte: { flex: 1, gap: 2 },
  groupeNom: { fontSize: 16, lineHeight: 21, fontWeight: "700", color: couleurs.encre },
  groupeStats: { fontSize: 14, lineHeight: 19, color: couleurs.sourd },
  chevron: { fontSize: 20, lineHeight: 28, color: couleurs.sourd, width: 24, textAlign: "center" },
  positions: { backgroundColor: couleurs.carte, borderRadius: RAYON.carte, borderWidth: 1, borderColor: FILET.n2, paddingBottom: PAS * 2, overflow: "hidden" },
  positionsTete: { minHeight: 56, flexDirection: "row", alignItems: "center", paddingHorizontal: PAS * 4, paddingVertical: PAS * 2, gap: PAS * 3 },
  positionLigne: { minHeight: CIBLE, flexDirection: "row", alignItems: "center", paddingHorizontal: PAS * 4, gap: PAS * 3 },
  positionNom: { flex: 1, fontSize: 16, lineHeight: 20, color: couleurs.encre },
  positionValeur: { fontSize: 14, lineHeight: 19, fontWeight: "700", color: couleurs.sourd },
  absence: { backgroundColor: couleurs.voile, borderRadius: RAYON.bloc, padding: PAS * 4, gap: PAS, },
  boutonSecondaire: { minHeight: 48, borderRadius: RAYON.pastille, alignItems: "center", justifyContent: "center", paddingHorizontal: PAS * 6, backgroundColor: couleurs.voile },
  reponseBloc: { backgroundColor: couleurs.carte, borderRadius: RAYON.carte, padding: PAS * 6, gap: PAS * 3, ...OMBRE },
}));
