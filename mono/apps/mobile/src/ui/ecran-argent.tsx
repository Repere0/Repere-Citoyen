/* « OÙ VA L'ARGENT DE … ? » — spike visuel du 30/09/2026.
 *
 * Ordre de chaque bloc : phrase humaine -> chiffre cle -> visuel -> « En
 * clair » -> ⓘ Source -> repli (« Ce que ça ne veut pas dire »). Les
 * montants par habitant sont ceux que l'OFGL publie (aucun calcul) ; les parts
 * « sur 100 € » sont des calculs de Repere, annonces comme tels dans la
 * feuille de source et dans « Détails du calcul ».
 *
 * Mots courants d'abord : « dette » (et non « encours de dette »), « en 2025 »
 * (et non « exercice 2025 »). Les phrases partagees avec le site (rapports,
 * sous-titre, calcul) restent intactes au niveau 3, pour que les deux supports
 * disent la meme chose. */
import { DroiteEnTete } from "./reglages";
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";
import { useEffect, useState } from "react";
import { FlatList, Modal, Platform, Pressable, Text, TextInput, View } from "react-native";
import { anneeDuLien, lienBloc } from "../lib/adresse-web";
import { Stack, useLocalSearchParams } from "expo-router";
import {
  chiffresComptes, repartitionDepenses, etatDette, comptesAbsents, comptesIncoherents, comptesInsuffisants, diffEuros, eurosArrondis,
  evolution, exercicesEcartes, financementProjet, INTRO_EVOLUTION, introRapports, montantCourt, noteRattachement,
  NOTE_EVOLUTION, NOTE_FINANCEMENT, nomDispositif, parHabitant, partReperee, perimetreChange, phraseEcartes,
  phraseProjetLocal, rapports, sousTitreRapports, euros, CALCUL_REPERE, LIBELLES, exercicePrecedent, exerciceDe, correspond, motsCible, motsRecherche, population,
} from "@repere/core";
import { Bouton, Carte, Definitions, LienSortant, Vide } from "../lib/composants";
import { listerExercices, PROJETS_PAS_ARRIVES, projetsAucun } from "../lib/absences";
import { srcComptes, srcComptesPublies, srcProjets } from "../lib/sources";
import { useCommuneChoisie } from "../lib/useCommune";
import { ACCENTS, CIBLE, couleurs, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Onglets } from "../ui/stitch";
import { AvecDonnees, Page, Question, insecable } from "../ui/page";
import { DateDonnee } from "../ui/fraicheur";
import { phrasesMoyenne, useMoyenneDepenses } from "../lib/moyenne";
import { PastilleSource } from "../ui/source";
import { BoutonPartageTexte, ligneSource } from "../ui/partage/partager-texte";
import { PartageBudget } from "./partage/partage-budget";
import { Resume } from "../ui/resume";
import { ExplicationBudget } from "./resume-clair";
import { useSelection } from "../lib/selection";
import Ionicons from "@expo/vector-icons/Ionicons";
import { BarreBudget, BarrePart, Compteur, DeuxAnnees, Depli, Financement, Mois, RepartitionCent, Tendance, VariationAnnuelle } from "../ui/visuels";
import { SignalerErreur } from "../ui/contact";
import { enfonce } from "../ui/mouvement";
import { niveauTitre } from "../ui/titre";
import { useMeta } from "../lib/meta";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { de, que, mentionPopulationComptes, cascadeBudget, evolutionEmpilee } from "@repere/core";
import { CascadeBudget, EvolutionEmpilee, Infographie } from "./infographie";
import { chargerAgregatsRegionaux } from "../lib/donnees";
import { EtapesBudget } from "./etape-budget";
import { nomPropre } from "@repere/core";
import { LienFleche } from "./liens-premium";

type Rapport = { l: string; v: string; d: string };
/* Le sigle seul ne dit rien au lecteur : nom complet d'abord, sigle entre parenthèses (nom publié par la source). */
export const PROJETS_EN_TETE = 3;

/* TOUTES LES AIDES, DANS UNE FEUILLE QUI SE CHERCHE ET SE FILTRE (13/11/2026, porteur).
 * Vingt-deux projets à la suite faisaient défiler l'écran sans fin. Ici : un champ de recherche sur
 * l'intitulé, et un filtre par dispositif (DETR, DSIL…) construit à partir des SEULS dispositifs
 * présents dans la liste — jamais une catégorie inventée. L'ordre reste celui de la source. */
