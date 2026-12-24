/* UN PROJET AIDÉ PAR L'ÉTAT (porteur, 23/12/2026 : « sublimer cette donnée publique, pouvoir partager chaque projet »).
   L'accroche est un fait, toujours le même : « tant d'euros de l'État pour… », puis le titre. La part du coût en barre et en
   toutes lettres ; coût absent ou incohérent : pas de barre (invariant 5). Aucun jugement, aucune comparaison entre projets. */
import type { ComponentRef, RefObject } from "react";
import { Text, View } from "react-native";
import { POLICE } from "../../../lib/theme";
import { NEUTRES_CARTE } from "../../../lib/palette";
import { titreCarte } from "../../../lib/projets";
import { CarteStory, Etiquette } from "../carte-story";

export function ProjetStory({ refCarte, commune, annee, montant, titre, aide, cout, part, maj }: {
  refCarte: RefObject<ComponentRef<typeof View> | null>; commune: string; annee: number | string; montant: string; titre: string;
  /* Le nom complet du dispositif, le coût total déclaré (jamais confondu avec l'aide), la date de la source. */
  aide: string; cout: string; part: number | null; maj: string;
}) {
  const P = NEUTRES_CARTE.nuit;
  const { texte, raccourci } = titreCarte(titre);
  const n = texte.length, t = n > 95 ? 15 : n > 60 ? 17 : n > 45 ? 21 : 25;
  return (
    <CarteStory refCarte={refCarte} fond="nuit" source={`Source : DGCL, données du ${maj}.${part !== null ? " Part : calcul Repère." : ""}${raccourci ? " Intitulé raccourci." : ""}`} invitation={"Et près de chez vous\u00a0?"}
      etiquette={<Etiquette texte={commune} droite={String(annee)} />}
      corps={<View style={{ gap: 10 }}>
        <View>
          <Text testID="carte-montant" numberOfLines={1} style={{ fontFamily: POLICE.affiche, color: P.encre, fontSize: montant.length > 11 ? 40 : montant.length > 9 ? 46 : 54, lineHeight: 52, letterSpacing: -2, fontVariant: ["tabular-nums"] }}>{montant}</Text>
          <Text testID="carte-aide" style={{ fontFamily: POLICE.texte, color: P.sourd, fontSize: 14, lineHeight: 19 }}><Text style={{ fontFamily: POLICE.texteGras, color: P.encre }}>d'aide de l'État</Text>{` · ${aide}`}</Text>
        </View>
        <Text testID="carte-titre" numberOfLines={7} style={{ fontFamily: POLICE.affiche, fontSize: t, lineHeight: Math.round(t * 1.2), letterSpacing: -0.3, color: P.encre }}>{texte}</Text>
        {part !== null ? (
          <View testID="carte-part" style={{ gap: 8 }}>
            <View style={{ height: 10, borderRadius: 5, backgroundColor: P.trait, overflow: "hidden" }}>
              <View style={{ width: `${Math.max(2, part)}%`, height: 10, borderRadius: 5, backgroundColor: P.encre }} />
            </View>
            <Text style={{ fontFamily: POLICE.texte, color: P.sourd, fontSize: 14, lineHeight: 19 }}><Text style={{ fontFamily: POLICE.texteGras, color: P.encre }}>{`${part} € sur 100 €`}</Text>{` du coût total déclaré, ${cout.replace(/\s/g, "\u00a0")}.`}</Text>
          </View>
        ) : null}
      </View>} />
  );
}
