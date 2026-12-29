/* LES PRÉSIDENTIELLES DEPUIS 1965 (porteur, 25/12/2026) : la participation, tour par tour, d'après les décisions du Conseil constitutionnel. Aucun candidat
 * ni résultat ici (reporté à 2027). Les pourcentages et les blancs et nuls sont des calculs, annoncés comme tels.
 *
 * REFONTE DU 29/12/2026 (porteur, captures de 18 h 24 et 18 h 31 : « donnée brute en lignes de texte », puis « encore trop
 * complexe ») :
 *  - le titre dit ce que l'écran montre (une participation, pas un nombre d'électeurs) ;
 *  - UN chiffre en tête : la participation au second tour de l'élection choisie (la dernière d'emblée), le premier tour dessous ;
 *  - UNE série : onze colonnes fines, le second tour, qui partent de 0 (jamais d'axe tronqué). L'élection choisie à l'encre,
 *    les autres en gris ; toucher une colonne change le chiffre de tête. Ni légende, ni grille, ni moyenne : la phrase de
 *    lecture (core, phraseParticipation : première et dernière élection, plus bas et plus haut) dit le reste ;
 *  - les chiffres détaillés, la décision de chaque tour, la méthode et la date du relevé dans deux bulles fermées d'emblée
 *    (ui/precisions, porteur 18 h 54 : « garder ces précisions, mais les cacher derrière une bulle ») ;
 *  - pour le lecteur d'écran : chaque colonne est un bouton qui dit ses deux tours, et un tableau équivalent, hors du cadre
 *    visible, donne les 22 taux. Dessiné en blocs, comme le graphique du budget : aucune bibliothèque de plus. */
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Stack } from "expo-router";
import { LienSortant } from "../lib/composants";
import { enfonce } from "../ui/mouvement";
import { dateFr } from "@repere/core";
import {
  ANNEES, faitsDuTour, INTRO_PASSEES, METHODE_PASSEES, MODE_PASSEES, PHRASE_PASSEES,
  pourcentParticipation, RELEVE_PASSEES, tauxParticipation, TITRE_PASSEES, type Tour,
} from "../lib/presidentielles-passees";
import { FILET, couleurs, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { useTheme } from "../lib/themeChoix";
import { Page, Question } from "../ui/page";
import { Precisions, TextePrecision } from "../ui/precisions";

/* Lu par un lecteur d'écran, invisible à l'œil : hors du cadre, sans opacité nulle ni « display: none ». */
const HORS_ECRAN = { position: "absolute", width: 1, height: 1, overflow: "hidden", left: -10000, top: 0 } as const;
const HAUT = 120;
const t1 = (tours: Tour[]) => tours.find(t => t.tour === 1), t2 = (tours: Tour[]) => tours.find(t => t.tour === 2);

export default function PresidentiellesPassees() {
  useTheme();
  /* De la plus ancienne à la plus récente, de gauche à droite ; la dernière élection choisie d'emblée. */
  const chrono = [...ANNEES].reverse();
  const [an, setAn] = useState(chrono[chrono.length - 1].annee);
  const choisie = chrono.find(x => x.annee === an) ?? chrono[chrono.length - 1];
  const second = t2(choisie.tours), premier = t1(choisie.tours);
  /* La réponse reste visible (sa première phrase) ; le plus bas, le plus haut et « Calcul de Repère » passent dans la bulle. */
  const [lecture, ...suite] = (PHRASE_PASSEES ?? "").split(/(?<=\.) (?=Entre)/);
  return (
    <Page sansDate colonnes={false}>
      <Stack.Screen options={{ title: "Depuis 1965" }} />
      <View testID="presidentielles-passees" style={{ maxWidth: 720, width: "100%", gap: PAS * 6 }}>
        <Question etiquette="Présidentielles" question={TITRE_PASSEES} sous={INTRO_PASSEES} />

        <View style={{ gap: PAS * 4, padding: PAS * 4, borderRadius: RAYON.carte, backgroundColor: couleurs.carte, borderWidth: 1, borderColor: FILET.n1 }}>
          {/* Le chiffre de tête : l'élection choisie. */}
          <View testID="chiffre-participation" accessibilityLiveRegion="polite" style={{ gap: PAS }}>
            <Text style={TYPO.chiffre}>{second ? pourcentParticipation(second) : "—"}</Text>
            <Text style={[TYPO.corps, { color: couleurs.encre }]}>{`de participation au 2nd tour, en ${choisie.annee}`}</Text>
            {premier ? <Text style={TYPO.note}>{`1er tour : ${pourcentParticipation(premier)}`}</Text> : null}
          </View>

          {/* Onze colonnes : le second tour de chaque élection. Toucher une colonne la choisit. */}
          <View testID="graphique-participation" accessibilityRole="tablist" accessibilityLabel="Participation au 2nd tour de chaque présidentielle, de 1965 à 2022"
            style={{ height: HAUT, flexDirection: "row", alignItems: "flex-end", gap: PAS }}>
            {chrono.map(({ annee, tours }) => {
              const on = annee === an, s2 = t2(tours), s1 = t1(tours);
              return (
                <Pressable key={annee} testID={`annee-${annee}`} onPress={() => setAn(annee)} accessibilityRole="tab" accessibilityState={{ selected: on }} aria-selected={on}
                  accessibilityLabel={`${annee} : 2nd tour ${s2 ? pourcentParticipation(s2) : "non publié"}, 1er tour ${s1 ? pourcentParticipation(s1) : "non publié"}`}
                  style={({ pressed }) => ({ flex: 1, height: HAUT, justifyContent: "flex-end", ...enfonce(pressed) })}>
                  <View style={{ height: s2 ? HAUT * tauxParticipation(s2) : 0, borderRadius: 4, backgroundColor: on ? couleurs.encre : couleurs.sourd, opacity: on ? 1 : 0.7 }} />
                </Pressable>
              );
            })}
          </View>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: "row", justifyContent: "space-between", marginTop: -PAS * 3 }}>
            <Text style={TYPO.micro}>{String(chrono[0].annee)}</Text>
            <Text style={TYPO.micro}>{String(chrono[chrono.length - 1].annee)}</Text>
          </View>

          {lecture ? <Text testID="phrase-participation" style={[TYPO.note, { color: couleurs.encre }]}>{lecture}</Text> : null}
        </View>

        {/* 29/12/2026 (porteur, 18 h 54) : les précisions restent, repliées dans des bulles, fermées d'emblée partout. */}
        <View style={{ gap: PAS * 2 }}>
          <Precisions key={choisie.annee} testID="detail-election" titre={`Les chiffres de ${choisie.annee}`}>
            {choisie.tours.map(t => (
              <View key={t.tour} testID="tour" style={{ gap: PAS }}>
                <Text style={[TYPO.note, { color: couleurs.encre, fontFamily: POLICE.texteGras }]}>{t.tour === 1 ? "1er tour" : "2nd tour"}</Text>
                {faitsDuTour(t).map(f => <TextePrecision key={f}>{f}</TextePrecision>)}
                <LienSortant url={t.url} texte={`Décision ${t.decision} du ${dateFr(t.rendueLe)}`} />
              </View>
            ))}
          </Precisions>
          <Precisions testID="methode-passees" titre="Méthode et source">
            {suite.length ? <TextePrecision>{suite.join(" ")}</TextePrecision> : null}
            <TextePrecision>{MODE_PASSEES}</TextePrecision>
            {/* Temporalité (29/12/2026) : la page n'a pas de date de publication (« sansDate ») ; la bulle dit quand Repère a relevé
                ces décisions. */}
            <TextePrecision testID="releve-passees">{`${METHODE_PASSEES} Décisions du Conseil constitutionnel relevées par Repère le ${dateFr(RELEVE_PASSEES)}.`}</TextePrecision>
          </Precisions>
        </View>

        {/* Le tableau équivalent : les 22 taux, pour le lecteur d'écran (hors du cadre visible). */}
        <View role="table" testID="tableau-participation" aria-label="Participation à chaque présidentielle, par tour" style={HORS_ECRAN}>
          <View role="row"><Text role="columnheader">Élection</Text><Text role="columnheader">1er tour</Text><Text role="columnheader">2nd tour</Text></View>
          {chrono.map(({ annee, tours }) => (
            <View key={annee} role="row">
              <Text role="rowheader">{String(annee)}</Text>
              <Text role="cell">{t1(tours) ? pourcentParticipation(t1(tours) as Tour) : "non publié"}</Text>
              <Text role="cell">{t2(tours) ? pourcentParticipation(t2(tours) as Tour) : "non publié"}</Text>
            </View>
          ))}
        </View>

      </View>
    </Page>
  );
}
