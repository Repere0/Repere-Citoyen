/* LA NAVIGATION DE L'ORDINATEUR (porteur, 10/12/2026, 00 h 51 : « le mélange A + B + C »). Au-dessus de 1 024 px
 * (lib/bureau.ts), à la place de la barre d'onglets du téléphone. Le fichier garde son nom historique (barre latérale,
 * 25/11/2026) ; la barre latérale de 240 px a été remplacée par :
 *   A. une barre en haut, toujours visible : le logo, les destinations en pastilles, la recherche, les réglages ;
 *   B. le hub des cercles : un clic sur le logo ouvre les échelons en cercles concentriques, comme le logo, du plus
 *      proche (votre commune) au plus lointain (le pays) ; Échap ou un clic à côté le ferme ;
 *   C. Ctrl K (Cmd K) : la recherche globale, qui mène aussi aux pages (app/recherche.tsx).
 * L'entrée active est marquée par un fond neutre et aria-current, jamais par une couleur de vote ou de parti. Les
 * mouvements suivent le réglage « animations réduites » et la préférence du système (ui/mouvement.ts). */
import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { router, usePathname } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { CIBLE, ETAT, OMBRE, PAS, POLICE, RAYON, TYPO, couleurs } from "../../lib/theme";
import { TRANSITION } from "../../lib/bureau";
import { MARQUE_DEFILEMENT } from "../../lib/defilement-ios";
import { useTheme } from "../../lib/themeChoix";
import { Logo } from "../logo";
import { enfonce, useMouvementReduit } from "../mouvement";
import { PastilleDemo } from "../demo";
import { COURRIEL_AVIS, MODE_DEMO } from "../../lib/avis";

type Icone = keyof typeof Ionicons.glyphMap;
/* `texte` : le nom accessible (et celui des tests) ; `court` : le mot affiché dans la pastille. */
export const ENTREES: { chemin: string; texte: string; court: string; icone: Icone; actif?: (c: string) => boolean; params?: Record<string, string> }[] = [
  { chemin: "/", texte: "Accueil", court: "Accueil", icone: "home-outline", actif: c => c === "/" },
  { chemin: "/chez-vous", texte: "Ma commune", court: "Ma commune", icone: "location-outline" },
  /* 28/12/2026 (porteur) : « Budget », onglet du téléphone, prend la place d'« Explorer » (qui reste dans les échelons et la recherche).
     `detail` : sans lui, /finances renvoie l'ordinateur sur « Ma commune ». */
  { chemin: "/finances", texte: "Budget", court: "Budget", icone: "wallet-outline", params: { detail: "1" } },
  { chemin: "/qui-decide", texte: "Qui décide", court: "Qui décide", icone: "business-outline" },
  { chemin: "/scrutins", texte: "Le Parlement", court: "Parlement", icone: "megaphone-outline" },
  { chemin: "/a-venir", texte: "Calendrier", court: "Calendrier", icone: "calendar-outline" },
  { chemin: "/quiz", texte: "Quiz", court: "Quiz", icone: "school-outline" },
  { chemin: "/outils", texte: "Démarches", court: "Démarches", icone: "apps-outline" },
];
const BAS: { chemin: string; texte: string; icone: Icone }[] = [
  { chemin: "/reglages", texte: "Réglages", icone: "settings-outline" },
  { chemin: "/soutenir", texte: "Soutenir", icone: "heart-outline" },
  { chemin: "/manifeste", texte: "Manifeste", icone: "reader-outline" },
  { chemin: "/charte-de-refus", texte: "Nos refus", icone: "hand-left-outline" },
  { chemin: "/neutralite-2027", texte: "Neutralité 2027", icone: "shield-checkmark-outline" },
];
export const HAUTEUR_BARRE = 56; /* 64 au départ : l'accueil de 1 440 x 900 défilait de 20 px (bureau-web.mjs) */
const LARGE_NAV = 1440;

const estActif = (e: { chemin: string; actif?: (c: string) => boolean }, chemin: string) =>
  e.actif ? e.actif(chemin) : chemin === e.chemin || chemin.startsWith(e.chemin + "/");

