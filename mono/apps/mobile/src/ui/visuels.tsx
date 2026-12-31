/* LES PRIMITIVES D'INFOGRAPHIE DE REPERE — refonte du 30/09/2026.
 *
 * Une regle : chaque visuel doit faire comprendre plus vite qu'une phrase, et
 * ne rien dire de plus qu'elle. Donc :
 *   - le denominateur et l'unite sont ecrits a cote du dessin ;
 *   - le lecteur d'ecran recoit la meme information en une phrase
 *     (accessibilityLabel), et les formes dessinees lui sont masquees ;
 *   - aucune couleur ne porte de jugement (invariant 7 : gris et couleurs
 *     d'echelon seulement) ;
 *   - les nombres viennent de @repere/core (visuels.js), jamais d'ici.
 * Construites avec des View : aucune bibliotheque de graphiques. */
import { espacesFines } from "./donnees";
import { AvatarElu, CreditPhotoElu } from "./avatar";
import { useState, type ReactNode } from "react";
import { Animated, Pressable, StyleSheet, Text, View, type TextStyle } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { feuille, couleurs, JAUGE, PAS, POLICE, RAYON, TEINTES, TYPO, CIBLE, type Echelon } from "../lib/theme";
import { NEUTRES_PAR_MODE } from "../lib/palette";
import { contourFaible, SEGMENT_MIN } from "../lib/couleur-vote";
import { useCouleurVote } from "../lib/couleur-vote";
import { useApparition, useCompteur } from "./mouvement";
import { pointEchelon } from "../lib/niveaux";
import { enfonce } from "./mouvement";
import { Repliable } from "./repliable";
import { ChevronOuvrir } from "./details";
import { nomInterco, nomPropre } from "@repere/core";
import { de, pourcentagesVote } from "@repere/core";

const largeur = (v: Animated.Value, pct: number) =>
  v.interpolate({ inputRange: [0, 1], outputRange: ["0%", `${Math.max(0, Math.min(100, pct))}%`] });

/* ── LA BARRE SEGMENTÉE (porteur, 11/11/2026, « test des 3 secondes ») ──────────────────────
   Une barre épaisse ; chaque segment porte sa valeur, et son icône quand il en a une. La valeur ne
   s'écrit dans le segment que s'il est assez large (14 % au moins) : sinon elle reste dans la ligne
   écrite sous la barre. Le texte posé sur un segment est clair ou sombre selon la couleur du segment
   (contraste AA mesuré pour les couleurs de vote, leur variante daltonienne et la jauge du budget).
   La barre se remplit à l'apparition ; « réduire les animations » la montre pleine d'emblée. */
