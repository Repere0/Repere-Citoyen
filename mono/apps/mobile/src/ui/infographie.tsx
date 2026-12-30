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
import { useState, type ReactNode } from "react";
import { Text, View } from "react-native";
import { couleurs, JAUGE, PAS, POLICE, TYPO } from "../lib/theme";
import { TRAIT_FORT, rapportContraste } from "../lib/palette";
import { PastilleSource, type InfoSource } from "./source";
import { niveauTitre } from "./titre";
import { Depli } from "./visuels";
import { Onglets } from "./stitch";

export function Infographie({ titre, phrase, alt, methode, limites, source, testID, sous, children }: {
  titre: string; phrase: string; alt: string; methode: string; limites: string; source: InfoSource | null;
  testID?: string; sous?: ReactNode; children: ReactNode;
}) {
  return (
    <View testID={testID} style={{ gap: PAS * 3 }}>
      <Text style={TYPO.etiquette} {...niveauTitre(3)}>{titre}</Text>
      <Text testID={testID ? `${testID}-phrase` : undefined} style={[TYPO.corps, { fontFamily: POLICE.titre }]}>{phrase}</Text>
      {/* Le dessin : une image pour le lecteur d'écran, décrite en entier. */}
      <View accessible accessibilityRole="image" accessibilityLabel={alt} testID={testID ? `${testID}-dessin` : undefined}>
        {children}
      </View>
      {/* `sous` : ce qui se touche. Hors de l'image, sinon un lecteur d'écran ne l'atteint pas. */}
      {sous}
      {/* 16/12/2026 (porteur, chantier 2) : la méthode et les limites ne font plus un pavé sous le dessin. À l'écran : la
          phrase, le dessin, sa légende et la source ; le reste se déplie. */}
      <Depli titre="Comprendre ce graphique : sources et méthode">
        <Text testID={testID ? `${testID}-methode` : undefined} style={TYPO.note}>{`Méthode : ${methode} Limites : ${limites}`}</Text>
      </Depli>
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
            <View style={{ position: "absolute", left: `${x(0)}%`, top: -4, bottom: -4, width: 1, backgroundColor: TRAIT_FORT }} />
            <View style={[{ position: "absolute", left: `${x(l.de)}%`, width: `${Math.max(0.8, x(l.a) - x(l.de))}%`, height: 14, borderRadius: 3, backgroundColor: l.fond }, trait(l.fond)]} />
          </View>
          <Text style={[TYPO.note, { width: 84, textAlign: "right", color: couleurs.encre, fontVariant: ["tabular-nums"] }]}>{l.texte}</Text>
        </View>
      ))}
    </View>
  );
}

/* L'ÉVOLUTION DU BUDGET (infographie 2) : une colonne par exercice publié, les dépenses par habitant empilées (salaires
   en bas, puis investissement, puis autres), le total écrit au-dessus, et la médiane de la strate de la commune pour
   CET exercice, en trait plein sur la colonne. Une légende nomme les trois parts (jamais la couleur seule). */
type Barre = { an: string; salaires: number; investissement: number; autres: number; total: number; mediane: number | null };
/* `absentes` (16/12/2026, porteur) : les exercices entre deux colonnes que Repère n'a pas. Plus de trou muet : une colonne
   vide, en pointillé, porte l'année et le mot « absent », et une ligne sous le dessin dit pourquoi. */
