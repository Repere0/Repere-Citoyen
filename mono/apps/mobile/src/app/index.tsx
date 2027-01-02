/* OUVERTURE ET CHOIX DE LA COMMUNE — 29/09/2026.
 *
 * Une question, un champ. La liste des communes de la beta (Ile-de-France)
 * arrive en un fichier ; la recherche et l'ordre des resultats sont ceux du
 * site, importes de @repere/core (trouverCommunes) : la meme saisie donne les
 * memes communes sur les deux supports. Les phrases de vide sont celles du
 * site, mot pour mot.
 *
 * 30/10/2026 — REFONTE VISUELLE A TITRE D'ESSAI (direction artistique, sombre).
 * Les cartes glissent horizontalement. La premiere (D18, 30/10/2026) lit la depense
 * par habitant dans les comptes OFGL publies : celle de la commune retenue, sinon
 * celle de Melun, annoncee comme un exemple. La seconde est un vote fige (depute
 * 77-1, scrutin 8706, verifie le 30/10/2026), annonce lui aussi comme un exemple.
 * Le partage n'est plus sur l'accueil : il est sur les ecrans de contexte (src/ui/partage). */
import { noterArrondissement } from "../lib/arrondissement";
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";
import { espacesFines } from "../ui/donnees";
import { useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { Animated, FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { fonctionDepute, mots, motsCible, correspond, chercherCommunes, departementDe, titreLisible, dernierExercice, evolution, parHabitant, repartitionDepenses, dateFr, decompte, ordinal, positionSur, positionsFiables, departementDeIndex } from "@repere/core";
import { COUVERTURE_BETA, chargerCatalogueScrutins, chargerCodesPostaux, chargerCommunesBeta, chargerDepartement, chargerDeputes, chargerIndex, chargerVotes, ETATS, PHRASES } from "../lib/donnees";
import { Bouton, Carte, Texte, Vide } from "../lib/composants";
import { useCommuneChoisie } from "../lib/useCommune";
import { useSelection } from "../lib/selection";
import { useProfil } from "../lib/profil";
import { feuille, ACCENTS, CIBLE, couleurs, FILET_TUILE, JAUGE, OMBRE, PAS, PLAFOND_TEXTE, POLICE, RAYON, TYPO } from "../lib/theme";
import { useTheme } from "../lib/themeChoix";
import { ActuMairie } from "../ui/actu-mairie";
import { groupeDe, useGroupes } from "../lib/groupes";
import { VOTE } from "../ui/partage/donnees";
import { SquelettesListe } from "../ui/squelette";
import { Logo } from "../ui/logo";
import { ChipsThemes } from "../ui/chips-themes";

/* Les six thèmes de l'accueil (14/11/2026, porteur) : des thèmes de @repere/core, pas un de plus. */
const THEMES_ACCUEIL = ["Santé", "École", "Transport", "Environnement", "Sécurité", "Budget"];
import Ionicons from "@expo/vector-icons/Ionicons";
import { RappelElection } from "../ui/rappel-election";
import { DatePublication } from "../ui/fraicheur";
import { DernieresPublications } from "../ui/dernieres-publications";
import { finDePhrase, medianeDeSaTaille, phrasesMoyenne, titreEcart, useMoyenneDepenses } from "../lib/moyenne";
import { contourFaible, SEGMENT_MIN, useCouleurVote } from "../lib/couleur-vote";
import { AvecPicto } from "../ui/picto";
import { libelleGroupe } from "../ui/badge-groupe";
import { Details } from "../ui/details";
import { PourquoiJeVois } from "../ui/pourquoi";
import { SignalerErreur } from "../ui/contact";
import { ModaleExhaustif } from "../ui/modale-exhaustif";
import { METHODE_COMPTES, USAGE_PAR_HABITANT, srcVote } from "../lib/sources";
import { enfonce, useApparition } from "../ui/mouvement";
import { niveauTitre } from "../ui/titre";
import { BandeauDemo } from "../ui/demo";
import { BandeauAlertes } from "../ui/alertes";
import { SemaineNationale } from "../ui/semaine";
import { OMBRE_INTERIEURE_CHAMP, TRAIT_FORT } from "../lib/palette";
import { TableauDeBord } from "../ui/bureau/tableau-de-bord";
import { HeroBureau } from "../ui/bureau/hero";
import { LARGEUR_TABLETTE, useBureau } from "../lib/bureau";
import { SuivezRepere } from "../ui/suivez-repere";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { de, nomPropre, population, que } from "@repere/core";
import { BoutonContour } from "../ui/liens-premium";

/* 09/11/2026 (maquettes Stitch) : l'accueil suit le thème choisi (Néo-Civique clair par défaut,
   Dark Luxury en sombre). Il était sombre en toutes circonstances depuis le 30/10/2026. */
const D = couleurs;
const E = couleurs;

type Ligne = [string, string, string[]];
type Beta = { communes: Record<string, string>; manquantes?: Record<string, string>; source?: { producteur?: string } };
type Index = { departements: { code: string; nom?: string }[]; agregats?: unknown[] };
/* Le chiffre de la carte « L'argent de … » (D18) : lu dans les comptes OFGL publies
   du departement, jamais ecrit dans le code. */
/* V13 bloc B : quatre couches. Le chiffre ; le contexte, DANS la commune (l'exercice
   precedent publie, seulement s'il suit et si le perimetre n'a pas change : core
   evolution) et la commune mediane de la region (D23, A1) ; la consequence,
   lue dans les memes comptes (salaires, investissement par habitant, publies par
   l'OFGL) ; la source. Une couche sans donnee n'est pas affichee. */
type Argent = { nom: string; an: string; depenses: number; pop: number | null; avant: { an: string; depenses: number } | null; repartition: { sal: number; inv: number; aut: number } | null };
/* D21 : le dernier vote publie du depute de la commune retenue. « partagee » : la commune
   est sur plusieurs circonscriptions, le depute depend de l'adresse (aucun n'est choisi). */
type VoteVu = { depute: string; fonction: string; acteur: string; circo: number; position: string; d: string; t: string; dec?: Record<string, string>; lien?: string } | { partagee: number };

/* V13 bloc C : une barre empilee, en vues (aucune bibliotheque). Trois gris de la palette
   sombre, jamais une couleur d'echelon ni de groupe (invariant 7) ; la legende en toutes
   lettres porte le sens, la barre ne fait que le montrer. Masquee au lecteur d'ecran :
   la phrase qui suit dit la meme chose. */
function Barre({ parts }: { parts: { cle: string; valeur: number; couleur: string }[] }) {
  return (
    <View style={s.barre} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {parts.filter(p => p.valeur > 0).map(p => <View key={p.cle} style={{ flex: p.valeur, minWidth: SEGMENT_MIN, backgroundColor: p.couleur, ...contourFaible(p.couleur) }} />)}
    </View>
  );
}
const nombre = (x: unknown) => { const n = Number(x); return Number.isFinite(n) && n >= 0 && x !== null && String(x).trim() !== "" ? n : null; };
const POSITION_MOT: Record<string, string> = { p: "Pour", c: "Contre", a: "Abstention" };
/* NIVEAU 1 DU BUDGET (V28, bloc 3) : la phrase-conclusion est un calcul sur les montants lus,
   jamais un texte écrit à la main. Sans part des salaires, on garde le titre neutre. */
/* Étape 2 (02/12/2026) : l'illustration de la recherche, des pictogrammes neutres (gris, jamais une couleur d'échelon ni de
   parti, invariant 7) autour d'un repère : la mairie, l'argent, le vote, l'école. Décorative, cachée aux lecteurs d'écran. */
const ILLUSTRATION: { i: keyof typeof Ionicons.glyphMap; h: number; g: string }[] = [
  { i: "business-outline", h: 10, g: "14%" },
  { i: "wallet-outline", h: 66, g: "6%" },
  { i: "checkbox-outline", h: 14, g: "78%" },
  { i: "school-outline", h: 70, g: "86%" },
];

const accroche = (a: Argent) => a.repartition
  ? `Sur 100 € dépensés à ${a.nom}, ${a.repartition.sal} € vont aux salaires des agents.`
  : `L'argent ${de(a.nom)}`;
/* Sans commune retenue, la carte montre un exemple, dit comme tel : Melun. */
const EXEMPLE = { insee: "77288", nom: "Melun" };
/* COMMUNES RECENTES, POUR LA SESSION SEULEMENT (bloc D, 30/10/2026) : une variable en
   memoire, perdue a la fermeture de l'application. Rien n'est ecrit sur le telephone :
   la seule cle locale reste repere.departement (invariant 2). */
const RECENTES: { insee: string; nom: string }[] = [];

/* La repartition du scrutin entier (pas la position seule) : pour, contre, abstention. */
function BarreVote({ dec }: { dec?: Record<string, string> | null }) {
  const COULEUR_VOTE = useCouleurVote();
  const p = dec ? nombre(dec.pour) : null, c = dec ? nombre(dec.contre) : null, a = dec ? nombre(dec.abstentions) : null;
  if (p === null || c === null || a === null || p + c + a === 0) return null;
  return (
    <View style={{ gap: PAS * 2 }}>
      <Barre parts={[{ cle: "p", valeur: p, couleur: COULEUR_VOTE.p }, { cle: "c", valeur: c, couleur: COULEUR_VOTE.c }, { cle: "a", valeur: a, couleur: COULEUR_VOTE.a }]} />
      <Text style={s.legende}>L'Assemblée : {decompte(dec)}.</Text>
    </View>
  );
}

/* Le sens du vote : un rond de couleur (D24, un fait) et la position en toutes lettres. */
function SensVote({ cle, texte }: { cle: string; texte: string }) {
  const COULEUR_VOTE = useCouleurVote();
  const couleur = COULEUR_VOTE[cle as keyof typeof COULEUR_VOTE];
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2 }}>
      {couleur ? <View accessibilityElementsHidden importantForAccessibility="no" style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: couleur }} /> : null}
      <Text style={s.vote}>{texte}</Text>
    </View>
  );
}

/* CARTE DU VOTE (V28, bloc 4) — trois niveaux, un seul composant pour le député et pour l'exemple.
 * 1 : la phrase-conclusion, calculée à partir de la position lue ; le sens, en toutes lettres
 *     et avec un rond de couleur (jamais la couleur seule) ; la date et le titre du scrutin.
 * 2 (« Voir plus ») : le décompte du scrutin entier.
 * 3 (« Tout voir ») : le scrutin, le décompte écrit, la façon dont Repère lit la position, le lien. */
