/* LES BRIQUES D'ECRAN DE L'APPLICATION MOBILE — 29/09/2026.
 *
 * Meme role et memes phrases que packages/ui/src/composants.jsx (Source, Vide,
 * Chargement), reecrits en composants React Native : le DOM n'existe pas sur
 * un telephone. La logique (dates, montants, lecture d'un scrutin) n'est PAS
 * reecrite : elle vient de @repere/core. */
import Ionicons from "@expo/vector-icons/Ionicons";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ligneSource, motsDuTexte, CALCUL_REPERE } from "@repere/core";
import { router } from "expo-router";
import { ACCENTS, feuille, couleurs, CIBLE, PAS, RAYON, OMBRE, TYPO, type Echelon, POLICE } from "./theme";
import { NIVEAU_NOM, pointEchelon } from "./niveaux";
import { Pression } from "../ui/pression";
import { enfonce } from "../ui/mouvement";
import { niveauTitre } from "../ui/titre";
import { ouvrirLien } from "./ouvrir-lien";
import { useBureau } from "./bureau";

/* Refonte du 30/09/2026 : l'echelon se dit par un point de couleur devant l'etiquette.
   07/11/2026 (refonte globale, demande du porteur) : le filet de 4 px a gauche revient,
   couleur de l'echelon (ou `accent`) ; `onPress` rend toute la carte touchable (Pression). */
export function Carte({ echelon, children, titre, onPress, etiquette, serree = false }: {
  echelon?: Echelon; children: ReactNode; titre?: string; onPress?: () => void; etiquette?: string;
  /* Marges réduites (22/12/2026) : une liste de jours fermés, au calendrier. */
  serree?: boolean;
}) {
  /* Décision du porteur, 10/11/2026 : aucun filet coloré à gauche ; le point et le nom de l'échelon suffisent. */
  const style = [s.carte, { backgroundColor: couleurs.carte }, serree ? { paddingVertical: PAS * 2, paddingHorizontal: PAS * 4 } : null];
  const corps = (
    <>
      {titre ? (
        <View style={s.carteTete}>
          {echelon ? <View style={[s.point, pointEchelon(echelon)]} /> : null}
          <Text style={s.carteTitre} {...niveauTitre(2)}>{titre}</Text>
          {echelon ? <Text style={s.niveau}>{NIVEAU_NOM[echelon]}</Text> : null}
        </View>
      ) : null}
      {children}
    </>
  );
  return onPress
    ? <Pression onPress={onPress} etiquette={etiquette} style={style}>{corps}</Pression>
    : <View style={style}>{corps}</View>;
}

/* UNE QUESTION, UNE REPONSE — la carte de l'ecran d'accueil (niveau 1).
   Question en etiquette, reponse lisible en trois secondes, un visuel, la
   pastille de source, et un seul geste pour approfondir. */
