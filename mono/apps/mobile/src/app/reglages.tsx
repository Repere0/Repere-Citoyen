/* RÉGLAGES (Step Up, porteur, 25/11/2026). Un écran, plus une fenêtre de huit boutons empilés : des
 * catégories (Apparence, Confort de lecture, Mon profil, Repère, Légal), une icône par ligne, de vrais
 * interrupteurs. Tout ce qui est réglé ici s'écrit dans repere.profil, sur l'appareil, et nulle part ailleurs
 * (invariant 2) : aucune clé neuve. */
import type { ReactNode } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, Stack } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { CIBLE, PAS, POLICE, RAYON, TYPO, OMBRE, couleurs, feuille } from "../lib/theme";
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";
import { LiensTextes } from "../ui/pied-de-page";
import { useTheme } from "../lib/themeChoix";
import { useProfil } from "../lib/profil";
import { useBienvenue } from "../lib/bienvenue";
import { useBasSur } from "../ui/page";
import { niveauTitre } from "../ui/titre";
import { enfonce } from "../ui/mouvement";
import { Interrupteur } from "../ui/interrupteur";
import { BoutonAvis } from "../ui/demo";
import { ALERTES, LIBELLE_ALERTE, dateFr } from "@repere/core";
import { RESEAUX } from "../lib/reseaux";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { useSelection } from "../lib/selection";

const ICONE_ALERTE: Record<string, Icone> = { votes: "megaphone-outline", budgets: "wallet-outline", elections: "calendar-outline", actus: "newspaper-outline" };

type Icone = keyof typeof Ionicons.glyphMap;

function Groupe({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <View style={{ gap: PAS * 2 }}>
      <Text style={[TYPO.etiquette, { paddingHorizontal: PAS }]} {...niveauTitre(2)}>{titre}</Text>
      <View style={s.carte}>{children}</View>
    </View>
  );
}

function Ligne({ icone, texte, onPress, testID, role = "link", etiquette }: { icone: Icone; texte: string; onPress: () => void; testID?: string; role?: "link" | "button"; etiquette?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole={role} accessibilityLabel={etiquette || texte} testID={testID}
      style={({ pressed }) => [s.ligne, pressed && enfonce(true)]}>
      <Ionicons name={icone} size={20} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
      <Text style={[TYPO.corps, { flex: 1 }]}>{texte}</Text>
      <Ionicons name="chevron-forward" size={20} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
    </Pressable>
  );
}

const THEMES_AFFICHAGE = [{ cle: "systeme", texte: "Automatique", nom: "Automatique (système)" }, { cle: "clair", texte: "Clair", nom: "Clair" }, { cle: "sombre", texte: "Sombre", nom: "Sombre" }] as const;
const Filet = () => <View style={{ height: 1, backgroundColor: couleurs.trait }} />;

