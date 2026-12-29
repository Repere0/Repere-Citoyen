/* « CALENDRIER » — le canevas Calendrier, en donnees reelles (13/10/2026).
 *
 * L'agenda est NATIONAL : l'ecran le dit d'emblee. Fichiers republies chaque
 * jour par la chaine, jamais embarques : un calendrier absent ne fait jamais
 * dire « aucune seance annoncee ».
 *
 * CE QUE LE CANEVAS MONTRE, ET CE QU'ON EN FAIT.
 *   - Semaine et mois, pour choisir un jour : ici, les jours portant au moins
 *     une seance publiee ont un point. Le mois se deplie d'un geste.
 *   - Filtre segmente : Tout, Assemblée, Sénat. Les filtres « Décisions » et
 *     « Commune » du canevas ne sont pas branches : aucune donnee publiee.
 *   - Une ligne par texte et par jour : « HHh : titre (institution) », la fin de
 *     seance seulement quand la source la donne. Sans fin publiee, l'heure seule.
 *   - L'alerte « me prévenir une heure avant » du canevas n'est pas branchee :
 *     l'application le dit, au lieu de promettre un rappel qui ne vient pas.
 *   - La procedure : une entree vers son ecran, comme avant.
 *
 * Par journee, @repere/core (regrouperParJour) : meme regle que le site. */
import { DroiteEnTete } from "../../ui/reglages";
import { useRef, useState, type ComponentRef } from "react";
import { Animated, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TitreDepliable } from "../../ui/titre-depliable";
import { MARQUE_DEFILEMENT } from "../../lib/defilement-ios";
import { ouvrirLien } from "../../lib/ouvrir-lien";
import { router, Stack } from "expo-router";
import {
  ageReleve, cestQuoi, dateFr, ETAPES_LOI, heureFr, jourFr, jourParis, LIBELLES, phraseAgendaAncien, mentionResume, regrouperParJour, resumeAffichable, resumeDesDossiers, sujetDe, THEMES_CALENDRIER, themesDuRendezVous, titreEnClair,
} from "@repere/core";
import { ChipsThemes } from "../../ui/chips-themes";
import { Carte, Vide } from "../../lib/composants";
import { prochaineElection } from "../../lib/elections";
import Ionicons from "@expo/vector-icons/Ionicons";
import { AGENDA_PAS_ARRIVE, AGENDA_VIDE } from "../../lib/absences";
import { srcAgenda } from "../../lib/sources";
import { useCommuneChoisie } from "../../lib/useCommune";
import { ACCENTS, couleurs, CIBLE, PAS, POLICE, RAYON, TYPO } from "../../lib/theme";
import { DateDonnee } from "../../ui/fraicheur";
import { EcheancesCiviques } from "../../ui/echeances-civiques";
import { phraseEcheances } from "../../lib/echeances";
import { Onglets } from "../../ui/stitch";
import { AvecDonnees, Page, Question } from "../../ui/page";
import { PastilleSource } from "../../ui/source";
import { Depli } from "../../ui/visuels";
import { PartagerCarte } from "../../ui/partage/bouton-partage";
import { AgendaStory, type RendezVousPartage } from "../../ui/partage/variantes/agenda.story";
import { BoutonPartageTexte } from "../../ui/partage/partager-texte";
import { enfonce, useApparition, useMouvementReduit } from "../../ui/mouvement";
import { defilerVers } from "../../ui/defiler";
import { niveauTitre } from "../../ui/titre";
import { ExpliquerDesDossiers, useResumesClairs } from "../../ui/resume-clair";
import { GroupeLiens, LienFleche } from "../../ui/liens-premium";
import { SemaineParlement } from "../../ui/semaine";
import { useTheme } from "../../lib/themeChoix";

type Ev = { titre: string; debut: string; institution: string; categorie?: string; lieu?: string; description?: string; source: Record<string, string> };
type Groupe = { jour: string; institution: string; titre: string; debut: string; debuts: string[]; fins?: (string | null)[]; seances: number;
  categorie: string | null; lieu: string | null; points: string[] | null; textesLibres: string[]; dossiers?: string[]; url?: string | null;
  source?: Record<string, string> };

const JOURS_OUVERTS = 3;
const LETTRES = ["L", "M", "M", "J", "V", "S", "D"];
const MOIS_COURTS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

