/* LES RAPPORTS PUBLICS (porteur, 28/12/2026) : le catalogue officiel de vie-publique.fr, par année, du plus récent au plus ancien. Aucun choix de Repère :
 * ni mise en avant, ni résumé. Une année n'est demandée qu'à son ouverture. Même construction que « Travaux du Sénat ». */
import { compte } from "../lib/pluriel";
import { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router, Stack } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { dateFr } from "@repere/core";
import { chargerRapportsPublics } from "../lib/donnees";
import { useBureau } from "../lib/bureau";
import { Vide } from "../lib/composants";
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { TRAIT_FORT } from "../lib/palette";
import { auteurPrincipal, dateRapport, editeursPour, filtrerRapports, libelleAnnee, ligneAttribution, noticeDe, ORIGINES, typeLisible, typesDe, type IndexRapports, type Rapport } from "../lib/rapports-publics";
import { CIBLE, couleurs, FILET, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { useTheme } from "../lib/themeChoix";
import { FeuilleFiltres, Groupe, Puce, Rangee } from "../ui/filtres-liste";
import { LienFleche } from "../ui/liens-premium";
import { enfonce } from "../ui/mouvement";
import { Page } from "../ui/page";
import { ReleveAncien } from "../ui/releve-ancien";
import { SquelettesListe } from "../ui/squelette";
import { niveauTitre } from "../ui/titre";
import { TitreDepliable } from "../ui/titre-depliable";

const PAR_PAGE = 10;
const OFFICIEL = { texte: "Les rapports, sur vie-publique.fr", url: "https://www.vie-publique.fr/rapports" };
const champ = { minHeight: CIBLE, borderRadius: RAYON.pastille, borderWidth: 1, borderColor: TRAIT_FORT, paddingHorizontal: PAS * 4, fontSize: 16, fontFamily: POLICE.texte };

function Attribution({ ix, testID }: { ix: IndexRapports; testID: string }) {
  return (
    <View>
      <ReleveAncien quoi="Rapports publics" date={ix.genere_le} />
      <Pressable testID={testID} onPress={() => ouvrirLien("https://www.data.gouv.fr/datasets/metadonnees-des-rapports-publics-vie-publique-fr")} accessibilityRole="link"
        style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
        <Text style={TYPO.micro}>{ligneAttribution(ix.source)}</Text>
      </Pressable>
    </View>
  );
}

function Carte({ x, ouvrir }: { x: Rapport; ouvrir: (x: Rapport) => void }) {
  const meta = `${dateRapport(x)} · ${auteurPrincipal(x)}`;
  return (
    <View testID="carte-rapport" {...({ dataSet: { date: x.d } } as object)} style={{ padding: PAS * 4, borderRadius: RAYON.bloc, backgroundColor: couleurs.carte, borderWidth: 1, borderColor: FILET.n2 }}>
      <TitreDepliable testID="titre-rapport" texte={x.t} style={{ ...TYPO.corps, fontFamily: POLICE.texteMoyen, color: couleurs.encre }}
        lien={{ onPress: () => ouvrir(x), etiquette: `${x.t}. ${meta}. Ouvrir la fiche`, avant: <Text style={[TYPO.note, { marginBottom: PAS }]}>{meta}</Text> }} />
    </View>
  );
}

function Fiche({ x, ix, fermer }: { x: Rapport; ix: IndexRapports; fermer: () => void }) {
  const marges = useSafeAreaInsets();
  const ligne = (libelle: string, valeur?: string | null) => (valeur ? <View style={{ gap: 2 }}><Text style={TYPO.micro}>{libelle}</Text><Text style={TYPO.corps}>{valeur}</Text></View> : null);
  return (
    <Modal aria-label={`Rapport : ${x.t}`} visible animationType="slide" onRequestClose={fermer}>
      <View testID="fiche-rapport" style={{ flex: 1, backgroundColor: couleurs.sol, paddingTop: marges.top + PAS * 3, paddingBottom: marges.bottom }}>
        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: PAS * 6, gap: PAS * 3 }}>
          <Text style={[TYPO.etiquette, { flex: 1 }]}>{x.k?.map(typeLisible).join(", ") || "Rapport"}</Text>
          <Pressable onPress={fermer} accessibilityRole="button" accessibilityLabel="Fermer la fiche"
            style={({ pressed }) => ({ minHeight: CIBLE, minWidth: CIBLE, alignItems: "center", justifyContent: "center", ...enfonce(pressed) })}>
            <Ionicons name="close" size={24} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
          </Pressable>
        </View>
        <ScrollView {...MARQUE_DEFILEMENT} contentContainerStyle={{ width: "100%", maxWidth: 760, alignSelf: "center", padding: PAS * 6, gap: PAS * 4 }}>
          <Text style={TYPO.question} {...niveauTitre(1)}>{x.t}</Text>
          {ligne(x.r ? "Date de remise" : "Date de diffusion", dateFr(x.d))}
          {ligne("Éditeur", x.e || "Non indiqué par la source")}
          {ligne(x.o && x.o.length > 1 ? "Auteurs" : "Auteur", x.o?.join(", "))}
          {ligne("Thème", x.h?.join(", "))}
          {ligne("Longueur", x.p ? `${x.p.toLocaleString("fr-FR")} page${x.p > 1 ? "s" : ""}` : null)}
          <LienFleche testID="notice-rapport" role="link" icone="open-outline" texte="Lire la notice et le rapport sur vie-publique.fr" onPress={() => ouvrirLien(noticeDe(x))} />
          <Attribution ix={ix} testID="source-rapport-fiche" />
        </ScrollView>
      </View>
    </Modal>
  );
}

