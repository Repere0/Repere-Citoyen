/* MA COMMUNE SUR ORDINATEUR (Grande refonte desktop, porteur, 03/12/2026, décisions 3, 6 et 7).
 *
 * Une seule page au lieu de quatre (accueil de la commune, Finances, élus, actus de la ville), en trois colonnes
 * 30 / 40 / 30, sans défilement de page à 1 440 x 900 : une colonne trop longue défile dans son panneau.
 *   1. Qui : le nom, le territoire, le maire et le député, les adjoints, l'intercommunalité, le Repère du jour.
 *   2. L'argent : dépenses par habitant, jauge des 100 €, recettes, dette et investissement par habitant, l'évolution
 *      sur les exercices publiés, qui vote le budget, les projets aidés.
 *   3. Ce qui se passe : l'actualité de la ville, le dernier vote du député.
 * Mêmes données et mêmes sources que les écrans mobiles ; aucune donnée nouvelle, aucun calcul nouveau sauf
 * l'évolution, annoncée comme lecture des comptes publiés (OFGL), sans couleur de jugement (21/10/2026). */
import { ContexteCommune } from "../contexte-commune";
import { DeliberationsRecentes } from "../deliberations";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router, Stack } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { ordinal, phraseAdjoints, dateFr, de, departementDeIndex, datePublication, nomPropre, parHabitant, phrasePosition, repartitionDepenses, texteDe, titreLisible  , financementProjet, montantCourt, extraitIntitule, population as populationExercice } from "@repere/core";
import { BOUTON, CIBLE, PAS, POLICE, RAYON, TYPO, couleurs } from "../../lib/theme";
import { Segments } from "../../lib/composants";
import type { EtatCommune } from "../../lib/useCommune";
import type { Choix } from "../../lib/selection";
import { srcComptes, srcComptesPublies, srcElus, srcVote } from "../../lib/sources";
import { repereDuJourPour } from "../../lib/repere-jour";
import { groupeDe, deputeParNom, useGroupes } from "../../lib/groupes";
import { CARTE, TRANSITION } from "../../lib/bureau";
import { InfoBulle } from "./info-bulle";
import { BandeauRepere } from "../bandeau-repere";
import { CetteSemaineCommune } from "../cette-semaine-commune";
import { Decideurs } from "../decideurs";
import { DateDonnee } from "../fraicheur";
import { PastilleSource } from "../source";
import { BarreBudget } from "../visuels";
import { EnClair } from "./tableau-de-bord";
import { Colonnes, EcranBureau, Panneau, useFiletCarte } from "./panneaux";
import { niveauTitre } from "../titre";
import { enfonce } from "../mouvement";
import { SignalerErreur } from "../contact";
import { PartageBudget } from "../partage/partage-budget";
import { DroiteEnTete } from "../reglages";
import { titreProjet, totalAides, type Projet } from "../../lib/projets";

type Pret = Extract<EtatCommune, { pret: true }>;

const Titre = ({ texte }: { texte: string }) => <Text style={TYPO.etiquette} {...niveauTitre(2)}>{texte}</Text>;

/* LES ACTIONS SONT DE VRAIS BOUTONS (porteur, 08/12/2026) : fond plein gris très foncé en clair (palette.ts), ivoire en
   sombre, texte gras ; 48 px de haut. Ils remplacent les liens d'action ambre. */
function Bouton({ texte, aller }: { texte: string; aller: () => void }) {
  return (
    <Pressable onPress={aller} accessibilityRole="button"
      style={({ pressed }) => [{ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, alignSelf: "flex-start", paddingHorizontal: PAS * 4, borderRadius: RAYON.bloc, backgroundColor: BOUTON.fond }, TRANSITION, pressed && enfonce(true)]}>
      <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras, color: BOUTON.texte }]}>{texte}</Text>
      <Ionicons name="arrow-forward" size={16} color={BOUTON.texte} accessible={false} importantForAccessibility="no" />
    </Pressable>
  );
}

/* Une donnée sur une ligne : libellé à gauche, valeur à droite. Une valeur non publiée le dit (invariant 5), jamais 0. */
function Tuile({ cle, valeur, testID, mot }: { cle: string; valeur: number | null; testID?: string; mot?: string }) {
  return (
    <View testID={testID} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: PAS * 3, paddingVertical: PAS * 2, borderBottomWidth: 1, borderBottomColor: couleurs.trait }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: PAS }}><Text style={TYPO.corps}>{cle}</Text>{mot ? <InfoBulle mot={mot} /> : null}</View>
      <Text style={[TYPO.section, { fontFamily: POLICE.donneeForte, fontVariant: ["tabular-nums"] }]}>{valeur === null ? "Non publié" : `${valeur.toLocaleString("fr-FR")} €`}</Text>
    </View>
  );
}

