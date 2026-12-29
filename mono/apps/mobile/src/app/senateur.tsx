/* LA FICHE D'UN SÉNATEUR (porteur, 16/12/2026, chantier Sénat ; quatre temps le 25/12/2026 : qui, ses responsabilités
 * aujourd'hui, ce qui a été publié récemment, où vérifier ; à l'ordinateur, les responsabilités passent en colonne).
 * Ce qu'elle montre : photo Wikimedia Commons sous licence libre et son crédit (D27), sinon les initiales ; nom,
 * groupe, circonscription, début du mandat en cours ; les organismes dont il est membre (tels que publiés) ; ses
 * travaux rattachés, par catégorie dans un ordre fixe, les plus récents d'abord ; le lien vers sa fiche officielle.
 * Ce qu'elle ne montre jamais : un nombre de travaux, une présence ou une absence, un patrimoine, un rang (invariants
 * 3 et 8). « Voir plus » ne dit pas combien il en reste. Le fichier du sénateur n'est demandé qu'à l'ouverture. */
import { LigneHatvp } from "../ui/hatvp";
import { useEffect, useMemo, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { nomPropre, dateFr, de, jourParis } from "@repere/core";
import { useBureau } from "../lib/bureau";
import { AideTerme } from "../ui/aide-terme";
import { CeQueCaVeutDire } from "../ui/ce-que-ca-veut-dire";
import { Details } from "../ui/details";
import { VoirAussi } from "../ui/voir-aussi";
import { SectionFiche, SectionsFiche, SousNav } from "../ui/sous-nav";
import { chargerFicheSenateur, chargerTravauxSenat } from "../lib/donnees";
import { CIBLE, couleurs, PAS, RAYON, TYPO } from "../lib/theme";
import { useTheme } from "../lib/themeChoix";
import { FilAriane } from "../ui/fil-ariane";
import { Page } from "../ui/page";
import { Vide } from "../lib/composants";
import { niveauTitre } from "../ui/titre";
import { enfonce } from "../ui/mouvement";
import { SquelettesListe } from "../ui/squelette";
import { Avatar, CreditPhoto } from "../ui/avatar";
import { lireSenateurs } from "../lib/senateurs";
import { DetailTravail, LigneTravail, SourceSenat, usePhotoSenateur } from "../ui/senat-travaux";
import { estDossier, faitsRecents, parNature, regrouper, type Appartenance, type Entree, type IndexSenat, type SourceSenat as Src } from "../lib/senat-travaux";
import { ouvrirLien } from "../lib/ouvrir-lien";

type Fiche = { v: number; matricule: string; senateur: { nom: string; prenom: string; circonscription?: string | null; groupe?: string | null; debut_mandat?: string | null; appartenances?: Appartenance[] }; entrees: Entree[] };
const PAR_CAT = 5;
/* Les natures que le dictionnaire définit. */
const MOTS_NATURE: Record<string, string> = { "Commission permanente": "commission permanente", "Commission d'enquête": "commission d'enquête", "Commissions d'enquête": "commission d'enquête", "Délégation": "délégation", "Délégations": "délégation" };
const SOURCE_DE: Record<string, string> = { textes: "ppl", rapports: "rapports", enquetes: "rapports", questions: "questions" };

export default function FicheSenateur() {
  useTheme();
  const { m } = useLocalSearchParams<{ m?: string }>();
  const mat = typeof m === "string" && /^\d{5}[A-Za-z]$/.test(m) ? m.toUpperCase() : null;
  const [fiche, setFiche] = useState<Fiche | null | undefined>(undefined);
  const [ix, setIx] = useState<IndexSenat | null>(null);
  const [officielle, setOfficielle] = useState<string | null>(null);
  const [civilite, setCivilite] = useState<string | null>(null);
  const [ouverts, setOuverts] = useState<Record<string, number>>({});
  const [tousRecents, setTousRecents] = useState(false);
  const [toutesFonctions, setToutesFonctions] = useState(false);
  const { bureau } = useBureau();
  const [detail, setDetail] = useState<Entree | null>(null);
  const photo = usePhotoSenateur(mat);

  useEffect(() => {
    if (!mat) { setFiche(null); return undefined; }
    let vivant = true;
    chargerFicheSenateur(mat).then(r => { if (vivant) setFiche((r.donnees as Fiche) || null); }).catch(() => { if (vivant) setFiche(null); });
    chargerTravauxSenat("index").then(r => { if (vivant) setIx((r.donnees as IndexSenat) || null); }).catch(() => {});
    lireSenateurs().then(f => {
      const s = f?.senateurs.find(x => x.id === mat);
      if (vivant && s?.fiche && /^https:\/\/www\.senat\.fr\//.test(s.fiche)) setOfficielle(s.fiche);
      if (vivant && s?.civilite) setCivilite(s.civilite);
    }).catch(() => {});
    return () => { vivant = false; };
  }, [mat]);

  /* L'adresse porte un matricule, pas un nom : le titre de l'onglet vient de la fiche lue. */
  useEffect(() => { if (Platform.OS === "web" && fiche?.senateur) document.title = `${nomPropre([fiche.senateur.prenom, fiche.senateur.nom].filter(Boolean).join(" "))} - Repère`; }, [fiche]);

  const parCat = useMemo(() => {
    const ordre = ix ? ix.categories.map(c => c.cat) : ["textes", "rapports", "enquetes", "questions"];
    const g: [string, Entree[]][] = [];
    for (const c of ordre) {
      const es = (fiche?.entrees || []).filter(e => e.cat === c).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
      if (es.length) g.push([c, es]);
    }
    return g;
  }, [fiche, ix]);

  if (fiche === undefined) return <Page><SquelettesListe n={4} /></Page>;
  if (!fiche) return (
    <Page>
      <Stack.Screen options={{ title: "Sénateur" }} />
      <Text style={TYPO.question} {...niveauTitre(1)}>Fiche de sénateur</Text>
      <Vide panne icone="person-outline" titre="Cette fiche n'est pas disponible sur cet appareil."
        corps="Les fiches des sénateurs en fonction sont relevées chaque matin sur data.senat.fr. La fiche officielle se consulte sur le site du Sénat."
        lien={{ texte: "Ouvrir senat.fr", url: "https://www.senat.fr/senateurs/senatl.html" }} />
    </Page>
  );
  const s = fiche.senateur;
  const nom = `${s.prenom} ${s.nom}`;
  const libelle = (c: string) => ix?.categories.find(x => x.cat === c)?.libelle || c;
  const srcSen: Src | null = ix ? ix.sources.general || null : null;
  const titre = civilite === "Mme" ? "Sénatrice" : civilite ? "Sénateur" : "Membre du Sénat";
  const natures = parNature(s.appartenances || []);
  const fonctions = natures.flatMap(g => g.organismes.map((a, i) => ({ a, nature: i ? null : g.nature })));
  /* 29/12/2026 (porteur, P3.9) : au téléphone, une phrase de synthèse, la liste entière à un geste ; toutes dans la colonne
     de l'ordinateur. Une seule responsabilité s'affiche telle quelle. */
  const replie = !bureau && !toutesFonctions && fonctions.length > 1;
  const montrees = replie ? [] : fonctions;
  const permanente = natures.find(g => /^Commission permanente/.test(g.nature))?.organismes[0] ?? null;
  const synthese = `Siège dans ${fonctions.length} organismes du Sénat${permanente ? `, dont ${/^(commission|délégation|mission)/i.test(permanente.organisme) ? "la " : ""}${permanente.organisme.charAt(0).toLowerCase() + permanente.organisme.slice(1)}` : ""}.`;
  const premiereNature = montrees.find(x => x.nature && MOTS_NATURE[x.nature])?.nature ?? null;
  const recents = faitsRecents(fiche.entrees || [], jourParis(new Date()));
  /* 2. CE QU'IL OU ELLE FAIT AUJOURD'HUI : la phrase, puis les responsabilités rangées par nature, telles que le Sénat les publie. */
  const aujourdhui = (
    <View style={{ gap: PAS * 2 }} testID="appartenances">
      <Text style={TYPO.section} {...niveauTitre(2)}>Ses responsabilités</Text>
      {montrees.map(({ a, nature }, i) => (
        <View key={`${a.organisme}-${i}`} testID="responsabilite" style={{ gap: PAS }}>
          {nature ? (
            <View style={{ flexDirection: "row", alignItems: "center", marginTop: i ? PAS * 2 : 0 }}>
              <Text style={TYPO.etiquette} {...niveauTitre(3)}>{nature}</Text>
              {MOTS_NATURE[nature] && nature !== premiereNature ? <AideTerme mot={MOTS_NATURE[nature]} /> : null}
            </View>
          ) : null}
          <Text style={TYPO.corps}>{a.organisme.charAt(0).toUpperCase() + a.organisme.slice(1)}</Text>
          <Text style={TYPO.note}>{[a.fonction, a.depuis ? `depuis le ${dateFr(a.depuis)}` : null].filter(Boolean).join(" · ")}</Text>
          {/* 26/12/2026 (porteur) : le premier terme de la page se déplie sur place ; les suivants gardent leur « ? » (ADR 0040). */}
          {nature && nature === premiereNature ? <CeQueCaVeutDire mot={MOTS_NATURE[nature]} /> : null}
        </View>
      ))}
      {replie ? <Text style={TYPO.corps} testID="synthese-responsabilites">{synthese}</Text> : null}
      {replie ? (
        <Pressable onPress={() => setToutesFonctions(true)} accessibilityRole="button" testID="autres-responsabilites" aria-expanded={false}
          style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start", ...enfonce(pressed) })}>
          <Text style={TYPO.lien}>{`Voir les ${fonctions.length} responsabilités`}</Text>
        </Pressable>
      ) : null}
      {!fonctions.length ? <Text style={TYPO.note}>Ses commissions ne figurent pas dans le relevé dont dispose Repère. Sa fiche officielle les indique.</Text> : null}
    </View>
  );
  return (
    <Page colonnes={false}>
      <Stack.Screen options={{ title: nom }} />
      <FilAriane chambre="senateurs" nom={nom} />
      <SectionsFiche>
      {/* 1. QUI : une ligne par fait, rien de replié. */}
      <SectionFiche cle="qui">
      <View testID="tete-senateur" style={{ flexDirection: "row", gap: PAS * 4, alignItems: "flex-start" }}>
        <Avatar nom={nom} taille={64} photo={photo} portrait={["Portrait " + de(nom), civilite === "Mme" ? "sénatrice" : civilite ? "sénateur" : null, s.circonscription].filter(Boolean).join(", ")} />
        <View style={{ flex: 1, gap: PAS }}>
          <Text style={TYPO.question} {...niveauTitre(1)}>{nom}</Text>
          <Text style={TYPO.corps}>{[civilite ? titre : null, s.circonscription].filter(Boolean).join(" · ")}</Text>
          {s.groupe ? <Text style={TYPO.note}>Groupe : {s.groupe}</Text> : null}
          {s.debut_mandat ? <Text style={TYPO.note}>Mandat en cours depuis le {dateFr(s.debut_mandat)}</Text> : null}
        </View>
      </View>
      {photo ? <CreditPhoto photo={photo} /> : null}
      </SectionFiche>
      <SousNav />
      <SectionFiche cle="role">
      <Text style={TYPO.corps} testID="role-senateur">{titre} : participe au vote des lois et au contrôle du Gouvernement.</Text>
      {bureau ? null : aujourdhui}
      </SectionFiche>
      <View style={bureau ? { flexDirection: "row", alignItems: "flex-start", gap: PAS * 10 } : { gap: PAS * 8, marginTop: PAS * 4 }}>
        <View style={[{ gap: PAS * 8 }, bureau && { flex: 2, minWidth: 0 }]}>
          {/* 3. CE QU'IL OU ELLE A FAIT RÉCEMMENT : trois faits datés, puis deux à un geste, tous types mêlés, la même règle pour chacun ; aucun compte. */}
          <SectionFiche cle="activite" gap={PAS * 8}>
          <View style={{ gap: PAS * 3 }} testID="faits-recents">
            <Text style={TYPO.section} {...niveauTitre(2)}>Publié récemment</Text>
            {recents.length ? recents.slice(0, bureau || tousRecents ? undefined : 3).map((x, i) => <LigneTravail key={estDossier(x) ? x.cle : `${x.date}-${i}`} x={x} ouvrir={setDetail} />) : (
              <Vide panne icone="document-text-outline" titre="Ses travaux ne sont pas disponibles dans Repère."
                corps={`Les données ouvertes du Sénat ne portent pas de document rattaché de façon sûre à ce nom. Cela ne dit rien de son activité : sa fiche officielle fait foi.`} lien={{ texte: "Ouvrir senat.fr", url: officielle || "https://www.senat.fr" }} />
            )}
            {!bureau && !tousRecents && recents.length > 3 ? (
              <Pressable onPress={() => setTousRecents(true)} accessibilityRole="button" testID="recents-suite" style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start", ...enfonce(pressed) })}>
                <Text style={TYPO.lien}>Voir les suivants</Text>
              </Pressable>
            ) : null}
          </View>
          {parCat.length ? (
            <Details titre="Ses travaux par type">
              <Text style={TYPO.note}>Textes déposés ou cosignés, rapports et questions publiés depuis le début de son mandat en cours, rattachés par son nom quand il est unique parmi les sénateurs en fonction.</Text>
              {parCat.map(([c, es]) => {
                const n = ouverts[c] || PAR_CAT, lignes = regrouper(es);
                return (
                  <View key={c} style={{ gap: PAS * 3, marginTop: PAS * 3 }} testID={`travaux-${c}`}>
                    <Text style={[TYPO.corps, { fontWeight: "700" }]} {...niveauTitre(3)}>{libelle(c)}</Text>
                    {lignes.slice(0, n).map((x, i) => <LigneTravail key={estDossier(x) ? x.cle : `${x.date}-${i}`} x={x} ouvrir={setDetail} />)}
                    {lignes.length > n ? (
                      <Pressable onPress={() => setOuverts(o => ({ ...o, [c]: n + PAR_CAT * 2 }))} accessibilityRole="button" accessibilityLabel={`Voir plus : ${libelle(c)}`}
                        style={({ pressed }) => ({ minHeight: CIBLE, alignItems: "center", justifyContent: "center", borderRadius: RAYON.pastille, borderWidth: 1, borderColor: couleurs.trait, ...enfonce(pressed) })}>
                        <Text style={TYPO.lien}>Voir plus</Text>
                      </Pressable>
                    ) : null}
                  </View>
                );
              })}
            </Details>
          ) : null}
          </SectionFiche>
          {/* 4. OÙ VÉRIFIER. */}
          <SectionFiche cle="verifier">
          <View style={{ gap: PAS }} testID="ou-verifier">
            <Text style={TYPO.section} {...niveauTitre(2)}>Où vérifier</Text>
            <Pressable onPress={() => ouvrirLien(officielle || "https://www.senat.fr/senateurs/senatl.html")} accessibilityRole="link"
              accessibilityLabel={`Fiche officielle de ${nom} sur senat.fr, ouvre un site externe`} testID="fiche-officielle"
              style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
              <Text style={TYPO.lien}>{officielle ? "Sa fiche officielle sur senat.fr ↗" : "La liste des sénateurs sur senat.fr ↗"}</Text>
            </Pressable>
            <SourceSenat source={srcSen} releveLe={ix?.genere_le} />
            <LigneHatvp mandat="senateurs" id={fiche.matricule} />
          </View>
          </SectionFiche>
          {/* VOIR AUSSI : deux suites nommées, dans le même sujet. */}
          <VoirAussi suites={[
            { cle: "vers-travaux", icone: "business-outline", texte: `Les travaux du Sénat ${de(nom)}`, aller: () => router.push({ pathname: "/senat-travaux", params: { m: fiche.matricule } }) },
            { cle: "vers-senateurs", icone: "people-outline", texte: "Tous les sénateurs", aller: () => router.push({ pathname: "/elus", params: { f: "senateurs" } }) },
            { cle: "vers-procedure", icone: "git-network-outline", texte: "Comment une loi devient loi", aller: () => router.push("/procedure") },
          ]} />
        </View>
        {bureau ? <View testID="colonne-responsabilites" role="complementary" aria-label="Ses responsabilités" style={{ flex: 1, minWidth: 0, padding: PAS * 6, borderRadius: RAYON.bloc, backgroundColor: couleurs.carte, borderWidth: 1, borderColor: couleurs.trait }}>{aujourdhui}</View> : null}
      </View>
      </SectionsFiche>
      <DetailTravail e={detail} fermer={() => setDetail(null)} noms={ix?.noms || {}} source={detail && ix ? ix.sources[SOURCE_DE[detail.cat]] : null} enquete={detail?.cat === "enquetes"} />
    </Page>
  );
}
