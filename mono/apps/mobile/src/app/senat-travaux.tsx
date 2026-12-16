/* LES TRAVAUX DU SÉNAT (porteur, 16/12/2026, chantier Sénat ; données validées à 16 h 34).
 * Huit catégories dans un ordre fixe (jamais un rang) : séances publiques, textes et propositions de loi, rapports,
 * auditions, commissions d'enquête, questions, ordre du jour, travaux en commission. Une catégorie ne se charge qu'à
 * son ouverture (textes et rapports par année, questions par mois). Filtres : thème, organisme, sénateur, recherche.
 * Chaque écran dit sa source et sa date (« Source : Sénat — Licence Ouverte 2.0 »), l'agenda dit qu'il n'est qu'une
 * fenêtre de quelques semaines, et aucun nombre n'est attaché à un sénateur (invariants 3 et 8). */
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { dateFr } from "@repere/core";
import { chargerTravauxSenat } from "../lib/donnees";
import { CIBLE, couleurs, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { useTheme } from "../lib/themeChoix";
import { Page } from "../ui/page";
import { Vide } from "../lib/composants";
import { niveauTitre } from "../ui/titre";
import { enfonce } from "../ui/mouvement";
import { SquelettesListe } from "../ui/squelette";
import { CarteTravail, DetailTravail, SourceSenat } from "../ui/senat-travaux";
import { filtrer, ordonner, organismesDe, phraseFenetre, sourceDe, themesDe, type Entree, type IndexSenat } from "../lib/senat-travaux";

const PAR_PAGE = 30;
const plat = (t: string) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function Puce({ texte, on, onPress, etiquette, testID }: { texte: string; on: boolean; onPress: () => void; etiquette?: string; testID?: string }) {
  return (
    <Pressable onPress={onPress} testID={testID} accessibilityRole="button" accessibilityState={{ selected: on }} aria-pressed={on} accessibilityLabel={etiquette ?? texte}
      style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", paddingHorizontal: PAS * 4, borderRadius: RAYON.pastille,
        borderWidth: on ? 0 : 1, borderColor: couleurs.trait, backgroundColor: on ? couleurs.encre : couleurs.carte, ...enfonce(pressed) })}>
      <Text style={{ fontSize: 14, fontFamily: POLICE.texteMoyen, color: on ? couleurs.sol : couleurs.encre }}>{texte}</Text>
    </Pressable>
  );
}
const Rangee = ({ children, testID }: { children: React.ReactNode; testID?: string }) => (
  <ScrollView horizontal testID={testID} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: PAS * 2, paddingRight: PAS * 4 }}>{children}</ScrollView>
);
/* « questions-2026-12 » -> « décembre 2026 » ; « textes-2025 » -> « 2025 ». */
function libelleFichier(f: string): string {
  const m = /-(\d{4})(?:-(\d{2}))?\.json$/.exec(f);
  if (!m) return "Tout";
  return m[2] ? dateFr(`${m[1]}-${m[2]}-01`).replace(/^1er /, "") : m[1];
}

