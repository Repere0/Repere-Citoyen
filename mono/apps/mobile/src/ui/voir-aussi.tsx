/* « VOIR AUSSI » (porteur, 25/12/2026, connectivité) : deux ou trois suites NOMMÉES au bas d'une fiche, dans le même sujet
 * (même personne, même commune, même dossier). Jamais « Voir plus », jamais un lien de remplissage. Une seule forme pour
 * toutes les fiches ; tests/liens-croises.test.mjs vérifie qu'aucune destination n'est morte. */
import { Text, View } from "react-native";
import type { ComponentProps } from "react";
import { PAS, TYPO } from "../lib/theme";
import { LienFleche } from "./liens-premium";
import { niveauTitre } from "./titre";

export type Suite = { texte: string; aller: () => void; icone?: ComponentProps<typeof LienFleche>["icone"]; cle?: string };
export function VoirAussi({ suites }: { suites: (Suite | null | false | undefined)[] }) {
  const l = suites.filter(Boolean) as Suite[];
  if (!l.length) return null;
  return (
    <View testID="voir-aussi" style={{ gap: PAS }}>
      <Text style={TYPO.section} {...niveauTitre(2)}>Voir aussi</Text>
      {l.map(s => <LienFleche key={s.texte} testID={s.cle} icone={s.icone} texte={s.texte} onPress={s.aller} />)}
    </View>
  );
}
