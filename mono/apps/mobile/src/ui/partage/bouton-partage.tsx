/* LE PARTAGE D'UNE CARTE (hotfix partage V1.2, porteur, 03/12/2026).
 *
 * Un bouton « Partager » par écran ; il ouvre une feuille : l'aperçu de la carte, puis une rangée d'icônes
 * (Instagram, TikTok, Snapchat, X, WhatsApp, Autres, ui/partage/reseaux.ts).
 *
 * La carte capturée reste hors écran, à sa taille réelle (360 x 640) : l'aperçu en est une copie réduite, qui ne
 * se capture jamais. Le lien est celui de la page ouverte, la commune après le « # » (23/11/2026). Le résultat est
 * dit à l'écran : jamais un clic muet. */
import Ionicons from "@expo/vector-icons/Ionicons";
import { defautsDeCarte, liensDePartage } from "@repere/core";
import { useMemo, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from "react";
import { Modal, Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { usePathname } from "expo-router";
import { couleurs, CIBLE, PAS, POLICE, RAYON, TYPO } from "../../lib/theme";
import { VOILE_MODAL } from "../../lib/palette";
import { MARQUE_DEFILEMENT } from "../../lib/defilement-ios";
import { useSelection } from "../../lib/selection";
import { useCommuneChoisie } from "../../lib/useCommune";
import { slugDe } from "../../lib/adresse-web";
import { lienPublic } from "../../lib/adresse-publique";
import { ouvrirLien } from "../../lib/ouvrir-lien";
import { HAUTEUR_CARTE, LARGEUR_CARTE } from "./carte-story";
import { RESEAUX } from "./reseaux";
import { usePartageStory } from "./use-partage-story";
import { enfonce } from "../mouvement";

type Rendu = (ref: RefObject<ComponentRef<typeof View> | null>) => ReactNode;

export type ControleCarte = Parameters<typeof defautsDeCarte>[0];

export function PartagerCarte({ etiquette, rendu, controle, libelle = "Partager", icone = "share-outline", lien, enTete = false, paresseux = false }: {
  etiquette: string; rendu: Rendu;
  /* Ce que la carte écrit, contrôlé avant d'être proposé (porteur, 25/12/2026 ; règles : @repere/core, cartes.js). */
  controle: ControleCarte;
  libelle?: string;
  icone?: keyof typeof Ionicons.glyphMap;
  /* Le lien qui accompagne l'image ; par défaut, la page ouverte. */
  lien?: string;
  /* Une icône seule, dans l'en-tête de l'écran (Finances) : n'ajoute aucune hauteur à la page. */
  enTete?: boolean;
  /* 26/12/2026 : dans une longue liste (le dictionnaire), la carte ne se dessine qu'à l'ouverture de la feuille. */
  paresseux?: boolean;
}) {
  const chemin = usePathname();
  const { choix } = useSelection();
  const adresse = lien ?? lienPublic(chemin, slugDe(choix ? choix.insee : null));
  const { carte, partager, message, enCours } = usePartageStory(adresse);
  const [ouverte, setOuverte] = useState(false);
  /* Sur ordinateur (barre latérale, 1024 px et plus), la feuille est une fenêtre centrée ; sur téléphone, elle monte du bas. */
  const { width } = useWindowDimensions();
  const centree = width >= 1024;
  const { r } = useCommuneChoisie();
  const noms = useMemo(() => (r.pret ? [r.d.fiche?.maire?.nom, ...Object.values(((r.deputes as { deputes?: Record<string, { prenom: string; nom: string }> } | null)?.deputes) || {}).map(d => `${d.prenom} ${d.nom}`)] : []), [r]);
  if (defautsDeCarte(controle, noms).length) return null;
  const feuille = <Feuille rendu={rendu} lien={adresse} partager={partager} message={message} enCours={enCours} />;
  return (
    <>
          {enTete ? (
            <Pressable onPress={() => setOuverte(true)} accessibilityRole="button" accessibilityLabel={etiquette}
              style={({ pressed }) => ({ minHeight: CIBLE, minWidth: CIBLE, alignItems: "center", justifyContent: "center", paddingHorizontal: 8, ...enfonce(pressed) })}>
              <Ionicons name="share-outline" size={24} color={couleurs.lien} accessible={false} importantForAccessibility="no" />
            </Pressable>
          ) : (
          <Pressable onPress={() => setOuverte(true)} accessibilityRole="button" accessibilityLabel={etiquette}
            style={({ pressed }) => ({ minHeight: CIBLE, borderRadius: RAYON.bloc, borderWidth: 1, borderColor: couleurs.trait,
              backgroundColor: couleurs.carte, alignItems: "center", justifyContent: "center", paddingHorizontal: PAS * 4, ...enfonce(pressed) })}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2 }}>
              <Ionicons name={icone} size={18} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
              <Text style={{ color: couleurs.encre, fontWeight: "500" }}>{libelle}</Text>
            </View>
          </Pressable>
          )}
          <Modal aria-label="Partager" visible={ouverte} transparent animationType="fade" onRequestClose={() => setOuverte(false)}>
            <Pressable onPress={() => setOuverte(false)} accessibilityLabel="Fermer le partage" accessibilityRole="button"
              style={({ pressed }) => ({ flex: 1, backgroundColor: VOILE_MODAL, justifyContent: centree ? "center" : "flex-end", alignItems: "center", opacity: pressed ? 0.96 : 1 /* voile de fond */ })}>
              {/* Le panneau garde le toucher (répondeur) : seul le fond ferme. */}
              <View onStartShouldSetResponder={() => true} style={{ width: "100%", maxWidth: 460, maxHeight: "94%", backgroundColor: couleurs.sol,
                borderTopLeftRadius: RAYON.bloc, borderTopRightRadius: RAYON.bloc, ...(centree ? { borderRadius: RAYON.bloc } : null), overflow: "hidden" }}>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: PAS * 4, paddingTop: PAS * 3 }}>
                  <Text style={TYPO.reponse}>Partager</Text>
                  <Pressable onPress={() => setOuverte(false)} accessibilityRole="button" accessibilityLabel="Fermer"
                    style={({ pressed }) => ({ minHeight: CIBLE, minWidth: CIBLE, alignItems: "center", justifyContent: "center", ...enfonce(pressed) })}>
                    <Ionicons name="close" size={24} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
                  </Pressable>
                </View>
                <ScrollView {...MARQUE_DEFILEMENT} contentContainerStyle={{ padding: PAS * 4, paddingTop: 0 }}>{feuille}</ScrollView>
              </View>
            </Pressable>
          </Modal>
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        style={{ position: "absolute", left: -10000, bottom: 0 /* 27/12/2026 : ancrée en haut, la carte cachée (640 px) ajoutait jusqu'à 250 px de vide au bas de la page */ }}>
        {paresseux && !ouverte ? null : rendu(carte)}
      </View>
    </>
  );
}

