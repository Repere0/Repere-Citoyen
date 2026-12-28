/* LE SÉNAT (13/11/2026, décision du porteur : « l'onglet L'Assemblée devient Le Parlement »).
 *
 * Données : data/senateurs.json, produit par scripts/collecte-senat.mjs depuis api-senat, avec sa source,
 * sa LICENCE RELEVÉE à la collecte et sa date. Absent ou illisible : une phrase vraie et un lien, jamais
 * une forme vide ni des sièges inventés (invariant 5).
 *
 * Ce que l'écran montre : la composition en sièges, la liste des sénateurs, leur groupe, leur commission
 * permanente et le lien vers leur fiche officielle. Rien d'autre : aucune présence, aucune absence, aucun
 * patrimoine (invariant 8).
 *
 * ORDRE : alphabétique du sigle, « sans groupe » au bout — jamais par taille (invariant 3). Contrairement
 * à l'Assemblée, le plan réel de la salle n'est pas publié par le Sénat sous une forme lisible : l'arc est
 * donc une disposition indicative, et l'écran l'écrit.
 *
 * COULEURS : celles des familles politiques déjà dans palette.ts (COULEURS_GROUPES_SENAT), pour
 * reconnaître un groupe seulement (invariant 7). Aucune teinte nouvelle.
 *
 * PHOTOS : jamais celles du Sénat (D27, ADR 0004). Dans cette liste, des initiales : demander 348 vignettes pour une
 * liste ferait lire jusqu'à plusieurs mégaoctets. La photo Wikimedia Commons sous licence libre, avec son crédit,
 * est sur la fiche du sénateur, où elle est demandée seule (16/12/2026).
 *
 * FICHE (16/12/2026, chantier Sénat) : toucher une carte ouvre la fiche du sénateur dans Repère (/senateur) ; le
 * bouton de droite garde le lien vers la fiche officielle sur senat.fr. Deux commandes sœurs, jamais imbriquées. */