function Pastille({ e, chemin, icones }: { e: (typeof ENTREES)[number]; chemin: string; icones: boolean }) {
  const actif = estActif(e, chemin);
  const reduit = useMouvementReduit();
  return (
    <Pressable onPress={() => router.navigate((e.params ? { pathname: e.chemin, params: e.params } : e.chemin) as never)} accessibilityRole="link" accessibilityLabel={e.texte}
      aria-current={actif ? "page" : undefined} testID={`barre-${e.chemin.replace(/\W/g, "") || "accueil"}`}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [{ minHeight: CIBLE - 8, flexDirection: "row", alignItems: "center", gap: PAS * 2,
        paddingHorizontal: icones ? PAS * 3 : PAS * 2, borderRadius: RAYON.pastille, borderWidth: 1,
        borderColor: actif ? couleurs.encre : "transparent" /* 27/12/2026 : seule la page ouverte a un contour  */,
        backgroundColor: actif || hovered ? couleurs.voile : "transparent",
        /* Micro-interaction : la pastille monte d'un pixel au survol ; rien si mouvement réduit (profil ou système). */
        transform: hovered && !pressed && !reduit ? [{ translateY: -1 }] : undefined }, TRANSITION, pressed && enfonce(true)]}>
      {icones ? <Ionicons name={e.icone} size={18} color={actif ? couleurs.accent : couleurs.sourd} accessible={false} importantForAccessibility="no" /> : null}
      <Text style={[TYPO.note, { fontSize: 14, color: actif ? couleurs.encre : couleurs.sourd, fontFamily: actif ? POLICE.section : POLICE.texteMoyen }]}>{e.court}</Text>
    </Pressable>
  );
}

/* D. LE MENU « OPTIONS » (porteur, 10/12/2026 : alléger la barre) : Réglages, Soutenir et la bascule du thème, à droite,
   derrière un seul bouton. Échap, un clic à côté ou un changement de page le ferment. */
function MenuOptions() {
  const { mode, setChoix } = useTheme();
  const chemin = usePathname();
  const [ouvert, setOuvert] = useState(false);
  useEffect(() => { setOuvert(false); }, [chemin]);
  useEffect(() => {
    if (!ouvert || Platform.OS !== "web" || typeof window === "undefined") return undefined;
    const echap = (e: KeyboardEvent) => { if (e.key === "Escape") setOuvert(false); };
    window.addEventListener("keydown", echap);
    return () => window.removeEventListener("keydown", echap);
  }, [ouvert]);
  const sombre = mode === "sombre";
  const items: { texte: string; icone: Icone; testID?: string; lien?: boolean; faire: () => void }[] = [
    ...BAS.map(e => ({ texte: e.texte, icone: e.icone, testID: `barre-${e.chemin.replace(/\W/g, "")}`, lien: true, faire: () => router.navigate(e.chemin as never) })),
    { texte: sombre ? "Passer en mode clair" : "Passer en mode sombre", icone: sombre ? "sunny-outline" : "moon-outline", faire: () => setChoix(sombre ? "clair" : "sombre") },
    /* 15/12/2026 (porteur, levier c) : en mode démo, l'avis quitte l'accueil pour ce menu. */
    ...(MODE_DEMO && COURRIEL_AVIS ? [{ texte: "Laisser un avis", icone: "chatbubble-ellipses-outline" as Icone, testID: "options-avis", lien: true, faire: () => router.push("/avis") }] : []),
  ];
  return (
    <View style={{ position: "relative" }}>
      <Pressable onPress={() => setOuvert(o => !o)} accessibilityRole="button" accessibilityLabel="Options" accessibilityState={{ expanded: ouvert }} aria-expanded={ouvert}
        aria-haspopup="menu" testID="barre-options"
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [{ minHeight: CIBLE - 8, flexDirection: "row", alignItems: "center", gap: PAS * 2, paddingHorizontal: PAS * 3,
          borderRadius: RAYON.pastille, borderWidth: 1, borderColor: couleurs.trait, backgroundColor: hovered || ouvert ? couleurs.voile : "transparent" }, TRANSITION, pressed && enfonce(true)]}>
        <Ionicons name="options-outline" size={18} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
        <Text style={[TYPO.note, { fontSize: 14, color: couleurs.encre, fontFamily: POLICE.texteMoyen }]}>Options</Text>
      </Pressable>
      {ouvert ? (<>
        <Pressable onPress={() => setOuvert(false)} accessibilityLabel="Fermer les options" testID="options-fond"
          style={({ pressed }) => [{ position: Platform.OS === "web" ? ("fixed" as never) : "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 40 }, pressed && enfonce(true)]} />
        <View testID="menu-options" role={Platform.OS === "web" ? "menu" : undefined} aria-label="Options"
          style={{ position: "absolute", top: CIBLE - 2, right: 0, zIndex: 50, minWidth: 280, padding: PAS * 2, gap: PAS, borderRadius: RAYON.bloc,
            borderWidth: 1, borderColor: couleurs.trait, backgroundColor: couleurs.carte, ...OMBRE }}>
          {items.map(x => (
            <Pressable key={x.texte} onPress={() => { setOuvert(false); x.faire(); }} accessibilityRole={x.lien ? "link" : "button"} accessibilityLabel={x.texte} testID={x.testID}
              role={Platform.OS === "web" ? "menuitem" : undefined}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [{ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 3, paddingHorizontal: PAS * 3,
                borderRadius: RAYON.bloc, backgroundColor: hovered ? couleurs.voile : "transparent" }, TRANSITION, pressed && enfonce(true)]}>
              <Ionicons name={x.icone} size={18} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
              <Text style={[TYPO.corps, { color: couleurs.encre }]}>{x.texte}</Text>
            </Pressable>
          ))}
        </View>
      </>) : null}
    </View>
  );
}

/* C. LA RECHERCHE GLOBALE : Ctrl K (Cmd K) depuis n'importe quel écran ; elle trouve aussi les pages. */
function Recherche({ compacte }: { compacte: boolean }) {
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return undefined;
    const touche = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k") { e.preventDefault(); router.navigate("/recherche"); }
    };
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, []);
  return (
    <Pressable testID="barre-recherche" onPress={() => router.navigate("/recherche")} accessibilityRole="button" accessibilityLabel="Rechercher (raccourci Ctrl K)"
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [{ minHeight: CIBLE - 8, flexDirection: "row", alignItems: "center", gap: PAS * 2, paddingHorizontal: PAS * 3,
        borderRadius: RAYON.pastille, borderWidth: 1, borderColor: couleurs.trait, backgroundColor: hovered ? couleurs.voile : couleurs.sol }, TRANSITION, pressed && enfonce(true)]}>
      <Ionicons name="search-outline" size={18} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
      {compacte ? null : <Text style={[TYPO.note, { fontSize: 14, color: couleurs.sourd, fontFamily: POLICE.texteMoyen }]}>Rechercher</Text>}
      <Text style={[TYPO.micro, { fontSize: 12, color: couleurs.sourd, borderWidth: 1, borderColor: couleurs.trait, borderRadius: 4, paddingHorizontal: PAS }]}>Ctrl K</Text>
    </Pressable>
  );
}

