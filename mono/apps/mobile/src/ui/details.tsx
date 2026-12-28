/* DÉTAILS — accordéon inline, fermé par défaut (V28, bloc 1).
 * Principe : rien n'est supprimé. Ce qui n'est pas à l'écran au premier regard reste à un
 * geste. 27/12/2026 (porteur) : un seul dessin pour « ouvrir » dans toute l'application, le chevron bas, qui se retourne
 * une fois ouvert. « Voir plus › » et « + » ne se dessinent plus.
 * Le fondu dure 200 ms ; si le téléphone demande moins d'animations, il est immédiat. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { CIBLE, couleurs, PAS, POLICE, TYPO } from "../lib/theme";
import { TRANSITION } from "../lib/bureau";
import { useMouvementReduit } from "./mouvement";
import { enfonce } from "./mouvement";

export function ChevronOuvrir({ ouvert, couleur }: { ouvert: boolean; couleur?: string }) {
  const reduit = useMouvementReduit();
  return (
    <View testID="chevron-ouvrir" style={[{ transform: [{ rotate: ouvert ? "180deg" : "0deg" }] }, reduit ? null : TRANSITION]}>
      <Ionicons name="chevron-down" size={20} color={couleur ?? couleurs.sourd} accessible={false} importantForAccessibility="no" />
    </View>
  );
}

/* Sur un fond sombre (carte de l'accueil), la couleur du texte et du lien se passe ici :
   les valeurs par défaut sont celles du thème clair. */
export function Details({ titre, children, ouvertParDefaut = false, couleur, lien }: {
  titre: string; children: ReactNode; ouvertParDefaut?: boolean; couleur?: string; lien?: string;
}) {
  const [ouvert, setOuvert] = useState(ouvertParDefaut);
  const reduit = useMouvementReduit();
  const fondu = useRef(new Animated.Value(ouvertParDefaut ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(fondu, { toValue: ouvert ? 1 : 0, duration: reduit ? 0 : 200, useNativeDriver: true }).start();
  }, [ouvert, reduit, fondu]);
  return (
    <View style={{ gap: PAS * 2 }}>
      <Pressable onPress={() => setOuvert(o => !o)} accessibilityRole="button" accessibilityState={{ expanded: ouvert }} aria-expanded={ouvert}
        accessibilityLabel={`${titre}. ${ouvert ? "Voir moins" : "Voir plus"}`}
        style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, ...enfonce(pressed) })}>
        <Text style={[TYPO.corps, { flex: 1, fontFamily: POLICE.titre }, couleur ? { color: couleur } : null]}>{titre}</Text>
        <ChevronOuvrir ouvert={ouvert} couleur={lien} />
      </Pressable>
      {ouvert ? (
        <Animated.View style={{ opacity: fondu, gap: PAS * 2 }}>{children}</Animated.View>
      ) : null}
    </View>
  );
}
