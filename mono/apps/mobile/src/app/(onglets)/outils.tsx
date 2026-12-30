/* LES OUTILS CITOYENS (porteur, 27/11/2026) : les sites et applications de l'administration, regroupés par catégorie.
 * La liste est embarquée (src/lib/outils-citoyens.json) : rien n'est demandé au réseau pour l'afficher. Repère
 * n'envoie rien à ces services ; un lien n'ouvre le service que si le lecteur le touche. Pas de logo (marques de
 * l'État et des caisses, Repère ne leur est pas affilié) : un pictogramme décoratif par catégorie, et le nom écrit. */
import { useMemo, useState, type ReactNode } from "react";
import { Modal, Platform, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";
import { router } from "expo-router";
import { GroupeLiens, LienFleche } from "../../ui/liens-premium";
import { SitesEtat } from "../../ui/sites-etat";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MARQUE_DEFILEMENT } from "../../lib/defilement-ios";
import Ionicons from "@expo/vector-icons/Ionicons";
import { dateFr } from "@repere/core";
import LISTE from "../../lib/outils-citoyens.json";
import { aUneApp, besoinsPour, filtrerOutils, lienApp, parCategorie, parFamille, parSection, selectionner, systemeMobile, type Outil, type Systeme } from "../../lib/outils";
import { ChoixVue, ResultatsOutils, ThemesOutils, type Vue } from "../../ui/outils-telephone";
import { Colonnes, EcranBureau, Panneau } from "../../ui/bureau/panneaux";
import { Vide } from "../../lib/composants";
import { estIos } from "../../lib/installation";
import { useBureau, CARTE_SURVOL, XL } from "../../lib/bureau";
import { FILET, CIBLE, couleurs, PAS, POLICE, RAYON, TYPO } from "../../lib/theme";
import { TRAIT_FORT } from "../../lib/palette";
import { useTeinteOutil } from "../../lib/couleur-outil";
import { Page, Question } from "../../ui/page";
import { enfonce } from "../../ui/mouvement";
import { niveauTitre } from "../../ui/titre";
import { ouvrirLien } from "../../lib/ouvrir-lien";
import { useTheme } from "../../lib/themeChoix";

const OUTILS = LISTE.outils as Outil[];
const PROFILS = LISTE.profils as [string, string][];
const BESOINS = LISTE.besoins as [string, string][];
const ORDRE_BESOINS = BESOINS.map(([k]) => k);
const trier = (l: Outil[]) => [...l].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
const libelle = (liste: [string, string][], k: string | null) => (liste.find(([c]) => c === k) || [null, ""])[1];
const PRO = "Professionnels / par métier";
const ICONE: Record<string, keyof typeof Ionicons.glyphMap> = {
  "Identité et connexion": "id-card-outline", "Démarches et droits": "document-text-outline", "Impôts": "calculator-outline",
  "Santé": "medkit-outline", "Aides et famille": "people-outline", "Emploi et formation": "briefcase-outline",
  [PRO]: "construct-outline",
  "Créer et gérer son activité": "storefront-outline", "Agriculture et artisanat": "leaf-outline", "Marchés publics": "receipt-outline",
  "Agents publics et collectivités": "school-outline",
};

function systemeDeLAppareil(): Systeme {
  if (Platform.OS === "ios") return "ios";
  if (Platform.OS === "android") return "android";
  if (typeof navigator === "undefined") return null;
  const ua = navigator.userAgent || "";
  return systemeMobile(ua, estIos(ua, navigator.platform || "", navigator.maxTouchPoints || 0));
}

/* LA CARTE (27/11/2026, soir, porteur) : toute la carte est UN lien vers le site officiel ; le bouton « Site web »
   a disparu. « Télécharger l'app » reste, À PART, sous le lien : un bouton dans un lien serait deux commandes
   imbriquées (lecteur d'écran et clavier s'y perdent, et un toucher ouvrirait les deux). La teinte de la
   catégorie (ADR 0014) habille la pastille et le filet du haut ; le nom de la catégorie reste écrit. */
