/* « CHEZ VOUS » — RÉPONSES D'ABORD (30/09/2026).
 *
 * La question de l'ecran : « Qu'est-ce que le citoyen apprend en ouvrant
 * Repere ? ». Trois reponses, pas cinq rubriques, qui suivent la progression
 * d'un lecteur qui ne connait rien a la politique locale :
 *   1. ce que l'Etat finance ici        (-> pourquoi, combien : « Où va l'argent »)
 *   (13/11/2026 : l'ordre suit les niveaux de decision : la commune, qui decide, le Parlement, le pays.)
 *   2. qui decide, et avec quel argent  (-> « Où va cet argent ? »)
 *   3. ce qu'a vote le depute           (-> « Comprendre ce vote »)
 * puis, SOUS les trois reponses, la semaine au Parlement (nationale, dite comme
 * telle — ui/semaine.tsx, 07/10/2026), puis « Aller plus loin » : qui decide de
 * quoi, le calendrier, d'ou viennent ces informations.
 *
 * Chaque phrase a ete verifiee contre les donnees (spike du 30/09/2026) :
 * - « a engage » et non « un projet de 726 800 € » : 726 800 € est l'aide,
 *   le projet coute 1 533 500 € ;
 * - une position de vote (pour, contre, abstention), jamais « a participe » :
 *   une donnee de presence est interdite (invariant 8) ;
 * - jamais « dernier vote » : le vote affiche n'est pas forcement le plus
 *   recent d'une meme journee ; on dit sa date ;
 * - une commune partagee entre plusieurs circonscriptions ne se voit jamais
 *   attribuer UN depute : « votre depute depend de votre adresse ».
 *
 * Trois dates, jamais confondues : celle du fait dans la phrase (« en 2025 »,
 * « le 21 juillet 2026 ») ; celle de la source dans la feuille « D'où vient
 * cette information ? » ; celle du traitement par Repere en en-tete.
 *
 * RIEN N'EST CALCULE ICI : @repere/core derive, lib/absences.ts dit les absences. */
import { TitreDepliable } from "../../ui/titre-depliable";
import { ContexteCommune } from "../../ui/contexte-commune";
import { CarteDeliberations } from "../../ui/deliberations";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pression } from "../../ui/pression";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { actusFlux, chargerActuellesRss, chargerMairies } from "../../lib/donnees";
import { router, Stack } from "expo-router";
import {
  dateFr, decompte, euros, financementProjet, montantCourt, ordinal, parHabitant, phrasePosition,
  repartitionVote, texteDe,
  titreLisible, nomPropre, LIBELLES, copieVoteVide, ETAT_VOTE, estParis, departementDeIndex, repartitionDepenses, phraseDepensesParHabitant, population as populationExercice } from "@repere/core";
import { Vide } from "../../lib/composants";
import { QuestionRetenir } from "../../cartes/CarteMemoire";
import { useSelection } from "../../lib/selection";
import { useMeta } from "../../lib/meta";
import { useCommuneChoisie } from "../../lib/useCommune";
import {
  PROJETS_PAS_ARRIVES, projetsAucun,
} from "../../lib/absences";
import { srcComptes, srcComptesPublies, srcElus, srcScrutins, srcVote } from "../../lib/sources";
import { couleurs, CIBLE, PAS, POLICE, RAYON, TYPO } from "../../lib/theme";
import { ArrondissementParis } from "../../ui/arrondissement-paris";
import { AvecDonnees, Page } from "../../ui/page";
import { PastilleSource } from "../../ui/source";
import { BandeauSemaine } from "../../ui/BriefingHebdo";
import { faitsAffichables, repereDuJourPour } from "../../lib/repere-jour";
import { Etiquette } from "../../ui/resume";
import { Reponse, typo } from "../../ui/reponse";
import { BarrePart, Repartition } from "../../ui/visuels";
import { DatePublication } from "../../ui/fraicheur";
import { CetteSemaineCommune, aujourdhui } from "../../ui/cette-semaine-commune";
import { SignalerErreur } from "../../ui/contact";