/* Dates en texte « AAAA-MM-JJ », calculees en UTC : aucun decalage de fuseau. */
function decaler(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
/* V35 bloc 2 (D68) : les séances d'un même jour dans un seul bloc, dans l'ordre publié. */
function parJour(gs: Groupe[]): [string, Groupe[]][] {
  const m = new Map<string, Groupe[]>();
  for (const g of gs) m.set(g.jour, [...(m.get(g.jour) || []), g]);
  return [...m.entries()];
}
/* Retour iPhone (11/11/2026) : les séances d'un jour se rangent par moment de la journée, d'après l'heure
   PUBLIÉE du premier début (avant 12 h, de 12 h à 17 h 59, 18 h et après). Sans heure publiée : un groupe à
   part, jamais rangé au hasard (doctrine du vide). */
const MOMENTS = ["Matin", "Après-midi", "Soir", "Heure non publiée"] as const;
function momentDe(g: Groupe): (typeof MOMENTS)[number] {
  const m = /T(\d{2}):/.exec(g.debuts[0] || g.debut || "");
  if (!m) return "Heure non publiée";
  const h = Number(m[1]);
  return h < 12 ? "Matin" : h < 18 ? "Après-midi" : "Soir";
}
function parMoment(gs: Groupe[]): [string, Groupe[]][] {
  return MOMENTS.map(mo => [mo, gs.filter(g => momentDe(g) === mo)] as [string, Groupe[]]).filter(([, l]) => l.length);
}
const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/* Rang du jour dans la semaine, lundi = 0. */
function rangLundi(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

/* 02/12/2026 (porteur : « plus ludique ») : le nœud du jour apparaît sur la frise, l'un après l'autre, d'un léger
   rebond d'échelle. Un mouvement pour lire, jamais une récompense (invariant 6) ; immobile avec « Réduire les
   animations » (useApparition le respecte). Remonté à chaque nouveau jour affiché (clé = la date). */
function NoeudJour({ iso, rang }: { iso: string; rang: number }) {
  const a = useApparition(Math.min(rang, 6) * 90);
  return (
    <Animated.View testID="noeud-jour" accessible={false} importantForAccessibility="no-hide-descendants"
      style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 3, borderColor: couleurs.france, alignItems: "center", justifyContent: "center",
        opacity: a, transform: [{ scale: a.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.5, 1.08, 1] }) }] }}>
      <Text style={{ fontFamily: POLICE.donneeForte, fontSize: 16, lineHeight: 18, color: couleurs.encre }}>{Number(iso.slice(8, 10))}</Text>
      <Text style={{ fontSize: 12, lineHeight: 14, color: couleurs.sourd }}>{MOIS_COURTS[Number(iso.slice(5, 7)) - 1]}</Text>
    </Animated.View>
  );
}

/* espaces insecables dans chaque heure : « 21 h 30 » ne se coupe jamais (vu sur capture) */
/* debut et fin de chaque seance, au meme rang. Fin absente : on l'ecrit, on ne la devine pas (doctrine du vide, invariant 5). */
function heuresDe(g: Groupe): string {
  return g.debuts.map((x, i) => {
    const debut = heureFr(x);
    if (!debut) return "";
    const fin = g.fins && g.fins[i] ? heureFr(g.fins[i]) : "";
    return (fin ? `${debut} à ${fin}` : debut).replace(/ /g, "\u00a0");
  }).filter(Boolean).join(", ");
}
/* 22/12/2026 (porteur, « 3 secondes ») : la ligne en clair d'abord (règle fixe de @repere/core), le titre officiel entier,
   dépliable, juste dessous, en plus petit : au-delà de deux lignes, « Lire tout » y donne la suite. Sans ligne en clair, le titre officiel garde la première place. */
const enClair = (g: Groupe) => {
  const clair = titreEnClair(g.titre);
  return { style: clair ? TYPO.note : TYPO.reponse, nom: clair ? `${clair}. Titre officiel : ` : "",
    ligne: clair ? <TitreDepliable testID="cal-clair" texte={clair} style={TYPO.reponse} /> : null };
};
/* Un agenda qui n'est pas du jour (senat.fr muet, 22/12/2026) porte sa date sur chacun de ses rendez-vous. */
const agendaDu = (g: Groupe) => (phraseAgendaAncien(g.institution, g.source?.releve_le) ? `agenda du ${(dateFr(g.source?.releve_le) || "").replace(/ \d{4}$/, "")}` : null);
const metaDe = (g: Groupe) => [g.institution, g.categorie, g.lieu, agendaDu(g)].filter(Boolean).join(" · ");

/* UNE LIGNE DU CALENDRIER (porteur, 16/12/2026, brief UI/UX, chantiers 1 et 2). Le titre PUBLIÉ, entier, sur deux lignes
   au plus avec « Lire tout » (TitreDepliable, mesuré au rendu) : plus de sujet abrégé par « … ». Toute la ligne ouvre
   la fiche du rendez-vous (heures, lieu, organe, ordre du jour complet, explication, lien officiel). Plus de « + »
   isolés sous la ligne : l'ordre du jour et le reste sont dans la fiche, annoncés par une ligne courte. */
