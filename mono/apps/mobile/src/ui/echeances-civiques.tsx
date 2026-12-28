/* LES ÉCHÉANCES CIVIQUES DANS LE CALENDRIER (porteur, 25/12/2026). Une ligne à déplier : le Calendrier reste court. La date, le fait,
 * la source ; ni compte à rebours, ni relance. */
import { Pressable, Text, View } from "react-native";
import { dateFr, jourParis } from "@repere/core";
import { A_CONFIRMER, aVenirAu, ECHEANCES_BUDGET, ECHEANCES_ELECTION, MENTION_PROVISOIRE, type Echeance } from "../lib/echeances";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { FILET, CIBLE, couleurs, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { enfonce } from "./mouvement";
import { Depli } from "./visuels";

function Ligne({ e }: { e: Echeance }) {
  const quand = e.date ? dateFr(e.date) : A_CONFIRMER;
  return (
    <Pressable testID="echeance" onPress={() => ouvrirLien(e.source.url)} accessibilityRole="link" accessibilityLabel={`${quand} : ${e.fait}. Source : ${e.source.nom}, ouvre un site externe`}
      style={({ pressed }) => ({ minHeight: CIBLE, paddingVertical: PAS * 2, gap: 2, borderTopWidth: 1, borderTopColor: couleurs.trait, ...enfonce(pressed) })}>
      <Text style={[TYPO.note, { color: e.date ? couleurs.encre : couleurs.sourd, fontFamily: POLICE.texteGras }]}>{quand}</Text>
      <Text style={[TYPO.corps, { color: couleurs.encre }]}>{e.fait}</Text>
      <Text style={TYPO.micro}>{`Source : ${e.source.nom} ↗`}</Text>
    </Pressable>
  );
}

export function EcheancesCiviques() {
  const jour = jourParis(new Date()), election = aVenirAu(ECHEANCES_ELECTION, jour), budget = aVenirAu(ECHEANCES_BUDGET, jour);
  if (!election.length && !budget.length) return null;
  return (
    <View testID="echeances-civiques" style={{ paddingHorizontal: PAS * 4, borderRadius: RAYON.carte, borderWidth: 1, borderColor: FILET.n2, backgroundColor: couleurs.carte }}>
      <Depli titre="Les dates civiques à venir">
        {election.length ? <><Text style={TYPO.note}>{MENTION_PROVISOIRE}</Text><View>{election.map(e => <Ligne key={e.fait} e={e} />)}</View></> : null}
        {budget.length ? <View>{budget.map(e => <Ligne key={e.fait} e={e} />)}</View> : null}
      </Depli>
    </View>
  );
}
