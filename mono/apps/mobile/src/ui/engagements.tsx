/* LES TROIS PAGES D'ENGAGEMENT (porteur, 27/12/2026) : Manifeste, Nos refus, Neutralité 2027. La même page pour les trois : une phrase en grand, puis des
 * cartes numérotées qui se déplient. On comprend sans déplier ; rien du texte n'est retiré, et la page sans JavaScript l'écrit en entier (sans-js.mjs). */
import { useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { router, Stack } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { dateFr, jourParis } from "@repere/core";
import { TRANSITION, useBureau } from "../lib/bureau";
import { STATUT_DATES } from "../lib/elections";
import { ECHEANCES_ELECTION } from "../lib/echeances";
import { textePublic, type CarteTexte, type CleTexte, type SectionTexte } from "../lib/textes-publics";
import { CIBLE, couleurs, DUREE, FILET, PAS, POLICE, RAYON, surface, TYPO } from "../lib/theme";
import { useTheme } from "../lib/themeChoix";
import { Details } from "./details";
import { Entree } from "./entree";
import { LienFleche } from "./liens-premium";
import { enfonce, useMouvementReduit } from "./mouvement";
import { insecable, Page } from "./page";
import { SectionsTexte } from "./page-texte";
import { niveauTitre } from "./titre";

type Icone = keyof typeof Ionicons.glyphMap;
/* Une icône par principe, dans l'ordre du Manifeste. Écrites ici et non dans le texte : la police du site ne garde que les icônes citées par le code. */
const ICONES: Icone[] = ["library-outline", "book-outline", "compass-outline", "timer-outline", "location-outline", "lock-open-outline", "link-outline", "calendar-outline"];
const typo = (t: string) => insecable(t).replace(/« /g, "«\u00a0").replace(/ »/g, "\u00a0»");
/* Écrits en toutes lettres : tests/parcours.test.mjs lit ces adresses. */
const PAGES: Record<string, () => void> = {
  "/manifeste": () => router.push("/manifeste"), "/charte-de-refus": () => router.push("/charte-de-refus"), "/neutralite-2027": () => router.push("/neutralite-2027"),
  "/sources": () => router.push("/sources"), "/candidats": () => router.push("/candidats"), "/presidentielle-2027": () => router.push("/presidentielle-2027"),
  "/gouvernance": () => router.push("/gouvernance"), "/incidents": () => router.push("/incidents"), "/correction": () => router.push("/correction"),
};

/* LA PHRASE EN GRAND. 34 px demandés par le porteur pour ces trois pages seulement ; elle suit la taille de texte choisie. */
export function PhraseHero({ etiquette, phrase, exergue }: { etiquette: string; phrase: string; exergue?: string }) {
  const f = TYPO.affiche.fontSize / 40;
  return (
    <View testID="phrase-hero" style={{ gap: PAS * 2 }}>
      <Text style={[TYPO.etiquette, { fontSize: TYPO.note.fontSize, lineHeight: TYPO.note.lineHeight }]}>{etiquette}</Text>
      <Text style={[TYPO.affiche, { maxWidth: 720, fontSize: 34 * f /* hors échelle : porteur, 27/12/2026, trois pages d'engagement */, lineHeight: 41 * f }]} {...niveauTitre(1)}>{typo(phrase)}</Text>
      {exergue ? <Text style={[TYPO.section, { color: couleurs.sourd }]}>{exergue}</Text> : null}
    </View>
  );
}

const deuxChiffres = (n: number) => String(n).padStart(2, "0");

/* LA CARTE NUMÉROTÉE : numéro, icône, titre, puis « + ». Sur ordinateur la phrase se lit sans déplier ; au téléphone elle ouvre le détail
 * (porteur, 27/12/2026 : « réduire le scrolling au max »), et le titre dit déjà le principe ou le refus. */
export function CarteNumerotee({ n, carte, genre, icone: dessin }: { n: number; carte: CarteTexte; genre: "principe" | "refus"; icone?: Icone }) {
  const [ouvert, setOuvert] = useState(false);
  const { bureau } = useBureau(), reduit = useMouvementReduit();
  const { lien } = carte, principe = carte.principe ? textePublic("manifeste").sections[0].cartes?.[carte.principe - 1] : undefined;
  const icone: Icone | undefined = genre === "refus" ? "close" : dessin;
  return (
    <View testID="carte-numerotee" style={{ ...surface(carte.cle ? 1 : 2), borderRadius: bureau ? RAYON.carte : RAYON.bloc, width: bureau ? "49%" : "100%", flexGrow: bureau ? 1 : 0 }}>
      {/* Le titre de niveau 3 contient le bouton : les deux se trouvent au lecteur d'écran. */}
      <View {...(Platform.OS === "web" ? ({ role: "heading", "aria-level": 3 } as object) : {})}>
        <Pressable onPress={() => setOuvert(o => !o)} testID="tete-carte" accessibilityRole="button" accessibilityLabel={`Numéro ${deuxChiffres(n)}, ${carte.titre}`}
          accessibilityState={{ expanded: ouvert }} aria-expanded={ouvert}
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [{ minHeight: CIBLE, flexDirection: "row", alignItems: bureau ? "flex-start" : "center", gap: bureau ? PAS * 3 : PAS * 2, borderRadius: bureau ? RAYON.carte : RAYON.bloc,
            paddingHorizontal: bureau ? PAS * 4 : PAS * 3, paddingVertical: bureau ? PAS * 4 : PAS * 2, backgroundColor: hovered ? couleurs.voile : "transparent" }, TRANSITION, enfonce(pressed)]}>
          <Text style={[bureau ? TYPO.question : TYPO.section, { minWidth: bureau ? PAS * 10 : PAS * 6, color: couleurs.sourd, fontVariant: ["tabular-nums"] }]}>{deuxChiffres(n)}</Text>
          {icone ? <Ionicons name={icone} size={bureau ? 24 : 16} color={genre === "refus" ? couleurs.sourd : couleurs.encre} style={bureau ? { marginTop: PAS } : null} accessible={false} importantForAccessibility="no" /> : null}
          <View style={{ flex: 1, minWidth: 0, gap: PAS }}>
            <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras }]}>{typo(carte.titre)}</Text>
            {bureau ? <Text style={TYPO.note}>{typo(carte.resume)}</Text> : null}
          </View>
          <View style={[{ transform: ouvert ? [{ rotate: "45deg" }] : [] }, reduit ? null : TRANSITION]}>
            <Ionicons name="add" size={bureau ? 24 : 20} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
          </View>
        </Pressable>
      </View>
      {ouvert ? (
        <Entree montee={0} duree={DUREE.onglet}>
          <View testID="detail-carte" style={{ gap: PAS * 2, paddingHorizontal: bureau ? PAS * 4 : PAS * 3, paddingBottom: PAS * 3 }}>
            {bureau ? null : <Text style={TYPO.corps}>{typo(carte.resume)}</Text>}
            {carte.detail?.map(p => <Text key={p} style={TYPO.corps}>{typo(p)}</Text>)}
            {carte.concret ? <Bloc titre="Concrètement sur Repère" texte={carte.concret} /> : null}
            {carte.pourquoi ? <Bloc titre="Pourquoi ce refus" texte={carte.pourquoi} /> : null}
            {principe ? <LienFleche inline texte={`Principe ${carte.principe} : ${principe.titre}`} onPress={PAGES["/manifeste"]} /> : null}
            {lien ? <LienFleche inline texte={lien.texte} onPress={PAGES[lien.url]} /> : null}
          </View>
        </Entree>
      ) : null}
    </View>
  );
}

