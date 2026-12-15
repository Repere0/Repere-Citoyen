/* LES INFOGRAPHIES CITOYENNES (pilier 5 « Voir », V10.1, 15/12/2026).
 *
 * `Infographie` est l'enveloppe commune : un titre, LA phrase à retenir (ce que l'on doit comprendre en 3 secondes,
 * écrite en toutes lettres : jamais la couleur seule), le dessin, puis la méthode et les limites EN CLAIR (pas dans un
 * repli), et la source avec sa date (invariants 4 et 9). Le dessin porte un texte de remplacement complet : un lecteur
 * d'écran entend les mêmes nombres que l'œil voit. Pas de donnée : `Infographie` n'est pas appelée ; l'écran dit
 * l'absence par sa phrase habituelle (invariant 5).
 *
 * Aucun dessin ne range ni ne juge (invariant 3) ; les couleurs sont celles de palette.ts (invariant 7) : la jauge du
 * budget pour les dépenses, des neutres ailleurs. Aucune bibliothèque graphique : des vues, comme le reste de Repère. */
import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { couleurs, JAUGE, PAS, POLICE, TYPO } from "../lib/theme";
import { rapportContraste } from "../lib/palette";
import { PastilleSource, type InfoSource } from "./source";
import { niveauTitre } from "./titre";

export function Infographie({ titre, phrase, alt, methode, limites, source, testID, children }: {
  titre: string; phrase: string; alt: string; methode: string; limites: string; source: InfoSource | null;
  testID?: string; children: ReactNode;
}) {
  return (
    <View testID={testID} style={{ gap: PAS * 3 }}>
      <Text style={TYPO.etiquette} {...niveauTitre(3)}>{titre}</Text>
      <Text testID={testID ? `${testID}-phrase` : undefined} style={[TYPO.corps, { fontFamily: POLICE.titre }]}>{phrase}</Text>
      {/* Le dessin : une image pour le lecteur d'écran, décrite en entier. */}
      <View accessible accessibilityRole="image" accessibilityLabel={alt} testID={testID ? `${testID}-dessin` : undefined}>
        {children}
      </View>
      <Text testID={testID ? `${testID}-methode` : undefined} style={TYPO.micro}>{`Méthode : ${methode} Limites : ${limites}`}</Text>
      <PastilleSource source={source} />
    </View>
  );
}

/* Un remplissage trop pâle pour se voir sur la carte (moins de 3:1, WCAG 1.4.11) reçoit un trait gris. */
const trait = (fond: string) => (rapportContraste(fond, couleurs.carte) < 3 ? { borderWidth: 1, borderColor: couleurs.sourd } : null);
const euros = (n: number) => `${Math.abs(n).toLocaleString("fr-FR").replace(/[  ]/g, " ")} €`;

type Etape = { cle: string; valeur: number; de: number; a: number };
const LIBELLE: Record<string, string> = { recettes: "Encaissé", salaires: "Salaires", investissement: "Investissement", autres: "Autres dépenses" };

/* LA CASCADE DU BUDGET : une ligne par marche, la barre posée là où la précédente s'arrête. La dernière ligne est
   l'écart de l'année, de zéro jusqu'à lui, à gauche du zéro s'il est négatif. Le zéro est tracé. */
export function CascadeBudget({ etapes, ecart }: { etapes: Etape[]; ecart: number }) {
  const bornes = [0, ecart, ...etapes.flatMap(e => [e.de, e.a])];
  const bas = Math.min(...bornes), haut = Math.max(...bornes);
  const etendue = haut - bas || 1;
  const x = (v: number) => ((v - bas) / etendue) * 100;
  const couleur: Record<string, string> = { recettes: couleurs.encre, salaires: JAUGE.salaires, investissement: JAUGE.investissement, autres: JAUGE.autres };
  const lignes = [...etapes.map(e => ({ cle: e.cle, libelle: LIBELLE[e.cle], de: Math.min(e.de, e.a), a: Math.max(e.de, e.a),
    texte: e.cle === "recettes" ? euros(e.valeur) : `− ${euros(e.valeur)}`, fond: couleur[e.cle] })),
    { cle: "ecart", libelle: "Écart de l'année", de: Math.min(0, ecart), a: Math.max(0, ecart),
      texte: `${ecart > 0 ? "+ " : ecart < 0 ? "− " : ""}${euros(ecart)}`, fond: couleurs.sourd }];
  return (
    <View style={{ gap: PAS * 2 }}>
      {lignes.map(l => (
        <View key={l.cle} testID={`cascade-${l.cle}`} style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2 }}>
          <Text style={[TYPO.note, { width: 112, color: couleurs.encre }]} numberOfLines={2}>{l.libelle}</Text>
          <View style={{ flex: 1, height: 18, justifyContent: "center" }}>
            {/* Le zéro : un trait vertical fin, recessif. */}
            <View style={{ position: "absolute", left: `${x(0)}%`, top: -4, bottom: -4, width: 1, backgroundColor: couleurs.trait }} />
            <View style={[{ position: "absolute", left: `${x(l.de)}%`, width: `${Math.max(0.8, x(l.a) - x(l.de))}%`, height: 14, borderRadius: 3, backgroundColor: l.fond }, trait(l.fond)]} />
          </View>
          <Text style={[TYPO.note, { width: 84, textAlign: "right", color: couleurs.encre, fontVariant: ["tabular-nums"] }]}>{l.texte}</Text>
        </View>
      ))}
    </View>
  );
}
