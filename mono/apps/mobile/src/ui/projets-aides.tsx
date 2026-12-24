/* LES PROJETS AIDÉS PAR L'ÉTAT — aperçu dans Finances et liste complète (porteur, 16/12/2026, chantier 1).
 *
 * Avant : une ligne « 22 projets aidés par l'État › » tout en bas de Finances, puis une pile de cartes grises à en-tête
 * en capitales (« 2025 · AIDE DOTATION… »), l'intitulé sans accents entre guillemets et la même phrase répétée sous
 * chaque projet. Ici :
 *  - l'APERÇU remonte sous le chiffre héros : compteur, somme des aides (calcul Repère), deux projets récents, et la
 *    ligne « Voir les N projets aidés par l'État → » ;
 *  - la LISTE : filtres compacts (thème, année, dispositif) et recherche, puis une ligne scannable par projet (icône de
 *    thème, titre accentué, année et dispositif, montant de l'État, part du coût). Toucher une ligne la déplie : intitulé
 *    officiel mot pour mot, phrase du site, coût, dispositif en toutes lettres, rattachement, limites.
 * REFONTE DU 23/12/2026 (porteur : « ergonomie horrible, défilement trop long », ADR 0029, à valider) :
 *  - l'aperçu : la somme en grand, puis trois projets qui se feuillettent ; chacun ouvre SA fiche ;
 *  - la liste : une ligne par projet (titre, montant, part), par année ; les filtres derrière un bouton ;
 *  - la fiche d'un projet : montant, part du coût en barre, ce qu'est l'aide, intitulé officiel, et sa carte de partage.
 * Titres accentués et thèmes : décisions du porteur du 16/12/2026, appliquées par src/lib/projets.ts et dites à l'écran.
 * Aucune couleur neuve (invariant 7) : l'interface reste neutre, l'icône porte le thème, le nom du thème est écrit. */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { FlatList, Modal, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { correspond, dateFr, euros, financementProjet, montantCourt, motsCible, motsRecherche, NOTE_FINANCEMENT, noteRattachement, phraseProjetLocal } from "@repere/core";
import { Carte, Vide } from "../lib/composants";
import { CIBLE, couleurs, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { TRAIT_FORT } from "../lib/palette";
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";
import { accentsAjoutes, apercuProjets, donneesIncompletes, filtrerProjets, themeProjet, themesPresents, titreProjet, totalAides, type Projet } from "../lib/projets";
import { LienFleche } from "./liens-premium";
import { BulleSource, PastilleSource } from "./source";
import { PartagerCarte } from "./partage/bouton-partage";
import { ProjetStory } from "./partage/variantes/projet.story";
import { enfonce } from "./mouvement";
import { niveauTitre } from "./titre";
import type { InfoSource } from "./source";

const sansAccents = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const pluriel = (n: number, un: string, plusieurs: string) => `${n.toLocaleString("fr-FR")} ${n > 1 ? plusieurs : un}`;
/* « 2024 à 2025 », « 2025 » : les années réellement présentes, jamais celles qu'on attendrait. */
function periode(liste: Projet[]) {
  const ans = [...new Set(liste.map(p => p.annee))].sort();
  return ans.length ? (ans.length === 1 ? String(ans[0]) : `${ans[0]} à ${ans[ans.length - 1]}`) : "";
}

function IconeTheme({ intitule, taille = 18 }: { intitule: string; taille?: number }) {
  return (
    <View style={{ width: taille + 18, height: taille + 18, borderRadius: (taille + 18) / 2, alignItems: "center", justifyContent: "center", backgroundColor: couleurs.voile }}>
      <Ionicons name={themeProjet(intitule).icone} size={taille} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
    </View>
  );
}

/* ---------------------------------------------------------------- l'aperçu */
export function ApercuProjets({ liste, nom, ouvrir, source }: { liste: Projet[]; nom: string; ouvrir: (index?: number) => void; source: InfoSource | null }) {
  const exemples = apercuProjets(liste, 3);
  const total = montantCourt(totalAides(liste));
  return (
    <Carte echelon="ville" titre="Projets aidés par l'État">
      <View testID="apercu-projets" style={{ gap: PAS * 3 }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
          <View style={{ flex: 1, gap: 2 }}>
            {total ? <Text style={[TYPO.stat, { fontVariant: ["tabular-nums"] }]}>{total.texte}</Text> : null}
            <Text style={[TYPO.corps, { color: couleurs.encre }]}>{`${pluriel(liste.length, "projet financé", "projets financés")} à ${nom}`}</Text>
            {total ? <Text style={TYPO.micro}>{`Part de l'État, ${periode(liste).replace(/^(\d{4}) à/, "de $1 à")} (somme : calcul Repère)`}</Text> : null}
          </View>
          <BulleSource source={source} testID="bulle-projets" />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: PAS * 2 }} style={{ marginHorizontal: -PAS * 2 }}>
          {exemples.map((p, i) => {
            const f = financementProjet(p), m = montantCourt(p.subvention);
            return (
              <Pressable key={i} testID="exemple-projet" onPress={() => ouvrir(liste.indexOf(p))} accessibilityRole="button" accessibilityLabel={`${titreProjet(p.intitule)}, ${euros(p.subvention)} de l'État en ${p.annee}. ${f && f.partPct !== null ? `${f.partPct} % du coût` : "Coût total non exploitable"}. Ouvrir la fiche`}
                style={({ pressed }) => ({ width: 250, padding: PAS * 3, gap: PAS * 2, borderRadius: RAYON.bloc, backgroundColor: couleurs.sol, borderWidth: 1, borderColor: couleurs.trait, ...enfonce(pressed) })}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2 }}>
                  <Ionicons name={themeProjet(p.intitule).icone} size={18} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
                  <Text style={[TYPO.micro, { flex: 1 }]}>{p.annee}</Text>
                  <Text style={[TYPO.note, { color: couleurs.encre, fontFamily: POLICE.texteGras, fontVariant: ["tabular-nums"] }]}>{m ? m.texte : euros(p.subvention)}</Text>
                </View>
                <Text style={[TYPO.note, { flex: 1, color: couleurs.encre }]}>{titreProjet(p.intitule)}</Text>
                <BarrePart part={f ? f.partPct : null} />
              </Pressable>
            );
          })}
        </ScrollView>
        {/* La ligne de la décision C11 (01/12/2026), devenue le bouton de l'aperçu. */}
        <LienFleche texte={liste.length > 1 ? `Voir les ${liste.length} projets` : "Voir le projet"} icone="construct-outline" role="button"
          etiquette={`Voir les ${liste.length} ${liste.length > 1 ? "projets aidés" : "projet aidé"} par l'État`} onPress={() => ouvrir()} testID="voir-projets" gras />
      </View>
    </Carte>
  );
}

