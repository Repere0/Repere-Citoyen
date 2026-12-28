/* CONTACT (V30, blocs 3 et 4).
 *
 * L'adresse vient de EXPO_PUBLIC_CONTACT_EMAIL, comme ailleurs dans l'application : sans elle, rien
 * ne s'affiche (pas d'adresse inventée, pas de bouton mort). Le site web publie une adresse de contact
 * (Sources.jsx) ; l'application la lira quand la variable sera définie au moment de la publication.
 *
 * - ContacterElu : un courriel publié par la source ouvre la messagerie. Sinon, le lien va à la source
 *   officielle ; sans source, le texte dit « Contact non publié ». Les données de Repère ne portent
 *   aucun courriel d'élu à ce jour.
 * - SignalerErreur : une ligne « Signaler une erreur » (icone d'alerte) qui ouvre la messagerie, avec le sujet et le
 *   texte de la donnée déjà remplis. */
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { CIBLE, couleurs, PAS, POLICE, TYPO } from "../lib/theme";
import { useBureau } from "../lib/bureau";
import { LienSortant } from "../lib/composants";
import { enfonce } from "./mouvement";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { useContext, useEffect, useState } from "react";
import { ContextePied } from "../lib/pied";

const CONTACT = process.env.EXPO_PUBLIC_CONTACT_EMAIL || null;
const COURRIEL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContacterElu({ nom, courriel, lienSource, sourceNom }: {
  nom: string; courriel?: string | null; lienSource?: string | null; sourceNom?: string;
}) {
  if (courriel && COURRIEL.test(courriel)) {
    return (
      <Pressable onPress={() => ouvrirLien(`mailto:${courriel}`)} accessibilityRole="link"
        accessibilityLabel={`Contacter ${nom} par courriel. Ouvre la messagerie.`}
        style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
        <Text style={[TYPO.corps, { color: couleurs.lien, fontWeight: "500" }]}>Contacter {nom} ›</Text>
      </Pressable>
    );
  }
  if (lienSource && /^https:\/\//.test(lienSource)) {
    return <LienSortant url={lienSource} texte={`Contacter : voir la source officielle${sourceNom ? ` (${sourceNom})` : ""}`} />;
  }
  return <Text style={[TYPO.note, { color: couleurs.sourd }]}>Contact non publié.</Text>;
}

/* Le lien seul, compact (pied de page, 09/12/2026). */
export function LienSignaler({ contexte, donnee }: { contexte: string; donnee: string }) {
  const { bureau } = useBureau();
  /* 28/12/2026 : sans messagerie réglée, le geste ne produisait rien à l'écran. Il se confirme, et l'adresse reste lisible. */
  const [ouvert, setOuvert] = useState(false);
  if (!CONTACT) return null;
  const sujet = encodeURIComponent(`Erreur sur ${contexte}`);
  const corps = encodeURIComponent(`Ce que j'ai vu dans Repère :\n${donnee}\n\nCe qui est exact, et la source :\n`);
  return (
    <View style={{ flexShrink: 1 }}>
    <Pressable onPress={() => { ouvrirLien(`mailto:${CONTACT}?subject=${sujet}&body=${corps}`); setOuvert(true); }} accessibilityRole="link"
      accessibilityLabel={`Signaler une erreur sur ${contexte}. Ouvre la messagerie.`}
      style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start", ...enfonce(pressed) })}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Ionicons name="alert-circle-outline" size={16} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
        {/* Sur ordinateur (porteur, 08/12/2026) : les liens sont gras ; le téléphone ne change pas. */}
        <Text style={[TYPO.note, { color: couleurs.sourd, fontWeight: "500" }, bureau && { color: couleurs.lien, fontFamily: POLICE.texteGras, fontWeight: "700" }]}>Signaler une erreur</Text>
      </View>
    </Pressable>
    <View accessibilityLiveRegion="polite">
      {ouvert ? <Text style={TYPO.micro} selectable testID="signaler-suite">Votre messagerie s'ouvre : relisez, puis envoyez. Rien ne s'ouvre ? Écrivez à {CONTACT}.</Text> : null}
    </View>
    </View>
  );
}

/* Dans une Page, le signalement monte dans le pied de page ; ailleurs, le lien se dessine ici. */
export function SignalerErreur({ contexte, donnee }: { contexte: string; donnee: string }) {
  const declarer = useContext(ContextePied);
  useEffect(() => {
    if (!declarer) return;
    declarer({ contexte, donnee });
    return () => declarer(null);
  }, [declarer, contexte, donnee]);
  if (declarer) return null;
  return <View style={{ paddingBottom: PAS }}><LienSignaler contexte={contexte} donnee={donnee} /></View>;
}
