/* RECHERCHE GLOBALE — une question, un champ (V37, bloc 3, 31/10/2026).
 *
 * Ouverte par la loupe de l'accueil, en feuille qui monte. Trois sections, dans cet ordre :
 *   - Communes : la liste publiée (bêta, Île-de-France), recherche et ordre du site (trouverCommunes) ;
 *   - Élus : députés, sénateurs, exécutifs régionaux et, avec une commune choisie, les maires et conseillers départementaux de son
 *     département ; au début des mots, puis à une faute près si rien d'autre ne répond (« Élus au nom proche ») ;
 *   - Scrutins : titre et date, comme l'écran « Scrutins publics ».
 *   - Délibérations de la commune choisie et questions écrites (audit V4, R2, 15/12/2026) : chargées à la première
 *     saisie seulement (le paquet du département, l'index des questions), cherchées par les règles de core
 *     (deliberationsCommune, deliberationsNonDisponibles, filtrerQuestions), les mêmes que leurs écrans.
 * Chaque résultat ouvre sa fiche. Aucune donnée nouvelle : chaque lecture est celle d'un écran existant,
 * mise en mémoire pour la session (lib/donnees). Ce qui n'est pas cherché ici : les maires et les
 * conseillers départementaux des AUTRES départements, dont le fichier n'est pas lu ; l'écran le dit. */
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";
import { noterArrondissement } from "../lib/arrondissement";
import { useBasSur } from "../ui/page";
import { CarteListe, Puces } from "../ui/donnees";
import { SquelettesListe } from "../ui/squelette";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Children, createContext, useContext, useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { correspond, correspondFlou, dateFr, departementDe, motsCible, motsRecherche, themesDuTexte, titreLisible, chercherCommunes, deliberationsCommune, deliberationsNonDisponibles, filtrerQuestions, de, motsDuSujet, projetsCommune, montantEngage, saisieDuSujet } from "@repere/core";
import { COUVERTURE_BETA, chargerCodesPostaux, chargerCommunesBeta, chargerDeliberations, chargerDepartement, chargerIndex, chargerProjets, chargerQuestionsEcritesIndex, chargerQuestionsGouvernementIndex, chargerScrutinsIndex, chargerSenateurs, ETATS, PHRASES } from "../lib/donnees";
import { chargerFiches, ficheDuSenateur, fichesDuDepartement, type SenateurPublie } from "../lib/annuaire";
import { useSelection } from "../lib/selection";
import { Bouton, Vide } from "../lib/composants";
import { couleurs, CIBLE, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { enfonce } from "../ui/mouvement";
import { TRAIT_FORT } from "../lib/palette";
import { Loupe } from "../ui/loupe";
import { ChipsThemes } from "../ui/chips-themes";
import type { Fiche } from "../types/annuaire";
import { niveauTitre } from "../ui/titre";
/* Lu par un lecteur d'écran, invisible à l'œil : hors du cadre, sans opacité nulle ni « display: none ». */
const HORS_ECRAN = { position: "absolute", width: 1, height: 1, overflow: "hidden", left: -10000, top: 0 } as const;
import { LiensTextes } from "../ui/pied-de-page";
import { useTheme } from "../lib/themeChoix";
import { pagesPour } from "../lib/pages";

/* Au plus cette quantité par section : le lecteur affine plutôt que de faire défiler une liste de mille lignes. */
/* P1.2 (porteur, 29/12/2026) : trois résultats visibles par groupe, un compteur dans le titre, « Voir tout » déplie le groupe
   sur place (jusqu'à PAR_SECTION) ; un sommaire en tête mène à chaque groupe. */
const VISIBLES = 3;
const PAR_SECTION = 50;
type Groupes = { ouverts: Set<string>; basculer: (titre: string) => void; poser: (titre: string, y: number) => void };
const GroupesCtx = createContext<Groupes>({ ouverts: new Set(), basculer: () => {}, poser: () => {} });

type Ligne = [string, string, string[]]; /* [code INSEE, nom, mots de recherche] : la forme de trouverCommunes */
type Elu = Fiche & { cible: string[]; cibleNom: string[] };
/* UN ÉLU PAR SA FONCTION (porteur, 29/12/2026, P1.3). Mesuré : « maire melun » trouvait le maire, « maire de Melun » ne
   trouvait rien (le petit mot « de » devait correspondre à un mot), « présidente de région » non plus (la fonction s'écrit
   « Président(e) », que l'index découpe en « president » et « e »). Ici seulement, pour les élus : les petits mots ne
   comptent pas, et un mot au féminin trouve sa forme épicène. Un nom propre (« Le Pen », « Da Silva ») garde son
   article : on ne retire un petit mot que s'il reste au moins un autre mot. */
const PETITS_MOTS = new Set(["de", "du", "des", "d", "la", "le", "les", "l", "en", "au", "aux", "a", "et"]);
const correspondElu = (cherches: string[], cible: string[]) => {
  const utiles = cherches.filter(m => !PETITS_MOTS.has(m));
  const mots = utiles.length ? utiles : cherches;
  return mots.every(m => cible.some(w => w.startsWith(m) || (m.length > 4 && m.endsWith("e") && w === m.slice(0, -1))))
    || correspond(cherches, cible);
};
const enElus = (fiches: Fiche[]): Elu[] => fiches.map(f => ({ ...f, cible: motsCible(`${f.nom} ${f.fonction} ${f.lieu}`), cibleNom: motsCible(f.nom) }));
type Scrutin = { n: string; t: string; d?: string; cible: string[] };
type Question = { uid: string; n: string; d?: string; ministere: string | null; auteur?: { nom?: string | null }; cible: string[] };
type Charge<T> = { etat: string; liste: T[] };
type Decision = { id: string; insee: string; date: string; sujet: string; matiere?: string | null; numero?: string | null };
type Projet = { annee: number; dispositif?: string; intitule: string; subvention?: number };
type SourceProjets = { producteur?: string; licence?: string; mis_a_jour_le?: string };
type QuestionEcrite = { uid: string; n: string; d?: string; ministere?: string | null; analyse?: string | null; auteur?: { nom?: string | null } };
/* Questions écrites : au plus tant de correspondances comptées (filtrerQuestions part des plus récentes). */
const MAX_QE = 500;
type Departement = { code: string; nom?: string };

const EN_COURS = ETATS.EN_COURS as string;

/* 07/11/2026 : un résultat est une carte de liste (icône de sa catégorie, pression, chevron). */
function Resultat({ etiquette, titre, detail, onPress, icone }: { etiquette: string; titre: string; detail: string; onPress: () => void; icone: keyof typeof Ionicons.glyphMap }) {
  return (
    <CarteListe onPress={onPress} etiquette={etiquette} titre={titre} icone={icone}>
      <Text style={TYPO.note}>{detail}</Text>
    </CarteListe>
  );
}

/* Une section : son titre, et soit ses résultats, soit l'état de sa source (chargement ou panne). */
function Section({ titre, source, total, children }: { titre: string; source: string; total: number; children: React.ReactNode }) {
  const phrase = PHRASES[source as keyof typeof PHRASES] as { titre: string } | undefined;
  const { ouverts, basculer, poser } = useContext(GroupesCtx);
  const elements = Children.toArray(children), ouvert = ouverts.has(titre), pliable = source === ETATS.SERVI && elements.length > VISIBLES;
  const entete = `${titre}${source === ETATS.SERVI && total ? ` (${total})` : ""}`;
  return (
    <View testID="groupe-recherche" style={{ gap: PAS * 2 }} onLayout={e => poser(titre, e.nativeEvent.layout.y)}>
      {pliable ? (
        <Pressable onPress={() => basculer(titre)} accessibilityRole="button" accessibilityState={{ expanded: ouvert }} aria-expanded={ouvert}
          style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
          <Text testID="titre-groupe" style={TYPO.etiquette} {...niveauTitre(2)}>{entete}</Text>
        </Pressable>
      ) : <Text testID="titre-groupe" style={TYPO.etiquette} {...niveauTitre(2)}>{entete}</Text>}
      {source === EN_COURS ? <SquelettesListe n={2} hauteur={64} /> : null}
      {source !== EN_COURS && source !== ETATS.SERVI && phrase ? <Text style={TYPO.note}>{phrase.titre}</Text> : null}
      {source === ETATS.SERVI ? (ouvert ? elements : elements.slice(0, VISIBLES)) : null}
      {pliable ? (
        <Pressable testID="voir-tout" onPress={() => basculer(titre)} accessibilityRole="button" accessibilityState={{ expanded: ouvert }} aria-expanded={ouvert}
          style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start", ...enfonce(pressed) })}>
          <Text style={{ color: couleurs.lien, fontFamily: POLICE.texteMoyen }}>{ouvert ? `Réduire : ${titre}` : `Voir tout : ${titre} (${total})`}</Text>
        </Pressable>
      ) : null}
      {source === ETATS.SERVI && ouvert && total > PAR_SECTION ? (
        <Text style={TYPO.note}>Les {PAR_SECTION} premiers sur {total}. Affinez la recherche pour voir les autres.</Text>
      ) : null}
    </View>
  );
}

export default function Recherche() {
  /* P0 du 09/12/2026 : l'écran s'abonne au thème ; sans cela, la bascule clair / sombre ne le redessinait pas. */
  useTheme();
  const { choisir, choix } = useSelection();
  const [filtre, setFiltre] = useState("");
  /* 12/11/2026 (porteur) : un thème, choisi sur l'accueil ou ici, filtre les scrutins et les questions. */
  const params = useLocalSearchParams<{ theme?: string }>();
  const [theme, setTheme] = useState<string | null>(params.theme ?? null);
  const [questions, setQuestions] = useState<Charge<Question>>({ etat: EN_COURS, liste: [] });
  /* Le focus se lit sur la pastille entière (filet en encre), pas sur un rectangle dans la pastille. */
  const [focus, setFocus] = useState(false);
  const [communes, setCommunes] = useState<Charge<Ligne>>({ etat: EN_COURS, liste: [] });
  const [elus, setElus] = useState<Charge<Elu>>({ etat: EN_COURS, liste: [] });
  const [senateurs, setSenateurs] = useState<Charge<Elu>>({ etat: EN_COURS, liste: [] });
  const [locaux, setLocaux] = useState<Charge<Elu>>({ etat: EN_COURS, liste: [] });
  const [scrutins, setScrutins] = useState<Charge<Scrutin>>({ etat: EN_COURS, liste: [] });
  const [departements, setDepartements] = useState<Departement[]>([]);
  const [codesPostaux, setCodesPostaux] = useState<Record<string, string[]> | null>(null);
  const cpTape = /^\d{5}$/.test(filtre.trim());
  /* Les décisions : à la première saisie, jamais à l'ouverture (le paquet d'un département pèse jusqu'à 157 Ko compressé,
     l'index des questions écrites davantage). */
  const [paquet, setPaquet] = useState<Charge<Decision> & { pour: string | null; sansLicence?: boolean }>({ etat: EN_COURS, liste: [], pour: null });
  const [ecrites, setEcrites] = useState<Charge<QuestionEcrite>>({ etat: EN_COURS, liste: [] });
  /* V10 P0-2 (15/12/2026) : les projets aidés par l'État de la commune choisie. Le paquet est départemental
     (adresseProjets) : aucune adresse ne dit au serveur quelle commune est cherchée. */
  const [projets, setProjets] = useState<{ etat: string; paquet: { communes?: Record<string, Projet[]> } | null }>({ etat: EN_COURS, paquet: null });
  const [srcProjets, setSrcProjets] = useState<SourceProjets | null>(null);
  const [decisionsDemandees, setDecisionsDemandees] = useState(false);
  useEffect(() => { if (filtre.trim().length >= 2) setDecisionsDemandees(true); }, [filtre]);
  useEffect(() => {
    if (!decisionsDemandees) return undefined;
    let vivant = true;
    chargerQuestionsEcritesIndex().then(r => {
      if (!vivant) return;
      const q = r.donnees as { questions?: QuestionEcrite[] } | null;
      setEcrites({ etat: q && Array.isArray(q.questions) ? ETATS.SERVI : r.etat, liste: q && Array.isArray(q.questions) ? q.questions : [] });
    }, () => { if (vivant) setEcrites({ etat: ETATS.ECHEC, liste: [] }); });
    return () => { vivant = false; };
  }, [decisionsDemandees]);
  useEffect(() => {
    if (!decisionsDemandees || !choix) return undefined;
    let vivant = true;
    setPaquet({ etat: EN_COURS, liste: [], pour: choix.insee });
    chargerDeliberations(choix.dep).then(r => {
      if (!vivant) return;
      const p = r.donnees as { decisions?: Decision[]; sans_licence?: string[] } | null;
      setPaquet({ etat: p && Array.isArray(p.decisions) ? ETATS.SERVI : r.etat, liste: p && Array.isArray(p.decisions) ? p.decisions : [], pour: choix.insee, sansLicence: !!p?.sans_licence?.includes(choix.insee) });
    }, () => { if (vivant) setPaquet({ etat: ETATS.ECHEC, liste: [], pour: choix.insee }); });
    return () => { vivant = false; };
  }, [decisionsDemandees, choix]);
  useEffect(() => {
    if (!decisionsDemandees || !choix) return undefined;
    let vivant = true;
    setProjets({ etat: EN_COURS, paquet: null });
    chargerProjets(choix.dep).then(r => {
      if (!vivant) return;
      const p = r.donnees as { communes?: Record<string, Projet[]> } | null;
      setProjets({ etat: p && p.communes ? ETATS.SERVI : r.etat, paquet: p && p.communes ? p : null });
    }, () => { if (vivant) setProjets({ etat: ETATS.ECHEC, paquet: null }); });
    return () => { vivant = false; };
  }, [decisionsDemandees, choix]);
  /* 28/12/2026 (porteur) : les sénateurs, puis les maires et conseillers du département choisi, à la première saisie aussi. */
  useEffect(() => {
    if (!decisionsDemandees) return undefined;
    let vivant = true;
    chargerSenateurs().then(r => {
      if (!vivant) return;
      const l = (r.donnees as { senateurs?: SenateurPublie[] } | null)?.senateurs;
      setSenateurs({ etat: Array.isArray(l) ? ETATS.SERVI : r.etat, liste: Array.isArray(l) ? enElus(l.map(ficheDuSenateur).filter((f): f is Fiche => !!f)) : [] });
    }, () => { if (vivant) setSenateurs({ etat: ETATS.ECHEC, liste: [] }); });
    return () => { vivant = false; };
  }, [decisionsDemandees]);
  useEffect(() => {
    if (!decisionsDemandees || !choix) return undefined;
    let vivant = true;
    setLocaux({ etat: EN_COURS, liste: [] });
    Promise.all([chargerDepartement(choix.dep), chargerIndex()]).then(([p, ix]) => {
      if (!vivant) return;
      const index = ix.donnees as { departements?: Departement[]; sources?: { elus?: object } } | null;
      const nom = (Array.isArray(index?.departements) ? index.departements : []).find(d => d.code === choix.dep)?.nom ?? "";
      setLocaux({ etat: p.donnees ? ETATS.SERVI : p.etat, liste: enElus(fichesDuDepartement(p.donnees as never, nom, (index?.sources?.elus ?? null) as never)) });
    }, () => { if (vivant) setLocaux({ etat: ETATS.ECHEC, liste: [] }); });
    return () => { vivant = false; };
  }, [decisionsDemandees, choix]);
  useEffect(() => {
    if (!cpTape || codesPostaux) return undefined;
    let vivant = true;
    chargerCodesPostaux().then(r => {
      const c = (r.donnees as { codes?: Record<string, string[]> } | null)?.codes;
      if (vivant && c) setCodesPostaux(c);
    });
    return () => { vivant = false; };
  }, [cpTape, codesPostaux]);

  useEffect(() => {
    let vivant = true;
    chargerCommunesBeta().then(r => {
      if (!vivant) return;
      const c = r.donnees as { communes: Record<string, string> } | null;
      setCommunes({
        etat: c ? ETATS.SERVI : r.etat,
        liste: c ? Object.entries(c.communes).map(([insee, nom]): Ligne => [insee, nom, motsCible(nom)]) : [],
      });
    });
    chargerIndex().then(r => {
      /* Index malformé (27/11/2026) : une liste vide, jamais undefined (sinon .find plus bas laisse une page blanche). */
      if (vivant && r.donnees) {
        const l = (r.donnees as { departements?: unknown }).departements; setDepartements(Array.isArray(l) ? (l as Departement[]) : []);
        const sp = (r.donnees as { sources?: { projets?: SourceProjets } }).sources?.projets; setSrcProjets(sp ?? null);
      }
    });
    chargerFiches().then(({ etat, fiches }) => {
      if (vivant) setElus({ etat, liste: enElus(fiches) });
    });
    chargerScrutinsIndex().then(r => {
      if (!vivant) return;
      const s = r.donnees as { scrutins: { n: string; t: string; d?: string }[] } | null;
      setScrutins({
        etat: s ? ETATS.SERVI : r.etat,
        liste: s ? s.scrutins.map(x => ({ ...x, cible: motsCible(titreLisible(x.t)) })) : [],
      });
    });
    chargerQuestionsGouvernementIndex().then(r => {
      if (!vivant) return;
      const q = r.donnees as { questions: { uid: string; n: string; d?: string; ministere: string | null; auteur?: { nom?: string | null } }[] } | null;
      setQuestions({ etat: q ? ETATS.SERVI : r.etat, liste: q ? q.questions.map(x => ({ ...x, cible: motsCible(`${x.auteur?.nom ?? ""} ${x.ministere ?? ""}`) })) : [] });
    });
    return () => { vivant = false; };
  }, []);

  /* 29/12/2026 (porteur) : une seule lettre ramenait 840 résultats. La recherche part à deux caractères ; avant, une
     phrase le dit (et le lecteur d'écran l'entend). Un thème choisi reste une recherche à part entière. */
  const tropCourt = !theme && filtre.trim().length === 1;
  const cherches = tropCourt ? [] : motsRecherche(filtre);
  const resultats = useMemo(() => {
    if (!cherches.length && !theme) return null;
    /* Un thème est un rangement par mots-clés des TITRES (core/themes.js) : il ne s'applique ni aux communes ni aux
       élus, qui ne sont pas rangés par thème. Avec un thème, seuls les scrutins et les questions sont montrés. */
    const duTheme = (texte: string) => !theme || (themesDuTexte(texte) as string[]).includes(theme);
    const rc = theme ? { resultats: [] as Ligne[], suggestions: [] as Ligne[], codePostal: null } : chercherCommunes(communes.liste, filtre, { codesPostaux });
    const c = rc.resultats as Ligne[];
    /* Mot à mot, au début des mots, comme les communes : « Melun » ne ramène pas « Mélin » ni « Meloni ». */
    const annuaire = theme ? [] : [...elus.liste, ...senateurs.liste, ...(choix ? locaux.liste : [])];
    const e = annuaire.filter(x => correspondElu(cherches, x.cible)).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    const s = scrutins.liste
      .filter(x => duTheme(titreLisible(x.t)) && (!cherches.length || correspond(cherches, x.cible)))
      .sort((a, b) => (b.d ?? "").localeCompare(a.d ?? ""));
    const q = theme ? questions.liste
      .filter(x => duTheme(x.ministere ?? "") && (!cherches.length || correspond(cherches, x.cible)))
      .sort((a, b) => (b.d ?? "").localeCompare(a.d ?? "")) : [];
    /* Délibérations de la commune choisie, questions écrites : les règles de leurs écrans, sans thème (rangement propre). */
    /* « école Melun » : le nom de la commune choisie désigne le lieu, pas le sujet (motsDuSujet). */
    const sujet = choix ? motsDuSujet(filtre, choix.nom).join(" ") : filtre;
    const dl = !theme && cherches.length && choix && sujet ? deliberationsCommune({ decisions: paquet.liste }, choix.insee, { saisie: sujet }) as Decision[] : [];
    const pj = !theme && cherches.length && choix ? projetsCommune(projets.paquet, choix.insee, { saisie: filtre, nomCommune: choix.nom }) as Projet[] : [];
    const delibCommune = !theme && choix ? paquet.liste.some(d => d && d.insee === choix.insee) : false;
    const qe = !theme && cherches.length ? filtrerQuestions(ecrites.liste, filtre, MAX_QE) as QuestionEcrite[] : [];
    /* « valetoux » : une faute dans un NOM, seulement quand rien d'autre ne répond ; proposé comme tel, trois au plus. */
    const proches = c.length + e.length + s.length + q.length + dl.length + pj.length + qe.length === 0 && cherches.length
      ? annuaire.filter(x => correspondFlou(cherches, x.cibleNom)).slice(0, 3) : [];
    /* « parigi » : l'élu trouvé répond ; « Cormeilles-en-Parisis » n'est alors plus proposée au-dessus de lui. */
    return { proches, communes: c, suggestions: (e.length ? [] : rc.suggestions) as Ligne[], codePostal: rc.codePostal as { saisi: string; disponible: boolean } | null, elus: e, scrutins: s, questions: q,
      deliberations: dl, delibCommune, ecrites: qe, projets: pj, sujet: choix ? saisieDuSujet(filtre, choix.nom) : filtre.trim() };
  }, [filtre, theme, communes, elus, senateurs, locaux, scrutins, questions, codesPostaux, paquet, ecrites, choix, projets]);

  const nomDep = (insee: string) => {
    const code = departementDe(insee);
    const d = departements.find(x => x.code === code);
    return d && d.nom ? d.nom : `département ${code}`;
  };

  const ouvrirCommune = (insee: string, nom: string) => {
    const dep = departementDe(insee);
    if (!dep) return;
    choisir({ dep, insee, nom });
    noterArrondissement(insee, filtre);
    router.replace("/chez-vous");
  };

  const ouvrirElu = ({ cible, cibleNom, ...fiche }: Elu) => (fiche.id.startsWith("sen-")
    ? router.push({ pathname: "/senateur", params: { m: fiche.id.slice(4) } }) : router.push({ pathname: "/annuaire-fiche", params: { ...fiche } }));
  const ouvrirScrutin = (n: string) => router.push({ pathname: "/scrutins", params: { n } });
  /* L'accueil lit le paramètre « toutes » : il ouvre la liste complète des communes. */
  const voirToutes = () => router.navigate({ pathname: "/", params: { toutes: String(Date.now()) } });

  const sourcesDecisions = decisionsDemandees ? (choix ? [paquet, ecrites, { etat: projets.etat }, senateurs, locaux] : [ecrites, senateurs]) : [];
  const tousCharges = [communes, elus, scrutins, questions, ...sourcesDecisions].every(x => x.etat !== EN_COURS);
  /* 10/12/2026 (porteur, piste C) : les pages aussi, en tête. */
  const pages = useMemo(() => (tropCourt ? [] : pagesPour(filtre)), [filtre, tropCourt]);
  const rien = resultats !== null && pages.length === 0 && resultats.communes.length + resultats.elus.length + resultats.scrutins.length + resultats.questions.length
    + resultats.deliberations.length + resultats.ecrites.length + resultats.projets.length + resultats.suggestions.length + resultats.proches.length === 0; /* une suggestion est une réponse : jamais « aucun résultat » au-dessus d'elle (28/12/2026) */
  /* WCAG 4.1.3 (crunch du 29/12/2026) : un lecteur d'écran n'entendait que « Aucun résultat » ; quand la recherche trouvait,
     rien n'était annoncé. Le total est dit par une ligne de statut toujours présente (une région créée avec son contenu
     n'est souvent pas lue). Hors écran, pas cachée : elle reste dans l'arbre d'accessibilité. */
  const total = resultats === null ? 0 : pages.length + resultats.communes.length + resultats.elus.length + resultats.scrutins.length + resultats.questions.length
    + resultats.deliberations.length + resultats.ecrites.length + resultats.projets.length + resultats.suggestions.length + resultats.proches.length;
  /* Une source en panne ne se tait pas : « aucun résultat » ne vaut que si toutes ont répondu. */
  const pannes = [communes.etat, elus.etat, scrutins.etat, questions.etat, ...sourcesDecisions.map(x => x.etat)].some(e => e !== ETATS.SERVI && e !== EN_COURS);

  /* Sans cette phrase, « gondard » propose « Godard » sans dire que les maires n'ont pas été cherchés. */
  const etendueLocale = choix ? "Maires et conseillers départementaux : ceux du département de votre commune."
    : "Choisissez une commune pour chercher aussi les maires et les conseillers de son département.";

  const bas = useBasSur();
  /* P1.2 : les sommaires et les groupes ouverts ; une nouvelle saisie replie tout. */
  const [ouverts, setOuverts] = useState<Set<string>>(new Set());
  useEffect(() => { setOuverts(new Set()); }, [filtre, theme]);
  const positions = useRef<Record<string, number>>({}), defile = useRef<ComponentRef<typeof ScrollView>>(null);
  const groupes: Groupes = {
    ouverts,
    basculer: t => setOuverts(o => { const n = new Set(o); if (n.has(t)) n.delete(t); else n.add(t); return n; }),
    poser: (t, y) => { positions.current[t] = y; },
  };
  const sommaire = resultats === null || theme ? [] : ([
    ["Pages", pages.length], ["Communes", resultats.communes.length], ["Élus", resultats.elus.length], ["Scrutins", resultats.scrutins.length],
    [choix ? `Projets aidés par l'État ${de(choix.nom)}` : "", resultats.projets.length], [choix ? `Délibérations ${de(choix.nom)}` : "", resultats.deliberations.length],
    ["Questions écrites", resultats.ecrites.length],
  ] as [string, number][]).filter(([t, n]) => t && n > 0);
  const allerA = (t: string) => { setOuverts(o => new Set(o).add(t)); const y = positions.current[t]; if (y !== undefined) defile.current?.scrollTo({ y: Math.max(0, y - PAS * 2), animated: false }); };
  return (
    <GroupesCtx.Provider value={groupes}>
    <ScrollView ref={defile} role="main" {...MARQUE_DEFILEMENT} style={{ flex: 1, backgroundColor: couleurs.sol }} keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: PAS * 4, paddingBottom: bas, gap: PAS * 4, width: "100%", maxWidth: 720, alignSelf: "center" }}>
      {/* Audit UI, vague 2 : un titre d'écran pour les lecteurs d'écran, sans prendre de place (le champ dit déjà tout). */}
      <Text {...niveauTitre(1)} style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", opacity: 0 }}>Rechercher</Text>
      <View {...({ dataSet: { champ: "1" } } as object)} style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2, minHeight: CIBLE + 8, borderRadius: 999, borderWidth: 1.5,
        borderColor: focus ? couleurs.encre : TRAIT_FORT, backgroundColor: couleurs.carte, paddingLeft: PAS * 4 }}>
        <Loupe couleur={couleurs.sourd} />
        <TextInput autoComplete="off" inputMode="search" value={filtre} onChangeText={setFiltre} placeholder="Commune, élu, vote, décision…"
          placeholderTextColor={couleurs.sourd} autoCorrect={false} autoCapitalize="none" autoFocus returnKeyType="search"
          accessibilityLabel="Rechercher une page, une commune, un élu ou un scrutin, et dans les délibérations et les questions écrites"
          onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
          style={{ flex: 1, minHeight: CIBLE + 8, paddingHorizontal: PAS * 2, fontSize: 16, color: couleurs.encre, outlineStyle: "none" } as object} />
      </View>

      <ChipsThemes actif={theme} choisir={setTheme} />
      {theme ? (
        <Text style={TYPO.note}>Thème « {theme} » : les scrutins et les questions au Gouvernement dont le titre ou le ministère en parle. Le rangement se fait par mots-clés : il peut oublier ou se tromper. Les communes et les élus ne sont pas rangés par thème.</Text>
      ) : null}

      {/* Bench du 08/12/2026 : l'aide restait affichée pendant la saisie. Elle disparaît au premier caractère ; tant que
          les fichiers arrivent, « Recherche… » le dit, plutôt qu'un écran muet ou une aide hors de propos. */}
      <Text testID="annonce-recherche" accessibilityLiveRegion="polite" style={HORS_ECRAN}>
        {tropCourt ? "Tapez au moins 2 caractères." : total > 0 && filtre.trim() ? `${total} résultat${total > 1 ? "s" : ""} pour « ${filtre.trim()} ».` : ""}
      </Text>
      {tropCourt ? <Text style={TYPO.note} testID="trop-court">Tapez au moins 2 caractères.</Text> : null}
      {sommaire.length > 1 ? (
        <View testID="sommaire-recherche" style={{ flexDirection: "row", flexWrap: "wrap", columnGap: PAS * 3 }}>
          {sommaire.map(([t, n]) => (
            <Pressable key={t} onPress={() => allerA(t)} accessibilityRole="button" accessibilityLabel={`${t.split(" ")[0]} (${n}) : aller au groupe`}
              style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
              <Text style={{ color: couleurs.lien, fontFamily: POLICE.texteMoyen }}>{`${t.split(" ")[0]} (${n})`}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {resultats !== null && rien && !tousCharges ? (
        <Text style={TYPO.note} accessibilityLiveRegion="polite" testID="recherche-en-cours">Recherche…</Text>
      ) : null}
      {resultats === null && !filtre.trim() ? (
        <View style={{ gap: PAS * 2 }}>
          <Text style={TYPO.corps}>Tapez le nom d'une commune, d'un élu ou d'un scrutin.</Text>
          <Puces items={[
            { icone: "location-outline", texte: "Les communes publiées sont celles de la bêta (Île-de-France)." },
            { icone: "people-outline", texte: choix ? "Élus : députés, sénateurs, exécutifs régionaux, et les maires et conseillers départementaux de votre département."
              : "Élus : députés, sénateurs et exécutifs régionaux. Avec une commune choisie, les maires et conseillers de son département aussi." },
            { icone: "stats-chart-outline", texte: "Les scrutins sont ceux de l'Assemblée nationale publiés par Repère." },
            { icone: "document-text-outline", texte: "Les délibérations sont celles de votre commune, quand elle les publie en données ouvertes ; les questions écrites sont celles des députés." },
          ]} />
        </View>
      ) : null}

      {resultats !== null && rien && tousCharges ? (
        <View style={{ gap: PAS * 2 }}>
          <Vide icone="search-outline" titre={filtre.trim() ? `Aucun résultat pour « ${filtre.trim()} »${theme ? ` dans le thème ${theme}` : ""}.` : `Aucun scrutin ni question pour le thème « ${theme} » dans les données publiées.`}
            corps={filtre.trim() && !theme && !resultats.codePostal ? `La recherche porte sur les contenus indexés ; elle ne couvre pas encore tous les élus. ${etendueLocale} ${COUVERTURE_BETA}` : undefined}
            action="Voir toutes les communes" onAction={voirToutes} />
          {pannes ? <Text style={TYPO.note}>Une source n'a pas répondu (voir plus haut) : ce résultat peut être incomplet.</Text> : null}
        </View>
      ) : null}

      {resultats !== null && resultats.suggestions.length > 0 ? (
        <View accessibilityLiveRegion="polite" style={{ gap: PAS * 2 }}>
          <Text style={TYPO.note}>Aucune commune ne s'écrit ainsi. Vouliez-vous dire…</Text>
          {resultats.suggestions.map(([insee, nom]: Ligne) => (
            <Resultat key={insee} icone="search-outline" etiquette={`Suggestion : ${nom}. Chercher ${nom}.`} titre={nom} detail="Suggestion" onPress={() => setFiltre(nom)} />
          ))}
          <Text style={TYPO.note}>{COUVERTURE_BETA}</Text>
          <Bouton texte="Voir toutes les communes" discret onPress={voirToutes} />
        </View>
      ) : null}
      {resultats !== null && resultats.codePostal && resultats.communes.length === 0 ? (
        <Text style={TYPO.note}>{resultats.codePostal.disponible
          ? `Aucune commune d'Île-de-France pour le code postal ${resultats.codePostal.saisi}.`
          : "La recherche par code postal n'est pas encore disponible : tapez le nom de la commune."}</Text>
      ) : null}

      {pages.length ? (
        <Section titre="Pages" source={ETATS.SERVI} total={pages.length}>
          {pages.slice(0, PAR_SECTION).map(p => (
            <Resultat key={p.chemin} icone={p.icone} etiquette={`Page : ${p.titre}. ${p.detail}. Ouvrir.`} titre={p.titre} detail={p.detail} onPress={() => router.navigate(p.chemin as never)} />
          ))}
        </Section>
      ) : null}

      {resultats !== null && (resultats.communes.length > 0 || communes.etat !== ETATS.SERVI) ? (
        <Section titre="Communes" source={communes.etat} total={resultats.communes.length}>
          {resultats.communes.slice(0, PAR_SECTION).map(([insee, nom]: Ligne) => (
            <Resultat key={insee} icone="location-outline" etiquette={`Commune : ${nom}, ${nomDep(insee)}. Choisir cette commune.`}
              titre={nom} detail={nomDep(insee)} onPress={() => ouvrirCommune(insee, nom)} />
          ))}
        </Section>
      ) : null}

      {resultats !== null && (resultats.elus.length > 0 || elus.etat !== ETATS.SERVI) ? (
        <Section titre="Élus" source={elus.etat} total={resultats.elus.length}>
          {resultats.elus.slice(0, PAR_SECTION).map(f => (
            <Resultat key={f.id} icone="person-outline" etiquette={`${f.nom}, ${f.fonction}, ${f.lieu}. Ouvrir la fiche.`}
              titre={f.nom} detail={`${f.fonction} · ${f.lieu}`} onPress={() => ouvrirElu(f)} />
          ))}
        </Section>
      ) : null}

      {resultats !== null && resultats.proches.length > 0 ? (
        <Section titre="Élus au nom proche" source={ETATS.SERVI as string} total={0}>
          {resultats.proches.map(f => (
            <Resultat key={f.id} icone="person-outline" etiquette={`${f.nom}, ${f.fonction}, ${f.lieu}. Ouvrir la fiche.`}
              titre={f.nom} detail={`${f.fonction} · ${f.lieu}`} onPress={() => ouvrirElu(f)} />
          ))}
          <Text style={TYPO.note}>{etendueLocale}</Text>
        </Section>
      ) : null}

      {resultats !== null && (resultats.scrutins.length > 0 || scrutins.etat !== ETATS.SERVI) ? (
        <Section titre="Scrutins" source={scrutins.etat} total={resultats.scrutins.length}>
          {resultats.scrutins.slice(0, PAR_SECTION).map(x => (
            <Resultat key={x.n} icone="stats-chart-outline" etiquette={`Scrutin n°${x.n}, ${x.d ? dateFr(x.d) : "date non fournie"}. Ouvrir le scrutin.`}
              titre={titreLisible(x.t)} detail={`${x.d ? dateFr(x.d) : "Date non fournie"} · n° ${x.n}`} onPress={() => ouvrirScrutin(x.n)} />
          ))}
        </Section>
      ) : null}

      {/* V10 P0-2 (15/12/2026) : les projets aidés par l'État de la commune choisie, trouvés par leur intitulé. Le test
          central (« école Melun ») : ils étaient dans Repère, la recherche n'y menait pas. */}
      {resultats !== null && resultats.projets.length > 0 && choix ? (
        <Section titre={`Projets aidés par l'État ${de(choix.nom)}`} source={ETATS.SERVI} total={resultats.projets.length}>
          {resultats.projets.slice(0, PAR_SECTION).map((p, i) => {
            const aide = typeof p.subvention === "number" ? `${montantEngage(p)} en ${p.annee}` : `Aide de l'État en ${p.annee}, montant non publié`;
            return (
              <Resultat key={`${p.annee}-${i}-${p.intitule}`} icone="construct-outline" etiquette={`Projet aidé : ${p.intitule}. ${aide}. Voir les projets aidés.`}
                titre={p.intitule} detail={`${aide}${p.dispositif ? ` · ${p.dispositif}` : ""}`}
                onPress={() => router.push({ pathname: "/finances", params: { detail: "1", projets: resultats.sujet } })} />
            );
          })}
          {srcProjets ? (
            <Text testID="source-projets-recherche" style={TYPO.note}>
              Source : {srcProjets.producteur ?? "producteur non précisé"}{srcProjets.licence ? `, ${srcProjets.licence}` : ""}{srcProjets.mis_a_jour_le ? `, mise à jour du ${dateFr(srcProjets.mis_a_jour_le)}` : ""}.
            </Text>
          ) : null}
        </Section>
      ) : null}

      {/* Audit V4 (R2, 15/12/2026) : les décisions. Une commune qui ne publie pas ses délibérations le dit (invariant 5). */}
      {resultats !== null && !theme && cherches.length > 0 && choix && decisionsDemandees ? (
        resultats.deliberations.length > 0 || paquet.etat !== ETATS.SERVI ? (
          <Section titre={`Délibérations ${de(choix.nom)}`} source={paquet.etat} total={resultats.deliberations.length}>
            {resultats.deliberations.slice(0, PAR_SECTION).map(x => (
              <Resultat key={x.id} icone="document-text-outline" etiquette={`Délibération du ${dateFr(x.date)} : ${x.sujet}. Ouvrir les délibérations.`}
                titre={x.sujet} detail={`${dateFr(x.date)}${x.numero ? ` · n° ${x.numero}` : ""} · conseil municipal`}
                onPress={() => router.push({ pathname: "/deliberations", params: { q: resultats.sujet } })} />
            ))}
          </Section>
        ) : !resultats.delibCommune ? (
          <Text testID="recherche-sans-deliberations" style={TYPO.note}>{(v => `${v.fait} ${v.raison} ${v.dementi}`)(deliberationsNonDisponibles(choix.nom, true, paquet.sansLicence))}</Text>
        ) : null
      ) : null}

      {resultats !== null && !theme && cherches.length > 0 && decisionsDemandees && (resultats.ecrites.length > 0 || ecrites.etat !== ETATS.SERVI) ? (
        <Section titre="Questions écrites" source={ecrites.etat} total={resultats.ecrites.length}>
          {resultats.ecrites.slice(0, PAR_SECTION).map(x => (
            <Resultat key={x.uid} icone="create-outline" etiquette={`Question écrite n°${x.n}, ${x.d ? dateFr(x.d) : "date non fournie"} : ${x.analyse ?? x.ministere ?? ""}. Ouvrir les questions écrites.`}
              titre={x.analyse || x.ministere || `Question n° ${x.n}`} detail={`${x.d ? dateFr(x.d) : "Date non fournie"} · ${x.auteur?.nom ?? "Auteur non identifié"} · ${x.ministere ?? "ministère non précisé"}`}
              onPress={() => router.push({ pathname: "/scrutins", params: { mode: "qe", q: filtre.trim() } })} />
          ))}
        </Section>
      ) : null}

      {resultats !== null && theme && (resultats.questions.length > 0 || questions.etat !== ETATS.SERVI) ? (
        <Section titre="Questions au Gouvernement" source={questions.etat} total={resultats.questions.length}>
          {resultats.questions.slice(0, PAR_SECTION).map(x => (
            <Resultat key={x.uid} icone="chatbubbles-outline" etiquette={`Question n°${x.n}, ${x.d ? dateFr(x.d) : "date non fournie"}, ${x.ministere ?? "ministère non précisé"}. Ouvrir la question.`}
              titre={x.ministere ?? "Ministère non précisé"} detail={`${x.d ? dateFr(x.d) : "Date non fournie"} · ${x.auteur?.nom ?? "Auteur non identifié"} · n° ${x.n}`}
              onPress={() => router.push({ pathname: "/scrutins", params: { mode: "qag", question: x.uid } })} />
          ))}
        </Section>
      ) : null}
      <LiensTextes />
    </ScrollView>
    </GroupesCtx.Provider>
  );
}