const luminance = (hex: string) => {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const texteSur = (fond: string) => (luminance(fond) > 0.2 ? NEUTRES_PAR_MODE.sombre.sol : couleurs.blanc);
export type SegmentBarre = { cle: string; valeur: number; couleur: string; dedans?: string; icone?: keyof typeof Ionicons.glyphMap };
/* Une fonction écrite après un nom et une virgule commence en minuscule (« Denis Jullemier et Nathalie Beaulnes-Sereni, vos 2 conseillers… »). */
const suiteDePhrase = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

export function BarreSegments({ segments, hauteur = 32, etiquette }: { segments: SegmentBarre[]; hauteur?: number; etiquette: string }) {
  const v = useApparition(80);
  const total = segments.reduce((n, x) => n + x.valeur, 0);
  if (total <= 0) return null;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={etiquette} style={{ height: hauteur, borderRadius: hauteur / 3, overflow: "hidden", backgroundColor: couleurs.voile }}>
      <Animated.View style={{ flexDirection: "row", gap: 2, height: hauteur, width: largeur(v, 100) }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {segments.filter(x => x.valeur > 0).map(x => {
          const large = x.valeur / total >= 0.14;
          return (
            <View key={x.cle} style={{ flex: x.valeur, minWidth: SEGMENT_MIN, backgroundColor: x.couleur, ...contourFaible(x.couleur), flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, overflow: "hidden" }}>
              {large && x.icone && hauteur >= 40 && x.valeur / total >= 0.3 ? <Ionicons name={x.icone} size={18} color={texteSur(x.couleur)} /> : null}
              {large && x.dedans ? <Text numberOfLines={1} ellipsizeMode="clip" style={{ fontFamily: POLICE.section, fontSize: hauteur >= 40 ? 16 : 14, color: texteSur(x.couleur), fontVariant: ["tabular-nums"] }}>{x.dedans}</Text> : null}
            </View>
          );
        })}
      </Animated.View>
    </View>
  );
}

/* LA RÉPARTITION DE 100 € : en 3 secondes, « sur 100 €, voici ce qui part en salaires, en investissement
   et dans le reste ». Le montant est DANS le segment, avec son icône ; un mot sous chaque segment, aligné
   sur lui. Les trois postes sont ceux que la source publie : ni école ni route, que les comptes ne
   détaillent pas. Couleurs de la jauge du budget (invariant 7), jamais politiques. */
export function BarreBudget({ parts }: { parts: { sal: number; inv: number; aut: number } }) {
  /* 26/11/2026 (porteur) : plus d'icône ni de montant DANS la barre (illisibles) ; une barre fine, puis trois colonnes
     de même largeur, chacune : la pastille, le mot, le montant. Les libellés s'alignent d'une ligne à l'autre. */
  const lignes: (SegmentBarre & { mot: string })[] = [
    { cle: "sal", mot: "Salaires", valeur: parts.sal, couleur: JAUGE.salaires },
    /* 01/12/2026 (méga-bench UX v2, UX-22) : trois noms ; « Investir » était un verbe parmi eux. */
    { cle: "inv", mot: "Investissements", valeur: parts.inv, couleur: JAUGE.investissement },
    { cle: "aut", mot: "Autres", valeur: parts.aut, couleur: JAUGE.autres },
  ];
  return (
    <View style={{ gap: PAS * 2 }}>
      {/* 28/11/2026 (hotfix H1, audit du jour) : sans cette mention, « Salaires 49 € » sous « 2 215 € par habitant » se
          lisait 49 € par habitant. Le lecteur d'écran l'entend déjà dans l'étiquette de la barre : ici, c'est pour l'œil.
          Sur la LIGNE de la barre, pas au-dessous : la réponse héros de la page Commune finissait à 842 px pour un pli à 844
          (Variante A, 11/11) ; une ligne de plus la poussait à 880. */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 3 }}>
        <Text testID="barre-budget-sur-100" style={TYPO.micro} accessibilityElementsHidden importantForAccessibility="no">Sur 100 € dépensés</Text>
        <View style={{ flex: 1 }}>
          <BarreSegments hauteur={12} segments={lignes}
            etiquette={`Sur 100 euros dépensés : ${parts.sal} de salaires, ${parts.inv} d'investissements, ${parts.aut} d'autres dépenses.`} />
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: PAS * 3 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {lignes.map(x => (
          /* La colonne prend la largeur de son mot, puis partage le reste : « Investissements » tient sur une ligne à 16 px.
             Aux grands caractères, le mot passe à la ligne, jamais tronqué (UX-36 : « Salair… » à 26 px). */
          <View key={x.cle} style={{ flexGrow: 1, flexShrink: 1, flexBasis: "auto", gap: PAS }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: x.couleur }} />
              <Text style={[TYPO.note, { flexShrink: 1 }]}>{x.mot}</Text>
            </View>
            <Text style={[TYPO.section, { fontFamily: POLICE.donneeForte, fontVariant: ["tabular-nums"] }]}>{x.valeur}{"\u00a0"}€</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/* ── Un grand nombre qui se revele (le lecteur d'ecran lit la valeur finale) ── */
export function Compteur({ valeur, suffixe }: { valeur: number; suffixe: string }) {
  const n = useCompteur(valeur);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${valeur.toLocaleString("fr-FR")} ${suffixe}`}>
      <Text style={TYPO.stat}>{espacesFines(n.toLocaleString("fr-FR"))}<Text style={[TYPO.reponse, { color: couleurs.sourd }]}> €</Text></Text>
      <Text style={[TYPO.reponse, { color: couleurs.sourd }]}>{suffixe.replace(/^€\s*/, "")}</Text>
    </View>
  );
}

/* ── Un montant en grand qui se révèle (accueil, finances) ─────────────────
   « Moins austère » (retour du porteur, 11/11/2026) : le chiffre monte de 0 à sa valeur en 0,5 s, tabulaire, donc sans
   saut de largeur. RÉSERVÉ AUX MONTANTS : jamais un décompte de vote (invariant 6, rien qui gamifie). Le lecteur
   d'écran lit la valeur finale ; « réduire les animations » affiche la valeur d'emblée. */
export function ChiffreQuiCompte({ valeur, style, suffixe, etiquette }: { valeur: number; style: TextStyle | TextStyle[]; suffixe?: ReactNode; etiquette?: string }) {
  const n = useCompteur(valeur);
  const taille = (StyleSheet.flatten(style) as TextStyle | undefined)?.fontSize ?? 16;
  return (
    <Text role="group" style={style} accessible accessibilityLabel={etiquette ?? valeur.toLocaleString("fr-FR")}>
      {espacesFines(n.toLocaleString("fr-FR"), taille)}{suffixe}
    </Text>
  );
}

/* ── Une part de 100 (« sur 100 € dépensés, 47 € de salaires ») ─────────── */
export function BarrePart({ part, libelle, valeur, echelon = "ville", delai = 0, sansLibelle }: {
  part: number; libelle: string; valeur: string; echelon?: Echelon; delai?: number;
  /* la phrase au-dessus dit deja la part : la barre seule, le libelle reste pour le lecteur d'ecran */
  sansLibelle?: boolean;
}) {
  const v = useApparition(delai);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${libelle} : ${valeur}`} style={{ gap: 8 }}>
      {sansLibelle ? null : <View style={s.ligneH}>
        <Text style={TYPO.note}>{libelle}</Text>
        <Text style={[TYPO.corps, { fontWeight: "700" }]}>{valeur}</Text>
      </View>}
      <View style={s.piste}>
        <Animated.View style={[s.rempli, { width: largeur(v, part), backgroundColor: couleurs[echelon] }]} />
      </View>
    </View>
  );
}

/* ── « Sur 100 € dépensés » en blocs empilés (V34, bloc 5) ───────────────
   Remplace les barres fondues : chaque part a un bloc plein, son chiffre dedans quand il tient,
   et son libelle a cote. Le reste est dessine, jamais chiffre : la source ne le detaille pas.
   Couleurs : l'echelon de la commune (ville) pour les salaires, dept pour les investissements, gris
   pour le reste. Aucune couleur nouvelle (invariant 7). */
/* V54 — LISTE DE BARRES (inspirée d'AniUI « Bar List », recodée sans dépendance) : une ligne par
   poste, triée du plus grand au plus petit. Libellé à gauche, montant au centre (« sur 100 € »),
   barre à droite. Couleurs de la palette seulement : piste voile, partie active encre (invariant 7).
   Le reste n'est jamais donné comme un poste détaillé : il est écrit « non détaillé par la source ». */
export function RepartitionCent({ salaires, investissement }: { salaires: number | null; investissement: number | null }) {
  const reste = Math.max(0, 100 - (salaires ?? 0) - (investissement ?? 0));
  const lignes = [
    salaires !== null ? { libelle: "Salaires des agents", valeur: salaires } : null,
    investissement !== null ? { libelle: "Investissements", valeur: investissement } : null,
    reste > 0 ? { libelle: "Autres (non détaillés)", valeur: reste } : null,
  ].filter(Boolean) as { libelle: string; valeur: number }[];
  lignes.sort((a, b) => b.valeur - a.valeur);
  const dit = lignes.map(p => `${p.libelle} ${p.valeur} €`).join(", ");
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Sur 100 € dépensés : ${dit}.`} style={{ gap: PAS * 3 }}>
      {lignes.map(p => (
        <View key={p.libelle} style={s.ligneBarre}>
          <Text style={[TYPO.note, { flex: 1.4 }]}>{p.libelle}</Text>
          <Text style={[TYPO.corps, { fontWeight: "700", minWidth: 52, textAlign: "center" }]}>{`${p.valeur} €`}</Text>
          <View style={s.pisteBarre} importantForAccessibility="no">
            <View style={[s.remplissageBarre, { width: `${Math.max(0, Math.min(100, p.valeur))}%` }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

/* V54 — TENDANCE (inspirée d'AniUI « Stat card avec delta chip »). Un chiffre et sa variation
   par rapport à l'exercice précédent. Calcul de Repère, annoncé comme tel. Couleur neutre
   (encre sur voile) : ni vert ni rouge, la hausse n'est ni bonne ni mauvaise (invariant 7).
   Absente quand l'exercice précédent n'est pas publié, ou quand la variation est nulle. */
export function Tendance({ pct, an1, an2, parHabitant = false }: { pct: number | null; an1: string; an2: string; parHabitant?: boolean }) {
  if (pct === null || pct === 0 || !Number.isFinite(pct)) return null;
  const texte = `${Math.abs(pct).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`;
  const sens = pct > 0 ? "en hausse" : "en baisse";
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${sens.charAt(0).toUpperCase()}${sens.slice(1)} de ${texte} par habitant entre ${an1} et ${an2}. Calcul Repère.`}
      style={s.tendance}>
      {/* 01/12/2026 (méga-bench UX v2, UX-14) : ce qui varie est nommé sur la ligne du pourcentage ; « ↑ 5,2 % » seul se
          confondait avec la hausse de la dette du Repère du jour. */}
      <Text style={TYPO.note}><Text style={{ color: couleurs.encre, fontWeight: "700" }}>{`Dépenses${parHabitant ? " par habitant" : ""} ${pct > 0 ? "↑" : "↓"} ${texte}`}</Text>{` depuis ${an1} · calcul Repère`}</Text>
    </View>
  );
}

/* « TEST DES 3 SECONDES » (retour iPhone du porteur, 11/11/2026) — une variation d'un exercice à l'autre. Calcul de
   Repère, annoncé comme tel par l'écran. NEUTRE : encre sur voile, jamais vert ni rouge. Une hausse de dépenses n'est
   ni bonne ni mauvaise, et le rouge/vert coderait un jugement (invariant 7 ; même règle que `Tendance`).
   30/12/2026 (porteur, sur capture) : « CE QU'ELLE DÉPENSE · HAUSSE » en capitales et sans antécédent, un écart en euros
   sans dire de quoi, une flèche dans un rond qui ne disait rien. Maintenant : « Dépenses · en hausse de 8,4 % » en
   minuscules (la flèche, discrète, répète le sens écrit en toutes lettres), le montant de l'année en grand, l'écart
   « par rapport à » l'année d'avant. */
export function VariationAnnuelle({ cle, nom, an1, an2, pct, sens, de, vers, ecart, pleine }: {
  cle: string; nom: string; an1: string; an2: string; pct: string; sens: "hausse" | "baisse" | "stable"; de: string; vers: string; ecart: string; pleine?: boolean;
}) {
  const icone = sens === "hausse" ? "arrow-up" : sens === "baisse" ? "arrow-down" : "remove";
  /* Espaces insécables dans « de 8,4 % » : le pourcentage ne se coupe pas en deux (vu à 360 px, « % » seul en bout de ligne). */
  const phrase = sens === "stable" ? "stable" : `en ${sens} de\u00a0${pct.replace(/^[+−-]\s?/, "").replace(/\s%/, "\u00a0%")}`;
  /* 31/12/2026 (porteur, sprint final) : le nom seul en gras sur la 1re ligne, le sens en régulier dessous (« Dette » /
     « En hausse de 6,7 % ») ; à 360 px, plus de titre sur trois lignes mêlant les deux. */
  const sensEcrit = phrase.charAt(0).toUpperCase() + phrase.slice(1);
  const diff = sens === "stable" ? `inchangé par rapport à ${an1}` : `${ecart} par rapport à ${an1}`;
  return (
    <View testID={`variation-${cle}`} accessible accessibilityRole="image"
      accessibilityLabel={`${nom}, ${phrase} entre ${an1} et ${an2}. ${vers} en ${an2}, contre ${de} en ${an1} : ${diff}. Calcul Repère.`}
      style={[s.variation, pleine ? null : { flexBasis: 0, flexGrow: 1 }]}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: PAS }}>
        <Ionicons name={icone} size={16} color={couleurs.sourd} style={{ marginTop: 2 }} accessible={false} importantForAccessibility="no" />
        <Text testID="variation-titre" style={[TYPO.note, { flexShrink: 1, color: couleurs.encre, fontFamily: POLICE.texteGras }]}>{nom}</Text>
      </View>
      <Text testID="variation-sens" style={[TYPO.note, { color: couleurs.encre }]}>{sensEcrit}</Text>
      <Text style={pleine ? TYPO.stat : [TYPO.stat, { fontSize: TYPO.reponse.fontSize * 1.25, lineHeight: TYPO.reponse.lineHeight * 1.2 }]}>{vers}</Text>
      <Text style={TYPO.note}>{`en ${an2}, contre ${de} en ${an1}`}</Text>
      <Text style={[TYPO.note, { color: couleurs.encre }]}>{diff}</Text>
    </View>
  );
}