function Ligne({ g, ouvrir, resumes }: { g: Groupe; ouvrir: (g: Groupe) => void; resumes: unknown }) {
  const heures = heuresDe(g), clair = enClair(g);
  const plus = [
    g.points && g.points.length ? `${g.points.length} ${g.points.length > 1 ? "autres points" : "autre point"} à l'ordre du jour` : null,
    g.seances > 1 ? `${g.seances} séances ce jour-là` : null,
  ].filter(Boolean).join(" · ");
  return (
    /* 07/11/2026 : une frise verticale ; à gauche l'icône de l'institution sur un fil. */
    <View testID="cal-ligne" style={{ flexDirection: "row", gap: PAS * 3 }}>
      {/* 02/12/2026 : le pictogramme dit le TYPE de réunion, d'après la catégorie publiée ; sans couleur nouvelle (invariant 7). */}
      <View style={{ alignItems: "center", width: 40 }}>
        <View style={{ position: "absolute", top: 0, bottom: 0, width: 2, left: 19, backgroundColor: couleurs.trait }} />
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: couleurs.carte, borderWidth: 1, borderColor: couleurs.trait, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name={/^Séance publique$/.test(g.categorie || "") ? "mic-outline" : /commission/i.test(g.categorie || "") ? "people-outline" : g.institution === "Sénat" ? "library-outline" : "business-outline"} size={20} testID="picto-seance" color={couleurs.encre} accessible={false} importantForAccessibility="no" />
        </View>
      </View>
      <View style={{ flex: 1, paddingBottom: PAS * 3 }}>
        <TitreDepliable testID="cal-titre" texte={g.titre.trim().replace(/\.\s*$/, "")} style={clair.style}
          lien={{ onPress: () => ouvrir(g), etiquette: `${heures || "Heure non publiée"}, ${metaDe(g)} : ${clair.nom}${g.titre}. Ouvrir la fiche`,
            avant: <><Text style={[TYPO.donnee, { color: couleurs.sourd }]}>{heures || "Heure non publiée"}</Text>{clair.ligne}</> }} />
        <Text style={TYPO.note}>{metaDe(g)}</Text>
        {plus ? <Text style={TYPO.note} testID="cal-plus">{plus} : dans la fiche.</Text> : null}
        {/* 27/11/2026 : l'explication relue du dossier de la séance, s'il y en a une ; une action utile, gardée sur la ligne. */}
        <ExpliquerDesDossiers index={resumes} dossiers={g.dossiers} />
      </View>
    </View>
  );
}

/* CE QUE LA CARTE PARTAGE (porteur, 23/12/2026) : ce rendez-vous-là, pas « le premier affiché ». L'explication relue du dossier
   passe avant la phrase générale ; trop longue pour une carte, elle n'est pas coupée : la phrase générale reste. */
const MOIS_LONGS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const guillemets = (t: string) => t.trim().replace(/\.\s*$/, "").replace(/"([^"]+)"/g, "«\u00a0$1\u00a0»");
function pourPartage(g: Groupe, resumes: unknown): RendezVousPartage {
  const relu = resumeAffichable(resumeDesDossiers(resumes, g.dossiers)) as { texte: string; producteur: string } | null;
  const explication = relu && relu.texte.length <= 170 ? relu : null;
  const sujet = sujetDe({ titre: g.titre }), debut = heureFr(g.debuts[0] || g.debut);
  return {
    titre: guillemets(g.titre), institution: g.institution, jourSemaine: (jourFr(g.jour) || "").split(" ")[0], numero: String(Number(g.jour.slice(8, 10))),
    mois: `${MOIS_LONGS[Number(g.jour.slice(5, 7)) - 1]} ${g.jour.slice(0, 4)}`, heure: debut ? debut.replace(/ /g, "\u00a0") : null,
    theme: sujet?.theme, couvre: sujet?.couvre, cestQuoi: cestQuoi(g), explication: explication?.texte, mention: explication ? mentionResume(explication.producteur) : null,
    source: `Source : agenda ${g.institution === "Sénat" ? "du Sénat" : "de l'Assemblée nationale"}${g.source?.releve_le ? `, ${dateFr(g.source.releve_le)}` : ""}.`,
  };
}

/* LA FICHE D'UN RENDEZ-VOUS (16/12/2026). Tout ce que la source publie, rien de plus : titre officiel entier, jour, heures,
   organe, type, lieu, ordre du jour, textes libres, explication relue du dossier s'il y en a une, lien officiel et source. */
