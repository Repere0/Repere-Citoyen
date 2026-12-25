/* LE FIL D'ARIANE DES FICHES (porteur, 25/12/2026) : Élus › Députés › le nom. La même forme pour un député et un sénateur. */
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { CIBLE, couleurs, PAS, TYPO } from "../lib/theme";
import { enfonce } from "./mouvement";

function Etape({ texte, vers }: { texte: string; vers: () => void }) {
  return (
    <Pressable onPress={vers} accessibilityRole="link" accessibilityLabel={`Aller à : ${texte}`} style={({ pressed }) => ({ minHeight: CIBLE, minWidth: CIBLE, justifyContent: "center", paddingRight: PAS * 2, ...enfonce(pressed) })}>
      <Text style={[TYPO.note, { color: couleurs.lien }]}>{`${texte} ›`}</Text>
    </Pressable>
  );
}

export function FilAriane({ chambre, nom }: { chambre: "deputes" | "senateurs"; nom: string }) {
  return (
    <View testID="fil-ariane" role="navigation" accessibilityLabel="Fil d'Ariane" style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap" }}>
      <Etape texte="Élus" vers={() => router.navigate("/elus")} />
      <Etape texte={chambre === "deputes" ? "Députés" : "Sénateurs"} vers={() => router.navigate({ pathname: "/elus", params: { f: chambre } })} />
      <Text style={TYPO.note} aria-current="page">{nom}</Text>
    </View>
  );
}
