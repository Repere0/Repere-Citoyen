/* LES THÈMES, EN UN GESTE (12/11/2026, décision du porteur) : une rangée de pastilles sur l'accueil. Toucher un thème
 * ouvre la recherche déjà filtrée sur ce thème (scrutins et questions au Gouvernement). Les thèmes sont ceux de
 * @repere/core (THEMES, D57) : les mêmes que les sujets d'intérêt du profil, aucun thème nouveau.
 * Le rangement d'un titre dans un thème se fait par mots-clés (core/themes.js) : approximatif, et la recherche le dit. */
import { Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { THEMES } from "@repere/core";
import { CIBLE, couleurs, PAS, POLICE, RAYON } from "../lib/theme";
import { enfonce } from "./mouvement";

export const ICONE_THEME: Record<string, keyof typeof Ionicons.glyphMap> = {
  "Santé": "medkit-outline", "École": "school-outline", "Transport": "bus-outline", "Environnement": "leaf-outline",
  "Budget": "wallet-outline", "Éducation": "school-outline", "Social": "people-outline", "Écologie": "leaf-outline", "Institutions": "business-outline", "Sécurité": "shield-checkmark-outline", "Économie": "briefcase-outline",
};

export function ChipsThemes({ actif, choisir, themes, ligne = false }: { actif?: string | null; choisir?: (t: string | null) => void; themes?: string[]; ligne?: boolean }) {
  const puces = (themes ?? (THEMES as string[])).map(t => {
        const on = actif === t;
        return (
          <Pressable key={t} onPress={() => (choisir ? choisir(on ? null : t) : router.push({ pathname: "/recherche", params: { theme: t } }))}
            accessibilityRole="button" accessibilityState={{ selected: on }}
            /* 28/11/2026 (C-11) : accessibilityState n'émet aucun attribut ARIA sur le web ; aria-pressed annonce l'état
               d'une puce-filtre. Rien en mode lien (sans `choisir`) : ce n'est pas une bascule. */
            aria-pressed={choisir ? on : undefined}
            accessibilityLabel={choisir ? `Thème ${t}${on ? ", choisi : le retirer" : ""}` : `Thème ${t} : voir les votes et les questions liés`}
            /* 16/12/2026 (porteur, accueil compact) : sur la rangée de l'accueil (`ligne`), des pilules plus légères : sans
               filet, sur le voile, texte de 14 ; la cible reste de 44 px. */
            style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * (ligne ? 1.5 : 2), paddingHorizontal: PAS * (ligne ? 3 : 4),
              borderRadius: RAYON.pastille, borderWidth: ligne && !on ? 0 : 1, borderColor: on ? couleurs.encre : couleurs.trait,
              backgroundColor: on ? couleurs.encre : ligne ? couleurs.voile : couleurs.carte, ...enfonce(pressed) })}>
            <Ionicons name={ICONE_THEME[t] ?? "pricetag-outline"} size={ligne ? 16 : 18} color={on ? couleurs.sol : couleurs.encre} accessible={false} importantForAccessibility="no" />
            <Text style={{ fontSize: ligne ? 14 : 16, fontFamily: POLICE.texteMoyen, color: on ? couleurs.sol : couleurs.encre }}>{t}</Text>
          </Pressable>
        );
      });
  /* « ligne » (porteur, 10/12/2026, accueil du téléphone en deux écrans) : une seule rangée qui glisse. Mesuré : les
     puces passées à la ligne le 08/12 (bench, Léa) ajoutaient 112 px à l'accueil. La marge de droite laisse la dernière
     puce entière en fin de défilement ; la puce coupée au bord dit qu'il y en a d'autres. */
  if (ligne) return (
    <ScrollView role="group" horizontal showsHorizontalScrollIndicator={false} accessibilityLabel="Thèmes : filtrer la recherche par sujet"
      testID="themes-ligne" contentContainerStyle={{ gap: PAS * 2, paddingVertical: PAS, paddingRight: PAS * 4 }}>
      {puces}
    </ScrollView>
  );
  return (
    /* Bench du 08/12/2026 (Léa) : la rangée défilante coupait la dernière puce au bord droit ; elles passent à la ligne. */
    <View role="group" accessibilityLabel="Thèmes : filtrer la recherche par sujet" style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2, paddingVertical: PAS }}>
      {puces}
    </View>
  );
}