/* La part du coût, en barre ET en toutes lettres ; coût absent ou incohérent : la phrase le dit, jamais une barre vide. */
function BarrePart({ part }: { part: number | null }) {
  if (part === null) return <Text style={TYPO.micro}>Coût total non exploitable</Text>;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2 }}>
      <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: couleurs.voile, overflow: "hidden" }}>
        <View style={{ width: `${Math.max(2, part)}%`, height: 6, borderRadius: 3, backgroundColor: couleurs.encre }} />
      </View>
      <Text style={TYPO.micro}>{`${part} % du coût`}</Text>
    </View>
  );
}

/* ---------------------------------------------------------------- une puce de filtre */
function Puce({ texte, on, onPress, etiquette }: { texte: string; on: boolean; onPress: () => void; etiquette?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} aria-pressed={on} accessibilityLabel={etiquette ?? texte}
      style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", paddingHorizontal: PAS * 4, borderRadius: RAYON.pastille,
        borderWidth: on ? 0 : 1, borderColor: couleurs.trait, backgroundColor: on ? couleurs.encre : couleurs.carte, ...enfonce(pressed) })}>
      <Text style={{ fontSize: 14, fontFamily: POLICE.texteMoyen, color: on ? couleurs.sol : couleurs.encre }}>{texte}</Text>
    </Pressable>
  );
}
function Rangee({ titre, children }: { titre: string; children: ReactNode }) {
  /* Téléphone : une rangée qui glisse ; écran large : les puces passent à la ligne, toutes visibles. */
  const large = useWindowDimensions().width >= 700;
  return (
    <View style={{ gap: PAS }}>
      <Text style={TYPO.micro}>{titre}</Text>
      {large ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2 }}>{children}</View>
        : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: PAS * 2, paddingRight: PAS * 4 }}>{children}</ScrollView>}
    </View>
  );
}

