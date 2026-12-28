/* L'HÉMICYCLE (07/11/2026) : la composition de l'Assemblée, un point par député.
 *
 * Données : data/deputes-groupes.json (AMO30, Assemblée nationale), avec sa source et sa date.
 * Sans fichier lisible : rien n'est dessiné (doctrine du vide) ; l'écran garde sa phrase.
 * 13/11/2026 (décision du porteur) : quand data/hemicycle-plan.json est publié, chaque point est la VRAIE place
 * du député dans la salle (plan de l'Assemblée) — le creux du perchoir et les travées viennent de la source — et
 * la légende suit la salle, de la gauche vers la droite vue du perchoir. C'est la description d'un lieu, et non
 * un rang (invariant 3) : rien n'est trié par taille ni par valeur, et l'écran dit d'où vient l'ordre.
 * Sans ce fichier : l'arc ci-dessous, groupes par ordre alphabétique, et l'écran l'écrit (on ne présente jamais
 * une disposition inventée comme le plan réel).
 * Couleurs : celles des groupes, pour les reconnaître seulement (invariant 7, palette.ts).
 * 12/11/2026 (porteur : « moins plat ») : chaque point a un filet plus sombre de sa teinte, un reflet en haut
 * à gauche et une ombre portée ; l'arc apparaît d'un souffle, et le groupe touché grossit (les autres à 20 %).
 * Couleurs trop proches : contour sur le second groupe (groupesACerner).
 * Aucun libellé majorité / opposition. Dessiné avec des View : aucune bibliothèque ajoutée. */