const VERBE_VOTE: Record<string, string> = { p: "a voté pour", c: "a voté contre", a: "s'est abstenu" };
/* « 503 députés ont voté pour, aucun contre » : calculé sur le décompte publié ; sans décompte, rien. */
function titreScrutin(dec?: Record<string, string> | null): string | null {
  const p = nombre(dec?.pour), c = nombre(dec?.contre);
  if (p === null || c === null) return null;
  const pour = `${p.toLocaleString("fr-FR")} député${p > 1 ? "s" : ""} ${p > 1 ? "ont" : "a"} voté pour`;
  return c === 0 ? `${pour}, aucun contre` : `${pour}, ${c.toLocaleString("fr-FR")} contre`;
}
function CarteVote({ etiquette, nom, acteur, ligne, position, dec, date, titre, lien, exemple = false }: {
  etiquette: string; nom: string; acteur: string; ligne: string; position: string | null; dec?: Record<string, string> | null;
  date: string; titre: string; lien?: string; exemple?: boolean;
}) {
  const [tout, setTout] = useState(false);
  const groupes = useGroupes();
  return (
    <View style={s.carte}>
      <AvecPicto picto="vote"><Text style={s.etiquette}>{etiquette}</Text></AvecPicto>
      {/* V29 bloc 4 : le titre dit ce que le scrutin a donné, calculé sur son décompte ; le nom du député suit. */}
      <Text style={s.carteTitre}>{titreScrutin(dec) ?? (position ? `${nom} ${VERBE_VOTE[position] ?? "a voté"}.` : `${nom} : position non lue`)}</Text>
      {titreScrutin(dec) && position ? <Text style={[s.legende, { fontWeight: "600" }]}>{nom} {VERBE_VOTE[position] ?? "a voté"}.</Text> : null}
      {/* Groupe inconnu ici : badge gris, aucune couleur de parti (ADR 0001). */}
      {/* 10/12/2026 (porteur : deux écrans) : le groupe et la circonscription sur une même ligne. */}
      <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: PAS * 2 }}>
        <View style={s.badge}><Text style={s.badgeTexte}>{libelleGroupe(groupeDe(acteur, groupes))}</Text></View>
        <Text style={[s.legende, { flexShrink: 1 }]}>{ligne}</Text>
      </View>
      {position ? <SensVote cle={position} texte={POSITION_MOT[position]} /> : <Text style={s.legende}>Le relevé de l'Assemblée ne donne pas de position vérifiable pour ce scrutin.</Text>}
      <View style={{ flexDirection: "row", alignItems: "center", gap: PAS }}>
        {/* 10/12/2026 (deux écrans) : le titre en entier (27/12/2026, porteur : jamais coupé). */}
        <Text style={[s.legende, { flex: 1 }]}>{date} · {titre}</Text>
        <PourquoiJeVois etiquette={exemple ? "l'exemple de vote" : `le vote ${de(nom)}`} couleur={D.encre} fond={D.voile}
          p={{ source: { texte: exemple ? `Assemblée nationale, scrutin n° ${VOTE.n} du ${date}` : `Assemblée nationale, scrutin du ${date}`, lien },
            calcul: "Repère affiche la position du député et le décompte tels que l'Assemblée les publie pour ce scrutin. La position n'est retenue que si les deux relevés de l'Assemblée se correspondent ; sinon, aucune position n'est affichée.",
            ici: exemple ? "Exemple : affiché tant que votre commune n'est pas choisie, pour montrer la carte." : "Affiché parce que c'est le dernier vote publié de votre député." }} />
      </View>
      {/* 10/12/2026 (porteur : deux écrans) : « Tout voir » et « Signaler une erreur » dans le décompte, à un geste. */}
      <Details titre="Décompte du scrutin" couleur={D.encre} lien={D.encre}>
        <BarreVote dec={dec} />
        <Pressable onPress={() => setTout(true)} accessibilityRole="button"
          accessibilityLabel={`Tout voir sur le vote ${de(nom)} : scrutin, décompte, lecture, lien officiel`}
          style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start", ...enfonce(pressed) })}>
          <Text style={[s.legende, { fontSize: 14 }]}>Tout voir : scrutin et lecture</Text>
        </Pressable>
        <SignalerErreur contexte={`le vote ${de(nom)}`} donnee={`${date} · ${titre} · ${exemple ? "exemple" : nom}`} />
      </Details>
      <ModaleExhaustif titre={`Vote ${de(nom)}`} visible={tout} onFermer={() => setTout(false)} sections={[
        { titre: "Le scrutin", contenu: `${date} · ${titre}`, source: "Assemblée nationale" },
        { titre: "Le décompte", contenu: dec ? decompte(dec) : "Le décompte n'est pas publié pour ce scrutin." },
        { titre: "Comment Repère lit la position", contenu: exemple
          ? "Cet exemple est figé : scrutin n° " + VOTE.n + ", vérifié le 30/10/2026. Repère ne l'affiche pas comme le vote d'un député de votre commune."
          : "Repère n'affiche la position d'un député que si les deux relevés de l'Assemblée nationale se correspondent. Sinon, la carte ne montre aucune position." },
        { titre: "Lien officiel", contenu: lien
          ? <Pressable onPress={() => ouvrirLien(lien)} accessibilityRole="link" accessibilityLabel="Le scrutin sur le site de l'Assemblée nationale, ouvre un site externe"
              style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
              <Text style={TYPO.corps}>Le scrutin sur le site de l'Assemblée nationale (site externe)</Text>
            </Pressable>
          : "Aucun lien officiel vérifié pour ce scrutin." },
      ]} />
    </View>
  );
}

/* L'ACCUEIL EN DEUX ÉTAGES (porteur, 16/12/2026, « ultra-compact, premium », ADR 0026).
   1. Les INSTITUTIONS, en accès direct, sans commune : la présidentielle, l'Assemblée nationale, le Sénat. Trois cartes
      côte à côte, plus riches (un pictogramme sur pastille, un badge « 2027 »), sans cadre.
   2. Les ACTIONS, en rangées basses : trouver mes élus, les outils, le quiz. Aucun sous-titre.
   router.push écrit en toutes lettres : le contrôle de parcours (tests/parcours.test.mjs) le lit. Les noms accessibles
   ne changent pas (« Présidentielle 2027 : … », « Trouver mes élus : … », « Outils : … », « Testez votre culture… »). */
/* `part` : la largeur relative de la carte. Mesuré à 390 px : à parts égales, « Présidentielle » (14 px) se coupait en
   plein mot ; le Sénat, nom court, cède sa place. */
const INSTITUTIONS: { ouvrir: () => void; texte: string; badge?: string; etiquette: string; icone: keyof typeof Ionicons.glyphMap; testID: string; part: number }[] = [
  /* 09/11/2026 (porteur) : la tuile ouvre la page de la présidentielle ; le guide « Ma voix » y est à un geste. */
  { ouvrir: () => router.push("/presidentielle-2027"), texte: "Présidentielle", badge: "2027", etiquette: "Présidentielle 2027 : comprendre, voter, vérifier", icone: "flag", testID: "acces-presidentielle", part: 1.4 },
  { ouvrir: () => router.push({ pathname: "/scrutins", params: { chambre: "an" } }), texte: "Assemblée nationale", etiquette: "Assemblée nationale : les députés et les votes publics", icone: "business", testID: "acces-an", part: 1.15 },
  { ouvrir: () => router.push({ pathname: "/scrutins", params: { chambre: "senat" } }), texte: "Sénat", etiquette: "Sénat : les sénateurs, leurs groupes et leurs commissions", icone: "library", testID: "acces-senat", part: 0.8 },
];
const ACTIONS: { ouvrir: () => void; texte: string; etiquette: string; icone: keyof typeof Ionicons.glyphMap }[] = [
  { ouvrir: () => router.push("/elus"), texte: "Trouver mes élus", etiquette: "Trouver mes élus : l'annuaire des élus, du maire au Parlement", icone: "people" },
  /* 02/12/2026 (porteur) : les Outils remplacent « Pour vous » (toujours dans l'onglet « Aujourd'hui »). */
  { ouvrir: () => router.push("/outils"), texte: "Démarches", etiquette: "Démarches : les services publics utiles", icone: "apps" },
  /* 16/12/2026 : le quiz n'a plus de carte pleine largeur ; son nom accessible ne change pas. */
  { ouvrir: () => router.push("/quiz"), texte: "Quiz civique", etiquette: "Quiz civique : testez votre culture civique", icone: "school" },
];
/* Le contenu de la carte de la commune (phrase, élus, projets, bouton), mesuré à 390 et 412 px. */
const HAUTEUR_CARTE_COMMUNE = 290;
/* La phrase de la commune avec sa comparaison : quatre lignes et la source. Gardée tant que la comparaison n'est pas lue. */
const HAUTEUR_SYNTHESE = 122;
/* Cachan : budget, élus et délibérations publiés en données ouvertes ; un exemple complet, choisi pour cela seulement. */
const EXEMPLE_COMMUNE = { insee: "94016", nom: "Cachan" };
const MESSAGE_DONS = "Les dons ouvriront quand l'association sera créée. Merci pour votre soutien.";

/* 02/12/2026 (porteur, onboarding en 3 étapes) : l'application ne s'ouvre PLUS d'elle-même sur « Aujourd'hui » quand une
   commune est retenue (règle du 11/11/2026) : l'accueil est l'étape 3, le tableau de bord, avec « Bonjour », la carte
   de la commune (un geste pour l'ouvrir) et les quatre cartes. */