/* L'aperçu réduit de la carte, puis la rangée d'icônes et la phrase de résultat. */
function Feuille({ rendu, lien, partager, message, enCours }: {
  rendu: Rendu; lien: string; partager: (pour?: string) => Promise<void>; message: string; enCours: boolean;
}) {
  const { width, height } = useWindowDimensions();
  const apercu = useRef<ComponentRef<typeof View>>(null);
  /* L'aperçu tient dans l'écran : la moitié de la hauteur au plus, 280 px de large au plus. */
  const largeur = Math.min(280, width - PAS * 16, (height * 0.5) * LARGEUR_CARTE / HAUTEUR_CARTE);
  const echelle = largeur / LARGEUR_CARTE;
  /* X et WhatsApp : l'adresse seule (porteur, 25/12/2026). */
  const liens = Object.fromEntries((liensDePartage(lien) as { reseau: string; url: string }[]).map(x => [x.reseau, x.url]));
  return (
    <View testID="feuille-partage" style={{ gap: PAS * 5, alignItems: "center" }}>
      <View role="img" accessible accessibilityLabel="Aperçu de la carte" style={{ width: largeur, height: largeur * HAUTEUR_CARTE / LARGEUR_CARTE, borderRadius: 16, overflow: "hidden" }}>
        <View style={{ position: "absolute", width: LARGEUR_CARTE, height: HAUTEUR_CARTE,
          left: (largeur - LARGEUR_CARTE) / 2, top: (largeur * HAUTEUR_CARTE / LARGEUR_CARTE - HAUTEUR_CARTE) / 2, transform: [{ scale: echelle }] }}>
          {rendu(apercu)}
        </View>
      </View>
      {/* Trois par rangée sur un téléphone (deux rangées égales), six d'une traite au-delà de 480 px. */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", columnGap: PAS * 2, rowGap: PAS * 3, maxWidth: width >= 480 ? 6 * 64 + 5 * PAS * 2 : 3 * 64 + 2 * PAS * 2 }}>
        {RESEAUX.map(r => (
          <Pressable key={r.cle} testID={`reseau-${r.cle}`}
            onPress={() => (r.mode === "lien" ? ouvrirLien(liens[r.nom]) : partager(r.mode === "story" ? r.nom : undefined))}
            accessibilityRole={r.mode === "lien" ? "link" : "button"}
            accessibilityLabel={r.mode === "natif" ? "Partager avec une autre application" : `Partager sur ${r.nom}`}
            disabled={enCours && r.mode !== "lien"} accessibilityState={{ disabled: enCours && r.mode !== "lien", busy: enCours && r.mode !== "lien" }}
            aria-disabled={enCours && r.mode !== "lien"} aria-busy={enCours && r.mode !== "lien"}
            style={({ pressed }) => ({ width: 64, alignItems: "center", gap: PAS * 1, borderRadius: RAYON.bloc - 4, paddingVertical: PAS, ...enfonce(pressed), ...(enCours && r.mode !== "lien" ? { opacity: 0.38 } : {}) })}>
            <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: couleurs.voile, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name={r.icone} size={24} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
            </View>
            <Text numberOfLines={1} style={[TYPO.micro, { color: couleurs.encre, fontFamily: POLICE.texteMoyen, fontSize: 12, lineHeight: 16 }]}>{r.nom}</Text>
          </Pressable>
        ))}
      </View>
      {enCours ? <Text style={[TYPO.note, { textAlign: "center" }]} accessibilityLiveRegion="polite" testID="partage-en-cours">Préparation de l'image…</Text>
        : message ? <Text style={[TYPO.note, { textAlign: "center" }]} accessibilityLiveRegion="polite" testID="partage-resultat">{message}</Text> : null}
    </View>
  );
}
