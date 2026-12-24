/* TEXTES DE L'ASSEMBLÉE (09/12/2026) : déplacés de app/scrutins.tsx pour servir aux Questions au Gouvernement ET aux
   questions écrites. Une seule règle de nettoyage, un seul résumé extractif. */
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { resumeExtractif } from "../lib/resume-extractif";
import { texteSansBalises } from "@repere/core";
import { BOUTON, PAS, TYPO, couleurs, RAYON, POLICE } from "../lib/theme";
import { enfonce } from "./mouvement";

const boutonSecondaire = () => ({ minHeight: 48, borderRadius: RAYON.pastille, alignItems: "center" as const, justifyContent: "center" as const, paddingHorizontal: PAS * 6, backgroundColor: couleurs.voile });

/* Le nettoyage du HTML de l'Assemblée est une règle du cœur (texteSansBalises), testée dans tests/questions-ecrites. */
export const textePropre = (value: string | null | undefined) => texteSansBalises(value);

/* 12/11/2026 : l'essentiel de la réponse d'abord (2 ou 3 phrases recopiées, choisies par un calcul de
   Repère : lib/resume-extractif), la réponse entière à un geste. Réponse courte : affichée entière. */
/* « plein » (porteur, 08/12/2026, ordinateur) : « Lire la réponse complète » était invisible ; il devient un vrai bouton,
   fond gris très foncé en clair, ivoire en sombre, texte contrasté (4,5:1 au moins, mesuré par desktop-ux-final-web.mjs). */
export function ReponseResumee({ texte, plein = false }: { texte: string; plein?: boolean }) {
  const [entiere, setEntiere] = useState(false);
  const bouton = plein ? { backgroundColor: BOUTON.fond } : null;
  const texteBouton = plein ? { color: BOUTON.texte } : null;
  const r = useMemo(() => resumeExtractif(texte), [texte]);
  if (r.complet || entiere) {
    return (
      <View style={{ gap: PAS * 2 }}>
        <Text style={TYPO.corps}>{texte}</Text>
        {!r.complet ? <Pressable onPress={() => setEntiere(false)} accessibilityRole="button" accessibilityLabel="Revenir au résumé"
          style={({ pressed }) => [boutonSecondaire(), bouton, pressed && enfonce(true)]}>
          <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras }, texteBouton]}>Revenir au résumé</Text></Pressable> : null}
      </View>
    );
  }
  return (
    <View style={{ gap: PAS * 3 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2 }}>
        <Ionicons name="sparkles-outline" size={16} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
        <Text style={TYPO.etiquette}>L'essentiel · résumé automatique</Text>
      </View>
      {r.phrases.map((p, i) => (
        <View key={i} style={{ flexDirection: "row", gap: PAS * 3 }}>
          <View style={{ width: 3, borderRadius: 2, backgroundColor: couleurs.trait }} />
          <Text style={[TYPO.corps, { flex: 1 }]}>{p}</Text>
        </View>
      ))}
      <Text style={TYPO.note}>Calcul Repère : {r.phrases.length} phrases de la réponse, recopiées telles quelles et choisies selon les mots qu'elles répètent. Aucune n'est reformulée.</Text>
      <Pressable onPress={() => setEntiere(true)} accessibilityRole="button" accessibilityLabel="Lire la réponse complète"
        style={({ pressed }) => [boutonSecondaire(), bouton, pressed && enfonce(true)]}>
        <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras }, texteBouton]}>Lire la réponse complète</Text>
      </Pressable>
    </View>
  );
}
