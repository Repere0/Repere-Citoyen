/* LES PRÉSIDENTIELLES DEPUIS 1965 (porteur, 25/12/2026) : la participation, tour par tour, d'après les décisions du Conseil constitutionnel. Aucun candidat
 * ni résultat ici (reporté à 2027). Les pourcentages et les blancs et nuls sont des calculs, annoncés comme tels. */
import { Text, View } from "react-native";
import { Stack } from "expo-router";
import { LienSortant } from "../lib/composants";
import { dateFr } from "@repere/core";
import { ANNEES, faitsDuTour, INTRO_PASSEES, METHODE_PASSEES, MODE_PASSEES, participationAnnee, RELEVE_PASSEES, TITRE_PASSEES } from "../lib/presidentielles-passees";
import { FILET, couleurs, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { useTheme } from "../lib/themeChoix";
import { Page, Question } from "../ui/page";
import { Volet, Volets } from "../ui/volet";

export default function PresidentiellesPassees() {
  useTheme();
  return (
    <Page sansDate colonnes={false}>
      <Stack.Screen options={{ title: "Depuis 1965" }} />
      <View testID="presidentielles-passees" style={{ maxWidth: 720, width: "100%", gap: PAS * 6 }}>
        <Question etiquette="Présidentielles" question={TITRE_PASSEES} sous={INTRO_PASSEES} />
        <Text style={TYPO.corps}>{MODE_PASSEES}</Text>
        <Volets>
        {ANNEES.map(({ annee, tours }) => (
          <Volet key={annee} testID="annee" titre={String(annee)} sous={participationAnnee(tours)}>
            {tours.map(t => (
              <View key={t.tour} testID="tour" style={{ padding: PAS * 4, gap: PAS, borderRadius: RAYON.bloc, borderWidth: 1, borderColor: FILET.n2, backgroundColor: couleurs.carte }}>
                <Text style={[TYPO.corps, { color: couleurs.encre, fontFamily: POLICE.texteGras }]}>{t.tour === 1 ? "Premier tour" : "Second tour"}</Text>
                {faitsDuTour(t).map(f => <Text key={f} style={TYPO.corps}>{f}</Text>)}
                <LienSortant url={t.url} texte={`Décision ${t.decision} du ${dateFr(t.rendueLe)}`} />
              </View>
            ))}
          </Volet>
        ))}
        </Volets>
        {/* Temporalité (29/12/2026) : la page n'a pas de date de publication (« sansDate ») ; la note dit quand Repère a relevé ces
            décisions. Dans le même paragraphe que la méthode : plafond de hauteur de la page (hauteurs-web). */}
        <Text style={TYPO.note} testID="releve-passees">{METHODE_PASSEES} Décisions du Conseil constitutionnel relevées par Repère le {dateFr(RELEVE_PASSEES)}.</Text>
      </View>
    </Page>
  );
}