/* B. LE HUB DES CERCLES : les échelons, du plus proche au plus lointain, dessinés comme le logo. Un rond par échelon,
   chacun un lien ; le centre est votre commune. Aucune donnée, aucune couleur de parti : l'encre et le gris.
   27/12/2026 (porteur) : le trait du centre barrait « Explorer ». Les rayons se CALCULENT désormais : chaque anneau a la hauteur de son libellé
   plus une marge des deux côtés, et suit la taille de texte choisie. Les traits ont une épaisseur fixe et les libellés un calque à eux,
   au-dessus : ni le survol ni le focus ne peuvent recouvrir ou déplacer un texte. Ordre du document : du centre vers le bord. */
const ECHELONS: { chemin: string; texte: string; sous: string }[] = [
  { chemin: "/chez-vous", texte: "Votre commune", sous: "Ma commune" },
  { chemin: "/explorer", texte: "Les données", sous: "Explorer" },
  { chemin: "/qui-decide", texte: "Département et région", sous: "Qui décide" },
  { chemin: "/scrutins", texte: "Le pays", sous: "Le Parlement" },
];
const MARGE_ANNEAU = PAS * 4;
function Hub({ fermer }: { fermer: () => void }) {
  const reduit = useMouvementReduit();
  const v = useRef(new Animated.Value(reduit ? 1 : 0)).current;
  const premier = useRef<unknown>(null);
  const boite = useRef<unknown>(null);
  const { height } = useWindowDimensions();
  useEffect(() => {
    if (!reduit) Animated.timing(v, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    (premier.current as { focus?: () => void } | null)?.focus?.();
    if (Platform.OS !== "web" || typeof window === "undefined") return undefined;
    /* Échap ferme ; Tab reste dans le dialogue (aria-modal le promet au lecteur d'écran). */
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") { fermer(); return; }
      if (e.key !== "Tab") return;
      const l = [...((boite.current as HTMLElement | null)?.querySelectorAll<HTMLElement>("[data-hub]") ?? [])], k = l.indexOf(document.activeElement as HTMLElement);
      if (!l.length) return;
      if (k < 0 || (e.shiftKey ? k === 0 : k === l.length - 1)) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus(); }
    };
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [fermer, reduit, v]);
  const aller = (c: string) => { fermer(); router.navigate(c as never); };
  const libelle = TYPO.etiquette.lineHeight + TYPO.reponse.lineHeight;
  const centre = Math.max(78, Math.round(TYPO.etiquette.lineHeight * 5.2)), dispo = (height - CIBLE - PAS * 8) / 2 - centre;
  /* Écran bas : les anneaux se resserrent, jamais sous 12 px de marge, pour que tout tienne sans défiler. */
  const bande = Math.max(libelle + 24, Math.min(libelle + MARGE_ANNEAU * 2, Math.floor(dispo / (ECHELONS.length - 1)))), marge = (bande - libelle) / 2;
  const rayon = (k: number) => centre + bande * k, cote = rayon(ECHELONS.length - 1) * 2;
  const arrivee = (k: number) => ({ dataSet: { hub: String(k) } } as object);
  return (
    <View ref={boite as never} testID="hub-cercles" role={Platform.OS === "web" ? "dialog" : undefined} aria-modal aria-label="Les échelons, du plus proche au plus lointain"
      style={{ position: Platform.OS === "web" ? ("fixed" as never) : "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 900 }}>
      {/* Le fond : la page n'est plus lisible derrière, flou compris ; sans flou possible, le voile seul suffit. */}
      <View testID="hub-voile" style={[{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: couleurs.sol, opacity: 0.94 /* voile de fond */ }]} />
      <ScrollView {...MARQUE_DEFILEMENT} style={[{ flex: 1 }, Platform.OS === "web" && ({ backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)" } as object)]} contentContainerStyle={{ flexGrow: 1, alignItems: "center", justifyContent: "center", paddingVertical: PAS * 2 }}>
        <Pressable onPress={fermer} focusable={false} tabIndex={-1} accessibilityLabel="Fermer les échelons" aria-hidden testID="hub-fermer-fond"
          style={({ pressed }) => [{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }, enfonce(pressed)]} />
        <Animated.View style={{ width: cote, height: cote, opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }] }}>
          {ECHELONS.map((a, k) => (
            <Pressable key={a.chemin} ref={k === 0 ? (premier as never) : undefined} onPress={() => aller(a.chemin)} accessibilityRole="link" {...arrivee(k)}
              accessibilityLabel={`${a.texte} : ${a.sous}`} testID={`hub-${a.chemin.replace(/\W/g, "")}`}
              style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [{ position: "absolute", top: cote / 2 - rayon(k), left: cote / 2 - rayon(k), width: rayon(k) * 2, height: rayon(k) * 2,
                borderRadius: rayon(k), zIndex: ECHELONS.length - k, borderWidth: k === 0 ? 8 : 2, borderColor: k === 0 || hovered ? couleurs.encre : couleurs.trait,
                backgroundColor: hovered ? couleurs.voile : couleurs.carte }, TRANSITION, pressed && { opacity: ETAT.enfonce }]} />
          ))}
          <View aria-hidden pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: ECHELONS.length + 1 }}>
            {ECHELONS.map((a, k) => (
              <View key={a.chemin} testID={`hub-libelle-${k}`} style={{ position: "absolute", left: 0, right: 0, alignItems: "center",
                top: k === 0 ? cote / 2 - libelle / 2 : cote / 2 - rayon(k) + marge }}>
                {/* Le mot court en haut : l'arc y est plus étroit, « Département et région » en touchait le trait. */}
                <Text style={TYPO.reponse}>{a.sous}</Text>
                <Text style={[TYPO.etiquette, { color: couleurs.sourd }]}>{a.texte}</Text>
              </View>
            ))}
          </View>
        </Animated.View>
        <View style={{ flexDirection: "row", gap: PAS * 3, marginTop: PAS * 4 }}>
          <Pressable onPress={() => aller("/")} accessibilityRole="link" accessibilityLabel="Accueil" testID="hub-accueil" {...arrivee(4)}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [{ minHeight: CIBLE, paddingHorizontal: PAS * 6, borderRadius: RAYON.pastille, borderWidth: 1, borderColor: couleurs.trait,
              justifyContent: "center", backgroundColor: hovered ? couleurs.voile : couleurs.carte }, TRANSITION, pressed && enfonce(true)]}>
            <Text style={[TYPO.note, { color: couleurs.encre, fontFamily: POLICE.section }]}>Accueil</Text>
          </Pressable>
          <Pressable onPress={fermer} accessibilityRole="button" accessibilityLabel="Fermer (Échap)" testID="hub-fermer" {...arrivee(5)}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [{ minHeight: CIBLE, paddingHorizontal: PAS * 6, borderRadius: RAYON.pastille, borderWidth: 1, borderColor: couleurs.trait,
              justifyContent: "center", backgroundColor: hovered ? couleurs.voile : couleurs.carte }, TRANSITION, pressed && enfonce(true)]}>
            <Text style={[TYPO.note, { color: couleurs.encre }]}>Fermer (Échap)</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