export default function Reglages() {
  const { choix, setChoix } = useTheme();
  const { profil, modifier } = useProfil();
  const { choix: commune, retenue, oublier } = useSelection();
  const { ouvrir: ouvrirBienvenue } = useBienvenue();
  const bas = useBasSur();
  return (
    <ScrollView role="main" {...MARQUE_DEFILEMENT} style={{ flex: 1, backgroundColor: couleurs.sol }}
      contentContainerStyle={{ padding: PAS * 4, paddingBottom: bas, gap: PAS * 6, maxWidth: 640, width: "100%", alignSelf: "center" }}>
      <Stack.Screen options={{ title: "Réglages" }} />
      <Text style={TYPO.question} {...niveauTitre(1)}>Réglages</Text>

      {/* 27/12/2026 (porteur) : un seul réglage à trois valeurs, le même partout. « Suivre le téléphone » n'avait pas de sens sur ordinateur, et sans lui
          on ne revenait plus au réglage automatique. */}
      <View style={{ gap: PAS * 2 }}>
        <Text style={[TYPO.etiquette, { paddingHorizontal: PAS }]} {...niveauTitre(2)}>Thème</Text>
        <View testID="choix-theme" accessibilityRole="radiogroup" accessibilityLabel="Thème" style={[s.carte, { flexDirection: "row", flexWrap: "wrap", gap: PAS, paddingVertical: PAS * 2, paddingHorizontal: PAS * 2 }]}>
          {THEMES_AFFICHAGE.map(t => {
            const on = choix === t.cle;
            return (
              <Pressable key={t.cle} onPress={() => setChoix(t.cle)} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={t.nom}
                style={({ pressed }) => [{ flexGrow: 1, minHeight: CIBLE, paddingHorizontal: PAS * 3, alignItems: "center", justifyContent: "center", borderRadius: RAYON.bloc, borderWidth: 1, borderColor: on ? couleurs.encre : "transparent", backgroundColor: on ? couleurs.voile : "transparent" }, pressed && enfonce(true)]}>
                <Text style={[TYPO.corps, on ? { fontFamily: POLICE.titre } : null]}>{t.texte}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={[TYPO.note, { paddingHorizontal: PAS }]}>Automatique : comme votre appareil.</Text>
      </View>

      <Groupe titre="Confort de lecture">
        <Interrupteur icone="pause-circle-outline" texte="Moins d'animations" actif={!!profil?.animationsReduites}
          onPress={() => modifier({ animationsReduites: !profil?.animationsReduites })} />
        <Filet />
        <Interrupteur icone="color-palette-outline" texte="Couleurs pour daltoniens" actif={!!profil?.modeDaltonien}
          onPress={() => modifier({ modeDaltonien: !profil?.modeDaltonien })} />
        <Filet />
        <Ligne icone="text-outline" texte="Taille, espacement et contraste" onPress={() => router.push("/confort-lecture")} />
      </Groupe>

      {/* ADR 0013 (25/11/2026) : des alertes locales, sans notification poussée ni serveur. Le bandeau de l'accueil dit,
          à chaque ouverture, ce qui a été publié ces 7 jours sur les sujets cochés ici. */}
      <Groupe titre="Mes alertes">
        <Text style={[TYPO.note, { paddingVertical: PAS * 2 }]}>À l'ouverture, l'accueil vous dit ce qui a été publié sur ces sujets. Rien n'est envoyé.</Text>
        {(ALERTES as string[]).map(a => {
          const choisis = profil?.alertes || [];
          const actif = choisis.includes(a);
          return (
            <View key={a}>
              <Filet />
              <Interrupteur icone={ICONE_ALERTE[a]} texte={LIBELLE_ALERTE[a as keyof typeof LIBELLE_ALERTE]} actif={actif}
                onPress={() => modifier({ alertes: actif ? choisis.filter(x => x !== a) : [...choisis, a] })} />
            </View>
          );
        })}
        {/* ADR 0037 : la date existe seulement pour qui a choisi des sujets ; elle s'efface ici, ou en décochant tout. */}
        {profil?.vuLe ? (
          <>
            <Filet />
            <Ligne icone="trash-outline" role="button" testID="effacer-visite" texte={`Effacer la date de ma dernière visite (${dateFr(profil.vuLe)})`} onPress={() => modifier({ vuLe: null })} />
          </>
        ) : null}
      </Groupe>

      <Groupe titre="Mon profil">
        {/* 14/11/2026 (porteur) : le prénom est vidé, la bienvenue le redemande ; rien d'autre ne bouge. */}
        <Ligne icone="person-outline" role="button" testID="changer-prenom"
          texte={profil?.prenom ? `Changer de prénom (${profil.prenom})` : "Choisir un prénom"}
          onPress={() => { modifier({ prenom: "", prenomRepondu: false }); ouvrirBienvenue(); }} />
        <Filet />
        {/* ADR 0050 : n'existe que pour qui a commencé le parcours 2027. */}
        {profil?.progression2027 ? (
          <>
            <Ligne icone="trash-outline" role="button" testID="effacer-progression-2027" texte="Effacer ma progression dans le parcours 2027" onPress={() => modifier({ progression2027: null })} />
            <Filet />
          </>
        ) : null}
        <Ligne icone="location-outline" texte="Changer de commune" onPress={() => router.push("/")} />
        {/* 01/12/2026 (C1) : « Oublier » quitte l'accueil pour ici ; il n'existe que si une commune est retenue. */}
        {retenue ? <><Filet /><Ligne icone="trash-outline" texte={commune && commune.insee === retenue.c ? `Oublier ${commune.nom} sur cet appareil` : "Oublier la commune retenue sur cet appareil"} onPress={oublier} role="button" /></> : null}
      </Groupe>

      {/* 28/11/2026 (porteur) : les réseaux de Repère ; rien tant qu'aucune adresse n'est réglée (app.json). */}
      {RESEAUX.length ? (
        <Groupe titre="Suivez Repère">
          {RESEAUX.map((r, i) => (
            <View key={r.cle}>
              {i ? <Filet /> : null}
              <Ligne icone={r.icone} texte={r.nom} etiquette={r.etiquette} testID={`reseau-${r.cle}`} onPress={() => ouvrirLien(r.url)} />
            </View>
          ))}
        </Groupe>
      ) : null}

      <Groupe titre="Repère">
        {/* 17/11/2026 : l'avis par la messagerie du lecteur ; absent si aucune adresse n'est réglée. */}
        <BoutonAvis style={{ justifyContent: "flex-start", paddingVertical: PAS }} />
        {Platform.OS === "web" ? <Ligne icone="phone-portrait-outline" texte="Installer sur l'écran d'accueil" testID="reglages-installer" onPress={() => router.push("/installer")} /> : null}
        <Ligne icone="heart-outline" texte="Soutenir Repère" onPress={() => router.push("/soutenir")} />
        <Filet />
        <Ligne icone="help-circle-outline" texte="Questions fréquentes" onPress={() => router.push("/faq")} />
        <Filet />
        <Ligne icone="information-circle-outline" texte="À propos" onPress={() => router.push("/a-propos")} />
      </Groupe>

      <Groupe titre="Légal">
        <Ligne icone="lock-closed-outline" texte="Confidentialité" onPress={() => router.push("/confidentialite")} />
        <Filet />
        {/* 17/11/2026 : obligatoires (LCEN, art. 1-1, et magasins d'applications). */}
        <Ligne icone="document-text-outline" texte="Mentions légales" onPress={() => router.push("/mentions-legales")} />
      </Groupe>
      <LiensTextes />
    </ScrollView>
  );
}

const s = feuille(() => StyleSheet.create({
  carte: { backgroundColor: couleurs.carte, borderRadius: RAYON.carte, paddingHorizontal: PAS * 4, paddingVertical: PAS, ...OMBRE },
  ligne: { minHeight: CIBLE + 8, flexDirection: "row", alignItems: "center", gap: PAS * 3 },
}));
