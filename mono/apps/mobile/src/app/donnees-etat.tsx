/* LA COUVERTURE DES DONNÉES (porteur, 24/12/2026, Bloc 3) : ce que Repère a, et ce qui manque, pour chaque commune d'Île-de-France.
 * Le statut est refait ici avec la date du jour (@repere/core, couverture.js, invariant 9). Il décrit la donnée publiée, jamais la commune :
 * l'ordre est celui des départements puis de l'alphabet, aucun tri par statut (invariant 3). Les filtres restent sur l'appareil. */
import { useEffect, useMemo, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Stack } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { correspond, couvertureCommune, dateFr, FAMILLES_COUVERTURE, jourParis, motsCible, motsRecherche, STATUTS_COUVERTURE } from "@repere/core";
import { chargerCouverture } from "../lib/donnees";
import { Carte, Vide } from "../lib/composants";
import { TRAIT_FORT } from "../lib/palette";
import { CIBLE, couleurs, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { useTheme } from "../lib/themeChoix";
import { enfonce } from "../ui/mouvement";
import { Page, Question } from "../ui/page";
import { Puce, Rangee } from "../ui/puces";
import { SquelettesListe } from "../ui/squelette";

type Statut = keyof typeof STATUTS_COUVERTURE;
type Unite = { nom: string; maire: number; exercices: number[]; projets: number | null; delib: { n: number; de: string; a: string; ecart: number } | null };
type Fichier = { genere_le: string; exercice: number | null; departements: Record<string, Record<string, Unite>> };
type Famille = { cle: string; nom: string; statut: Statut; raison: string | null };
const PAR_PAGE = 30, N = (n: number) => n.toLocaleString("fr-FR");

/* Ce qui est publié, en une phrase, à côté du statut. */
function contenu(cle: string, u: Unite): string {
  if (cle === "elus") return u.maire ? "maire et adjoints publiés" : "";
  if (cle === "budget") return u.exercices.length ? `exercices ${u.exercices.join(", ")}` : "";
  if (cle === "projets") return u.projets === null ? "" : u.projets ? `${N(u.projets)} projet${u.projets > 1 ? "s" : ""}` : "aucun projet aidé publié pour elle";
  return u.delib ? `${N(u.delib.n)} décision${u.delib.n > 1 ? "s" : ""}, du ${dateFr(u.delib.de)} au ${dateFr(u.delib.a)}` : "";
}

export default function DonneesEtat() {
  useTheme();
  const [f, setF] = useState<Fichier | null | undefined>(undefined);
  const [dep, setDep] = useState<string | null>(null), [statut, setStatut] = useState<Statut | null>(null), [q, setQ] = useState("");
  const [vus, setVus] = useState(PAR_PAGE), [ouverte, setOuverte] = useState<string | null>(null);
  useEffect(() => {
    let vivant = true;
    chargerCouverture().then(r => { if (vivant) { const x = r.donnees as Fichier | null; setF(x && x.departements ? x : null); } }, () => { if (vivant) setF(null); });
    return () => { vivant = false; };
  }, []);
  const toutes = useMemo(() => {
    if (!f) return [];
    const auj = jourParis(new Date());
    return Object.keys(f.departements).sort().flatMap(d => Object.entries(f.departements[d]).map(([insee, u]) =>
      ({ insee, d, u, mots: motsCible(u.nom), ...(couvertureCommune(u, f.exercice, auj) as { statut: Statut; familles: Famille[] }) }))
      .sort((a, b) => a.u.nom.localeCompare(b.u.nom, "fr")));
  }, [f]);
  const duDep = toutes.filter(x => !dep || x.d === dep), cherches = motsRecherche(q);
  const liste = duDep.filter(x => (!statut || x.statut === statut) && (!cherches.length || correspond(cherches, x.mots)));
  const choisir = (fn: () => void) => { fn(); setVus(PAR_PAGE); setOuverte(null); };
  return (
    <Page sansDate>
      <Stack.Screen options={{ title: "Couverture des données" }} />
      <Question etiquette="Sources" question="Que sait Repère de chaque commune ?" sous="Ce tableau décrit les données ouvertes que Repère a trouvées, pas le travail des communes." />
      {f === undefined ? <SquelettesListe n={4} /> : null}
      {f === null ? <Vide icone="grid-outline" titre="Le tableau n'est pas arrivé sur cet appareil." corps="Il est refait à chaque publication. Chaque écran garde la date de ses propres données." /> : null}
      {f ? (
        <>
          <Carte titre={dep ? `Département ${dep}` : "Île-de-France"}>
            <Text testID="couverture-resume" style={TYPO.corps}>{`${N(duDep.length)} commune${duDep.length > 1 ? "s" : ""}. Couverture complète pour :`}</Text>
            {FAMILLES_COUVERTURE.map((fam, i) => (
              <View key={fam.cle} testID="couverture-famille" style={{ flexDirection: "row", justifyContent: "space-between", gap: PAS * 3 }}>
                <Text style={[TYPO.corps, { flex: 1 }]}>{fam.nom}</Text>
                <Text style={[TYPO.corps, { color: couleurs.encre, fontFamily: POLICE.texteGras, fontVariant: ["tabular-nums"] }]}>{N(duDep.filter(x => x.familles[i].statut === "complète").length)}</Text>
              </View>
            ))}
            <Text style={TYPO.note}>Peu de communes publient leurs délibérations dans un format ouvert. Repère ne lit pas les documents PDF des mairies.</Text>
            <Text style={TYPO.micro}>{`Refait le ${dateFr(f.genere_le)}. Calcul Repère.`}</Text>
          </Carte>
          <Rangee titre="Département">
            <Puce texte="Tous" on={!dep} onPress={() => choisir(() => setDep(null))} etiquette="Tous les départements" />
            {Object.keys(f.departements).sort().map(d => <Puce key={d} texte={d} on={dep === d} onPress={() => choisir(() => setDep(d))} etiquette={`Département ${d}`} />)}
          </Rangee>
          <Rangee titre="Couverture">
            <Puce texte="Toutes" on={!statut} onPress={() => choisir(() => setStatut(null))} etiquette="Toutes les couvertures" />
            {(Object.keys(STATUTS_COUVERTURE) as Statut[]).map(s => <Puce key={s} texte={STATUTS_COUVERTURE[s]} on={statut === s} onPress={() => choisir(() => setStatut(s))} />)}
          </Rangee>
          <TextInput value={q} onChangeText={t => choisir(() => setQ(t))} placeholder="Chercher une commune" placeholderTextColor={couleurs.sourd} accessibilityLabel="Chercher une commune dans le tableau"
            style={{ minHeight: CIBLE, borderWidth: 1, borderColor: TRAIT_FORT, borderRadius: RAYON.bloc, paddingHorizontal: PAS * 4, fontSize: 16, color: couleurs.encre }} />
          <Text testID="couverture-compte" style={TYPO.note} accessibilityLiveRegion="polite">{liste.length ? `${N(liste.length)} commune${liste.length > 1 ? "s" : ""}, par département puis par ordre alphabétique` : "Aucune commune ne correspond."}</Text>
          <View>
            {liste.slice(0, vus).map(x => {
              const on = ouverte === x.insee;
              return (
                <View key={x.insee} style={{ borderTopWidth: 1, borderTopColor: couleurs.trait }}>
                  <Pressable testID="couverture-commune" onPress={() => setOuverte(on ? null : x.insee)} accessibilityRole="button" accessibilityState={{ expanded: on }} aria-expanded={on}
                    accessibilityLabel={`${x.u.nom}, ${x.d} : ${STATUTS_COUVERTURE[x.statut]}`}
                    style={({ pressed }) => ({ minHeight: 60, flexDirection: "row", alignItems: "center", gap: PAS * 3, paddingVertical: PAS * 2, ...enfonce(pressed) })}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[TYPO.corps, { color: couleurs.encre, fontFamily: POLICE.texteMoyen }]}>{`${x.u.nom} (${x.d})`}</Text>
                      <Text style={TYPO.note}>{STATUTS_COUVERTURE[x.statut]}</Text>
                    </View>
                    <Ionicons name={on ? "chevron-up" : "chevron-down"} size={20} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
                  </Pressable>
                  {on ? (
                    <View testID="couverture-detail" style={{ gap: PAS * 3, paddingBottom: PAS * 4 }}>
                      {x.familles.map(fam => (
                        <View key={fam.cle}>
                          <Text style={[TYPO.corps, { color: couleurs.encre }]}>{`${fam.nom} : ${STATUTS_COUVERTURE[fam.statut].toLowerCase()}`}</Text>
                          <Text style={TYPO.note}>{[contenu(fam.cle, x.u), fam.raison].filter(Boolean).join(" ; ")}</Text>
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
              <Text style={TYPO.lien}>{`Voir ${Math.min(PAR_PAGE, liste.length - vus)} communes de plus`}</Text>
            </Pressable>
          ) : null}
        </>
      ) : null}
    </Page>
  );
}
