/* TEXTES DE L'ASSEMBLÉE (09/12/2026) : déplacés de app/scrutins.tsx pour servir aux Questions au Gouvernement ET aux
   questions écrites. Une seule règle de nettoyage, un seul résumé extractif. */
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { resumeExtractif } from "../lib/resume-extractif";
import { BOUTON, PAS, TYPO, couleurs, RAYON, POLICE } from "../lib/theme";

const boutonSecondaire = () => ({ minHeight: 48, borderRadius: RAYON.pastille, alignItems: "center" as const, justifyContent: "center" as const, paddingHorizontal: PAS * 6, backgroundColor: couleurs.voile });

/* Les archives QAG contiennent du HTML dans certains champs. Repère n'affiche
 * jamais les balises brutes : on nettoie uniquement la présentation, sans
 * reconstituer ni résumer le contenu absent. */
export function textePropre(value: string | null | undefined) {
  if (!value) return null;
  return value
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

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
          style={({ pressed }) => [boutonSecondaire(), bouton, pressed && { opacity: 0.7 }]}>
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
        style={({ pressed }) => [boutonSecondaire(), bouton, pressed && { opacity: 0.7 }]}>
        <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras }, texteBouton]}>Lire la réponse complète</Text>
      </Pressable>
    </View>
  );
}