const nombreFr = (n: number) => n.toLocaleString("fr-FR").replace(/\s/g, "\u00a0");

export default function RapportsPublics() {
  useTheme();
  const { bureau } = useBureau();
  const [ix, setIx] = useState<IndexRapports | null | undefined>(undefined);
  const [annee, setAnnee] = useState<number | null>(null);
  const [entrees, setEntrees] = useState<Rapport[] | null | undefined>(undefined);
  const [q, setQ] = useState("");
  const [origine, setOrigine] = useState<string | null>(null);
  const [type, setType] = useState<string | null>(null);
  const [editeur, setEditeur] = useState<string | null>(null);
  const [qEd, setQEd] = useState("");
  const [n, setN] = useState(PAR_PAGE);
  const [fiche, setFiche] = useState<Rapport | null>(null);
  const [feuille, setFeuille] = useState(false);
  /* Retoucher une année qui n'est pas arrivée la redemande. */
  const [essai, setEssai] = useState(0);

  useEffect(() => {
    let vivant = true;
    chargerRapportsPublics("index").then(r => { const d = (r.donnees as IndexRapports) || null; if (vivant) { setIx(d); setAnnee(d?.annees[0] ?? null); } }).catch(() => { if (vivant) setIx(null); });
    return () => { vivant = false; };
  }, []);
  useEffect(() => {
    if (!annee) return undefined;
    let vivant = true; setEntrees(undefined);
    chargerRapportsPublics(String(annee)).then(r => { if (vivant) setEntrees((r.donnees as { entrees?: Rapport[] } | null)?.entrees || null); }).catch(() => { if (vivant) setEntrees(null); });
    return () => { vivant = false; };
  }, [annee, essai]);
  /* Un type ou un éditeur absent de la nouvelle année mènerait à une liste vide : les deux se vident avec elle. */
  const changerAnnee = (a: number) => { setAnnee(a); if (a === annee && !entrees) setEssai(v => v + 1); setType(null); setEditeur(null); setQEd(""); setN(PAR_PAGE); };
  const visibles = useMemo(() => (entrees ? filtrerRapports(entrees, { q, origine, type, editeur }) : []), [entrees, q, origine, type, editeur]);
  const types = useMemo(() => (entrees ? typesDe(entrees) : []), [entrees]);
  const editeurs = useMemo(() => (entrees ? editeursPour(entrees, qEd) : []), [entrees, qEd]);

  if (ix === undefined) return <Page><SquelettesListe n={4} /></Page>;
  const titre = <Text style={TYPO.question} {...niveauTitre(1)} testID="titre-rapports">Les rapports publics</Text>;
  if (ix === null || !annee) return (
    <Page>
      <Stack.Screen options={{ title: "Rapports publics" }} />
      {titre}
      <Vide panne icone="reader-outline" titre="Les rapports publics ne sont pas encore sur cet appareil." corps="Repère reprend chaque matin le catalogue de vie-publique.fr. Il se consulte aussi sur le site officiel." lien={OFFICIEL} />
    </Page>
  );
  const periode = libelleAnnee(annee, ix.premiere), actifs = [type, editeur].filter(Boolean).length;
  const filtres = (
    <>
      <Groupe titre="Année" testID="annees-rapports">
        {ix.annees.map(a => <Puce key={a} texte={libelleAnnee(a, ix.premiere)} on={a === annee} onPress={() => changerAnnee(a)} etiquette={`Année : ${libelleAnnee(a, ix.premiere)}`} />)}
      </Groupe>
      {types.length > 1 ? (
        <Groupe titre="Type de document" testID="types-rapports">
          <Puce texte="Tous les types" on={!type} onPress={() => { setType(null); setN(PAR_PAGE); }} />
          {types.map(k => <Puce key={k} texte={typeLisible(k)!} on={type === k} onPress={() => { setType(type === k ? null : k); setN(PAR_PAGE); }} />)}
        </Groupe>
      ) : null}
      <View style={{ gap: PAS * 2 }}>
        <Text style={TYPO.etiquette}>Éditeur</Text>
        {editeur ? <Puce texte={`${editeur} ✕`} on onPress={() => setEditeur(null)} etiquette={`Retirer l'éditeur ${editeur}`} /> : (
          <>
            <TextInput autoComplete="off" inputMode="search" returnKeyType="search" value={qEd} onChangeText={setQEd} placeholder="Tapez un nom" placeholderTextColor={couleurs.sourd} accessibilityLabel="Filtrer par éditeur : tapez un nom" testID="filtre-editeur"
              style={{ ...champ, backgroundColor: couleurs.carte, color: couleurs.encre }} />
            {editeurs.map(e => <Puce key={e} texte={e} on={false} onPress={() => { setEditeur(e); setQEd(""); setN(PAR_PAGE); }} etiquette={`Filtrer sur l'éditeur ${e}`} />)}
          </>
        )}
      </View>
    </>
  );
  return (
    <Page colonnes={false}>
      <Stack.Screen options={{ title: "Rapports publics" }} />
      {titre}
      <Text testID="phrase-rapports" style={TYPO.corps}>Ce que les institutions et les organismes publics ont étudié, à lire à la source.</Text>
      <Rangee testID="origines-rapports" plie={bureau}>
        <Puce texte="Tous" on={!origine} onPress={() => { setOrigine(null); setN(PAR_PAGE); }} etiquette="Tous les rapports, toutes origines" />
        {ORIGINES.map(([c, l]) => <Puce key={c} texte={l} on={origine === c} onPress={() => { setOrigine(origine === c ? null : c); setN(PAR_PAGE); }} testID={`origine-${c}`} />)}
      </Rangee>
      <View style={{ flexDirection: "row", gap: PAS * 2 }}>
        <TextInput autoComplete="off" inputMode="search" returnKeyType="search" value={q} onChangeText={t => { setQ(t); setN(PAR_PAGE); }} placeholder="Rechercher" placeholderTextColor={couleurs.sourd} accessibilityLabel={`Rechercher un rapport, année ${periode}`} testID="recherche-rapports"
          style={{ ...champ, flex: 1, minWidth: 0, backgroundColor: couleurs.carte, color: couleurs.encre }} />
        {bureau ? null : (
          <Pressable onPress={() => setFeuille(true)} accessibilityRole="button" testID="ouvrir-filtres" accessibilityLabel={`Filtres, année ${periode}${actifs ? `, ${actifs} filtre${actifs > 1 ? "s" : ""} en plus` : ""}. Ouvrir`}
            style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, paddingHorizontal: PAS * 4, borderRadius: RAYON.pastille, borderWidth: 1, borderColor: couleurs.trait, backgroundColor: couleurs.carte, ...enfonce(pressed) })}>
            <Ionicons name="options-outline" size={18} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
            <Text style={{ fontSize: 14, fontFamily: POLICE.texteMoyen, color: couleurs.encre }}>{periode}{actifs ? ` · ${actifs}` : ""}</Text>
          </Pressable>
        )}
      </View>
      {actifs && !bureau ? (
        <Rangee testID="filtres-actifs">
          {type ? <Puce texte={`${typeLisible(type)} ✕`} on onPress={() => setType(null)} etiquette={`Retirer le type ${typeLisible(type)}`} /> : null}
          {editeur ? <Puce texte={`${editeur} ✕`} on onPress={() => setEditeur(null)} etiquette={`Retirer l'éditeur ${editeur}`} /> : null}
        </Rangee>
      ) : null}
      {(!origine || origine === "senat") && ix.deja_senat ? (
        <View testID="renvoi-senat">
          <LienFleche icone="business-outline" texte={`${compte(ix.deja_senat, "autre", "autres", nombreFr)} dans Travaux du Sénat`} etiquette={`${compte(ix.deja_senat, "autre rapport", "autres rapports", nombreFr)} du Sénat, toutes années : ouvrir Travaux du Sénat`} onPress={() => router.push({ pathname: "/senat-travaux", params: { cat: "rapports" } })} />
        </View>
      ) : null}
      <View style={bureau ? { flexDirection: "row", alignItems: "flex-start", gap: PAS * 8 } : undefined}>
        {bureau ? <View testID="filtres-colonne" role="complementary" aria-label="Filtres" style={{ width: 300, gap: PAS * 6 }}>{filtres}</View> : null}
        <View style={bureau ? { flex: 1, minWidth: 0 } : undefined}>
          {entrees === undefined ? <SquelettesListe n={3} /> : entrees === null ? (
            <Vide panne icone="cloud-offline-outline" titre="Cette année n'est pas encore sur cet appareil." corps="Elle se consulte sur le site officiel." lien={OFFICIEL} />
          ) : !visibles.length ? (
            <Vide icone="search-outline" titre="Aucun rapport ne correspond à ces choix." corps="Changez la recherche, les filtres ou l'année." lien={OFFICIEL} />
          ) : (
            <View style={{ gap: PAS * 3 }} testID="liste-rapports">
              <Text style={TYPO.note} testID="nombre-rapports" aria-live="polite">{`${visibles.length.toLocaleString("fr-FR")} rapport${visibles.length > 1 ? "s" : ""}, ${periode}`}</Text>
              {visibles.slice(0, n).map(x => <Carte key={x.u} x={x} ouvrir={setFiche} />)}
              {visibles.length > n ? (
                <Pressable onPress={() => setN(v => v + PAR_PAGE)} accessibilityRole="button" testID="voir-plus-rapports"
                  style={({ pressed }) => ({ minHeight: CIBLE, alignItems: "center", justifyContent: "center", borderRadius: RAYON.pastille, borderWidth: 1, borderColor: couleurs.trait, ...enfonce(pressed) })}>
                  <Text style={TYPO.lien}>Voir plus</Text>
                </Pressable>
              ) : null}
            </View>
          )}
        </View>
      </View>
      <Text style={TYPO.micro}>{`Le catalogue de vie-publique.fr, du plus récent au plus ancien, sans sélection.${ix.deja_senat ? ` Déjà dans Travaux du Sénat (rapports et commissions d'enquête), donc non répétés ici : ${nombreFr(ix.deja_senat)}.` : ""}${ix.sans_date ? ` Sans date exploitable, donc écartés : ${nombreFr(ix.sans_date)}.` : ""}`} Le rangement par origine est fait par Repère d'après l'éditeur et les auteurs publiés.</Text>
      <Attribution ix={ix} testID="source-rapports" />
      <FeuilleFiltres visible={feuille} fermer={() => setFeuille(false)}>{filtres}</FeuilleFiltres>
      {fiche ? <Fiche x={fiche} ix={ix} fermer={() => setFiche(null)} /> : null}
    </Page>
  );
}