/* ── Des mois de recettes (encours de dette) ───────────────────────────── */
export function Mois({ mois, echelon = "ville" }: { mois: number; echelon?: Echelon }) {
  const n = Math.max(12, Math.ceil(mois));
  const cases = Array.from({ length: n }, (_, i) => Math.max(0, Math.min(1, mois - i)));
  const v = useApparition(120);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Environ ${mois.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} mois de recettes, sur une frise de ${n} mois.`}
      style={s.mois}>
      {cases.map((r, i) => (
        <View key={i} style={s.moisCase}>
          <Animated.View style={[s.moisRempli, { width: largeur(v, r * 100), backgroundColor: couleurs[echelon] }]} />
        </View>
      ))}
    </View>
  );
}

const taillePastille = (i: number) => Math.max(28, 48 - i * 5);

/* ── La repartition d'un scrutin ───────────────────────────────────────── */
type Segment = { cle: string; libelle: string; nombre: number; part: number };
export function Repartition({ segments, total, position, qui, compact }: {
  segments: Segment[]; total: number; position?: string; qui?: string;
  /* compact : la barre et une ligne de decompte, pour une reponse de l'accueil */
  compact?: boolean;
}) {
  const v = useApparition(80);
  const COULEUR_VOTE = useCouleurVote();
  const phrase = segments.map(x => `${x.libelle} : ${x.nombre}`).join(", ")
    + `, sur ${total} députés ayant pris part au vote.` + (qui && position ? ` ${qui} : ${segments.find(x => x.cle === position)?.libelle.toLowerCase() || "position non portée"}.` : "");
  /* Les pourcentages de l'écran du vote : les premiers arrondis, le dernier complète à 100 (68 + 22 + 10, et non
     68 + 22 + 9 : deux écrans ne disent jamais deux chiffres pour le même vote). Un seul calcul pour la barre et la
     légende : le 08/12/2026, la barre arrondissait seule son dernier segment et l'accueil affichait 101 %. */
  /* V10.1 P1-1 (15/12/2026) : une seule règle, @repere/core pourcentagesVote. Une abstention sur 421 n'est plus
     « 0 % » face à « 100 % » : « moins de 1 % » et « plus de 99 % ». */
  const textes = pourcentagesVote(segments.map(x => x.nombre)) as (string | null)[];
  const pctDe = (cle: string) => (textes[segments.findIndex(x => x.cle === cle)] ?? "0 %").replace(" %", "\u00a0%");
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={phrase} style={{ gap: PAS * 3 }}>
      {/* En 3 secondes : quelle couleur occupe la barre, donc quel camp l'a emporté ; le pourcentage est dedans. */}
      <BarreSegments hauteur={compact ? 28 : 32} etiquette={phrase}
        segments={segments.map(x => ({ cle: x.cle, valeur: x.nombre, couleur: COULEUR_VOTE[x.cle as keyof typeof COULEUR_VOTE], dedans: `${pctDe(x.cle)}` }))} />
      {/* 01/12/2026 (méga-bench UX v2, UX-18) : sur l'accueil, la barre disait « 68 % · 22 % » sans dire quoi ; une ligne de
          légende nomme chaque segment (la couleur seule ne porte pas l'information, WCAG 1.4.1). */}
      {compact ? (
        <View testID="legende-vote" style={{ flexDirection: "row", flexWrap: "wrap", columnGap: PAS * 2, rowGap: PAS, marginTop: -PAS }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {/* 10/12/2026 (porteur, neutralité) : les trois positions, toujours. Un vote sans aucun « contre » disait
              « Pour Abstention 0 % » : taire la position à zéro cachait un fait. Une position à 0 s'écrit « 0 % ». */}
          {segments.map(x => (
              <View key={x.cle} style={{ flexDirection: "row", alignItems: "center", gap: PAS }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: COULEUR_VOTE[x.cle as keyof typeof COULEUR_VOTE] }} />
                {/* Le pourcentage est dans la barre quand le segment est assez large (BarreSegments, 14 % et plus) ;
                    sinon, ici, pour qu'aucun chiffre ne manque. Une seule ligne à 390 px. */}
                <Text style={TYPO.micro}>{x.part >= 0.14 ? x.libelle : `${x.libelle}\u00a0${pctDe(x.cle)}`}</Text>
              </View>
          ))}
        </View>
      ) : null}
      {compact ? null : <View style={{ gap: PAS * 2 }}>
        {segments.map(x => (
          <View key={x.cle} style={s.legende}>
            <View style={[s.pastilleCouleur, { backgroundColor: COULEUR_VOTE[x.cle as keyof typeof COULEUR_VOTE] }]} />
            <Text style={[TYPO.corps, { flex: 1 }]}>{x.libelle}</Text>
            {position === x.cle && qui ? <Text style={s.marque} numberOfLines={1}>{qui}</Text> : null}
            <Text style={[TYPO.corps, { fontWeight: "600", minWidth: 44, textAlign: "right" }]}>{x.nombre}</Text>
          </View>
        ))}
      </View>}
    </View>
  );
}

/* ── Le financement d'un projet : la part de l'Etat dans le cout declare ── */
export function Financement({ subvention, cout, partPct, subventionTexte, resteTexte }: {
  subvention: number; cout: number; partPct: number; subventionTexte: string; resteTexte: string;
}) {
  const v = useApparition(100);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`L'État finance ${subventionTexte}, soit ${partPct} % du coût annoncé. Reste ${resteTexte}, dont la source ne dit pas qui le paie.`}
      style={{ gap: PAS * 2 }}>
      <View style={[s.piste, { height: 18 }]}>
        <Animated.View style={[s.rempli, { width: largeur(v, (subvention / cout) * 100), backgroundColor: couleurs.ville }]} />
      </View>
      <View style={s.ligneH}>
        <Text style={TYPO.note}><Text style={{ color: couleurs.lien, fontWeight: "500" }}>État · {partPct} %</Text>  {subventionTexte}</Text>
      </View>
      <Text style={TYPO.note}>Reste · {resteTexte}</Text>
    </View>
  );
}