/* L'ÉVOLUTION : dépenses par habitant de chaque exercice publié, en barres grises (aucune couleur ne juge une
   hausse, porteur 21/10/2026). Moins de deux exercices : rien (pas de courbe d'un seul point).
   08/12/2026 (porteur : « barres invisibles, noires sur noir ») : les exercices passés étaient dans la couleur des filets
   (1,3:1 contre la carte en clair, 1,8:1 en sombre). Ils prennent le gris secondaire (7:1), le dernier l'encre : tous
   au-dessus de 3:1 (WCAG 1.4.11), toujours sans couleur de jugement. */
function Evolution({ comptes }: { comptes: Record<string, unknown> | undefined }) {
  const ans = Object.keys(comptes || {}).filter(a => /^\d{4}$/.test(a)).sort();
  const points = ans.map(an => ({ an, v: parHabitant((comptes as Record<string, unknown>)[an]).depenses })).filter((p): p is { an: string; v: number } => typeof p.v === "number");
  if (points.length < 2) return null;
  const max = Math.max(...points.map(p => p.v));
  return (
    <View testID="evolution-depenses" style={{ gap: PAS * 2 }}>
      <Text style={TYPO.note}>Dépenses par habitant, exercice par exercice (comptes publiés).</Text>
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: PAS * 3, height: 128 }}>
        {points.map((p, i) => (
          <View role="group" key={p.an} style={{ flex: 1, alignItems: "center", gap: 4 }} accessible accessibilityLabel={`${p.an} : ${p.v.toLocaleString("fr-FR")} euros par habitant`}>
            <Text style={[TYPO.micro, { color: couleurs.encre, fontVariant: ["tabular-nums"] }]}>{p.v.toLocaleString("fr-FR")} €</Text>
            {/* 09/12/2026 (porteur, mega-patch v3 : « des barres avec des couleurs visibles ») : la teinte de l'échelon
                commune (ADR 0020), qui dit « ces dépenses sont celles de la commune », jamais un jugement ; même teinte
                pour chaque exercice (5:1 sur la carte claire, 3,3:1 sur la sombre), le dernier écrit en gras. */}
            <View testID="barre-evolution" style={{ width: 44, height: Math.max(8, Math.round((p.v / max) * 88)), borderTopLeftRadius: 8, borderTopRightRadius: 8, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, backgroundColor: couleurs.ville }} />
            <Text style={[TYPO.micro, i === points.length - 1 && { color: couleurs.encre, fontFamily: POLICE.texteGras }]}>{p.an}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/* Un accordéon fermé par défaut : la carte garde sa hauteur, le lecteur déplie s'il veut plus (porteur, 10/12/2026). */
function Details({ children, aDroite }: { children: ReactNode; aDroite?: ReactNode }) {
  const [ouvert, setOuvert] = useState(false);
  return (
    <View style={{ gap: PAS * 4 }}>
      {/* `aDroite` (16/12/2026) : un lien posé sur la même ligne que l'accordéon, sans ajouter de hauteur à la carte. */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: PAS * 4 }}>
      <Pressable onPress={() => setOuvert(o => !o)} accessibilityRole="button" accessibilityState={{ expanded: ouvert }} aria-expanded={ouvert} testID="budget-details"
        style={({ pressed }) => [{ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, alignSelf: "flex-start" }, pressed && enfonce(true)]}>
        <Text style={TYPO.lien}>{ouvert ? "Moins de détails" : "Plus de détails sur le budget"}</Text>
        <Ionicons name={ouvert ? "chevron-up" : "chevron-down"} size={16} color={couleurs.accent} accessible={false} importantForAccessibility="no" />
      </Pressable>
      {aDroite}
      </View>
      {ouvert ? children : null}
    </View>
  );
}

export function CommuneBureau({ r, choix }: { r: Pret; choix: Choix }) {
  const { d } = r;
  const nom = d.nomCommune;
  const groupes = useGroupes();
  const depIndex = departementDeIndex(r.index, d.dep);
  const hab = d.exercice ? parHabitant(d.exercice.ex) : null;
  const parts = d.exercice ? repartitionDepenses(d.exercice.ex) : null;
  const maire = d.fiche && d.fiche.maire && d.fiche.maire.nom ? d.fiche.maire.nom : null;
  const vote = d.dernierVote;
  const { faits, sources } = repereDuJourPour(r, nom, choix ? choix.insee : "", "france");
  const tousProjets = ((d.faits || []) as { type: string; p?: Projet }[]).filter(x => x.type === "projet" && x.p);
  const projets = tousProjets.slice(0, 3);
  const totalProjets = montantCourt(totalAides(tousProjets.map(x => x.p as Projet)));
  const agglo = d.fiche && d.fiche.agglo && d.fiche.agglo.nom ? nomPropre(d.fiche.agglo.nom) : null;
  const filet = useFiletCarte();
  return (
    <EcranBureau defile testID="page-commune">
      {/* L'icône de partage du budget (carte story), comme sur Finances au téléphone. */}
      <Stack.Screen options={{ title: "", headerRight: () => <DroiteEnTete><PartageBudget nom={nom} exercice={d.exercice} srcComptes={d.srcComptes}
        producteur={(r.index?.sources?.comptes as { producteur?: string } | undefined)?.producteur} /></DroiteEnTete> }} />
      {/* 09/12/2026 (porteur, mega-patch v3 : « le budget mis en avant ») : 3 / 5 / 3 au lieu de 3 / 4 / 3. */}
      <Colonnes parts={[3, 5, 3]} testID="colonnes-commune">
        {/* 1. QUI */}
        <Panneau nu statique testID="panneau-qui">
          <View>
            <Text style={TYPO.etiquette}>{[depIndex && depIndex.nom, depIndex && depIndex.region].filter(Boolean).join(" · ")}</Text>
            <Text style={TYPO.affiche} {...niveauTitre(1)}>{nom}</Text>
            <DateDonnee quoi="Publication Repère" date={datePublication(r.index)} testID="date-donnee" />
            {/* 09/12/2026 (porteur, lot 2 de la V2) : population et chômage au sens du recensement, la France entière à côté. */}
            {choix ? <ContexteCommune code={choix.insee} france populationComptes={d.exercice ? populationExercice(d.exercice.ex) : null} /> : null}
          </View>
          <Decideurs maire={maire} depute={vote && d.nbCircos <= 1 ? vote.qui : null} circo={vote && d.nbCircos <= 1 ? vote.circo : null}
            groupeDepute={vote ? groupeDe(vote.ref, groupes) : null}
            photos={{ maire: maire && choix ? { dep: d.dep, cle: "M" + choix.insee } : null,
              depute: vote && vote.ref ? { dep: deputeParNom(r.deputes, vote.qui)?.dep ?? d.dep, cle: vote.ref } : null }} />
          <View style={{ gap: PAS * 2 }}>
            {/* La phrase des adjoints vient de @repere/core (une seule écriture, invariants.test.mjs « même vérité »). */}
            {typeof d.fiche?.adjoints === "number" && maire ? <Text style={TYPO.corps}><Segments s={phraseAdjoints(d.fiche.adjoints, nomPropre(maire))} /></Text> : null}
            {agglo ? <View style={{ flexDirection: "row", alignItems: "center", gap: PAS, flexWrap: "wrap" }}><Text style={TYPO.corps}>Intercommunalité : {agglo}.</Text><InfoBulle mot="intercommunalité" /></View> : null}
            <PastilleSource court nom="Élus" source={srcElus(r.srcElus)} />
          </View>
          <Bouton texte="Qui décide quoi chez moi" aller={() => router.push("/qui-decide")} />
          {/* 09/12/2026 (porteur) : les délibérations du conseil municipal, chargées à l'ouverture de la commune seulement. */}
          {choix ? <DeliberationsRecentes insee={choix.insee} dep={d.dep} nom={nom} /> : null}
        </Panneau>

        {/* 2. L'ARGENT */}
        <Panneau statique testID="panneau-budget">
          <Titre texte={d.exercice ? `Le budget ${de(nom)}, ${d.exercice.an}` : `Le budget ${de(nom)}`} />
          {d.exercice && hab && hab.depenses !== null ? (
            <>
              <View>
                <Text testID="chiffre-heros" style={{ fontFamily: POLICE.donneeForte, fontSize: 56 /* hors échelle : chiffre héros du bureau, porteur 03/12/2026 */, lineHeight: 62, letterSpacing: -1.8, color: couleurs.encre, fontVariant: ["tabular-nums"] }}>
                  {hab.depenses.toLocaleString("fr-FR")}{" "}€
                </Text>
                <Text style={[TYPO.corps, { color: couleurs.sourd }]}>dépensés par habitant en {d.exercice.an}</Text>
              </View>
              {parts ? <BarreBudget parts={parts} /> : null}
              {/* V10 P0-2 bis (15/12/2026, audit § 4.4 bis) : recettes et investissement sont des FLUX d'une année, la dette un
                  STOCK. Trois lignes identiques « Par habitant, en 2025 » les faisaient comparer ; les libellés le disent
                  désormais, sans ligne de plus (la carte tient à 1 440 x 900). Les deux flux d'abord, la dette ensuite. */}
              <Text style={TYPO.note}>Par habitant, d'après les comptes {d.exercice.an} :</Text>
              <View style={{ marginTop: -PAS * 3 }}>
                <Tuile testID="tuile-recettes" cle="Recettes de l'année" valeur={hab.recettes} />
                <Tuile cle="Investissement de l'année" mot="investissement" valeur={hab.investissement} />
                <Tuile testID="tuile-dette" cle="Dette restant à rembourser" mot="encours de dette" valeur={hab.dette} />
              </View>
              <Text style={TYPO.note}>Le maire propose le budget ; le conseil municipal le vote.</Text>
              <Bouton texte="Voir les élus qui votent ce budget" aller={() => router.push({ pathname: "/qui-decide", params: { niveau: "ville" } })} />
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2 }}>
                <PastilleSource court nom="Budget" source={srcComptesPublies(d)} />
                {parts ? <PastilleSource court source={srcComptes(d)} /> : null}
              </View>
            </>
          ) : <Text style={TYPO.corps}>Les comptes {de(nom)} ne permettent pas de dire combien la commune dépense par habitant.</Text>}
          {/* 10/12/2026 (porteur : « jamais de barre de défilement dans une carte ») : mesuré à 1 440 x 900 sur Melun, le
              budget dépassait sa carte de 363 px. L'évolution, les projets aidés et « En clair » passent dans un accordéon. */}
          {/* 16/12/2026 (porteur, chantier 1) : les projets aidés ne restent plus cachés dans l'accordéon : une ligne visible,
              sur la même ligne que « Plus de détails » (la page ne doit pas défiler à 1 440 x 900, bureau-web.mjs). */}
          {(d.exercice && hab && hab.depenses !== null) || projets.length ? <Details aDroite={tousProjets.length ? (
            <Pressable testID="ligne-projets-bureau" onPress={() => router.push({ pathname: "/finances", params: { detail: "1", liste: "projets" } })}
              accessibilityRole="link" accessibilityLabel={`Voir les ${tousProjets.length} projets aidés par l'État à ${nom}${totalProjets ? `, ${totalProjets.texte} d'aides (somme : calcul Repère)` : ""}`}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2,
                paddingHorizontal: PAS * 2, borderRadius: RAYON.bloc, backgroundColor: hovered ? couleurs.voile : "transparent", ...enfonce(pressed) })}>
              <Ionicons name="construct-outline" size={18} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
              <Text style={[TYPO.corps, { fontFamily: POLICE.titre, color: couleurs.encre }]}>{`${tousProjets.length} projet${tousProjets.length > 1 ? "s" : ""} aidé${tousProjets.length > 1 ? "s" : ""} par l'État`}</Text>
              <Ionicons name="chevron-forward" size={16} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
            </Pressable>
          ) : null}>
          {d.exercice && hab && hab.depenses !== null ? <Evolution comptes={d.fiche?.comptes} /> : null}
          {d.exercice && hab && hab.depenses !== null ? <EnClair mot="investissement" texte="Investir, ça veut dire quoi ?" /> : null}
          {projets.length ? (
            <View style={{ gap: PAS * 2 }}>
              <Titre texte="Projets aidés par l'État" />
              {projets.map((x, i) => {
                const f = financementProjet(x.p);
                /* V10.1 P1-2 (15/12/2026) : le navigateur coupait l'intitulé à deux lignes au milieu d'un mot (mesuré). Il est
                   abrégé à la fin d'un mot (extraitIntitule) ; le lecteur d'écran entend l'intitulé entier. */
                const entier = titreProjet(String(x.p?.intitule || ""));
                const suite = `${x.p?.annee ? ` (${x.p.annee})` : ""}${(() => { const c = f && f.cout ? montantCourt(f.cout) : null; return c ? ` · coût du projet ${c.arrondi ? "environ " : ""}${c.texte}` : ""; })()}`;
                return <Text role="group" key={i} testID="projet-bureau" style={TYPO.corps} accessibilityLabel={`${entier}${suite}`}>{extraitIntitule(entier, 80)}{suite}</Text>;
              })}
            </View>
          ) : null}
          </Details> : null}
          <Bouton texte="Le budget en détail (évolution, recettes, médiane)" aller={() => router.push({ pathname: "/finances", params: { detail: "1" } })} />
        </Panneau>

        {/* 3. CE QUI SE PASSE (porteur, 08/12/2026 : l'actu à droite) : le Repère du jour d'abord, puis la ville, puis le Parlement. */}
        <Panneau nu statique testID="panneau-actus">
          <BandeauRepere faits={faits} sources={sources} onOuvrir={() => router.push("/repere-du-jour")} />
          {choix ? <CetteSemaineCommune insee={choix.insee} nom={nom} /> : null}
          <Titre texte="Au Parlement" />
          {vote && d.nbCircos <= 1 ? (
            <View {...CARTE} style={{ gap: PAS * 2, padding: PAS * 6, borderRadius: RAYON.carte, backgroundColor: couleurs.carte, ...filet }}>
              <Text style={TYPO.corps}>Le {dateFr(vote.sc.d)}, {texteDe(phrasePosition(vote.position, vote.qui))}</Text>
              {/* Le « Wikipédia effect » (porteur, 03/12/2026, décision 8) : le nom du député mène à sa fiche ; au survol, un
                  aperçu (circonscription, groupe), tiré des mêmes données. */}
              <InfoBulle texte={[vote.circo ? `Élu dans la ${ordinal(vote.circo)} circonscription${depIndex ? ` (${depIndex.nom})` : ""}` : "Député", groupeDe(vote.ref, groupes) ? `groupe ${groupeDe(vote.ref, groupes)}` : null].filter(Boolean).join(", ") + "."}>
                <Pressable testID="lien-depute" accessibilityRole="link" accessibilityLabel={`Voir la fiche de ${vote.qui}`}
                  onPress={() => router.push({ pathname: "/elu", params: { nom: vote.qui, role: "Député", echelon: "france", niveau: "Parlement", institution: "Assemblée nationale", lieu: vote.circo ? `${ordinal(vote.circo)} circonscription` : "" } })}
                  style={({ pressed }) => [{ minHeight: CIBLE, maxWidth: "100%", flexDirection: "row", alignItems: "center", gap: PAS * 2 }, pressed && enfonce(true)]}>
                  <Ionicons name="person-circle-outline" size={18} color={couleurs.accent} accessible={false} importantForAccessibility="no" />
                  {/* 09/12/2026 : la colonne s'est resserrée (budget élargi) ; le nom passe à la ligne au lieu de déborder. */}
                  <Text style={[TYPO.lien, { flexShrink: 1 }]}>La fiche de {vote.qui}</Text>
                </Pressable>
              </InfoBulle>
              <Text style={[TYPO.note, { color: couleurs.encre }]} numberOfLines={3}>{titreLisible(vote.sc.t)}</Text>
              <PastilleSource court source={srcVote(d, vote.sc)} />
              <Bouton texte="Comprendre ce vote" aller={() => router.push("/vote")} />
            </View>
          ) : <Text style={TYPO.corps}>{d.nbCircos > 1 ? `${nom} est partagée entre ${d.nbCircos} circonscriptions : votre député dépend de votre adresse.` : "Aucun vote publié pour le député de cette commune."}</Text>}
          <Titre texte="Aller plus loin" />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2 }}>
            {([["Présidentielle 2027", "/presidentielle-2027", "flag-outline"], ["Le Parlement", "/scrutins", "business-outline"], ["Tous les élus", "/elus", "people-outline"],
              ["Actualités", "/actus", "newspaper-outline"], ["Dictionnaire", "/dictionnaire", "book-outline"], ["Sources", "/sources", "link-outline"]] as [string, string, keyof typeof Ionicons.glyphMap][]).map(([t, c, i]) => (
              <Pressable key={c} onPress={() => router.push(c as never)} accessibilityRole="link"
                style={({ pressed }) => [{ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, paddingHorizontal: PAS * 3, borderRadius: RAYON.pastille, backgroundColor: couleurs.carte }, TRANSITION, pressed && enfonce(true)]}>
                <Ionicons name={i} size={16} color={couleurs.accent} accessible={false} importantForAccessibility="no" />
                <Text style={[TYPO.note, { fontFamily: POLICE.texteGras, color: couleurs.encre }]}>{t}</Text>
              </Pressable>
            ))}
          </View>
          <SignalerErreur contexte={`la fiche ${de(nom)}`} donnee={`Fiche commune : ${nom}`} />
        </Panneau>
      </Colonnes>
    </EcranBureau>
  );
}
