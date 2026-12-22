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
 * Titres accentués et thèmes : décisions du porteur du 16/12/2026, appliquées par src/lib/projets.ts et dites à l'écran.
 * Aucune couleur neuve (invariant 7) : l'interface reste neutre, l'icône porte le thème, le nom du thème est écrit. */
import { useMemo, useState, type ReactNode } from "react";
import { FlatList, Modal, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { correspond, euros, financementProjet, montantCourt, motsCible, motsRecherche, NOTE_FINANCEMENT, noteRattachement, phraseProjetLocal } from "@repere/core";
import { Carte, Vide } from "../lib/composants";
import { CIBLE, couleurs, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";
import { accentsAjoutes, apercuProjets, filtrerProjets, themeProjet, themesPresents, titreProjet, totalAides, type Projet } from "../lib/projets";
import { LienFleche } from "./liens-premium";
import { PastilleSource } from "./source";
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
export function ApercuProjets({ liste, nom, ouvrir, source }: { liste: Projet[]; nom: string; ouvrir: () => void; source: InfoSource | null }) {
  const exemples = apercuProjets(liste, 2);
  const total = montantCourt(totalAides(liste));
  return (
    <Carte echelon="ville" titre="Projets aidés par l'État">
      <View testID="apercu-projets" style={{ gap: PAS * 2 }}>
        <View style={{ gap: 2 }}>
          <Text style={[TYPO.corps, { fontFamily: POLICE.titre, color: couleurs.encre }]}>{`${pluriel(liste.length, "projet financé", "projets financés")} à ${nom}`}</Text>
          {total ? <Text style={TYPO.micro}>{`${total.texte} de l'État, ${periode(liste).replace(/^(\d{4}) à/, "de $1 à")} (somme : calcul Repère)`}</Text> : null}
        </View>
        {exemples.map((p, i) => (
          <Pressable key={i} onPress={ouvrir} accessibilityRole="button" accessibilityLabel={`${titreProjet(p.intitule)}, ${euros(p.subvention)} de l'État en ${p.annee}. Voir tous les projets`}
            style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 3, ...enfonce(pressed) })}>
            <IconeTheme intitule={p.intitule} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[TYPO.note, { color: couleurs.encre, fontFamily: POLICE.texteMoyen }]}>{titreProjet(p.intitule)}</Text>
              <Text style={TYPO.micro}>{`${p.annee} · ${euros(p.subvention)} de l'État`}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
          </Pressable>
        ))}
        {/* La ligne de la décision C11 (01/12/2026), devenue le bouton de l'aperçu. */}
        <LienFleche texte={liste.length > 1 ? `Voir les ${liste.length} projets` : "Voir le projet"} icone="construct-outline" role="button"
          etiquette={`Voir les ${liste.length} ${liste.length > 1 ? "projets aidés" : "projet aidé"} par l'État`} onPress={ouvrir} testID="voir-projets" gras />
        <PastilleSource source={source} />
      </View>
    </Carte>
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
function LigneProjet({ p, nom, nomDe, ouvert, basculer, id }: { p: Projet; nom: string; nomDe: (c: string) => string; ouvert: boolean; basculer: () => void; id: string }) {
  const f = financementProjet(p);
  const th = themeProjet(p.intitule);
  const titre = titreProjet(p.intitule);
  return (
    <View testID="ligne-projet" style={{ borderRadius: RAYON.bloc, backgroundColor: couleurs.carte, borderWidth: 1, borderColor: couleurs.trait }}>
      <Pressable onPress={basculer} accessibilityRole="button" accessibilityState={{ expanded: ouvert }} aria-expanded={ouvert} aria-controls={id}
        accessibilityLabel={`${titre}. ${p.annee}, ${p.dispositif}, ${th.theme}. ${euros(p.subvention)} de l'État. ${ouvert ? "Replier" : "Voir le détail"}`}
        style={({ pressed }) => ({ minHeight: CIBLE, padding: PAS * 4, gap: PAS * 2, ...enfonce(pressed) })}>
        <View style={{ flexDirection: "row", gap: PAS * 3, alignItems: "flex-start" }}>
          <IconeTheme intitule={p.intitule} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[TYPO.corps, { fontFamily: POLICE.texteMoyen, color: couleurs.encre }]}>{titre}</Text>
            <Text style={TYPO.micro}>{`${p.annee} · ${p.dispositif} · ${th.theme}`}</Text>
          </View>
          <Ionicons name={ouvert ? "chevron-up" : "chevron-down"} size={18} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 3 }}>
          <Text style={[TYPO.note, { color: couleurs.encre, fontFamily: POLICE.texteGras, fontVariant: ["tabular-nums"] }]}>{`${euros(p.subvention)} de l'État`}</Text>
          {f && f.partPct !== null ? (
            <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: PAS * 2 }}>
              <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: couleurs.voile, overflow: "hidden" }}>
                <View style={{ width: `${Math.max(2, f.partPct)}%`, height: 6, borderRadius: 3, backgroundColor: couleurs.encre }} />
              </View>
              <Text style={TYPO.micro}>{`${f.partPct} % du coût`}</Text>
            </View>
          ) : null}
        </View>
      </Pressable>
      {ouvert ? (
        <View nativeID={id} testID="detail-projet" style={{ paddingHorizontal: PAS * 4, paddingBottom: PAS * 4, gap: PAS * 2 }}>
          {/* La phrase du site, mot pour mot (meme-verite.mjs). */}
          <Text style={TYPO.note}>{phraseProjetLocal(p, nom)}</Text>
          {f && f.cout ? <Text style={TYPO.note}>{`Coût total déclaré : ${euros(f.cout)}${f.partPct !== null ? ` ; part de l'État : ${f.partPct} % (calcul Repère).` : "."}`}</Text> : null}
          <Text style={TYPO.note}>{`Aide : ${nomDe(p.dispositif)}.`}</Text>
          <Text style={TYPO.micro}>{"Intitulé officiel : "}<Text style={{ color: couleurs.encre }}>{`« ${p.intitule} »`}</Text>{accentsAjoutes(p.intitule) ? " (accents ajoutés par Repère dans le titre)." : "."}</Text>
          <Text style={TYPO.micro}>{`Thème « ${th.theme} » : attribué par Repère d'après l'intitulé.`}</Text>
          {noteRattachement(p) ? <Text style={TYPO.micro}>{noteRattachement(p)}</Text> : null}
          {f && f.cout ? <Text style={TYPO.micro}>{NOTE_FINANCEMENT}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

/* ---------------------------------------------------------------- la liste complète */
export function ToutesLesAides({ ouvert, fermer, liste, nom, nomDe, depart = "", source }: {
  ouvert: boolean; fermer: () => void; liste: Projet[]; nom: string; nomDe: (code: string) => string; depart?: string; source: InfoSource | null;
}) {
  /* V10 P0-2 : venue de la recherche (« école Melun »), la feuille s'ouvre déjà filtrée sur le sujet cherché. */
  const [q, setQ] = useState(depart);
  const [theme, setTheme] = useState<string | null>(null);
  const [annee, setAnnee] = useState<number | null>(null);
  const [dispositif, setDispositif] = useState<string | null>(null);
  /* Le premier projet (le plus récent, ordre de la source) s'ouvre déjà : le détail se voit sans chercher le geste. */
  const [deplie, setDeplie] = useState<Set<number>>(() => new Set([0]));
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
  const basculer = (i: number) => setDeplie(s => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  return (
    <Modal aria-label="Projets aidés par l'État" visible={ouvert} animationType="slide" onRequestClose={fermer} transparent={false}>
      <View style={{ flex: 1, backgroundColor: couleurs.sol, paddingTop: marges.top + PAS * 3, paddingBottom: marges.bottom }}>
        <View style={{ width: "100%", maxWidth: 760, alignSelf: "center", paddingHorizontal: PAS * 6, gap: PAS * 3 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 3 }}>
            <View style={{ flex: 1 }}>
              <Text style={TYPO.question} {...niveauTitre(2)}>Projets aidés par l'État</Text>
              <Text style={TYPO.note}>{`${nom} · ${periode(liste)}`}</Text>
            </View>
            <Pressable onPress={fermer} accessibilityRole="button" accessibilityLabel="Fermer la liste des projets"
              style={({ pressed }) => ({ minHeight: CIBLE, minWidth: CIBLE, alignItems: "center", justifyContent: "center", ...enfonce(pressed) })}>
              <Ionicons name="close" size={24} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
            </Pressable>
          </View>
          <TextInput value={q} onChangeText={setQ} placeholder="Rechercher un projet" placeholderTextColor={couleurs.sourd}
            accessibilityLabel="Rechercher un projet par son intitulé" testID="recherche-projets"
            style={{ minHeight: CIBLE, borderRadius: RAYON.pastille, borderWidth: 1, borderColor: couleurs.trait, backgroundColor: couleurs.carte,
              paddingHorizontal: PAS * 4, fontSize: 16, fontFamily: POLICE.texte, color: couleurs.encre }} />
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
          <Text style={TYPO.micro} accessibilityLiveRegion="polite" testID="compte-projets">
            {`${filtres.length} projet${filtres.length > 1 ? "s" : ""} sur ${liste.length}${total && filtres.length ? ` · ${total.texte} de l'État (somme : calcul Repère)` : ""}`}
          </Text>
        </View>
        <FlatList
          {...MARQUE_DEFILEMENT}
          data={filtres}
          keyExtractor={x => String(x.i)}
          /* Tout rendre : une commune publie quelques dizaines d'aides par an, et la MEME VERITE que le site exige que la
             phrase du projet le plus récent soit lisible ici (tests/meme-verite.mjs). */
          initialNumToRender={400}
          windowSize={21}
          style={{ width: "100%", maxWidth: 760, alignSelf: "center" }}
          contentContainerStyle={{ padding: PAS * 6, gap: PAS * 3 }}
          ListEmptyComponent={<Vide icone="search-outline" titre={`Aucun projet publié pour ${nom} ne correspond à ces choix.`}
            corps="La recherche porte sur l'intitulé des projets aidés, avec les filtres choisis. Effacez-les pour revoir toute la liste."
            action="Tout effacer" onAction={effacer} />}
          ListFooterComponent={<View style={{ paddingTop: PAS * 2 }}><PastilleSource source={source} /></View>}
          renderItem={({ item: { p, i } }) => (
            <LigneProjet p={p} nom={nom} nomDe={nomDe} ouvert={deplie.has(i)} basculer={() => basculer(i)} id={`projet-${i}-detail`} />
          )}
        />
      </View>
    </Modal>
  );
}