function ToutesLesAides({ ouvert, fermer, liste, nom, nomDe, depart = "" }: {
  ouvert: boolean; fermer: () => void; liste: Projet[]; nom: string; nomDe: (code: string) => string; depart?: string;
}) {
  /* V10 P0-2 : venue de la recherche (« école Melun »), la feuille s'ouvre déjà filtrée sur le sujet cherché. */
  const [q, setQ] = useState(depart);
  const [dispositif, setDispositif] = useState<string | null>(null);
  const marges = useSafeAreaInsets();
  const sansAccents = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const dispositifs = [...new Set(liste.map(p => p.dispositif).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), "fr"));
  const filtres = liste.filter(p =>
    (!dispositif || p.dispositif === dispositif)
    /* Le texte tapé tel quel, ou chaque mot au début d'un mot de l'intitulé (« école numérique », comme la recherche). */
    && (!q.trim() || sansAccents(String(p.intitule || "")).includes(sansAccents(q.trim())) || correspond(motsRecherche(q), motsCible(String(p.intitule || "")))));
  return (
    <Modal visible={ouvert} animationType="slide" onRequestClose={fermer} transparent={false}>
      <View style={{ flex: 1, backgroundColor: couleurs.sol, paddingTop: marges.top + PAS * 3, paddingBottom: marges.bottom }}>
        <View style={{ paddingHorizontal: PAS * 6, gap: PAS * 3 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 3 }}>
            <Text style={[TYPO.question, { flex: 1 }]} {...niveauTitre(2)}>Les {liste.length} projets aidés</Text>
            <Pressable onPress={fermer} accessibilityRole="button" accessibilityLabel="Fermer la liste des projets"
              style={({ pressed }) => ({ minHeight: CIBLE, minWidth: CIBLE, alignItems: "center", justifyContent: "center", ...enfonce(pressed) })}>
              <Text style={[TYPO.corps, { fontFamily: POLICE.titre }]}>Fermer</Text>
            </Pressable>
          </View>
          <TextInput value={q} onChangeText={setQ} placeholder="Rechercher un projet" placeholderTextColor={couleurs.sourd}
            accessibilityLabel="Rechercher un projet par son intitulé" testID="recherche-projets"
            style={{ minHeight: CIBLE, borderRadius: RAYON.bloc, borderWidth: 1, borderColor: couleurs.trait, backgroundColor: couleurs.carte,
              paddingHorizontal: PAS * 4, fontSize: 16, fontFamily: POLICE.texte, color: couleurs.encre }} />
          {dispositifs.length > 1 ? (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2 }}>
              {[null, ...dispositifs].map(code => {
                const on = dispositif === code;
                return (
                  <Pressable key={String(code)} onPress={() => setDispositif(code as string | null)} accessibilityRole="button"
                    accessibilityState={{ selected: on }} aria-pressed={on} accessibilityLabel={code ? `Filtrer sur les aides ${nomDe(code as string)}` : "Toutes les aides"}
                    style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", paddingHorizontal: PAS * 4, borderRadius: RAYON.pastille,
                      borderWidth: on ? 2 : 1, borderColor: on ? couleurs.encre : couleurs.trait, backgroundColor: couleurs.carte, ...enfonce(pressed) })}>
                    <Text style={[TYPO.note, on ? { color: couleurs.encre, fontFamily: POLICE.titre } : null]}>{code ? String(code) : "Toutes"}</Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          <Text style={TYPO.micro} accessibilityLiveRegion="polite" testID="compte-projets">
            {filtres.length} projet{filtres.length > 1 ? "s" : ""} sur {liste.length}
          </Text>
        </View>
        <FlatList
        {...MARQUE_DEFILEMENT}
          data={filtres}
          keyExtractor={(p, i) => `${p.annee}-${p.dispositif}-${i}`}
          /* Tout rendre : une commune publie quelques dizaines d'aides au plus, et la MEME VERITE que le
             site exige que chaque phrase de projet soit lisible ici (tests/meme-verite.mjs). */
          initialNumToRender={200}
          windowSize={21}
          contentContainerStyle={{ padding: PAS * 6, gap: PAS * 3 }}
          /* Vague 3 (17/11/2026) : l'état vide commun, avec le geste qui en sort. */
          ListEmptyComponent={<Vide icone="search-outline" titre={`Aucun projet publié pour ${nom} ne correspond à cette recherche.`}
            corps="La recherche porte sur l'intitulé des projets aidés, dans le dispositif choisi. Effacez-la pour revoir toute la liste."
            action="Effacer la recherche" onAction={() => { setQ(""); setDispositif(null); }} />}
          renderItem={({ item: p }) => {
            const f = financementProjet(p);
            const cout = f && f.cout ? montantCourt(f.cout) : null;
            return (
              <Carte echelon="ville" titre={`${p.annee} · aide ${nomDe(p.dispositif)}`}>
                {/* 01/12/2026 (méga-bench UX, UX-07) : l'intitulé est celui de la source, recopié sans accents (« Securisation ») :
                        il est donc CITÉ, entre guillemets, jamais repris comme un titre de Repère. */}
                      <Text style={TYPO.reponse}>{`«\u00a0${p.intitule}\u00a0»`}</Text>
                {f && f.partPct !== null && cout ? (
                  <Text style={TYPO.note}>{`${euros(f.subvention)} de l'État sur ${euros(f.cout as number)}.`}</Text>
                ) : null}
                {/* La phrase du site, mot pour mot : l'application ne dit pas autre chose (meme-verite.mjs). */}
                <Text style={TYPO.note}>{phraseProjetLocal(p, nom)}</Text>
                {noteRattachement(p) ? <Text style={TYPO.note}>{noteRattachement(p)}</Text> : null}
              </Carte>
            );
          }}
        />
      </View>
    </Modal>
  );
}

const aideNommee = (projets: unknown, code: string) => {
  const nom = nomDispositif(projets, code);
  return nom && nom !== code ? `${nom} (${code})` : code;
};

type Projet = { annee: number; dispositif: string; intitule: string; subvention: number; cout?: number; ancien_code?: string };

/* Le sujet entre dans le titre : deux replis « Ce que ça ne veut pas dire »
   cote a cote avaient le meme nom accessible (spike du 30/09/2026). */
function PasCeQueCaDit({ r, sujet }: { r?: Rapport; sujet: string }) {
  if (!r) return null;
  return <Depli titre={`Ce que ça ne veut pas dire (${sujet})`}><Text style={TYPO.corps}>{r.d}</Text></Depli>;
}

/* V10.1, INFOGRAPHIE 2 : les dépenses par habitant de chaque exercice publié, empilées, et la médiane de la strate de
   la commune pour chacun (agregats-regionaux.json, lu une fois). Moins de deux exercices complets : rien (la vue
   « Évolution » dit déjà qu'il n'y a pas d'évolution calculable). */
