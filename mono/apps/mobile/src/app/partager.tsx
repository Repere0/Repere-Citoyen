/* « PARTAGER UN VOTE » (hotfix partage V1.2, porteur, 03/12/2026 ; remplace les deux cartes 4:5 du 13/10/2026).
 *
 * Une carte, au format story (VoteStory : la ville en haut, le nom, la position en grand, le sujet, la date, une
 * source courte), puis la rangée d'icônes de partage (Instagram, TikTok, Snapchat, X, WhatsApp, Autres).
 * L'ancienne carte 2 (« Explication », texte coupé) devient une frise verticale dans la page : les étapes de la
 * loi, celle du scrutin marquée. Elle ne se partage pas : elle explique.
 *
 * Tout vient des données de la commune et de @repere/core. Si le vote n'est pas publié, la carte n'existe pas. */
import { Animated, Text, View } from "react-native";
import { Stack } from "expo-router";
import { chaineDecision, copieVoteVide, dateFr, etapeDuScrutin, ETAPES_LOI, ETAT_VOTE, memeNom, procedure, titreLisible } from "@repere/core";
import { couleurs, PAS, POLICE, TYPO } from "../lib/theme";
import { srcScrutins, srcVote } from "../lib/sources";
import { Vide } from "../lib/composants";
import { AvecDonnees, Page, Question } from "../ui/page";
import { useApparition } from "../ui/mouvement";
import { PartagerCarte } from "../ui/partage/bouton-partage";
import { CartePartage } from "../ui/partage/carte-partage";
import { useTheme } from "../lib/themeChoix";

const VERBE: Record<string, string> = {
  p: "a voté pour.",
  c: "a voté contre.",
  a: "s'est abstenu.",
};

type Vote = { sc: { t: string; d: string; n: string }; position?: string; qui?: string };

/* LA FRISE : les étapes de la loi, de haut en bas ; celle du scrutin en gras, avec son explication. */
function Frise({ actuelle }: { actuelle: number }) {
  return (
    <View role="group" testID="frise-loi" accessibilityLabel="Où en est le texte, selon la procédure">
      {ETAPES_LOI.map((e, i) => {
        const ici = i === actuelle, dernier = i === ETAPES_LOI.length - 1;
        return (
          <View key={e.cle} style={{ flexDirection: "row", gap: PAS * 3 }}>
            <View style={{ width: 14, alignItems: "center" }}>
              <View style={{ width: ici ? 14 : 8, height: ici ? 14 : 8, borderRadius: 7, marginTop: ici ? 4 : 7, backgroundColor: i <= actuelle ? couleurs.encre : couleurs.trait }} />
              {dernier ? null : <View style={{ flex: 1, width: 2, backgroundColor: i < actuelle ? couleurs.encre : couleurs.trait }} />}
            </View>
            <View style={{ flex: 1, paddingBottom: dernier ? 0 : PAS * 3, gap: PAS }}>
              <Text style={[TYPO.corps, { fontFamily: ici ? POLICE.titre : POLICE.texte, color: ici ? couleurs.encre : couleurs.sourd }]}>
                {e.titre}{ici ? " · ce vote" : ""}
              </Text>
              {ici ? <Text style={TYPO.note}>{e.texte}</Text> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

export default function Partager() {
  /* P0 du 09/12/2026 : l'écran s'abonne au thème ; sans cela, la bascule clair / sombre ne le redessinait pas. */
  useTheme();
  const apparition = useApparition(0);
  return (
    <AvecDonnees rendu={r => {
      const { d } = r;
      /* LE VOTE DE LA PERSONNE NOMMÉE, jamais le dernier vote de la commune. Sans
         personne identifiée, aucun vote n'est partagé : on le dit (core/votesVides.js). */
      const niveaux = chaineDecision({ fiche: d.fiche, paquet: r.paquet, index: r.index, deputes: r.deputes, elusRegion: r.elusRegion, dep: d.dep }) as { echelon: string; personne?: { nom: string } | null; autresCircos?: number }[];
      const france = niveaux.find(n => n.echelon === "france");
      const personne = france?.personne?.nom;
      const nom = personne || "Votre député";
      const vote = (d.faits as (Vote & { type: string; qui: string })[]).find(f => f.type === "vote" && !!f.position && memeNom(f.qui, personne)) as Vote | undefined;
      if (!vote || !vote.position || !VERBE[vote.position]) {
        /* Le repli : la règle partagée décide du texte selon l'état réel des données. */
        /* Un vote existe mais sa position n'a pas de libellé : ce n'est pas une absence. */
        const etat = vote ? ETAT_VOTE.DONNEE_ILLISIBLE
          : !r.votesLus ? ETAT_VOTE.RELEVE_NON_LU
          : !r.votesFiables ? ETAT_VOTE.RELEVE_INCOHERENT
          : france && france.autresCircos ? ETAT_VOTE.CIRCO_PARTAGEE
          : !personne ? ETAT_VOTE.CIRCO_SANS_DEPUTE
          : (d as unknown as { etatVotePour: (n: string) => string | null }).etatVotePour(personne) || ETAT_VOTE.POSITION_ABSENTE;
        const copie = copieVoteVide(etat, { nom: personne || "", elu: !!personne, releve: srcScrutins(d)?.releve, portee: d.srcScrutins && d.srcScrutins.portee });
        return (
          <Page>
            <Stack.Screen options={{ title: "Partager" }} />
            <Question etiquette="Partager" question="Rien à partager pour l'instant" />
            <Vide icone="share-social-outline" {...copie} />
          </Page>
        );
      }
      const verbe = VERBE[vote.position];
      const sujet = titreLisible(vote.sc.t);
      const date = dateFr(vote.sc.d);
      const idx = ETAPES_LOI.findIndex(e => e.cle === etapeDuScrutin(procedure(vote.sc.t)));
      const lienScrutin = srcVote(d, vote.sc)?.url || undefined;
      const repli = `${nom} ${verbe} ${sujet}\nVote à l'Assemblée nationale, ${date}. Source : scrutin n° ${vote.sc.n}.`;

      return (
        <Page>
          <Stack.Screen options={{ title: "Partager" }} />
          <Animated.View style={{ opacity: apparition, gap: PAS * 6 }}>
            <Question etiquette="Partager ce vote" question="Une carte, prête pour une story" />
            <PartagerCarte enLigne etiquette="Partager ce vote" repli={repli} lien={lienScrutin}
              rendu={ref => <CartePartage type="vote" refCarte={ref} commune={d.nomCommune} nom={nom} verbe={verbe} sujet={sujet} date={date} scrutin={vote.sc.n} />} />
            <View style={{ gap: PAS * 3 }}>
              <Text style={TYPO.etiquette}>Où en est le texte</Text>
              {idx >= 0 ? <Frise actuelle={idx} /> : <Text style={TYPO.corps}>Le scrutin ne précise pas l'étape du texte : Repère ne la devine pas.</Text>}
            </View>
          </Animated.View>
        </Page>
      );
    }} />
  );
}