/* ── Deux exercices cote a cote (chaque paire a sa propre echelle) ───────── */
export function DeuxAnnees({ libelle, an1, an2, m1, m2, texte1, texte2, diffTexte }: {
  libelle: string; an1: string; an2: string; m1: number; m2: number; texte1: string; texte2: string; diffTexte: string;
}) {
  const max = Math.max(m1, m2) || 1;
  const v = useApparition(60);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${libelle} : ${an1}, ${texte1} ; ${an2}, ${texte2}. ${diffTexte}.`} style={{ gap: 8 }}>
      <View style={s.ligneH}>
        <Text style={TYPO.note}>{libelle}</Text>
        <Text style={[TYPO.corps, { fontWeight: "600" }]}>{diffTexte}</Text>
      </View>
      {[[an1, m1, texte1, couleurs.trait], [an2, m2, texte2, couleurs.ville]].map(([an, m, t, c]) => (
        <View key={an as string} style={s.annee}>
          <Text style={[TYPO.micro, { width: 40 }]}>{an as string}</Text>
          <View style={[s.piste, { flex: 1 }]}>
            <Animated.View style={[s.rempli, { width: largeur(v, ((m as number) / max) * 100), backgroundColor: c as string }]} />
          </View>
          <Text style={[TYPO.micro, { minWidth: 92, textAlign: "right" }]}>{t as string}</Text>
        </View>
      ))}
    </View>
  );
}

/* ── Une frise : le temps, de haut en bas ──────────────────────────────── */
export type Jalon = { cle: string; titre: string; texte?: string; date?: string; actif?: boolean; echelon?: Echelon };
export function Frise({ jalons, etiquette }: { jalons: Jalon[]; etiquette?: string }) {
  return (
    <View role="group" accessibilityLabel={etiquette} style={{ gap: 0 }}>
      {jalons.map((j, i) => (
        <View role="group" key={j.cle} style={s.jalon}
          accessible accessibilityLabel={`${j.date ? j.date + " : " : ""}${j.titre}${j.actif ? " (ce vote)" : ""}. ${j.texte || ""}`}>
          <View style={s.jalonAxe}>
            <View style={[s.jalonPoint, j.actif && s.jalonActif, { borderColor: couleurs[j.echelon || "france"] },
              j.actif && { backgroundColor: couleurs[j.echelon || "france"] }]} />
            {i < jalons.length - 1 ? <View style={s.jalonTrait} /> : null}
          </View>
          <View style={{ flex: 1, paddingBottom: PAS * 6, gap: 2 }}>
            {j.date ? <Text style={TYPO.micro}>{j.date}</Text> : null}
            <Text style={[TYPO.corps, { fontWeight: j.actif ? "800" : "600" }]}>{j.titre}</Text>
            {j.texte ? <Text style={TYPO.note}>{j.texte}</Text> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

/* ── Ce que décide un niveau, en grille (refonte du 09/11/2026) ─────────── */
/* La phrase de COMPETENCES (@repere/core, la même que sur le site) est découpée en éléments, chacun
   avec une icône. Le texte n'est pas réécrit : la phrase entière reste dite au lecteur d'écran. */
const ICONES_COMPETENCE: [RegExp, keyof typeof Ionicons.glyphMap][] = [
  [/école|collège|lycée/, "school-outline"], [/cantine/, "restaurant-outline"], [/permis/, "document-text-outline"],
  [/voirie|route/, "construct-outline"], [/état civil/, "people-outline"], [/transport/, "bus-outline"],
  [/train/, "train-outline"], [/déchet/, "trash-outline"], [/eau|piscine/, "water-outline"],
  [/médiathèque/, "library-outline"], [/aides sociales/, "heart-outline"], [/enfance/, "happy-outline"],
  [/formation/, "briefcase-outline"], [/économique/, "business-outline"], [/loi/, "document-outline"],
  [/budget/, "cash-outline"],
];
export function elementsDecide(decide: string): string[] {
  const out: string[] = [];
  for (const brut of decide.split(/,\s+/)) {
    const x = brut.replace(/^et\s+/, "").trim();
    if (!x) continue;
    /* « votées avec le Sénat » précise l'élément d'avant : on ne le sépare pas. */
    if (/^vot(é|ée|ées|és)\b/.test(x) && out.length) { out[out.length - 1] += ", " + x; continue; }
    out.push(...x.split(/\s+et\s+(?=(?:l'|la |le |les |des ))/));
  }
  return out.map(x => x.trim()).filter(Boolean);
}
function GrilleDecide({ decide }: { decide: string }) {
  const items = elementsDecide(decide);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Décide : ${decide}.`} style={{ gap: PAS * 2, marginTop: PAS }}>
      <Text style={TYPO.etiquette}>Décide</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: PAS * 2 }}>
        {items.map(x => {
          const icone = (ICONES_COMPETENCE.find(([re]) => re.test(x)) || [null, "ellipse-outline"])[1] as keyof typeof Ionicons.glyphMap;
          return (
            <View key={x} style={{ width: "50%", flexDirection: "row", alignItems: "flex-start", gap: PAS * 2, paddingRight: PAS * 2 }}>
              <Ionicons name={icone} size={16} color={couleurs.sourd} style={{ marginTop: 3 /* alignement optique : icône sur la 1re ligne */ }} />
              <Text style={[TYPO.note, { color: couleurs.encre, flex: 1 }]}>{x.charAt(0).toUpperCase() + x.slice(1)}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/* « CE QUE ÇA DÉCIDE POUR VOUS » — les pastilles (02/12/2026, porteur, D-3 validée ; table :
   claude/Repere_Table_Competences_Pictos_02_12_2026.md). Visibles même niveau replié : les TROIS PREMIERS éléments de la
   phrase source (COMPETENCES et ses variantes franciliennes, @repere/core), dans son ordre, sans rien ajouter ni juger ;
   le pictogramme est celui de la grille (ICONES_COMPETENCE), gris. Un qualificatif de la phrase (« souvent ») reste.
   Métropole du Grand Paris : aucune pastille (l'EPT n'est pas nommé par les données ; la phrase le dit). */
const PHRASE_MGP = /^des politiques menées à l'échelle de toute la métropole/;
export function pastillesDecide(decide: string | undefined): string[] {
  if (!decide || PHRASE_MGP.test(decide)) return [];
  return elementsDecide(decide).slice(0, 3);
}
/* `compacte` (porteur, 16/12/2026, téléphone replié court) : D-3 gardée, mais sans l'étiquette visible (elle reste dans
   le nom accessible) et en pastilles plus serrées ; le texte d'une pastille n'est jamais coupé, il passe à la ligne. */
function Pastilles({ decide, compacte }: { decide: string; compacte?: boolean }) {
  const items = pastillesDecide(decide);
  if (!items.length) return null;
  /* 27/12/2026 (porteur, « réduire le scrolling ») : au téléphone, une phrase courte au lieu de deux ou trois rangées de pastilles ; les mêmes mots. */
  if (compacte) return (
    <View role="group" testID="pastilles-decide" accessible accessibilityLabel={`Ce que ça décide pour vous : ${items.join(", ")}.`}>
      <Text style={TYPO.note}>Décide : {items.map((x, i) => <Text key={x}>{i ? ", " : ""}<Text testID="pastille-decide" style={{ color: couleurs.encre }}>{x.charAt(0).toLowerCase() + x.slice(1)}</Text></Text>)}</Text>
    </View>
  );
  return (
    <View role="group" testID="pastilles-decide" accessible accessibilityLabel={`Ce que ça décide pour vous : ${items.join(", ")}.`} style={{ gap: PAS, marginTop: PAS }}>
      <Text style={TYPO.etiquette}>Ce que ça décide pour vous</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2 }}>
        {items.map(x => {
          const icone = (ICONES_COMPETENCE.find(([re]) => re.test(x)) || [null, "ellipse-outline"])[1] as keyof typeof Ionicons.glyphMap;
          return (
            <View key={x} testID="pastille-decide" style={{ flexDirection: "row", alignItems: "center", gap: PAS, paddingHorizontal: PAS * 3, minHeight: 32,
              borderRadius: 999, borderWidth: 1, borderColor: couleurs.trait, backgroundColor: couleurs.carte }}>
              <Ionicons name={icone} size={14} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
              <Text style={[TYPO.note, { color: couleurs.encre }]}>{x.charAt(0).toUpperCase() + x.slice(1)}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/* ── La chaine des echelons, de chez vous a l'Assemblee ────────────────── */
/* L'icône de chaque niveau : ce qu'il gère au quotidien (école, déchets, routes, transports, lois). */
const ICONE_NIVEAU: Record<Echelon, keyof typeof Ionicons.glyphMap> = {
  ville: "school-outline", agglo: "trash-outline", dept: "map-outline", region: "bus-outline", france: "library-outline",
};
export type Niveau = {
  echelon: Echelon; niveau: string; institution: string; lieu?: string | null;
  personne?: { nom: string; role: string } | null; decide?: string; note?: string; pied?: ReactNode;
  /* le groupe politique de la personne (un député), pour que son avatar soit celui de sa fiche */
  groupe?: string | null;
  /* où lire sa photo publiée (département et clé), quand il peut en avoir une : maire, député */
  photo?: { dep: string; cle: string } | null;
};
/* `surNom` : quand il est donne, le nom de chaque personne ouvre sa fiche. Le nom
   est alors une cible de 48 px, lue comme un lien. */
/* `ouverts` et `basculer` (maquette Stitch, 09/11/2026) : la chaîne devient un accordéon. Chaque
   niveau garde son nom et sa personne visibles ; ce qu'il décide, la note et le pied se déplient. */
/* Une carte d'élu : avatar, nom, rôle, chevron. La même pour un maire, un député ou un préfet (12/11/2026). */
export function CarteElu({ nom, role, echelon, groupe, dep, cle, surPress, libelle }: {
  nom: string; role: string; echelon: Echelon | null; groupe?: string | null; dep?: string | null; cle?: string | null;
  surPress: () => void; libelle?: string;
}) {
  return (
    <Pressable onPress={surPress} accessibilityRole="link" accessibilityLabel={libelle ?? `Voir la fiche ${de(nomPropre(nom))}, ${role}`}
      style={({ pressed }) => [s.carteElu, enfonce(pressed)]}>
      <AvatarElu nom={nom} taille={40} echelon={echelon} groupe={groupe} dep={dep} cle={cle} />
      <View style={{ flex: 1 }}>
        <Text style={TYPO.reponse}>{nomPropre(nom)}</Text>
        <Text style={TYPO.note}>{role}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
    </Pressable>
  );
}

const RANG_NIVEAU: Record<string, number> = { ville: 0, agglo: 1, dept: 2, region: 3, france: 4 };
/* LE REPÈRE D'UN NIVEAU (porteur, 23/12/2026 : « idée sympa, mais les couleurs, et le rond est difficilement cliquable »). Les cinq
   anneaux du logo, en petit et en gris ; celui du niveau est en encre. L'idée reste (chez vous au centre, puis de plus en plus
   loin), la cible devient la ligne entière. Même trait pour tous : la place dit la distance, jamais l'importance (invariant 3). */
export function RepereNiveau({ rang }: { rang: number }) {
  return (
    <View testID="repere-niveau" style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center", backgroundColor: couleurs.sol }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {[4, 3, 2, 1, 0].map(i => {
        const d = 12 + i * 8, ici = i === rang;
        return <View key={i} testID={ici ? "anneau-ici" : "anneau"} style={{ position: "absolute", width: d, height: d, borderRadius: d / 2, borderWidth: ici ? 2.5 : 1, borderColor: ici ? couleurs.encre : couleurs.trait }} />;
      })}
      <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: couleurs.encre }} />
    </View>
  );
}

export function Chaine({ niveaux, compact, surNom, ouverts, basculer, repliCourt }: {
  niveaux: Niveau[]; compact?: boolean; surNom?: (n: Niveau) => void;
  ouverts?: ReadonlySet<Echelon>; basculer?: (e: Echelon) => void;
  /* V10.1 P1-3 (porteur, 15/12/2026, téléphone seulement) : un niveau replié ne montre que son titre et le nom de son
     élu (ni carte, ni pastilles, ni note) ; la note revient quand il est déplié. L'ordinateur ne passe pas ce drapeau. */
  repliCourt?: boolean;
}) {
  return (
    <View>
      {niveaux.map((n, i) => {
        const deplie = !ouverts || ouverts.has(n.echelon);
        return (
        <View role={compact ? "group" : undefined} key={n.echelon} style={s.jalon}
          accessible={compact}
          accessibilityLabel={compact ? `${n.niveau} : ${n.personne ? n.personne.nom + ", " + n.personne.role : n.institution}` : undefined}>
          <View style={compact ? s.jalonAxe : s.timelineAxe}>
            {/* Refonte « légère » (porteur, 09/11/2026) : une vraie frise verticale. Une pastille ronde,
                l'icône de ce que le niveau gère, sur la teinte de l'échelon ; un trait gris fin relie
                les niveaux. En mode compact, le petit maillon d'avant. */}
            {compact ? <View style={[s.maillon, pointEchelon(n.echelon)]} /> : repliCourt ? <RepereNiveau rang={RANG_NIVEAU[n.echelon]} /> : (
              /* « Test des 3 secondes » (11/11/2026) : du plus proche au plus lointain, la pastille rapetisse
                 et le lien s'affine. Proche = gros et épais ; loin = petit et fin. */
              <View style={[s.pastilleNiveau, { width: taillePastille(i), height: taillePastille(i), borderRadius: taillePastille(i) / 2, backgroundColor: TEINTES[n.echelon], borderColor: couleurs[n.echelon] }]}
                accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <Ionicons name={ICONE_NIVEAU[n.echelon]} size={Math.round(taillePastille(i) * 0.46)} color={couleurs.encre} />
              </View>
            )}
            {i < niveaux.length - 1 ? <View style={[compact ? s.jalonTrait : s.timelineTrait, { backgroundColor: couleurs.trait }, compact ? null : { width: repliCourt ? 1 : Math.max(1, 5 - i) }]} /> : null}
          </View>
          <View style={{ flex: 1, paddingBottom: compact || (repliCourt && !deplie) ? PAS * 3 : repliCourt ? PAS * 4 : PAS * 8, gap: compact ? 2 : PAS }}>
            {/* La couleur d'echelon est portee par le maillon, pas par le texte :
                en 13 px, l'intercommunalite (ancien cyan) faisait 3,21:1 sur le fond
                et le departement 4,38:1 — sous le seuil AA de 4,5:1 (mesure du
                30/09/2026, controle « contraste AA » du parcours). */}
            {ouverts && basculer && !compact ? (
              <Pressable onPress={() => basculer(n.echelon)} accessibilityRole="button" accessibilityState={{ expanded: deplie }} aria-expanded={deplie}
                aria-controls={`niveau-${n.echelon}-detail`}
                accessibilityLabel={`${n.niveau}${n.lieu ? ", " + n.lieu : ""} : ${deplie ? "replier" : "déplier"} ce que ce niveau décide`}
                style={({ pressed }) => ({ minHeight: 44, flexDirection: "row", alignItems: "center", gap: PAS * 2, ...enfonce(pressed) })}>
                {repliCourt ? <Text style={[TYPO.reponse, { flex: 1 }]}>{n.niveau}{n.lieu ? <Text style={TYPO.note}>{"  " + n.lieu}</Text> : null}</Text>
                  : <Text style={[TYPO.etiquette, { flex: 1 }]}>{n.niveau}{n.lieu ? " · " + n.lieu : ""}</Text>}
                <Ionicons name={deplie ? "chevron-up" : "chevron-down"} size={18} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
              </Pressable>
            ) : (
              <Text style={TYPO.etiquette}>{n.niveau}{n.lieu && !compact ? " · " + n.lieu : ""}</Text>
            )}
            {repliCourt && !deplie ? (
              /* 16/12/2026 (porteur) : replié, le nom de l'élu reste un LIEN direct vers sa fiche (parcours commune -> élu en
                 un geste, V11). Le lien est un frère du bouton d'accordéon, jamais imbriqué dedans ; le texte n'est jamais
                 coupé (il passe à la ligne). Sans personne : le nom de l'institution, en texte. */
              n.personne && surNom ? (
                <Pressable testID="niveau-replie" onPress={() => surNom(n)} accessibilityRole="link"
                  accessibilityLabel={`Voir la fiche ${de(nomPropre(n.personne.nom))}, ${n.personne.role}`}
                  style={({ pressed }) => ({ minHeight: 44, flexDirection: "row", alignItems: "center", gap: PAS * 2, ...enfonce(pressed) })}>
                  <Text style={[TYPO.corps, { flex: 1 }]}>
                    <Text style={{ fontFamily: POLICE.texteGras }}>{nomPropre(n.personne.nom)}</Text>{", " + suiteDePhrase(n.personne.role)}
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
                </Pressable>
              ) : (
                <Text testID="niveau-replie" style={TYPO.corps}>{n.personne ? `${nomPropre(n.personne.nom)}, ${suiteDePhrase(n.personne.role)}` : (n.echelon === "agglo" ? nomInterco(n.institution) : n.institution)}</Text>
              )
            ) : n.personne && surNom && !compact ? (
              /* 07/11/2026 : l'avatar (initiales sur la couleur de l'ÉCHELON, jamais d'un parti) à côté du nom. */
              /* Refonte (porteur, 09/11/2026) : une carte cliquable, sans soulignement ; le rôle dedans. */
              <CarteElu nom={n.personne.nom} role={n.personne.role} echelon={n.echelon} groupe={n.groupe} dep={n.photo?.dep} cle={n.photo?.cle}
                surPress={() => surNom(n)} />
            ) : n.personne ? (
              <Text style={compact ? [TYPO.corps, { fontWeight: "600" }] : TYPO.reponse}>{nomPropre(n.personne.nom)}</Text>
            ) : (
              <Text style={compact ? TYPO.corps : TYPO.reponse}>{n.echelon === "agglo" ? nomInterco(n.institution) : n.institution}</Text>
            )}
            {!compact && n.personne && surNom && !(repliCourt && !deplie) ? <CreditPhotoElu nom={n.personne.nom} dep={n.photo?.dep} cle={n.photo?.cle} /> : null}
            {!compact && n.personne && !surNom ? <Text style={TYPO.note}>{n.personne.role}</Text> : null}
            {ouverts && basculer && !compact ? (
              <View nativeID={`niveau-${n.echelon}-detail`}>{deplie && n.decide ? <GrilleDecide decide={n.decide} /> : null}</View>
            ) : !compact && deplie && n.decide ? <GrilleDecide decide={n.decide} /> : null}
            {/* 02/12/2026 (D-3) : replié, le niveau montre ses trois pastilles ; déplié, la grille complète les remplace. */}
            {/* 16/12/2026 (porteur) : D-3 vaut aussi sur téléphone replié court : trois pastilles au plus, jamais coupées. */}
            {!compact && !deplie && n.decide ? <Pastilles decide={n.decide} compacte={repliCourt} /> : null}
            {/* La note reste visible, repliée ou non : elle porte les précisions qui empêchent une
                lecture fausse (en Île-de-France, les transports relèvent d'Île-de-France Mobilités). */}
            {!compact && n.note && !(repliCourt && !deplie) ? <Repliable texte={n.note} style={TYPO.note} /> : null}
            {!compact && deplie && n.pied ? n.pied : null}
          </View>
        </View>
        );
      })}
    </View>
  );
}

/* ── Approfondir : une explication qu'on ouvre ─────────────────────────── */
export function Depli({ titre, children }: { titre: string; children: ReactNode }) {
  const [ouvert, setOuvert] = useState(false);
  return (
    <View>
      <Pressable onPress={() => setOuvert(o => !o)} accessibilityRole="button"
        accessibilityState={{ expanded: ouvert }} aria-expanded={ouvert} style={({ pressed }) => [s.depli, pressed && enfonce(true)]}>
        <Text style={[TYPO.note, { color: couleurs.lien, fontWeight: "500", flex: 1 }]}>{titre.replace(/ ([?!:;])/g, "\u00a0$1")}</Text>
        <ChevronOuvrir ouvert={ouvert} />
      </Pressable>
      {ouvert ? <View style={{ gap: PAS * 2, paddingBottom: PAS * 2 }}>{children}</View> : null}
    </View>
  );
}

const s = feuille(() => StyleSheet.create({
  ligneH: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: PAS * 2, flexWrap: "wrap" },
  piste: { height: 12, borderRadius: 6, backgroundColor: couleurs.voile, overflow: "hidden" },
  rempli: { height: "100%", borderRadius: 6 },
  ligneLegende: { flexDirection: "row", alignItems: "center", gap: PAS * 2 },
  pastille: { width: 12, height: 12, borderRadius: 3 },
  ligneBarre: { flexDirection: "row", alignItems: "center", gap: PAS * 2 },
  pisteBarre: { flex: 1.2, height: 6, borderRadius: 3, backgroundColor: couleurs.voile, overflow: "hidden" },
  remplissageBarre: { height: 6, borderRadius: 3, backgroundColor: couleurs.encre },
  /* 01/12/2026 (C11) : une ligne de texte, sans pastille de fond (deux lignes de moins dans Finances). */
  tendance: { alignSelf: "flex-start" },
  variation: { gap: 2, padding: PAS * 4, borderRadius: RAYON.carte, backgroundColor: couleurs.carte },
  mois: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  moisCase: { width: 22, height: 22, borderRadius: 6, backgroundColor: couleurs.voile, overflow: "hidden" },
  moisRempli: { height: "100%" },
  legende: { flexDirection: "row", alignItems: "center", gap: PAS * 2 },
  pastilleCouleur: { width: 14, height: 14, borderRadius: 4, borderWidth: StyleSheet.hairlineWidth, borderColor: couleurs.sourd },
  marque: { fontSize: 14, fontWeight: "500", color: couleurs.blanc, backgroundColor: couleurs.ville, paddingHorizontal: 8, paddingVertical: 2, borderRadius: RAYON.pastille, overflow: "hidden", maxWidth: 170 },
  annee: { flexDirection: "row", alignItems: "center", gap: PAS * 2 },
  jalon: { flexDirection: "row", gap: PAS * 3 },
  jalonAxe: { width: 18, alignItems: "center" },
  jalonPoint: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, backgroundColor: couleurs.sol, marginTop: 4 },
  jalonActif: { width: 18, height: 18, borderRadius: 9, marginTop: 2 },
  jalonTrait: { flex: 1, width: 2, backgroundColor: couleurs.trait, marginTop: 2 },
  maillon: { width: 14, height: 14, borderRadius: 7, marginTop: 4 },
  timelineAxe: { width: 48, alignItems: "center" },
  carteElu: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: PAS * 3, padding: PAS * 3, marginTop: PAS,
    borderRadius: RAYON.bloc, backgroundColor: couleurs.carte },
  pastilleNiveau: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  timelineTrait: { flex: 1, width: 1, marginTop: 4 },
  depli: { minHeight: CIBLE, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
}));
