/* « QUI DÉCIDE POUR … ? » — UNE QUESTION, UN ECRAN (refonte du 30/09/2026).
 *
 * Une seule metaphore visuelle : une chaine, de chez vous a l'Assemblee, dans
 * les cinq couleurs d'echelon. A chaque maillon : qui (tel que le Repertoire
 * national des elus l'ecrit), et surtout ce que ce niveau DECIDE dans la vie
 * du lecteur (COMPETENCES, @repere/core — les memes phrases que le site).
 * Un niveau sans personne nommee par la source garde sa place et le dit.
 * L'ordre est un ordre de distance, pas d'importance : c'est ecrit. */
import { RepliTelephone, Volet } from "../../ui/volet";
import { useRef, useState, type ComponentRef } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useBureau } from "../../lib/bureau";
import { Colonnes, EcranBureau, Panneau } from "../../ui/bureau/panneaux";
import { chaineDecision, de, dateFr, listeFr, MAIRE_ABSENT, modeElectionInterco, nomPropre, ordinal, phraseAdjoints, population, RNE_URL, LIBELLES, SOURCE_FLECHAGE } from "@repere/core";
import { sansConseilDepartemental } from "@repere/core";
import { Definitions, LienSortant, Segments } from "../../lib/composants";
import { REGION_PAS_ARRIVEE } from "../../lib/absences";
import { srcElus } from "../../lib/sources";
import { ACCENTS, CIBLE, couleurs, PAS, POLICE, RAYON, TYPO, type Echelon } from "../../lib/theme";
import { estMetropoleGrandParis } from "@repere/core";
import { SUJETS, trouverSujet, type Sujet, type Vers } from "../../lib/qui-decide-sujets";
import { LienFleche } from "../../ui/liens-premium";
import { EnClair } from "../../ui/stitch";
import { deputeParNom, groupeDe, useGroupes } from "../../lib/groupes";
import { AvecDonnees, Page, Question } from "../../ui/page";
import { PastilleSource } from "../../ui/source";
import { CarteElu, Chaine, type Niveau } from "../../ui/visuels";
import { CerclesPouvoirs } from "../../ui/cercles-pouvoirs";
/* La phrase de chaque cercle (porteur, 08/12/2026 : « ne les invente pas ») : la table relue le 04/11/2026 sur la DGCL,
   recopiée telle quelle depuis le projet (coeur-produit/echelons-definitions.json). */
import DEFINITIONS from "../../lib/echelons-definitions.json";
/* Temporalité (29/12/2026) : la date du tableau de la DGCL et celle de la relecture, écrites dans la note du fichier, sont dites à l'écran. */
const DATE_SOURCES_ECHELONS = "Tableau de la DGCL actualisé en juillet 2025, relu par Repère le 4 novembre 2026.";
import { Details } from "../../ui/details";
import { prefetDeRegion } from "../../lib/prefet";
import { useSelection } from "../../lib/selection";
import { mandatsTerminesListes } from "../../lib/mandats-termines";
import { useDecoupage } from "../../lib/decoupage";
import { nommerEpt } from "../../lib/intercos";
import { CompetencesInterco } from "../../ui/interco-competences";
import { SignalerErreur } from "../../ui/contact";
import { QuizDePage } from "../../ui/quiz-de-page";
import { ChoixCirconscription } from "../../ui/choix-circonscription";
import { enfonce, useMouvementReduit } from "../../ui/mouvement";
import { defilerVers } from "../../ui/defiler";
import { useMeta } from "../../lib/meta";
import { ouvrirLien } from "../../lib/ouvrir-lien";
import { useTheme } from "../../lib/themeChoix";
import { MARQUE_DEFILEMENT } from "../../lib/defilement-ios";

/* L'AIGUILLEUR EN UN GESTE (maquette Stitch, 09/11/2026) : un sujet de la vie courante ouvre le niveau qui en décide
   (lib/qui-decide-sujets.ts, une source par réponse). `?sujet=college` ouvre directement la réponse. */
