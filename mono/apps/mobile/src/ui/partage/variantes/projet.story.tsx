/* UN PROJET AIDÉ PAR L'ÉTAT (porteur, 23/12/2026 : « sublimer cette donnée publique, pouvoir partager chaque projet »).
   L'accroche est un fait, toujours le même : « tant d'euros de l'État pour… », puis le titre. La part du coût en barre et en
   toutes lettres ; coût absent ou incohérent : pas de barre (invariant 5). Aucun jugement, aucune comparaison entre projets. */
import type { ComponentRef, RefObject } from "react";
import { Text, View } from "react-native";
import { POLICE } from "../../../lib/theme";
import { NEUTRES_CARTE } from "../../../lib/palette";
import { CarteStory, Etiquette } from "../carte-story";

export function ProjetStory({ refCarte, commune, annee, montant, titre, part }: {
  refCarte: RefObject<ComponentRef<typeof View> | null>; commune: string; annee: number | string; montant: string; titre: string; part: number | null;
}) {
  const P = NEUTRES_CARTE.nuit;
  const n = titre.length, t = n > 170 ? 15 : n > 120 ? 17 : n > 80 ? 20 : n > 45 ? 23 : 28;
  return (
    <CarteStory refCarte={refCarte} fond="nuit" source={`Source : DGCL, projets aidés ${annee}.${part !== null ? " Part : calcul Repère." : ""}`} invitation={"Et près de chez vous\u00a0?"}
      etiquette={<Etiquette texte={commune} droite={String(annee)} />}
      corps={<View style={{ gap: 14 }}>
        <View>
          <Text testID="carte-montant" numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: POLICE.affiche, color: P.encre, fontSize: montant.length > 9 ? 44 : 58, lineHeight: 62, letterSpacing: -2, fontVariant: ["tabular-nums"] }}>{montant}</Text>
          <Text style={{ fontFamily: POLICE.texte, color: P.sourd, fontSize: 16, lineHeight: 22 }}>de l'État pour ce projet</Text>
        </View>
        <Text testID="carte-titre" numberOfLines={7} style={{ fontFamily: POLICE.affiche, fontSize: t, lineHeight: Math.round(t * 1.2), letterSpacing: -0.3, color: P.encre }}>{titre}</Text>
        {part !== null ? (
          <View testID="carte-part" style={{ gap: 8 }}>
            <View style={{ height: 10, borderRadius: 5, backgroundColor: P.trait, overflow: "hidden" }}>
              <View style={{ width: `${Math.max(2, part)}%`, height: 10, borderRadius: 5, backgroundColor: P.encre }} />
            </View>
            <Text style={{ fontFamily: POLICE.texte, color: P.sourd, fontSize: 14, lineHeight: 19 }}><Text style={{ fontFamily: POLICE.texteGras, color: P.encre }}>{`${part} € sur 100 €`}</Text> du coût déclaré.</Text>
          </View>
        ) : null}
      </View>} />
  );
}