function Bloc({ titre, texte }: { titre: string; texte: string }) {
  return (
    <View style={{ gap: PAS, paddingLeft: PAS * 3, borderLeftWidth: 2, borderLeftColor: FILET.n1 }}>
      <Text style={[TYPO.note, { fontFamily: POLICE.texteGras }]}>{titre}</Text>
      <Text style={TYPO.corps}>{typo(texte)}</Text>
    </View>
  );
}

/* LES DATES DE L'ÉLECTION sur une ligne de temps. Elles viennent de lib/echeances.ts, jamais recopiées ; une date passée le dit. */
function LigneDeTemps() {
  const jour = jourParis(new Date());
  const [, , tour1, tour2, , liste] = ECHEANCES_ELECTION;
  const pas = [{ quand: null, fait: "Liste officielle des candidats" }, { quand: tour1.date, fait: "Premier tour" }, { quand: tour2.date, fait: "Second tour" }];
  return (
    <View testID="ligne-de-temps" style={{ gap: PAS * 2 }}>
      <View role="list">
        {pas.map((p, i) => (
          <View key={p.fait} role="listitem" style={{ flexDirection: "row", gap: PAS * 3 }}>
            <View style={{ width: PAS * 4, alignItems: "center" }}>
              <View style={{ width: 12, height: 12, marginTop: 4, borderRadius: 6, borderWidth: 2, borderColor: couleurs.encre, backgroundColor: p.quand && p.quand < jour ? couleurs.encre : couleurs.sol }} />
              {i < pas.length - 1 ? <View style={{ flex: 1, width: 2, backgroundColor: couleurs.trait }} /> : null}
            </View>
            <Text style={[TYPO.note, { flex: 1, paddingBottom: PAS * 2 }]}>
              <Text style={{ color: couleurs.encre, fontFamily: POLICE.texteGras }}>{p.quand ? `${dateFr(p.quand)}${p.quand < jour ? " (passé)" : ""}` : liste.date ? dateFr(liste.date) : "Mars 2027, date à confirmer"}</Text>{` : ${p.fait.charAt(0).toLowerCase()}${p.fait.slice(1)}`}
            </Text>
          </View>
        ))}
      </View>
      <Text style={TYPO.micro}>{STATUT_DATES}</Text>
    </View>
  );
}

