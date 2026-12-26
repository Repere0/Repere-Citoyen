/* CE QUE FAIT VOTRE INTERCOMMUNALITÉ (porteur, 26/12/2026) : sous la carte « Intercommunalité » de Qui décide, un accordéon fermé par établissement.
 * Dans la Métropole du Grand Paris, le territoire d'abord (le plus proche), la Métropole ensuite. Toutes les compétences déclarées, aucun compte. */
import { Text, View } from "react-native";
import { CeQueCaVeutDire } from "./ce-que-ca-veut-dire";
import { dateFr } from "@repere/core";
import { LienSortant } from "../lib/composants";
import { intercoDe, SOURCE_INTERCOS } from "../lib/intercos";
import { PAS, POLICE, TYPO } from "../lib/theme";
import { Details } from "./details";

export function CompetencesInterco({ codes }: { codes: (string | null | undefined)[] }) {
  const liste = codes.map(intercoDe).filter(x => !!x);
  if (!liste.length) return null;
  return (
    <View testID="competences-interco" style={{ gap: PAS }}>
      {liste.map(i => (
        <Details key={i.nom} titre={`Ce que fait ${i.dite}`}>
          <Text style={TYPO.note}>{i.nature} de {i.communes} communes. Voici les compétences déclarées à l'État.</Text>
          <CeQueCaVeutDire mot="epci" />
          {i.familles.map(f => (
            <View key={f.titre} style={{ gap: PAS }}>
              <Text style={[TYPO.note, { fontFamily: POLICE.texteGras }]}>{f.titre}</Text>
              {f.noms.map(n => <Text key={n} style={TYPO.note}>{`•  ${n}`}</Text>)}
            </View>
          ))}
          <Text style={TYPO.note}>Ce qui n'est pas dans cette liste peut relever de la commune ou d'un syndicat, ou ne pas être renseigné dans la base.</Text>
          <Text style={TYPO.micro}>{`Source : ${SOURCE_INTERCOS.producteur} (${SOURCE_INTERCOS.licence}), relevé du ${dateFr(SOURCE_INTERCOS.releve_le)}. Libellés officiels, sans les renvois aux articles de loi.`}</Text>
          <LienSortant url={SOURCE_INTERCOS.url} texte="Voir la base nationale sur l'intercommunalité" />
        </Details>
      ))}
    </View>
  );
}