export function CarteQuestion({ echelon, question, reponse, children, pied, action }: {
  echelon: Echelon; question: string; reponse: ReactNode; children?: ReactNode; pied?: ReactNode;
  action?: { texte: string; onPress: () => void };
}) {
  return (
    <View style={[s.carte, { backgroundColor: couleurs.carte }]}>
      <View style={s.carteTete}>
        <View style={[s.point, pointEchelon(echelon)]} />
        <Text style={s.carteTitre} {...niveauTitre(2)}>{question}</Text>
        <Text style={s.niveau}>{NIVEAU_NOM[echelon]}</Text>
      </View>
      {!reponse ? null : typeof reponse === "string" ? <Text style={TYPO.reponse}>{reponse}</Text> : reponse}
      {children}
      {pied}
      {action ? (
        <Pressable onPress={action.onPress} accessibilityRole="button" accessibilityLabel={action.texte}
          style={({ pressed }) => [s.action, pressed && enfonce(true)]}>
          <Text style={s.actionTexte}>{action.texte}</Text>
          <Text style={s.actionTexte} accessibilityElementsHidden importantForAccessibility="no">›</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/* Une phrase de @repere/core (phrases.js) : texte, gras, mot du dictionnaire.
   Le mot du dictionnaire s'affiche dans la phrase ; sa definition s'ouvre par
   le bouton de <Definitions>, sous la phrase, dans une zone de 44 px. Un mot
   tapable DANS la phrase ne fait que ~21 px : le parcours navigateur de la CI
   l'a refuse (29/10/2026). */
export type Segment = { t: string; fort?: boolean; mot?: string };
export function Segments({ s: seg }: { s: Segment[] }) {
  return <>{seg.map((x, i) => (x.fort ? <Text key={i} style={s.fort}>{x.t}</Text> : <Text key={i}>{x.t}</Text>))}</>;
}

/* Un bouton par mot defini de la phrase, sous elle : « Voir la definition : … ».
   Zone tactile d'au moins 44 px (CIBLE). Ouvre le dictionnaire, mot deja cherche. */
export function Definitions({ s: seg }: { s: Segment[] }) {
  const mots = motsDuTexte(seg);
  if (mots.length === 0) return null;
  return (
    <View style={{ gap: PAS }}>
      {mots.map(m => (
        <Pressable key={m.mot} accessibilityRole="button"
          accessibilityLabel={`Voir la définition : ${m.titre}`}
          accessibilityHint="Ouvre la définition dans le dictionnaire"
          onPress={() => router.push({ pathname: "/dictionnaire", params: { mot: m.mot } })}
          /* Refonte (porteur, 09/11/2026) : plus de lien souligné ; un bouton discret, en pastille. */
          style={({ pressed }) => ({ minHeight: CIBLE, alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: PAS * 2,
            paddingHorizontal: PAS * 3, borderRadius: RAYON.pastille, borderWidth: 1, borderColor: couleurs.trait, ...enfonce(pressed) })}>
          <Ionicons name="book-outline" size={15} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
          <Text style={[TYPO.note, { color: couleurs.encre }]}>Définition : {m.titre}</Text>
          <Ionicons name="chevron-forward" size={14} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
        </Pressable>
      ))}
    </View>
  );
}

export function Texte({ children, fort, sourd }: { children: ReactNode; fort?: boolean; sourd?: boolean }) {
  return <Text style={[s.texte, fort && s.fort, sourd && s.sourd]}>{children}</Text>;
}

/* Un lien qui sort de l'application. Le lecteur doit le savoir avant de
   toucher : le libelle d'accessibilite le dit, la fleche aussi. */
/* `etiquette` : ce que lit VoiceOver / TalkBack quand le texte visible est le
   meme d'une carte a l'autre (« Voir a la source » trois fois ne dit pas
   laquelle). Audit de #45, 29/09/2026. */
export function LienSortant({ url, texte, etiquette }: { url: string; texte: string; etiquette?: string }) {
  return (
    <Pressable
      onPress={() => ouvrirLien(url)}
      accessibilityRole="link"
      accessibilityLabel={(etiquette || texte) + ", ouvre un site externe"}
      style={({ pressed }) => [s.lien, pressed && enfonce(true)]}
      hitSlop={8}
    >
      <Text style={s.lienTexte}>{texte} ↗</Text>
    </Pressable>
  );
}

type SourceProps = { producteur?: string; licence?: string; maj?: string; mention?: string; url?: string; calcul?: boolean };
export function Source({ producteur, licence, maj, mention, url, calcul }: SourceProps) {
  /* La ligne est celle du site, ecrite dans @repere/core (ligneSource). */
  const ligne = ligneSource({ producteur, licence, maj, mention });
  return (
    <View style={s.source}>
      {calcul ? <Text style={[s.sourceTexte, s.fort]}>{CALCUL_REPERE}</Text> : null}
      <Text style={s.sourceTexte}>Source : {ligne}</Text>
      {url ? <LienSortant url={url} texte="Voir à la source" etiquette={producteur ? "Voir à la source : " + producteur : undefined} /> : null}
    </View>
  );
}

/* Doctrine du vide (invariant 5) : une absence produit une phrase, jamais une
   forme vide. `accessibilityLiveRegion` fait lire la phrase par TalkBack quand
   elle apparait ; VoiceOver la lit au passage du focus. */
/* L'ÉTAT VIDE (07/11/2026) : une icône, une phrase vraie, son explication, et un geste
   (lien ou bouton) quand il en existe un vrai (invariant 5). L'icône est décorative. */
export function Vide({ titre, corps, lien, action, onAction, icone = "file-tray-outline" }: {
  titre: string; corps?: string; lien?: { texte: string; url: string }; action?: string; onAction?: () => void;
  icone?: keyof typeof Ionicons.glyphMap;
}) {
  const { bureau } = useBureau();
  return (
    <View style={s.vide} accessibilityRole="summary" accessibilityLiveRegion="polite">
      {/* V1.1 (recodée le 08/12/2026) : illustré aussi sur téléphone, en gris neutre ; l'ambre reste à l'ordinateur (ADR 0018). */}
      <IllustrationVide icone={icone} neutre={!bureau} />
      <Text style={[TYPO.reponse, { fontSize: 16, lineHeight: 24 }]}>{titre}</Text>
      {corps ? <Text style={TYPO.note}>{corps}</Text> : null}
      {lien ? <LienSortant url={lien.url} texte={lien.texte} /> : null}
      {action && onAction ? <Bouton texte={action} onPress={onAction} /> : null}
      {/* 24/12/2026 (P0) : un état vide finit toujours par une action. Sans geste propre, l'écran qui dit quand chaque donnée a été relevée. */}
      {!lien && !(action && onAction) ? <Bouton texte="Voir quand les données ont été relevées" onPress={() => router.push("/sources")} discret /> : null}
    </View>
  );
}

/* L'ILLUSTRATION D'UN ÉTAT VIDE SUR ORDINATEUR (porteur, 03/12/2026, décision 7) : trois anneaux concentriques en
   écho au logo, le plus proche à l'accent ambre, l'icône du sujet au centre. Dessinée en formes vectorielles
   (cercles), sans image ni dépendance ; décorative, cachée aux lecteurs d'écran (la phrase dit tout). */
function IllustrationVide({ icone, neutre = false }: { icone: keyof typeof Ionicons.glyphMap; neutre?: boolean }) {
  const trait = neutre ? couleurs.encre : couleurs.accent;
  return (
    <View testID="illustration-vide" accessible={false} importantForAccessibility="no-hide-descendants" style={{ width: 112, height: 112, alignItems: "center", justifyContent: "center" }}>
      {[112, 84, 56].map((d, i) => (
        <View key={d} style={{ position: "absolute", width: d, height: d, borderRadius: d / 2, borderWidth: i === 2 ? 2 : 1,
          borderColor: i === 2 ? trait : couleurs.trait, backgroundColor: i === 2 ? couleurs.voile : "transparent" }} />
      ))}
      <Ionicons name={icone} size={24} color={trait} accessible={false} importantForAccessibility="no" />
    </View>
  );
}

export function Bouton({ texte, onPress, discret, etiquette }: { texte: string; onPress: () => void; discret?: boolean; etiquette?: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      /* Nom accessible plus complet que le texte visible, qui doit y figurer en entier (WCAG 2.5.3). */
      accessibilityLabel={etiquette}
      style={({ pressed }) => [s.bouton, discret && s.boutonDiscret, pressed && enfonce(true)]}
    >
      <Text style={[s.boutonTexte, discret && { color: couleurs.encre }]}>{texte}</Text>
    </Pressable>
  );
}

const s = feuille(() => StyleSheet.create({
  /* Variante A : la surface se lit à sa teinte, sans filet ; 24 px d'intérieur (grille de 8). */
  carte: { backgroundColor: couleurs.carte, borderRadius: RAYON.carte, padding: PAS * 6, gap: PAS * 4, ...OMBRE },
  carteTete: { flexDirection: "row", alignItems: "center", gap: PAS * 2 },
  point: { width: 10, height: 10, borderRadius: 5 },
  carteTitre: { ...TYPO.etiquette, flex: 1 },
  niveau: { ...TYPO.micro, flexShrink: 0, textAlign: "right", maxWidth: "45%" },
  action: {
    minHeight: CIBLE, flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: couleurs.trait, marginTop: PAS,
  },
  actionTexte: { fontSize: 16, fontWeight: "500", color: couleurs.lien },
  texte: { fontSize: 16, lineHeight: 24, color: couleurs.encre },
  fort: { fontWeight: "600" },
  sourd: { color: couleurs.sourd, fontSize: 16, lineHeight: 21 },
  source: { gap: PAS, paddingTop: PAS * 2, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: couleurs.trait },
  sourceTexte: { fontSize: 14, lineHeight: 20, color: couleurs.sourd },
  lien: { minHeight: CIBLE, justifyContent: "center" },
  /* En encre, souligne : la couleur de ville sur le gris d'une phrase d'absence
     faisait 4,38:1 (mesure du 30/09/2026), sous le seuil AA. */
  lienTexte: { fontSize: 16, color: couleurs.encre },
  vide: { gap: PAS * 3, padding: PAS * 6, backgroundColor: couleurs.carte, borderRadius: RAYON.carte },
  bouton: {
    minHeight: CIBLE + 4, borderRadius: RAYON.pastille, paddingHorizontal: PAS * 6, alignItems: "center", justifyContent: "center",
    backgroundColor: ACCENTS.autorite,
  },
  boutonDiscret: { backgroundColor: couleurs.voile },
  boutonTexte: { color: ACCENTS.surAutorite, fontSize: 16, fontFamily: POLICE.section },
}));
