/* CARTE BUDGET (porteur, 03/12/2026, hotfix partage V1.2 ; remplace la décision du 12/11/2026 « pas de carte qui
   répète le chiffre principal »). Le chiffre clé en très grand, la phrase qui dit ce qu'il est, la jauge de la
   répartition (calcul Repère, couleurs de JAUGE_BUDGET_PAR_MODE, jamais politiques) avec chaque part écrite :
   la couleur ne porte jamais seule le sens. Source et année toujours écrites (invariant 4). */
import type { ComponentRef, RefObject } from "react";
import { Text, View } from "react-native";
import { POLICE } from "../../../lib/theme";
import { JAUGE_BUDGET_PAR_MODE, NEUTRES_CARTE } from "../../../lib/palette";
import { CarteStory, Etiquette } from "../carte-story";

export function BudgetStory({ refCarte, commune, an, parHabitant, parts, source }: {
  refCarte: RefObject<ComponentRef<typeof View> | null>; commune: string; an: string | number; parHabitant: number;
  /* Les parts sur 100 € (repartitionDepenses) ; absentes, pas de jauge (invariant 5). */
  parts: { sal: number; inv: number; aut: number } | null; source: string;
}) {
  const P = NEUTRES_CARTE.nuit, J = JAUGE_BUDGET_PAR_MODE.sombre;
  const lignes = parts ? [["Salaires", parts.sal, J.salaires], ["Investissements", parts.inv, J.investissement], ["Autres dépenses", parts.aut, J.autres]] as const : [];
  return (
    <CarteStory refCarte={refCarte} fond="nuit" source={source} invitation={"Et dans votre commune\u00a0?"}
      etiquette={<Etiquette texte={commune} droite={`Budget ${an}`} />}
      corps={<>
        <View>
          <Text style={{ fontFamily: POLICE.affiche, color: P.encre, fontSize: 72, lineHeight: 80, letterSpacing: -2, fontVariant: ["tabular-nums"] }}>{`${Math.round(parHabitant).toLocaleString("fr-FR")}\u00a0€`}</Text>
          <Text style={{ fontFamily: POLICE.texte, color: P.sourd, fontSize: 18, lineHeight: 24 }}>dépensés par habitant en {an}</Text>
        </View>
        {parts ? (
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: "row", height: 14, borderRadius: 7, overflow: "hidden", gap: 3 }}>
              {lignes.map(([cle, v, c]) => <View key={cle} style={{ flex: v, backgroundColor: c }} />)}
            </View>
            {lignes.map(([cle, v, c]) => (
              <View key={cle} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c }} />
                <Text style={{ flex: 1, fontFamily: POLICE.texte, color: P.encre, fontSize: 16, lineHeight: 22 }}>{cle}</Text>
                <Text style={{ fontFamily: POLICE.donneeForte, color: P.encre, fontSize: 16, lineHeight: 22 }}>{`${v}\u00a0€`}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </>} />
  );
}