import { RepliTelephone } from "./volet";
import { LienFleche } from "./liens-premium";
import { useTheme } from "../lib/themeChoix";
import { useBureau } from "../lib/bureau";
import { memo, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Animated, Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { router } from "expo-router";
import { compositionGroupes, effectifsDansLaSalle, groupesACerner, siegesDuPlan, siegesHemicycle } from "@repere/core";
import { bordureGroupe, couleurGroupe, groupeDe, GROUPE_INCONNU, useFichierGroupes, usePlanHemicycle } from "../lib/groupes";
import { enfonce, useApparition } from "./mouvement";
import { CIBLE, ETAT, feuille, couleurs, OMBRE, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { PastilleSource } from "./source";
import { REFLET_AVATAR, rapportContraste } from "../lib/palette";
import { niveauTitre } from "./titre";
import { forme, TableauGroupes } from "./marque-groupe";
import { Squelette } from "./squelette";

type Part = { groupe: string; sieges: number };
type Place = { x: number; y: number; groupe: string };

/* 23/12/2026 (ticket 212, Lighthouse mobile) : sur le web, le reflet est un dégradé du siège lui-même ; un élément par siège au
   lieu de deux (577 au lieu de 1 154). Ailleurs, la vue du dessus. */
const REFLET_WEB = Platform.OS === "web" ? ({ backgroundImage: `radial-gradient(circle at 35% 31%, ${REFLET_AVATAR.clair} 0 17%, transparent 18%)` } as unknown as ViewStyle) : null;

/* Les sièges, dessinés à part et retenus : la page se redessine à chaque donnée qui arrive, pas eux. */
const Sieges = memo(function Sieges({ places, rayon, point, choisi, cernes, rangs, sombre }: { rangs: string[]; places: Place[]; rayon: number; point: number; choisi: string | null; cernes: Set<string>; sombre: boolean }) {
  void sombre; // les couleurs du thème sont lues au rendu : changer de mode redessine
  return <>{places.map((p, i) => {
    const g = p.groupe, fond = couleurGroupe(g), actif = choisi === g;
    return (
      <View key={i} style={[{
        position: "absolute", width: point, height: point, backgroundColor: fond,
        opacity: choisi && !actif ? ETAT.retrait : 1,
        ...(cernes.has(g) ? { borderWidth: 1.25, borderColor: couleurs.encre } : faible(fond) ? { borderWidth: 1, borderColor: couleurs.sourd } : { borderWidth: 0.75, borderColor: bordureGroupe(fond) }),
        shadowColor: OMBRE.shadowColor, shadowOpacity: choisi && !actif ? 0 : 0.35, shadowRadius: 1.5, shadowOffset: { width: 0, height: 1 },
        ...forme(rangs.indexOf(g), point, actif ? 1.35 : 1), zIndex: actif ? 2 : 1,
        left: rayon + p.x * (rayon - point / 2) - point / 2, top: rayon - p.y * (rayon - point / 2) - point / 2,
      }, REFLET_WEB]}>
        {REFLET_WEB ? null : <View style={{ position: "absolute", top: point * 0.14, left: point * 0.18, width: point * 0.34, height: point * 0.34,
          borderRadius: point * 0.17, backgroundColor: REFLET_AVATAR.clair }} />}
      </View>
    );
  })}</>;
});
/* Sous 3:1 sur la carte (WCAG 1.4.11) : un trait gris dessine le point. */
const faible = (fond: string) => rapportContraste(fond, couleurs.carte) < 3;

/* Largeur sur hauteur du dessin : un demi-cercle, plus un siège (0,032 rayon). Tient la place avant toute mesure. */
const PROPORTION = 2 / 1.032;

/* Pendant la lecture : la place de la carte est déjà tenue, pour que la page ne saute pas quand elle arrive. Douze
   groupes, comme aujourd'hui ; si leur nombre change, l'écart est d'une ligne. */
function Attente({ largeurMax, bureau }: { largeurMax: number; bureau: boolean }) {
  return (
    <View testID="hemicycle-attente" style={s.carte} accessible accessibilityRole="progressbar" accessibilityLabel="Composition de l'Assemblée : chargement en cours">
      <Squelette hauteur={18} />
      <View style={{ width: "100%", maxWidth: largeurMax, alignSelf: "center", aspectRatio: PROPORTION, borderRadius: RAYON.bloc, backgroundColor: couleurs.voile }} />
      <View style={{ height: Math.ceil(12 / (bureau ? 3 : 2)) * (CIBLE + PAS) - PAS }} />
      <View style={{ height: 60 + PAS * 4 + CIBLE + PAS * 2 }} />
    </View>
  );
}

/* « siVide » (refonte desktop, 03/12/2026) : ce qui s'affiche quand la table des groupes manque, au lieu de rien. */
/* « largeurMax » (porteur, 08/12/2026 : « réduis l'hémicycle de moitié, il écrase tout ») : 320 px sur ordinateur, 640 ailleurs. */
/* 16/12/2026 (porteur : « Sénat et Assemblée pas de la même taille ») : UNE largeur pour les deux hémicycles sur
   ordinateur, lue par scrutins.tsx (Assemblée) et senat.tsx (Sénat). */
export const LARGEUR_HEMICYCLE_BUREAU = 320;
export const Hemicycle = memo(function Hemicycle({ siVide = null, largeurMax = 640 }: { siVide?: ReactNode; largeurMax?: number } = {}) {
  const { bureau } = useBureau();
  const { mode } = useTheme();
  const fichier = useFichierGroupes();
  const plan = usePlanHemicycle();
  const [largeur, setLargeur] = useState(0);
  /* 07/11/2026 (maquette Stitch) : toucher un groupe l'éclaire, les autres passent à 20 %.
     Le geste de navigation devient le lien « Voir les N députés » du groupe choisi. */
  const [choisi, setChoisi] = useState<string | null>(null);
  const apparition = useApparition();
  /* Les sièges du plan réel, s'il est publié : [{ x, y, groupe }]. */
  const reels = useMemo(() => (fichier && plan ? siegesDuPlan(plan, (ref: string) => groupeDe(ref, fichier.groupes), GROUPE_INCONNU) : []),
    [fichier, plan]);
  const vraiPlan = reels.length > 0;
  /* V10.1 P0-1 (15/12/2026) : l'effectif vient TOUJOURS du fichier officiel des groupes ; le plan ne fait que placer
     les points et donner l'ordre de la salle. Avant : la légende comptait les sièges du plan (573, EPR 88) quand le
     fichier en compte 574 (EPR 89), et la page montrait deux effectifs pour le même groupe. */
  const salle = useMemo(() => {
    if (!fichier) return { parts: [] as Part[], total: 0, places: 0, horsPlan: 0 };
    const t = fichier.groupes;
    const officiel = compositionGroupes(Object.keys(t).map(ref => groupeDe(ref, t)), GROUPE_INCONNU) as Part[];
    return effectifsDansLaSalle(vraiPlan ? reels : [], officiel, GROUPE_INCONNU) as { parts: Part[]; total: number; places: number; horsPlan: number };
  }, [fichier, vraiPlan, reels]);
  const parts = salle.parts;
  const total = salle.total;
  const arc = useMemo(() => (vraiPlan ? [] : siegesHemicycle(total, 12, 0.35)), [total, vraiPlan]);
  /* Deux couleurs trop proches (DEM/EPR, LIOT/Inconnu…) : le second groupe est cerné de la couleur
     du texte (blanc en sombre, encre en clair), sans toucher à la palette (invariant 7). */
  const cernes: Set<string> = useMemo(() => groupesACerner(parts.map(p => p.groupe), couleurGroupe), [parts]);
  const rangs = useMemo(() => parts.map(p => p.groupe), [parts]);
  /* Le vrai plan porte son groupe sur chaque siège ; l'arc, lui, range les groupes dans l'ordre affiché. */
  const places: Place[] = useMemo(() => {
    if (vraiPlan) return reels as Place[];
    const siegeDe = parts.flatMap(p => Array(p.sieges).fill(p.groupe) as string[]);
    return arc.map((p: { x: number; y: number }, i: number) => ({ ...p, groupe: siegeDe[i] }));
  }, [vraiPlan, reels, arc, parts]);
  /* Tant qu'un des deux fichiers se lit, on ne dessine pas : l'arc provisoire était refait aussitôt, dans un autre ordre. */
  if (fichier === undefined || (fichier && plan === undefined)) return <Attente largeurMax={largeurMax} bureau={bureau} />;
  if (!fichier || !total) return <>{siVide}</>;

  const rayon = largeur / 2;
  const point = Math.max(3, rayon * (vraiPlan ? 0.032 : 0.04));
  const ordre = vraiPlan ? "de la gauche vers la droite de l'hémicycle, vue du perchoir" : "dans l'ordre alphabétique";
  const phrase = `${total} députés, par groupe, ${ordre} : `
    + parts.map(p => `${p.groupe === GROUPE_INCONNU ? "groupe non publié" : p.groupe}, ${p.sieges}`).join(" ; ") + ".";

  return (
    <View style={[s.carte, bureau && mode === "clair" && { borderWidth: 1, borderColor: couleurs.trait }]}>
      <Text style={TYPO.etiquette} {...niveauTitre(2)}>La composition de l'Assemblée</Text>
      {/* Refonte desktop (porteur, 03/12/2026) : le dessin plafonne à 640 px, centré, et ne déborde jamais (aucun
         défilement horizontal) ; la légende passe sur 3 colonnes sur ordinateur. */}
      <View role="img" testID="hemicycle-dessin" onLayout={e => setLargeur(e.nativeEvent.layout.width)} accessible accessibilityLabel={phrase}
        style={{ width: "100%", maxWidth: largeurMax, alignSelf: "center", overflow: "hidden", ...(largeur ? { height: rayon + point } : { aspectRatio: PROPORTION }) }}>
        {largeur ? (
          <Animated.View style={{ width: "100%", height: rayon + point, opacity: apparition,
            transform: [{ scale: apparition.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }}>
            <Sieges places={places} rayon={rayon} point={point} choisi={choisi} cernes={cernes} rangs={rangs} sombre={mode === "sombre"} />
          </Animated.View>
        ) : null}
      </View>
      <RepliTelephone titre={`Les ${parts.length} groupes`}>
      <View style={s.legende}>
        {parts.map((p, i) => (
          <Pressable key={p.groupe} onPress={() => setChoisi(c => (c === p.groupe ? null : p.groupe))} accessibilityRole="button"
            accessibilityState={{ selected: choisi === p.groupe }} aria-pressed={choisi === p.groupe}
            accessibilityLabel={`${p.groupe === GROUPE_INCONNU ? "Groupe non publié" : p.groupe}, ${p.sieges} députés. ${choisi === p.groupe ? "Retirer la mise en évidence" : "Mettre en évidence"}`}
            style={({ pressed }) => [s.item, bureau && { width: "31%" }, { opacity: pressed ? ETAT.enfonce : choisi && choisi !== p.groupe ? ETAT.attenue : 1 }]}>
            <View style={[s.pastille, { backgroundColor: couleurGroupe(p.groupe), opacity: choisi && choisi !== p.groupe ? ETAT.retrait : 1 }, forme(i, 12), cernes.has(p.groupe) ? { borderWidth: 2, borderColor: couleurs.encre } : null]} />
            <Text style={[TYPO.corps, choisi === p.groupe ? { fontFamily: POLICE.titre } : null]}>{p.groupe === GROUPE_INCONNU ? "Non publié" : p.groupe}</Text>
            <Text style={TYPO.donnee}>{p.sieges}</Text>
          </Pressable>
        ))}
      </View>
      <TableauGroupes qui="Députés" lignes={parts.map(p => ({ cle: p.groupe, nom: p.groupe === GROUPE_INCONNU ? "Non publié" : p.groupe, sieges: p.sieges }))} />
      {choisi ? (
        <Pressable onPress={() => router.push({ pathname: "/groupe", params: { g: choisi } })} accessibilityRole="link"
          accessibilityLabel={`Voir la liste des députés du groupe ${choisi === GROUPE_INCONNU ? "non publié" : choisi}`}
          style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
          <Text style={[TYPO.corps, { fontFamily: POLICE.titre }]}>
            Voir les {parts.find(x => x.groupe === choisi)?.sieges ?? ""} députés {choisi === GROUPE_INCONNU ? "sans groupe publié" : choisi} ›
          </Text>
        </Pressable>
      ) : null}
      {/* 25/12/2026 (porteur) : la liste entière en un geste, sans passer par un groupe. Même lien au Sénat. */}
      <LienFleche testID="tous-les-deputes" icone="list-outline" texte="Tous les députés" onPress={() => router.push({ pathname: "/elus", params: { f: "deputes" } })} />
      </RepliTelephone>
      {/* D'où vient la place de chaque point : le lecteur ne doit jamais avoir a le deviner (invariant 4). */}
      <Text style={TYPO.micro} testID="hemicycle-ordre">
        {vraiPlan
          ? (salle.horsPlan > 0
            ? `${total} députés. ${salle.places} sont dessinés à leur place réelle dans la salle, d'après le plan publié par l'Assemblée nationale ; ${salle.horsPlan} n'${salle.horsPlan > 1 ? "y figurent" : "y figure"} pas encore.`
            : `${total} députés à leur place réelle dans la salle, d'après le plan publié par l'Assemblée nationale.`)
          : `${total} députés. Disposition indicative, groupes par ordre alphabétique : ce n'est pas le plan de la salle.`}
      </Text>
      {/* Deux faits, deux sources : le groupe de chaque député, et sa place dans la salle. Chacune se lit. */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: PAS * 4 }}>
        <PastilleSource nom={vraiPlan ? "Source des groupes" : "Source"}
          source={{ producteur: fichier.source.producteur, licence: fichier.source.licence, url: fichier.source.url, releve: fichier.genere_le }} />
        {vraiPlan && plan ? (
          <PastilleSource nom="Source du plan"
            source={{ producteur: plan.source.producteur, licence: plan.source.licence, url: plan.source.url, releve: plan.genere_le }} />
        ) : null}
      </View>
    </View>
  );
});

const s = feuille(() => StyleSheet.create({
  carte: { backgroundColor: couleurs.carte, borderRadius: RAYON.carte, padding: PAS * 6, gap: PAS * 4 },
  legende: { flexDirection: "row", flexWrap: "wrap", rowGap: PAS, justifyContent: "space-between" },
  item: { flexDirection: "row", alignItems: "center", gap: PAS * 2, minHeight: CIBLE, width: "48%" },
  pastille: { width: 12, height: 12, borderRadius: 6 },
}));
