/* LA COUVERTURE DES DONNÉES (porteur, 24/12/2026, Bloc 3) : ce que Repère a, et ce qui manque, pour chaque commune d'Île-de-France.
 * Le statut est refait ici avec la date du jour (@repere/core, couverture.js, invariant 9). Il décrit la donnée publiée, jamais la commune :
 * l'ordre est celui des départements puis de l'alphabet, aucun tri par statut (invariant 3). Les filtres restent sur l'appareil. */
import { useEffect, useMemo, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Stack } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { correspond, couvertureArrondissement, couvertureCommune, dateFr, ETATS_COMMUNE, FAMILLES_COUVERTURE, jourParis, motsCible, motsRecherche, STATUTS_COUVERTURE } from "@repere/core";
import { chargerCouverture } from "../lib/donnees";
import { Carte, Vide } from "../lib/composants";
import { TRAIT_FORT } from "../lib/palette";
import { CIBLE, couleurs, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { useSelection } from "../lib/selection";
import { useTheme } from "../lib/themeChoix";
import { enfonce } from "../ui/mouvement";
import { Page, Question } from "../ui/page";
import { Puce, Rangee } from "../ui/puces";
import { BandeauCollecte } from "../ui/bandeau-collecte";
import { SquelettesListe } from "../ui/squelette";

type Statut = keyof typeof STATUTS_COUVERTURE;
type Unite = { nom: string; maire: number; exercices: number[]; projets: number | null; delib: { n: number; de: string; a: string; ecart: number } | null };
type Arrondissement = { nom: string; maire: number; conseil: number; budget: number | null };
type Ligne = { cle: string; d: string; nom: string; genre: "commune" | "arrondissement"; u: Unite | null; a: Arrondissement | null; mots: ReturnType<typeof motsCible>; statut: Statut; familles: Famille[] };
type Fichier = { genere_le: string; exercice: number | null; departements: Record<string, Record<string, Unite>>; paris?: Record<string, Arrondissement> | null };
type Famille = { cle: string; nom: string; statut: Statut; raison: string | null };
const PAR_PAGE = 30, N = (n: number) => n.toLocaleString("fr-FR");

/* Ce qui est publié, en une phrase, à côté du statut. */
function contenu(cle: string, l: Ligne): string {
  const { u, a } = l;
  if (a) return cle === "elus" ? (a.conseil ? `maire et ${a.conseil} membres du conseil publiés` : "") : cle === "budget" && a.budget ? "Ville de Paris — Open Data Paris — ODbL" : "";
  if (!u) return "";
  if (cle === "elus") return u.maire ? "maire et adjoints publiés" : "";
  if (cle === "budget") return u.exercices.length ? `exercices ${u.exercices.join(", ")}` : "";
  if (cle === "projets") return u.projets === null ? "" : u.projets ? `${N(u.projets)} projet${u.projets > 1 ? "s" : ""}` : "aucun projet aidé publié pour elle";
  return u.delib ? `${N(u.delib.n)} décision${u.delib.n > 1 ? "s" : ""}, du ${dateFr(u.delib.de)} au ${dateFr(u.delib.a)}` : "";
}

export default function DonneesEtat() {
  useTheme();
  const { choix } = useSelection();
  const [f, setF] = useState<Fichier | null | undefined>(undefined);
  const [dep, setDep] = useState<string | null>(null), [arrondissements, setArrondissements] = useState(false), [statut, setStatut] = useState<Statut | null>(null), [q, setQ] = useState("");
  const [vus, setVus] = useState(PAR_PAGE), [ouverte, setOuverte] = useState<string | null>(null);
  useEffect(() => {
    let vivant = true;
    chargerCouverture().then(r => { if (vivant) { const x = r.donnees as Fichier | null; setF(x && x.departements ? x : null); } }, () => { if (vivant) setF(null); });
    return () => { vivant = false; };
  }, []);
  const toutes = useMemo<Ligne[]>(() => {
    if (!f) return [];
    const auj = jourParis(new Date());
    type Bilan = { statut: Statut; familles: Famille[] };
    /* Les 17 unités de Paris suivent la commune de Paris, dans l'ordre des numéros. */
    const paris: Ligne[] = Object.entries(f.paris || {}).sort(([a], [b]) => Number(a) - Number(b)).map(([k, a]) =>
      ({ cle: `paris-${k}`, d: "75", nom: a.nom, genre: "arrondissement", u: null, a, mots: motsCible(a.nom), ...(couvertureArrondissement(a, auj) as Bilan) }));
    return Object.keys(f.departements).sort().flatMap(d => [...Object.entries(f.departements[d]).map(([insee, u]): Ligne =>
      ({ cle: insee, d, nom: u.nom, genre: "commune", u, a: null, mots: motsCible(u.nom), ...(couvertureCommune(u, f.exercice, auj) as Bilan) }))
      .sort((a, b) => a.nom.localeCompare(b.nom, "fr")), ...(d === "75" ? paris : [])]);
  }, [f]);
  const duDep = toutes.filter(x => (arrondissements ? x.genre === "arrondissement" : !dep || x.d === dep)), communes = duDep.filter(x => x.genre === (arrondissements ? "arrondissement" : "commune")), cherches = motsRecherche(q);
  const liste = duDep.filter(x => (!statut || x.statut === statut) && (!cherches.length || correspond(cherches, x.mots)));
  const mienne = choix ? toutes.find(x => x.cle === choix.insee) || null : null;
  const choisir = (fn: () => void) => { fn(); setVus(PAR_PAGE); setOuverte(null); };
  return (
    <Page sansDate>
      <Stack.Screen options={{ title: "Couverture des données" }} />
      <Question etiquette="Sources" question="Que sait Repère de chaque commune ?" sous="Ce tableau décrit les données ouvertes que Repère a trouvées, pas le travail des communes." />
      <BandeauCollecte />
      {f === undefined ? <SquelettesListe n={4} /> : null}
      {f === null ? <Vide panne icone="grid-outline" titre="Le tableau n'est pas arrivé sur cet appareil." corps="Il est refait à chaque publication. Chaque écran garde la date de ses propres données." /> : null}
      {f ? (
        <>
          {/* 25/12/2026 (porteur) : la commune choisie d'abord, en trois mots, sans note d'ensemble. */}
          {mienne ? (
            <Carte titre={`État des données pour ${mienne.nom}`}>
              <View testID="etat-commune" style={{ gap: PAS * 3 }}>
                {mienne.familles.map(x => (
                  <View key={x.cle} testID="etat-famille" style={{ gap: 2 }}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: PAS * 3 }}>
                      <Text style={[TYPO.corps, { flex: 1 }]}>{x.nom}</Text>
                      <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras }]}>{ETATS_COMMUNE[x.statut]}</Text>
                    </View>
                    {contenu(x.cle, mienne) || x.raison ? <Text style={TYPO.note}>{[contenu(x.cle, mienne), x.raison].filter(Boolean).join(" · ")}</Text> : null}
                  </View>
                ))}
              </View>
              <Text style={TYPO.note}>« Non disponible » décrit les données ouvertes que Repère consulte. Cela ne dit rien de l'activité de la commune.</Text>
            </Carte>
          ) : null}
          <Carte titre={arrondissements ? "Arrondissements de Paris" : dep ? `Département ${dep}` : "Île-de-France"}>
            <Text testID="couverture-resume" style={TYPO.corps}>{`${N(communes.length)} ${arrondissements ? "unités, dont Paris Centre (1er à 4e)" : `commune${communes.length > 1 ? "s" : ""}`}. Couverture complète pour :`}</Text>
            {FAMILLES_COUVERTURE.filter(fam => communes.some(x => x.familles.some(y => y.cle === fam.cle))).map(fam => (
              <View key={fam.cle} testID="couverture-famille" style={{ flexDirection: "row", justifyContent: "space-between", gap: PAS * 3 }}>
                <Text style={[TYPO.corps, { flex: 1 }]}>{fam.nom}</Text>
                <Text style={[TYPO.corps, { color: couleurs.encre, fontFamily: POLICE.texteGras, fontVariant: ["tabular-nums"] }]}>{N(communes.filter(x => x.familles.some(y => y.cle === fam.cle && y.statut === "complète")).length)}</Text>
              </View>
            ))}
            {arrondissements ? <Text testID="couverture-odbl" style={TYPO.note}>{`Budgets : source Ville de Paris — Open Data Paris — ODbL${communes[0]?.a?.budget ? ` — ${communes[0].a.budget}` : ""}.`}</Text> : null}
            <Text style={TYPO.note}>Peu de communes publient leurs délibérations dans un format ouvert. Repère ne lit pas les documents PDF des mairies.</Text>
            <Text style={TYPO.micro}>{`Refait le ${dateFr(f.genere_le)}. Calcul Repère.`}</Text>
          </Carte>
          <Rangee titre="Département">
            <Puce texte="Tous" on={!dep && !arrondissements} onPress={() => choisir(() => { setDep(null); setArrondissements(false); })} etiquette="Tous les départements" />
            {Object.keys(f.departements).sort().map(d => <Puce key={d} texte={d} on={dep === d && !arrondissements} onPress={() => choisir(() => { setDep(d); setArrondissements(false); })} etiquette={`Département ${d}`} />)}
            {f.paris ? <Puce texte="Arrondissements de Paris" on={arrondissements} onPress={() => choisir(() => { setDep(null); setArrondissements(true); })} /> : null}
          </Rangee>
          <Rangee titre="Couverture">
            <Puce texte="Toutes" on={!statut} onPress={() => choisir(() => setStatut(null))} etiquette="Toutes les couvertures" />
            {(Object.keys(STATUTS_COUVERTURE) as Statut[]).map(s => <Puce key={s} texte={STATUTS_COUVERTURE[s]} on={statut === s} onPress={() => choisir(() => setStatut(s))} />)}
          </Rangee>
          <TextInput autoComplete="off" inputMode="search" returnKeyType="search" value={q} onChangeText={t => choisir(() => setQ(t))} placeholder="Chercher une commune" placeholderTextColor={couleurs.sourd} accessibilityLabel="Chercher une commune dans le tableau"
            style={{ minHeight: CIBLE, borderWidth: 1, borderColor: TRAIT_FORT, borderRadius: RAYON.bloc, paddingHorizontal: PAS * 4, fontSize: 16, color: couleurs.encre }} />
          <Text testID="couverture-compte" style={TYPO.note} accessibilityLiveRegion="polite">{liste.length ? `${N(liste.length)} ligne${liste.length > 1 ? "s" : ""}, par département puis par ordre alphabétique` : "Aucune ligne ne correspond."}</Text>
          <View>
            {liste.slice(0, vus).map(x => {
              const on = ouverte === x.cle, nom = x.genre === "commune" ? `${x.nom} (${x.d})` : x.nom;
              return (
                <View key={x.cle} style={{ borderTopWidth: 1, borderTopColor: couleurs.trait }}>
                  <Pressable testID="couverture-commune" onPress={() => setOuverte(on ? null : x.cle)} accessibilityRole="button" accessibilityState={{ expanded: on }} aria-expanded={on}
                    accessibilityLabel={`${nom} : ${STATUTS_COUVERTURE[x.statut]}`}
                    style={({ pressed }) => ({ minHeight: 60, flexDirection: "row", alignItems: "center", gap: PAS * 3, paddingVertical: PAS * 2, ...enfonce(pressed) })}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[TYPO.corps, { color: couleurs.encre, fontFamily: POLICE.texteMoyen }]}>{nom}</Text>
                      <Text style={TYPO.note}>{STATUTS_COUVERTURE[x.statut]}</Text>
                    </View>
                    <Ionicons name={on ? "chevron-up" : "chevron-down"} size={20} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
                  </Pressable>
                  {on ? (
                    <View testID="couverture-detail" style={{ gap: PAS * 3, paddingBottom: PAS * 4 }}>
                      {x.familles.map(fam => (
                        <View key={fam.cle}>
                          <Text style={[TYPO.corps, { color: couleurs.encre }]}>{`${fam.nom} : ${STATUTS_COUVERTURE[fam.statut].toLowerCase()}`}</Text>
                          <Text style={TYPO.note}>{[contenu(fam.cle, x), fam.raison].filter(Boolean).join(" ; ")}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
          {liste.length > vus ? (
            <Pressable testID="couverture-suite" onPress={() => setVus(v => v + PAR_PAGE)} accessibilityRole="button" style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start", ...enfonce(pressed) })}>
              <Text style={TYPO.lien}>{`Voir ${Math.min(PAR_PAGE, liste.length - vus)} lignes de plus`}</Text>
            </Pressable>
          ) : null}
        </>
      ) : null}
    </Page>
  );
}
