/* LA SEMAINE AU PARLEMENT, SUR L'ACCUEIL — 07/10/2026 (PR B de la refonte).
 *
 * Meme derivation que le site (#87, @repere/core semaineParlement) : sept jours
 * a partir d'aujourd'hui, un point par seance publique annoncee, et les votes
 * solennels de l'ordre du jour, mot pour mot.
 *
 * Pourquoi ici, alors que l'agenda avait quitte l'accueil le 30/09/2026 (« le
 * mettre parmi les trois reponses aurait laisse croire qu'il concerne la
 * commune ») : il revient SOUS les trois reponses, jamais parmi elles, et la
 * carte dit d'emblee qu'elle parle de tout le pays.
 *
 * Ce que la carte ne dit jamais :
 * - « aucune seance » pour un jour au-dela de l'agenda publie (`annonce`) ;
 * - une semaine complete quand une institution n'est pas arrivee : elle nomme
 *   celle qui manque ;
 * - une heure sans dire qu'elle est celle de Paris, sur un telephone regle
 *   ailleurs (outre-mer) : l'agenda est publie a l'heure de Paris.
 *
 * `testID="semaine-parlement"` : tests/parcours-web.mjs la mesure. */
import { Precisions, TextePrecision } from "./precisions";
import { useEffect, useState } from "react";
import { router } from "expo-router";
import { dateFr, heureFr, jourCourt, jourFr, LIBELLES, phraseAgendaAncien, semaineParlement } from "@repere/core";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AGENDA_PAS_ARRIVE } from "../lib/absences";
import { chargerAgendaAN, chargerCalendrierSenat } from "../lib/donnees";
import { srcAgenda } from "../lib/sources";
import { feuille, couleurs, CIBLE, OMBRE, PAS, RAYON, TYPO } from "../lib/theme";
import { typo } from "./reponse";
import { PastilleSource } from "./source";
import { AvecPicto } from "./picto";
import { enfonce } from "./mouvement";
import { niveauTitre } from "./titre";

type Jour = { date: string; seances: number; annonce: boolean };
type Vote = { debut: string; institution: string; texte: string };
type Semaine = {
  jours: Jour[]; total: number; votesSolennels: Vote[];
  institutions: { institution: string; source: Record<string, string> }[];
};

/* Au-dela de deux votes, la liste deviendrait l'ecran : le reste est dans le calendrier. */
const VOTES_MAX = 2;
const INSTITUTIONS = ["Assemblée nationale", "Sénat"];

const pluriel = (n: number, un: string, plusieurs: string) => `${n} ${n > 1 ? plusieurs : un}`;

function libelleJour(j: Jour) {
  if (j.seances) return `${jourFr(j.date)} : ${pluriel(j.seances, "séance publique", "séances publiques")}`;
  return `${jourFr(j.date)} : ${j.annonce ? "aucune séance publique annoncée" : "agenda pas encore publié"}`;
}

function grouper(votes: Vote[]) {
  const groupes: { cle: string; quand: string; textes: string[] }[] = [];
  for (const v of votes) {
    const cle = v.debut + "|" + v.institution;
    const g = groupes.find(x => x.cle === cle);
    if (g) g.textes.push(v.texte);
    else groupes.push({ cle, quand: `${jourFr(v.debut)}${heureFr(v.debut) ? ", " + heureFr(v.debut) : ""} · ${v.institution}`, textes: [v.texte] });
  }
  return groupes;
}

function horsParis() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone !== "Europe/Paris";
  } catch {
    return false;
  }
}

/* 01/12/2026 (porteur, décision C8) : la carte vit dans l'onglet « Le calendrier » ; là, `ici` retire son lien vers lui-même. */
/* `choisirJour` (02/12/2026, Calendrier V2) : donné, chaque jour de la bande devient un bouton qui affiche ce jour-là. */
/* `compact` (accueil de l'ordinateur seulement, 15/12/2026) : la phrase, les sept jours, les notes de fraîcheur et la
   source ; le détail des votes solennels reste au calendrier, à un geste. Avec le détail, la hauteur de la carte suivait
   la donnée du jour et l'accueil dépassait 1 440 x 900 (20 px dans la CI, 179 px en production le 15/12). */