/* VOS DÉCIDEURS (maquette Stitch, 09/11/2026) : composant partagé avec l'accueil (ui/decideurs). */
import { Decideurs } from "../../ui/decideurs";
import { prochaineElection } from "../../lib/elections";
import { BarreBudget, ChiffreQuiCompte, Depli } from "../../ui/visuels";
import { deputeParNom, groupeDe, useGroupes } from "../../lib/groupes";
import { DataBadge } from "../../ui/donnees";
import { useCouleurVote } from "../../lib/couleur-vote";
import { niveauTitre } from "../../ui/titre";
import { BandeauAlertes } from "../../ui/alertes";
import { ouvrirLien } from "../../lib/ouvrir-lien";
import { de } from "@repere/core";
import { useBureau } from "../../lib/bureau";
import { CommuneBureau } from "../../ui/bureau/commune";
import { useTheme } from "../../lib/themeChoix";
import { LienFleche } from "../../ui/liens-premium";
const MOTS_VOTE: Record<string, string> = { p: "Pour", c: "Contre", a: "Abstention" };

/* LE SITE OFFICIEL DE LA MAIRIE (D28, ADR 0005) : un lien externe, lu dans l'annuaire DILA
   (data/mairies-idf.json). Sans adresse declaree, pas de ligne : rien n'est devine.
   D84 : pas de ligne quand la commune a des actualites de flux publiees (la carte les
   montre, avec son propre lien vers le site). Le libelle reste celui de l'ADR 0005 : ce
   n'est pas une page d'actualites, rien ne dit qu'elle en a. */