/* ---------------------------------------------------------------- une ligne de projet */
function LigneProjet({ p, ouvrir, premier }: { p: Projet; ouvrir: () => void; premier: boolean }) {
  const f = financementProjet(p), th = themeProjet(p.intitule), titre = titreProjet(p.intitule), m = montantCourt(p.subvention);
  return (
    <Pressable testID="ligne-projet" onPress={ouvrir} accessibilityRole="button"
      accessibilityLabel={`${titre}. ${p.annee}, ${p.dispositif}, ${th.theme}. ${euros(p.subvention)} de l'État${f && f.partPct !== null ? `, ${f.partPct} % du coût` : ""}. Ouvrir la fiche`}
      style={({ pressed }) => ({ minHeight: 64, flexDirection: "row", alignItems: "center", gap: PAS * 3, paddingVertical: PAS * 2, borderTopWidth: premier ? 0 : 1, borderTopColor: couleurs.trait, ...enfonce(pressed) })}>
      <IconeTheme intitule={p.intitule} taille={16} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[TYPO.note, { color: couleurs.encre, fontFamily: POLICE.texteMoyen }]}>{titre}</Text>
        <Text style={TYPO.micro}>{th.theme}</Text>
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <Text style={[TYPO.note, { color: couleurs.encre, fontFamily: POLICE.texteGras, fontVariant: ["tabular-nums"] }]}>{m ? m.texte : euros(p.subvention)}</Text>
        {f && f.partPct !== null ? <Text style={TYPO.micro}>{`${f.partPct} % du coût`}</Text> : null}
      </View>
    </Pressable>
  );
}