/* SANS COMMUNE (porteur, 26/12/2026) : le même calendrier, lu directement dans les deux agendas nationaux. */
export function SemaineNationale({ style }: { style?: object }) {
  const [lu, setLu] = useState<{ sp: Semaine } | null>(null);
  useEffect(() => {
    let vivant = true;
    const rien = { donnees: null };
    Promise.all([chargerCalendrierSenat().catch(() => rien), chargerAgendaAN().catch(() => rien)])
      .then(([c, a]) => { if (vivant) setLu({ sp: semaineParlement({ cal: c.donnees, agendaAN: a.donnees, maintenant: new Date() }) as unknown as Semaine }); });
    return () => { vivant = false; };
  }, []);
  /* La place est tenue pendant la lecture : la page ne descend pas d'un coup. */
  if (!lu) return <View testID="semaine-parlement" accessibilityLabel="Agenda du Parlement en cours de lecture" role="group" style={[s.carte, { minHeight: 220 }, style]} />;
  return <SemaineParlement compact sp={lu.sp} lu nom="" style={style} />;
}

export function SemaineParlement({ sp, lu, nom, style, ici = false, choisirJour, jourChoisi, compact = false }: { sp: Semaine | null | undefined; lu: boolean; nom: string; style?: object; ici?: boolean; compact?: boolean; choisirJour?: (iso: string) => void; jourChoisi?: string | null }) {
  const aller = () => router.push("/a-venir");
  if (!lu || !sp || !sp.institutions.length) {
    return (
      <View testID="semaine-parlement" style={[s.carte, style]}>
        <AvecPicto picto="parlement"><Text style={TYPO.etiquette} {...niveauTitre(2)}>Cette semaine au Parlement</Text></AvecPicto>
        <Text style={s.phrase}>{typo(AGENDA_PAS_ARRIVE.titre)}</Text>
        <Text style={TYPO.note}>{typo(AGENDA_PAS_ARRIVE.corps)}</Text>
        {ici ? null : <Suite onPress={aller} />}
      </View>
    );
  }
  const lues = sp.institutions.map(x => x.institution);
  const manquantes = INSTITUTIONS.filter(i => !lues.includes(i));
  const votes = sp.votesSolennels;
  const memeLieu = votes.length && votes.every(v => v.institution === votes[0].institution)
    ? (votes[0].institution === "Sénat" ? "au Sénat" : "à l'Assemblée nationale") : "au Parlement";
  const phrase = votes.length
    ? `${pluriel(votes.length, "vote solennel annoncé", "votes solennels annoncés")} ${memeLieu} cette semaine.`
    : sp.total
      ? `${pluriel(sp.total, "séance publique annoncée", "séances publiques annoncées")} cette semaine.`
      : sp.jours.some(j => j.annonce)
        ? "Aucune séance publique n'est annoncée cette semaine."
        : "L'agenda de cette semaine n'est pas encore publié.";
  const pourquoi = !sp.total && sp.jours.some(j => j.annonce) ? "Sans séance publique, le travail continue : en commission, où les textes sont examinés avant la séance, et dans les circonscriptions. Les derniers votes restent consultables." : null;
  const notes = [
    /* État vide engageant (porteur, 26/11/2026) mais vrai : on ne dit pas « en pause » ni « revenez lundi », ce que
       l'agenda ne dit pas ; on dit où le travail continue. */
    /* 29/12/2026 (porteur, B5) : en page, la phrase passe dans une bulle « Pourquoi aucune séance cette semaine ? » ; sur
       l'accueil de l'ordinateur (compact), elle reste dans la ligne des notes. */
    compact && pourquoi ? pourquoi : null,
    /* Ordinateur : sans le nom de la commune (dont la longueur varie, jusqu'à « Saint-Germain-en-Laye ») : la ligne ne doit
       jamais se replier. Mesuré : à 98 % de la largeur en local, repliée sur la CI (17 px libres au lieu de 37). */
    /* 16/12/2026 (brief UI/UX, chantier 2) : dans le calendrier (`ici`), le titre de l'écran le dit déjà ; pas deux fois. */
    ici ? null : compact ? "Concerne tout le pays." : `Cela concerne tout le pays, pas seulement ${nom}.`,
    votes.length && !compact ? "Lors d'un vote solennel, chaque député vote à son nom." : null,
    manquantes.length && compact ? `${manquantes[0] === "Sénat" ? "Sénat" : "Assemblée"} : calendrier pas encore arrivé, seul${lues[0] === "Sénat" ? " le Sénat est compté" : "e l'Assemblée est comptée"}.` : null,
    manquantes.length && !compact ? `Le calendrier ${manquantes[0] === "Sénat" ? "du Sénat" : "de l'Assemblée nationale"} n'est pas arrivé : seules les séances ${lues[0] === "Sénat" ? "du Sénat" : "de l'Assemblée nationale"} sont comptées.` : null,
    /* Ordinateur : formulation courte (mesuré le 15/12/2026 : hors du fuseau de Paris, la note longue repliait la ligne). */
    horsParis() ? (compact ? "Heures de Paris." : "Jours et heures à l'heure de Paris, comme l'agenda publié.") : null,
    /* 08/10/2026 : l'age du releve, comme le site et le calendrier (invariant 9) */
    ...sp.institutions.map(x => phraseAgendaAncien(x.institution, x.source && x.source.releve_le)),
  ].filter(Boolean) as string[];

  return (
    <View testID="semaine-parlement" style={[s.carte, style]}>
      <AvecPicto picto="parlement"><Text style={TYPO.etiquette} {...niveauTitre(2)}>Cette semaine au Parlement</Text></AvecPicto>
      {/* 22/12/2026 (porteur : compacter) : au calendrier, la phrase tient sur une ligne (« cette semaine » est déjà le titre de la carte) ; les prochains rendez-vous remontent. */}
      <Text style={ici ? [TYPO.corps, { fontWeight: "600" }] : s.phrase}>{typo(ici ? phrase.replace(/ cette semaine\.$/, ".") : phrase)}</Text>

      {/* Sept colonnes egales : a 360 px, 44 px chacune. Le nombre est ecrit pour
          le lecteur d'ecran ; a l'oeil, des points (jamais plus de 4). */}
      {/* 26/12/2026 : touchables, les jours débordent de 8 px de chaque côté de la carte ; 45 px à 390 px d'écran (42,9 avant). */}
      {/* 29/12/2026 (porteur, B4) : sept jours sans séance (« – » ou « ? ») occupaient ~100 px pour ne rien dire ; la phrase
          au-dessus le dit déjà. La bande ne s'affiche que s'il y a au moins une séance. */}
      {sp.total ? <View style={[s.bande, choisirJour ? { marginHorizontal: -PAS * 2 } : null]}>
        {sp.jours.map((j, i) => (
          <Pressable key={j.date} testID="semaine-jour" accessible disabled={!choisirJour} onPress={choisirJour ? () => choisirJour(j.date) : undefined}
            accessibilityRole={choisirJour ? "button" : undefined} accessibilityState={choisirJour ? { selected: (jourChoisi ?? sp.jours[0].date) === j.date } : undefined}
            aria-pressed={choisirJour ? (jourChoisi ?? sp.jours[0].date) === j.date : undefined}
            accessibilityLabel={choisirJour ? `${libelleJour(j)} Afficher ce jour.` : libelleJour(j)}
            style={({ pressed }) => [s.jour, (compact || ici) && { paddingVertical: 2 }, (jourChoisi ? jourChoisi === j.date : i === 0) && s.jourAujourdhui, pressed && choisirJour ? enfonce(true) : null]}>
            <Text style={[s.jourNom, i === 0 && s.encre]}>{i === 0 ? "Auj." : jourCourt(j.date)}</Text>
            <Text style={s.jourNum}>{Number(j.date.slice(8, 10))}</Text>
            <View style={s.points}>
              {j.seances
                ? Array.from({ length: Math.min(j.seances, 4) }, (_, k) => <View key={k} style={s.point} />)
                : <Text style={s.jourNom}>{j.annonce ? "–" : "?"}</Text>}
            </View>
          </Pressable>
        ))}
      </View> : null}

      {/* Deux votes a la meme seance : la date et l'institution une seule fois
          (vu sur capture : « mardi 13 octobre 2026, 15 h » ecrit deux fois). */}
      {(compact ? [] : grouper(votes.slice(0, VOTES_MAX))).map(g => (
        <View key={g.cle} style={{ gap: PAS * 2 }}>
          <Text style={[TYPO.corps, { fontWeight: "600" }]}>{typo(g.quand)}</Text>
          {g.textes.map((t, i) => <Text key={i} testID="semaine-vote" style={TYPO.corps}>{typo(t)}</Text>)}
        </View>
      ))}
      {!compact && votes.length > VOTES_MAX ? (
        <Text style={TYPO.note}>{typo(`Et ${pluriel(votes.length - VOTES_MAX, "autre vote solennel", "autres votes solennels")} dans le calendrier.`)}</Text>
      ) : null}

      {/* 15/12/2026 (porteur) : sur l'accueil de l'ordinateur, les notes tiennent sur une ligne (formulation courte, mêmes
          faits) : l'accueil débordait de 27 px sur la CI. Rien n'est retiré. */}
      {compact
        ? (notes.length ? <Text testID="semaine-notes" style={TYPO.note}>{typo(notes.map(n => n.replace(/\.$/, "")).join(" · ") + ".")}</Text> : null)
        : notes.map(n => <Text key={n} style={TYPO.note}>{typo(n)}</Text>)}
      {!compact && pourquoi ? (
        <Precisions testID="pourquoi-sans-seance" titre="Pourquoi aucune séance cette semaine ?"><TextePrecision>{typo(pourquoi)}</TextePrecision></Precisions>
      ) : null}

      <View style={s.pied}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", flexShrink: 1 }}>
          {sp.institutions.map(x => (
            <PastilleSource key={x.institution} court nom={x.institution === "Sénat" ? "Sénat" : "Assemblée"} source={srcAgenda(x.source)} />
          ))}
        </View>
        {ici ? null : <Suite onPress={aller} />}
      </View>
    </View>
  );
}

