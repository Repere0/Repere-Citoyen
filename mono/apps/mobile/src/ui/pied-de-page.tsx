/* LE PIED DE PAGE (porteur, 09/12/2026, hotfix premium : « les liens flottent dans le vide et prennent une place
   folle »). Une bordure fine au-dessus, une seule ligne : « Signaler une erreur » à gauche, « Copier le lien » à
   droite (web). Passe à la ligne si l'écran est étroit. */
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router, usePathname } from "expo-router";
import { CIBLE, couleurs, PAS, POLICE, TYPO } from "../lib/theme";
import { useBureau } from "../lib/bureau";
import type { Signalement } from "../lib/pied";
import { LienSignaler } from "./contact";
import { enfonce } from "./mouvement";
import { BoutonCopierLien } from "./partage/partager-texte";

/* 25/12/2026 (porteur) : les textes qui engagent Repère, au bas de chaque page. Deux exceptions, tenues à une hauteur : l'accueil
   du téléphone (1 280 px, ADR 0026, 6 px de marge) et le quiz (sans défiler). On les y trouve par Réglages. */
export const TEXTES_PIED = [
  { chemin: "/manifeste", texte: "Manifeste", ouvrir: () => router.push("/manifeste") },
  { chemin: "/charte-de-refus", texte: "Nos refus", ouvrir: () => router.push("/charte-de-refus") },
  { chemin: "/neutralite-2027", texte: "Neutralité 2027", ouvrir: () => router.push("/neutralite-2027") },
  { chemin: "/gouvernance", texte: "Nos règles", ouvrir: () => router.push("/gouvernance") },
];
/* 26/12/2026 (porteur) : les règles du projet, liées depuis le pied. Une ligne de plus tient sur ordinateur ; au téléphone, « Nos règles » mène aux quatre,
   car chaque ligne de liens ajoute 48 px à des pages déjà à leur hauteur maximale. */
export const REGLES_PIED = [
  { chemin: "/correction", texte: "Corrections", ouvrir: () => router.push("/correction") },
  { chemin: "/incidents", texte: "Journal des erreurs", ouvrir: () => router.push("/incidents") },
  { chemin: "/accessibilite", texte: "Accessibilité", ouvrir: () => router.push("/accessibilite") },
  { chemin: "/convention", texte: "Financement", ouvrir: () => router.push("/convention") },
  /* 28/12/2026 (porteur) : elles n'étaient que dans Réglages. Au téléphone, « Nos règles » y mène. */
  { chemin: "/mentions-legales", texte: "Mentions légales", ouvrir: () => router.push("/mentions-legales") },
  { chemin: "/confidentialite", texte: "Confidentialité", ouvrir: () => router.push("/confidentialite") },
  { chemin: "/kit-media", texte: "Kit média", ouvrir: () => router.push("/kit-media") },
];
/* 30/12/2026 (porteur, sur capture) : sur ordinateur, onze liens serrés sur une ligne, le dernier rang collé au bas de la
   fenêtre. Trois groupes nommés, et 48 px d'air sous le dernier lien. Au téléphone, rien ne change (quatre liens). */
const GROUPES_PIED = [
  { nom: "Nos engagements", liens: TEXTES_PIED },
  { nom: "La transparence", liens: REGLES_PIED.slice(0, 4) },
  { nom: "Informations", liens: REGLES_PIED.slice(4) },
];
function Lien({ l, ici }: { l: (typeof TEXTES_PIED)[number]; ici: string }) {
  return (
    <Pressable onPress={l.ouvrir} accessibilityRole="link" accessibilityLabel={l.texte} aria-current={ici === l.chemin ? "page" : undefined}
      style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
      <Text style={[TYPO.note, { color: couleurs.lien }]}>{l.texte}</Text>
    </Pressable>
  );
}
export function LiensTextes() {
  const ici = usePathname(), { bureau } = useBureau();
  if (bureau) return (
    <View role="group" aria-label="Les engagements de Repère" testID="liens-textes" style={{ flexDirection: "row", flexWrap: "wrap", columnGap: PAS * 8, rowGap: PAS * 4, paddingTop: PAS * 2, paddingBottom: PAS * 6 }}>
      {GROUPES_PIED.map(g => (
        <View key={g.nom} role="group" aria-label={g.nom} style={{ flexShrink: 1 }}>
          <Text style={[TYPO.note, { fontFamily: POLICE.section, color: couleurs.encre }]}>{g.nom}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: PAS * 4 }}>
            {g.liens.map(l => <Lien key={l.chemin} l={l} ici={ici} />)}
          </View>
        </View>
      ))}
    </View>
  );
  return (
    <View role="group" aria-label="Les engagements de Repère" testID="liens-textes" style={{ flexDirection: "row", flexWrap: "wrap", columnGap: PAS * 4 }}>
      {TEXTES_PIED.map(l => <Lien key={l.chemin} l={l} ici={ici} />)}
    </View>
  );
}

export function PiedDePage({ signalement }: { signalement: Signalement | null }) {
  const chemin = usePathname();
  return (
    <View>
    <View testID="pied-de-page" style={{ marginTop: PAS * 3, paddingTop: PAS * 1, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: couleurs.trait,
      flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: PAS * 4 }}>
      {/* 26/12/2026 : un signalement possible au bas de CHAQUE page, comme /correction le promet ; sans donnée précise, le nom de la page. */}
      <LienSignaler {...(signalement ?? { contexte: `la page ${chemin === "/" ? "d'accueil" : chemin}`, donnee: `Page : ${chemin}` })} />
      <BoutonCopierLien compact />
    </View>
    <LiensTextes />
    </View>
  );
}