export function EvolutionEmpilee({ barres, absentes = [] }: { barres: Barre[]; absentes?: string[] }) {
  const HAUT = 160;
  const colonnes: ({ type: "barre"; b: Barre } | { type: "absente"; an: string })[] = [
    ...barres.map(b => ({ type: "barre" as const, b })), ...absentes.map(an => ({ type: "absente" as const, an }))]
    .sort((x, y) => (x.type === "barre" ? x.b.an : x.an).localeCompare(y.type === "barre" ? y.b.an : y.an));
  const large = colonnes.length > 4 ? 56 : 72;
  const max = Math.max(...barres.map(b => Math.max(b.total, b.mediane ?? 0))) || 1;
  const h = (v: number) => (v / max) * HAUT;
  const derniere = [...barres].filter(b => b.mediane !== null).sort((x, y) => y.an.localeCompare(x.an))[0];
  const parts = [["salaires", "Salaires", JAUGE.salaires], ["investissement", "Investissement", JAUGE.investissement], ["autres", "Autres dépenses", JAUGE.autres]] as const;
  return (
    <View style={{ gap: PAS * 3 }}>
      <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-around", height: HAUT + 28, borderBottomWidth: 1, borderBottomColor: TRAIT_FORT }}>
        {colonnes.map(c => c.type === "absente" ? (
          <View key={c.an} testID={`evolution-absente-${c.an}`} style={{ alignItems: "center", justifyContent: "flex-end", width: large, height: HAUT + 28 }}>
            <Text style={[TYPO.micro, { marginBottom: PAS }]}>absent</Text>
            <View style={{ width: 32, height: HAUT / 3, borderWidth: 1, borderStyle: "dashed", borderColor: couleurs.sourd, borderBottomWidth: 0, borderTopLeftRadius: 2, borderTopRightRadius: 2 }} />
          </View>
        ) : (({ b }) => (
          <View key={b.an} testID={`evolution-${b.an}`} style={{ alignItems: "center", justifyContent: "flex-end", width: large, height: HAUT + 28 }}>
            {/* 31/12/2026 (porteur, capture de Gagny) : le total s'écrit au-dessus de la barre ET du trait de la médiane.
                Avant, posé juste sur la barre, il était barré par la médiane quand la commune dépense moins qu'elle. */}
            <Text testID={`evolution-total-${b.an}`} style={[TYPO.note, { position: "absolute", left: 0, right: 0, textAlign: "center", bottom: Math.max(h(b.total), b.mediane !== null ? h(b.mediane) + 2 : 0) + PAS * 2, color: couleurs.encre, fontVariant: ["tabular-nums"] }]}>{euros(b.total)}</Text>
            <View testID={`evolution-barre-${b.an}`} style={{ width: 44, height: h(b.total), flexDirection: "column-reverse", gap: 2 }}>
              {parts.map(([cle, , fond]) => (
                <View key={cle} style={[{ height: Math.max(1, h(b[cle]) - 2), backgroundColor: fond, borderRadius: 2 }, trait(fond)]} />
              ))}
            </View>
            {b.mediane !== null ? (
              /* La médiane de sa strate : un trait plein à sa hauteur (24/12/2026 ; le pointillé reste à la colonne absente), plus large que la colonne. */
              <View testID={`mediane-${b.an}`} style={{ position: "absolute", bottom: h(b.mediane), left: 4, right: 4, borderTopWidth: 2, borderColor: couleurs.encre }} />
            ) : null}
          </View>
        ))(c))}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-around" }}>
        {colonnes.map(c => { const an = c.type === "barre" ? c.b.an : c.an;
          return <Text key={an} style={[TYPO.note, { width: large, textAlign: "center", color: c.type === "barre" ? couleurs.encre : couleurs.sourd }]}>{an}</Text>; })}
      </View>
      {absentes.length ? (
        <Text testID="evolution-absentes" style={TYPO.micro}>{`${absentes.join(" et ")} : comptes pas encore repris par Repère, la colonne est laissée vide.`}</Text>
      ) : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: PAS * 3, rowGap: PAS }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {parts.map(([cle, libelle, fond]) => (
          <View key={cle} style={{ flexDirection: "row", alignItems: "center", gap: PAS }}>
            <View style={[{ width: 10, height: 10, borderRadius: 2, backgroundColor: fond }, trait(fond)]} />
            <Text style={TYPO.micro}>{libelle}</Text>
          </View>
        ))}
        <View style={{ flexDirection: "row", alignItems: "center", gap: PAS, maxWidth: "100%" }}>
          <View style={{ width: 14, borderTopWidth: 2, borderColor: couleurs.encre }} />
          <Text testID="mediane-valeur" style={[TYPO.micro, { flexShrink: 1 }]}>{derniere ? `Médiane des communes de sa taille : ${euros(derniere.mediane as number)} par habitant en ${derniere.an}` : "Médiane des communes de sa taille"}</Text>
        </View>
      </View>
    </View>
  );
}

/* LE DÉTAIL D'UNE ANNÉE (porteur, 27/12/2026) : les mêmes montants que les colonnes, écrits. Un appui sur une année change le panneau, rien ne flotte
   au-dessus du dessin. Seules les années dessinées ont leur pilule ; la dernière est ouverte d'emblée. */
export function DetailAnnee({ barres }: { barres: Barre[] }) {
  const [an, setAn] = useState(barres[barres.length - 1].an);
  const b = barres.find(x => x.an === an) ?? barres[barres.length - 1];
  const lignes: [string, number, string][] = [["Salaires", b.salaires, JAUGE.salaires], ["Investissement", b.investissement, JAUGE.investissement], ["Autres dépenses", b.autres, JAUGE.autres]];
  return (
    <View testID="detail-annee" style={{ gap: PAS * 2 }}>
      <Onglets testID="detail-annee-pilules" etiquette="Choisir une année" valeurs={barres.map(x => ({ cle: x.an, texte: x.an }))} actif={b.an} choisir={setAn} />
      <View testID="detail-annee-panneau" accessibilityLiveRegion="polite" style={{ gap: PAS }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", gap: PAS * 2 }}>
          <Text style={[TYPO.corps, { flexShrink: 1, fontFamily: POLICE.titre }]}>{`Détail pour ${b.an}`}</Text>
          <Text style={[TYPO.corps, { fontFamily: POLICE.titre, fontVariant: ["tabular-nums"] }]}>{euros(b.total)}</Text>
        </View>
        {lignes.map(([libelle, v, fond]) => (
          <View key={libelle} style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2 }}>
            <View style={[{ width: 10, height: 10, borderRadius: 2, backgroundColor: fond }, trait(fond)]} />
            <Text style={[TYPO.note, { flex: 1, color: couleurs.encre }]}>{libelle}</Text>
            <Text style={[TYPO.note, { color: couleurs.encre, fontVariant: ["tabular-nums"] }]}>{euros(v)}</Text>
          </View>
        ))}
        <Text style={TYPO.micro}>{`Par habitant.${b.mediane !== null ? ` Médiane des communes de sa taille : ${euros(b.mediane)}.` : ""}`}</Text>
      </View>
    </View>
  );
}