function Suite({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={LIBELLES.calendrierOnglet}
      style={({ pressed }) => [s.suite, pressed && enfonce(true)]}>
      <Text style={s.suiteTexte}>{LIBELLES.calendrierOnglet} ›</Text>
    </Pressable>
  );
}

const s = feuille(() => StyleSheet.create({
  carte: { backgroundColor: couleurs.carte, borderRadius: RAYON.carte, paddingHorizontal: PAS * 4, paddingTop: PAS * 3, gap: PAS * 2, ...OMBRE },
  phrase: { ...TYPO.reponse, fontSize: 20, lineHeight: 26 },
  bande: { flexDirection: "row", gap: PAS },
  jour: { flex: 1, minWidth: 0, alignItems: "center", paddingVertical: PAS * 2, borderRadius: RAYON.bloc, backgroundColor: couleurs.sol, gap: 2 },
  jourAujourdhui: { borderWidth: 1.5, borderColor: couleurs.france },
  jourNom: { fontSize: 14, lineHeight: 20, color: couleurs.sourd },
  encre: { color: couleurs.encre, fontWeight: "600" },
  jourNum: { fontSize: 16, lineHeight: 22, fontWeight: "600", color: couleurs.encre },
  points: { flexDirection: "row", gap: 4, minHeight: 18, alignItems: "center" },
  point: { width: 6, height: 6, borderRadius: 3, backgroundColor: couleurs.france },
  pied: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: PAS * 2 },
  suite: { minHeight: CIBLE, justifyContent: "center", marginLeft: "auto" },
  suiteTexte: { fontSize: 16, fontWeight: "500", color: couleurs.lien },
}));
