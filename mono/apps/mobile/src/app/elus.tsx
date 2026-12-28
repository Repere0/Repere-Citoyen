/* « ÉLUS » : l'annuaire des élus publiés par Repère (30/10/2026).
 *
 * CE QUI Y EST : les deputes (data/deputes.json, mandats ouverts, France entiere),
 * l'executif de chaque region (data/elus-regions/, 14 regions) et, depuis le 22/12/2026, les senateurs
 * (data/senateurs.json, collecte du Senat : nom, groupe, commission ; la liste ne porte pas leur departement).
 * CE QUI N'Y EST PAS, ET L'ECRAN LE DIT :
 *   - les maires, adjoints et conseillers municipaux, et les conseillers departementaux
 *     et regionaux : leurs donnees sont rangees par departement, pas encore indexees ;
 *   - le groupe politique des exécutifs régionaux (celui des députés vient de la table de l'Assemblée) ;
 *   - une photo, quand Wikimedia Commons n'en a pas sous licence libre (D27) : les initiales.
 * 09/11/2026 : filtres par fonction ; photo libre et badge de groupe dans chaque ligne.
 * Recherche par nom, departement ou fonction. La recherche par ville n'est pas offerte :
 * les circonscriptions ne portent pas le nom des villes dans les donnees publiees. */
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";
import { useBasSur } from "../ui/page";
import { useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";
import { BoutonCopierLien } from "../ui/partage/partager-texte";
import { Entree } from "../ui/entree";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { correspondFlou, motsCible, motsRecherche } from "@repere/core";
import { chargerSenateurs, ETATS, PHRASES } from "../lib/donnees";
import { Avatar } from "../ui/avatar";
import { chargerFiches } from "../lib/annuaire";
import { Vide } from "../lib/composants";
import { couleurs, CIBLE, PAS, TYPO } from "../lib/theme";
import { TRAIT_FORT } from "../lib/palette";
import { AvatarElu } from "../ui/avatar";
import { CarteListe, Puces } from "../ui/donnees";
import { Loupe } from "../ui/loupe";
import { DatePublication } from "../ui/fraicheur";
import { SquelettesListe } from "../ui/squelette";
import type { Fiche } from "../types/annuaire";
import { ScrollView } from "react-native";
import { ReleveAncien } from "../ui/releve-ancien";
import { groupeDe, useGroupes, type TableGroupes, GROUPE_INCONNU } from "../lib/groupes";
import { BadgeGroupe } from "../ui/badge-groupe";
import { enfonce } from "../ui/mouvement";
import { niveauTitre } from "../ui/titre";
import { chaineDecision, memeNom, nomPropre, ordinal } from "@repere/core";
import { useSelection } from "../lib/selection";
import { useCommuneChoisie } from "../lib/useCommune";
import { useTheme } from "../lib/themeChoix";

/* LES FILTRES PAR FONCTION (porteur, 09/11/2026). L'annuaire porte les députés, les exécutifs régionaux et,
   depuis le 22/12/2026, les sénateurs ; les conseillers départementaux n'y sont pas encore : le filtre le dit. */
type Filtre = "tous" | "deputes" | "senateurs" | "regionaux" | "departementaux";
const FILTRES: { cle: Filtre; texte: string }[] = [
  { cle: "tous", texte: "Tous" }, { cle: "deputes", texte: "Députés" }, { cle: "senateurs", texte: "Sénateurs" },
  { cle: "regionaux", texte: "Régionaux" }, { cle: "departementaux", texte: "Départementaux" },
];
const ABSENTS: Partial<Record<Filtre, string>> = {
  departementaux: "Les conseillers départementaux ne sont pas encore dans l'annuaire : leurs données sont rangées par département. Ils sont nommés sur l'écran « Qui décide » de chaque commune.",
};
const deFiltre = (f: Filtre, x: Fiche) => f === "tous" || (f === "deputes" && x.id.startsWith("dep-")) || (f === "regionaux" && x.id.startsWith("reg-"))
  || (f === "senateurs" && x.id.startsWith("sen-"));

/* LES SÉNATEURS DANS L'ANNUAIRE (brief de reprise du 22/12/2026, point D). Lus dans senateurs.json (collecte du Sénat,
   source et licence dans le fichier). La liste publiée ne porte pas le département : le lieu écrit est le groupe, et la
   fiche de Repère (/senateur) donne la circonscription. Rien n'est deviné : une entrée sans nom n'est pas reprise. */
type SenateurPublie = { id: string; nom: string; prenom?: string; civilite?: string; groupe?: string; commission?: string };
function ficheDuSenateur(x: SenateurPublie): Fiche | null {
  if (!x || !x.id || !x.nom) return null;
  return { id: `sen-${x.id}`, nom: [x.prenom, x.nom].filter(Boolean).join(" "), fonction: x.civilite === "Mme" ? "Sénatrice" : "Sénateur",
    lieu: x.groupe ? `Sénat, groupe ${x.groupe}` : "Sénat", ref: undefined, dep: undefined } as unknown as Fiche;
}

/* Une ligne : la photo libre (D27) si elle existe, sinon les initiales ; le groupe politique du
   député en badge (couleur et sigle, invariant 7 : identification seulement). */
function LigneElu({ item, groupes }: { item: Fiche; groupes: TableGroupes | null }) {
  /* Un sénateur ouvre SA fiche (/senateur). Initiales neutres, sans couleur de groupe : la palette de l'Assemblée ne
     vaut pas pour le Sénat, et la photo libre est sur la fiche seulement (ADR 0028). Le groupe est écrit. */
  if (item.id.startsWith("sen-")) {
    return (
      <CarteListe onPress={() => router.push({ pathname: "/senateur", params: { m: item.id.slice(4) } })}
        etiquette={[nomPropre(item.nom), item.fonction, item.lieu].filter(Boolean).join(", ")} titre={nomPropre(item.nom)}
        gauche={<View testID="avatar-senateur"><Avatar nom={item.nom} taille={44} groupe={null} echelon="france" /></View>}>
        <Text style={TYPO.note}>{[item.fonction, item.lieu].filter(Boolean).join(" · ")}</Text>
      </CarteListe>
    );
  }
  const groupe = item.ref ? groupeDe(item.ref, groupes) : null;
  return (
    <CarteListe onPress={() => router.push({ pathname: "/annuaire-fiche", params: { ...item } })}
      etiquette={[nomPropre(item.nom), item.fonction, item.lieu].filter(Boolean).join(", ")} titre={nomPropre(item.nom)}
      gauche={<AvatarElu nom={item.nom} taille={44} groupe={groupe} echelon={item.ref ? "france" : "region"} dep={item.dep} cle={item.ref} />}>
      <Text style={TYPO.note}>{[item.fonction, item.lieu].filter(Boolean).join(" · ")}</Text>
      {groupe && groupe !== GROUPE_INCONNU ? <View style={{ flexDirection: "row" }}><BadgeGroupe groupe={groupe} /></View> : null}
    </CarteListe>
  );
}

/* VOS ÉLUS D'ABORD (01/12/2026, porteur, décision C12 du méga-bench UX v2). Avec une commune choisie, l'annuaire s'ouvre
   sur ses élus : le maire, les conseillers départementaux du canton, la présidence de région, le ou les députés, tels
   que « Qui décide » les lit (chaineDecision, @repere/core), dans l'ordre de distance. Un élu que l'annuaire publie
   ouvre sa fiche ; les autres ouvrent « Qui décide », où leur source est écrite. */
function VosElus({ fiches }: { fiches: Fiche[] }) {
  const { choix } = useSelection();
  const { r } = useCommuneChoisie();
  if (!choix || !r || !r.pret) return null;
  const niveaux = chaineDecision({ fiche: r.d.fiche, paquet: r.paquet, index: r.index, deputes: r.deputes, elusRegion: r.elusRegion, dep: r.d.dep }) as
    { niveau: string; personne?: { nom: string; role: string } | null; personnes?: { nom: string; role: string }[] }[];
  const lignes = niveaux.flatMap(n => (n.personnes && n.personnes.length ? n.personnes : n.personne ? [n.personne] : [])
    /* Le député : « Député, 1re circonscription », plutôt que la phrase de « Qui décide » répétée. */
    .map((p: { nom: string; role: string; circo?: number; fonction?: string }) => ({ ...p, role: n.niveau === "Assemblée nationale" && p.circo ? `${p.fonction || "Député(e)"}, ${ordinal(p.circo)} circonscription` : p.role, niveau: n.niveau })));
  if (!lignes.length) return null;
  return (
    <View style={{ gap: PAS * 2 }} testID="vos-elus">
      <Text style={TYPO.etiquette} {...niveauTitre(2)}>{`Vos élus à ${choix.nom}`}</Text>
      {lignes.map(l => {
        const fiche = fiches.find(f => memeNom(f.nom, l.nom));
        return (
          <CarteListe key={`${l.niveau}-${l.nom}`} titre={nomPropre(l.nom)}
            etiquette={`${nomPropre(l.nom)}, ${l.role}, ${l.niveau}`}
            gauche={<AvatarElu nom={l.nom} taille={44} echelon={l.niveau === "Commune" ? "ville" : l.niveau === "Département" ? "dept" : l.niveau === "Région" ? "region" : "france"} />}
            onPress={() => (fiche ? router.push({ pathname: "/annuaire-fiche", params: { ...fiche } }) : router.navigate("/qui-decide"))}>
            <Text style={TYPO.note}>{l.role} · {l.niveau}</Text>
          </CarteListe>
        );
      })}
      <Text style={[TYPO.etiquette, { marginTop: PAS * 3 }]} {...niveauTitre(2)}>Tout l'annuaire</Text>
    </View>
  );
}

export default function Elus() {
  /* P0 du 09/12/2026 : l'écran s'abonne au thème ; sans cela, la bascule clair / sombre ne le redessinait pas. */
  useTheme();
  const [etat, setEtat] = useState<string>(ETATS.EN_COURS);
  const [fiches, setFiches] = useState<Fiche[]>([]);
  const [filtre, setFiltre] = useState("");
  /* 25/12/2026 : « Tous les députés » (Parlement, fil d'Ariane) ouvre la liste déjà filtrée. */
  const { f: demande } = useLocalSearchParams<{ f?: string }>();
  const initial = FILTRES.find(x => x.cle === demande)?.cle ?? "tous";
  const [fonction, setFonction] = useState<Filtre>(initial);
  useEffect(() => { setFonction(initial); }, [initial]);
  const groupes = useGroupes();
  const [essai, setEssai] = useState(0);
  const [senatLu, setSenatLu] = useState(true);
  const [senatReleve, setSenatReleve] = useState<string | null>(null);

  useEffect(() => {
    let vivant = true;
    setEtat(ETATS.EN_COURS);
    if (__DEV__) console.time("annuaire : chargement");
    /* Les sénateurs s'ajoutent à l'annuaire quand leur fichier répond ; s'il ne répond pas, l'annuaire reste servi
       et le filtre « Sénateurs » le dit (rien n'est inventé). */
    Promise.all([chargerFiches(), chargerSenateurs().catch(() => ({ donnees: null }))]).then(([{ etat: e, fiches: f }, sen]) => {
      if (__DEV__) console.timeEnd("annuaire : chargement");
      if (!vivant) return;
      const liste: SenateurPublie[] = (sen && (sen.donnees as { senateurs?: SenateurPublie[] } | null)?.senateurs) || [];
      const senateurs = liste.map((x: SenateurPublie) => ficheDuSenateur(x)).filter((x: Fiche | null): x is Fiche => !!x);
      setSenatLu(senateurs.length > 0);
      setSenatReleve((sen?.donnees as { genere_le?: string } | null)?.genere_le ?? null);
      setFiches([...f, ...senateurs]);
      setEtat(e);
    });
    return () => { vivant = false; };
  }, [essai]);

  const cherches = motsRecherche(filtre);
  const absent = fonction === "senateurs" && !senatLu
    ? "Les sénateurs n'ont pas pu être lus cette fois-ci. L'écran Sénat du Parlement les liste aussi."
    : ABSENTS[fonction];
  const trouves = useMemo(
    () => (cherches.length ? fiches.filter(f => correspondFlou(cherches, motsCible(`${f.nom} ${f.fonction} ${f.lieu}`))) : fiches).filter(f => deFiltre(fonction, f)),
    [fiches, filtre, fonction],
  );
  const phrase = PHRASES[etat as keyof typeof PHRASES] as { titre: string; corps: string; action?: string } | undefined;

  const bas = useBasSur();
  return (
    <View style={{ flex: 1, backgroundColor: couleurs.sol }}>
      <Stack.Screen options={{ title: "Élus", headerRight: () => <BoutonCopierLien icone /> }} />
      <FlatList role="main"
        {...MARQUE_DEFILEMENT}
        data={etat === ETATS.SERVI && !absent ? trouves : []}
        keyExtractor={f => f.id}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={20}
        maxToRenderPerBatch={20}
        windowSize={10}
        contentContainerStyle={{ padding: PAS * 4, paddingBottom: bas, gap: PAS * 2 }}
        ListHeaderComponent={
          <View style={{ gap: PAS * 3 }}>
            <DatePublication />
            <Text style={TYPO.affiche} {...niveauTitre(1)}>Élus</Text>
            <Text style={TYPO.note}>Les députés, les sénateurs et les exécutifs régionaux publiés par Repère. Chaque nom porte sa source.</Text>
            <View {...({ dataSet: { champ: "1" } } as object)} style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2, minHeight: CIBLE + 8, borderRadius: 999, borderWidth: 1.5,
              borderColor: TRAIT_FORT, backgroundColor: couleurs.carte, paddingLeft: PAS * 4 }}>
              <Loupe couleur={couleurs.sourd} />
              <TextInput value={filtre} onChangeText={setFiltre} placeholder="Nom, département ou fonction"
                placeholderTextColor={couleurs.sourd} autoCorrect={false} autoCapitalize="none" returnKeyType="search"
                accessibilityLabel="Chercher un élu : nom, département ou fonction"
                style={{ flex: 1, minHeight: CIBLE + 8, paddingHorizontal: PAS * 2, fontSize: 16, color: couleurs.encre }} />
            </View>
            {/* Filtres par fonction : des pastilles qui défilent (cinq libellés ne tiennent pas en une ligne à 360 px). */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: PAS * 2 }}
              accessibilityRole="tablist" accessibilityLabel="Filtrer par fonction">
              {FILTRES.map(o => {
                const on = fonction === o.cle;
                return (
                  <Pressable key={o.cle} onPress={() => setFonction(o.cle)} accessibilityRole="tab" accessibilityState={{ selected: on }} aria-selected={on}
                    accessibilityLabel={o.texte}
                    style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: PAS * 4, justifyContent: "center", borderRadius: 999,
                      borderWidth: 1, borderColor: on ? couleurs.encre : couleurs.trait, backgroundColor: on ? couleurs.encre : couleurs.carte, ...enfonce(pressed) })}>
                    <Text style={[TYPO.note, { color: on ? couleurs.sol : couleurs.encre }]}>{o.texte}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            {/* 22/12/2026 (brief de reprise, point D) : la recherche et les filtres d'abord ; « Vos élus » vient
                ensuite, et s'efface dès qu'on cherche ou qu'on filtre (mesuré avant : le champ commençait à 833 px). */}
            {!cherches.length && fonction === "tous" ? <VosElus fiches={fiches} /> : null}
            {fonction === "senateurs" && !absent ? <ReleveAncien quoi="Liste des sénateurs" date={senatReleve} /> : null}
            {absent ? <Vide icone="people-outline" titre={absent as string} corps="Repère n'affiche que ce qu'il publie, avec sa source." /> : null}
            {etat === ETATS.SERVI && !absent ? (
              <View style={{ flexDirection: "row" }}>
                {/* Variante A : le compteur n'est pas la réponse de l'écran ; une ligne discrète suffit. */}
                <Text style={TYPO.note}>{trouves.length.toLocaleString("fr-FR")} élu{trouves.length > 1 ? "s" : ""} affiché{trouves.length > 1 ? "s" : ""}</Text>
              </View>
            ) : null}
            {etat === ETATS.EN_COURS ? <SquelettesListe n={5} hauteur={68} /> : null}
            {etat !== ETATS.SERVI && etat !== ETATS.EN_COURS && phrase ? (
              <Vide icone="people-outline" titre={phrase.titre} corps={phrase.corps}
                action="Réessayer" onAction={() => setEssai(n => n + 1)} />
            ) : null}
            {etat === ETATS.SERVI && cherches.length && !trouves.length ? (
              <Vide icone="people-outline" titre={`Aucun élu publié ne correspond à « ${filtre.trim()} ».`}
                corps="Essayez le nom de famille, le département ou la fonction."
                action="Effacer la recherche" onAction={() => setFiltre("")} />
            ) : null}
          </View>
        }
        ListFooterComponent={
          etat === ETATS.SERVI && !absent ? (
            <View style={{ gap: PAS * 2, marginTop: PAS * 4 }}>
              <Text style={TYPO.etiquette}>Ce qui n'est pas dans cet annuaire, et pourquoi</Text>
              <Puces items={[
                { icone: "home-outline", texte: "Les maires, adjoints et conseillers municipaux, et les conseillers départementaux et régionaux : leurs données sont rangées par département et ne sont pas encore dans l'annuaire." },
                { icone: "flag-outline", texte: "Le groupe politique est publié pour les députés (table de l'Assemblée nationale) et les sénateurs (Sénat), pas pour les exécutifs régionaux." },
                { icone: "location-outline", texte: "Sénateurs : la liste publiée par le Sénat ne donne pas leur département. On les trouve par leur nom ou leur groupe ; leur circonscription est écrite sur leur fiche." },
                { icone: "image-outline", texte: "Photos : Wikimedia Commons, sous licence libre, relues, sans logo ni scène de parti. L'auteur et la licence de chaque photo sont sur la fiche de l'élu. Sans photo libre, les initiales." },
              ]} />
            </View>
          ) : undefined
        }
        /* Les huit premieres fiches apparaissent en cascade (40 ms entre deux) ; les suivantes
           s'affichent d'emblee, pour qu'une liste qui defile ne clignote pas. */
        renderItem={({ item, index }) => {
          const fiche = <LigneElu item={item} groupes={groupes} />;
          return index < 8 ? <Entree delai={index * 40}>{fiche}</Entree> : fiche;
        }}
      />
    </View>
  );
}
