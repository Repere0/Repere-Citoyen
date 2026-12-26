/* LA CARTE-RÉSUMÉ D'UNE COMMUNE (porteur, 26/12/2026). Une formule FIXE, la même pour toutes : la dépense par habitant, la médiane des communes
 * d'Île-de-France de sa taille, le dernier projet aidé publié. Aucun adjectif, aucun écart en grand, aucun élu : deux nombres côte à côte et leur source.
 * Une ligne absente ne s'écrit pas (invariant 5). */
import type { ComponentRef, RefObject } from "react";
import { Text, View } from "react-native";
import { POLICE } from "../../../lib/theme";
import { NEUTRES_CARTE } from "../../../lib/palette";
import { CarteStory, Etiquette } from "../carte-story";

export function CommuneStory({ refCarte, commune, an, parHabitant, mediane, strate, fait, source }: {
  refCarte: RefObject<ComponentRef<typeof View> | null>; commune: string; an: string | number; parHabitant: number;
  mediane: number | null; strate: string | null; fait: { annee: string | number; montant: string; titre: string } | null; source: string;
}) {
  const P = NEUTRES_CARTE.noir, eur = (v: number) => `${Math.round(v).toLocaleString("fr-FR")}\u00a0€`;
  const petit = { fontFamily: POLICE.texte, color: P.sourd, fontSize: 13, lineHeight: 18 } as const;
  return (
    <CarteStory refCarte={refCarte} fond="noir" source={source} invitation={"Et dans votre commune\u00a0?"}
      etiquette={<Etiquette fond="noir" texte={`Budget ${an}`} />}
      corps={<View style={{ gap: 12 }}>
        <Text testID="carte-commune" numberOfLines={2} style={{ fontFamily: POLICE.affiche, color: P.encre, fontSize: commune.length > 18 ? 22 : 32, lineHeight: commune.length > 18 ? 26 : 38, letterSpacing: -0.6 }}>{commune}</Text>
        <View>
          <Text style={{ fontFamily: POLICE.affiche, color: P.encre, fontSize: 50, lineHeight: 54, letterSpacing: -1.4, fontVariant: ["tabular-nums"] }}>{eur(parHabitant)}</Text>
          <Text style={petit}>dépensés par habitant en {an}</Text>
        </View>
        {mediane !== null && strate ? (
          <Text testID="carte-mediane" style={petit}><Text style={{ fontFamily: POLICE.donneeForte, color: P.encre }}>{eur(mediane)}</Text>{` : médiane des communes d'Île-de-France ${strate}`}</Text>
        ) : null}
        {fait ? (
          <View testID="carte-fait" style={{ paddingTop: 12, borderTopWidth: 1, borderTopColor: P.trait, gap: 2 }}>
            <Text style={petit}>Aide de l'État à un projet, {fait.annee}</Text>
            <Text numberOfLines={2} style={{ fontFamily: POLICE.texteMoyen, color: P.encre, fontSize: 14, lineHeight: 19 }}>{`${fait.montant} : ${fait.titre}`}</Text>
          </View>
        ) : null}
      </View>} />
  );
}