/* ---------------------------------------------------------------- la fiche d'un projet */
function FicheProjet({ p, nom, nomDe, source, retour, fermer }: { p: Projet; nom: string; nomDe: (c: string) => string; source: InfoSource | null; retour: () => void; fermer: () => void }) {
  const f = financementProjet(p), th = themeProjet(p.intitule), titre = titreProjet(p.intitule), m = montantCourt(p.subvention);
  const rond = { minHeight: CIBLE, minWidth: CIBLE, alignItems: "center" as const, justifyContent: "center" as const };
  const carte = { etiquette: `Partager : ${titre}`, repli: `${titre}\n${phraseProjetLocal(p, nom)}`,
    rendu: (ref: Parameters<typeof ProjetStory>[0]["refCarte"]) => <ProjetStory refCarte={ref} commune={nom} annee={p.annee} montant={euros(p.subvention)} titre={titre}
      aide={nomDe(p.dispositif)} cout={f && f.cout ? euros(f.cout) : ""} part={f ? f.partPct : null} maj={source && source.maj ? dateFr(source.maj) : ""} /> };
  const manque = donneesIncompletes(p, source);
  return (
    <View testID="fiche-projet" style={{ flex: 1, backgroundColor: couleurs.sol }}>
      <View style={{ width: "100%", maxWidth: 760, alignSelf: "center", flexDirection: "row", alignItems: "center", paddingHorizontal: PAS * 3 }}>
        <Pressable onPress={retour} accessibilityRole="button" accessibilityLabel="Revenir à tous les projets" style={({ pressed }) => ({ ...rond, flexDirection: "row", gap: PAS, paddingHorizontal: PAS * 2, ...enfonce(pressed) })}>
          <Ionicons name="chevron-back" size={22} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
          <Text style={[TYPO.corps, { color: couleurs.encre }]}>Tous les projets</Text>
        </Pressable>
        <View style={{ flex: 1 }} />
        {manque ? null : <PartagerCarte enTete {...carte} />}
        <Pressable onPress={fermer} accessibilityRole="button" accessibilityLabel="Fermer les projets" style={({ pressed }) => ({ ...rond, ...enfonce(pressed) })}>
          <Ionicons name="close" size={24} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
        </Pressable>
      </View>
      <ScrollView {...MARQUE_DEFILEMENT} contentContainerStyle={{ width: "100%", maxWidth: 760, alignSelf: "center", padding: PAS * 6, paddingTop: PAS * 2, gap: PAS * 6 }}>
        <View style={{ gap: PAS * 2 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2 }}>
            <Ionicons name={th.icone} size={18} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
            <Text style={TYPO.note}>{`${th.theme} · ${nom} · ${p.annee}`}</Text>
          </View>
          <Text testID="fiche-projet-titre" style={TYPO.question} {...niveauTitre(2)}>{titre}</Text>
        </View>
        <View style={{ padding: PAS * 6, gap: PAS * 3, borderRadius: RAYON.carte, backgroundColor: couleurs.carte }}>
          <View>
            <Text style={[TYPO.stat, { fontVariant: ["tabular-nums"] }]}>{euros(p.subvention)}</Text>
            <Text style={TYPO.note}>apportés par l'État</Text>
          </View>
          {f && f.partPct !== null ? (
            <View testID="part-projet" style={{ gap: PAS * 2 }}>
              <View style={{ height: 12, borderRadius: 6, backgroundColor: couleurs.trait, overflow: "hidden" }}>
                <View style={{ width: `${Math.max(2, f.partPct)}%`, height: 12, borderRadius: 6, backgroundColor: couleurs.encre }} />
              </View>
              <Text style={[TYPO.corps, { color: couleurs.encre }]}><Text style={{ fontFamily: POLICE.texteGras }}>{`${f.partPct} € sur 100 €`}</Text> du coût déclaré viennent de l'État (calcul Repère).</Text>
              <Text style={TYPO.note}>{`Coût total déclaré : ${euros(f.cout)}. ${NOTE_FINANCEMENT}`}</Text>
            </View>
          ) : <Text style={TYPO.note}>{f && f.cout ? `Coût total déclaré : ${euros(f.cout)}. Il ne permet pas de calculer la part de l'État.` : "Le coût total n'est pas publié pour ce projet."}</Text>}
        </View>
        <View testID="detail-projet" style={{ gap: PAS * 2 }}>
          {/* La phrase du site, mot pour mot (meme-verite.mjs). */}
          <Text style={TYPO.corps}>{phraseProjetLocal(p, nom)}</Text>
          <Text style={TYPO.note}>{`Aide : ${nomDe(p.dispositif)}.`}</Text>
          {manque ? <Text testID="projet-incomplet" style={TYPO.note}>{`Données incomplètes : ${manque}. Repère ne propose pas de carte à partager pour ce projet.`}</Text> : null}
          {noteRattachement(p) ? <Text style={TYPO.note}>{noteRattachement(p)}</Text> : null}
          <Text style={TYPO.micro}>{"Intitulé officiel : "}<Text style={{ color: couleurs.encre }}>{`« ${p.intitule} »`}</Text>{accentsAjoutes(p.intitule) ? " (accents ajoutés par Repère dans le titre)." : "."}</Text>
          <Text style={TYPO.micro}>{`Thème « ${th.theme} » : attribué par Repère d'après l'intitulé.`}</Text>
          <PastilleSource source={source} />
        </View>
      </ScrollView>
    </View>
  );
}

