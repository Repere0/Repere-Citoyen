/* CANDIDATS ET PARRAINAGES (porteur, 25/12/2026) : strictement administratif. Un nom, le nombre de parrainages validés tel que publié, le
 * texte officiel. Ni programme, ni biographie, ni photo, ni parti, ni site de campagne ; la même ligne pour chacun, dans l'ordre de la
 * liste officielle. Avant sa publication, la page le dit et ne nomme personne (@repere/core, candidatOfficiel). */
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { Stack } from "expo-router";
import { lireCandidatsOfficiels } from "@repere/core";
import { LienSortant, Vide } from "../lib/composants";
import { chargerPresidentielle } from "../lib/donnees";
import { couleurs, PAS, POLICE, TYPO } from "../lib/theme";
import { useTheme } from "../lib/themeChoix";
import { Page, Question } from "../ui/page";

type Candidat = { id: string; prenom: string; nom: string; parrainages: number; url: string };
const OFFICIEL = "https://www.conseil-constitutionnel.fr/";

export default function Candidats() {
  useTheme();
  const [liste, setListe] = useState<Candidat[]>([]);
  useEffect(() => {
    let vivant = true;
    chargerPresidentielle("candidats").then((r: { donnees: unknown }) => { if (vivant) setListe(lireCandidatsOfficiels(r.donnees) as Candidat[]); }).catch(() => undefined);
    return () => { vivant = false; };
  }, []);
  return (
    <Page colonnes={false}>
      <Stack.Screen options={{ title: "Candidats et parrainages" }} />
      <View testID="candidats" style={{ maxWidth: 720, width: "100%", gap: PAS * 6 }}>
        <Question etiquette="Présidentielle 2027" question="Candidats et parrainages" />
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
          </View>
        ) : (
          <Vide icone="hourglass-outline" titre="Liste officielle non encore publiée."
            corps="Elle sera mise en ligne dès la publication par le Conseil constitutionnel (attendu mars 2027)." lien={{ texte: "Le site du Conseil constitutionnel", url: OFFICIEL }} />
        )}
        <Text style={TYPO.note}>Un candidat doit être présenté par au moins 500 élus. Le Conseil constitutionnel vérifie ces parrainages, puis arrête la liste. Repère n'ajoute ni programme, ni biographie, ni commentaire.</Text>
      </View>
    </Page>
  );
}