export default function TravauxSenat() {
  useTheme();
  const params = useLocalSearchParams<{ cat?: string; m?: string }>();
  const [ix, setIx] = useState<IndexSenat | null | undefined>(undefined);
  const [cat, setCat] = useState<string>(typeof params.cat === "string" ? params.cat : "textes");
  const [fichier, setFichier] = useState<string | null>(null);
  const [entrees, setEntrees] = useState<Entree[] | null | undefined>(undefined);
  const [q, setQ] = useState("");
  const [theme, setTheme] = useState<string | null>(null);
  const [organisme, setOrganisme] = useState<string | null>(null);
  const [matricule, setMatricule] = useState<string | null>(typeof params.m === "string" ? params.m.toUpperCase() : null);
  const [qSen, setQSen] = useState("");
  const [n, setN] = useState(PAR_PAGE);
  const [detail, setDetail] = useState<Entree | null>(null);

  useEffect(() => {
    let vivant = true;
    chargerTravauxSenat("index").then(r => { if (vivant) setIx((r.donnees as IndexSenat) || null); }).catch(() => { if (vivant) setIx(null); });
    return () => { vivant = false; };
  }, []);
  const categorie = ix ? ix.categories.find(c => c.cat === cat) || null : null;
  /* Une catégorie ouverte : son fichier le plus récent d'abord. */
  useEffect(() => { setFichier(categorie && categorie.fichiers.length ? categorie.fichiers[0] : null); setTheme(null); setOrganisme(null); setN(PAR_PAGE); }, [categorie?.cat, ix]);
  useEffect(() => {
    if (!fichier) { setEntrees(categorie ? [] : undefined); return undefined; }
    let vivant = true; setEntrees(undefined);
    chargerTravauxSenat(fichier.replace(/^senat\/travaux\//, "")).then(r => {
      if (vivant) setEntrees(((r.donnees as { entrees?: Entree[] } | null)?.entrees) || null);
    }).catch(() => { if (vivant) setEntrees(null); });
    return () => { vivant = false; };
  }, [fichier]);

  const visibles = useMemo(() => (entrees ? ordonner(filtrer(entrees, { q, theme, organisme, matricule }), categorie?.fenetre === "agenda") : []), [entrees, q, theme, organisme, matricule, categorie?.fenetre]);
  const themes = useMemo(() => (entrees ? themesDe(entrees) : []), [entrees]);
  const organismes = useMemo(() => (entrees ? organismesDe(entrees) : []), [entrees]);
  const suggestions = useMemo(() => {
    const t = plat(qSen.trim());
    if (!ix || t.length < 2) return [] as [string, string][];
    return Object.entries(ix.noms).filter(([, nom]) => plat(nom).includes(t)).sort((a, b) => a[1].localeCompare(b[1], "fr")).slice(0, 5);
  }, [qSen, ix]);
  const source = sourceDe(ix || null, categorie);

  if (ix === undefined) return <Page><SquelettesListe n={4} /></Page>;
  if (ix === null) return (
    <Page>
      <Stack.Screen options={{ title: "Travaux du Sénat" }} />
      <Vide icone="business-outline" titre="Les travaux du Sénat ne sont pas encore sur cet appareil."
        corps="Repère les relève chaque matin sur data.senat.fr. Ils restent consultables sur le site officiel du Sénat."
        lien={{ texte: "Ouvrir senat.fr", url: "https://www.senat.fr" }} />
    </Page>
  );
  const fenetre = categorie ? phraseFenetre(categorie, source, ix.categories) : null;
  return (
    <Page>
      <Stack.Screen options={{ title: "Travaux du Sénat" }} />
      <View style={{ gap: PAS }}>
        <Text style={TYPO.question} {...niveauTitre(1)}>Les travaux du Sénat</Text>
        <Text style={TYPO.note}>Depuis le {dateFr(ix.depuis)}, début du plus ancien mandat en cours. Catégories dans un ordre fixe ; les travaux publiés du plus récent au plus ancien, l'agenda dans l'ordre du calendrier.</Text>
      </View>
      <Rangee testID="categories-senat">
        {ix.categories.map(c => <Puce key={c.cat} texte={c.libelle} on={c.cat === cat} onPress={() => setCat(c.cat)} testID={`cat-${c.cat}`} />)}
      </Rangee>
      {categorie && categorie.fichiers.length > 1 ? (
        <Rangee testID="periodes-senat">
          {categorie.fichiers.map(f => <Puce key={f} texte={libelleFichier(f)} on={f === fichier} onPress={() => { setFichier(f); setN(PAR_PAGE); }} etiquette={`Période : ${libelleFichier(f)}`} />)}
        </Rangee>
      ) : null}
      {fenetre ? <Text testID="fenetre-agenda" style={[TYPO.note, { padding: PAS * 3, borderRadius: RAYON.bloc, backgroundColor: couleurs.voile }]}>{fenetre}</Text> : null}
      <TextInput value={q} onChangeText={t => { setQ(t); setN(PAR_PAGE); }} placeholder="Rechercher dans les titres" placeholderTextColor={couleurs.sourd}
        accessibilityLabel="Rechercher dans les titres de cette catégorie" testID="recherche-senat"
        style={{ minHeight: CIBLE, borderRadius: RAYON.pastille, borderWidth: 1, borderColor: couleurs.trait, backgroundColor: couleurs.carte, paddingHorizontal: PAS * 4, fontSize: 16, fontFamily: POLICE.texte, color: couleurs.encre }} />
      {matricule ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2, flexWrap: "wrap" }}>
          <Text style={TYPO.note}>Sénateur : {ix.noms[matricule] || matricule}</Text>
          <Puce texte="Retirer" on={false} onPress={() => setMatricule(null)} etiquette="Retirer le filtre sur le sénateur" />
        </View>
      ) : (
        <View style={{ gap: PAS }}>
          <TextInput value={qSen} onChangeText={setQSen} placeholder="Filtrer par sénateur" placeholderTextColor={couleurs.sourd}
            accessibilityLabel="Filtrer par sénateur : tapez un nom" testID="filtre-senateur"
            style={{ minHeight: CIBLE, borderRadius: RAYON.pastille, borderWidth: 1, borderColor: couleurs.trait, backgroundColor: couleurs.carte, paddingHorizontal: PAS * 4, fontSize: 16, fontFamily: POLICE.texte, color: couleurs.encre }} />
          {suggestions.length ? <Rangee>{suggestions.map(([m, nom]) => <Puce key={m} texte={nom} on={false} onPress={() => { setMatricule(m); setQSen(""); setN(PAR_PAGE); }} etiquette={`Filtrer sur ${nom}`} />)}</Rangee> : null}
        </View>
      )}
      {themes.length > 1 ? (
        <Rangee testID="themes-senat">
          <Puce texte="Tous les thèmes" on={!theme} onPress={() => setTheme(null)} />
          {themes.map(t => <Puce key={t} texte={t} on={theme === t} onPress={() => { setTheme(theme === t ? null : t); setN(PAR_PAGE); }} etiquette={`Thème ${t}`} />)}
        </Rangee>
      ) : null}
      {organismes.length > 1 ? (
        <Rangee testID="organismes-senat">
          <Puce texte="Tous les organismes" on={!organisme} onPress={() => setOrganisme(null)} />
          {organismes.map(o => <Puce key={o} texte={o} on={organisme === o} onPress={() => { setOrganisme(organisme === o ? null : o); setN(PAR_PAGE); }} etiquette={`Organisme ${o}`} />)}
        </Rangee>
      ) : null}

      {entrees === undefined ? <SquelettesListe n={3} /> : entrees === null ? (
        <Vide icone="cloud-offline-outline" titre="Cette partie des travaux n'est pas encore sur cet appareil."
          corps="Elle se consulte sur le site officiel du Sénat." lien={{ texte: "Ouvrir senat.fr", url: "https://www.senat.fr" }} />
      ) : !visibles.length ? (
        <Vide icone="search-outline" titre={entrees.length ? "Aucune entrée ne correspond à ces choix." : "Rien n'est publié dans cette catégorie pour cette période."}
          corps={entrees.length ? "Changez la recherche ou les filtres." : "Une autre période, ou le site officiel du Sénat."} lien={{ texte: "Ouvrir senat.fr", url: "https://www.senat.fr" }} />
      ) : (
        <View style={{ gap: PAS * 3 }} testID="liste-travaux">
          {visibles.slice(0, n).map((e, i) => <CarteTravail key={`${e.date}-${i}`} e={e} ouvrir={setDetail} />)}
          {visibles.length > n ? (
            <Pressable onPress={() => setN(x => x + PAR_PAGE)} accessibilityRole="button" testID="voir-plus-senat"
              style={({ pressed }) => ({ minHeight: CIBLE, alignItems: "center", justifyContent: "center", borderRadius: RAYON.pastille, borderWidth: 1, borderColor: couleurs.trait, ...enfonce(pressed) })}>
              <Text style={TYPO.lien}>Voir plus</Text>
            </Pressable>
          ) : null}
        </View>
      )}
      <SourceSenat source={source} releveLe={ix.genere_le} />
      <DetailTravail e={detail} fermer={() => setDetail(null)} noms={ix.noms} source={source} enquete={detail?.cat === "enquetes"} />
    </Page>
  );
}