function FicheRendezVous({ g, fermer, resumes }: { g: Groupe | null; fermer: () => void; resumes: unknown }) {
  const marges = useSafeAreaInsets();
  if (!g) return null;
  const heures = heuresDe(g);
  const carte = pourPartage(g, resumes);
  const lien = g.url || (g.source && /^https:\/\//.test(g.source.url || "") ? g.source.url : null);
  const champ = (libelle: string, valeur?: string | null) => (valeur ? (
    <View style={{ gap: 2 }}><Text style={TYPO.micro}>{libelle}</Text><Text style={TYPO.corps}>{valeur}</Text></View>
  ) : null);
  return (
    <Modal aria-label={g.titre} visible animationType="slide" onRequestClose={fermer}>
      <View testID="fiche-rdv" style={{ flex: 1, backgroundColor: couleurs.sol, paddingTop: marges.top + PAS * 3, paddingBottom: marges.bottom }}>
        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: PAS * 6, gap: PAS * 3 }}>
          <Text style={[TYPO.etiquette, { flex: 1 }]}>{g.institution}</Text>
          <PartagerCarte enTete etiquette={`Partager : ${g.titre}`}
            controle={{ source: carte.source, dateSource: g.source?.releve_le, dateFait: g.jour, textes: [carte.titre, carte.theme, carte.couvre, carte.cestQuoi, carte.explication] }}
            rendu={ref => <AgendaStory refCarte={ref} {...carte} />} />
          <Pressable onPress={fermer} accessibilityRole="button" accessibilityLabel="Fermer la fiche"
            style={({ pressed }) => ({ minHeight: CIBLE, minWidth: CIBLE, alignItems: "center", justifyContent: "center", ...enfonce(pressed) })}>
            <Ionicons name="close" size={24} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
          </Pressable>
        </View>
        <ScrollView {...MARQUE_DEFILEMENT} contentContainerStyle={{ width: "100%", maxWidth: 760, alignSelf: "center", padding: PAS * 6, gap: PAS * 4 }}>
          <Text style={TYPO.question} {...niveauTitre(1)} testID="fiche-rdv-titre">{g.titre}</Text>
          {phraseAgendaAncien(g.institution, g.source?.releve_le) ? <Text style={[TYPO.note, { color: couleurs.encre }]}>{phraseAgendaAncien(g.institution, g.source?.releve_le)}</Text> : null}
          {cestQuoi(g) ? <Text testID="fiche-cest-quoi" style={TYPO.corps}>{cestQuoi(g)}</Text> : null}
          {champ("Jour", majuscule(jourFr(g.jour) || g.jour))}
          {champ("Heures", heures || "Heure non publiée par la source")}
          {champ("Organe", g.institution)}
          {champ("Type de réunion", g.categorie)}
          {champ("Lieu", g.lieu)}
          {g.points && g.points.length ? (
            <View style={{ gap: PAS }}>
              <Text style={TYPO.micro}>Autres points à l'ordre du jour</Text>
              {g.points.map((p, k) => <Text key={k} style={TYPO.corps}>• {p}</Text>)}
            </View>
          ) : null}
          {g.textesLibres.length ? (
            <View style={{ gap: PAS }}>
              <Text style={TYPO.micro}>Précisions publiées</Text>
              {g.textesLibres.map((t, k) => <Text key={k} style={TYPO.corps}>{t}</Text>)}
            </View>
          ) : null}
          <ExpliquerDesDossiers index={resumes} dossiers={g.dossiers} />
          {lien ? (
            <Pressable onPress={() => ouvrirLien(lien)} accessibilityRole="link" accessibilityLabel={`Voir l'agenda officiel ${g.institution === "Sénat" ? "du Sénat" : "de l'Assemblée nationale"}, ouvre un site externe`}
              style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
              <Text style={TYPO.lien}>{`Voir l'agenda officiel ${g.institution === "Sénat" ? "du Sénat" : "de l'Assemblée nationale"} ↗`}</Text>
            </Pressable>
          ) : null}
          <Text style={TYPO.micro}>Sous réserve de modification : l'agenda peut changer, le site officiel fait foi.</Text>
        </ScrollView>
      </View>
    </Modal>
  );
}

/* Une case de jour, semaine ou mois : le chiffre, et un point s'il y a une seance. */
function Case({ iso, jour, nb, onPress, taille }: { iso: string; jour: string; nb: number; onPress: () => void; taille: "semaine" | "mois" }) {
  const choisi = iso === jour;
  const numero = Number(iso.slice(8, 10));
  const grand = taille === "semaine";
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: choisi }} aria-pressed={choisi}
      accessibilityLabel={`${jourFr(iso) || numero}, ${nb} élément${nb > 1 ? "s" : ""}`}
      style={({ pressed }) => ({ flex: 1, minHeight: grand ? 58 : 44, alignItems: "center", justifyContent: "center", gap: 4, ...enfonce(pressed) })}>
      {grand ? <Text style={{ fontSize: 14, color: couleurs.sourd, fontWeight: "500" }}>{LETTRES[rangLundi(iso)]}</Text> : null}
      <View style={{ width: grand ? 40 : 34, height: grand ? 40 : 34, borderRadius: 999, alignItems: "center", justifyContent: "center",
        backgroundColor: choisi ? ACCENTS.autorite : "transparent" }}>
        <Text style={{ fontFamily: POLICE.donneeForte, fontSize: grand ? 16 : 16, color: choisi ? ACCENTS.surAutorite : couleurs.encre }}>{numero}</Text>
      </View>
      {/* Un point bien visible sous les jours de séance (porteur, 09/11/2026) : la couleur de
          l'échelon national, celui du Parlement. */}
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: nb > 0 ? couleurs.france : "transparent" }} />
    </Pressable>
  );
}

/* Bouton secondaire discret (retour iPhone, 11/11/2026) : une pilule grise, sans plein ni souligné ; la cible
   reste de 48 px de haut. */
const secondaire = {
  get bouton() { return { minHeight: CIBLE, alignSelf: "flex-start" as const, justifyContent: "center" as const, paddingHorizontal: PAS * 4, borderRadius: 999, backgroundColor: couleurs.voile }; },
  get texte() { return [TYPO.note, { color: couleurs.sourd }]; },
};

