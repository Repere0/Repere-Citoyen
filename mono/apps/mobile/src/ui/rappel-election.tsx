/* LE RAPPEL DE LA PROCHAINE ÉLECTION, sur l'accueil (V37, bloc 6, 31/10/2026).
 * Une carte, une question : quand vote-t-on, et comment. Dates de lib/elections.ts (vérifiées et sourcées).
 * Rien n'est affiché si aucune élection ne tombe dans les 180 jours. */
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { dateFr } from "@repere/core";
import { ELECTIONS_SOURCE, ELECTIONS_VERIFIEES_LE, prochaineElection } from "../lib/elections";
import { CIBLE, PAS, POLICE, RAYON, couleurs } from "../lib/theme";
import { enfonce } from "./mouvement";

/* 09/11/2026 : l'accueil suit le thème (maquettes Stitch) ; la carte aussi. */
const D = couleurs;

/* 29/12/2026 (porteur) : plus de compte à rebours, ni animé ni écrit (« dans 103 jours ») ; la date seule. */

export function RappelElection({ aujourdhui = new Date(), compact = false }: { aujourdhui?: Date; compact?: boolean }) {
  const trouve = prochaineElection(aujourdhui);
  if (!trouve) return null;
  const { election, jours } = trouve;
  const titre = election.type === "presidentielle" ? "Élection présidentielle" : "Élections législatives";
  const date = dateFr(election.date);
  const quand = jours === 0 ? "aujourd'hui" : `le ${date}`;
  /* « compact » (porteur, 10/12/2026, accueil du téléphone en deux écrans) : une ligne qui mène à la page de l'élection
     (« Comment voter »), la source dessous ; 202 px mesurés avant. Mêmes faits, même source. */
  if (compact) return (
    <View style={{ gap: PAS, padding: PAS * 3, borderRadius: RAYON.carte, backgroundColor: D.carte }}>
      <Pressable onPress={() => router.push("/presidentielle-2027")} accessibilityRole="link" testID="rappel-election"
        accessibilityLabel={`${titre}, ${quand}. Comment voter`}
        style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 3, ...enfonce(pressed) })}>
        <Ionicons name="calendar-outline" size={22} color={D.encre} accessible={false} importantForAccessibility="no" />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: POLICE.titre, fontSize: 16, lineHeight: 22, color: D.encre }}>{election.type === "presidentielle" ? "Présidentielle" : "Législatives"} {quand}</Text>
          <Text style={{ fontSize: 14, lineHeight: 20, color: D.sourd }}>Comment voter ?</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={D.sourd} accessible={false} importantForAccessibility="no" />
      </Pressable>
      <Text style={{ fontSize: 14, lineHeight: 20, color: D.sourd }}>Source : {ELECTIONS_SOURCE.producteur}, vérifié le {dateFr(ELECTIONS_VERIFIEES_LE)}.</Text>
    </View>
  );
  return (
    <View role="group" accessibilityLabel={`${titre}, ${quand}`}
      style={{ gap: PAS * 2, padding: PAS * 4, borderRadius: RAYON.carte, backgroundColor: D.carte }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 3 }}>
        <Ionicons name="calendar-outline" size={22} color={D.encre} accessible={false} importantForAccessibility="no" />
        <Text style={{ flex: 1, fontFamily: POLICE.titre, fontSize: 16, lineHeight: 24, color: D.encre }}>{titre}</Text>
      </View>
      <Text style={{ fontSize: 16, lineHeight: 21, color: D.encre }}>{jours === 0 ? `Aujourd'hui (${date})` : date}</Text>
      <Pressable onPress={() => router.push("/presidentielle-2027")} accessibilityRole="link" accessibilityLabel="Comment voter"
        style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start", ...enfonce(pressed) })}>
        <Text style={{ fontSize: 16, fontWeight: "600", color: D.encre }}>Comment voter ?</Text>
      </Pressable>
      <View style={{ flexDirection: "row", alignItems: "center", gap: PAS }}>
        <Ionicons name="link-outline" size={14} color={D.sourd} accessible={false} importantForAccessibility="no" />
        <Text style={{ flex: 1, fontSize: 14, lineHeight: 20, color: D.sourd }}>
          Source : {ELECTIONS_SOURCE.producteur}, vérifié le {dateFr(ELECTIONS_VERIFIEES_LE)}.
        </Text>
      </View>
    </View>
  );
}
