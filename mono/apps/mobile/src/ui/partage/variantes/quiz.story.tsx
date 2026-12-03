/* Modèle D, « le défi » (ivoire, 23/11/2026 ; quiz civique, ADR 0010) : le rang atteint, en très gros.
 *
 * Ce que cette carte ne dit JAMAIS : un vote, une position, un élu, un parti, une commune. Elle ne parle
 * que de vocabulaire institutionnel — c'est la limite exacte de l'amendement de l'invariant 6. Aucun
 * rang comparé entre lecteurs non plus : il n'y a rien à comparer, Repère ne sait rien des autres. */
import type { ComponentRef, RefObject } from "react";
import { Text, View } from "react-native";
import { POLICE } from "../../../lib/theme";
import { NEUTRES_CARTE } from "../../../lib/palette";
import { CarteStory, Etiquette } from "../carte-story";

export function QuizStory({ refCarte, rang, score }: {
  refCarte: RefObject<ComponentRef<typeof View> | null>; rang: string;
  /* Hotfix partage (porteur, 03/12/2026) : le score de la manche, en très grand. Le lecteur partage SON résultat ;
     Repère ne compare personne (ADR 0010). */
  score?: { justes: number; total: number };
}) {
  const P = NEUTRES_CARTE.ivoire;
  return (
    <CarteStory refCarte={refCarte} fond="ivoire" filet source="Définitions : dictionnaire citoyen de Repère." invitation="Jouer au quiz civique"
      etiquette={<Etiquette fond="ivoire" texte="Quiz civique" />}
      corps={score ? <>
        <Text style={{ fontFamily: POLICE.texte, color: P.sourd, fontSize: 22, lineHeight: 28 }}>J'ai eu</Text>
        <Text style={{ fontFamily: POLICE.affiche, color: P.encre, fontSize: 110, lineHeight: 116, letterSpacing: -4, fontVariant: ["tabular-nums"] }}>{`${score.justes}/${score.total}`}</Text>
        <Text style={{ fontFamily: POLICE.section, color: P.encre, fontSize: 22, lineHeight: 28 }}>au quiz civique de Repère.</Text>
        <Text style={{ fontFamily: POLICE.texte, color: P.sourd, fontSize: 16, lineHeight: 22 }}>Mon rang : {rang}</Text>
      </> : <>
        <Text style={{ fontFamily: POLICE.texte, color: P.sourd, fontSize: 20, lineHeight: 28 }}>J'ai atteint le rang de</Text>
        <Text style={{ fontFamily: POLICE.affiche, fontSize: rang.length > 14 ? 40 : 52, lineHeight: rang.length > 14 ? 46 : 58, letterSpacing: -1, color: P.encre }}>{rang}</Text>
      </>} />
  );
}
