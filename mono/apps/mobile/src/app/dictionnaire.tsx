/* « DICTIONNAIRE CITOYEN » — le canevas Dictionnaire, en donnees reelles (13/10/2026).
 *
 * La table est celle du web (packages/core/src/mots.js, lue par @repere/core) : une
 * seule liste pour le site et le telephone. Le filtre ignore les accents et la casse,
 * et cherche dans le mot ET dans sa definition : « scrutin » trouve aussi le texte
 * qui le decrit.
 *
 * LE CANEVAS MONTRE : une recherche, une rangee de lettres (seules celles qui ont
 * un mot), la liste. Une recherche ignore la lettre choisie, comme sur la maquette.
 *
 * ETAT ACTUEL : la table (packages/core/src/mots.js) porte les mots dont la definition
 * est verifiee ; le canevas en prevoyait davantage, non publies faute de source
 * verifiee (cadrage du 13/10). Ajouter un mot = une entree dans mots.js, rien d'autre.
 *
 * ENTREE PAR UN MOT (H1, 29/10/2026) : un mot tapable dans une phrase ouvre cet ecran
 * avec le mot deja cherche (?mot=cle). Une cle inconnue ou heritee est ignoree. */
import { useMemo, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Stack, router, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { GLOSSAIRE, dateDeRelecture, referenceDuMot, sourceDuMot, titreDuMot } from "@repere/core";
import { couleurs, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { TRAIT_FORT } from "../lib/palette";
import { Page, Question } from "../ui/page";
import { enfonce } from "../ui/mouvement";

/* LES CATÉGORIES (porteur, 09/11/2026) : les MOTS regroupés par thème, pour filtrer la liste.
   Rien n'y concerne une personne ni un parti. Un mot sans catégorie listée ici va dans « Institutions ». */
import { CATEGORIES, CATEGORIE_DE, categorieDuMot, type Categorie } from "../lib/categories-mots";
import { quizPossible } from "../lib/quiz";
import { lienPublic } from "../lib/adresse-publique";
import { PartagerCarte } from "../ui/partage/bouton-partage";
import { CartePartage } from "../ui/partage/carte-partage";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { mentionPdf } from "../lib/lien-sur.js";
import { Repliable } from "../ui/repliable";
import { BoutonPartageTexte } from "../ui/partage/partager-texte";
import { useTheme } from "../lib/themeChoix";
const normaliser = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

type Entree = { cle: string; titre: string; corps: string; lettre: string };
/* 30/12/2026 : « 49.3 » faisait une pastille « 4 », qu'on prenait pour un nombre de mots. Les mots qui commencent par un chiffre
   sont rangés sous « 0-9 », lu « Chiffres ». */
const CHIFFRES = "0-9";
const groupeLettre = (c: string) => (/[0-9]/.test(c) ? CHIFFRES : c);

export default function Dictionnaire() {
  /* P0 du 09/12/2026 : l'écran s'abonne au thème ; sans cela, la bascule clair / sombre ne le redessinait pas. */
  useTheme();
  const parametres = useLocalSearchParams<{ mot?: string | string[] }>();
  const cleMot = Array.isArray(parametres.mot) ? parametres.mot[0] : parametres.mot;
  /* 12/11/2026 (porteur) : le quiz d'abord ; un mot tapable dans une phrase (?mot=) ouvre la liste, avec ce mot cherché. */
  const [recherche, setRecherche] = useState(() => titreDuMot(cleMot) || "");
  const [lettre, setLettre] = useState<string | null>(null);
  const [categorie, setCategorie] = useState<Categorie | null>(null);
  const toutes = useMemo<Entree[]>(
    () => Object.entries(GLOSSAIRE as Record<string, { titre: string; corps: string }>)
      .map(([cle, m]) => ({ cle, titre: m.titre, corps: m.corps, lettre: groupeLettre(normaliser(m.titre).charAt(0).toUpperCase()) }))
      .sort((a, b) => normaliser(a.titre).localeCompare(normaliser(b.titre), "fr")),
    [],
  );
  const jouables = useMemo(() => {
    const e = toutes.map(x => ({ cle: x.cle, titre: x.titre, corps: x.corps, categorie: categorieDuMot(x.cle) }));
    return new Set(e.filter(x => quizPossible(e, x.cle)).map(x => x.cle));
  }, [toutes]);
  /* Seules les lettres qui ont au moins un mot : aucune case vide. */
  const lettres = useMemo(() => [...new Set(toutes.map(e => e.lettre))], [toutes]);
  const q = normaliser(recherche.trim());
  /* Une recherche porte sur tous les mots : elle ignore la lettre choisie. */
  const parCategorie = categorie ? toutes.filter(e => (CATEGORIE_DE[e.cle] || "Institutions") === categorie) : toutes;
  const liste = q
    ? parCategorie.filter(e => normaliser(e.titre + " " + e.corps).includes(q))
    : (lettre ? parCategorie.filter(e => e.lettre === lettre) : parCategorie);

  const chip = (actif: boolean) => ({
    minHeight: 44, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1,
    borderColor: actif ? couleurs.encre : couleurs.trait, backgroundColor: actif ? couleurs.encre : couleurs.carte,
    alignItems: "center" as const, justifyContent: "center" as const,
  });

  return (
    <Page>
      <Stack.Screen options={{ title: "Dictionnaire citoyen", headerRight: () => <BoutonPartageTexte titre="Dictionnaire citoyen de Repère" chemin="dictionnaire" /> }} />
      <Question etiquette="Les mots de la vie publique" question="Dictionnaire"
        sous="Les mots de la vie publique, expliqués simplement. Des définitions courtes, exactes sur le plan institutionnel." />
      <>

      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <TextInput autoComplete="off" inputMode="search" returnKeyType="search"
          value={recherche}
          onChangeText={setRecherche}
          placeholder="Rechercher un terme..."
          placeholderTextColor={couleurs.sourd}
          accessibilityLabel="Rechercher un mot du dictionnaire"
          autoCorrect={false}
          style={{ flex: 1, minHeight: 48, borderWidth: 1, borderColor: TRAIT_FORT, borderRadius: 999,
            paddingHorizontal: 16, color: couleurs.encre, backgroundColor: couleurs.carte, fontSize: 16 }}
        />
        {recherche.length > 0 ? (
          <Pressable onPress={() => setRecherche("")} accessibilityRole="button" accessibilityLabel="Effacer la recherche"
            style={({ pressed }) => ({ position: "absolute", right: 4, minHeight: 44, paddingHorizontal: 16, borderRadius: 999,
              backgroundColor: couleurs.voile, justifyContent: "center", ...enfonce(pressed) })}>
            <Text style={{ fontWeight: "700", color: couleurs.encre, fontSize: 14 }}>Effacer</Text>
          </Pressable>
        ) : null}
      </View>

      {/* Catégories (porteur, 09/11/2026) : des pastilles, une seule active à la fois. */}
      <View accessibilityRole="tablist" style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {[null, ...CATEGORIES].map(c => (
          <Pressable key={c ?? "toutes"} onPress={() => setCategorie(c)} accessibilityRole="tab"
            accessibilityState={{ selected: categorie === c }} aria-selected={categorie === c} accessibilityLabel={c ? `Catégorie ${c}` : "Toutes les catégories"}
            style={({ pressed }) => [chip(categorie === c), pressed && enfonce(true)]}>
            <Text style={{ fontFamily: POLICE.texteMoyen, color: categorie === c ? couleurs.sol : couleurs.encre }}>{c ?? "Toutes"}</Text>
          </Pressable>
        ))}
      </View>

      {/* Lettres : une seule rangee, seules les lettres presentes. */}
      <View accessibilityRole="tablist" style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Pressable onPress={() => setLettre(null)} accessibilityRole="tab" accessibilityState={{ selected: lettre === null }} aria-selected={lettre === null}
          accessibilityLabel="Tous les mots" style={({ pressed }) => [chip(lettre === null), pressed && enfonce(true)]}>
          <Text style={{ fontWeight: "700", color: lettre === null ? couleurs.sol : couleurs.encre }}>Tous</Text>
        </Pressable>
        {lettres.map(l => (
          <Pressable key={l} onPress={() => setLettre(lettre === l ? null : l)} accessibilityRole="tab"
            accessibilityState={{ selected: lettre === l }} aria-selected={lettre === l} accessibilityLabel={l === CHIFFRES ? "Mots qui commencent par un chiffre" : `Lettre ${l}`}
            style={({ pressed }) => [chip(lettre === l), { width: 44, paddingHorizontal: 0 }, pressed && enfonce(true)]}>
            <Text style={{ fontWeight: "800", fontSize: 16, color: lettre === l ? couleurs.sol : couleurs.encre }}>{l}</Text>
          </Pressable>
        ))}
      </View>

      {liste.length ? liste.map(e => (
        /* Une carte par mot (porteur, 09/11/2026) : titre en Manrope, catégorie en petite étiquette. */
        <View key={e.cle} testID="dico-entree"
          style={{ gap: PAS * 2, padding: PAS * 4, borderRadius: RAYON.carte, backgroundColor: couleurs.carte }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: PAS * 2 }}>
            <Text style={[TYPO.reponse, { flex: 1 }]}>{e.titre}</Text>
            <Text style={TYPO.etiquette}>{CATEGORIE_DE[e.cle] || "Institutions"}</Text>
          </View>
          <Repliable texte={e.corps} />
          {/* 26/12/2026 (porteur) : le texte officiel qui fonde la définition, quand il a été relu (references-mots.js). */}
          {sourceDuMot(e.cle) ? (
            <Pressable onPress={() => ouvrirLien(sourceDuMot(e.cle)!.url)} accessibilityRole="link" testID="dico-reference" accessibilityLabel={`Texte de référence : ${sourceDuMot(e.cle)!.texte}${mentionPdf(sourceDuMot(e.cle)!.url)}. Ouvrir le site officiel`}
              style={({ pressed }) => ({ minHeight: 44, justifyContent: "center", ...enfonce(pressed) })}>
              <Text style={[TYPO.note, { color: couleurs.lien }]}>Texte de référence : {sourceDuMot(e.cle)!.texte}{mentionPdf(sourceDuMot(e.cle)!.url)}</Text>
            </Pressable>
          ) : <Text testID="dico-sans-source" style={TYPO.note}>Définition de Repère, sans texte officiel relu à ce jour.</Text>}
          {/* 26/12/2026 (porteur) : le mot en image, pour les mots dont le texte officiel a été relu. */}
          {referenceDuMot(e.cle) ? (
            <View style={{ alignSelf: "flex-start" }}>
              <PartagerCarte paresseux libelle="Partager ce mot" etiquette={`Partager ce mot : ${e.titre}, en image`} lien={lienPublic("/dictionnaire", null)}
                controle={{ source: referenceDuMot(e.cle)!.texte, dateSource: dateDeRelecture(e.cle), dateFait: dateDeRelecture(e.cle), textes: [e.titre, e.corps] }}
                rendu={ref => <CartePartage type="terme" refCarte={ref} titre={e.titre} corps={e.corps} reference={referenceDuMot(e.cle)!.texte} releve={dateDeRelecture(e.cle)} />} />
            </View>
          ) : null}
          {/* Du mot au quiz (porteur, 26/11/2026) : seulement si ce mot peut être posé, sinon le lien mentirait. */}
          {jouables.has(e.cle) ? (
            <Pressable onPress={() => router.push({ pathname: "/quiz", params: { mot: e.cle } })} accessibilityRole="link"
              accessibilityLabel={`Me tester sur le mot ${e.titre}, au quiz civique`} testID="dico-quiz"
              style={({ pressed }) => ({ alignSelf: "flex-start", minHeight: 44, flexDirection: "row", alignItems: "center", gap: PAS * 2, ...enfonce(pressed) })}>
              <Ionicons name="school-outline" size={18} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
              <Text style={[TYPO.corps, { fontFamily: POLICE.section }]}>Me tester sur ce mot</Text>
            </Pressable>
          ) : null}
        </View>
      )) : (
        <Text style={TYPO.note}>{`Aucun mot ne correspond à « ${recherche.trim()} ». Essayez une partie du mot, ou parcourez les lettres.`}</Text>
      )}
      </>
    </Page>
  );
}
