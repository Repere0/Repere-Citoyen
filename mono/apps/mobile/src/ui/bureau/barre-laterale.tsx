/* LA NAVIGATION DE L'ORDINATEUR (porteur, 10/12/2026, 00 h 51 : « le mélange A + B + C »). Au-dessus de 1 024 px
 * (lib/bureau.ts), à la place de la barre d'onglets du téléphone. Le fichier garde son nom historique (barre latérale,
 * 25/11/2026) ; la barre latérale de 240 px a été remplacée par :
 *   A. une barre en haut, toujours visible : le logo, les destinations en pastilles, la recherche, les réglages ;
 *   B. le hub des cercles : un clic sur le logo ouvre les échelons en cercles concentriques, comme le logo, du plus
 *      proche (votre commune) au plus lointain (le pays) ; Échap ou un clic à côté le ferme ;
 *   C. Ctrl K (Cmd K) : la recherche globale, qui mène aussi aux pages (app/recherche.tsx).
 * L'entrée active est marquée par un fond neutre et aria-current, jamais par une couleur de vote ou de parti. Les
 * mouvements suivent le réglage « animations réduites » et la préférence du système (ui/mouvement.ts). */
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, Pressable, Text, View, useWindowDimensions } from "react-native";
import { router, usePathname } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { CIBLE, OMBRE, PAS, POLICE, RAYON, TYPO, couleurs } from "../../lib/theme";
import { TRANSITION } from "../../lib/bureau";
import { useTheme } from "../../lib/themeChoix";
import { Logo } from "../logo";
import { enfonce, useMouvementReduit } from "../mouvement";
import { PastilleDemo } from "../demo";
import { COURRIEL_AVIS, MODE_DEMO } from "../../lib/avis";