/* ---------------------------------------------------------------- la liste complète */
export function ToutesLesAides({ ouvert, fermer, liste, nom, nomDe, depart = "", source, projet = null }: {
  ouvert: boolean; fermer: () => void; liste: Projet[]; nom: string; nomDe: (code: string) => string; depart?: string; source: InfoSource | null;
  /* Le projet touché dans l'aperçu : sa fiche s'ouvre directement. */
  projet?: number | null;
}) {
  /* V10 P0-2 : venue de la recherche (« école Melun »), la feuille s'ouvre déjà filtrée sur le sujet cherché. */
  const [q, setQ] = useState(depart);
  const [theme, setTheme] = useState<string | null>(null);
  const [annee, setAnnee] = useState<number | null>(null);
  const [dispositif, setDispositif] = useState<string | null>(null);
  const [fiche, setFiche] = useState<number | null>(projet);
  useEffect(() => { if (ouvert) setFiche(projet); }, [ouvert, projet]);
  const [reglages, setReglages] = useState(false);
  const marges = useSafeAreaInsets();
  const themes = useMemo(() => themesPresents(liste), [liste]);
  const annees = useMemo(() => [...new Set(liste.map(p => p.annee))].sort((a, b) => b - a), [liste]);
  const dispositifs = useMemo(() => [...new Set(liste.map(p => p.dispositif).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr")), [liste]);
  const indexes = liste.map((p, i) => ({ p, i }));
  const filtres = indexes.filter(({ p }) => filtrerProjets([p], { theme, annee, dispositif }).length
    /* Le texte tapé tel quel, ou chaque mot au début d'un mot de l'intitulé (« école numérique », comme la recherche). */
    && (!q.trim() || sansAccents(String(p.intitule || "")).includes(sansAccents(q.trim())) || correspond(motsRecherche(q), motsCible(String(p.intitule || "")))));
  const total = montantCourt(totalAides(filtres.map(x => x.p)));
  const effacer = () => { setQ(""); setTheme(null); setAnnee(null); setDispositif(null); };
  const choix = [theme, annee, dispositif].filter(x => x !== null).length;
  return (
    <Modal aria-label="Projets aidés par l'État" visible={ouvert} animationType="slide" onRequestClose={() => (fiche !== null ? setFiche(null) : fermer())} transparent={false}>
      <View style={{ flex: 1, backgroundColor: couleurs.sol, paddingTop: marges.top + PAS * 3, paddingBottom: marges.bottom }}>
        {/* La liste reste montée sous la fiche : on y revient où on l'avait laissée. */}
        <View style={[{ flex: 1 }, fiche !== null && { display: "none" }]}>
        <View style={{ width: "100%", maxWidth: 760, alignSelf: "center", paddingHorizontal: PAS * 6, gap: PAS * 3 }}>
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: PAS * 2 }}>
            <View style={{ flex: 1 }}>
              <Text style={TYPO.reponse} {...niveauTitre(2)}>Projets aidés par l'État</Text>
              <Text style={TYPO.micro}>{`${nom} · ${periode(liste)}`}</Text>
            </View>
            <Pressable onPress={fermer} accessibilityRole="button" accessibilityLabel="Fermer la liste des projets"
              style={({ pressed }) => ({ minHeight: CIBLE, minWidth: CIBLE, alignItems: "center", justifyContent: "center", marginTop: -PAS * 2, marginRight: -PAS * 3, ...enfonce(pressed) })}>
              <Ionicons name="close" size={24} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
            </Pressable>
          </View>
          <View style={{ flexDirection: "row", gap: PAS * 2 }}>
            <TextInput value={q} onChangeText={setQ} placeholder="Rechercher un projet" placeholderTextColor={couleurs.sourd}
              accessibilityLabel="Rechercher un projet par son intitulé" testID="recherche-projets"
              style={{ flex: 1, minWidth: 0, minHeight: CIBLE, borderRadius: RAYON.pastille, borderWidth: 1, borderColor: TRAIT_FORT, backgroundColor: couleurs.carte,
                paddingHorizontal: PAS * 4, fontSize: 16, fontFamily: POLICE.texte, color: couleurs.encre }} />
            {themes.length > 1 || annees.length > 1 || dispositifs.length > 1 ? (
              <Pressable testID="ouvrir-filtres" onPress={() => setReglages(x => !x)} accessibilityRole="button" accessibilityState={{ expanded: reglages }} aria-expanded={reglages}
                accessibilityLabel={`Filtrer par thème, année ou aide${choix ? `, ${choix} choix` : ""}`}
                style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, paddingHorizontal: PAS * 4, borderRadius: RAYON.pastille, borderWidth: 1,
                  borderColor: choix ? couleurs.encre : couleurs.trait, backgroundColor: couleurs.carte, ...enfonce(pressed) })}>
                <Ionicons name="options-outline" size={18} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
                <Text style={{ fontSize: 14, fontFamily: POLICE.texteMoyen, color: couleurs.encre }}>{choix ? `Filtrer (${choix})` : "Filtrer"}</Text>
              </Pressable>
            ) : null}
          </View>
          {reglages ? (
            <View testID="filtres-projets" style={{ gap: PAS * 3 }}>
              {themes.length > 1 ? (
                <Rangee titre="Thème (regroupement fait par Repère d'après l'intitulé)">
                  <Puce texte="Tous" on={!theme} onPress={() => setTheme(null)} etiquette="Tous les thèmes" />
                  {themes.map(t => <Puce key={t} texte={t} on={theme === t} onPress={() => setTheme(theme === t ? null : t)} etiquette={`Thème ${t}`} />)}
                </Rangee>
              ) : null}
              {annees.length > 1 || dispositifs.length > 1 ? (
                <Rangee titre="Année et aide">
                  {annees.length > 1 ? annees.map(a => <Puce key={a} texte={String(a)} on={annee === a} onPress={() => setAnnee(annee === a ? null : a)} etiquette={`Année ${a}`} />) : null}
                  {dispositifs.length > 1 ? dispositifs.map(c => <Puce key={c} texte={c} on={dispositif === c} onPress={() => setDispositif(dispositif === c ? null : c)} etiquette={`Filtrer sur les aides ${nomDe(c)}`} />) : null}
                </Rangee>
              ) : null}
            </View>
          ) : null}
          <Text style={TYPO.micro} accessibilityLiveRegion="polite" testID="compte-projets">
            {`${filtres.length} projet${filtres.length > 1 ? "s" : ""}${filtres.length !== liste.length ? ` sur ${liste.length}` : ""}${total && filtres.length ? ` · ${total.texte} de l'État (calcul Repère)` : ""}`}
          </Text>
        </View>
        <FlatList
          {...MARQUE_DEFILEMENT}
          data={filtres}
          keyExtractor={x => String(x.i)}
          /* Tout rendre : une commune publie quelques dizaines d'aides par an, et la recherche du navigateur doit les trouver. */
          initialNumToRender={400}
          windowSize={21}
          keyboardShouldPersistTaps="handled"
          style={{ width: "100%", maxWidth: 760, alignSelf: "center" }}
          contentContainerStyle={{ paddingHorizontal: PAS * 6, paddingBottom: PAS * 6 }}
          ListEmptyComponent={<Vide icone="search-outline" titre={`Aucun projet publié pour ${nom} ne correspond à ces choix.`}
            corps="La recherche porte sur l'intitulé des projets aidés, avec les filtres choisis. Effacez-les pour revoir toute la liste."
            action="Tout effacer" onAction={effacer} />}
          ListFooterComponent={<View style={{ paddingTop: PAS * 2 }}><PastilleSource source={source} /></View>}
          renderItem={({ item: { p, i }, index }) => {
            /* L'année en tête de groupe : la liste suit déjà l'ordre de la source, du plus récent au plus ancien. */
            const nouvelle = index === 0 || filtres[index - 1].p.annee !== p.annee;
            return (
              <View>
                {nouvelle ? <Text style={[TYPO.etiquette, { paddingTop: index ? PAS * 6 : PAS * 3, paddingBottom: PAS }]} {...niveauTitre(3)}>{p.annee}</Text> : null}
                <LigneProjet p={p} ouvrir={() => setFiche(i)} premier={nouvelle} />
              </View>
            );
          }}
        />
        </View>
        {fiche !== null && liste[fiche] ? <FicheProjet p={liste[fiche]} nom={nom} nomDe={nomDe} source={source} retour={() => setFiche(null)} fermer={fermer} /> : null}
      </View>
    </Modal>
  );
}