const VERS: Record<Vers, { icone: "wallet-outline" | "document-text-outline" | "business-outline"; texte: (nom: string) => string; aller: () => void }> = {
  budget: { icone: "wallet-outline", texte: nom => `Le budget ${de(nom)}`, aller: () => router.push({ pathname: "/finances", params: { detail: "1" } }) },
  deliberations: { icone: "document-text-outline", texte: nom => `Les délibérations ${de(nom)}`, aller: () => router.push("/deliberations") },
  votes: { icone: "business-outline", texte: () => "Les votes de l'Assemblée nationale", aller: () => router.push("/scrutins") },
};
function ReponseSujet({ x, mgp, dep, nom, ept }: { x: Sujet; mgp: boolean; dep: string; nom: string; ept?: { nom: string } | null }) {
  const src = x.source(mgp, dep), v = x.vers ? VERS[x.vers] : null;
  return (
    <View testID="reponse-sujet" style={{ gap: PAS }}>
      <EnClair texte={nommerEpt(x.reponse(mgp, dep), ept)} />
      <LienSortant url={src.url} texte={`Source : ${src.producteur}`} />
      {v ? <LienFleche testID="sujet-vers" icone={v.icone} texte={v.texte(nom)} onPress={v.aller} /> : null}
    </View>
  );
}