type Icone = keyof typeof Ionicons.glyphMap;
/* `texte` : le nom accessible (et celui des tests) ; `court` : le mot affiché dans la pastille. */
export const ENTREES: { chemin: string; texte: string; court: string; icone: Icone; actif?: (c: string) => boolean }[] = [
  { chemin: "/", texte: "Accueil", court: "Accueil", icone: "home-outline", actif: c => c === "/" },
  { chemin: "/chez-vous", texte: "Ma commune", court: "Ma commune", icone: "location-outline" },
  /* 09/12/2026 : comptes et recherche dans les décisions ; 10/12/2026 : mis en avant (filet, icône ambre, ADR 0018). */
  { chemin: "/explorer", texte: "Explorer les données", court: "Explorer", icone: "analytics-outline" },
  { chemin: "/qui-decide", texte: "Qui décide", court: "Qui décide", icone: "business-outline" },
  { chemin: "/scrutins", texte: "Le Parlement", court: "Parlement", icone: "megaphone-outline" },
  { chemin: "/a-venir", texte: "Le calendrier", court: "Calendrier", icone: "calendar-outline" },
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
  const avant = e.chemin === "/explorer";
  return (
    <Pressable onPress={() => router.navigate(e.chemin as never)} accessibilityRole="link" accessibilityLabel={e.texte}
      aria-current={actif ? "page" : undefined} testID={`barre-${e.chemin.replace(/\W/g, "") || "accueil"}`}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [{ minHeight: CIBLE - 8, flexDirection: "row", alignItems: "center", gap: PAS * 2,
        paddingHorizontal: icones ? PAS * 3 : PAS * 2, borderRadius: RAYON.pastille, borderWidth: 1,
        borderColor: actif ? couleurs.encre : avant ? couleurs.trait : "transparent",
        backgroundColor: actif || hovered ? couleurs.voile : "transparent",
        /* Micro-interaction : la pastille monte d'un pixel au survol ; rien si mouvement réduit (profil ou système). */
        transform: hovered && !pressed && !reduit ? [{ translateY: -1 }] : undefined }, TRANSITION, pressed && enfonce(true)]}>
      {icones || avant ? <Ionicons name={e.icone} size={18} color={actif || avant ? couleurs.accent : couleurs.sourd} accessible={false} importantForAccessibility="no" /> : null}
      <Text style={[TYPO.note, { fontSize: 14, color: actif ? couleurs.encre : couleurs.sourd, fontFamily: actif || avant ? POLICE.section : POLICE.texteMoyen }]}>{e.court}</Text>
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
   chacun un lien ; le centre est votre commune. Aucune donnée, aucune couleur de parti : l'encre et le gris. */
const ANNEAUX: { chemin: string; texte: string; sous: string; diametre: number }[] = [
  { chemin: "/scrutins", texte: "Le pays", sous: "Le Parlement", diametre: 520 },
  { chemin: "/qui-decide", texte: "Département et région", sous: "Qui décide", diametre: 380 },
  { chemin: "/explorer", texte: "Les données", sous: "Explorer", diametre: 250 },
];
function Hub({ fermer }: { fermer: () => void }) {
  const reduit = useMouvementReduit();
  const v = useRef(new Animated.Value(reduit ? 1 : 0)).current;
  const premier = useRef<unknown>(null);
  useEffect(() => {
    if (!reduit) Animated.timing(v, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    (premier.current as { focus?: () => void } | null)?.focus?.();
    if (Platform.OS !== "web" || typeof window === "undefined") return undefined;
    const echap = (e: KeyboardEvent) => { if (e.key === "Escape") fermer(); };
    window.addEventListener("keydown", echap);
    return () => window.removeEventListener("keydown", echap);
  }, [fermer, reduit, v]);
  const aller = (c: string) => { fermer(); router.navigate(c as never); };
  return (
    <View testID="hub-cercles" role={Platform.OS === "web" ? "dialog" : undefined} aria-modal aria-label="Les échelons, du plus proche au plus lointain"
      style={{ position: Platform.OS === "web" ? ("fixed" as never) : "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 900, alignItems: "center", justifyContent: "center" }}>
      <Pressable onPress={fermer} accessibilityRole="button" accessibilityLabel="Fermer les échelons" testID="hub-fermer-fond"
        style={({ pressed }) => ({ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: couleurs.sol, opacity: pressed ? 0.9 : 0.94 /* voile de fond */ })} />
      <Animated.View style={{ width: 560, height: 560, alignItems: "center", justifyContent: "center", opacity: v,
        transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }}>
        {ANNEAUX.map((a, i) => (
          <Pressable key={a.chemin} ref={i === 0 ? (premier as never) : undefined} onPress={() => aller(a.chemin)} accessibilityRole="link"
            accessibilityLabel={`${a.texte} : ${a.sous}`} testID={`hub-${a.chemin.replace(/\W/g, "")}`}
            style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [{ position: "absolute", width: a.diametre, height: a.diametre, borderRadius: a.diametre / 2,
              borderWidth: hovered ? 2 : 1, borderColor: hovered ? couleurs.encre : couleurs.trait, backgroundColor: couleurs.carte,
              alignItems: "center", justifyContent: "flex-start", paddingTop: PAS * 4 }, TRANSITION, pressed && enfonce(true)]}>
            <Text style={[TYPO.etiquette, { color: couleurs.sourd }]}>{a.texte}</Text>
            <Text style={[TYPO.reponse, { fontSize: 16 }]}>{a.sous}</Text>
          </Pressable>
        ))}
        <Pressable onPress={() => aller("/chez-vous")} accessibilityRole="link" accessibilityLabel="Votre commune : Ma commune" testID="hub-chezvous"
          style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [{ width: 164, height: 164, borderRadius: 82, borderWidth: hovered ? 10 : 8, borderColor: couleurs.encre,
            backgroundColor: couleurs.carte, alignItems: "center", justifyContent: "center" }, TRANSITION, pressed && enfonce(true)]}>
          <Text style={[TYPO.etiquette, { color: couleurs.sourd }]}>Votre commune</Text>
          <Text style={[TYPO.reponse, { fontSize: 16 }]}>Ma commune</Text>
        </Pressable>
      </Animated.View>
      <View style={{ flexDirection: "row", gap: PAS * 3, marginTop: PAS * 6 }}>
        <Pressable onPress={() => aller("/")} accessibilityRole="link" accessibilityLabel="Revenir à l'accueil" testID="hub-accueil"
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [{ minHeight: CIBLE, paddingHorizontal: PAS * 6, borderRadius: RAYON.pastille, borderWidth: 1, borderColor: couleurs.trait,
            justifyContent: "center", backgroundColor: hovered ? couleurs.voile : couleurs.carte }, TRANSITION, pressed && enfonce(true)]}>
          <Text style={[TYPO.note, { color: couleurs.encre, fontFamily: POLICE.section }]}>Accueil</Text>
        </Pressable>
        <Pressable onPress={fermer} accessibilityRole="button" accessibilityLabel="Fermer (Échap)" testID="hub-fermer"
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [{ minHeight: CIBLE, paddingHorizontal: PAS * 6, borderRadius: RAYON.pastille, borderWidth: 1, borderColor: couleurs.trait,
            justifyContent: "center", backgroundColor: hovered ? couleurs.voile : couleurs.carte }, TRANSITION, pressed && enfonce(true)]}>
          <Text style={[TYPO.note, { color: couleurs.encre }]}>Fermer (Échap)</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function BarreNavigation() {
  const chemin = usePathname();
  useTheme(); /* re-rendu à la bascule du thème */
  const { width } = useWindowDimensions();
  const [hub, setHub] = useState(false);
  const reduit = useMouvementReduit();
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
        <Pressable onPress={() => setHub(true)} accessibilityRole="button" accessibilityLabel={`Repère${MODE_DEMO ? ", version de démonstration" : ""} : ouvrir les échelons, du plus proche au plus lointain`} testID="barre-logo"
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
      {hub ? <Hub fermer={() => setHub(false)} /> : null}
    </>
  );
}