/* Des liens courts, côte à côte : une ligne au lieu d'une pile. */
function LiensCourts({ liens, testID }: { liens: { texte: string; url: string }[]; testID?: string }) {
  return <View testID={testID} style={{ flexDirection: "row", flexWrap: "wrap", columnGap: PAS * 6 }}>{liens.map(l => <LienFleche inline key={l.url} texte={l.texte} onPress={PAGES[l.url]} />)}</View>;
}

function Section({ s, icones }: { s: SectionTexte; icones?: Icone[] }) {
  const { bureau } = useBureau();
  /* Ce qui n'est pas une carte (méthode, contrôles, point à relire) est derrière son titre. */
  if (!s.cartes) return <Details titre={s.titre}><SectionsTexte sections={[s]} sansTitre /></Details>;
  return (
    <View style={{ gap: PAS * 2 }}>
      <Text style={[TYPO.section, { fontFamily: POLICE.texteGras }]} {...niveauTitre(2)}>{s.titre}</Text>
      {s.dates ? <LigneDeTemps /> : null}
      <View testID="grille-cartes" style={{ flexDirection: bureau ? "row" : "column", flexWrap: bureau ? "wrap" : "nowrap", alignItems: bureau ? "stretch" : "center", gap: bureau ? PAS * 3 : PAS }}>
        {s.cartes.map((c, i) => <CarteNumerotee key={c.titre} n={i + 1} carte={c} genre={s.genre ?? "principe"} icone={icones?.[i]} />)}
      </View>
    </View>
  );
}

export function PageEngagement({ cle }: { cle: CleTexte }) {
  useTheme();
  const t = textePublic(cle), { bureau } = useBureau();
  return (
    <Page sansDate colonnes={false}>
      <Stack.Screen options={{ title: t.etiquette }} />
      <View testID={`texte-${cle}`} style={{ maxWidth: 1040, width: "100%", gap: bureau ? PAS * 6 : PAS * 4 }}>
        <PhraseHero etiquette={cle === "manifeste" ? "Manifeste Repère" : cle === "charte-de-refus" ? "Nos refus" : t.etiquette} phrase={t.phrase ?? t.titre} exergue={t.exergue} />
        <View style={{ maxWidth: 720 }}>
          {(bureau ? t.intro : t.intro.slice(0, 1)).map(p => <Text key={p} style={[TYPO.corps, { color: couleurs.sourd }]}>{typo(p)}</Text>)}
          {bureau || t.intro.length < 2 ? null : <Details titre="Lire l'introduction en entier">{t.intro.slice(1).map(p => <Text key={p} style={[TYPO.corps, { color: couleurs.sourd }]}>{typo(p)}</Text>)}</Details>}
        </View>
        {t.sections.map(s => <Section key={s.titre} s={s} icones={cle === "manifeste" ? ICONES : undefined} />)}
        {t.signaler ? <Text style={TYPO.note}>{typo(t.signaler)}</Text> : null}
        {/* Au téléphone, le pied de page mène déjà aux deux autres pages, juste dessous. */}
        {bureau ? <LiensCourts testID="lire-aussi" liens={t.suite ?? []} /> : null}
        <Text style={TYPO.micro}>{cle === "neutralite-2027" ? `Cet engagement est écrit et daté : dernière version du ${dateFr(t.maj)}.` : `Texte mis à jour le ${dateFr(t.maj)}.`}</Text>
      </View>
    </Page>
  );
}
