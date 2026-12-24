/* ÉLECTIONS : LES DATES ET LES DÉMARCHES (Bloc 4 du mandat du 24/12/2026). Page de procédure : quand voter, s'inscrire, donner
 * procuration, trouver son bureau. Ni candidat, ni programme, ni sondage : ils n'ont pas leur place ici. Dates : lib/elections.ts. */
import { Text, View } from "react-native";
import { Stack } from "expo-router";
import { dateFr } from "@repere/core";
import { Carte, LienSortant } from "../lib/composants";
import { ELECTIONS, ELECTIONS_SOURCE, ELECTIONS_VERIFIEES_LE, INSCRIPTION, joursAvant, SECOND_TOUR, STATUT_DATES } from "../lib/elections";
import { PAS, TYPO } from "../lib/theme";
import { useTheme } from "../lib/themeChoix";
import { GuideVote } from "../ui/guide-vote";
import { Page, Question } from "../ui/page";
import { Timeline } from "../ui/timeline";

export default function Elections() {
  useTheme();
  const tour1 = ELECTIONS.find(e => e.type === "presidentielle")?.date as string;
  const etapes = [
    { date: INSCRIPTION.limite, libelle: "Dernier jour pour s'inscrire sur les listes électorales, sauf cas particuliers", lien: null },
    { date: tour1, libelle: "Élection présidentielle : premier tour", lien: null },
    { date: SECOND_TOUR, libelle: "Élection présidentielle : second tour", lien: null },
  ].filter(e => joursAvant(e.date) >= 0);
  return (
    <Page>
      <Stack.Screen options={{ title: "Élections" }} />
      <Question etiquette="Élections" question="Quand voter, et comment ?" />
      {etapes.length ? (
        <Carte titre="Les dates à retenir">
          <View testID="dates-elections"><Timeline etapes={etapes} /></View>
          <Text style={TYPO.note}>{STATUT_DATES}</Text>
          <LienSortant url={INSCRIPTION.url} texte="Les cas particuliers d'inscription, sur service-public.fr" />
          <LienSortant url={ELECTIONS_SOURCE.url} texte="Les dates du scrutin, sur service-public.fr" />
          <Text style={TYPO.micro}>Source : {ELECTIONS_SOURCE.producteur}, vérifié le {dateFr(ELECTIONS_VERIFIEES_LE)}.</Text>
        </Carte>
      ) : null}
      <View style={{ marginTop: PAS }}><GuideVote sansDates /></View>
    </Page>
  );
}