function CarteOutil({ o, systeme, bureau, teinte, choisir, choisi }: { o: Outil; systeme: Systeme; bureau: boolean; teinte: string | null; choisir?: (o: Outil) => void; choisi?: boolean }) {
  const app = aUneApp(o) ? lienApp(o, systeme) : null;
  /* 16/12/2026 (porteur) : sur ordinateur, trois colonnes ; toucher une carte l'affiche dans la fiche de droite, et la
     fiche porte le lien. Sur téléphone, la carte reste le lien vers le site officiel. */
  if (bureau && choisir) return (
    <Pressable testID={`choix-${o.id}`} onPress={() => choisir(o)} accessibilityRole="button" accessibilityState={{ selected: !!choisi }} aria-pressed={!!choisi}
      accessibilityLabel={`${o.nom}, ${o.public === "pro" ? o.metier : o.categorie} : afficher la fiche`}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({ minHeight: CIBLE, gap: PAS, padding: PAS * 3, borderRadius: RAYON.bloc,
        backgroundColor: choisi ? couleurs.voile : hovered ? couleurs.voile : couleurs.carte, borderWidth: 1, borderColor: choisi ? couleurs.encre : couleurs.trait, ...enfonce(pressed) })}>
      <Text style={[TYPO.corps, { fontFamily: POLICE.titre, color: couleurs.encre }]}>{o.nom}</Text>
      <Text style={TYPO.micro}>{o.public === "pro" ? o.metier : o.categorie}</Text>
    </Pressable>
  );
  return (
    /* Sur bureau, quatre cartes par rangée (refonte desktop, 03/12/2026 ; 300 px au moins avant) ; sur téléphone, en colonne, à la hauteur de leur contenu
     (un flexBasis en colonne fixe une HAUTEUR : 300 px de vide mesurés à 390 px). */
    <View testID={`outil-${o.id}`} {...(bureau ? CARTE_SURVOL : {})} style={{ ...(bureau ? { flexGrow: 1, flexBasis: "23%", minWidth: 240 } : null), borderRadius: RAYON.carte, overflow: "hidden",
      backgroundColor: couleurs.carte, borderWidth: 1, borderColor: couleurs.trait, borderTopWidth: teinte ? 4 : 1, borderTopColor: teinte || couleurs.trait }}>
      <Pressable onPress={() => ouvrirLien(o.url_web)} accessibilityRole="link" testID={`lien-${o.id}`}
        /* 22/12/2026 : ce nom remplace le contenu de la carte à l'oreille ; sans la description, elle n'était jamais lue. */
        accessibilityLabel={`${o.nom}, ${o.public === "pro" ? `Professionnels · ${o.metier}` : o.categorie}. ${o.description_simple} Site officiel, ouvre un site externe`}
        style={({ pressed }) => ({ ...(bureau ? { flexGrow: 1 } : null), minHeight: CIBLE, gap: PAS * 2, padding: PAS * 4, ...enfonce(pressed) })}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 3 }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: teinte || couleurs.sol }}>
            <Ionicons name={ICONE[o.public === "pro" ? PRO : o.categorie] || "apps-outline"} size={20} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[TYPO.corps, { fontFamily: POLICE.titre, color: couleurs.encre }]} {...niveauTitre(3)}>{o.nom}</Text>
            <Text style={TYPO.micro}>{o.public === "pro" ? `Professionnels · ${o.metier}` : o.categorie}</Text>
          </View>
          <Ionicons name="open-outline" size={18} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
        </View>
        <Text style={[TYPO.note, bureau && { flexGrow: 1 }]}>{o.description_simple}</Text>
      </Pressable>
      {app ? (
        <Pressable onPress={() => ouvrirLien(app.url)} accessibilityRole="link" testID={`app-${o.id}`}
          accessibilityLabel={`Télécharger l'app ${o.nom_app || o.nom}, ouvre ${app.vers}`}
          style={({ pressed }) => ({ minHeight: CIBLE, paddingHorizontal: PAS * 4, flexDirection: "row", alignItems: "center", gap: PAS * 2,
            borderTopWidth: 1, borderTopColor: couleurs.trait, ...enfonce(pressed) })}>
          <Ionicons name="download-outline" size={18} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
          <Text style={[TYPO.corps, { fontFamily: POLICE.texteMoyen, color: couleurs.encre }]}>Télécharger l'app ↗</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/* Une pastille de choix (« Je suis… », « Je veux… ») : un bouton à deux états, annoncé par aria-pressed. */
function Puce({ texte, on, onPress, testID }: { texte: string; on: boolean; onPress: () => void; testID: string }) {
  return (
    <Pressable onPress={onPress} testID={testID} accessibilityRole="button" accessibilityState={{ selected: on }} aria-pressed={on}
      style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", paddingHorizontal: PAS * 4, borderRadius: RAYON.pastille,
        borderWidth: on ? 0 : 1, borderColor: couleurs.trait, backgroundColor: on ? couleurs.encre : couleurs.carte, ...enfonce(pressed) })}>
      <Text style={{ fontSize: 14, fontFamily: POLICE.texteMoyen, color: on ? couleurs.sol : couleurs.encre }}>{texte}</Text>
    </Pressable>
  );
}

