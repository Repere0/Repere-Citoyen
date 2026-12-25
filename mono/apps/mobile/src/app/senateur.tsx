/* LA FICHE D'UN SÉNATEUR (porteur, 16/12/2026, chantier Sénat).
 * Ce qu'elle montre : photo Wikimedia Commons sous licence libre et son crédit (D27), sinon les initiales ; nom,
 * groupe, circonscription, début du mandat en cours ; les organismes dont il est membre (tels que publiés) ; ses
 * travaux rattachés, par catégorie dans un ordre fixe, les plus récents d'abord ; le lien vers sa fiche officielle.
 * Ce qu'elle ne montre jamais : un nombre de travaux, une présence ou une absence, un patrimoine, un rang (invariants
 * 3 et 8). « Voir plus » ne dit pas combien il en reste. Le fichier du sénateur n'est demandé qu'à l'ouverture. */
import { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Stack, router, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { dateFr, de } from "@repere/core";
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
import { CarteTravail, DetailTravail, SourceSenat, usePhotoSenateur } from "../ui/senat-travaux";
import type { Entree, IndexSenat, SourceSenat as Src } from "../lib/senat-travaux";
import { ouvrirLien } from "../lib/ouvrir-lien";

type Appartenance = { organisme: string; type?: string | null; depuis?: string | null; fonction?: string | null };
type Fiche = { v: number; matricule: string; senateur: { nom: string; prenom: string; circonscription?: string | null; groupe?: string | null; debut_mandat?: string | null; appartenances?: Appartenance[] }; entrees: Entree[] };
const PAR_CAT = 5;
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
      <Vide icone="person-outline" titre="Cette fiche n'est pas disponible sur cet appareil."
        corps="Les fiches des sénateurs en fonction sont relevées chaque matin sur data.senat.fr. La fiche officielle se consulte sur le site du Sénat."
        lien={{ texte: "Ouvrir senat.fr", url: "https://www.senat.fr/senateurs/senatl.html" }} />
    </Page>
  );
  const s = fiche.senateur;
  const nom = `${s.prenom} ${s.nom}`;
  const libelle = (c: string) => ix?.categories.find(x => x.cat === c)?.libelle || c;
  const srcSen: Src | null = ix ? ix.sources.general || null : null;
  return (
    <Page>
      <Stack.Screen options={{ title: nom }} />
      <FilAriane chambre="senateurs" nom={nom} />
      <View testID="tete-senateur" style={{ flexDirection: "row", gap: PAS * 4, alignItems: "center" }}>
        <Avatar nom={nom} taille={72} photo={photo} portrait={["Portrait " + de(nom), civilite === "Mme" ? "sénatrice" : civilite ? "sénateur" : null, s.circonscription].filter(Boolean).join(", ")} />
        <View style={{ flex: 1, gap: PAS }}>
          <Text style={TYPO.question} {...niveauTitre(1)}>{nom}</Text>
          <Text style={TYPO.note}>{[civilite === "Mme" ? "Sénatrice" : civilite ? "Sénateur" : null, s.circonscription, s.groupe].filter(Boolean).join(" · ")}</Text>
          {s.debut_mandat ? <Text style={TYPO.note}>Mandat en cours depuis le {dateFr(s.debut_mandat)}</Text> : null}
        </View>
      </View>
      {photo ? <CreditPhoto photo={photo} /> : null}
      <Pressable onPress={() => ouvrirLien(officielle || "https://www.senat.fr/senateurs/senatl.html")} accessibilityRole="link"
        accessibilityLabel={`Fiche officielle de ${nom} sur senat.fr, ouvre un site externe`} testID="fiche-officielle"
        style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
        <Text style={TYPO.lien}>{officielle ? "Sa fiche officielle sur senat.fr ↗" : "La liste des sénateurs sur senat.fr ↗"}</Text>
      </Pressable>

      {s.appartenances && s.appartenances.length ? (
        <View style={{ gap: PAS * 2 }} testID="appartenances">
          <Text style={TYPO.etiquette} {...niveauTitre(2)}>Membre de</Text>
          {[...s.appartenances].sort((a, b) => a.organisme.localeCompare(b.organisme, "fr")).map((a, i) => (
            <View key={i} style={{ padding: PAS * 3, borderRadius: RAYON.bloc, backgroundColor: couleurs.carte, borderWidth: 1, borderColor: couleurs.trait }}>
              <Text style={TYPO.corps}>{a.organisme}</Text>
              <Text style={TYPO.note}>{[a.fonction, a.depuis ? `depuis le ${dateFr(a.depuis)}` : null].filter(Boolean).join(" · ")}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={{ gap: PAS * 2 }}>
        <Text style={TYPO.etiquette} {...niveauTitre(2)}>Ses travaux rattachés</Text>
        <Text style={TYPO.note}>Textes déposés ou cosignés, rapports et questions publiés depuis le début de son mandat en cours, rattachés par son nom quand il est unique parmi les sénateurs en fonction. Le calendrier des séances et des réunions est dans « Travaux du Sénat ».</Text>
      </View>
      {!parCat.length ? (
        <Vide icone="document-text-outline" titre="Aucun travail rattaché à ce nom dans les données ouvertes du Sénat pour ce mandat."
          corps="Un nom publié autrement (homonyme, orthographe) n'est pas rattaché : la fiche officielle fait foi." lien={{ texte: "Ouvrir senat.fr", url: officielle || "https://www.senat.fr" }} />
      ) : parCat.map(([c, es]) => {
        const n = ouverts[c] || PAR_CAT;
        return (
          <View key={c} style={{ gap: PAS * 3 }} testID={`travaux-${c}`}>
            <Text style={[TYPO.corps, { fontWeight: "700" }]} {...niveauTitre(3)}>{libelle(c)}</Text>
            {es.slice(0, n).map((e, i) => <CarteTravail key={`${e.date}-${i}`} e={e} ouvrir={setDetail} />)}
            {es.length > n ? (
              <Pressable onPress={() => setOuverts(o => ({ ...o, [c]: n + PAR_CAT * 2 }))} accessibilityRole="button" accessibilityLabel={`Voir plus : ${libelle(c)}`}
                style={({ pressed }) => ({ minHeight: CIBLE, alignItems: "center", justifyContent: "center", borderRadius: RAYON.pastille, borderWidth: 1, borderColor: couleurs.trait, ...enfonce(pressed) })}>
                <Text style={TYPO.lien}>Voir plus</Text>
              </Pressable>
            ) : null}
          </View>
        );
      })}
      <Pressable onPress={() => router.push({ pathname: "/senat-travaux", params: { m: fiche.matricule } })} accessibilityRole="link" testID="vers-travaux"
        style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, ...enfonce(pressed) })}>
        <Ionicons name="business-outline" size={18} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
        <Text style={TYPO.lien}>Tous les travaux du Sénat</Text>
      </Pressable>
      <SourceSenat source={srcSen} releveLe={ix?.genere_le} />
      <DetailTravail e={detail} fermer={() => setDetail(null)} noms={ix?.noms || {}} source={detail && ix ? ix.sources[SOURCE_DE[detail.cat]] : null} enquete={detail?.cat === "enquetes"} />
    </Page>
  );
}