export default function Accueil() {
  const groupesAccueil = useGroupes();
  const { mode: modeTheme, setChoix: choisirTheme } = useTheme(); /* l'accueil suit le thème : il se redessine quand le lecteur en change */
  const marges = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  /* ADR 0019 (Martine, iPhone SE au plus grand texte) : la marque, la date et trois outils sur une ligne écrasaient
     « Repère » en « Re / pèr / e ». En très grand texte, les outils passent sous la marque. */
  const grandTexte = fontScale >= 1.6;
  const { choix, choisir, retenue } = useSelection();
  const { absent, profil } = useProfil();
  const prenom = profil ? profil.prenom : "";
  /* 13/11/2026 (porteur, ADR 0009) : au premier lancement (aucun profil gardé), l'accueil laisse la place à la
     question du prénom. Seulement depuis l'accueil : un lien ouvert sur une page précise n'est jamais détourné.
     14/11 — test sur iPhone : c'etait un `router.replace` dans un effet. Un ordre de navigation donne pendant
     le premier rendu part avant que la pile d'ecrans soit prete, et il est alors perdu SANS BRUIT : la question
     du prenom ne s'affichait jamais. `<Redirect>` est declaratif — expo-router l'applique quand la pile est
     prete, pas avant. C'est la methode a garder pour toute redirection au montage. */
  const [etat, setEtat] = useState<string>(ETATS.EN_COURS);
  const [beta, setBeta] = useState<Beta | null>(null);
  const [index, setIndex] = useState<Index | null>(null);
  const [filtre, setFiltre] = useState("");
  const { bureau, tablette } = useBureau();
  /* 16/12/2026 : les deux étages de l'accueil apparaissent en fondu court (240 ms) ; rien si « Réduire les animations ». */
  const apparition = useApparition(0);
  const [champActif, setChampActif] = useState(false);
  const [cherche, setCherche] = useState(false);
  const [page, setPage] = useState(0);
  const [essai, setEssai] = useState(0);
  const [argent, setArgent] = useState<Argent | null>(null);
  const [argentLu, setArgentLu] = useState(false);
  const champ = useRef<ComponentRef<typeof TextInput>>(null);
  /* Le maire de la commune affichée, lu dans la même fiche que les comptes (RNE). */
  const [maire, setMaire] = useState<string | null>(null);
  /* 16/12/2026 (brief UI/UX, chantier 4) : le député de la commune, lu dans la même fiche (circonscription) et dans
     deputes.json ; une commune partagée entre plusieurs circonscriptions n'a pas « un » député : on le dit. */
  const [depute, setDepute] = useState<{ nom: string } | { partagee: number } | null>(null);
  /* 23/12/2026 (ticket 212) : tant que les élus ne sont pas lus, leur place est tenue ; la page ne se décale plus. */
  const [elusLus, setElusLus] = useState(false);
  const [voteVu, setVoteVu] = useState<VoteVu | null>(null);
  const [decExemple, setDecExemple] = useState<Record<string, string> | null>(null);
  /* V29 bloc 2a : la position de l'exemple, lue du relevé de l'Assemblée (null si non lisible). */
  const [positionExemple, setPositionExemple] = useState<string | null>(null);
  const [tout, setTout] = useState(false);
  /* 28/12/2026 (porteur) : après une recherche sans résultat, la liste complète peut se limiter à un département. */
  const [depListe, setDepListe] = useState<string | null>(null);
  /* V37 bloc 3 : « Voir toutes les communes » (recherche globale) ouvre la liste complète.
     Le paramètre porte un horodatage : une nouvelle demande est toujours prise en compte. */
  const params = useLocalSearchParams<{ toutes?: string }>();
  useEffect(() => {
    if (params.toutes) { setFiltre(""); setDepListe(null); setTout(true); }
  }, [params.toutes]);
  const [recentes, setRecentes] = useState(() => [...RECENTES]);
  /* Une carte occupe toute la largeur de lecture ; la suivante commence apres un ecart. */
  /* Tablette (bench du 08/12/2026, Claire) : deux cartes côte à côte tiennent entières dans la largeur (plus de carte coupée). */
  const larg = tablette ? Math.floor((Math.min(width, LARGEUR_TABLETTE) - 2 * (PAS * 8) - PAS * 3) / 2) : Math.min(width, 640) - PAS * 8;
  const pas = larg + PAS * 3;

  useEffect(() => {
    let vivant = true;
    setEtat(ETATS.EN_COURS);
    Promise.all([chargerCommunesBeta(), chargerIndex()]).then(([b, i]) => {
      if (!vivant) return;
      if (b.donnees) setBeta(b.donnees as Beta);
      if (i.donnees) setIndex(i.donnees as Index);
      setEtat(b.donnees ? ETATS.SERVI : b.etat);
    });
    return () => { vivant = false; };
  }, [essai]);

  const communes = useMemo<Ligne[]>(
    () => (beta ? Object.entries(beta.communes).map(([insee, nom]) => [insee, nom, motsCible(nom)]) : []),
    [beta],
  );
  const manquantes = useMemo<Ligne[]>(
    () => (beta && beta.manquantes ? Object.entries(beta.manquantes).map(([insee, nom]) => [insee, nom, motsCible(nom)]) : []),
    [beta],
  );
  const cherches = mots(filtre);
  /* Toutes les communes de la beta, de A a Z : l'issue d'une recherche sans resultat. */
  const toutes = useMemo(() => (tout ? communes.filter(c => !depListe || departementDe(c[0]) === depListe).sort((a, b) => a[1].localeCompare(b[1], "fr")) : []), [tout, communes, depListe]);
  /* Les départements couverts, lus dans la liste publiée, dans l'ordre de leur code. */
  const depsCouverts = useMemo(() => [...new Set(communes.map(c => departementDe(c[0])))].filter((d): d is string => !!d && !!departementDeIndex(index, d)?.nom).sort(), [communes, index]);
  /* 12/11/2026 (porteur) : code postal, « st denis », faute de frappe (« melum » -> « Vouliez-vous dire Melun ? »). */
  const [codesPostaux, setCodesPostaux] = useState<Record<string, string[]> | null>(null);
  const cpTape = /^\d{5}$/.test(filtre.trim());
  useEffect(() => {
    if (!cpTape || codesPostaux) return undefined;
    let vivant = true;
    chargerCodesPostaux().then(r => {
      const c = (r.donnees as { codes?: Record<string, string[]> } | null)?.codes;
      if (vivant && c) setCodesPostaux(c);
    });
    return () => { vivant = false; };
  }, [cpTape, codesPostaux]);
  const recherche = useMemo(() => chercherCommunes(communes, filtre, { codesPostaux }), [communes, filtre, codesPostaux]);
  const trouvees = recherche.resultats as Ligne[];
  const suggestions = recherche.suggestions as Ligne[];
  const manquante = cherches.length && !recherche.codePostal ? manquantes.find(([, , c]) => correspond(cherches, c)) : undefined;
  /* 22/12/2026 (invariant 5) : sans la liste, on ne sait pas ; ni « aucune commune », ni « code postal indisponible ». */
  const rien = !!beta && (cherches.length > 0 || !!recherche.codePostal) && trouvees.length === 0 && !manquante && suggestions.length === 0;
  /* Le departement se lit par @repere/core (departementDe), comme sur le site :
     trois chiffres outre-mer (971...), deux ailleurs, 2A/2B en Corse. */
  const nomDep = (code: string) => {
    const d = departementDeIndex(index, code);
    return d && d.nom ? d.nom : "département " + code;
  };

  const ouvrir = (insee: string, nom: string) => {
    const dep = departementDe(insee);
    if (!dep) return;
    choisir({ dep, insee, nom });
    noterArrondissement(insee, filtre);
    const i = RECENTES.findIndex(x => x.insee === insee);
    if (i >= 0) RECENTES.splice(i, 1);
    RECENTES.unshift({ insee, nom });
    RECENTES.length = Math.min(RECENTES.length, 3);
    setRecentes([...RECENTES]);
    /* La recherche se referme une fois la commune choisie : au retour, l'accueil est propre. */
    setFiltre(""); setCherche(false); setTout(false);
    router.push("/chez-vous");
  };

  /* La commune retenue sur ce telephone, si le lecteur l'a demande
     (lib/memoire.ts). Son nom vient de la liste publiee : si elle n'y figure
     plus, on ne propose rien plutot qu'un code nu. */
  const nomRetenue = retenue && beta ? beta.communes[retenue.c] : undefined;
  /* Le compte vient de la lecture partagée de la commune ouverte ; une autre commune ouverte ne prête pas le sien. */
  const { r: ouverte } = useCommuneChoisie();
  const nbProjets = retenue && choix && choix.insee === retenue.c && ouverte.pret && ouverte.projetsLus ? (ouverte.d.faits || []).filter((x: { type: string }) => x.type === "projet").length : 0;

  /* D18 : la commune retenue si le lecteur l'a demande, sinon l'exemple. Si les comptes
     ne donnent pas de depense par habitant, la carte n'est pas affichee. */
  const cible = retenue && nomRetenue ? { insee: retenue.c, nom: nomRetenue } : EXEMPLE;
  useEffect(() => {
    if (!index || !index.agregats) return undefined;
    let vivant = true;
    const dep = departementDe(cible.insee);
    if (!dep) return undefined;
    const exempleIci = cible === EXEMPLE;
    const pDep = chargerDepartement(dep), pDeputes = exempleIci ? null : chargerDeputes();
    /* 23/12/2026 (porteur : « afficher Vos élus plus tôt ») : le maire et le député n'attendent plus les scrutins. */
    Promise.all([pDep, pDeputes]).then(([r, de]) => {
      if (!vivant) return;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const fv = r.donnees ? (r.donnees as any).communes?.[cible.insee] : null;
      setElusLus(true);
      setMaire(fv && fv.maire && typeof fv.maire.nom === "string" ? fv.maire.nom : null);
      const cs = fv ? (Array.isArray(fv.circo) ? fv.circo : fv.circo === null || fv.circo === undefined ? [] : [fv.circo]) : [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const dd: any = de && de.donnees && cs.length === 1 ? (de.donnees as any).deputes?.[dep + "-" + cs[0]] : null;
      setDepute(cs.length > 1 ? { partagee: cs.length } : dd && dd.nom ? { nom: [dd.prenom, dd.nom].filter(Boolean).join(" ") } : null);
    }).catch(() => { if (vivant) setElusLus(true); });
    Promise.all([pDep, pDeputes, chargerCatalogueScrutins(), chargerVotes(dep)]).then(([r, de, ca, vo]) => {
      if (!vivant) return;
      /* LE VOTE (D21) : seulement pour la commune retenue, et seulement si les deux releves
         de l'Assemblee se correspondent (positionsFiables). Sinon, l'exemple, dit comme tel. */
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const fv = r.donnees ? (r.donnees as any).communes?.[cible.insee] : null;
      let vu: VoteVu | null = null;
      if (fv && de && ca && vo && de.donnees && ca.donnees && vo.donnees) {
        const circos = Array.isArray(fv.circo) ? fv.circo : fv.circo === null || fv.circo === undefined ? [] : [fv.circo];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const cat = ca.donnees as any, pos = vo.donnees as any, deps = de.donnees as any;
        if (circos.length > 1) vu = { partagee: circos.length };
        else if (circos.length === 1 && positionsFiables(cat, pos)) {
          const d = deps.deputes && deps.deputes[dep + "-" + circos[0]];
          if (d && d.acteurRef) {
            const tries = [...cat.scrutins].sort((a: { d: string; n: string }, b: { d: string; n: string }) => (b.d + b.n.padStart(6, "0")).localeCompare(a.d + a.n.padStart(6, "0")));
            const sc = tries.find((x: { n: string }) => POSITION_MOT[positionSur(pos, d.acteurRef, x.n) as string]);
            if (sc) vu = { depute: [d.prenom, d.nom].filter(Boolean).join(" ") || d.nom, fonction: fonctionDepute(d), acteur: d.acteurRef, circo: Number(circos[0]), position: positionSur(pos, d.acteurRef, sc.n), d: sc.d, t: sc.t, dec: sc.dec, lien: srcVote(r.donnees as any, sc)?.url ?? undefined };
          }
        }
      }
      setVoteVu(vu);
      /* Le decompte de l'exemple vient du catalogue publie, pas du code. */
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const scEx = ca && ca.donnees ? ((ca.donnees as any).scrutins || []).find((x: { n: string }) => x.n === VOTE.n) : null;
      setDecExemple(scEx && scEx.dec ? scEx.dec : null);
      /* V29 bloc 2a : la position de l'exemple vient du relevé, comme pour un vrai député. Si les deux relevés
         ne se correspondent pas, pas de position : la carte le dit. */
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const posEx: any = ca && ca.donnees && vo && vo.donnees && positionsFiables(ca.donnees as any, vo.donnees as any)
        ? positionSur(vo.donnees as any, VOTE.acteur, VOTE.n) : undefined;
      setPositionExemple(posEx === "p" || posEx === "c" || posEx === "a" ? posEx : null);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const fiche = r.donnees ? (r.donnees as any).communes?.[cible.insee] : null;
      const ex = fiche ? dernierExercice(fiche, index.agregats) : null;
      const hab = ex ? parHabitant(ex.ex) : null;
      const evo = fiche ? evolution(fiche, index.agregats) : null;
      const habAvant = evo && ex && !evo.perimetreChange && evo.an2 === ex.an ? parHabitant(fiche.comptes[evo.an1]) : null;
      setArgent(ex && hab && typeof hab.depenses === "number" ? {
        nom: cible.nom, an: ex.an, depenses: hab.depenses, pop: population(ex.ex),
        avant: habAvant && typeof habAvant.depenses === "number" && evo ? { an: evo.an1, depenses: habAvant.depenses } : null,
        /* 27/11/2026 : sur les montants totaux, comme Finances (avant : par habitant, 1 € d'écart dans 46 communes). */
        repartition: repartitionDepenses(ex.ex),
      } : null);
      setArgentLu(true);
    }).catch(() => { if (vivant) { setArgent(null); setArgentLu(true); } });
    return () => { vivant = false; };
  }, [index, cible.insee, cible.nom]);
  const exemple = cible === EXEMPLE;
  /* D23, A1 : la commune mediane de la region, pour le meme exercice que le chiffre. */
  const moyenne = useMoyenneDepenses(index, departementDe(cible.insee), argent ? argent.an : null);
  /* V10.1 P1-4 : la médiane des communes de sa strate de population (DGCL), plus la médiane brute de la région. */
  /* L'écart à la médiane des communes de sa taille, pour la carte de la commune (16/12/2026) ; null sans médiane de strate. */
  const ecartBrut = argent && moyenne ? titreEcart(argent.depenses, moyenne, { insee: cible.insee, pop: argent.pop }) : null;
  const ecartAccueil = ecartBrut && ecartBrut !== "Le détail des dépenses" ? ecartBrut : null;
  const comparaison = argent && moyenne ? phrasesMoyenne(argent.nom, argent.depenses, moyenne, { insee: cible.insee, pop: argent.pop }) : null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const urlComptes: string | null = (index as any)?.sources?.comptes?.url ?? null;
  /* La répartition de 100 € (salaires, investissement, autres) : la règle unique de core (repartitionDepenses). */
  const repartition = argent ? argent.repartition : null;
  const [budgetTout, setBudgetTout] = useState(false);
  const [donsAnnonces, setDonsAnnonces] = useState(false);

  const phrase = PHRASES[etat as keyof typeof PHRASES] as { titre: string; corps: string; action?: string } | undefined;

  /* PREMIERE OUVERTURE (D15, 30/10/2026) : aucune commune retenue sur ce telephone
     (cle unique repere.departement, invariant 2 : aucune autre cle). L'ecran devient
     l'accueil de bienvenue : grand logo, la phrase, et le champ deja ouvert. Pas
     d'ecran supplementaire : c'est cet ecran qui accueille. */
  const premiere = !retenue;
  const champOuvert = cherche || !!filtre || premiere;
  /* Une recherche en cours (ou la liste A-Z) : l'accueil se retire pour laisser les résultats sous le champ. */
  const recherchant = filtre.trim().length > 0 || tout;

  /* Le député montré : celui de la commune retenue, sinon celui de l'exemple (dit comme tel). */
  const deputeVu = voteVu && "depute" in voteVu ? { nom: voteVu.depute, circo: voteVu.circo, ref: voteVu.acteur } : exemple && !voteVu ? { nom: VOTE.depute, circo: 1, ref: VOTE.acteur as string } : null;
  const depCible = departementDe(cible.insee);
  /* Les cartes glissent horizontalement : le chiffre, puis le vote. Au-dessus (refonte « légère »,
     09/11/2026) : les décideurs du quotidien et la dernière publication de la mairie. */
  const toutVoir = argent ? (
    <>
      <Pressable onPress={() => setBudgetTout(true)} accessibilityRole="button"
        accessibilityLabel={`Tout voir sur le budget ${de(argent.nom)} : méthode, sources, lien officiel`}
        style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start", ...enfonce(pressed) })}>
        <Text style={[s.legende, { fontSize: 14 }]}>Tout voir : méthode et sources</Text>
      </Pressable>
      <SignalerErreur contexte={`le budget ${de(argent.nom)}`} donnee={`${argent.depenses.toLocaleString("fr-FR")} € par habitant en ${argent.an}`} />
    </>
  ) : null;
  const cartes = (
    <>
            {!exemple ? <ActuMairie insee={cible.insee} nom={cible.nom} /> : null}
            <ScrollView role="group" horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={pas}
              accessibilityLabel={argent ? "Cartes à faire défiler : l'argent de la commune, puis un vote" : "Un vote, à titre d'exemple"}
              contentContainerStyle={{ gap: PAS * 3 }}
              onMomentumScrollEnd={e => setPage(Math.round(e.nativeEvent.contentOffset.x / pas))}>
              {argent ? (
                <View testID="carte-carrousel" style={{ width: larg }}>
                  <View style={s.carte}>
                    <AvecPicto picto="budget"><Text style={s.etiquette}>{exemple ? "Un exemple, en attendant votre commune" : "Votre commune"}</Text></AvecPicto>
                    {/* A3 (30/10/2026) : quatre lignes. Titre ; chiffre ; comparaison ; repartition.
                        Puis la source, en pied, cliquable. L'annee precedente et le detail des
                        depenses vivent dans le budget de la commune (argent.tsx). */}
                    {/* NIVEAU 1 (V28, bloc 3) : l'accroche calculée, le chiffre, la source.
                        NIVEAU 2 (« Voir plus ») : comparaison à la médiane régionale, année précédente,
                        répartition. NIVEAU 3 (« Tout voir ») : méthode, source, lien officiel.
                        Rien n'est retiré : ce qui était affiché reste à un geste. */}
                    <Text style={s.carteTitre}>{accroche(argent)}</Text>
                    <View style={{ flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", columnGap: PAS * 2 }}>
                      <Text style={s.chiffre}>{espacesFines(`${argent.depenses.toLocaleString("fr-FR")} €`)}</Text>
                      <Text style={s.legende}>par habitant · {argent.an}</Text>
                      <PourquoiJeVois etiquette={`le montant ${de(argent.nom)}`} couleur={D.encre} fond={D.voile}
                        p={{ source: { texte: `Observatoire des finances et de la gestion publique locales (OFGL), comptes ${argent.an}${(index as any)?.sources?.comptes?.maj ? `, publiés le ${dateFr((index as any).sources.comptes.maj)}` : ""}`, lien: urlComptes },
                          calcul: USAGE_PAR_HABITANT,
                          ici: `Affiché parce que ce sont les comptes publiés les plus récents pour ${argent.nom} (${argent.an}).` }} />
                    </View>
                    {/* 07/11/2026 (maquette Stitch) : la jauge segmentée sort du « Voir plus » ; sa légende
                        écrit chaque part (la couleur ne porte jamais seule le sens). */}
                    {repartition ? (
                      <View style={{ gap: PAS * 2 }}>
                        <Barre parts={[{ cle: "s", valeur: repartition.sal, couleur: JAUGE.salaires }, { cle: "i", valeur: repartition.inv, couleur: JAUGE.investissement }, { cle: "a", valeur: repartition.aut, couleur: JAUGE.autres }]} />
                        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: PAS * 4, rowGap: PAS }}>
                          {[[JAUGE.salaires, `${repartition.sal} € salaires`], [JAUGE.investissement, `${repartition.inv} € investissement`], [JAUGE.autres, `${repartition.aut} € autres`]].map(([c, l]) => (
                            <View key={l} style={{ flexDirection: "row", alignItems: "center", gap: PAS }}>
                              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c, borderWidth: 1, borderColor: D.trait }} />
                              <Text style={s.legende}>{l}</Text>
                            </View>
                          ))}
                        </View>
                      </View>
                    ) : null}
                    {comparaison || argent.avant || repartition ? (
                      <Details titre={moyenne ? titreEcart(argent.depenses, moyenne, { insee: cible.insee, pop: argent.pop }) : "Le détail des dépenses"} couleur={D.encre} lien={D.encre}>
                        {moyenne ? (
                          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                            <Text style={s.contexte}>{comparaison ? comparaison.rapport : ""}</Text>
                            <PourquoiJeVois etiquette={`la comparaison à la commune médiane`} couleur={D.encre} fond={D.voile}
                              p={{ source: { texte: `Observatoire des finances et de la gestion publique locales (OFGL), comptes ${moyenne.an}`, lien: urlComptes },
                                calcul: `Repère classe les ${moyenne.n.toLocaleString("fr-FR")} communes de la région pour ${moyenne.an} selon leur dépense par habitant. La médiane est celle de la commune du milieu : la moitié dépense moins, l'autre moitié plus. Repère calcule cette médiane ; l'OFGL ne la publie pas.`,
                                ici: `Affiché parce ${que(argent.nom)} est la commune retenue et que ses comptes ${moyenne.an} sont publiés, comme ceux des communes de sa région.` }} />
                          </View>
                        ) : null}
                        {argent.avant ? <Text style={s.contexte}>En {argent.avant.an} : {argent.avant.depenses.toLocaleString("fr-FR")} € par habitant</Text> : null}
                        {/* 10/12/2026 (porteur : l'accueil du téléphone en deux écrans) : « Tout voir » et « Signaler une
                            erreur » passent dans le détail, à un geste ; la source reste visible en pied (invariant 4). */}
                        {toutVoir}
                      </Details>
                    ) : toutVoir}
                    <ModaleExhaustif titre={`Budget ${de(argent.nom)}`} visible={budgetTout} onFermer={() => setBudgetTout(false)} sections={[
                      { titre: "Le montant", contenu: `${argent.depenses.toLocaleString("fr-FR")} € par habitant en ${argent.an}. ${USAGE_PAR_HABITANT}`, source: "Observatoire des finances et de la gestion publique locales (OFGL)" },
                      { titre: "La répartition", contenu: repartition ? `Sur 100 € dépensés : ${repartition.sal} € vont aux salaires des agents, ${repartition.inv} € aux investissements, ${repartition.aut} € aux autres dépenses.` : "Les comptes publiés ne permettent pas de calculer cette répartition.", source: "Observatoire des finances et de la gestion publique locales (OFGL)" },
                      { titre: "Comment Repère calcule", contenu: METHODE_COMPTES },
                      { titre: "La comparaison", contenu: comparaison ? comparaison.note : "Pas de commune médiane calculable pour ce budget." },
                      { titre: "Source officielle", contenu: urlComptes
                        ? <Pressable onPress={() => ouvrirLien(urlComptes)} accessibilityRole="link" accessibilityLabel="Les comptes publiés, sur le site de l'OFGL, ouvre un site externe"
                            style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
                            <Text style={TYPO.corps}>Les comptes publiés, sur le site de l'OFGL (site externe)</Text>
                          </Pressable>
                        : "Aucun lien officiel publié." },
                    ]} />
                    <Pressable onPress={() => { if (urlComptes) ouvrirLien(urlComptes); }} accessibilityRole="link"
                      accessibilityLabel="Source : comptes des communes publiés par l'OFGL, ouvre un site externe. Médiane et parts calculées par Repère."
                      style={({ pressed }) => ({ minHeight: 44, justifyContent: "center", ...enfonce(pressed) })}>
                      <Text style={[s.legende, { fontSize: 14 }]}>Source : OFGL · médiane et parts : calcul Repère</Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}
              <View testID="carte-carrousel" style={{ width: larg }}>
                {voteVu && "depute" in voteVu ? (
                  <CarteVote etiquette={`Le dernier vote publié de votre ${voteVu.fonction.toLowerCase()}`} nom={voteVu.depute} acteur={voteVu.acteur}
                    ligne={`${voteVu.fonction} de la ${ordinal(voteVu.circo)} circonscription · ${nomDep(departementDe(cible.insee) || "")}`}
                    position={voteVu.position} dec={voteVu.dec} date={dateFr(voteVu.d)} titre={titreLisible(voteVu.t)} lien={voteVu.lien} />
                ) : voteVu && "partagee" in voteVu ? (
                  <View style={s.carte}>
                    <Text style={s.etiquette}>Votre député</Text>
                    <Text style={s.carteTitre}>Il dépend de votre adresse</Text>
                    <Text style={s.legende}>{cible.nom} est partagée entre {voteVu.partagee} circonscriptions. Repère ne choisit pas un député à votre place : ses votes sont sur l'écran de la commune.</Text>
                  </View>
                ) : (
                  <CarteVote etiquette="Un exemple" nom={VOTE.depute} acteur={VOTE.acteur}
                    ligne="Député de la 1re circonscription de Seine-et-Marne" position={positionExemple} dec={decExemple}
                    date={dateFr(VOTE.date)} titre={titreLisible(VOTE.titre)} exemple />
                )}
              </View>
            </ScrollView>
            <View style={s.points} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {(argent ? [0, 1] : [0]).map(i => <View key={i} style={[s.point, page === i && s.pointActif]} />)}
            </View>
    </>
  );



  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: D.sol }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <FlatList role="main"
        {...MARQUE_DEFILEMENT}
        data={tout && !cherches.length ? toutes : trouvees}
        keyExtractor={l => l[0]}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[s.page, bureau && { maxWidth: 1600, paddingHorizontal: PAS * 10 }, tablette && { maxWidth: LARGEUR_TABLETTE, paddingHorizontal: PAS * 8 }, { paddingTop: marges.top + (bureau ? PAS : PAS * 6), paddingBottom: marges.bottom + (bureau ? 0 : PAS * 6) }]}
        ListHeaderComponent={
          <View style={[s.tete, !bureau && { gap: PAS * 2 }]}>
            {/* L'EN-TÊTE (07/11/2026, refonte de la zone haute) : une barre (marque à gauche, deux
                outils à droite), une ligne d'état discrète (date des données, vue), puis le pitch,
                UNE action principale (chercher une commune) et trois accès rapides en tuiles.
                Avant : sept éléments empilés, quatre styles de lien, le logo seul au milieu. */}
            <View style={[s.barreHaut, grandTexte && { flexDirection: "column", alignItems: "flex-start" }, bureau && { display: "none" }]}>
              {/* Polish (porteur, 25/11/2026) : le logo, la marque et la date des données (invariant 9) ensemble, à gauche ;
                  plus de grand vide entre le logo et la date. */}
              <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 3, flexShrink: 1 }}>
                <Logo size={40} />
                <View style={{ flexShrink: 1 }}>
                  <Text style={s.marque} maxFontSizeMultiplier={PLAFOND_TEXTE.grandTitre}>Repère</Text>
                  <DatePublication badge />
                </View>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: PAS }}>
                {/* 12/11/2026 (porteur) : la bascule clair / sombre, à un geste dès l'accueil. */}
                <Pressable onPress={() => choisirTheme(modeTheme === "sombre" ? "clair" : "sombre")} accessibilityRole="button"
                  accessibilityLabel={modeTheme === "sombre" ? "Passer en mode clair" : "Passer en mode sombre"}
                  style={({ pressed }) => [s.outil, pressed && enfonce(true)]}>
                  <Ionicons name={modeTheme === "sombre" ? "sunny-outline" : "moon-outline"} size={22} color={D.encre} accessible={false} importantForAccessibility="no" />
                </Pressable>
                {/* Step Up (25/11/2026) : les réglages (dont le confort de lecture) ont leur écran, comme depuis les onglets. */}
                <Pressable onPress={() => router.push("/reglages")} accessibilityRole="link" accessibilityLabel="Réglages"
                  style={({ pressed }) => [s.outil, pressed && enfonce(true)]}>
                  <Ionicons name="settings-outline" size={22} color={D.encre} accessible={false} importantForAccessibility="no" />
                </Pressable>
                {/* V37 bloc 3 : la recherche globale (communes, élus, scrutins). */}
                <Pressable onPress={() => router.push("/recherche")} accessibilityRole="button"
                  accessibilityLabel="Ouvrir la recherche : communes, élus, scrutins"
                  style={({ pressed }) => [s.outil, pressed && enfonce(true)]}>
                  <Ionicons name="search-outline" size={22} color={D.encre} accessible={false} importantForAccessibility="no" />
                </Pressable>
              </View>
            </View>
            {/* Invariant 9 : la date des données reste visible, en tête, sans prendre la place du contenu. */}
            {/* Step Up (25/11/2026) : le gros logo, puis la date des données (invariant 9), centrés. */}

            {/* LE PITCH : une citation, en grand. Demande du CEO (30/10/2026) : elle remplace le paragraphe.
                07/11/2026 (porteur) : titre court, les deux questions du produit, mot pour mot. */}
            {/* 07/11/2026 (porteur, refonte globale) : plus de slogan ; la recherche devient le héros.
                Le titre reste pour le lecteur d'écran (un écran sans titre est une impasse). */}
            <Text style={s.titreCache}>Repère, accueil</Text>
            {/* Maquette Stitch « Recherche » (09/11/2026) : l'accroche, au-dessus de la recherche. */}
            {/* 14/11/2026 (porteur, refonte de l'accueil, après le test iPhone). De haut en bas : « Bonjour », le sous-titre,
                LA RECHERCHE (l'action n°1, toujours ouverte), le quiz, les quatre accès, les thèmes. Pendant une recherche,
                tout ce qui n'est pas la recherche s'efface : les résultats viennent juste sous le champ.
                « Bonjour » : le prénom vient de repere.profil, jamais du réseau ; sans prénom, la promesse (V1.1). */}
            {/* 17/11/2026 : en mode démo, une ligne discrète au-dessus de tout, avec « Laisser un avis ». */}
            <BandeauDemo />
            {/* 28/11/2026 (porteur, hotfix H2, accroche A) : à la première ouverture, plus de trois écrans avant la valeur.
                L'accueil EST l'onboarding, comme sur grand écran depuis le 25/11 : l'accroche, puis la recherche de commune.
                Le prénom reste facultatif (Réglages) ; tant qu'il n'est pas donné, l'accroche remplace « Bonjour ». */}
            {/* 02/12/2026 (porteur, onboarding en 3 étapes, après son test sur téléphone). L'étape 1 (le logo, la promesse,
                le prénom) est l'écran de bienvenue de la coquille. Ici : sans commune, l'ÉTAPE 2, « Où habitez-vous ? », une illustration et la
                recherche ; avec une commune, l'ÉTAPE 3, le tableau de bord : « Bonjour », la commune, les quatre cartes. */}
            <View style={[{ gap: PAS }, bureau && { display: "none" }]}>
              {premiere ? (bureau ? null : /* sur ordinateur, la promesse est dans le bloc d'accueil (hero.tsx) */
                <>
                  {/* Bench du 08/12/2026 (Camille, VoiceOver) : cinq icônes sans nom étaient lues. Le dessin est décoratif : caché
                      avec tous ses enfants, sur iOS (accessibilityElementsHidden) comme sur Android. */}
                  <View testID="illustration-commune" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={s.illustration}>
                    <View style={s.illustrationAnneau}>
                      <View style={s.illustrationCoeur}>
                        <Ionicons name="location" size={34} color={D.encre} accessible={false} importantForAccessibility="no" />
                      </View>
                    </View>
                    {ILLUSTRATION.map((x, i) => (
                      <View key={i} style={[s.illustrationPuce, { top: x.h, left: x.g }]}>
                        <Ionicons name={x.i} size={18} color={D.sourd} accessible={false} importantForAccessibility="no" />
                      </View>
                    ))}
                  </View>
                  {prenom ? <Text style={s.bonjour} testID="bonjour">Bonjour {prenom}</Text> : null}
                  {/* 26/12/2026 (porteur) : la promesse est le titre de la page ; la question du champ vient dessous. */}
                  <Text style={s.accrocheA} testID="promesse" maxFontSizeMultiplier={PLAFOND_TEXTE.grandTitre} {...niveauTitre(1)}>La vie publique, près de chez vous.</Text>
                  <Text style={s.sousTitre}>Qui décide dans votre commune, où va l'argent public, ce que votent vos élus.</Text>
                  <Text style={[TYPO.section, { color: D.encre, marginTop: PAS * 2 }]} testID="accroche" {...niveauTitre(2)}>Où habitez-vous ?</Text>
                </>
              ) : (
                <>
                  <Text style={s.bonjour} testID="bonjour" {...(nomRetenue ? {} : niveauTitre(1))}>{prenom ? `Bonjour ${prenom}` : "Bonjour"}</Text>
                  {/* 26/12/2026 (porteur) : l'en-tête porte le choix de la commune, la carte porte la réponse ; « Melun » n'est plus écrit deux
                      fois. Au téléphone, le champ s'ouvre en touchant le nom ; il prenait 66 px au-dessus de la réponse. */}
                  {nomRetenue && retenue ? (
                    <Pressable testID="selecteur-commune" onPress={() => (bureau ? champ.current?.focus() : setCherche(c => !c))} accessibilityRole="button" accessibilityState={{ expanded: bureau || champOuvert }} aria-expanded={bureau || champOuvert}
                      accessibilityLabel={`${nomRetenue}, ${nomDep(departementDe(retenue.c) || retenue.d)} · Île-de-France, votre commune sur cet appareil. Chercher une commune`}
                      style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: PAS * 2, alignSelf: "flex-start", ...enfonce(pressed) })}>
                      <Text style={[TYPO.question, { color: D.encre }]} {...niveauTitre(1)}>{nomRetenue}</Text>
                      <Ionicons name="chevron-down" size={20} color={D.encre} accessible={false} importantForAccessibility="no" />
                      <Text style={[TYPO.note, { color: D.sourd }]}>{`${nomDep(departementDe(retenue.c) || retenue.d)} · Île-de-France`}</Text>
                    </Pressable>
                  ) : retenue && etat === ETATS.EN_COURS ? <View style={{ minHeight: CIBLE }} /> : <Text style={s.slogan} testID="slogan">La vie civique française, décodée.</Text>}
                </>
              )}
            </View>
            {premiere && !bureau ? null : <Text style={s.titreCache}>Où habitez-vous ?</Text>}
            {/* Bureau : la recherche vit dans le bloc d'accueil (ui/bureau/hero.tsx), la même logique. */}
            <HeroBureau actif={bureau} logo={!retenue} compact={!!retenue}>
            {!bureau && !champOuvert ? null : <View {...({ dataSet: { champ: "1" } } as object)} style={[s.champLigne, Platform.OS === "web" && ({ boxShadow: champActif ? `0 0 0 4px ${D.voile}` : OMBRE_INTERIEURE_CHAMP } as object),
              champActif && Platform.OS === "web" && { borderColor: D.encre }, bureau && { minHeight: retenue ? 52 : 64, borderRadius: RAYON.bloc }]}>
              <Ionicons name="search" size={22} color={D.sourd} accessible={false} importantForAccessibility="no" style={{ marginRight: PAS * 2 }} />
              <TextInput autoComplete="off" inputMode="search" ref={champ}
                value={filtre}
                onChangeText={setFiltre}
                onFocus={() => setChampActif(true)}
                onBlur={() => setChampActif(false)}
                placeholder="Votre ville ou code postal"
                placeholderTextColor={D.sourd}
                autoCorrect={false}
                autoCapitalize="none"
                autoFocus={cherche && !premiere}
                returnKeyType="search"
                accessibilityLabel="Où habitez-vous ? Tapez le nom de votre commune"
                style={s.champ}
              />
            </View>}
            </HeroBureau>
            {/* 26/12/2026 (porteur) : sans commune, voir tout de suite ce que Repère montre. Rien n'est retenu sur l'appareil. */}
            {premiere && !recherchant ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: PAS * 3 }}>
                <Pressable onPress={() => ouvrir(EXEMPLE_COMMUNE.insee, EXEMPLE_COMMUNE.nom)} accessibilityRole="link" testID="voir-exemple" accessibilityLabel={`Voir un exemple : ${EXEMPLE_COMMUNE.nom}`}
                  style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start", ...enfonce(pressed) })}>
                  <Text style={[s.note, { color: D.lien, fontFamily: POLICE.texteMoyen }]}>Voir un exemple : {EXEMPLE_COMMUNE.nom}</Text>
                </Pressable>
                {/* 02/01/2027 (porteur) : les engagements de Repère, proposés et jamais imposés (ADR 0042), tant que la question du prénom n'a pas sa réponse. */}
                {absent ? <Pressable onPress={() => router.push("/avant-de-commencer")} accessibilityRole="link" testID="vers-avant" style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
                  <Text style={[s.note, { color: D.lien, fontFamily: POLICE.texteMoyen }]}>Avant de commencer</Text>
                </Pressable> : null}
              </View>
            ) : null}
            {recherchant ? null : bureau ? (
              /* Dashboard desktop (porteur, 25/11/2026) : sur grand écran, les widgets remplacent les tuiles mobiles. */
              <>
                <BandeauAlertes insee={retenue ? retenue.c : null} />
                <TableauDeBord communes={communes} ouvrir={ouvrir} aCommune={!!retenue} />
              </>
            ) : (
              <>
                {/* 28/11/2026 (hotfix H2) : sans commune, la ligne de confidentialité sous la recherche, et PAS de carte
                    d'alertes : elle proposait de « choisir mes sujets » avant même d'avoir une commune (audit du jour). */}
                {premiere ? (
                  <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: PAS * 2 }}>
                    <Text style={s.note}>Pendant la bêta : les communes d'Île-de-France. Sans compte, sans traceur publicitaire.</Text>
                    <Pressable onPress={() => router.push("/confidentialite")} accessibilityRole="link" accessibilityLabel="Lire la page Confidentialité"
                      style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
                      {/* 01/12/2026 (UX-23) : un lien qui se voit comme un lien, par sa forme (un cadenas), jamais par un
                          soulignement (décision du porteur du 09/11/2026, gardée par theme.test.mjs). */}
                      <View style={{ flexDirection: "row", alignItems: "center", gap: PAS }}>
                        <Ionicons name="lock-closed-outline" size={14} color={D.lien} accessible={false} importantForAccessibility="no" />
                        <Text style={[s.note, { color: D.lien, fontFamily: POLICE.texteMoyen }]}>Confidentialité</Text>
                        <Ionicons name="chevron-forward" size={14} color={D.lien} accessible={false} importantForAccessibility="no" />
                      </View>
                    </Pressable>
                  </View>
                ) : null}
                {retenue && nomRetenue ? (
                  /* 09/12/2026 (porteur, « la zone est moche ») : plus d'en-tête en capitales sur deux lignes, ni de point ni
                     d'étiquette « Commune » qui redisait la même chose. Une ligne discrète, puis le nom en grand. */
                  <Carte niveau={1} compacte>
                    {/* 26/12/2026 (porteur) : la phrase qui répond, sans redire le nom ; il est dans l'en-tête. Revient sur « pas de budget à l'accueil »
                        (16/12, 20 h 38). La médiane est celle des communes de sa taille, jamais « de la région » ; aucun adjectif. */}
                    <View testID="synthese-commune" style={{ gap: 2, minHeight: comparaison || (argentLu && !argent) ? 0 : HAUTEUR_SYNTHESE }}>
                      {argent ? <>
                        <Text style={[TYPO.corps, { color: D.encre }]} {...niveauTitre(2)}>
                          {argent.pop ? `${argent.pop.toLocaleString("fr-FR")}\u00a0habitants. ` : ""}En {argent.an}, {cible.insee === "75056" ? "la Ville, à la fois commune et département," : "la commune"} a dépensé <Text style={{ fontFamily: POLICE.texteGras }}>{espacesFines(`${argent.depenses.toLocaleString("fr-FR")} €`)}</Text> par habitant{comparaison && !comparaison.absente ? finDePhrase(comparaison, argent.depenses, medianeDeSaTaille(moyenne, { insee: cible.insee, pop: argent.pop })) : ""}.
                        </Text>
                        <Text style={TYPO.micro}>{`OFGL, comptes ${argent.an}${comparaison && !comparaison.absente && comparaison.ecart ? " · écart : calcul Repère" : ""}`}</Text>
                      </> : argentLu ? <Text style={[TYPO.corps, { color: D.encre }]} {...niveauTitre(2)}>Ses comptes ne permettent pas de dire combien elle dépense par habitant.</Text> : null}
                    </View>
                    {/* 09/12/2026 (porteur, hotfix premium) : un bouton contour avec une flèche, plus une masse blanche. */}
                    {/* 16/12/2026 (porteur, option A puis 3 h 04 : « un budget informatif » plutôt que la part des salaires) : le
                        budget de la commune reste à l'accueil (décision du 10/12) sous forme de deux faits : la dépense par habitant
                        publiée par l'OFGL, puis l'écart à la médiane des communes de sa taille (calcul Repère, annoncé). Sans
                        médiane de strate (Paris, moins de 5 communes) : la seconde ligne se tait. Un seul lien : les comptes. */}
                    {/* 16/12/2026 (brief UI/UX, chantier 4) : « Vos élus à … », une ligne : le maire et le député, leurs
                        initiales, leur rôle écrit ; un toucher ouvre l'annuaire des élus. Aucune photo ici (la fiche porte la
                        photo libre, D27), aucun ordre de mérite. Sans élu publié pour la commune, la ligne ne s'affiche pas. */}
                    {/* Élus et budget dans un même bloc serré : deux lignes-liens, sans le grand écart de la carte. */}
                    {/* 23/12/2026 : la dernière ligne a déjà 14 px de blanc sous son texte ; à 360 px, l'accueil reste sous 1 280 px. */}
                    <View style={{ marginBottom: -PAS * 3 }}>
                    {!exemple && (maire || depute) ? (() => {
                      const parts = [
                        maire ? { nom: nomPropre(maire) as string, role: "maire" } : null,
                        depute && "nom" in depute ? { nom: depute.nom, role: "Assemblée nationale" } : null,
                      ].filter(Boolean) as { nom: string; role: string }[];
                      const phrase = [...parts.map(x => `${x.nom}, ${x.role}`), depute && "partagee" in depute ? `${depute.partagee} députés (commune partagée)` : null].filter(Boolean).join(" · ");
                      return (
                        <Pressable onPress={() => router.push("/elus")} accessibilityRole="link" testID="elus-accueil"
                          accessibilityLabel={`Vos élus à ${nomRetenue} : ${phrase}. Ouvrir l'annuaire des élus`}
                          style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, ...enfonce(pressed) })}>
                          <View style={{ flexDirection: "row" }} accessible={false} importantForAccessibility="no-hide-descendants">
                            {parts.map((x, i) => (
                              <View key={x.nom} style={{ width: 32, height: 32, borderRadius: 16, marginLeft: i ? -8 : 0, alignItems: "center", justifyContent: "center",
                                backgroundColor: D.voile, borderWidth: 2, borderColor: D.carte }}>
                                <Text style={{ fontFamily: POLICE.texteGras, fontSize: 12, color: D.encre }}>{x.nom.split(/[\s-]+/).filter(Boolean).map(m => m[0]).slice(0, 1).join("") + (x.nom.split(/\s+/).slice(-1)[0] || " ")[0]}</Text>
                              </View>
                            ))}
                          </View>
                          <Text style={[TYPO.note, { flex: 1, color: D.encre }]}><Text style={{ color: D.sourd }}>Vos élus : </Text>{phrase}</Text>
                          <Ionicons name="chevron-forward" size={16} color={D.sourd} accessible={false} importantForAccessibility="no" />
                        </Pressable>
                      );
                    })() : !exemple && !elusLus && index ? <View style={{ minHeight: 60 }} /> : null}
                    {/* 16/12/2026, 20 h 38 (porteur) : « sur la page d'accueil, juste les représentants et pas le budget ». Le
                        budget de la commune n'est plus sur l'accueil (remplace la décision du 10/12) ; il est dans Finances,
                        avec sa source, et « Voir ce qui se passe à … » y mène. */}
                    {/* 23/12/2026 (porteur : plus de visibilité, « sans nouveau bloc », ADR 0026 inchangée) : une ligne. Toujours
                        là : le compte s'ajoute quand il est lu, rien ne bouge. Zéro projet : Finances le dit avec sa source. */}
                    <Pressable testID="projets-accueil" accessibilityRole="link" onPress={() => { choisir({ dep: departementDe(retenue.c) || retenue.d, insee: retenue.c, nom: nomRetenue }); router.push({ pathname: "/finances", params: nbProjets ? { detail: "1", liste: "projets" } : { detail: "1" } }); }}
                      accessibilityLabel={`Projets aidés par l'État à ${nomRetenue}${nbProjets ? ` (${nbProjets})` : ""}. Ouvrir le budget`}
                      style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, ...enfonce(pressed) })}>
                      <View style={{ width: 32, alignItems: "center" }}><Ionicons name="construct-outline" size={20} color={D.encre} accessible={false} importantForAccessibility="no" /></View>
                      <Text style={[TYPO.note, { flex: 1, color: D.encre }]}>{`Projets aidés par l'État${nbProjets ? ` (${nbProjets})` : ""}`}</Text>
                      <Ionicons name="chevron-forward" size={16} color={D.sourd} accessible={false} importantForAccessibility="no" />
                    </Pressable>
                    </View>
                    <BoutonContour texte={`Voir ce qui se passe à ${nomRetenue}`} court={nomRetenue.length > 14 ? "Voir ce qui se passe" : undefined} onPress={() => ouvrir(retenue.c, nomRetenue)} />
                    {/* 02/12/2026 : « Oublier » vit dans Réglages ; la carte reste courte, les quatre cartes remontent. */}
                  </Carte>
                ) : null}
                {/* La liste des communes n'est pas encore lue : la carte garde sa place, sans nom ni promesse. */}
                {retenue && !nomRetenue && etat === ETATS.EN_COURS ? <Carte niveau={1} compacte><View style={{ minHeight: HAUTEUR_CARTE_COMMUNE }} /></Carte> : null}
                {/* 16/12/2026 (porteur) : 1. les institutions, en accès direct, avec ou sans commune. */}
                <Animated.View testID="institutions" style={[s.institutions, { opacity: apparition, transform: [{ translateY: apparition.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }]}>
                  {INSTITUTIONS.map(a => (
                    <Pressable key={a.testID} onPress={a.ouvrir} accessibilityRole="link" accessibilityLabel={a.etiquette}
                      testID="tuile-accueil" nativeID={a.testID}
                      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.institution, { flex: a.part }, hovered && { backgroundColor: D.voile }, pressed && enfonce(true)]}>
                      <View style={s.institutionTete}>
                        <View style={s.pastilleIcone}>
                          <Ionicons name={`${a.icone}-outline` as keyof typeof Ionicons.glyphMap} size={20} color={D.encre} accessible={false} importantForAccessibility="no" />
                        </View>
                        {a.badge ? <Text style={s.badgeInstitution}>{a.badge}</Text> : null}
                      </View>
                      <Text style={s.institutionTexte}>{a.texte}</Text>
                    </Pressable>
                  ))}
                </Animated.View>
                {/* 2. les actions, en rangées basses, sans sous-titre. */}
                <Animated.View testID="actions-accueil" style={[s.actions, { opacity: apparition }]}>
                  {ACTIONS.map((a, i) => (
                    <Pressable key={a.texte} onPress={a.ouvrir} accessibilityRole="link" accessibilityLabel={a.etiquette}
                      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.action, i > 0 && s.actionFilet, hovered && { backgroundColor: D.voile }, pressed && enfonce(true)]}>
                      <Ionicons name={`${a.icone}-outline` as keyof typeof Ionicons.glyphMap} size={20} color={D.encre} accessible={false} importantForAccessibility="no" />
                      <Text style={s.actionTexte}>{a.texte}</Text>
                      <Ionicons name="chevron-forward" size={16} color={D.sourd} accessible={false} importantForAccessibility="no" />
                    </Pressable>
                  ))}
                </Animated.View>
                {/* 26/12/2026 (porteur) : l'agenda du Parlement ne dépend pas de la commune ; il s'affiche sans attendre qu'elle soit choisie. */}
                {premiere ? <SemaineNationale /> : null}
                {/* ADR 0013 (25/11/2026) : les alertes locales, à l'ouverture ; 02/12/2026 : sous les quatre cartes. */}
                {premiere ? null : <BandeauAlertes insee={retenue ? retenue.c : null} />}


                {/* Le quiz : une carte pleine largeur, à part des quatre accès (fond civique, bordure d'accent).
                    Sans commune (17/11/2026), il devient l'une des quatre cartes. */}
                {/* 02/12/2026 : le quiz n'a pas d'autre entrée que l'accueil : sa carte reste, avec ou sans commune. */}
                {/* 16/12/2026 : le quiz est la sixième tuile (voir ACCES) ; sa carte pleine largeur est retirée. */}


                {premiere ? (
                  /* 17/11/2026 (porteur) : aucun paiement n'est relié ; le bouton le dit, sans ouvrir de page. */
                  <View style={{ gap: PAS * 2 }}>
                    <Pressable onPress={() => setDonsAnnonces(true)} accessibilityRole="button" testID="soutenir-accueil"
                      accessibilityLabel="Soutenir Repère"
                      style={({ pressed }) => [s.soutenir, pressed && enfonce(true)]}>
                      <Ionicons name="heart-outline" size={20} color={D.encre} accessible={false} importantForAccessibility="no" />
                      <Text style={s.tuileTexte}>Soutenir Repère</Text>
                    </Pressable>
                    {donsAnnonces ? <Text style={[s.note, { textAlign: "center" }]} accessibilityLiveRegion="polite" testID="message-dons">{MESSAGE_DONS}</Text> : null}
                  </View>
                ) : (
                  <>
                    {/* 12/11/2026 (porteur) : les thèmes en un geste ; la recherche s'ouvre filtrée. Six sur l'accueil (14/11). */}
                    <ChipsThemes themes={THEMES_ACCUEIL} ligne />
                    {/* V37 bloc 6 : le rappel de la prochaine élection, s'il tombe dans les 180 jours. */}
                    <RappelElection compact />
                    <DernieresPublications n={2} compact />
                    {/* 16/12/2026 (accueil compact, ADR 0026) : sur téléphone, le carrousel (100 € de la commune, dernier vote du
                        député) redisait l'onglet « Aujourd'hui » ; il reste sur tablette. */}
                    {/* Les actualités de la mairie (flux RSS officiel, ADR 0007) restent sur le téléphone : elles étaient dans
                        le même bloc que le carrousel, retirées par erreur le 16/12 et remises le même jour. */}
                    {tablette ? cartes : !exemple ? <ActuMairie insee={cible.insee} nom={cible.nom} /> : null}
                  </>
                )}
                {/* 28/11/2026 (porteur) : « Suivez Repère » en pied de l'accueil ; rien tant qu'aucune adresse n'est réglée. */}
                <SuivezRepere />
              </>
            )}
            {etat === ETATS.EN_COURS && !beta && filtre.trim() ? <Text style={s.note} accessibilityLiveRegion="polite">La liste des communes se charge…</Text> : null}
            {etat === ETATS.EN_COURS ? <SquelettesListe n={3} hauteur={72} /> : null}
            {etat !== ETATS.SERVI && etat !== ETATS.EN_COURS && phrase ? (
              <Vide icone="location-outline" titre={phrase.titre} corps={phrase.corps}
                action="Réessayer" onAction={() => setEssai(n => n + 1)} />
            ) : null}
            {!bureau && !recherchant && !cherches.length && !tout && recentes.length ? (
              <View style={{ gap: PAS * 2 }}>
                <Text style={s.note}>Ouvertes pendant cette session</Text>
                {recentes.map(c => (
                  <Pressable key={c.insee} onPress={() => ouvrir(c.insee, c.nom)} accessibilityRole="button"
                    accessibilityLabel={`${c.nom}, ouverte pendant cette session`}
                    style={({ pressed }) => [s.resultat, pressed && enfonce(true)]}>
                    <View style={s.pastille} />
                    <Text style={s.resultatNom}>{c.nom}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            {tout && !cherches.length ? (
              <View style={{ gap: PAS * 2 }}>
                <Text style={s.question} {...niveauTitre(1)}>{depListe ? `${nomDep(depListe)} : ${toutes.length} ${toutes.length > 1 ? "communes" : "commune"}, de A à Z` : `Les ${communes.length} communes de la bêta, de A à Z`}</Text>
                <Bouton texte="Fermer la liste" discret onPress={() => setTout(false)} />
              </View>
            ) : null}
            {/* Bureau : le tableau de bord se suffit ; ces rappels vivent dans la FAQ et la page Confidentialité. */}
            {!bureau && etat === ETATS.SERVI && !cherches.length && !tout && !recherchant && !premiere ? (
              <>
                {/* 10/12/2026 (porteur : deux écrans) : la couverture de la bêta et les deux réassurances (« Aucun compte »,
                    « Données publiques ») tiennent dans la ligne de confiance et son détail ; rien n'est retiré. */}
                {/* CE QUE REPERE SAIT DE VOUS : rien. Phrase vraie a la lettre :
                    les adresses se composent par departement (client.js), et la
                    commune n'est gardee que sur demande (lib/memoire.ts). */}
                {/* Audit 5 s (V19) : une ligne ; l'explication complete est dans la FAQ. */}
                <Pressable onPress={() => router.push("/faq")} accessibilityRole="link"
                  accessibilityLabel="Aucun compte, données sourcées. Pourquoi ? Ouvre les questions fréquentes"
                  style={({ pressed }) => [s.confiance, { minHeight: 48, justifyContent: "center" }, pressed && enfonce(true)]}>
                  <Text style={[s.note, { color: D.encre, fontWeight: "500" }]}>Aucun compte, données sourcées. <Text style={{ fontWeight: "400", color: D.sourd }}>Pourquoi ?</Text></Text>
                </Pressable>
                {/* 10/12/2026 (porteur : deux écrans) : « Repère ne sait pas qui vous êtes » et la couverture de la bêta vivent
                    dans la FAQ, à un geste par « Pourquoi ? » (faq.tsx dit déjà le téléchargement par département). */}
              </>
            ) : null}
            {/* V13 bloc D : sous le pitch et la recherche, au-dessus des cartes. Masquee sans fait de moins de 7 jours. */}
            {manquante ? (
              <Vide icone="location-outline" titre={`${manquante[1]} existe bien en Île-de-France : c'est nous qui n'avons pas encore sa fiche.`}
                corps="Les données publiées que Repère lit ne contiennent pas de fiche pour cette commune. Ce n'est pas une erreur de votre part, et ce n'est pas la preuve que la commune n'existe pas."
                action="Chercher une autre commune" onAction={() => setFiltre("")} />
            ) : null}
            {suggestions.length ? (
              /* Une suggestion se propose, elle ne s'applique jamais seule : un toucher met le nom dans le champ. */
              <View accessibilityLiveRegion="polite" style={{ gap: PAS * 2 }}>
                <Text style={s.legende}>Aucune commune ne s'écrit ainsi. Vouliez-vous dire…</Text>
                {suggestions.map(([insee, nom]) => <Bouton key={insee} texte={nom} discret onPress={() => setFiltre(nom)} />)}
                {/* 28/12/2026 (relecture) : « Rouen » proposait trois « Saint-Ouen » sans dire que la bêta s'arrête à l'Île-de-France. */}
                <Text style={s.legende}>{COUVERTURE_BETA}</Text>
              </View>
            ) : null}
            {beta && recherche.codePostal && trouvees.length === 0 && !manquante ? (
              recherche.codePostal.disponible
                ? <Vide icone="location-outline" titre={`Aucune commune d'Île-de-France pour le code postal ${recherche.codePostal.saisi}.`}
                    corps="Pendant la bêta, l'application ne couvre que l'Île-de-France. Vous pouvez aussi taper le nom de la commune."
                    action="Effacer la recherche" onAction={() => setFiltre("")} />
                : <Vide icone="location-outline" titre="La recherche par code postal n'est pas encore disponible."
                    corps="Tapez le nom de la commune : Repère la retrouve même avec une faute de frappe."
                    action="Effacer la recherche" onAction={() => setFiltre("")} />
            ) : null}
            {rien && !recherche.codePostal ? (
              /* 08/10/2026 : « Rien ne correspond » laissait croire que la commune
                 n'existe pas. L'application ne couvre que l'Ile-de-France pendant la
                 beta : c'est une limite de couverture, pas une absence de donnees. */
              <Vide icone="location-outline" titre={`Aucune commune trouvée pour «\u00a0${filtre.trim()}\u00a0».`}
                corps={`Vérifiez l'orthographe ou choisissez un département. ${COUVERTURE_BETA}`}
                action="Effacer la recherche" onAction={() => setFiltre("")} />
            ) : null}
            {(rien || suggestions.length > 0) && !recherche.codePostal ? (
              <>
                <View testID="choix-departement" style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2 }}>
                  {depsCouverts.map(d => <Bouton key={d} texte={`${nomDep(d)} (${d})`} discret onPress={() => { setFiltre(""); setDepListe(d); setTout(true); }} />)}
                </View>
                <Bouton texte="Voir toutes les communes d'Île-de-France" discret onPress={() => { setFiltre(""); setDepListe(null); setTout(true); }} />
              </>
            ) : null}

          </View>
        }
        renderItem={({ item: [insee, nom] }) => (
          <Pressable
            onPress={() => ouvrir(insee, nom)}
            accessibilityRole="button"
            accessibilityLabel={`${nom}, ${nomDep(departementDe(insee) || "")}`}
            accessibilityHint="Ouvre ce qui se passe dans cette commune"
            style={({ pressed }) => [s.resultat, pressed && { backgroundColor: D.voile }]}
          >
            <View style={s.pastille} />
            <Text style={s.resultatNom}>{nom}</Text>
            <Text style={s.resultatDep}>{nomDep(departementDe(insee) || "")}</Text>
          </Pressable>
        )}
      />
    </KeyboardAvoidingView>
  );
}