/* 28/12/2026 (porteur) : l'annuaire et les deux chambres à un geste de « Qui décide ». Des pastilles qui passent à la ligne, jamais coupées. */
const ACCES: { cle: string; texte: string; etiquette: string; aller: () => void }[] = [
  { cle: "elus", texte: "Tous les élus", etiquette: "Tous les élus : l'annuaire", aller: () => router.push("/elus") },
  { cle: "an", texte: "Assemblée", etiquette: "Assemblée nationale : les votes", aller: () => router.push({ pathname: "/scrutins", params: { chambre: "an" } }) },
  { cle: "senat", texte: "Sénat", etiquette: "Sénat : les votes", aller: () => router.push({ pathname: "/scrutins", params: { chambre: "senat" } }) },
];
function AccesElus({ centre = false }: { centre?: boolean }) {
  return (
    <View testID="acces-elus-parlement" style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2, justifyContent: centre ? "center" : "flex-start" }}>
      {ACCES.map(a => (
        <Pressable key={a.cle} testID={`acces-${a.cle}`} onPress={a.aller} accessibilityRole="link" accessibilityLabel={a.etiquette}
          style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", paddingHorizontal: PAS * 3, borderRadius: RAYON.pastille, borderWidth: 1,
            borderColor: couleurs.trait, backgroundColor: couleurs.carte, ...enfonce(pressed) })}>
          <Text style={[TYPO.note, { color: couleurs.encre, fontFamily: POLICE.texteMoyen }]}>{a.texte} ›</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function QuiDecide() {
  /* P0 du 09/12/2026 : l'écran s'abonne au thème ; sans cela, la bascule clair / sombre ne le redessinait pas. */
  useTheme();
  const { choix } = useSelection();
  useMeta(choix && `Qui décide quoi pour ${choix.nom} : maire, conseil municipal, intercommunalité, département, région et député, avec leurs sources.`);
  const groupes = useGroupes();
  /* Accordéon : seul l'échelon le plus proche est ouvert au départ (maquette Stitch). */
  /* 02/12/2026 (refonte) : le niveau touché dans la légende des cercles ; null = tous. */
  /* Refonte desktop (03/12/2026) : le cercle touché dans le cockpit arrive en paramètre (« ?niveau=dept »). */
  const params = useLocalSearchParams<{ niveau?: string; sujet?: string }>();
  const [sujet, setSujet] = useState<string | null>(trouverSujet(params.sujet)?.cle ?? null);
  const [ouverts, setOuverts] = useState<Set<Echelon>>(() => new Set<Echelon>([trouverSujet(params.sujet)?.echelon ?? "ville"]));
  const NIVEAUX_CONNUS: Echelon[] = ["ville", "agglo", "dept", "region", "france"];
  const [niveauVu, setNiveauVu] = useState<Echelon | null>(NIVEAUX_CONNUS.includes(params.niveau as Echelon) ? params.niveau as Echelon : null);
  const { bureau } = useBureau();
  const ancre = useRef<ComponentRef<typeof View>>(null);
  const reduit = useMouvementReduit();
  /* V10.1 P1-3 (porteur, 15/12/2026) : sur téléphone, un accordéon : ouvrir un niveau replie les autres. */
  const basculer = (e: Echelon) => setOuverts(o => (o.has(e) ? new Set<Echelon>() : new Set<Echelon>([e])));
  /* V59 (bloc 1.1) : le nom de l'intercommunalité vient du découpage officiel quand la fiche ne le porte pas. */
  const decoupage = useDecoupage(choix ? choix.insee : null);
  return (
    <AvecDonnees rendu={r => {
      const { d } = r;
      const f = d.fiche;
      const brut = chaineDecision({ fiche: f, paquet: r.paquet, index: r.index, deputes: r.deputes, elusRegion: r.elusRegion, dep: d.dep }) as (Niveau & { delegues?: number; autresCircos?: number; personnes?: { nom: string; circo: number }[] })[];
      const niveaux: Niveau[] = brut.map(n => {
        if (n.echelon === "ville") {
          return { ...n, photo: n.personne && choix ? { dep: d.dep, cle: "M" + choix.insee } : null, pied: n.personne
            ? <RepliTelephone titre="Le conseil municipal">
                <Text style={TYPO.note}><Segments s={phraseAdjoints(f.adjoints, nomPropre(f.maire.nom))} /></Text>
                <Definitions s={phraseAdjoints(f.adjoints, nomPropre(f.maire.nom))} />
              </RepliTelephone>
            : <Text style={TYPO.note}>{MAIRE_ABSENT.titre} {MAIRE_ABSENT.corps}</Text> };
        }
        if (n.echelon === "agglo" && !(f.agglo && f.agglo.nom) && decoupage && decoupage.epci) {
          /* V59 : la fiche ne porte pas de nom d'intercommunalité. Le nom vient du découpage officiel, avec sa
             source et sa date. Le RNE n'a pas listé de délégué : la note existante le dit déjà. */
          return { ...n, institution: decoupage.epci.nom, pied: (
            <View style={{ gap: PAS }}>
              <Text style={TYPO.note}>Nom : découpage administratif officiel (Etalab, paquet 6.0.0, publié le 09/03/2026).</Text>
              <LienSortant url="https://github.com/etalab/decoupage-administratif" texte="Source : Etalab, découpage administratif" />
              <Definitions s={[{ t: "intercommunalité", mot: "intercommunalité" }]} />
              <CompetencesInterco codes={[decoupage?.ept?.code, decoupage?.epci?.code]} />
            </View>
          ), note: "La source ne liste pas l'intercommunalité de cette commune. C'est la source qui est incomplète, pas la commune qui n'en a pas." };
        }
        if (n.echelon === "agglo") {
          /* 07/10/2026 : les precisions propres au territoire (Ile-de-France,
             Metropole du Grand Paris) viennent de @repere/core, comme sur le site. */
          const precisions = ((n as { precisions?: string[] }).precisions || []).map(p => nommerEpt(p, decoupage?.ept));
          /* D20, lot L2 : le mot « intercommunalité » se definit sous la carte (bouton, cible 44 px). */
          /* D32 : un mandat termine que le RNE porte encore est dit, date et source a l'appui. */
          /* 01/12/2026 (méga-bench UX, UX-02) : avant, « Vous ne l'élisez pas directement », FAUX dans les communes de
             1 000 habitants et plus (fléchage, loi n° 2013-403). La règle exacte vient de @repere/core, avec sa source ;
             métropole ou établissement territorial : aucune affirmation. Population : celle publiée avec les comptes. */
          const comptes = (f as { comptes?: Record<string, number[]> }).comptes || {};
          const dernier = Object.keys(comptes).sort().pop();
          const election = modeElectionInterco({ interco: f.agglo && f.agglo.nom, population: dernier ? population(comptes[dernier]) : null });
          const termines = choix ? mandatsTerminesListes(choix.insee, (f as { agglo?: { delegues?: { nom?: string }[] } }).agglo?.delegues) : [];
          return { ...n, pied: (
            <View style={{ gap: PAS }}>
              {termines.map(m => (
                <View key={m.nom} style={{ gap: PAS }}>
                  <Text style={TYPO.note}>Mandat terminé le {dateFr(m.fin)}{m.motif ? ` (${m.motif})` : ""} : {m.nomAffiche}, {m.fonction.toLowerCase()}. Le Répertoire national des élus le compte encore dans ce nombre.</Text>
                  <LienSortant url={m.source} texte={`Source : ${m.sourceNom}`} />
                </View>
              ))}
              {election ? <LienSortant url={SOURCE_FLECHAGE.url} texte={SOURCE_FLECHAGE.texte} /> : null}
              <Definitions s={[{ t: "intercommunalité", mot: "intercommunalité" }]} />
              <CompetencesInterco codes={[decoupage?.ept?.code, decoupage?.epci?.code]} />
            </View>
          ), note: [n.delegues === null
            ? "La source ne liste pas l'intercommunalité de cette commune. C'est la source qui est incomplète, pas la commune qui n'en a pas."
            : n.delegues
            ? `Le Répertoire national des élus y liste ${n.delegues} élu${n.delegues > 1 ? "s" : ""} ${de(d.nomCommune)}.${election ? ` ${election}` : ""}`
            : "Le Répertoire national des élus ne porte pas de délégué pour cette commune à son intercommunalité.", ...precisions].join(" ") };
        }
        if (n.echelon === "region" && !n.personne) {
          return { ...n, note: r.regionLue ? "Le Répertoire national des élus ne porte pas de président pour cette région." : REGION_PAS_ARRIVEE };
        }
        if (n.echelon === "dept" && !n.personne) {
          /* 08/10/2026 : certains territoires n'ont REELLEMENT pas de conseil departemental */
          const sans = sansConseilDepartemental(d.dep);
          /* D20, lot L2 : « conseil départemental » se definit sous la carte. */
          return { ...n, pied: <Definitions s={[{ t: "conseil départemental", mot: "conseil départemental" }]} />, note: sans ? `${sans.titre} ${sans.corps}` : "Le Répertoire national des élus ne porte pas de conseil départemental pour ce territoire." };
        }
        if (n.echelon === "france") {
          /* Commune partagée : aucun député n'est désigné (invariant 3). On liste ceux
             que le fichier des députés porte, sans en choisir un. */
          const liste = n.personnes || [];
          /* Le groupe du député, pour que son avatar soit celui de sa fiche (ui/avatar). */
          const dp = n.personne ? deputeParNom(r.deputes, n.personne.nom) : null;
          const partagee = !!n.autresCircos;
          return { ...n, groupe: dp ? groupeDe(dp.ref, groupes) : null, photo: dp && dp.ref ? { dep: dp.dep, cle: dp.ref } : null,
            /* Retour iPhone (11/11/2026) : plusieurs circonscriptions → plus de mur de 18 noms. Le nombre dans
               l'étiquette, un sélecteur dessous ; la liste complète reste dans les données. */
            lieu: partagee ? `${liste.length} circonscriptions` : n.lieu,
            note: partagee ? `${d.nomCommune} est partagée entre plusieurs circonscriptions. Repère ne peut pas dire lequel de ces députés est le vôtre sans votre adresse, que Repère ne demande pas.` : undefined,
            pied: partagee ? <ChoixCirconscription personnes={liste}
                ouvrirFiche={p => router.push({ pathname: "/elu", params: { nom: p.nom, role: p.fonction || "Député(e)", echelon: "france", niveau: n.niveau, institution: n.institution, lieu: `${ordinal(p.circo)} circonscription` } })} />
              : n.personne && r.votesLus ? (
              /* Le vote affiche est le plus recent depuis le 07/10/2026 (ordreDesFaits,
                 @repere/core : date, puis numero de scrutin). On dit quand meme sa
                 date : « dernier » ne dirait pas de quand il date. */
              <Pressable onPress={() => router.push("/vote")} accessibilityRole="button"
                accessibilityLabel={d.dernierVote ? `Voir son vote du ${dateFr(d.dernierVote.sc.d)}` : "Voir ses votes"}
                style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
                <Text style={[TYPO.corps, { color: couleurs.lien, fontWeight: "600" }]}>{d.dernierVote ? `Voir son vote du ${dateFr(d.dernierVote.sc.d)}` : "Voir ses votes"} ›</Text>
              </Pressable>
            ) : undefined };
        }
        /* 28/12/2026 (porteur) : le budget de ce niveau, au pied de sa carte. */
        if (n.echelon === "dept" || n.echelon === "region") {
          const niveau = n.echelon;
          return { ...n, pied: <LienFleche testID={`budget-${niveau}`} icone="wallet-outline" texte={niveau === "dept" ? "Budget du département" : "Budget de la région"} onPress={() => router.push({ pathname: "/budget-territoire", params: { niveau } })} /> };
        }
        return n;
      });
      const visibles = niveaux;
      const prefet = prefetDeRegion(d.dep);
      /* Le préfet de région : la même carte, avec sa source, sur téléphone et sur ordinateur. */
      const blocPrefet = prefet ? (
            <View style={{ gap: PAS * 2 }}>
              <Text style={TYPO.etiquette}>L'État · Préfet de région</Text>
              <CarteElu nom={prefet.nom} role="Préfet de région" echelon="france"
                libelle={`Voir la fiche ${de(prefet.nom)}, préfet de la région`}
                surPress={() => router.push({ pathname: "/elu", params: { nom: prefet.nom, role: prefet.titre, echelon: "", niveau: "L'État", institution: "Préfecture de région", lieu: "Île-de-France" } })} />
              {/* 14/11/2026 (porteur) : la précision reste écrite (elle évite une lecture fausse) mais discrète : petite, grise. */}
              <Text style={[TYPO.micro, { color: couleurs.sourd }]}>Ce n'est pas le préfet de votre département : leur liste n'est pas encore publiée ici.</Text>
              <Details titre="Source et contrôle">
                <View style={{ gap: PAS }}>
                  <Text style={TYPO.note}>{prefet.titre}. Source : page de la préfecture de région. Dernier contrôle réussi du titre de la page : {prefet.titreControleLe}. La date de nomination n'est pas contrôlée.</Text>
                  <Pressable onPress={() => ouvrirLien(prefet.url)} accessibilityRole="link"
                    accessibilityLabel="Voir la page de la préfecture de région (site officiel)"
                    style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
                    <Text style={[TYPO.corps, { color: couleurs.lien, fontWeight: "600" }]}>Page de la préfecture de région ↗</Text>
                  </Pressable>
                </View>
              </Details>
            </View>
          ) : null;
      /* Sur téléphone (porteur, 15/12/2026, 23 h 48) : le préfet sur une ligne, nom et titre, qui ouvre sa fiche ; la
         précision et la source restent, la carte d'élu (photo, initiales) disparaît. Ordinateur inchangé (blocPrefet). */
      const blocPrefetCourt = prefet ? (
            <Volet titre="L'État : préfet de région" sous={`${prefet.nom}. Ce n'est pas le préfet de votre département.`}>
              <Pressable onPress={() => router.push({ pathname: "/elu", params: { nom: prefet.nom, role: prefet.titre, echelon: "", niveau: "L'État", institution: "Préfecture de région", lieu: "Île-de-France" } })}
                accessibilityRole="link" accessibilityLabel={`Voir la fiche ${de(prefet.nom)}, préfet de la région`}
                style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, ...enfonce(pressed) })}>
                <Text style={[TYPO.corps, { flex: 1 }]}>
                  <Text style={{ fontFamily: POLICE.texteGras }}>{prefet.nom}</Text>{" · "}<Text>Préfet de région</Text>
                </Text>
                <Ionicons name="chevron-forward" size={18} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
              </Pressable>
              <Text style={[TYPO.micro, { color: couleurs.sourd }]}>La liste des préfets de département n'est pas encore publiée ici.</Text>
              <Details titre="Source et contrôle">
                <View style={{ gap: PAS }}>
                  <Text style={TYPO.note}>{prefet.titre}. Source : page de la préfecture de région. Dernier contrôle réussi du titre de la page : {prefet.titreControleLe}. La date de nomination n'est pas contrôlée.</Text>
                  <Pressable onPress={() => ouvrirLien(prefet.url)} accessibilityRole="link"
                    accessibilityLabel="Voir la page de la préfecture de région (site officiel)"
                    style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
                    <Text style={[TYPO.corps, { color: couleurs.lien, fontWeight: "600" }]}>Page de la préfecture de région ↗</Text>
                  </Pressable>
                </View>
              </Details>
            </Volet>
          ) : null;
      /* QUI DÉCIDE SUR ORDINATEUR (refonte desktop, porteur, 03/12/2026, décisions 9 et 10) : les cercles et les sujets à
         gauche ; à droite, le détail d'UN niveau (la commune par défaut), ouvert, sans défilement de la page. */
      if (bureau) {
        const sujetChoisi = SUJETS.find(y => y.cle === sujet);
        const vu: Echelon = niveauVu ?? (sujetChoisi ? sujetChoisi.echelon : "ville");
        const mgp = estMetropoleGrandParis(f && f.agglo);
        return (
          <EcranBureau testID="page-qui-decide">
            <Stack.Screen options={{ title: LIBELLES.qui }} />
            <Colonnes parts={[5, 5]} testID="colonnes-qui-decide">
              <Panneau nu testID="panneau-cercles">
                <Question question={`Qui décide pour ${d.nomCommune} ?`}
                  sous="Du plus proche de chez vous au plus lointain. Ce n'est pas un ordre d'importance : c'est un ordre de distance." />
                <AccesElus centre />
                <CerclesPouvoirs echelle={1.35 /* 28/12/2026 : 1,5 avant la ligne des accès ; les sujets restent dans le premier écran */} niveaux={visibles} actif={vu} choisir={e => { setSujet(null); setNiveauVu(e); }} />
                <Text style={[TYPO.etiquette, { textAlign: "center" }]}>Ou par sujet</Text>
                <View role="group" style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: PAS * 2 }} accessibilityLabel="Qui s'occupe de quoi : choisissez un sujet">
                  {SUJETS.map(x => {
                    const on = sujet === x.cle;
                    return (
                      <Pressable key={x.cle} onPress={() => { setNiveauVu(null); setSujet(on ? null : x.cle); }}
                        accessibilityRole="button" accessibilityState={{ selected: on }} aria-pressed={on} accessibilityLabel={`${x.texte} : qui s'en occupe ?`}
                        style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, paddingHorizontal: PAS * 4,
                          borderRadius: RAYON.pastille, borderWidth: 1, borderColor: on ? ACCENTS.autorite : couleurs.trait,
                          backgroundColor: on ? ACCENTS.autorite : couleurs.carte, ...enfonce(pressed) })}>
                        <Ionicons name={x.icone as keyof typeof Ionicons.glyphMap} size={18} color={on ? ACCENTS.surAutorite : ACCENTS.autorite} accessible={false} importantForAccessibility="no" />
                        <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras, color: on ? ACCENTS.surAutorite : couleurs.encre }]}>{x.texte}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </Panneau>
              <Panneau testID="panneau-detail-niveau">
                {!sujetChoisi && (DEFINITIONS as Record<string, { definition: string; source: string } | string>)[vu] ? (() => {
                  const def = (DEFINITIONS as unknown as Record<Echelon, { definition: string; source: string }>)[vu];
                  return (
                    <View testID="definition-niveau" style={{ gap: PAS }}>
                      <Text style={TYPO.corps}>{def.definition}</Text>
                      <Text style={TYPO.micro}>Source : {def.source}. {DATE_SOURCES_ECHELONS}</Text>
                    </View>
                  );
                })() : null}
                {sujetChoisi ? <ReponseSujet x={sujetChoisi} mgp={mgp} dep={d.dep} nom={d.nomCommune} ept={decoupage?.ept} /> : null}
                <Chaine niveaux={visibles.filter(n => n.echelon === vu)} ouverts={new Set<Echelon>([vu])} basculer={() => {}} surNom={n => router.push({ pathname: "/elu", params: {
                  nom: n.personne ? n.personne.nom : "", role: n.personne ? n.personne.role : "", echelon: n.echelon,
                  niveau: n.niveau, institution: n.institution, lieu: n.lieu || "" } })} />
                <PastilleSource source={srcElus(r.srcElus ? { ...r.srcElus, url: r.srcElus.url || RNE_URL } : null)} />
                {vu === "region" ? blocPrefet : null}
              </Panneau>
            </Colonnes>
          </EcranBureau>
        );
      }
      return (
        <Page>
          <Stack.Screen options={{ title: LIBELLES.qui }} />
          {/* 12/11/2026 (audit des doublons) : plus d'étiquette « Qui décide », déjà le titre de l'écran et la question. */}
          <Question question={`Qui décide pour ${d.nomCommune} ?`}
            sous="Du plus proche de chez vous au plus lointain. Aucun niveau ne commande aux autres." />
          {/* 31/12/2026 (porteur, capture iPhone) : les pastilles « Tous les élus / Assemblée / Sénat » retirées du téléphone. L'annuaire
              et les votes restent dans l'onglet Parlement, la recherche et chaque fiche. L'ordinateur les garde (non demandé). */}
          {/* 23/12/2026 (porteur, ADR 0030) : le grand dessin des cercles (400 px, peu cliquable, cinq couleurs) laisse la place à la
              liste, où chaque niveau porte ses anneaux en petit et s'ouvre sur toute sa largeur. */}
          <Text style={TYPO.etiquette}>Qui s'occupe de…</Text>
          {/* Bench du 08/12/2026 : « Transports » était coupé au bord droit ; les sujets passent à la ligne, centrés. */}
          {/* 09/12/2026 (porteur, « moins de scroll ») : les sujets aussi sur une seule ligne qu'on fait glisser. */}
          <ScrollView {...MARQUE_DEFILEMENT} horizontal testID="sujets-qui-decide" role="group" showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0, marginHorizontal: -PAS * 4 }} contentContainerStyle={{ gap: PAS * 2, paddingHorizontal: PAS * 4 }}
            accessibilityLabel="Qui s'occupe de quoi : choisissez un sujet">
            {SUJETS.map(x => {
              const on = sujet === x.cle;
              return (
                <Pressable key={x.cle} onPress={() => { setNiveauVu(null); setSujet(on ? null : x.cle); if (!on) { setOuverts(new Set([x.echelon] as Echelon[])); defilerVers(ancre, reduit); } }}
                  accessibilityRole="button" accessibilityState={{ selected: on }} aria-pressed={on} accessibilityLabel={`${x.texte} : qui s'en occupe ?`}
                  style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, paddingHorizontal: PAS * 4,
                    borderRadius: RAYON.pastille, borderWidth: 1, borderColor: on ? ACCENTS.autorite : couleurs.trait,
                    backgroundColor: on ? ACCENTS.autorite : couleurs.carte, ...enfonce(pressed) })}>
                  <Ionicons name={x.icone as keyof typeof Ionicons.glyphMap} size={18} color={on ? ACCENTS.surAutorite : ACCENTS.autorite} accessible={false} importantForAccessibility="no" />
                  <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras, color: on ? ACCENTS.surAutorite : couleurs.encre }]}>{x.texte}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
          {/* 02/12/2026 (porteur) : l'ancre du défilement. Un niveau ou un sujet choisi amène ici, en douceur. */}
          <View ref={ancre} testID="ancre-niveaux" style={{ gap: PAS * 3 }}>
          {(() => {
            const x = SUJETS.find(y => y.cle === sujet);
            if (!x) return null;
            return <ReponseSujet x={x} mgp={estMetropoleGrandParis(f && f.agglo)} dep={d.dep} nom={d.nomCommune} ept={decoupage?.ept} />;
          })()}
          {/* Refonte (porteur, 09/11/2026) : un sujet choisi filtre la frise sur son niveau ; le toucher
              à nouveau montre de nouveau tous les niveaux. */}
          {sujet ? (
            <Pressable onPress={() => { setSujet(null); setNiveauVu(null); }} accessibilityRole="button" accessibilityLabel="Montrer tous les niveaux"
              style={({ pressed }) => ({ minHeight: CIBLE, alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: PAS * 2, ...enfonce(pressed) })}>
              <Ionicons name="close-circle-outline" size={16} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
              <Text style={[TYPO.note, { color: couleurs.encre }]}>Montrer tous les niveaux</Text>
            </Pressable>
          ) : null}
          {/* V10.1 P1-3 : un cercle choisi déplie son niveau et replie les autres, qui restent dans la liste (accordéon). */}
          <Chaine niveaux={sujet ? visibles.filter(n => n.echelon === (SUJETS.find(y => y.cle === sujet) as Sujet).echelon) : visibles} ouverts={ouverts} basculer={basculer} repliCourt surNom={n => router.push({ pathname: "/elu", params: {
            nom: n.personne ? n.personne.nom : "", role: n.personne ? n.personne.role : "", echelon: n.echelon,
            niveau: n.niveau, institution: n.institution, lieu: n.lieu || "" } })} />
          </View>
          {/* 26/12/2026 : le corps passe à 17 px ; la pastille reprend le blanc de sa zone tactile, la page reste sous 1 950 px. */}
          <View style={{ marginTop: -PAS * 3 }}><PastilleSource source={srcElus(r.srcElus ? { ...r.srcElus, url: r.srcElus.url || RNE_URL } : null)} /></View>
          {/* 12/11/2026 (porteur) : le préfet est une carte comme les autres élus ; la source et le contrôle
              sont repliés derrière une icône, plus de pavé de texte. La précision « pas le préfet de votre
              département » reste visible : elle empêche une lecture fausse. */}
          {blocPrefetCourt}
          {/* 27/12/2026 : la ligne reprend le blanc de sa zone tactile ; la page reste sous 1 750 px. */}
          <View style={{ marginVertical: -PAS }}><QuizDePage page="qui-decide" /></View>
          <SignalerErreur contexte={`qui décide pour ${d.nomCommune}`} donnee={`Qui décide : ${d.nomCommune}`} />
        </Page>
      );
    }} />
  );
}
