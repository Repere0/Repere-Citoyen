/* LA COQUILLE — refonte du 30/09/2026, barre basse du 13/10/2026.
 *
 * Architecture : un accueil (« Où habitez-vous ? »), puis la barre basse a trois
 * onglets (groupe « (onglets) » : Aujourd'hui, Chez vous, Calendrier), et des
 * ecrans qui repondent chacun a UNE question, ouverts par-dessus la barre.
 * Une pile, avec la barre basse du canevas « Accueil ». Chaque question
 * s'ouvre par un geste et se referme par le geste retour natif.
 *
 * Les donnees d'une commune sont lues une fois (FournisseurCommune) et
 * partagees par les ecrans. La police de Repere est embarquee dans
 * l'application : aucune requete vers un hote tiers. */
import { LienEvitement } from "../ui/reperes-web";
import { poserImpressionWeb } from "../lib/impression-web";
import { contrasteDemande, poserAccessibiliteWeb } from "../lib/accessibilite-web";
import { AdresseCommune } from "../lib/adresse-web";
import "../lib/donnees";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Platform, View } from "react-native";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, usePathname } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Demarrage } from "../ui/demarrage";
import { Bienvenue } from "../ui/bienvenue";
import { bienvenueDressee, ContexteBienvenue } from "../lib/bienvenue";
import { poserDefilementIos } from "../lib/defilement-ios";
import { useFonts } from "expo-font";
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { FournisseurSelection, useSelection } from "../lib/selection";
import { FournisseurCommune } from "../lib/useCommune";
import { appliquerBureau, appliquerChoix, appliquerLecture, couleurs, useModeSysteme, type ChoixTheme } from "../lib/theme";
import { FournisseurProfil, useEtatProfil } from "../lib/profil";
import { PROFIL_DEFAUT } from "@repere/core";
import { FournisseurTheme } from "../lib/themeChoix";
import { NEUTRES_BUREAU_CLAIR, NEUTRES_PAR_MODE, OMBRE_CARTE_BUREAU, OMBRE_CARTE_BUREAU_PLATE, type Mode } from "../lib/palette";
import { LIBELLES } from "@repere/core";
import { Retour } from "../ui/retour";
import { fondreEcran, poserStylesWeb, useBureau } from "../lib/bureau";
import { poserClavierLiens } from "../lib/clavier-liens";
import { BarreNavigation } from "../ui/bureau/barre-laterale";

/* Le theme de navigation reprend les neutres de la palette (aucune couleur ici). */
function themeDe(mode: Mode, bureau: boolean) {
  const base = mode === "sombre" ? DarkTheme : DefaultTheme;
  /* 08/12/2026 : le clair de l'ordinateur a sa variante (fond blanc pur). */
  const n = mode === "clair" && bureau ? NEUTRES_BUREAU_CLAIR : NEUTRES_PAR_MODE[mode];
  return { ...base, colors: { ...base.colors, background: n.sol, card: n.carte, text: n.encre, border: n.trait, primary: n.encre } };
}

function AvecCommune({ children }: { children: ReactNode }) {
  const { choix } = useSelection();
  return <FournisseurCommune choix={choix}>{children}</FournisseurCommune>;
}

/* Safari iOS : la feuille de style du defilement, posee une fois, avant le premier rendu. */
poserDefilementIos();

/* Une erreur de rendu n'importe où dans l'application : le filet, jamais une page blanche (27/11/2026). */
export { FiletErreur as ErrorBoundary } from "../ui/filet";

