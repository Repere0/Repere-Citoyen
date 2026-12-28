/* « VOIR AUSSI » (porteur, 25/12/2026, connectivité) : deux ou trois suites NOMMÉES au bas d'une fiche, dans le même sujet
 * (même personne, même commune, même dossier). Jamais « Voir plus », jamais un lien de remplissage. Une seule forme pour
 * toutes les fiches ; tests/liens-croises.test.mjs vérifie qu'aucune destination n'est morte. */
import { Text, View } from "react-native";
import type { ComponentProps } from "react";
import { PAS, TYPO } from "../lib/theme";
import { GroupeLiens, LienFleche } from "./liens-premium";
import { niveauTitre } from "./titre";

export type Suite = { texte: string; aller: () => void; icone?: ComponentProps<typeof LienFleche>["icone"]; cle?: string };
/* `ligne` : sans titre ni icône, côte à côte, sur un écran dont la hauteur est comptée (Finances, ADR 0027 : 1 900 px au plus). */
export function VoirAussi({ suites, ligne = false }: { suites: (Suite | null | false | undefined)[]; ligne?: boolean }) {
  const l = suites.filter(Boolean) as Suite[];
  if (!l.length) return null;
  if (ligne) return (
    <View testID="voir-aussi" style={{ flexDirection: "row", flexWrap: "wrap", columnGap: PAS * 4 }}>
      {l.map(s => <LienFleche key={s.texte} inline testID={s.cle} texte={s.texte} onPress={s.aller} />)}
    </View>
  );
  return (
    <View testID="voir-aussi" style={{ gap: PAS * 3 }}>
      <Text style={TYPO.section} {...niveauTitre(2)}>Voir aussi</Text>
      <GroupeLiens>{l.map(s => <LienFleche key={s.texte} testID={s.cle} icone={s.icone} texte={s.texte} onPress={s.aller} />)}</GroupeLiens>
    </View>
  );
}