import { RepliTelephone } from "./volet";
import { LienFleche } from "./liens-premium";
import { useBureau } from "../lib/bureau";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Colonnes, Panneau } from "./bureau/panneaux";
import { LARGEUR_HEMICYCLE_BUREAU } from "./hemicycle";
import { forme, TableauGroupes } from "./marque-groupe";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { siegesHemicycle } from "@repere/core";
import { lireSenateurs, type FichierSenat, type Senateur } from "../lib/senateurs";
import { COULEURS_GROUPES_SENAT, NEUTRES_PAR_MODE, rapportContraste } from "../lib/palette";
import { CIBLE, ETAT, couleurs, feuille, OMBRE, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { PastilleSource } from "./source";
import { ReleveAncien } from "./releve-ancien";
import { useApparition } from "./mouvement";
import { Animated } from "react-native";
import { niveauTitre } from "./titre";
import { enfonce } from "./mouvement";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { de } from "@repere/core";
import { router } from "expo-router";

export const SANS_GROUPE = "Non inscrit ou sans groupe publié";

const PAS_LISTE = 30;
export function couleurGroupeSenat(sigle: string): string {
  return COULEURS_GROUPES_SENAT[sigle] || NEUTRES_PAR_MODE.clair.sourd;
}


const initiales = (s: Senateur) => ((s.prenom || " ")[0] + (s.nom || " ")[0]).toUpperCase();

/* `panneaux` (ordinateur, 16/12/2026) : la composition dans le panneau de gauche, sous `tete`, la liste à droite ; la
   légende filtre toujours la liste (un seul état). Sans `panneaux` : une colonne, comme avant. */
export function PanneauSenat({ panneaux = false, tete = null }: { panneaux?: boolean; tete?: ReactNode } = {}) {
  const { bureau } = useBureau();
  const [f, setF] = useState<FichierSenat | null | undefined>(undefined);
  const [choisi, setChoisi] = useState<string | null>(null);
  const [largeur, setLargeur] = useState(0);
  /* 27/12/2026 (porteur, « réduire le scrolling ») : au téléphone, dix sénateurs puis la suite d'un geste ; les 348 d'un coup faisaient 55 000 px. */
  const [max, setMax] = useState(10);
  useEffect(() => { setMax(10); }, [choisi]);
  const apparition = useApparition();
  useEffect(() => {
    let vivant = true;
    lireSenateurs().then(x => { if (vivant) setF(x); });
    return () => { vivant = false; };
  }, []);

  const groupes = f ? f.groupes : [];
  const total = groupes.reduce((a, g) => a + g.sieges, 0);
  const arc = useMemo(() => siegesHemicycle(total, 10, 0.35), [total]);
  const liste = useMemo(() => (f ? f.senateurs.filter(s => !choisi || (s.groupe || SANS_GROUPE) === choisi) : []), [f, choisi]);

  if (f === undefined) return <Text style={TYPO.note}>Lecture de la liste des sénateurs…</Text>;
  /* Doctrine du vide : une phrase vraie, et où aller. */
  if (f === null || !total) return (
    <View style={s.carte}>
      <Text style={TYPO.corps}>Repère ne publie pas encore la liste des sénateurs : la dernière collecte n'a rien rapporté de lisible. Elle est reprise chaque matin.</Text>
      <Text style={TYPO.note}>La liste officielle est publiée par le Sénat, sur senat.fr.</Text>
    </View>
  );

  const rayon = largeur / 2;
  const point = Math.max(3, rayon * 0.042);
  const siegeDe = groupes.flatMap(g => Array(g.sieges).fill(g.sigle) as string[]);
  const rangs = groupes.map(g => g.sigle);
  const faible = (fond: string) => rapportContraste(fond, couleurs.carte) < 3;
  const phrase = `${total} sénateurs, par groupe, dans l'ordre alphabétique du sigle : `
    + groupes.map(g => `${g.sigle}, ${g.sieges}`).join(" ; ") + ".";

  const composition = (
      <View style={s.carte}>
        <Text style={TYPO.etiquette} {...niveauTitre(2)}>La composition du Sénat</Text>
        {/* Refonte desktop (porteur, 03/12/2026) : le dessin plafonne à 640 px, centré, et ne déborde jamais (aucun
           défilement horizontal) ; la légende passe sur 3 colonnes sur ordinateur. */}
        <View role="img" testID="hemicycle-dessin" onLayout={e => setLargeur(e.nativeEvent.layout.width)} accessible accessibilityLabel={phrase}
          style={{ width: "100%", maxWidth: bureau ? LARGEUR_HEMICYCLE_BUREAU : 640, alignSelf: "center", overflow: "hidden", height: rayon + point }}>
          {largeur ? (
            <Animated.View style={{ width: "100%", height: rayon + point, opacity: apparition }}>
              {arc.map((p: { x: number; y: number }, i: number) => {
                const g = siegeDe[i], fond = couleurGroupeSenat(g), actif = choisi === g;
                return (
                  <View key={i} testID="siege-senat" style={{
                    position: "absolute", width: point, height: point, backgroundColor: fond,
                    opacity: choisi && !actif ? ETAT.retrait : 1,
                    borderWidth: faible(fond) ? 1 : 0.75, borderColor: faible(fond) ? couleurs.sourd : couleurs.trait,
                    shadowColor: OMBRE.shadowColor, shadowOpacity: 0.3, shadowRadius: 1.5, shadowOffset: { width: 0, height: 1 },
                    ...forme(rangs.indexOf(g), point, actif ? 1.35 : 1), zIndex: actif ? 2 : 1,
                    left: rayon + p.x * (rayon - point / 2) - point / 2, top: rayon - p.y * (rayon - point / 2) - point / 2,
                  }} />
                );
              })}
            </Animated.View>
          ) : null}
        </View>
        <RepliTelephone titre={`Les ${groupes.length} groupes`}>
        <View style={s.legende}>
          {groupes.map((g, i) => (
            <Pressable key={g.sigle} onPress={() => setChoisi(c => (c === g.sigle ? null : g.sigle))} accessibilityRole="button"
              accessibilityState={{ selected: choisi === g.sigle }} aria-pressed={choisi === g.sigle}
              accessibilityLabel={`${g.libelle || g.sigle}, ${g.sieges} sénateurs. ${choisi === g.sigle ? "Montrer tous les sénateurs" : "Ne montrer que ce groupe"}`}
              style={({ pressed }) => [s.item, bureau && { width: "31%" }, { opacity: pressed ? ETAT.enfonce : choisi && choisi !== g.sigle ? ETAT.attenue : 1 }]}>
              <View style={[s.pastille, { backgroundColor: couleurGroupeSenat(g.sigle), opacity: choisi && choisi !== g.sigle ? ETAT.retrait : 1 }, forme(i, 12)]} />
              <Text style={[TYPO.corps, { flexShrink: 1 }, choisi === g.sigle ? { fontFamily: POLICE.titre } : null]} numberOfLines={2}>{g.sigle}</Text>
              <Text style={TYPO.donnee}>{g.sieges}</Text>
            </Pressable>
          ))}
        </View>
        <TableauGroupes qui="Sénateurs" lignes={groupes.map(g => ({ cle: g.sigle, nom: g.libelle ? `${g.libelle} (${g.sigle})` : g.sigle, sieges: g.sieges }))} />
        <LienFleche testID="tous-les-senateurs" icone="list-outline" texte="Tous les sénateurs" onPress={() => router.push({ pathname: "/elus", params: { f: "senateurs" } })} />
        </RepliTelephone>
        <Text style={TYPO.micro} testID="senat-ordre">
          {total} sénateurs. Disposition indicative, groupes par ordre alphabétique du sigle : ce n'est pas le plan de la salle.
        </Text>
        <ReleveAncien quoi="Liste des sénateurs" date={f.genere_le} />
        <PastilleSource source={{ producteur: f.source.producteur, licence: f.source.licence, url: f.source.url, releve: f.genere_le }} />
      </View>
  );
  const listeRendue = (
    <>
      <Pressable onPress={() => router.push("/senat-travaux")} accessibilityRole="link" testID="vers-travaux-senat"
        style={({ pressed }) => [s.fiche, { justifyContent: "space-between" }, enfonce(pressed)]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 3, flex: 1 }}>
          <Ionicons name="business-outline" size={20} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
          <View style={{ flex: 1 }}>
            <Text style={[TYPO.corps, { fontFamily: POLICE.titre }]}>Les travaux du Sénat</Text>
            <Text style={TYPO.note}>Textes, rapports, questions, séances et réunions, d'après les données ouvertes du Sénat</Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
      </Pressable>
      <Text style={TYPO.etiquette} {...niveauTitre(2)}>
        {choisi ? `Les ${liste.length} sénateurs ${choisi}` : `Les ${liste.length} sénateurs`}
      </Text>
      {(bureau ? liste : liste.slice(0, max)).map(x => (
        <View key={x.id} style={s.fiche} testID="carte-senateur">
          <Pressable onPress={() => router.push({ pathname: "/senateur", params: { m: x.id } })} accessibilityRole="link"
            accessibilityLabel={`${x.prenom} ${x.nom}, ${[x.groupeLibelle || x.groupe || SANS_GROUPE, x.commission].filter(Boolean).join(", ")}. Ouvrir sa fiche`}
            testID="ouvrir-senateur"
            style={({ pressed }) => ({ flex: 1, flexDirection: "row", alignItems: "center", gap: PAS * 3, minHeight: CIBLE, ...enfonce(pressed) })}>
            {/* Des initiales dans la liste ; la photo libre est sur la fiche (voir l'en-tête). */}
            <View style={[s.avatar, { borderColor: couleurGroupeSenat(x.groupe || SANS_GROUPE) }]} accessible={false} importantForAccessibility="no">
              <Text style={s.initiales}>{initiales(x)}</Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[TYPO.corps, { fontFamily: POLICE.titre }]}>{x.prenom} {x.nom}</Text>
              <Text style={TYPO.note}>
                {[x.groupeLibelle || x.groupe || SANS_GROUPE, x.commission].filter(Boolean).join(" · ")}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
          </Pressable>
          {x.fiche ? (
            <Pressable onPress={() => { ouvrirLien(x.fiche); }}
              accessibilityRole="link" accessibilityLabel={`Fiche officielle ${de(x.prenom)} ${x.nom} sur senat.fr (nouvel onglet)`}
              style={({ pressed }) => ({ minHeight: CIBLE, minWidth: CIBLE, alignItems: "center", justifyContent: "center", ...enfonce(pressed) })}>
              <Ionicons name="open-outline" size={18} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
            </Pressable>
          ) : null}
        </View>
      ))}
      {!bureau && liste.length > max ? <LienFleche role="button" testID="senateurs-suite" texte={`Voir ${Math.min(PAS_LISTE, liste.length - max)} sénateurs de plus`} onPress={() => setMax(m => m + PAS_LISTE)} /> : null}
    </>
  );
  if (panneaux) return (
    <Colonnes parts={[6, 4]} testID="colonnes-senat">
      <Panneau nu testID="panneau-hemicycle"><View style={{ gap: PAS * 4 }}>{tete}{composition}</View></Panneau>
      <Panneau testID="panneau-senateurs"><View style={{ gap: PAS * 3 }}>{listeRendue}</View></Panneau>
    </Colonnes>
  );
  return (
    <View style={{ gap: PAS * 4 }}>
      {tete}
      {composition}
      {listeRendue}
    </View>
  );
}

const s = feuille(() => StyleSheet.create({
  carte: { backgroundColor: couleurs.carte, borderRadius: RAYON.carte, padding: PAS * 6, gap: PAS * 4 },
  legende: { flexDirection: "row", flexWrap: "wrap", rowGap: PAS, justifyContent: "space-between" },
  item: { flexDirection: "row", alignItems: "center", gap: PAS * 2, minHeight: CIBLE, width: "48%" },
  pastille: { width: 12, height: 12, borderRadius: 6 },
  fiche: { flexDirection: "row", alignItems: "center", gap: PAS * 3, backgroundColor: couleurs.carte, borderRadius: RAYON.bloc, padding: PAS * 3, minHeight: CIBLE + 12 },
  avatar: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, alignItems: "center", justifyContent: "center", backgroundColor: couleurs.voile },
  initiales: { fontFamily: POLICE.texteGras, fontSize: 16, color: couleurs.encre },
}));