function EvolutionBudget({ fiche, index, dep, insee, nom, source }: { fiche: unknown; index: { departements?: { code: string; region_code?: string | null }[] } | null; dep: string; insee: string | null; nom: string; source: ReturnType<typeof srcComptes> }) {
  const [region, setRegion] = useState<unknown>(null);
  const code = index && index.departements ? index.departements.find(x => x.code === dep)?.region_code ?? null : null;
  useEffect(() => {
    let vivant = true;
    chargerAgregatsRegionaux().then(r => {
      const regions = r.donnees ? (r.donnees as { regions?: Record<string, unknown> }).regions : undefined;
      if (vivant && code && regions) setRegion(regions[code] || null);
    }, () => {});
    return () => { vivant = false; };
  }, [code]);
  const e = evolutionEmpilee(fiche as never, region as never, insee);
  if (!e) return null;
  const [premier, dernier] = [e.barres[0], e.barres[e.barres.length - 1]];
  const pct = Math.round(((dernier.total - premier.total) / premier.total) * 100);
  const sens = pct > 0 ? `+${pct} %` : pct < 0 ? `−${Math.abs(pct)} %` : "0 %";
  return (
    <Carte echelon="ville" titre="Exercice par exercice">
      <Infographie testID="evolution-budget" titre="Dépenses par habitant, par exercice publié"
        phrase={`De ${premier.an} à ${dernier.an}, les dépenses ${de(nom)} passent de ${premier.total.toLocaleString("fr-FR")} € à ${dernier.total.toLocaleString("fr-FR")} € par habitant (${sens}, calcul Repère).`}
        alt={`Dépenses par habitant ${de(nom)}, par exercice : ${e.barres.map(b => `${b.an} : ${b.total} € (salaires ${b.salaires} €, investissement ${b.investissement} €, autres ${b.autres} €${b.mediane !== null ? `, médiane des communes de sa taille ${b.mediane} €` : ""})`).join(" ; ")}.`}
        methode="montants par habitant publiés par l'OFGL ; « autres dépenses », la variation et la médiane des communes d'Île-de-France de la même strate de population (DGCL) sont des calculs de Repère, aucune commune n'est rangée."
        limites={`seuls les exercices publiés et complets sont dessinés${e.absentes.length ? ` (${e.absentes.join(" et ")} : comptes non publiés dans Repère, la ligne n'est pas continue)` : ""}${e.incomplets.length ? ` ; ${e.incomplets.join(" et ")} : publié sans toutes les lignes (salaires, investissement), pas de colonne` : ""} ; les montants ne sont pas corrigés de l'inflation.`}
        source={source}>
        <EvolutionEmpilee barres={e.barres} />
      </Infographie>
    </Carte>
  );
}

/* La note de méthode de la médiane, dans « Détails du calcul » (01/12/2026, C11). */
function NoteMediane({ nom, valeur, index, dep, an, insee, pop }: { nom: string; valeur: number; index: { departements?: { code: string }[] } | null; dep: string; an: string; insee: string | null; pop: number | null }) {
  const m = useMoyenneDepenses(index, dep, an, true);
  if (!m) return null;
  const p = phrasesMoyenne(nom, valeur, m, { insee, pop });
  if (!p) return null;
  return (
    <View style={{ gap: 2 }}>
      <Text style={[TYPO.note, { color: couleurs.encre, fontWeight: "600" }]}>Comment est calculée la médiane ?</Text>
      <Text style={TYPO.note}>{p.note}</Text>
    </View>
  );
}

/* La comparaison regionale (crochet : les fichiers des departements de la region sont lus
   une fois par session). Rien tant qu'elle n'est pas calculable : pas de place reservee. */
function Comparaison({ nom, valeur, index, dep, an, insee, pop }: { nom: string; valeur: number; index: { departements?: { code: string }[] } | null; dep: string; an: string; insee: string | null; pop: number | null }) {
  const m = useMoyenneDepenses(index, dep, an, true);
  if (!m) return null;
  const p = phrasesMoyenne(nom, valeur, m, { insee, pop });
  if (!p) return null;
  /* V10.1 P1-4 : sans médiane de sa strate (Paris, strate de moins de 5 communes), la phrase vraie, aucun chiffre. */
  if (p.absente) return <Text testID="comparaison-strate" style={TYPO.note}>{p.absente}</Text>;
  return (
    <View testID="comparaison-strate" style={{ gap: 2 }}>
      {/* 01/12/2026 (C11) : le montant de la commune est le grand chiffre juste au-dessus ; il n'est pas répété ici.
          V10.1 P1-4 : la strate et sa médiane, l'écart en %, puis la mention du calcul (invariant 3). */}
      <Text style={TYPO.corps}><Text style={{ fontWeight: "600" }}>{insecable(p.court).replace(/(\d) (\d{3})/g, "$1\u00a0$2").replace(/ €/g, "\u00a0€")}</Text>{` · écart\u00a0${p.ecart.replace(" %", "\u00a0%")}`}
        {/* La mention du calcul dans la même phrase : une ligne à part faisait passer Finances au-delà de 2 écrans
            (Amponville, 1 705 px, CI du 15/12). L'écart signé dit déjà « au-dessus » ou « en dessous ». */}
        <Text style={TYPO.note}>{" (calcul Repère, comparaison factuelle : aucune commune n'est rangée)."}</Text></Text>
      {/* Audit 5 s : l'explication du calcul se deplie, elle ne s'impose pas. 01/12/2026 (C11) : dans « Détails du calcul »,
          avec les autres calculs de la page (NoteMediane). */}
    </View>
  );
}

/* Les trois vues du budget (maquette Stitch « Finances », 09/11/2026). Le contrôle segmenté
   choisit la vue ; le niveau 3 (« Détails du calcul ») garde TOUS les rapports, quelle que soit la
   vue : rien n'est retiré, et le site dit la même chose (meme-verite.mjs). */
type Vue = "cent" | "evolution" | "recettes";
const VUES: { cle: Vue; texte: string }[] = [
  /* 01/12/2026 (UX-13) : « 100 € citoyen » ne disait rien ; « Sur 100 € » est la phrase de la page. */
  { cle: "cent", texte: "Sur 100 €" },
  { cle: "evolution", texte: "Évolution" },
  { cle: "recettes", texte: "Recettes" },
];
/* Une variation en pourcentage, arrondie au dixième : un calcul de Repère, annoncé comme tel. */
const variation = (m1: number, m2: number) => {
  if (!(m1 > 0)) return null;
  const v = Math.round((m2 - m1) / m1 * 1000) / 10;
  return `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`;
};

export default function Argent() {
  const selection = useSelection();
  const nomMeta = selection.choix?.nom || null;
  const choixInsee = selection.choix?.insee ?? null;
  useMeta(nomMeta && `Où va l'argent ${de(nomMeta)} : dépenses, recettes, dette et projets, d'après les comptes officiels publiés par l'OFGL.`);
  const { reessayer } = useCommuneChoisie();
  const [vue, setVue] = useState<Vue>("cent");
  const { projets: projetsCherches } = useLocalSearchParams<{ projets?: string }>();
  const [tousProjets, setTousProjets] = useState(Boolean(projetsCherches));
  return (
    <AvecDonnees rendu={r => {
      const { d } = r;
      const nom = d.nomCommune;
      /* LIEN PROFOND (V1.1) : « #meaux-77/2024 » ouvre les comptes 2024 s'ils sont publiés ; sinon la dernière année, et une
         phrase le dit. Sans année dans l'adresse : la dernière année publiée, comme avant. */
      const anLien = anneeDuLien();
      const exLien = anLien ? exerciceDe(d.fiche?.comptes, anLien) : null;
      const ex = exLien ?? d.exercice;
      const anAbsent = anLien && !exLien && d.exercice ? anLien : null;
      const rr: Rapport[] = ex ? rapports(ex.ex) : [];
      const ch = ex ? chiffresComptes(ex.ex) : null;
      const repartition = ex ? repartitionDepenses(ex.ex) : null;
      const hab = ex ? parHabitant(ex.ex) : null;
      /* « Copier la citation » (V1.1) : la phrase du chiffre principal, et le lien profond de son année. */
      const citationBudget = ex && hab && hab.depenses !== null && Platform.OS === "web"
        ? { phrase: `Dépenses ${ex.an} ${de(nom)} : ${hab.depenses.toLocaleString("fr-FR")} € par habitant et par an.`, lien: lienBloc(choixInsee, ex.an) }
        : ex && hab && hab.depenses !== null ? { phrase: `Dépenses ${ex.an} ${de(nom)} : ${hab.depenses.toLocaleString("fr-FR")} € par habitant et par an.` } : undefined;
      /* V54 : tendance par habitant d'un exercice a l'autre (calcul Repere, annonce comme tel).
         Absente si l'exercice precedent n'est pas publie (exercicePrecedent renvoie null). */
      const precedent = ex && d.fiche && d.fiche.comptes ? exercicePrecedent(d.fiche.comptes, ex.an) : null;
      const tendancePct = hab && hab.depenses !== null && precedent && precedent.hab.depenses !== null && precedent.hab.depenses > 0
        ? Math.round(((hab.depenses - precedent.hab.depenses) / precedent.hab.depenses) * 1000) / 10 : null;
      const rap = (re: RegExp) => rr.find(o => re.test(o.v));
      const ecartes = exercicesEcartes(d.fiche, ex);
      const phraseEc = phraseEcartes(ecartes, nom);
      const agregats = (r.index && r.index.agregats) || [];
      const evo = evolution(d.fiche, agregats);
      const listeProjets: Projet[] = r.projetsLus
        ? ((d.faits || []).filter((x: { type: string }) => x.type === "projet").map((x: { p: Projet }) => x.p) as Projet[])
        : [];
      /* Les trois aides les plus élevées, d'abord. `subvention` absente : le projet reste dans la liste
         complète, jamais en tête — on ne met pas devant ce qu'on ne sait pas chiffrer. */
      const projetsEnTete = [...listeProjets]
        .sort((x, y) => (financementProjet(y)?.subvention ?? -1) - (financementProjet(x)?.subvention ?? -1))
        .slice(0, PROJETS_EN_TETE);
      const dep = ch && ch.depenses !== null ? montantCourt(ch.depenses) : null;
      const rec = ch && ch.recettes !== null ? montantCourt(ch.recettes) : null;
      /* LE GRAND CHIFFRE DE CHAQUE VUE. Tout vient des comptes publiés ; l'évolution est un calcul, et
         le dit. Un chiffre absent reste `null` : la carte n'affiche alors pas de nombre (invariant 5). */
      /* Audit V4 (R3, 15/12/2026) : la population avec laquelle l'OFGL a calculé le montant par habitant. */
      const popComptes = ex ? mentionPopulationComptes(ex.ex) : null;
      const eur = (v: number | null | undefined) => (typeof v === "number" ? `${v.toLocaleString("fr-FR")} €` : null);
      const hero = vue === "recettes"
        ? { titre: `Ce ${que(nom)} a encaissé en ${ex ? ex.an : ""}`, chiffre: eur(hab && hab.recettes), legende: "par habitant et par an", phrase: rec ? `${rec.texte} au total sur l'année${popComptes ? `, ${popComptes}` : ""}.` : "" }
        : vue === "evolution"
          ? { titre: `L'évolution des dépenses ${de(nom)}`,
              chiffre: tendancePct !== null ? `${tendancePct > 0 ? "+" : ""}${tendancePct.toLocaleString("fr-FR")} %` : null,
              legende: precedent && ex ? `de dépenses par habitant, de ${precedent.an} à ${ex.an} (calcul Repère)` : "calcul Repère",
              phrase: precedent ? "" : "Une seule année de comptes publiée : il n'y a rien à comparer." }
          : /* 01/12/2026 (C11) : « Dépenses 2025 », comme sur l'accueil ; la question de l'écran nomme déjà la commune, et le
             titre long passait sur deux lignes à côté de la pastille « Commune ». */
          { titre: `Dépenses ${ex ? ex.an : ""}`, chiffre: eur(hab && hab.depenses), legende: "par habitant et par an", phrase: dep ? `${dep.texte} au total sur l'année${popComptes ? `, ${popComptes}` : ""}.` : "" };
      const dette = ch && ch.dette !== null ? montantCourt(ch.dette) : null;
      return (
        /* Audit 5 s (V15) : sansDate, la ligne DateDonnee de l'ecran dit deja la date et la source. */
        <Page sansDate>
          {/* Hotfix partage (porteur, 03/12/2026) : l'icône de l'en-tête ouvre la feuille avec la carte budget (chiffre clé,
              jauge, source). Dans l'en-tête et non dans la page : Finances reste sous deux écrans (ux-p0-web.mjs). */}
          <Stack.Screen options={{ title: LIBELLES.argent, headerRight: () => <DroiteEnTete>{ex && hab && hab.depenses !== null
            ? <PartageBudget nom={nom} exercice={ex} srcComptes={d.srcComptes} producteur={(r.index?.sources?.comptes as { producteur?: string } | undefined)?.producteur} />
            : <BoutonPartageTexte titre={`${LIBELLES.argent} ${de(nom)}`} chemin="argent" source={ligneSource(d.srcComptes)} />}</DroiteEnTete> }} />
          {/* 01/12/2026 (C11, 2 écrans au plus) : sans l'étiquette « L'argent de la commune » ; la question le dit. */}
          <Question question={`Où va l'argent ${de(nom)} ?`} />
          {/* V13 bloc A : la date des comptes et leur anciennete, avec la source. */}
          {/* 01/12/2026 (UX-13) : l'organisme reste nommé (parcours-citoyen-web.mjs) ; son nom complet est dans la feuille de source. */}
          {anAbsent && ex ? <Text testID="annee-non-publiee" style={[TYPO.corps, { fontFamily: POLICE.texteMoyen }]}>Les comptes {anAbsent} {de(nom)} ne sont pas publiés : voici ceux de {ex.an}, les derniers publiés.</Text> : null}
          <DateDonnee quoi="Comptes de l'OFGL" date={r.index?.sources?.comptes?.maj} url={r.index?.sources?.comptes?.url} />

          {/* Refonte « légère » (porteur, 09/11/2026) : les onglets en haut de l'écran. */}
          {ex && rr.length >= 2 && ch ? <Onglets etiquette="Vue du budget" valeurs={VUES} actif={vue} choisir={setVue} /> : null}

          {!ex ? (
            <Vide icone="wallet-outline" {...(phraseEc ? comptesIncoherents(nom, phraseEc) : comptesAbsents(nom))} />
          ) : rr.length < 2 || !ch ? (
            <Vide icone="wallet-outline" {...comptesInsuffisants(ex.an)} />
          ) : (
            <>
              {/* COMBIEN (maquette Stitch : le chiffre par habitant, et son équivalent par mois,
                  annoncé comme un calcul). Ce n'est pas ce que paie un foyer : c'est ce que la
                  commune dépense, divisé par le nombre d'habitants (la phrase le dit). */}
              {/* 13/11/2026 (porteur) : LE GRAND CHIFFRE SUIT LE FILTRE. Avant, il montrait toujours la
                  dépense par habitant, quel que soit l'onglet : « Recettes » affichait un chiffre de dépenses.
                  Chaque vue a son chiffre, pris dans les mêmes comptes publiés, et les lignes propres à la vue
                  « 100 € citoyen » ne se répètent plus ailleurs. */}
              <Carte echelon="ville" titre={hero.titre}>
                <Resume geant phrase={hero.phrase} chiffre={hero.chiffre} legende={hero.legende} />
                {vue === "cent" && hab && hab.depenses !== null ? (
                  <Text style={TYPO.note}>
                    Soit <Text style={{ color: ACCENTS.texteAccent, fontFamily: POLICE.texteGras }}>{Math.round(hab.depenses / 12).toLocaleString("fr-FR")} € par mois</Text> (calcul Repère).
                  </Text>
                ) : null}
                {/* La tendance est DÉJÀ le grand chiffre dans la vue « Évolution » : on ne la répète pas. */}
                {vue !== "evolution" && precedent && ex ? <Tendance pct={tendancePct} an1={precedent.an} an2={ex.an} /> : null}
                {/* D23 (ADR 0002), A1 : la commune mediane de la region, un calcul annonce comme tel. */}
                {vue === "cent" && hab && hab.depenses !== null ? <Comparaison nom={nom} valeur={hab.depenses} index={r.index} dep={d.dep} an={ex.an} insee={choixInsee} pop={population(ex.ex)} /> : null}
                {/* 01/12/2026 (C11) : « Ce que finance cet argent » retiré ici : la répartition sur 100 €, juste dessous, le dit
                    avec les mêmes comptes. */}
                {/* Deux chiffres PUBLIES, donc une source sans « calcul ». La moyenne
                    par jour (un calcul) vit dans sa propre carte, plus bas, avec sa
                    pastille « Calculé par Repère » : la mettre ici l'aurait fait passer
                    pour publiee (invariant 4, relecture du 30/09/2026). */}
                {/* OÙ VA CHAQUE 100 € — 01/12/2026 (porteur, C11 : 2 écrans au plus) : dans la carte du chiffre, sous un
                    intertitre daté, au lieu d'une deuxième carte. */}
                {vue === "cent" && (ch.partSalaires !== null || ch.partInvestissement !== null) ? (
                <View style={{ gap: PAS * 3 }}>
                  {/* Plus d'intertitre (marge pour la CI) : le titre de la carte, « Dépenses 2025 », date déjà ces comptes. */}
                  {/* 08/10/2026 (audit) : « Deux postes… » s'affichait avec une seule barre
                     (part des salaires absente) ; l'annee des comptes manquait au titre. */}
                  {/* Même vérité que le site (meme-verite.mjs) : la phrase vient de rapports() dans
                     @repere/core, jamais recomposée ici. */}
                  <Resume phrase={[rap(/salaires/)?.v, rap(/investir/)?.v].filter(Boolean).length
                      ? `Sur 100 € dépensés : ${[rap(/salaires/)?.v, rap(/investir/)?.v].filter(Boolean).join(", ")}.`
                      : ""}
                    >
                    {/* « Test des 3 secondes » (11/11/2026) : une seule barre épaisse, le montant dans chaque segment.
                       Si un des deux postes manque, les lignes d'avant, qui savent n'en montrer qu'un. */}
                    {/* 27/11/2026 : la répartition vient de repartitionDepenses (core), seule règle des trois écrans. */}
                    {repartition
                      ? <BarreBudget parts={repartition} />
                      : <RepartitionCent salaires={ch.partSalaires} investissement={ch.partInvestissement} />}
                  </Resume>
                  {/* 01/12/2026 (C11) : un seul repli pour les deux mises en garde (avant : deux replis à la suite). */}
                  {rap(/salaires/) || rap(/investir/) ? (
                    <Depli titre="Ce que ça ne veut pas dire">
                      <Text style={TYPO.corps}>Le reste des dépenses (« Autres ») n'est pas détaillé par la source.</Text>
                      {rap(/salaires/) ? <Text style={TYPO.corps}>{rap(/salaires/)?.d}</Text> : null}
                      {rap(/investir/) ? <Text style={TYPO.corps}>{rap(/investir/)?.d}</Text> : null}
                    </Depli>
                  ) : null}
                  <PastilleSource source={srcComptes(d)} citation={citationBudget} />
                </View>
                ) : null}
                <PastilleSource source={srcComptesPublies(d)} citation={citationBudget} />
                {/* 12/11/2026 (porteur) : plus de carte de partage ici, elle répétait le chiffre ; le partage est en haut à droite. */}
              </Carte>

              {/* 01/12/2026 (porteur, décision C11) : LE CHIFFRE D'ABORD, puis qui décide de ce budget et son explication.
                  Avant, les étapes précédaient le chiffre : à 26 px, « 2 495 € » sortait du premier écran. */}
              {/* 27/11/2026 (porteur) : « Expliquer simplement », le budget en clair, CALCULÉ par core (sans IA). */}
              <ExplicationBudget ex={ex.ex} nom={nom} an={ex.an} source={r.index?.sources?.comptes} />
              {/* 01/12/2026 : qui décide de ce budget, en deux étapes (déplacé de l'accueil). */}
              <EtapesBudget maire={r.d.fiche && r.d.fiche.maire && r.d.fiche.maire.nom ? nomPropre(r.d.fiche.maire.nom) : null} />


              {/* 12/11/2026 (audit des doublons) : le « Zoom : un projet cofinancé » est retiré. Il répétait, chiffre pour
                  chiffre, la première carte de « Les projets aidés par l'État », plus bas sur la même page. */}

              {/* V10.1, INFOGRAPHIE 1 (15/12/2026) : LA CASCADE DU BUDGET. En 3 secondes : ce que la commune encaisse, ce
                  qu'elle dépense (salaires, investissement, autres), l'écart de l'année. Dans la vue « Recettes » : la vue
                  par défaut est déjà à la limite des 2 écrans (ux-p0-web). Comptes incomplets : rien, la carte ne s'invente pas. */}
              {vue === "recettes" && ex ? (() => {
                const c = cascadeBudget(ex.ex);
                if (!c) return null;
                const signe = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n).toLocaleString("fr-FR")} €`;
                const [r, sa, iv, au] = c.etapes;
                return (
                  <Carte echelon="ville" titre={`Encaissé et dépensé, comptes ${ex.an}`}>
                    <Infographie testID="cascade-budget" titre="Par habitant, de la recette à la dépense"
                      phrase={`${nom} a encaissé ${c.recettes.toLocaleString("fr-FR")} € et dépensé ${c.depenses.toLocaleString("fr-FR")} € par habitant en ${ex.an} : écart de l'année ${signe(c.ecart)} (calcul Repère).`}
                      alt={`Cascade du budget ${de(nom)} en ${ex.an}, par habitant : encaissé ${r.valeur} € ; salaires ${sa.valeur} € ; investissement ${iv.valeur} € ; autres dépenses ${au.valeur} € ; écart de l'année ${signe(c.ecart)}.`}
                      methode="montants par habitant publiés par l'OFGL ; « autres dépenses » (dépenses moins salaires et investissement) et l'écart (recettes moins dépenses) sont des calculs de Repère."
                      limites="l'écart d'une année n'est ni un bénéfice ni une perte ; ces totaux ne disent pas d'où vient la différence (emprunt, réserves ou reports d'une année sur l'autre)."
                      source={srcComptes(d)}>
                      <CascadeBudget etapes={c.etapes} ecart={c.ecart} />
                    </Infographie>
                  </Carte>
                );
              })() : null}

              {/* D'OU VIENT L'ARGENT */}
              {vue === "recettes" && ch.partImpots !== null ? (
                <Carte echelon="ville" titre={`D'où vient l'argent, comptes ${ex.an}`}>
                  <Resume phrase={partReperee(ch.partImpots)
                      ? `${String(partReperee(ch.partImpots)).replace(/^./, (c: string) => c.toUpperCase())} de ce ${que(nom)} encaisse vient des impôts et taxes.`
                      : `Sur 100 € encaissés, ${ch.partImpots} € viennent des impôts et taxes.`}
                    enClair={partReperee(ch.partImpots) && rap(/impôts/)?.v ? `Sur 100 € encaissés, ${rap(/impôts/)?.v}.` : null}>
                    <BarrePart part={ch.partImpots} libelle="Impôts et taxes" valeur={rap(/impôts/)?.v || ""} />
                  </Resume>
                  <PasCeQueCaDit r={rap(/impôts/)} sujet="impôts" />
                  <PastilleSource source={srcComptes(d)} citation={citationBudget} />
                </Carte>
              ) : null}

              {/* LA DETTE. Une dette publiee a zero a sa propre branche, plus bas : elle
                  ne passe pas ici (depuis fba0bf9, detteMois vaut 0 et non plus null). */}
              {/* TROIS ETATS DE LA DETTE (29/10/2026), decides par etatDette() dans
                  @repere/core, comme sur le site : inconnue -> une phrase « non renseignee »
                  (jamais une carte absente) ; nulle -> « aucun emprunt » ; montant sans
                  ratio -> le montant seul ; mois -> la carte complete. */}
              {vue === "recettes" && ex && etatDette(ex.ex) === "inconnue" ? (
                <Carte echelon="ville" titre={`Sa dette, fin ${ex.an}`}>
                  <Resume phrase={`Non renseignée dans les comptes ${ex.an}.`} />
                  <Text style={TYPO.micro}>Le fichier ne porte pas cette ligne : ce n'est pas un montant nul.</Text>
                  <PastilleSource source={srcComptes(d)} citation={citationBudget} />
                </Carte>
              ) : null}

              {vue === "recettes" && ex && etatDette(ex.ex) === "montant_sans_ratio" && dette ? (
                <Carte echelon="ville" titre={`Sa dette, fin ${ex.an}`}>
                  <Resume phrase={`${nom} doit encore rembourser ${dette}.`} />
                  <Text style={TYPO.micro}>Le ratio en mois de recettes n'est pas calculable : les recettes ne sont pas publiées pour cet exercice.</Text>
                  <PastilleSource source={srcComptes(d)} citation={citationBudget} />
                </Carte>
              ) : null}

              {vue !== "recettes" ? null : ch.detteMois !== null && ch.dette !== 0 && dette ? (
                <Carte echelon="ville" titre={`Sa dette, fin ${ex.an}`}>
                  <Resume phrase={`${nom} doit encore rembourser ${dette.texte}.`}
                    /* « 7,6 mois de recettes » en corps d'affiche tenait sur deux lignes :
                       le nombre en grand, l'unite dans la legende, la phrase partagee
                       avec le site reste lisible d'un seul tenant. */
                    chiffre={(rap(/mois de recettes/)?.v || "").replace(/ de recettes$/, "") || null}
                    legende="de recettes : le temps qu'il faudrait pour rembourser si toutes ses recettes y passaient"
                    enClair={hab && hab.dette !== null ? `Soit ${hab.dette.toLocaleString("fr-FR")} € par habitant.` : null}>
                    <Mois mois={ch.detteMois} />
                    <Text style={TYPO.micro}>Une case = un mois de recettes de la commune.</Text>
                  </Resume>
                  {/* D20 (premier lot) : « encours de dette » est une notion que le lecteur
                      ne connait pas. Terme tapable, qui ouvre sa definition du dictionnaire. */}
                  <Definitions s={[{ t: "encours de dette", mot: "encours de dette" }]} />
                  <PasCeQueCaDit r={rap(/mois de recettes/)} sujet="dette" />
                  <PastilleSource source={srcComptes(d)} citation={citationBudget} />
                </Carte>
              ) : ch.dette === 0 ? (
                /* 08/10/2026 (audit) : une dette nulle PUBLIEE faisait disparaitre la
                   carte sans un mot (71 communes) ; le site, lui, le dit. */
                <Carte echelon="ville" titre={`Sa dette, fin ${ex.an}`}>
                  <Resume phrase={`L'Observatoire publie un encours de dette nul pour ${nom} en ${ex.an}, sur le budget principal : aucun emprunt n'y reste à rembourser.`} />
                  <PastilleSource source={srcComptesPublies(d)} citation={citationBudget} />
                </Carte>
              ) : null}

              {/* NIVEAU 3 : le calcul, pour qui veut aller au bout. 01/12/2026 (C11, 2 écrans au plus) : la moyenne par
                  jour, un calcul, y entre ; sa carte prenait un demi-écran pour un chiffre dérivé. */}
              <Depli titre="Détails du calcul">
                {vue === "cent" && ch.parJour !== null ? (
                  <View style={{ gap: PAS }}>
                    <Text style={[TYPO.note, { color: couleurs.encre, fontWeight: "600" }]}>{`Chaque jour, en moyenne, en ${ex.an} : ${ch.parJour.toLocaleString("fr-FR")}\u00a0€`}</Text>
                    {rap(/par jour/) ? <Text style={TYPO.note}>{rap(/par jour/)?.d}</Text> : null}
                  </View>
                ) : null}
                <Text style={TYPO.note}>{sousTitreRapports(ex.an, ex.ex)}</Text>
                <Text style={TYPO.note}>{introRapports({ detailPlusBas: false })}</Text>
                <Text style={[TYPO.note, { fontWeight: "500" }]}>{CALCUL_REPERE}</Text>
                {phraseEc ? <Text style={TYPO.note}>{phraseEc}</Text> : null}
                {vue === "cent" && hab && hab.depenses !== null ? <NoteMediane nom={nom} valeur={hab.depenses} index={r.index} dep={d.dep} an={ex.an} insee={choixInsee} pop={population(ex.ex)} /> : null}
                {/* LE DOCUMENT OFFICIEL : 01/12/2026 (C11), dans le détail du calcul, avec les montants dont il est la source. */}
              {r.index?.sources?.comptes?.url ? (
                <Pressable onPress={() => ouvrirLien(r.index.sources.comptes.url)} accessibilityRole="link"
                  accessibilityLabel="Les comptes publiés par l'OFGL, ouvre un site externe"
                  style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
                  <Text style={[TYPO.corps, { color: couleurs.lien, fontFamily: POLICE.texteGras }]}>Les comptes publiés, sur le site de l'OFGL ↗</Text>
                </Pressable>
              ) : null}
                {/* Toutes les lignes, quelle que soit la vue choisie : le niveau 3 ne cache rien. */}
                {rr.map(o => (
                  <View key={o.l} style={{ gap: 2 }}>
                    <Text style={[TYPO.note, { color: couleurs.encre, fontWeight: "600" }]}>{o.v}</Text>
                    <Text style={TYPO.note}>{o.d}</Text>
                  </View>
                ))}
              </Depli>
            </>
          )}

          {/* V10.1, INFOGRAPHIE 2 (15/12/2026) : L'ÉVOLUTION DU BUDGET, exercice par exercice. */}
          {ex && vue === "evolution" ? <EvolutionBudget fiche={d.fiche} index={r.index} dep={d.dep} insee={choixInsee} nom={nom} source={srcComptes(d)} /> : null}

          {/* CE QUI A CHANGE EN UN AN : jamais deux territoires, jamais un jugement */}
          {ex && vue === "evolution" && !evo ? (
            <Vide icone="wallet-outline" titre={`Pas d'évolution calculable pour ${nom}.`} corps="Il faut deux exercices publiés qui se suivent, sur le même périmètre. Les comptes publiés ne le permettent pas ici." />
          ) : null}
          {ex && vue === "evolution" && evo && !evo.perimetreChange ? (
            <View style={{ gap: PAS * 3 }}>
              {[1, 0, 2].map(i => evo.lignes[i]).filter(l => l && l.m1 !== null && l.m2 !== null && variation(l.m1, l.m2)).map((l: { libelle: string; m1: number; m2: number; diff: number }) => (
                <VariationAnnuelle key={l.libelle} libelle={l.libelle} an1={evo.an1} an2={evo.an2} pct={variation(l.m1, l.m2) as string}
                  sens={l.m2 > l.m1 ? "hausse" : l.m2 < l.m1 ? "baisse" : "stable"}
                  de={montantCourt(l.m1)?.texte ?? eurosArrondis(l.m1)} vers={montantCourt(l.m2)?.texte ?? eurosArrondis(l.m2)} diffTexte={diffEuros(l.diff)} />
              ))}
            </View>
          ) : null}
          {ex && vue === "evolution" && evo && !evo.perimetreChange ? (
            <Text style={TYPO.micro}>Variations entre {evo.an1} et {evo.an2} : calcul Repère, sur les montants publiés ci-dessous.</Text>
          ) : null}
          {(!ex || vue === "evolution") && evo ? (
            evo.perimetreChange ? (
              <Vide icone="wallet-outline" {...perimetreChange(evo, nom)} />
            ) : (
              <Carte echelon="ville" titre={`Ce qui a changé entre ${evo.an1} et ${evo.an2}`}>
                <Text style={TYPO.note}>{INTRO_EVOLUTION}</Text>
                {[1, 0, 2].map(i => evo.lignes[i]).filter(l => l && l.m1 !== null && l.m2 !== null).map((l: { libelle: string; m1: number; m2: number; diff: number }) => (
                  <DeuxAnnees key={l.libelle} libelle={l.libelle} an1={evo.an1} an2={evo.an2} m1={l.m1} m2={l.m2}
                    texte1={montantCourt(l.m1)?.texte ?? eurosArrondis(l.m1)} texte2={montantCourt(l.m2)?.texte ?? eurosArrondis(l.m2)} diffTexte={diffEuros(l.diff)} />
                ))}
                {/* 07/11/2026 : montants courts (« 101,1 M€ ») pour comparer d'un coup d'œil ; l'arrondi est dit. */}
                <Text style={TYPO.micro}>Montants arrondis : M€ = millions d'euros, au dixième près.</Text>
                <Text style={TYPO.micro}>Chaque paire de barres a sa propre échelle : on compare une ligne à elle-même, jamais deux lignes entre elles.</Text>
                <Depli titre="Ce que ça ne veut pas dire (évolution)"><Text style={TYPO.corps}>{NOTE_EVOLUTION}</Text></Depli>
                <PastilleSource source={srcComptes(d)} citation={citationBudget} />
              </Carte>
            )
          ) : null}


          {/* LES PROJETS AIDES PAR L'ETAT */}
          <View style={{ gap: PAS * 3 }}>
            {/* 01/12/2026 (C11) : quand des projets sont publiés, la ligne « N projets aidés par l'État › » suffit ; le titre
                reste pour les états vides, qui en ont besoin pour se comprendre. */}
            {/* 01/12/2026 (C11) : plus de grand titre ; la ligne, ou la phrase d'absence, dit de quoi il s'agit. */}
            {!r.projetsLus ? (
              <Vide icone="construct-outline" {...PROJETS_PAS_ARRIVES} action="Réessayer" onAction={reessayer} />
            ) : !listeProjets.length ? (
              (() => {
                /* Doctrine du vide (invariant 5) : une phrase vraie et un lien, sans le grand encadré (C11, 2 écrans au plus). */
                const v = projetsAucun(nom, d.srcProjets && d.srcProjets.exercices, d.srcProjets && d.srcProjets.mis_a_jour_le);
                return (
                  <View style={{ gap: PAS * 2 }} accessibilityRole="summary">
                    {/* La phrase courte, vraie ; la couverture exacte de la source est dans le repli (C11, 2 écrans au plus). */}
                    <Text style={TYPO.note}>{`Aucun projet aidé par l'État n'est publié pour ${nom}${listerExercices(d.srcProjets && d.srcProjets.exercices) ? ` (${listerExercices(d.srcProjets && d.srcProjets.exercices)})` : ""}.`}</Text>
                    {/* Le lien de la doctrine du vide : la pastille de source, juste dessous, ouvre la donnée publique. */}
                    <Depli titre="Ce que couvre cette source">
                      <Text style={TYPO.corps}>{v.titre}</Text>
                      <Text style={TYPO.corps}>{v.corps}</Text>
                      <LienSortant url={v.lien.url} texte={v.lien.texte} />
                    </Depli>
                    {/* La source et sa date, même quand rien n'est publié (invariant 4, vides-dates.test.mjs). */}
                    <PastilleSource source={srcProjets(d)} />
                  </View>
                );
              })()
            ) : (
              <>
                {/* 01/12/2026 (porteur, décision C11) : une ligne au lieu de trois cartes ; la liste complète, avec sa
                    recherche et ses filtres, s'ouvre d'un geste (et chaque phrase de projet y est, meme-verite.mjs). */}
                {/* 09/12/2026 (porteur, hotfix premium) : une ligne compacte avec une flèche, plus un gros bouton. */}
                <LienFleche texte={`${listeProjets.length} ${listeProjets.length > 1 ? "projets aidés" : "projet aidé"} par l'État`} icone="construct-outline" role="button"
                  etiquette={`Voir les ${listeProjets.length} ${listeProjets.length > 1 ? "projets aidés" : "projet aidé"} par l'État`} onPress={() => setTousProjets(true)} />
                <PastilleSource source={srcProjets(d, true)} />
              </>
            )}
          </View>
          <ToutesLesAides ouvert={tousProjets} fermer={() => setTousProjets(false)} liste={listeProjets} nom={nom} depart={projetsCherches ?? ""}
            nomDe={code => aideNommee(r.projets, code)} />
          {/* 12/11/2026 : « Repère ne compare jamais deux communes » retiré : la même page montre la médiane d'Île-de-France
              (comparaison factuelle permise, D23, ADR 0002). La phrase était devenue fausse. */}
          <SignalerErreur contexte={`l'argent ${de(nom)}`} donnee={`Argent de la commune : ${nom}`} />
        </Page>
      );
    }} />
  );
}