export default function Coquille() {
  /* Le rendu attend la police (quelques millisecondes, fichier local) : un
     titre qui change de forme sous les yeux du lecteur gene davantage qu'un
     instant de plus sur l'ecran de demarrage. En cas d'echec, la police du
     systeme. */
  const systeme = useModeSysteme();
  /* Le profil de lecture (V26, bloc 3) : appliqué avant le dessin, comme le mode. */
  const etatProfil = useEtatProfil();
  const lu = etatProfil.profil ?? PROFIL_DEFAUT;
  /* D67 (V35) : le mode vit dans repere.profil. Sans profil (accueil pas encore répondu),
     le choix reste en mémoire : écrire un profil à ce moment sauterait l'accueil. */
  const [choixSession, setChoixSession] = useState<ChoixTheme>("systeme"); /* automatique par défaut partout (porteur, 27/12/2026 ; le site était sombre depuis le 12/11) */
  const choix: ChoixTheme = etatProfil.profil ? (lu.mode === "clair" || lu.mode === "sombre" ? lu.mode : "systeme") : choixSession;
  const setChoix = (c: ChoixTheme) => {
    if (etatProfil.profil) etatProfil.modifier({ mode: c === "systeme" ? "auto" : c });
    else setChoixSession(c);
  };
  const mode = appliquerChoix(choix, systeme);
  /* Le clair de l'ordinateur (porteur, 08/12/2026) : posé avant le dessin, comme le mode. */
  const { bureau } = useBureau();
  appliquerBureau(bureau);
  appliquerLecture({ taille: lu.tailleTexte, espacement: lu.espacement, contraste: lu.contraste === "normal" && Platform.OS === "web" && contrasteDemande() ? "systeme" : lu.contraste });
  /* setChoix change à chaque rendu (il lit le profil courant) : pas de mémoïsation qui le figerait. */
  const valeur = { choix, setChoix, mode, bureau };
  const tema = useMemo(() => themeDe(mode, bureau), [mode, bureau]);
  const fonds = mode === "clair" && bureau ? NEUTRES_BUREAU_CLAIR : NEUTRES_PAR_MODE[mode];
  /* LA BARRIÈRE DE BIENVENUE (14/11/2026, porteur, ADR 0011). Tant qu'aucun prénom n'est gardé sur l'appareil, la
     bienvenue est posée PAR-DESSUS l'application et l'application est retirée de l'affichage : on ne voit ni l'accueil
     ni aucune autre page. Ce n'est PAS une redirection : un ordre de navigation donné au lancement se perdait sans
     bruit sur iPhone (CONTEXTE, 13/11). Ici rien ne navigue ; l'adresse demandée reste, et s'affiche une fois la
     barrière levée. Seule la page Confidentialité reste lisible avant de donner un prénom (lien de la bienvenue). */
  /* 23/11/2026 (porteur, ADR 0012, qui amende l'ADR 0011) : la barrière ne couvre plus que l'ACCUEIL. Un lien partagé
     (« /finances#melun ») ouvre son contenu ; la page montre un bandeau, et « Personnaliser » pose la bienvenue
     par-dessus (lib/bienvenue.tsx). Mesuré avant : trois écrans avant de voir le contenu d'un lien. */
  const chemin = usePathname();
  /* 02/12/2026 (ADR 0017) : la règle « la question du prénom attend sa réponse » vit dans lib/profil.tsx, une seule fois. */
  const barriere = etatProfil.absent;
  const [demandee, setDemandee] = useState(false);
  /* Dashboard desktop (porteur, 25/11/2026) : sur grand écran, l'accueil EST l'onboarding (recherche au centre, tour
     guidé en 3 étapes, ui/bureau/) ; 02/12/2026 (D-1) : la première ouverture passe aussi par l'étape 1. */
  useEffect(() => { poserStylesWeb(); poserClavierLiens(); poserImpressionWeb(); }, []);
  /* 03/12/2026 (porteur, iPhone installé) : html et body prennent le fond du thème choisi ; sinon la zone de la barre
     d'accueil laissait voir du blanc sous l'application. Sans dépendance : couleurs change avec le thème, à chaque rendu. */
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    document.documentElement.style.backgroundColor = couleurs.sol;
    document.body.style.backgroundColor = couleurs.sol;
    poserAccessibiliteWeb({ focus: couleurs.encre, reduit: !!etatProfil.profil?.animationsReduites });
    /* Les variables CSS du bureau (ombre des cartes, accent), une seule source : le thème courant. */
    document.documentElement.style.setProperty("--accent", couleurs.accent);
    /* 08/12/2026 : en clair sur ordinateur, la carte se détache par son filet (couleurs.trait), sans ombre. */
    document.documentElement.style.setProperty("--ombre-carte", mode === "clair" && bureau ? OMBRE_CARTE_BUREAU_PLATE : OMBRE_CARTE_BUREAU[mode]);
  });
  const cheminAvant = useRef<string | null>(null);
  const reduit = !!etatProfil.profil?.animationsReduites;
  useEffect(() => { fondreEcran(cheminAvant.current, chemin, reduit); cheminAvant.current = chemin; }, [chemin, reduit]);
  /* 26/12/2026 (porteur) : l'accueil d'abord, toujours ; la question du prénom seulement à la demande (lib/bienvenue.tsx). */
  const dressee = bienvenueDressee(barriere, demandee);
  /* 28/11/2026 (hotfix H2) : le premier chemin de la session dit si le lecteur est arrivé par un lien partagé. */
  const [premierChemin] = useState(chemin);
  const bienvenue = useMemo(() => ({ ouvrir: () => setDemandee(true), parLien: premierChemin !== "/" }), [premierChemin]);
  const [polices, erreur] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  if (!polices && !erreur) return null;
  return (
    <FournisseurTheme value={valeur}>
      <SafeAreaProvider>
        <FournisseurSelection>
        <FournisseurProfil valeur={etatProfil}>
          <ContexteBienvenue.Provider value={bienvenue}>
          <AvecCommune>
            <AdresseCommune />
            <StatusBar style={mode === "sombre" ? "light" : "dark"} />
            <ThemeProvider value={tema}>
              <View style={{ flex: 1, display: dressee ? "none" : "flex", flexDirection: "column" }} testID="application" accessibilityElementsHidden={dressee} importantForAccessibility={dressee ? "no-hide-descendants" : "auto"}>
              {/* 01/12/2026 (UX-21) : « Aller au contenu », premier arrêt du clavier sur le web. 29/12/2026 (crunch, A2.7) :
                  AVANT la barre de l'ordinateur ; placé dans la pile, il venait après ses douze arrêts (mesuré au clavier). */}
              <LienEvitement />
              {/* 10/12/2026 (porteur, « A + B + C ») : la navigation de l'ordinateur est une barre en haut (ui/bureau/barre-laterale.tsx). */}
              {bureau ? <BarreNavigation /> : null}
              <View style={{ flex: 1 }} testID="pile">
              <Stack
                screenOptions={{
                  headerStyle: { backgroundColor: couleurs.sol },
                  headerTintColor: couleurs.encre,
                  headerShadowVisible: false,
                  headerTitle: () => null, /* pas de titre vide expose comme titre de niveau 1 (audit UI, vague 2) */
                  /* Audit UI, vague 2 : un seul bouton retour pour toute la pile, qui lit l'écran précédent. */
                  headerLeft: () => <Retour />,
                  contentStyle: { backgroundColor: fonds.sol },
                }}
              >
                <Stack.Screen name="index" options={{ headerShown: false, title: "Repère" }} />
                <Stack.Screen name="(onglets)" options={{ headerShown: false }} />
                <Stack.Screen name="argent" options={{ headerShown: false }} />
                <Stack.Screen name="vote" options={{ title: "Dernier vote" }} />
                <Stack.Screen name="scrutins" options={{ title: "Le Parlement" }} />
                <Stack.Screen name="sources" options={{ title: LIBELLES.sources }} />
                <Stack.Screen name="donnees-etat" options={{ title: "Couverture des données" }} />
                <Stack.Screen name="manifeste" options={{ title: "Manifeste" }} />
                <Stack.Screen name="avant-de-commencer" options={{ title: "Avant de commencer" }} />
                <Stack.Screen name="neutralite-2027" options={{ title: "Neutralité 2027" }} />
                <Stack.Screen name="candidats" options={{ title: "Candidats" }} />
                <Stack.Screen name="presidentielles-passees" options={{ title: "Depuis 1965" }} />
                <Stack.Screen name="charte-de-refus" options={{ title: "Charte de refus" }} />
                <Stack.Screen name="correction" options={{ title: "Corrections" }} />
                <Stack.Screen name="incidents" options={{ title: "Journal" }} />
                <Stack.Screen name="accessibilite" options={{ title: "Accessibilité" }} />
                <Stack.Screen name="gouvernance" options={{ title: "Gouvernance" }} />
                <Stack.Screen name="convention" options={{ title: "Convention" }} />
                <Stack.Screen name="kit-media" options={{ title: "Kit média" }} />
                <Stack.Screen name="elections" options={{ title: "Élections" }} />
                <Stack.Screen name="rapports-publics" options={{ title: "Rapports publics" }} />
                <Stack.Screen name="budget-territoire" options={{ title: "Budget du département et de la région" }} />
                <Stack.Screen name="aides-consultations" options={{ title: "Aides et consultations" }} />
                <Stack.Screen name="demarches" options={{ title: "Démarches de l'État" }} />
                <Stack.Screen name="dictionnaire" options={{ title: "Dictionnaire citoyen" }} />
                <Stack.Screen name="procedure" options={{ title: "La procédure" }} />
                <Stack.Screen name="annuaire-fiche" options={{ title: "Élu" }} />
                <Stack.Screen name="actus" options={{ title: "Parlement" }} />
                <Stack.Screen name="confort-lecture" options={{ title: "Confort de lecture" }} />
                <Stack.Screen name="reglages" options={{ title: "Réglages" }} />
                <Stack.Screen name="avis" options={{ title: "Donner mon avis" }} />
                <Stack.Screen name="pour-vous" options={{ title: "Pour vous" }} />
                <Stack.Screen name="elus" options={{ title: "Élus" }} />
                <Stack.Screen name="presidentielle-2027" options={{ title: "Présidentielle 2027" }} />
                <Stack.Screen name="a-propos" options={{ title: "À propos" }} />
                <Stack.Screen name="confidentialite" options={{ title: "Confidentialité" }} />
                <Stack.Screen name="mentions-legales" options={{ title: "Mentions légales" }} />
                {/* Audit UI (16/11/2026) : ces quatre écrans n'avaient pas de bouton retour ; ouverts par un lien direct, c'était une impasse. */}
                <Stack.Screen name="quiz" options={{ title: "Quiz civique" }} />
                <Stack.Screen name="repere-du-jour" options={{ title: "Repère du jour" }} />
                <Stack.Screen name="soutenir" options={{ title: "Soutenir Repère" }} />
                <Stack.Screen name="faq" options={{ title: "Questions fréquentes" }} />
                <Stack.Screen name="groupe" options={{ title: "Groupe" }} />
                <Stack.Screen name="elu" options={{ title: "Fiche" }} />
                <Stack.Screen name="recherche" options={{ title: "Rechercher", animation: "slide_from_bottom", headerLeft: () => <Retour texte="Fermer" etiquette="Fermer la recherche" /> }} />
                <Stack.Screen name="partager" options={{ title: "Partager", animation: "slide_from_bottom" }} />
              </Stack>
              </View>
              </View>
              {dressee ? (
                <View testID="barriere-bienvenue" style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, zIndex: 10, backgroundColor: fonds.sol }}>
                  <Bienvenue />
                </View>
              ) : null}
              <Demarrage />
            </ThemeProvider>
          </AvecCommune>
          </ContexteBienvenue.Provider>
        </FournisseurProfil>
        </FournisseurSelection>
      </SafeAreaProvider>
    </FournisseurTheme>
  );
}
