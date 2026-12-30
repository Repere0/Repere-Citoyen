/* LES CANDIDATS (porteur, 25/12/2026, ADR 0038). Avant la liste officielle : les candidatures déclarées, liste non officielle, même ligne pour tous.
 * Dès que la liste du Conseil constitutionnel est saisie et complète (@repere/core, lireCandidatsOfficiels), la page montre la liste officielle et
 * ses parrainages ; les déclarations restent derrière un bouton. Ni programme, ni biographie, ni photo, ni site de campagne. */
import { Precisions, TextePrecision } from "../ui/precisions";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { Stack } from "expo-router";
import { lireCandidatsOfficiels } from "@repere/core";
import { LienSortant } from "../lib/composants";
import { chargerPresidentielle } from "../lib/donnees";
import { couleurs, PAS, POLICE, TYPO } from "../lib/theme";
import { useTheme } from "../lib/themeChoix";
import { CandidatsDeclares } from "../ui/candidats-declares";
import { LienFleche } from "../ui/liens-premium";
import { Page, Question } from "../ui/page";

type Candidat = { id: string; prenom: string; nom: string; parrainages: number; url: string };

export default function Candidats() {
  useTheme();
  const [liste, setListe] = useState<Candidat[]>([]);
  const [archives, setArchives] = useState(false);
  useEffect(() => {
    let vivant = true;
    chargerPresidentielle("candidats").then((r: { donnees: unknown }) => { if (vivant) setListe(lireCandidatsOfficiels(r.donnees) as Candidat[]); }).catch(() => undefined);
    return () => { vivant = false; };
  }, []);
  return (
    <Page colonnes={false} sansDate>
      <Stack.Screen options={{ title: "Candidats" }} />
      <View testID="candidats" style={{ maxWidth: 720, width: "100%", gap: PAS * 6 }}>
        <Question etiquette="Présidentielle 2027" question={liste.length ? "Candidats officiels (Conseil constitutionnel)" : "Candidats déclarés"} />
        {liste.length ? (
          <View>
            <Text style={TYPO.note}>Dans l'ordre de la liste officielle. Nombre de parrainages validés, tel que publié.</Text>
            {liste.map(c => (
              <View key={c.id} testID="candidat-officiel" style={{ paddingVertical: PAS * 3, gap: PAS, borderTopWidth: 1, borderTopColor: couleurs.trait }}>
                <Text style={[TYPO.corps, { color: couleurs.encre, fontFamily: POLICE.texteGras }]}>{`${c.prenom} ${c.nom}`}</Text>
                <Text style={TYPO.corps}>{`Candidature validée. ${c.parrainages.toLocaleString("fr-FR")} parrainages validés.`}</Text>
                <LienSortant url={c.url} texte="Le texte officiel" />
              </View>
            ))}
            {archives ? null : <LienFleche testID="voir-declarations" role="button" icone="archive-outline" texte="Voir les déclarations initiales" onPress={() => setArchives(true)} />}
          </View>
        ) : null}
        {!liste.length || archives ? <CandidatsDeclares /> : null}
        {/* 29/12/2026 (porteur, 18 h 54) : la règle des 500 parrainages, dans une bulle. */}
        <Precisions testID="precisions-parrainages" titre="Ce qu'il faut pour être candidat">
          <TextePrecision>Se déclarer ne suffit pas : un candidat doit être présenté par au moins 500 élus. Le Conseil constitutionnel vérifie ces parrainages, puis arrête la liste. Repère n'ajoute ni programme, ni biographie, ni commentaire.</TextePrecision>
          <LienSortant url="https://www.conseil-constitutionnel.fr/" texte="Le site du Conseil constitutionnel" />
        </Precisions>
      </View>
    </Page>
  );
}