function SiteMairie({ insee }: { insee: string }) {
  const [site, setSite] = useState<string | null>(null);
  const [avecFlux, setAvecFlux] = useState(false);
  useEffect(() => {
    let vivant = true;
    chargerMairies().then(r => {
      const c = r.donnees ? (r.donnees as { communes?: Record<string, { site?: string }> }).communes?.[insee] : undefined;
      if (vivant) setSite(c && typeof c.site === "string" && /^https?:\/\//.test(c.site) ? c.site : null);
    }).catch(() => {});
    chargerActuellesRss().then(r => {
      if (vivant) setAvecFlux(actusFlux(r.donnees, insee, aujourdhui()).length > 0);
    }).catch(() => {});
    return () => { vivant = false; };
  }, [insee]);
  if (!site || avecFlux) return null;
  /* 09/12/2026 (porteur, hotfix premium) : un lien discret avec une flèche, plus un bouton massif. */
  return <LienFleche texte="Site officiel de la mairie" icone="globe-outline" onPress={() => ouvrirLien(site)} />;
}

export default function ChezVous() {
  /* P0 du 09/12/2026 : l'écran s'abonne au thème ; sans cela, la bascule clair / sombre ne le redessinait pas. */
  useTheme();
  const { choix, retenue } = useSelection();
  useMeta(choix && `${choix.nom} : budget, élus, projets et votes, avec leurs sources officielles.`);
  const { reessayer } = useCommuneChoisie();
  const COULEUR = useCouleurVote();
  const groupes = useGroupes();
  const { bureau } = useBureau();
  return (
    <AvecDonnees rendu={r => {
      /* Refonte desktop (porteur, 03/12/2026) : sur ordinateur, la page en trois colonnes (ui/bureau/commune.tsx). */
      if (bureau) return <CommuneBureau r={r} choix={choix} />;
      const { d } = r;
      const nom = d.nomCommune;
      const depIndex = departementDeIndex(r.index, d.dep);
      const projet = d.dernierProjet;
      const f = projet ? financementProjet(projet.p) : null;
      const cout = f && f.cout ? montantCourt(f.cout) : null;
      const nbProjets = r.projetsLus ? (d.faits || []).filter((x: { type: string }) => x.type === "projet").length : 0;
      const vote = d.dernierVote;
      const rep = vote ? repartitionVote(vote.sc) : null;
      const hab = d.exercice ? parHabitant(d.exercice.ex) : null;
      /* LE REPÈRE DU JOUR (V51, V52) : le bandeau et sa page lisent les mêmes faits (lib/repere-jour). */
      const { faits: repereDuJour, sources: sourcesRepere } = repereDuJourPour(r, nom, choix ? choix.insee : "", "france");
      const maire = d.fiche && d.fiche.maire && d.fiche.maire.nom ? d.fiche.maire.nom : null;
      /* Refonte (porteur, 09/11/2026) : le texte voté, en clair, sous la phrase ; la position dans une
         pastille aux couleurs du vote (le mot reste écrit). Commune partagée : pas de député désigné. */
      const contexteVote = vote && d.nbCircos <= 1 ? (
        <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: PAS * 2 }}>
          {MOTS_VOTE[vote.position] ? <DataBadge texte={MOTS_VOTE[vote.position]} couleur={COULEUR[vote.position as keyof typeof COULEUR]} /> : null}
          {/* 16/12/2026 (brief UI/UX, chantier 1) : deux lignes au plus, et « Lire tout » quand le titre dépasse. */}
          <View style={{ flex: 1, minWidth: 200 }}><TitreDepliable texte={titreLisible(vote.sc.t)} style={{ ...TYPO.corps, fontFamily: POLICE.titre }} /></View>
        </View>
      ) : null;
      /* La répartition de 100 € : la règle unique de core (27/11/2026 ; avant, sur les montants par habitant arrondis :
         Barcy affichait 6 € de salaires ici et 7 € sur Finances). */
      const parts = d.exercice ? repartitionDepenses(d.exercice.ex) : null;
      const rappel = prochaineElection(new Date());
      return (
        <Page sansDate>
          {/* VARIANTE A (porteur, 11/11/2026) : le nom de la commune en grand titre, le territoire au-dessus,
             la date de publication dessous. La barre haute ne répète plus le nom. */}
          <Stack.Screen options={{ title: "" }} />
          {/* 16/12/2026 (porteur, chantier 4.1) : en-tête compact. Le territoire en micro-badge et la date d'édition
              (« Éd. 15 déc. 2026 », la formule de l'accueil, ADR 0026) sur une ligne au-dessus du nom ; plus la date
              sur deux lignes. Les états « publication précédente » et « impossible à vérifier » restent dits par le
              bandeau de fraîcheur de la page (invariant 9). */}
          <View testID="en-tete-commune" style={{ gap: 2 }}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: PAS * 2 }}>
              {depIndex ? (
                <View testID="badge-territoire" style={{ paddingHorizontal: PAS * 2, paddingVertical: 2, borderRadius: RAYON.pastille, backgroundColor: couleurs.voile }}>
                  <Text style={[TYPO.micro, { color: couleurs.encre }]}>{[depIndex.nom, depIndex.region].filter(Boolean).join(" · ")}</Text>
                </View>
              ) : null}
              <DatePublication badge />
            </View>
            <Text style={TYPO.affiche} {...niveauTitre(1)}>{nom}</Text>
          </View>

          <View style={{ gap: PAS * 3 }}>
          {/* LE REPÈRE DU JOUR (V52, D139, V54 / D147) — UNE LIGNE, AU-DESSUS des trois réponses.
             Le bandeau ne montre que le premier fait, tronqué ; un geste ouvre la page complète.
             V54 : zone tactile 44 px ; marges réduites (bandeau -> R1 : 4 px ; entre réponses : 2 px)
             pour que la troisième réponse reste à 843 px à 390 x 844 (BLOCAGES §58). */}
          <View style={{ paddingBottom: PAS / 2 }}>
            {/* 09/12/2026 (porteur, 22 h 10) : « Cette semaine » prend la place du « Repère du jour », qui passe dans
                « Aller plus loin ». La carte entière, même réduite à 3 publications, portait l'accueil de Melun à 2 140 px
                (plafond 1 688) : ici la même forme que l'ancien bandeau ; la liste et sa règle sont à un geste. */}
            <BandeauSemaine insee={choix ? choix.insee : null} dep={d.dep} />
          </View>
          {/* Pas d'étiquette « Votre commune » : le titre de la page est la commune, et la réponse héros doit tenir
             dans le premier écran. Les rubriques suivantes, elles, sont nommées (« Au Parlement », « Le pays »). */}
          {/* 1. QUI DECIDE, ET AVEC QUEL ARGENT — montant par habitant PUBLIE par
             l'OFGL ; le nom du maire vient du RNE : deux sources, deux pastilles.
             « prépare / vote » est la regle du code general des collectivites. */}
          {d.exercice && hab && hab.depenses !== null ? (
            <Reponse echelon="ville" heros sur={`Dépenses ${d.exercice.an} · par habitant${choix && estParis(choix.insee) ? " · tout Paris" : ""}`}
              preuve={<View style={{ gap: PAS * 4 }}>
                {/* 01/12/2026 (UX-08) : plafonné à 70 px. Le chiffre héros est déjà le plus grand texte de l'écran : au réglage A 26,
                    il ne tenait plus dans la largeur et le « € » passait seul à la ligne. Le reste du texte, lui, grandit. */}
                <ChiffreQuiCompte valeur={hab.depenses} etiquette={`${hab.depenses.toLocaleString("fr-FR")} euros`} style={[TYPO.chiffre, { fontSize: Math.min(TYPO.chiffre.fontSize * 1.75, 70), lineHeight: Math.min(TYPO.chiffre.lineHeight * 1.6, 72), letterSpacing: -2 }]}
                  suffixe={<Text style={{ fontSize: TYPO.chiffre.fontSize, color: couleurs.sourd }}>{"\u00a0"}€</Text>} />
                {parts ? <BarreBudget parts={parts} /> : null}
              </View>}
              phrase={phraseDepensesParHabitant(nom, d.exercice.an, hab.depenses, d.exercice.ex)}
              /* 01/12/2026 : les deux étapes du budget sont dans Finances (ui/etape-budget.tsx), sous le total. */
              sources={<>
                <PastilleSource court nom="Budget" source={srcComptesPublies(d)} />
                {/* 01/12/2026 (invariant 4) : « Sur 100 € dépensés » est un calcul de Repère ; la carte du projet aidé, qui
                    portait seule la mention « Calcul Repère » sur l'accueil, est partie : la répartition l'annonce elle-même. */}
                {parts ? <PastilleSource court source={srcComptes(d)} /> : null}
                {maire ? <PastilleSource court nom="Élus" source={srcElus(r.srcElus)} /> : null}
              </>}
              partage={{
                titre: `Les dépenses ${de(nom)}`,
                texte: `À ${nom}, ${d.exercice.an}, la commune a dépensé ${hab.depenses.toLocaleString("fr-FR")} € par habitant. Le maire propose ce budget ; le conseil municipal le vote.`,
                source: srcComptesPublies(d),
              }}
              suite={{ texte: "Où va cet argent ?", onPress: () => router.navigate("/finances") }}
              /* 10/12/2026 (porteur, P1) : l'Explorateur à côté du chiffre qu'il compare, sans hauteur ajoutée (l'accueil
                 de Melun est à 1 683 px pour 1 688 : une carte de plus le ferait passer à environ 1 760). */
              annexe={{ etiquette: "Explorer : comparer les budgets et chercher dans les votes", icone: "analytics-outline", testID: "acces-explorateur", onPress: () => router.push("/explorer") }} />
          ) : (
            <Reponse echelon="ville"
              phrase={`Les comptes ${de(nom)} ne permettent pas de dire combien la commune dépense par habitant.`}
              suite={{ texte: "Pourquoi ?", onPress: () => router.navigate("/finances") }} />
          )}
          {/* 01/12/2026 (C1) : retenir la commune, demandé juste après le choix, dans le premier écran : SOUS la réponse
              héros, pour que le chiffre reste entier au-dessus (mesuré par parcours-web.mjs et ux-p0-web.mjs). */}
          {/* 09/12/2026 (porteur, lot 2 de la V2) : population et chômage au sens du recensement, une ligne, SOUS la question
              C1 (sous le nom, elle poussait le bouton « Oui » hors du premier écran : 824 px pour 777, ux-p0-web.mjs). Les deux
              partagent un seul écart de la colonne : seule, la ligne en ajoutait un et l'accueil de Melun passait à 1 696 px. */}
          {choix ? (
            <View style={{ gap: PAS }}>
              <QuestionRetenir choix={choix} />
              {/* 16/12/2026 (porteur, chantier 4.1) : la ligne population, chômage et sources, qui passait sur deux lignes,
                  se déplie. Ouverte, elle garde sa mention ODbL visible à côté du chômage (décision V8 du 15/12/2026). */}
              <Depli titre={`Données et sources ${de(nom)}`}>
                <ContexteCommune court code={choix.insee} populationComptes={d.exercice ? populationExercice(d.exercice.ex) : null} />
              </Depli>
            </View>
          ) : null}

          {/* PARIS (13/11/2026) : la Ville entière ET le choix d'un arrondissement. 01/12/2026 : le choix vient APRÈS le chiffre
              de tout Paris, qui reste ainsi dans le premier écran (accueil en 2 écrans au plus). */}
          {choix && estParis(choix.insee) ? <ArrondissementParis /> : null}
          {/* 28/11/2026 (hotfix H2) : les alertes locales (ADR 0013) vivent ici, une fois la commune choisie, juste après la
              réponse héros (qui reste entière dans le premier écran). Sur l'accueil, elles proposaient de « choisir mes
              sujets » avant toute commune ; et avec une commune gardée, l'accueil renvoie ici : elles n'y étaient jamais vues. */}
          {/* 01/12/2026 : proposée seulement pour une commune RETENUE. Les alertes se lisent « à chaque ouverture » : sans
              commune retenue, l'ouverture suivante commence par la recherche et elles ne seraient jamais vues. Cela évite aussi
              deux propositions à la suite (retenir, puis être prévenu) sur le premier écran. */}
          {choix && retenue && retenue.c === choix.insee ? <BandeauAlertes insee={choix.insee} /> : null}

          {/* 13/11/2026 (porteur) : l'ordre suit les niveaux de décision, du plus proche au plus lointain. D'abord la
             commune (le budget, ce que l'État y finance, l'actualité locale), puis qui décide à chaque niveau, puis
             le Parlement (le vote du député et la semaine, ensemble), enfin le pays (la présidentielle). Avant :
             budget, vote, projet, décideurs, présidentielle, Parlement. */}
          {/* 01/12/2026 (porteur, méga-bench UX : l'accueil en 2 écrans au plus) : la carte « ce que l'État finance ici »
              quitte l'accueil ; les projets aidés restent entiers dans Finances, à un geste (« Où va cet argent ? »). */}
          {/* D31 : l'actu locale de la semaine (communes pilotes), avec la commune. */}
          {choix ? <CetteSemaineCommune insee={choix.insee} nom={nom} /> : null}
          {/* 09/12/2026 (porteur) : les délibérations du conseil municipal, une carte (le nombre, la dernière) vers l'écran
              « Délibérations » ; chargées seulement ici, à l'ouverture de la commune. */}
          {choix ? <CarteDeliberations insee={choix.insee} dep={d.dep} nom={nom} /> : null}

          {/* QUI DÉCIDE, À CHAQUE NIVEAU : les deux élus les plus proches, puis toute la chaîne à un geste. */}
          <Decideurs maire={maire} depute={vote && d.nbCircos <= 1 ? vote.qui : null} circo={vote && d.nbCircos <= 1 ? vote.circo : null}
            groupeDepute={vote ? groupeDe(vote.ref, groupes) : null}
            photos={{ maire: maire && choix ? { dep: d.dep, cle: "M" + choix.insee } : null,
              depute: vote && vote.ref ? { dep: deputeParNom(r.deputes, vote.qui)?.dep ?? d.dep, cle: vote.ref } : null }} />
          {/* 01/12/2026 : « Tous les niveaux qui décident » retiré : c'est l'onglet « Qui décide », juste en dessous. */}
          <Etiquette texte="Au Parlement" />
          {/* 3. A L'ASSEMBLEE NATIONALE — une position, jamais une presence ; une
             date, jamais « dernier » ; plusieurs circonscriptions, jamais UN depute. */}
          {!r.votesLus ? (
            <Vide icone="stats-chart-outline" {...copieVoteVide(ETAT_VOTE.RELEVE_NON_LU)} action="Réessayer" onAction={reessayer} />
          ) : !r.votesFiables ? (
            <Vide icone="stats-chart-outline" {...copieVoteVide(ETAT_VOTE.RELEVE_INCOHERENT)} />
          ) : vote ? (
            <Reponse echelon="france"
              phrase={d.nbCircos > 1
                ? `${nom} est partagée entre ${d.nbCircos} circonscriptions. Votre député dépend de votre adresse.`
                : `Le ${dateFr(vote.sc.d)}, ${texteDe(phrasePosition(vote.position, vote.qui))}`}
              /* 01/12/2026 (UX-18) : commune partagée entre plusieurs circonscriptions : pas de barre. Elle décrivait le vote d'UN
                 député pris en exemple et se lisait comme le vote de la commune ; elle reste sur « Comprendre ce vote ». */
              preuve={rep && d.nbCircos <= 1 ? <View style={{ gap: PAS }}>{contexteVote}<Repartition compact segments={rep.segments} total={rep.total} position={vote.position} qui={vote.qui} /></View> : contexteVote}
              note={d.nbCircos > 1
                /* 01/12/2026 : trois lignes au plus sur l'accueil ; le texte entier est sur « Comprendre ce vote ». */
                ? <Text style={TYPO.note} numberOfLines={2}>{`Une circonscription est une partie du territoire dont les électeurs élisent un député. Par exemple, dans la ${ordinal(vote.circo)}, le ${dateFr(vote.sc.d)}, ${texteDe(phrasePosition(vote.position, vote.qui)).replace(/\.$/, "")} (texte ${vote.sc.s}).`}</Text>
                /* DEUX LIGNES AU PLUS SUR L'ACCUEIL — 07/10/2026. Le vote affiche est
                   desormais le plus recent ; pour Meaux, son intitule officiel est plus
                   long et repoussait la troisieme reponse sous le pli (mesure CI : 861 px
                   pour 844). Le resultat et le decompte viennent EN TETE, jamais coupes ;
                   l'intitule suit, non reecrit, et peut etre coupe : le texte entier est
                   sur « Comprendre ce vote », a un geste. */
                : <Text style={TYPO.note} numberOfLines={2}>{typo(`${ordinal(vote.circo)} circonscription · ${vote.sc.s.charAt(0).toUpperCase()}${vote.sc.s.slice(1)}, ${decompte(vote.sc.dec)}`)}</Text>}
              sources={<PastilleSource court source={srcVote(d, vote.sc)} />}
              partage={{
                titre: `Un vote concernant ${nom}`,
                texte: d.nbCircos > 1
                  ? `${nom} est partagée entre ${d.nbCircos} circonscriptions. Votre député dépend de votre adresse. Exemple : dans la ${ordinal(vote.circo)}, le ${dateFr(vote.sc.d)}, ${texteDe(phrasePosition(vote.position, vote.qui)).replace(/\.$/, "")}.`
                  : `${nom} est dans la ${ordinal(vote.circo)} circonscription. Le ${dateFr(vote.sc.d)}, ${texteDe(phrasePosition(vote.position, vote.qui))}`,
                source: srcVote(d, vote.sc),
              }}
              suite={{ texte: "Comprendre ce vote", onPress: () => router.push("/vote") }} />
          ) : (
            <Vide icone="stats-chart-outline" {...copieVoteVide(d.etatVote, { nom, releve: srcScrutins(d)?.releve, portee: d.srcScrutins && d.srcScrutins.portee })} />
          )}
          {/* 01/12/2026 : la semaine au Parlement (onglet « Le calendrier ») et « Le pays » (Présidentielle, dans « Aller plus
              loin ») quittent l'accueil, ramené de 3,7 à moins de 2 hauteurs d'écran (mesure : apps/mobile/tests/ux-p0-web.mjs). */}
          </View>

          {/* ALLER PLUS LOIN — liens simples. « Actualités » reste : c'est le seul acces a son
             ecran (tests/parcours.test.mjs, aucune impasse), meme vide. Le retirer est une
             decision produit (BLOCAGES.md, section 15). */}
          <View style={{ gap: PAS * 2, marginTop: PAS * 2, marginBottom: PAS * 2 }}>
            <Etiquette texte="Aller plus loin" />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2 }}>
              {([
                /* 01/12/2026 : le rappel de l'élection (V37) a quitté l'accueil ; le lien le garde, dans la même règle
                   (lib/elections.ts : seulement dans les 180 jours, dates sourcées). */
                { t: rappel && rappel.election.type === "presidentielle" ? `Présidentielle 2027 · ${rappel.jours === 0 ? "aujourd'hui" : rappel.jours === 1 ? "dans 1 jour" : `dans ${rappel.jours} jours`}` : "Présidentielle 2027", i: "flag-outline", o: () => router.push("/presidentielle-2027") },
                /* 09/12/2026 (porteur) : le Repère du jour a quitté le haut de l'accueil ; il reste ici, à un geste. */
                { t: "Le Parlement", i: "business-outline", o: () => router.push("/scrutins") },
                { t: "Explorer", n: "Explorer les comptes et les décisions", i: "analytics-outline", o: () => router.push("/explorer") },
                { t: "Pour vous", i: "bookmark-outline", o: () => router.push("/pour-vous") },
                { t: "Élus", i: "people-outline", o: () => router.push("/elus") },
                { t: "Actualités", n: "Voir les actualités", i: "newspaper-outline", o: () => router.push("/actus") },
                { t: "Dictionnaire", n: "Dictionnaire citoyen", i: "book-outline", o: () => router.push("/dictionnaire") },
                { t: LIBELLES.sources, i: "link-outline", o: () => router.push("/sources") },
              ] as { t: string; n?: string; i: keyof typeof Ionicons.glyphMap; o: () => void }[]).map(x => (
                /* Le nom accessible (n) peut être plus complet que le texte court ; il le contient toujours (WCAG 2.5.3). */
                /* 01/12/2026 : des liens compacts (44 px) au lieu de tuiles de 92 px : la même liste, trois fois moins haute. */
                <Pression key={x.t} onPress={x.o} etiquette={x.n || x.t}
                  style={{ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, paddingHorizontal: PAS * 3, borderRadius: RAYON.pastille, backgroundColor: couleurs.carte }}>
                  <Ionicons name={x.i} size={18} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
                  <Text style={[TYPO.note, { fontFamily: POLICE.texteMoyen, color: couleurs.encre }]}>{x.t}</Text>
                </Pression>
              ))}
            </View>
            {choix ? <SiteMairie insee={choix.insee} /> : null}
          </View>

          {/* 01/12/2026 (méga-bench UX, UX-03 ; porteur) : « et ne compare jamais deux communes » retiré. Finances montre la
              médiane d'Île-de-France, comparaison factuelle annoncée comme calcul (ADR 0002) : la phrase était fausse. */}
          <Text style={TYPO.note}>Repère ne classe ni ne note personne.</Text>
          <SignalerErreur contexte={`la fiche ${de(nom)}`} donnee={`Fiche commune : ${nom}`} />
        </Page>
      );
    }} />
  );
}