export default function AVenir() {
  /* P0 du 09/12/2026 : l'écran s'abonne au thème ; sans cela, la bascule clair / sombre ne le redessinait pas. */
  useTheme();
  const { reessayer } = useCommuneChoisie();
  /* Filtre par institution : null = les deux. */
  const [institution, setInstitution] = useState<string | null>(null);
  /* 14/11/2026 (porteur) : filtre par thème. Aucun thème par défaut : tout s'affiche à l'arrivée. */
  const [theme, setTheme] = useState<string | null>(null);
  const [jour, setJour] = useState<string>(() => jourParis(new Date()));
  /* Par defaut la liste montre les deux prochaines semaines (une ligne par texte et par
     jour) ; un jour touche la restreint a ce jour, « Deux semaines » revient en arriere. */
  const [choisi, setChoisi] = useState(false);
  /* 02/12/2026 (porteur) : un jour touché amène à la frise, en douceur (« Réduire les animations » : d'un coup). */
  const ancreFrise = useRef<ComponentRef<typeof Text>>(null);
  const reduit = useMouvementReduit();
  /* 09/12/2026 (porteur, calendrier simplifié) : les jours sont des accordéons fermés ; un toucher (ou un jour de la
     bande de la semaine) en ouvre un. Les filtres sont repliés sous « Filtrer ». */
  const [ouverts, setOuverts] = useState<Set<string>>(() => new Set());
  const basculerJour = (c: string) => setOuverts(o => { const n = new Set(o); if (n.has(c)) n.delete(c); else n.add(c); return n; });
  const [filtres, setFiltres] = useState(false);
  const choisirJour = (c: string) => { setJour(c); setChoisi(true); setOuverts(o => new Set(o).add(c)); defilerVers(ancreFrise, reduit); };
  const [mois, setMois] = useState(false);
  /* 13/11/2026 : avec le vrai agenda de l'Assemblée (17 rendez-vous sur deux semaines), l'écran mesurait 6 269 px de
     haut. La liste montre les trois premiers jours ; les suivants s'ouvrent d'un geste. */
  const [suite, setSuite] = useState(false);
  /* 27/11/2026 : les explications publiées, lues une fois pour toutes les séances de l'écran. */
  const resumes = useResumesClairs();
  const [fiche, setFiche] = useState<Groupe | null>(null);
  return (
    <AvecDonnees rendu={r => {
      const { d } = r;
      const toutes = (d.aVenir || []) as Ev[];
      const duFiltre = institution ? toutes.filter(e => e.institution === institution) : toutes;
      /* Le thème est un calcul Repère par mots-clés (core/themes-calendrier.js) : les sources n'en publient pas. */
      const aVenir = theme ? duFiltre.filter(e => (themesDuRendezVous(e) as string[]).includes(theme)) : duFiltre;
      const lues = ((d.semaineParlement && d.semaineParlement.institutions) || []) as { institution: string; source: Record<string, string> }[];
      const groupes = regrouperParJour(aVenir) as Groupe[];
      const compte: Record<string, number> = {};
      for (const g of groupes) compte[g.jour] = (compte[g.jour] || 0) + 1;
      const duJour = groupes.filter(g => g.jour === jour);
      /* Deux semaines a partir d'aujourd'hui, comme le socle les compte (calendrier.js). */
      const limite = jourParis(new Date(Date.now() + 14 * 864e5));
      const deuxSemaines = groupes.filter(g => g.jour < limite);
      /* V34 bloc 6 : rien dans les deux semaines → le dernier rendez-vous deja passe, du meme filtre. */
      const dernierBrut = (d.dernierPasse || null) as Ev | null;
      const dernierPasse = dernierBrut && (!institution || dernierBrut.institution === institution) ? dernierBrut : null;
      const affiches = choisi ? duJour : deuxSemaines;
      /* Le mois : des cases vides avant le 1er (semaine commencant le lundi). */
      const premier = `${jour.slice(0, 8)}01`;
      const [an, mo] = jour.split("-").map(Number);
      const nbJours = new Date(Date.UTC(an, mo, 0)).getUTCDate();
      const cases: (string | null)[] = [...Array(rangLundi(premier)).fill(null)];
      for (let i = 0; i < nbJours; i++) cases.push(decaler(premier, i));
      while (cases.length % 7) cases.push(null);
      const etiquetteJour = jourFr(jour);
      const aujourdhui = jourParis(new Date());
      const phrase = choisi
        ? (duJour.length
          ? `${duJour.length} rendez-vous ${duJour.length > 1 ? "publiés" : "publié"} ce jour-là.`
          : "Rien dans les agendas relevés pour ce jour et ce filtre. Repère n'affiche que ce qui est annoncé ou publié.")
        : (deuxSemaines.length
          ? `${deuxSemaines.length} rendez-vous ${deuxSemaines.length > 1 ? "publiés" : "publié"} dans les deux prochaines semaines.`
          : dernierPasse
            ? `Pas d'événement à venir. Dernier événement : ${dateFr(dernierPasse.debut.slice(0, 10))}.`
            : "Rien dans les agendas relevés pour les deux prochaines semaines et ce filtre. Repère n'affiche que ce qui est annoncé ou publié.");
      /* Un seul repere de fraicheur, pour l'ecran : le plus ancien des agendas lus. */
      const ages = lues.map(x => ageReleve(x.source && x.source.releve_le)).filter((a): a is number => a !== null);
      const plusAncien = ages.length ? Math.max(...ages) : null;
      /* V13 bloc A : la date du releve le plus ancien, jamais « mis à jour ». */
      const releveAncien = plusAncien === null ? null
        : (lues.find(x => ageReleve(x.source && x.source.releve_le) === plusAncien)?.source?.releve_le ?? null);
      /* Carte de partage : le premier point affiche, avec la source de son institution. */
      const suivant = affiches[0];
      /* Ce qui est montre dans la carte : les rendez-vous a venir, sinon le dernier passe (jamais en carte de partage). */
      const montres = affiches.length ? affiches : !choisi && dernierPasse ? (regrouperParJour([dernierPasse]) as Groupe[]) : [];
      /* 09/12/2026 (porteur) : à l'arrivée, la semaine en cours seulement (jusqu'à dimanche) ; vide, les premiers jours publiés. */
      const finSemaine = decaler(aujourdhui, 7 - rangLundi(aujourdhui));
      const semaineEnCours = parJour(montres).filter(([iso]) => iso < finSemaine);
      const visiblesDefaut = semaineEnCours.length ? semaineEnCours : parJour(montres).slice(0, JOURS_OUVERTS);
      return (
        /* Audit 5 s (V15) : sansDate, la ligne DateDonnee de l'ecran dit deja la date et la source. */
        <Page sansDate>
          <Stack.Screen options={{ title: LIBELLES.calendrierOnglet, headerRight: () => <DroiteEnTete><BoutonPartageTexte titre={LIBELLES.calendrierOnglet} chemin="a-venir" /></DroiteEnTete> }} />
          {/* En-tête compact (porteur, 09/11/2026) : le titre, une ligne qui dit que l'agenda est national,
              puis directement la frise des jours. */}
          {/* 16/12/2026 (brief UI/UX, chantier 2) : un titre et une ligne ; « Ce qui a été publié cette semaine » descend avec
              les liens du pied de l'écran (il parle du passé, l'écran de ce qui vient). */}
          <View style={{ gap: PAS }}>
            <Text style={TYPO.question} {...niveauTitre(1)}>Calendrier</Text>
            <Text testID="phrase-calendrier" style={TYPO.corps}>{phraseEcheances(jourParis(new Date()))}</Text>
            <Text style={TYPO.note}>Les séances annoncées à l'Assemblée nationale et au Sénat concernent tout le pays.</Text>
          </View>

          {/* 29/12/2026 (porteur, Calendrier en trois zones) : zone 1, les élections et dates civiques, en tête, juste sous la phrase qui
              nomme la prochaine ; puis la semaine au Parlement ; puis les rendez-vous jour par jour. Toujours une ligne à déplier (25/12).
              Hors de la condition de l'agenda : un agenda du Parlement vide ne cache pas ces dates. */}
          <EcheancesCiviques />

          {/* 01/12/2026 (porteur, décision C8) : la semaine au Parlement, sortie de l'accueil, est ici, en tête. */}
          {/* Sans aucun agenda arrivé, la phrase d'absence de l'écran (plus bas) suffit : pas deux fois. */}
          {/* 02/12/2026 (Calendrier V2) : un toucher sur un jour de la bande affiche ce jour-là sur la frise. */}
          {r.agendaLu ? <SemaineParlement sp={d.semaineParlement} lu={r.agendaLu} nom={d.nomCommune} ici choisirJour={choisirJour} jourChoisi={choisi ? jour : null} /> : null}

          {!r.agendaLu ? (
            <Vide panne {...AGENDA_PAS_ARRIVE} action="Réessayer" onAction={reessayer} />
          ) : (
            <>
              {/* 02/12/2026 (Calendrier V2) : l'institution absente est dite UNE fois, dans le bandeau de la semaine (ui/semaine),
                  qui est toujours affiché quand un agenda est arrivé. Plus de seconde phrase ici. */}

              {/* 13/11/2026 (porteur : « trop complexe ») — L'ÉCRAN S'OUVRE SUR UNE RÉPONSE : le prochain rendez-vous, et
                  dans combien de temps. La frise des jours, le mois et les compteurs des filtres ne sont plus affichés
                  d'emblée : le choix d'un jour est replié sous « Choisir un jour ». Un compte à rebours suit une durée
                  (invariant 6) : ce n'est ni un score ni une récompense. */}
              {!choisi && deuxSemaines.length ? (() => {
                const g = deuxSemaines[0];
                const ecart = Math.round((Date.UTC(+g.jour.slice(0, 4), +g.jour.slice(5, 7) - 1, +g.jour.slice(8, 10)) - Date.UTC(+aujourdhui.slice(0, 4), +aujourdhui.slice(5, 7) - 1, +aujourdhui.slice(8, 10))) / 864e5);
                /* 29/12/2026 (porteur) : plus de compte à rebours (« Dans 7 jours ») ; au-delà de demain, la date, en lettres. */
                const quandCourt = ecart <= 0 ? "Aujourd'hui" : ecart === 1 ? "Demain" : jourFr(g.jour).replace(/ \d{4}$/, "").replace(/^./, c => c.toUpperCase());
                const heure = heureFr(g.debuts[0] || g.debut);
                return (
                  /* 09/12/2026 (porteur) : une phrase, lisible sans défiler : « Aujourd'hui : Examen du PLF 2027 ». */
                  <View testID="cal-prochain" style={{ paddingVertical: PAS * 3, paddingHorizontal: PAS * 4, borderRadius: RAYON.carte, backgroundColor: couleurs.carte }}>
                    {/* 16/12/2026 (brief, chantier 2) : la carte entière ouvre la fiche ; le titre publié entier, deux lignes au
                        plus et « Lire tout » ; l'heure, l'organe et le type sur une ligne. */}
                    <TitreDepliable testID="cal-prochain-titre" texte={g.titre.trim().replace(/\.\s*$/, "")} style={enClair(g).style}
                      lien={{ onPress: () => setFiche(g), etiquette: `Prochain rendez-vous : ${quandCourt}${heure ? `, ${heure}` : ""}, ${metaDe(g)}. ${enClair(g).nom}${g.titre}. Ouvrir la fiche`,
                        avant: <><Text style={[TYPO.etiquette, { color: couleurs.encre }]}>{[quandCourt, heure ? heure.replace(/ /g, "\u00a0") : null].filter(Boolean).join(" · ")}</Text>{enClair(g).ligne}</> }} />
                    <Text style={TYPO.note}>{metaDe(g)}</Text>
                  </View>
                );
              })() : null}

              <Pressable onPress={() => setFiltres(f => !f)} accessibilityRole="button" accessibilityState={{ expanded: filtres }} aria-expanded={filtres}
                accessibilityLabel={filtres ? "Masquer les filtres" : "Filtrer : institution, thème, jour du mois"}
                style={({ pressed }) => [secondaire.bouton, { flexDirection: "row", alignItems: "center", gap: PAS * 2 }, pressed && enfonce(true)]}>
                <Ionicons name="options-outline" size={16} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
                <Text style={secondaire.texte}>{filtres ? "Masquer les filtres" : `Filtrer${institution || theme ? " (actif)" : ""}`}</Text>
              </Pressable>
              {filtres ? <>
              {/* Filtre : trois choix, sans compteur (13/11/2026). */}
              <Onglets etiquette="Afficher une institution" actif={institution ?? "tout"} choisir={c => setInstitution(c === "tout" ? null : c)}
                valeurs={[{ cle: "tout", texte: "Tout" }, { cle: "Assemblée nationale", texte: "Assemblée" }, { cle: "Sénat", texte: "Sénat" }]} />

              {/* Les thèmes, sous les institutions : un toucher filtre, un second toucher retire. */}
              <ChipsThemes themes={THEMES_CALENDRIER as string[]} actif={theme} choisir={setTheme} />
              {theme ? (
                <Text style={TYPO.note} testID="calendrier-note-theme">
                  Thème « {theme} » : rangement fait par Repère d'après les mots du titre, car l'Assemblée et le Sénat ne publient pas de thème. Un rendez-vous peut être mal rangé, ou ne pas l'être.
                </Text>
              ) : null}

              <Pressable onPress={() => setMois(m => !m)} accessibilityRole="button" accessibilityState={{ expanded: mois }} aria-expanded={mois}
                accessibilityLabel={mois ? "Masquer le calendrier du mois" : "Choisir un jour dans le mois"}
                style={({ pressed }) => [secondaire.bouton, { flexDirection: "row", alignItems: "center", gap: PAS * 2 }, pressed && enfonce(true)]}>
                <Ionicons name="calendar-outline" size={16} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
                <Text style={secondaire.texte}>{mois ? "Masquer le mois" : "Choisir un jour"}</Text>
              </Pressable>
              {mois ? (
                <View testID="calendrier-mois" accessibilityRole="none" accessibilityLabel="Calendrier du mois" style={{ gap: 2 }}>
                  <View style={{ flexDirection: "row" }}>
                    {LETTRES.map((l, i) => <Text key={i} style={{ flex: 1, textAlign: "center", color: couleurs.sourd, fontWeight: "500", fontSize: 14 }}>{l}</Text>)}
                  </View>
                  {Array.from({ length: cases.length / 7 }, (_, ligne) => (
                    <View key={ligne} style={{ flexDirection: "row" }}>
                      {cases.slice(ligne * 7, ligne * 7 + 7).map((c, k) => c ? (
                        <Case key={c} iso={c} jour={jour} nb={compte[c] || 0} taille="mois" onPress={() => choisirJour(c)} />
                      ) : <View key={"v" + k} style={{ flex: 1, minHeight: 44 }} />)}
                    </View>
                  ))}
                </View>
              ) : null}
              </> : null}

              <Text ref={ancreFrise} testID="ancre-frise" style={[TYPO.corps, { fontWeight: "600" }]}>{choisi && etiquetteJour ? `${etiquetteJour}. ` : ""}{phrase}</Text>
              {choisi ? (
                <Pressable onPress={() => setChoisi(false)} accessibilityRole="button" accessibilityLabel="Revenir à la liste des deux prochaines semaines"
                  style={({ pressed }) => [secondaire.bouton, pressed && enfonce(true)]}>
                  <Text style={secondaire.texte}>Voir les deux prochaines semaines</Text>
                </Pressable>
              ) : null}

              {/* V35 bloc 2 (D68) : un bloc par jour (« Mardi 3 novembre »), puis la source. */}
              {(choisi || suite ? parJour(montres) : visiblesDefaut).map(([iso, items], rang) => {
                const ouvert = choisi || ouverts.has(iso);
                return (
                <View key={iso} testID="jour-frise">
                <Carte echelon="france" serree>
                  {/* 09/12/2026 (porteur, calendrier simplifié) : l'en-tête du jour est un accordéon, fermé à l'arrivée ; il
                      dit le nombre de rendez-vous et le sujet court du premier. */}
                  <Pressable testID="jour-entete" onPress={() => basculerJour(iso)} accessibilityRole="button"
                    accessibilityState={{ expanded: ouvert }} aria-expanded={ouvert}
                    accessibilityLabel={`${jourFr(iso) || iso}, ${items.length} rendez-vous. ${ouvert ? "Fermer" : "Ouvrir"} ce jour`}
                    style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 3, ...enfonce(pressed) })}>
                    <NoeudJour iso={iso} rang={rang} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text {...niveauTitre(2)} style={[TYPO.corps, { fontWeight: "600" }]}>{iso === aujourdhui ? "Aujourd'hui · " : iso === decaler(aujourdhui, 1) ? "Demain · " : ""}{iso === aujourdhui || iso === decaler(aujourdhui, 1) ? jourFr(iso) : majuscule(jourFr(iso))}</Text>
                      {ouvert ? null : <Text style={TYPO.note}>{`${items.length} rendez-vous · ${[...new Set(items.map(x => x.institution === "Sénat" ? "Sénat" : "Assemblée"))].join(" et ")}`}</Text>}
                    </View>
                    <Ionicons name={ouvert ? "chevron-up" : "chevron-down"} size={18} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
                  </Pressable>
                  {ouvert ? parMoment(items).map(([moment, liste]) => (
                    <View key={moment} style={{ gap: PAS * 4 }}>
                      <Text {...niveauTitre(2)} style={[TYPO.etiquette, { paddingTop: PAS * 2 }]}>{moment}</Text>
                      {liste.map((g, i) => <Ligne key={g.debut + i} g={g} ouvrir={setFiche} resumes={resumes} />)}
                    </View>
                  )) : null}
                </Carte>
                </View>
                );
              })}
              {!choisi && !suite && parJour(montres).length > visiblesDefaut.length ? (
                <LienFleche role="button" texte={parJour(montres).length - visiblesDefaut.length === 1 ? "Voir le jour suivant" : `Voir les ${parJour(montres).length - visiblesDefaut.length} jours suivants`} onPress={() => setSuite(true)} />
              ) : null}
              {montres.length ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                  {lues.map(x => <PastilleSource key={x.institution} nom={x.institution === "Sénat" ? "Sénat" : "Assemblée"} source={srcAgenda(x.source)} />)}
                </View>
              ) : null}
              {/* 02/12/2026 (refonte) : le jalon de la prochaine élection, au pied de la frise, d'après lib/elections.ts (sources
                  officielles, fenêtre de 180 jours). Un fait daté, pas un compte à gagner (invariant 6). */}
              {(() => {
                const pe = prochaineElection(new Date());
                if (!pe || !pe.election.date) return null;
                return (
                  <View role="group" testID="jalon-election" accessible accessibilityLabel={`Prochaine élection : ${pe.election.titre}, le ${dateFr(pe.election.date)}.`}
                    style={{ flexDirection: "row", alignItems: "center", gap: PAS * 3, padding: PAS * 4, borderRadius: RAYON.carte, borderWidth: 1, borderColor: couleurs.trait, backgroundColor: couleurs.carte }}>
                    <View style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 3, borderColor: couleurs.encre, alignItems: "center", justifyContent: "center" }}>
                      <Ionicons name="checkbox-outline" size={22} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={TYPO.etiquette}>Prochaine élection</Text>
                      <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras, color: couleurs.encre }]}>{pe.election.titre}</Text>
                      <Text style={TYPO.note}>{dateFr(pe.election.date)}</Text>
                    </View>
                  </View>
                );
              })()}
              <DateDonnee quoi="Relevé de l'agenda" date={releveAncien} testID="maj-agenda" />
              {/* V34 bloc 7 (audit) : la mention passe sous la liste, pour que le premier rendez-vous ne soit pas repousse sous la barre d'onglets. */}
              <Text style={TYPO.note}>Sous réserve de modification : l'agenda peut changer, le site officiel fait foi.</Text>
              {!aVenir.length && toutes.length ? (
                <Pressable onPress={() => { setInstitution(null); setTheme(null); }} accessibilityRole="button" accessibilityLabel="Retirer les filtres"
                  style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
                  <Text style={{ color: couleurs.lien, fontWeight: "500" }}>Rien dans les agendas relevés pour ce filtre. Retirer les filtres</Text>
                </Pressable>
              ) : null}
              {!toutes.length && !dernierBrut ? <Vide {...AGENDA_VIDE} /> : null}
            </>
          )}

          <FicheRendezVous g={fiche} fermer={() => setFiche(null)} resumes={resumes} />
          {/* 09/12/2026 (porteur, « moins de scroll ») : trois liens discrets au lieu de trois cartes. */}
          <GroupeLiens>
            <LienFleche testID="lien-semaine" icone="newspaper-outline" texte="Ce qui a été publié cette semaine" etiquette="Ouvrir ce qui a été publié cette semaine" onPress={() => router.push("/semaine")} />
            <LienFleche icone="git-network-outline" texte="Comment une loi devient loi" etiquette={`Ouvrir : comment une loi devient loi, ${ETAPES_LOI.length} étapes`} onPress={() => router.push("/procedure")} />
            <LienFleche icone="help-circle-outline" texte="Questions au Gouvernement" etiquette="Ouvrir les Questions au Gouvernement" onPress={() => router.push("/scrutins?mode=qag")} />
            <LienFleche icone="book-outline" texte="Dictionnaire citoyen" etiquette="Ouvrir le dictionnaire citoyen" onPress={() => router.push("/dictionnaire")} />
          </GroupeLiens>
        </Page>
      );
    }} />
  );
}
