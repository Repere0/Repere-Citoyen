/* Modèle D, « le défi » (ivoire, 23/11/2026 ; quiz civique, ADR 0010) : le rang atteint, en très gros.
 *
 * Ce que cette carte ne dit JAMAIS : un vote, une position, un élu, un parti, une commune. Elle ne parle
 * que de vocabulaire institutionnel — c'est la limite exacte de l'amendement de l'invariant 6. Aucun
 * rang comparé entre lecteurs non plus : il n'y a rien à comparer, Repère ne sait rien des autres. */
import type { ComponentRef, RefObject } from "react";
import { Text, View } from "react-native";
import { dateFr } from "@repere/core";
import { POLICE } from "../../../lib/theme";
import { NEUTRES_CARTE } from "../../../lib/palette";
import { CarteStory, Etiquette } from "../carte-story";

export function QuizStory({ refCarte, rang, score, jour }: {
  refCarte: RefObject<ComponentRef<typeof View> | null>; rang: string; jour: string;
  /* Hotfix partage (porteur, 03/12/2026) : le score de la manche, en très grand. Le lecteur partage SON résultat ;
     Repère ne compare personne (ADR 0010). */
  score?: { justes: number; total: number };
}) {
  /* 09/12/2026 (porteur, hotfix premium) : la carte du quiz passe en sombre (Zinc-900, texte blanc). */
  const P = NEUTRES_CARTE.nuit;
  return (
    <CarteStory refCarte={refCarte} fond="nuit" filet source={`Source : dictionnaire citoyen de Repère, consulté le ${dateFr(jour)}.`} invitation="Jouer au quiz civique"
      etiquette={<Etiquette fond="nuit" texte="Quiz civique" droite={dateFr(jour)} />}
      corps={score ? <>
        <Text style={{ fontFamily: POLICE.texte, color: P.sourd, fontSize: 20, lineHeight: 24 }}>J'ai eu</Text>
        <Text style={{ fontFamily: POLICE.affiche, color: P.encre, fontSize: 96, lineHeight: 98, letterSpacing: -4, fontVariant: ["tabular-nums"] }}>{`${score.justes}/${score.total}`}</Text>
        <Text style={{ fontFamily: POLICE.section, color: P.encre, fontSize: 20, lineHeight: 26 }}>au quiz civique de Repère.</Text>
        <View style={{ alignSelf: "flex-start", paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: P.carte, borderWidth: 1, borderColor: P.trait }}>
          <Text style={{ fontFamily: POLICE.texteMoyen, color: P.encre, fontSize: 15, lineHeight: 20 }}>Mon rang : {rang}</Text>
        </View>
      </> : <>
        <Text style={{ fontFamily: POLICE.texte, color: P.sourd, fontSize: 20, lineHeight: 28 }}>J'ai atteint le rang de</Text>
        <Text style={{ fontFamily: POLICE.affiche, fontSize: rang.length > 14 ? 40 : 52, lineHeight: rang.length > 14 ? 46 : 58, letterSpacing: -1, color: P.encre }}>{rang}</Text>
      </>} />
  );
}