const s = feuille(() => StyleSheet.create({
  page: { paddingHorizontal: PAS * 4, gap: PAS * 2, maxWidth: 640, width: "100%", alignSelf: "center" },
  tete: { gap: PAS * 4, marginBottom: PAS * 2 },
  /* Taille 26 : la pastille « Chercher » passe sous le logo au lieu de sortir de la marge. */
  barreHaut: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: PAS * 2, paddingVertical: PAS * 2 },
  outil: { width: CIBLE, height: CIBLE, alignItems: "center", justifyContent: "center" },
  /* 16/12/2026 (ADR 0026) : surfaces subtiles, sans filet ; l'ombre douce du mode (aucune en sombre). */
  institutions: { flexDirection: "row", gap: PAS * 2 },
  institution: { flex: 1, minHeight: 96, justifyContent: "space-between", gap: PAS * 2, padding: PAS * 3, borderRadius: RAYON.carte, backgroundColor: D.carte, ...OMBRE },
  institutionTete: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  pastilleIcone: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: D.voile },
  badgeInstitution: { fontFamily: POLICE.titre, fontSize: 12, lineHeight: 16, color: D.encre, paddingHorizontal: PAS * 2, paddingVertical: 2, borderRadius: RAYON.pastille, backgroundColor: D.voile, fontVariant: ["tabular-nums"] },
  institutionTexte: { fontFamily: POLICE.titre, fontSize: 14, lineHeight: 20, color: D.encre },
  actions: { borderRadius: RAYON.carte, backgroundColor: D.carte, overflow: "hidden", ...OMBRE },
  action: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: PAS * 3, paddingHorizontal: PAS * 4 },
  actionFilet: { borderTopWidth: 1, borderTopColor: D.trait },
  actionTexte: { flex: 1, fontFamily: POLICE.texteMoyen, fontSize: 16, lineHeight: 24, color: D.encre },
  slogan: { fontFamily: POLICE.texte, fontSize: 14, lineHeight: 20, color: D.sourd },
  /* Fond D.voile : la teinte demandée par le porteur à 3 unités près, sans couleur hors palette. */
  /* Step Up (25/11/2026) : des cartes aérées, l'icône dans une pastille, une ombre douce au lieu du filet. */
  /* Polish (25/11/2026) : une grille régulière — même hauteur, icône au même endroit, titre sur deux lignes au plus,
     un filet fin au lieu de l'ombre. */
  /* 10/12/2026 (porteur : l'accueil du téléphone en deux écrans) : l'icône sans pastille, au-dessus du texte ; 92 px au
     lieu de 128. L'icône à gauche du texte a été essayée : à 390 px, elle coupait « Trouver mes élus ». */
  tuileIcone: { width: 40, height: 40, borderRadius: RAYON.bloc, backgroundColor: D.voile, alignItems: "center", justifyContent: "center" },
  tuileTexte: { fontFamily: POLICE.titre, fontSize: 16, lineHeight: 24, color: D.encre },
  marque: { fontFamily: POLICE.section, fontSize: 20, lineHeight: 24, letterSpacing: -0.3, color: D.encre },
  /* L'action principale : plus haute, filet plus marqué (refonte du 09/11/2026). */
  chercher: { minHeight: 60, borderRadius: RAYON.bloc, backgroundColor: D.carte, borderWidth: 1.5, borderColor: D.sourd, paddingHorizontal: PAS * 6, flexDirection: "row", alignItems: "center", gap: PAS * 3, marginTop: PAS * 4, ...OMBRE },
  titreCache: { position: "absolute", width: 1, height: 1, overflow: "hidden", opacity: 0 },
  chercherTexte: { fontFamily: POLICE.titre, fontSize: 16, color: D.encre },
  citation: { fontFamily: POLICE.affiche, fontSize: 28, lineHeight: 40, letterSpacing: -0.8, color: D.encre, marginTop: PAS * 6 },
  carte: { gap: PAS * 3, padding: PAS * 4, borderRadius: RAYON.carte, backgroundColor: D.carte, ...OMBRE }, /* 24 -> 16 (10/12/2026, deux écrans ; grille de 4) */
  etiquette: { fontSize: 14, fontWeight: "500", color: D.sourd },
  carteTitre: { fontFamily: POLICE.titre, fontSize: 16, lineHeight: 24, color: D.encre },
  chiffre: { fontFamily: POLICE.donneeForte, fontSize: 28, lineHeight: 34, letterSpacing: -0.5, color: D.encre },
  vote: { fontFamily: POLICE.titre, fontSize: 16, lineHeight: 24, color: D.encre },
  legende: { fontFamily: POLICE.texte, fontSize: 14, lineHeight: 22, color: D.sourd },
  contexte: { fontSize: 16, lineHeight: 21, color: D.encre },
  /* Refonte « légère » : une jauge fine. */
  barre: { flexDirection: "row", height: 6, borderRadius: 3, overflow: "hidden", backgroundColor: D.voile, gap: 2 },
  badge: { alignSelf: "flex-start", paddingHorizontal: PAS * 2, paddingVertical: PAS, borderRadius: RAYON.bloc, backgroundColor: D.voile },
  badgeTexte: { fontSize: 14, fontWeight: "500", color: D.sourd },
  points: { flexDirection: "row", justifyContent: "center", gap: PAS * 2 },
  point: { width: 8, height: 8, borderRadius: 4, backgroundColor: D.trait },
  pointActif: { backgroundColor: E.ville },
  confiance: { gap: PAS, padding: PAS * 4, borderRadius: RAYON.bloc, backgroundColor: D.voile, marginTop: PAS * 2 },
  question: { fontFamily: POLICE.titre, fontSize: 20, lineHeight: 26, color: D.encre, marginTop: PAS * 6 },
  champLigne: {
    /* Step Up (25/11/2026) : un champ calme (filet fin, rayon 16), plus le cadre noir épais de 2 px. */
    /* Polish (25/11/2026) : un champ qui se voit cliquable — filet, légère ombre intérieure sur le web, bord encré au
       focus (plus bas). */
    flexDirection: "row", alignItems: "center", minHeight: 56, borderRadius: RAYON.carte, borderWidth: 1, borderColor: TRAIT_FORT,
    backgroundColor: D.carte, paddingLeft: PAS * 4,
  },
  loupe: { width: 18, height: 18, marginRight: PAS * 2 },
  loupeRond: { position: "absolute", top: 0, left: 0, width: 13, height: 13, borderRadius: 7, borderWidth: 2, borderColor: D.sourd },
  loupeManche: { position: "absolute", right: 0, bottom: 1, width: 7, height: 2, borderRadius: 1, backgroundColor: D.sourd, transform: [{ rotate: "45deg" }] },
  champ: {
    flex: 1, minHeight: CIBLE + 8, paddingHorizontal: PAS * 2, fontSize: 16, color: D.encre, borderRadius: 999,
    /* Sur l'export web, le contour de focus par defaut du navigateur est orange :
       une sixieme couleur (invariant 7). Le contour de l'INPUT est supprime : la barre ENTIERE
       (loupe comprise) prend la couleur de la commune au focus (12/11/2026, Safari : le trait
       interne laissait la loupe en dehors). Sans effet sur iOS et Android. */
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : {}),
  },
  note: { fontFamily: POLICE.texte, fontSize: 14, lineHeight: 22, color: D.sourd },
  /* Polish (porteur, 25/11/2026) : un bonjour discret, aligné à gauche, plus un grand titre centré. */
  bonjour: { fontFamily: POLICE.section, fontSize: 20, lineHeight: 28, letterSpacing: -0.2, color: D.encre },
  /* Accroche A (porteur, 28/11/2026) : 28 px, de l'échelle ECHELLE_TYPO, sur deux lignes au plus à 390 px. */
  /* Étape 2 (02/12/2026) : une illustration de 140 px, faite de vues (aucune image, aucune bibliothèque). */
  illustration: { height: 140, alignItems: "center", justifyContent: "center", marginBottom: PAS * 2 },
  illustrationAnneau: { width: 128, height: 128, borderRadius: 64, borderWidth: 1, borderColor: D.trait, alignItems: "center", justifyContent: "center" },
  illustrationCoeur: { width: 76, height: 76, borderRadius: 38, backgroundColor: D.carte, alignItems: "center", justifyContent: "center", ...OMBRE },
  illustrationPuce: { position: "absolute", width: 40, height: 40, borderRadius: 20, backgroundColor: D.carte, borderWidth: 1, borderColor: D.trait, alignItems: "center", justifyContent: "center" },
  accrocheA: { fontFamily: POLICE.affiche, fontSize: 28, lineHeight: 36, letterSpacing: -0.4, color: D.encre },
  sousTitre: { fontFamily: POLICE.texte, fontSize: 16, lineHeight: 24, color: D.sourd },
  accroche: { fontFamily: POLICE.affiche, fontSize: 20, lineHeight: 30, letterSpacing: -0.2, color: D.encre, marginTop: PAS * 4 },
  soutenir: { minHeight: CIBLE, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: PAS * 2, paddingHorizontal: PAS * 4, borderRadius: RAYON.bloc, borderWidth: 1, borderColor: D.trait, backgroundColor: D.carte, marginTop: PAS * 2 },
  reassurances: { gap: PAS * 2 },
  reassurance: { flexDirection: "row", alignItems: "center", gap: PAS * 2 },
  resultat: {
    minHeight: CIBLE + 8, flexDirection: "row", alignItems: "center", gap: PAS * 3,
    paddingHorizontal: PAS * 4, borderRadius: RAYON.bloc, backgroundColor: D.carte,
    ...OMBRE,
  },
  pastille: { width: 10, height: 10, borderRadius: 5, backgroundColor: E.ville },
  resultatNom: { flex: 1, fontSize: 16, color: D.encre, fontWeight: "500" },
  resultatDep: { fontSize: 14, color: D.sourd, flexShrink: 1, textAlign: "right" },
}));