function Rangee({ bureau, children }: { bureau: boolean; children: ReactNode }) {
  /* Téléphone : une rangée qui glisse ; ordinateur : les pastilles passent à la ligne dans leur colonne. */
  return bureau ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2 }}>{children}</View>
    : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: PAS * 2, paddingRight: PAS * 4 }}>{children}</ScrollView>;
}

export default function Outils() {
  /* P0 du 09/12/2026 : l'écran s'abonne au thème ; sans cela, la bascule clair / sombre ne le redessinait pas. */
  useTheme();
  const [recherche, setRecherche] = useState("");
  const [profil, setProfil] = useState<string | null>(null);
  const [besoin, setBesoin] = useState<string | null>(null);
  const [theme, setTheme] = useState<string | null>(null);
  const [choisi, setChoisi] = useState<Outil | null>(null);
  /* 16/12/2026 (brief UI/UX, chantier 3) : « À propos de cette liste » dans une feuille ; « Je suis… / Je veux… » : une des trois entrées du téléphone (23/12/2026). */
  const [aPropos, setAPropos] = useState(false);
  const [vue, setVue] = useState<Vue>("citoyen");
  const { bureau } = useBureau();
  /* De 1 024 à 1 280 px (porteur, 24/12/2026, P3) : deux colonnes. La troisième, la fiche, serrait les deux autres ; chaque service porte alors
     sa fiche entière et son lien, comme sur téléphone. */
  const { width } = useWindowDimensions();
  const trois = bureau && width > XL;
  const systeme = useMemo(systemeDeLAppareil, []);
  const teinteDe = useTeinteOutil();
  /* Le thème « Professionnels / par métier » montre la seule section des pros ; un thème citoyen, sa catégorie. */
  const base = theme === PRO ? OUTILS.filter(o => o.public === "pro") : OUTILS;
  const retenus = filtrerOutils(selectionner(base, { profil, besoin, categorie: theme === PRO ? null : theme }), recherche);
  const sections = parSection(retenus, LISTE.categories, LISTE.metiers);
  const besoins = profil ? besoinsPour(OUTILS, profil, ORDRE_BESOINS) : [];
  const actif = Boolean(profil || besoin || theme || recherche.trim());
  const fiche = trois ? (choisi && retenus.some(o => o.id === choisi.id) ? choisi : retenus[0] || null) : null;
  const toutEffacer = () => { setProfil(null); setBesoin(null); setTheme(null); setRecherche(""); };
  const THEMES = [...LISTE.categories, PRO];

  /* 16/12/2026 (brief UI/UX, chantier 3) : la couverture tient sur une ligne, toujours visible (non-exhaustivité) ; le
     détail (compte, ce qui manque, d'où viennent les adresses, non-affiliation) est dans « À propos de cette liste ». */
  const tete = (
    <View style={{ gap: PAS * 2 }}>
      <Question etiquette="Services publics" question="Démarches" sous="Les sites officiels de l'administration, au même endroit." />
      <Pressable testID="couverture-outils" onPress={() => setAPropos(true)} accessibilityRole="button"
        accessibilityLabel={`${OUTILS.length} services publics, liste non exhaustive. À propos de cette liste`}
        style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, alignSelf: "flex-start", ...enfonce(pressed) })}>
        <Text style={[TYPO.note, { color: couleurs.encre }]}>{OUTILS.length} services publics, liste non exhaustive</Text>
        <Ionicons name="information-circle-outline" size={22} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
      </Pressable>
    </View>
  );
  const champ = (
    <View style={{ justifyContent: "center", alignSelf: "stretch", width: "100%" }}>
      <TextInput autoComplete="off" inputMode="search" returnKeyType="search" value={recherche} onChangeText={setRecherche} placeholder="Impôts, PAC, marché public..."
        placeholderTextColor={couleurs.sourd} accessibilityLabel="Rechercher un service public" autoCorrect={false}
        style={{ width: "100%", minHeight: 48, borderWidth: 1, borderColor: TRAIT_FORT, borderRadius: 999, paddingHorizontal: 16, paddingRight: recherche ? 96 : 16,
          color: couleurs.encre, backgroundColor: couleurs.carte, fontSize: 16 }} />
      {recherche.length > 0 ? (
        <Pressable onPress={() => setRecherche("")} accessibilityRole="button" accessibilityLabel="Effacer la recherche"
          style={({ pressed }) => ({ position: "absolute", right: 4, minHeight: 44, paddingHorizontal: 16, borderRadius: 999, justifyContent: "center", ...enfonce(pressed) })}>
          <Text style={[TYPO.note, { color: couleurs.encre }]}>Effacer</Text>
        </Pressable>
      ) : null}
    </View>
  );
  /* 16/12/2026 (brief UI/UX, chantier 3) : les tuiles par thème d'abord (couleur de la catégorie, nom écrit, ADR 0014) ;
     « Je suis… / Je veux… » devient un accès secondaire, replié, au lieu de deux rangées de pastilles en tête. */
  const grille = (
    <View style={{ gap: PAS * 2 }}>
      <Text style={TYPO.etiquette} {...niveauTitre(2)}>Par thème</Text>
      <View testID="grille-themes" style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2 }}>
        {THEMES.map(t => {
          const n = t === PRO ? OUTILS.filter(o => o.public === "pro").length : OUTILS.filter(o => o.public !== "pro" && o.categorie === t).length;
          const on = theme === t;
          return (
            <Pressable key={t} onPress={() => setTheme(on ? null : t)} testID={`theme-${t}`} accessibilityRole="button" accessibilityState={{ selected: on }} aria-pressed={on}
              accessibilityLabel={`${t}, ${n} service${n > 1 ? "s" : ""}`}
              style={({ pressed }) => ({ width: bureau ? "100%" : "48%", flexGrow: 1, minHeight: 56, flexDirection: "row", alignItems: "center", gap: PAS * 2,
                paddingHorizontal: PAS * 3, paddingVertical: PAS * 2, borderRadius: RAYON.bloc, borderWidth: on ? 2 : 1, borderColor: on ? couleurs.encre : couleurs.trait,
                backgroundColor: (t === PRO ? null : teinteDe(t)) || couleurs.carte, ...enfonce(pressed) })}>
              <Ionicons name={ICONE[t] || "apps-outline"} size={18} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
              <Text style={[TYPO.note, { flex: 1, color: couleurs.encre, fontFamily: POLICE.texteMoyen }]}>{t}</Text>
              <Text style={[TYPO.micro, { color: couleurs.encre }]}>{n}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
  const profilRemplit = profil ? `${libelle(PROFILS, profil)}${besoin ? ` · ${libelle(BESOINS, besoin)}` : ""}` : null;
  const choixProfil = (
    <View testID="choix-profil" style={{ gap: PAS * 2 }}>
      <Text style={TYPO.etiquette} {...niveauTitre(3)}>Je suis…</Text>
      <Rangee bureau={bureau}>
        {PROFILS.map(([k, t]) => <Puce key={k} texte={t} on={profil === k} testID={`profil-${k}`}
          onPress={() => { setProfil(profil === k ? null : k); setBesoin(null); }} />)}
      </Rangee>
      {profil ? (
        <>
          <Text style={TYPO.etiquette} {...niveauTitre(3)}>Je veux…</Text>
          <Rangee bureau={bureau}>
            {besoins.map(k => <Puce key={k} texte={libelle(BESOINS, k)} on={besoin === k} testID={`besoin-${k}`} onPress={() => setBesoin(besoin === k ? null : k)} />)}
          </Rangee>
        </>
      ) : null}
    </View>
  );
  const parcours = (
    <View style={{ gap: PAS * 3 }}>
      {grille}
      <View testID="ouvrir-profil" style={{ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, paddingHorizontal: PAS * 3,
        borderRadius: RAYON.bloc, borderWidth: 1, borderColor: FILET.n2, backgroundColor: couleurs.carte }}>
        <Ionicons name="person-outline" size={18} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
        <Text style={[TYPO.corps, { flex: 1, fontFamily: POLICE.texteMoyen }]}>{profilRemplit ? `Par profil : ${profilRemplit}` : "Par profil : je suis…, je veux…"}</Text>
      </View>
      {choixProfil}
      {actif ? (
        <Pressable onPress={toutEffacer} accessibilityRole="button" testID="effacer-choix"
          style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start", ...enfonce(pressed) })}>
          <Text style={TYPO.lien}>Tout effacer</Text>
        </Pressable>
      ) : null}
    </View>
  );
  /* 22/12/2026 (brief du porteur) : au-delà de la sélection de Repère, la liste officielle de la DINUM, sur son écran ; le mot
     déjà tapé la suit. */
  const versDemarches = (
    <View testID="bloc-demarches" style={{ gap: PAS, paddingHorizontal: PAS * 4, paddingVertical: PAS * 3, borderRadius: RAYON.bloc, borderWidth: 1, borderColor: FILET.n2, backgroundColor: couleurs.carte }}>
      <Text style={TYPO.etiquette} {...niveauTitre(2)}>Démarches de l'État (DINUM)</Text>
      <Text style={TYPO.note}>Une liste officielle, distincte des services choisis par Repère sur cette page.</Text>
      <LienFleche testID="vers-demarches" icone="document-text-outline"
        texte={recherche.trim() ? `Y chercher « ${recherche.trim()} »` : "Ouvrir la liste des démarches"}
        onPress={() => router.push({ pathname: "/demarches", params: recherche.trim() ? { q: recherche.trim() } : {} })} />
    </View>
  );
  /* 24/12/2026 (Bloc 4) : les dates et les démarches du vote, sans candidat ni programme. */
  const versElections = (
    <View testID="bloc-elections" style={{ gap: PAS, paddingHorizontal: PAS * 4, paddingVertical: PAS * 3, borderRadius: RAYON.bloc, borderWidth: 1, borderColor: FILET.n2, backgroundColor: couleurs.carte }}>
      <Text style={TYPO.etiquette} {...niveauTitre(2)}>Voter, être aidé, donner son avis</Text>
      <LienFleche testID="vers-elections" icone="calendar-outline" texte="Quand voter, et comment ?" onPress={() => router.push("/elections")} />
      <LienFleche testID="vers-aides" icone="chatbox-ellipses-outline" texte="Aides et consultations" onPress={() => router.push("/aides-consultations")} />
    </View>
  );
  const resultats = sections.length === 0 ? (
    <Vide icone="search-outline" titre={recherche.trim() ? `Aucun service ne correspond à « ${recherche.trim()} ».` : "Aucun service pour ce choix."}
      corps="Essayez un autre mot ou un autre choix, ou cherchez votre démarche sur le site officiel de l'administration."
      lien={{ texte: "Ouvrir Service Public", url: "https://www.service-public.gouv.fr" }} />
  ) : (
    <View style={{ gap: PAS * 6 }}>
      {sections.map(sec => (
        <View key={sec.section} testID={`section-${sec.section}`} style={{ gap: PAS * 4 }}>
          <View style={{ gap: PAS }}>
            <Text style={TYPO.section} {...niveauTitre(2)}>{sec.section === "pro" ? PRO : "Pour tous"}</Text>
            {sec.section === "pro" ? <Text style={TYPO.note}>Les sites de l'État et des organismes publics pour exercer un métier : formalités, déclarations, aides.</Text> : null}
          </View>
          {sec.groupes.map(g => (
            <View key={g.categorie} style={{ gap: PAS * 3 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2 }}>
                <Ionicons name={ICONE[sec.section === "pro" ? PRO : g.categorie] || "apps-outline"} size={20} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
                <Text style={TYPO.etiquette} {...niveauTitre(3)}>{g.categorie}</Text>
              </View>
              <View style={{ flexDirection: bureau ? "row" : "column", flexWrap: "wrap", gap: PAS * 3 }}>
                {g.outils.map(o => (
                  <View key={o.id} style={bureau ? { width: "48%", flexGrow: 1 } : undefined}>
                    <CarteOutil o={o} systeme={systeme} bureau={trois} teinte={o.public === "pro" ? null : teinteDe(o.categorie)}
                      choisir={trois ? setChoisi : undefined} choisi={fiche?.id === o.id} />
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
  const pied = (
    <Text style={TYPO.micro}>
      Liste établie par Repère, qui n'est affilié à aucun de ces services. Profils, besoins, thèmes et métiers : regroupement fait par Repère. Catégories dans un ordre fixe, services par ordre alphabétique. Adresses vérifiées le {dateFr(LISTE.verifie_le)}.
    </Text>
  );
  const feuille = <AProposListe visible={aPropos} fermer={() => setAPropos(false)} pied={pied} />;
  /* Ordinateur : la page défile en entier ; panneaux sans défilement interne (porteur, 10/12/2026). */
  if (bureau) return (
    <EcranBureau testID="page-outils" defile>
      {tete}
      {feuille}
      {!trois ? (
        <Colonnes parts={[1, 2]} testID="colonnes-outils">
          <Panneau statique testID="panneau-parcours">{champ}{parcours}{versElections}{versDemarches}<SitesEtat /></Panneau>
          <Panneau statique testID="panneau-resultats">{resultats}{pied}</Panneau>
        </Colonnes>
      ) : <Colonnes parts={[3, 5, 4]} testID="colonnes-outils">
        <Panneau statique testID="panneau-parcours">{champ}{parcours}{versElections}{versDemarches}<SitesEtat /></Panneau>
        <Panneau statique testID="panneau-resultats">{resultats}</Panneau>
        <Panneau statique testID="panneau-fiche">
          {fiche ? <CarteOutil o={fiche} systeme={systeme} bureau={false} teinte={fiche.public === "pro" ? null : teinteDe(fiche.categorie)} /> : <Text style={TYPO.note}>Choisissez un service pour voir sa fiche.</Text>}
          {fiche?.verification ? <Text style={TYPO.micro}>{`Adresse citée par : ${fiche.verification.page} (vérifié le ${dateFr(fiche.verification.le)}).`}</Text> : null}
          {pied}
        </Panneau>
      </Colonnes>}
    </EcranBureau>
  );
  /* Téléphone (porteur, 23/12/2026) : la recherche porte sur tout ; sans mot tapé, l'entrée choisie. */
  const vide = resultats;
  return (
    <Page sansDate>
      {tete}
      {champ}
      {recherche.trim() ? <ResultatsOutils outils={trier(filtrerOutils(OUTILS, recherche))} systeme={systeme} vide={vide} /> : (
        <View style={{ gap: PAS * 4 }}>
          <ChoixVue vue={vue} choisir={v => { setVue(v); if (v !== "profil") toutEffacer(); }} />
          {vue === "profil" ? (
            <>
              {choixProfil}
              {profil ? <ResultatsOutils outils={trier(retenus)} systeme={systeme} vide={vide} /> : <Text style={TYPO.note}>Choisissez ce qui vous ressemble : seuls les services utiles restent.</Text>}
            </>
          ) : <ThemesOutils key={vue} groupes={vue === "pro" ? parFamille(OUTILS) : parCategorie(OUTILS, LISTE.categories)} systeme={systeme} icone={c => ICONE[c] || "apps-outline"} teinte={c => vue === "pro" ? null : teinteDe(c)} />}
        </View>
      )}
      {/* Téléphone : une ligne, sans cadre ; la page reste sous deux écrans (porteur, 23/12/2026). */}
      <GroupeLiens>
      <LienFleche testID="vers-elections" icone="calendar-outline" texte="Élections : quand voter, et comment ?" onPress={() => router.push("/elections")} />
      <LienFleche testID="vers-aides" icone="chatbox-ellipses-outline" texte="Aides et consultations" onPress={() => router.push("/aides-consultations")} />
      {/* 25/12/2026 : les démarches passent du cadre à la ligne, pour que la nouvelle ligne n'allonge pas la page. */}
      <LienFleche testID="vers-demarches" icone="document-text-outline"
        texte={recherche.trim() ? `Chercher « ${recherche.trim()} » dans les démarches de l'État (DINUM)` : "Démarches de l'État : la liste officielle (DINUM)"}
        onPress={() => router.push({ pathname: "/demarches", params: recherche.trim() ? { q: recherche.trim() } : {} })} />
      </GroupeLiens>
      <SitesEtat />
      <Text style={TYPO.micro}>Repère n'est affilié à aucun de ces services et ne leur transmet rien.</Text>
      {feuille}
    </Page>
  );
}

/* « À PROPOS DE CETTE LISTE » (16/12/2026, brief UI/UX, chantier 3) : le détail de la couverture, sorti de la page. Le
   compte réel, ce qui n'y est pas, la confidentialité (Repère ne connecte à rien), la non-affiliation et la date de
   vérification des adresses. */
function AProposListe({ visible, fermer, pied }: { visible: boolean; fermer: () => void; pied: ReactNode }) {
  const marges = useSafeAreaInsets();
  if (!visible) return null;
  return (
    <Modal aria-label="À propos de cette liste" visible transparent animationType="slide" onRequestClose={fermer}>
      {/* Le fond assombri : la page reste devinée derrière, un toucher ferme la feuille. */}
      {/* 22/12/2026 : retour d'appui (garde appui.test.mjs) — le voile fonce un peu sous le doigt avant de fermer. */}
      <Pressable onPress={fermer} accessibilityLabel="Fermer"
        style={({ pressed }) => ({ flex: 1, backgroundColor: couleurs.encre, opacity: pressed ? 0.35 : 0.25 /* voile de fond */ })} />
      <View testID="a-propos-outils" style={{ maxHeight: "80%", backgroundColor: couleurs.sol, borderTopLeftRadius: RAYON.carte, borderTopRightRadius: RAYON.carte,
        borderWidth: 1, borderColor: couleurs.trait, paddingBottom: marges.bottom + PAS * 4 }}>
        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: PAS * 6, paddingTop: PAS * 3 }}>
          <Text style={[TYPO.section, { flex: 1 }]} {...niveauTitre(2)}>À propos de cette liste</Text>
          <Pressable onPress={fermer} accessibilityRole="button" accessibilityLabel="Fermer « À propos de cette liste »"
            style={({ pressed }) => ({ minHeight: CIBLE, minWidth: CIBLE, alignItems: "center", justifyContent: "center", ...enfonce(pressed) })}>
            <Ionicons name="close" size={24} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
          </Pressable>
        </View>
        <ScrollView {...MARQUE_DEFILEMENT} contentContainerStyle={{ paddingHorizontal: PAS * 6, gap: PAS * 3 }}>
          <Text testID="couverture-detail" style={TYPO.corps}>{LISTE.couverture}</Text>
          <Text style={TYPO.corps}>Repère ne vous connecte à rien : chaque lien ouvre le service lui-même, et Repère n'envoie rien à ces services.</Text>
          {pied}
        </ScrollView>
      </View>
    </Modal>
  );
}