export function BarreNavigation() {
  const chemin = usePathname();
  useTheme(); /* re-rendu à la bascule du thème */
  const { width } = useWindowDimensions();
  const [hub, setHub] = useState(false);
  const reduit = useMouvementReduit();
  const logo = useRef<unknown>(null);
  /* Fermé sans changer de page, le hub rend le focus au logo. */
  const fermerHub = useCallback(() => { setHub(false); (logo.current as { focus?: () => void } | null)?.focus?.(); }, []);
  /* Sous 1 440 px, les pastilles perdent leur icône, la recherche son mot, le logo son nom : tout tient sur une ligne
     dès 1 024 (mesuré : à 1 280 px, avec les icônes, les pastilles débordaient sur le logo et la recherche). */
  const large = width >= LARGE_NAV;
  useEffect(() => { setHub(false); }, [chemin]);
  return (
    <>
      <View testID="barre-navigation" role={Platform.OS === "web" ? "navigation" : undefined} aria-label="Navigation principale"
        /* Bench du 08/12/2026 (Claire, Pixel Tablet) : Android refuse le rôle « navigation » et l'app plantait au
           lancement dès que la tablette prenait cette barre (#90). Le rôle n'existe que sur le web. */
        style={{ height: HAUTEUR_BARRE, flexDirection: "row", alignItems: "center", gap: PAS * 3, paddingHorizontal: PAS * 6,
          borderBottomWidth: 1, borderBottomColor: couleurs.trait, backgroundColor: couleurs.carte, zIndex: 10, ...OMBRE }}>
        <Pressable ref={logo as never} onPress={() => setHub(true)} accessibilityRole="button" accessibilityLabel={`Repère${MODE_DEMO ? ", version de démonstration" : ""} : ouvrir les échelons, du plus proche au plus lointain`} testID="barre-logo"
          style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: PAS * 2, minHeight: CIBLE, paddingRight: PAS * 2 }, pressed && enfonce(true)]}>
          {(etat) => { const hovered = !reduit && (etat as { hovered?: boolean }).hovered; return (<>
          {/* Micro-interaction : au survol, les cercles du logo grossissent un peu (rien si mouvement réduit). */}
          <View style={[{ transform: hovered ? [{ scale: 1.08 }] : undefined }, TRANSITION]}><Logo size={36} /></View>
          {/* 15/12/2026 : la pastille « Démo » sous la marque (à côté, elle poussait « Accueil » sous le logo à 1 440 px). */}
          {large ? <View style={{ alignItems: "flex-start", gap: 2 }}>
            <Text style={{ fontFamily: POLICE.donneeForte, fontSize: 20 /* marque du bureau */, lineHeight: 24, letterSpacing: -0.5, color: couleurs.encre }}>Repère</Text>
            <PastilleDemo />
          </View> : <PastilleDemo />}
          </>); }}
        </Pressable>
        {/* Sous 1 440 px, rangées serrées et alignées à gauche : centrées, elles débordaient sur le logo (1 024 px, mesuré). */}
        <View testID="barre-destinations" style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", justifyContent: large ? "center" : "flex-start", gap: large ? PAS : 0 }}>
          {ENTREES.map(e => <Pastille key={e.chemin} e={e} chemin={chemin} icones={large} />)}
        </View>
        <Recherche compacte={!large} />
        <MenuOptions />
      </View>
      {hub ? <Hub fermer={fermerHub} /> : null}
    </>
  );
}
