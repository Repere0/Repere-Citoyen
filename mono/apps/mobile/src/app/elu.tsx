/* « FICHE D'UN ÉLU » — le canevas Fiche, en donnees reelles (13/10/2026).
 * Refonte du 30/10/2026 (sprint v10, bloc C) : la synthese d'abord.
 *
 * Ouvert par le nom de la personne, depuis la chaine « Qui décide ». Chaque nom
 * de la chaine ouvre cette fiche : c'est la regle du porteur (13/10/2026).
 *
 * L'ORDRE DE LA FICHE : identite et groupe ; pour un depute, ses trois votes
 * publies les plus recents, chacun avec « Comprendre ce vote » ; le lien vers tous
 * ses votes publies ; sa fonction et ce que ce niveau decide ; son parcours ; les
 * sources ; en pied, la mention du parti et un partage discret.
 *
 * CE QUI EST AFFICHE, ET CE QUI NE L'EST PAS.
 *   - Le nom, le role et l'institution : ce que la source du niveau donne.
 *   - Le parti : « non publié par la source » tant que la source ne le donne pas,
 *     en petit, en pied de fiche. Repère ne le devine jamais.
 *   - Les votes : ceux de cet elu (filtre sur son nom), parmi les scrutins publies.
 *     Positions dites en mots, avec un signe de la couleur du sens du vote (D24,
 *     ADR 0003 : vert pour, rouge contre, gris abstention ; un fait, pas un jugement).
 *   - « Comprendre ce vote » : le resultat publie, et le resume de la redaction
 *     Repere s'il existe (evenements.json, chaque resume porte sa source
 *     officielle). Sinon, le titre seul et le lien vers le scrutin officiel.
 *   - « Ce qu'il défend » : absent. Les scrutins publies ne portent ni theme ni
 *     dossier : rien a compter sans inventer (BLOCAGES.md, section 15).
 *   - Patrimoine, presence ou absence aux seances : jamais (invariant 8). */
import { BadgeGroupe } from "../ui/badge-groupe";
import { GROUPE_INCONNU, deputeParNom, groupeDe, useGroupes } from "../lib/groupes";
import { useEffect, useState } from "react";
import { Animated, Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { chaineDecision, dateFr, debutDeMandat, legislaturesDepute, niveauDuDepute, LIBELLES, memeNom, nomPropre } from "@repere/core";
import { Carte, Vide } from "../lib/composants";
import { srcElus } from "../lib/sources";
import { couleurs, CIBLE, PAS, TYPO, type Echelon } from "../lib/theme";
import { ContacterElu, SignalerErreur } from "../ui/contact";
import { Details } from "../ui/details";
import { FilAriane } from "../ui/fil-ariane";
import { VotesDepute } from "../ui/votes-depute";
import { VoirAussi } from "../ui/voir-aussi";
import { DeuxColonnes, SectionFiche, SectionsFiche, SousNav } from "../ui/sous-nav";
import { niveauTitre } from "../ui/titre";
import { QuestionsDepute } from "../ui/questions-depute";
import { RapportsDepute } from "../ui/rapports-depute";
import { ModaleExhaustif } from "../ui/modale-exhaustif";
import { AvecDonnees, Page, Question } from "../ui/page";
import { PastilleSource } from "../ui/source";
import { LigneHatvp } from "../ui/hatvp";
import { DateDonnee } from "../ui/fraicheur";
import { useApparition } from "../ui/mouvement";
import { AvatarElu, CreditPhoto } from "../ui/avatar";
import { usePhotoElu } from "../lib/photos";
import { useSelection } from "../lib/selection";
import { chargerDeputes } from "../lib/donnees";
import { ouvrirDepute } from "../lib/fiche-depute";
import { enfonce } from "../ui/mouvement";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { de } from "@repere/core";
import { useTheme } from "../lib/themeChoix";

type Params = { nom?: string; role?: string; echelon?: string; niveau?: string; institution?: string; lieu?: string };

const PARTI_NON_PUBLIE = "Parti : non publié par la source. Repère ne le déduit pas.";


/* La photo libre si elle existe (D27), sinon les initiales ; et son credit, dessous. */
function PhotoOuInitiales({ nom, dep, cle, groupe, echelon, qualite }: { qualite: string; nom: string; dep: string; cle: string | null; groupe: string; echelon: Echelon | null }) {
  /* 09/11/2026 : l'avatar unique (ui/avatar), le même que dans les listes. */
  return <AvatarElu nom={nom} taille={64} dep={dep} cle={cle} groupe={groupe} echelon={echelon} portrait={["Portrait " + de(nom), qualite].filter(Boolean).join(", ")} />;
}
function CreditDe({ dep, cle }: { dep: string; cle: string | null }) {
  const photo = usePhotoElu(dep, cle);
  return photo ? <CreditPhoto photo={photo} /> : null;
}

export default function Elu() {
  /* P0 du 09/12/2026 : l'écran s'abonne au thème ; sans cela, la bascule clair / sombre ne le redessinait pas. */
  useTheme();
  const p = useLocalSearchParams<Params>();
  const nom = p.nom || "Élu";
  /* 01/12/2026 (porteur) : le nom AFFICHÉ en casse d'usage ; `nom` reste la clé de recherche (memeNom, deputeParNom). */
  const nomVu = nomPropre(nom);
  /* Un échelon inconnu dans l'adresse (lien recopié à la main) faisait planter la fiche : il est ignoré. */
  const echelon = p.echelon && ["ville", "agglo", "dept", "region", "france"].includes(p.echelon) ? p.echelon : "";
  const apparition = useApparition(0);
  const { choix, restauration } = useSelection();
  /* 25/12/2026 (QA de la production) : un lien vers la fiche d'un député, ouvert sans commune choisie, tombait sur « Aucune commune
     n'est choisie ». Il ouvre maintenant la fiche de l'annuaire, qui n'en dépend pas : la règle déjà suivie par les listes. */
  const sansCommune = !choix && restauration === "aucune" && echelon === "france";
  useEffect(() => {
    if (!sansCommune) return;
    let vivant = true;
    chargerDeputes().then(r => {
      const f = r.donnees as { deputes: Record<string, unknown>; source: { producteur: string; licence: string; url?: string; releve_le: string } } | null, d = f ? deputeParNom(f as never, nom) : null;
      if (vivant && f && d?.ref) router.replace(ouvrirDepute({ ref: d.ref, nom, fonction: d.fonction }, d.dep, { source: f.source, genere_le: f.source.releve_le }, false));
    }, () => {});
    return () => { vivant = false; };
  }, [sansCommune, nom]);
  const [tout, setTout] = useState(false);
  /* V62 : la table des groupes, lue une fois ; le rendu ci-dessous la reçoit par fermeture. */
  const groupes = useGroupes();
  /* 28/12/2026 (lien partagé) : une fiche locale se lit avec sa commune, que « Copier le lien » joint et que la barre d'adresse n'a pas. On le dit. */
  if (!choix && restauration === "aucune" && !sansCommune) return (
    <Page sansDate colonnes={false}>
      <Stack.Screen options={{ title: "Fiche" }} />
      <Vide principal icone="location-outline" titre="Cette fiche s'ouvre avec sa commune." corps={`Le lien reçu ne la précise pas. Choisissez ${p.lieu ? "« " + p.lieu + " »" : "la commune"} depuis l'accueil, puis ouvrez « Qui décide ».`}
        action="Choisir une commune" onAction={() => router.replace("/")} />
    </Page>
  );
  return (
    <AvecDonnees rendu={r => {
      const niveaux = chaineDecision({ fiche: r.d.fiche, paquet: r.paquet, index: r.index, deputes: r.deputes, elusRegion: r.elusRegion, dep: r.d.dep });
      const niveau = (niveaux as { echelon: string; decide?: string; personne?: { debut?: string | null } | null }[]).find(n => n.echelon === echelon);
      const decide = niveau?.decide;
      /* Date de debut du mandat : montree seulement avec la date de relevé de sa source (core). */
      const depute = echelon === "france";
      /* 14/11/2026 : pour un député, la date et les législatures sont ceux de CET élu (deputes.json, par son nom), pas ceux
         du député de la commune choisie (core, niveauDuDepute). */
      const niveauDate = depute ? niveauDuDepute(niveau, r.deputes, nom) : niveau;
      const debutMandat = debutDeMandat(niveauDate, r.deputes && r.deputes.source);
      const parcours = niveauDate && niveauDate.echelon === "france" ? legislaturesDepute(niveauDate.personne, r.deputes && r.deputes.source) : { etat: "absent" as const };
      /* La cle de la photo (D27) : l'identifiant de l'Assemblee pour un depute (nom complet
         identique dans deputes.json), « M » + INSEE pour le maire de la commune choisie. */
      const entreeDepute = depute ? deputeParNom(r.deputes, nom) : null;
      const refDepute = entreeDepute?.ref;
      /* 27/12/2026 (porteur, ADR 0046) : la fonction accordée vient du fichier des députés, jamais de l'adresse (un ancien lien dit « Député » pour tous). */
      const role = entreeDepute ? entreeDepute.fonction : p.role;
      const libelleRole = [role, p.lieu].filter(Boolean).join(" · ");
      /* 07/11/2026 : la photo d'un député est rangée par SON département (clé « 94-10 »), pas par
         celui de la commune choisie : une fiche ouverte depuis un groupe la cherchait au mauvais endroit. */
      const depPhoto = entreeDepute ? entreeDepute.dep : r.d.dep;
      const estMaire = echelon === "ville" && !!r.d.fiche && !!r.d.fiche.maire && memeNom(r.d.fiche.maire.nom, nom);
      const clePhoto = refDepute || (estMaire && choix ? "M" + choix.insee : null);
      /* Le groupe du depute, par son identifiant ; « Inconnu » pour un maire ou sans entree dans la table. */
      const groupe = groupeDe(refDepute, groupes);
      const echelonAvatar = (echelon || null) as Echelon | null;
      const releveVotes = r.index?.sources?.scrutins?.releve_le;
      const lienElus = srcElus(r.srcElus ?? null)?.url ?? null;

      return (
        /* Audit 5 s (V15) : sansDate, la ligne DateDonnee de l'ecran dit deja la date et la source. */
        <Page sansDate colonnes={false}>
          <Stack.Screen options={{ title: "Fiche" }} />
          <Animated.View style={{ opacity: apparition, gap: PAS * 4 }}>
            {depute ? <FilAriane chambre="deputes" nom={nomVu} /> : null}
            <SectionsFiche>
            <SectionFiche cle="qui">
            {/* Identite */}
            {/* 26/12/2026 (porteur) : la photo à gauche, tout ce qui identifie à droite, le crédit juste dessous. */}
            <View style={{ gap: PAS }}>
              <View testID="tete-elu" style={{ flexDirection: "row", gap: PAS * 4, alignItems: "flex-start" }}>
                <PhotoOuInitiales qualite={[role, p.lieu].filter(Boolean).join(", ")} nom={nom} dep={depPhoto} cle={clePhoto} groupe={groupe} echelon={echelonAvatar} />
                <View style={{ flex: 1, minWidth: 0, gap: PAS }}>
                  <Text style={TYPO.question} {...niveauTitre(1)}>{nomVu}</Text>
                  <Text style={TYPO.note}>{libelleRole && (p.niveau || "") && !libelleRole.toLowerCase().includes((p.niveau || "").toLowerCase()) ? `${libelleRole} · ${p.niveau}` : libelleRole || p.niveau || LIBELLES.qui}</Text>
                  {/* Groupe : identifie l'élu. Gris « Inconnu » tant que le lien n'est pas publié. */}
                  {depute ? <BadgeGroupe groupe={groupe} /> : null}
                  {debutMandat.etat === "date" ? <Text style={TYPO.note} testID="debut-mandat">En fonction depuis le {dateFr(debutMandat.date)}</Text> : null}
                </View>
              </View>
              <CreditDe dep={depPhoto} cle={clePhoto} />
            </View>
            </SectionFiche>
            <SousNav />
            <DeuxColonnes principal={<>
            <SectionFiche cle="role" gap={PAS * 2}>
            {depute ? <Text style={TYPO.corps} testID="role-depute">{entreeDepute?.fonction ?? "Député(e)"} : participe au vote des lois et au contrôle du Gouvernement.</Text> : null}
            {/* NIVEAU 2 (V28, bloc 5) : la fonction et ce que ce niveau décide. Fermé pour un député
                (ses votes sont au niveau 1) ; ouvert pour les autres fonctions, qui n'ont que cela. */}
            <Details titre="Fonction et mandat" ouvertParDefaut={!depute}>
              <Carte echelon={(echelon || undefined) as Echelon} titre="Fonction" niveau={1}>
                {p.institution ? <Text style={TYPO.corps}>{p.institution}</Text> : null}
                {p.lieu ? <Text style={TYPO.note}>{p.lieu}</Text> : null}
                {debutMandat.etat === "date" ? (
                  <Text style={TYPO.note}>En fonction depuis le {dateFr(debutMandat.date)}. Source : {debutMandat.producteur}, données relevées le {dateFr(debutMandat.releve_le)}.</Text>
                ) : debutMandat.etat === "sans_releve" ? (
                  <Text style={TYPO.note}>Date de début de la fonction : non affichée, la source ne dit pas quand ses données ont été relevées.</Text>
                ) : debutMandat.etat === "non_publie" ? (
                  <Text style={TYPO.note}>Date de début de la fonction : non publiée par la source. Repère ne la devine pas.</Text>
                ) : null}
                {/* Le parcours : affiché seulement quand la donnée existe (règle du 07/11 : pas de ligne d'absence). */}
                {parcours.etat === "compte" ? (
                  <Text style={TYPO.note} testID="parcours-legislatures">
                    A siégé à l'Assemblée nationale au cours {parcours.auMoins ? "d'au moins " : parcours.nombre === 1 ? "d'" : "de "}{parcours.nombre === 1 ? "une législature" : `${parcours.nombre} législatures`}
                    {parcours.auMoins ? " (les données publiées commencent en 1997)" : ""}. Calcul Repère d'après {parcours.producteur}, données relevées le {dateFr(parcours.releve_le)}.
                  </Text>
                ) : null}
              </Carte>
              {decide ? (
                <Carte titre="Ce que ce niveau décide">
                  <Text style={TYPO.corps}>{decide.charAt(0).toUpperCase() + decide.slice(1)}.</Text>
                </Carte>
              ) : null}
            </Details>
            </SectionFiche>
            <SectionFiche cle="activite">
            {/* V13 bloc A : la date de ce qu'affiche la fiche (les votes pour un depute,
               le repertoire des elus sinon), avec la source. */}
            {depute
              ? <DateDonnee quoi="Relevé des votes" date={r.index?.sources?.scrutins?.releve_le} url={r.index?.sources?.scrutins?.url} />
              : <DateDonnee quoi="Répertoire des élus" date={r.index?.sources?.elus?.maj} url={r.index?.sources?.elus?.url} />}


            {/* LA SYNTHESE : ses votes publies les plus recents, par son identifiant (ui/votes-depute.tsx). */}
            {depute ? (
              <VotesDepute nom={nom} />
            ) : (
              <Text style={TYPO.note}>Cette fonction ne vote pas au Parlement. Repère n'affiche donc aucun vote pour elle.</Text>
            )}

            <View>
            {/* 15/12/2026 (porteur, phase 1.1 du V8) : ses questions écrites, par l'identifiant de l'Assemblée. Fermé : l'index
                n'est demandé qu'à l'ouverture. */}
            {depute && refDepute ? (
              <Details titre="Questions écrites au Gouvernement">
                <QuestionsDepute refDepute={refDepute} nom={nomVu} />
              </Details>
            ) : null}

            {depute && refDepute ? (
              <Details titre="Rapports de commission">
                <RapportsDepute refDepute={refDepute} nom={nomVu} />
              </Details>
            ) : null}

            </View>
            </SectionFiche>
            </>} cote={<>
            {/* V30 bloc 4 : signaler une erreur, avec la fiche et son texte pré-remplis. */}
            {/* 07/11/2026 : le contact et le crédit de la photo, en bas. Le crédit reste VISIBLE
                (D27 et licence CC BY-SA : auteur, licence et source affichés) ; le contact passe
                dans l'accordéon. */}
            <VoirAussi suites={depute ? [
              groupe !== GROUPE_INCONNU && { icone: "people-circle-outline", texte: `Les députés du groupe ${groupe}`, aller: () => router.push({ pathname: "/groupe", params: { g: groupe } }) },
              { icone: "people-outline", texte: "Tous les députés", aller: () => router.push({ pathname: "/elus", params: { f: "deputes" } }) },
              { icone: "business-outline", texte: "Les votes de l'Assemblée nationale", aller: () => router.push("/scrutins") },
            ] : [
              estMaire && { icone: "wallet-outline", texte: `Le budget ${de(r.d.nomCommune)}`, aller: () => router.push({ pathname: "/finances", params: { detail: "1" } }) },
              estMaire && { icone: "document-text-outline", texte: `Les délibérations ${de(r.d.nomCommune)}`, aller: () => router.push("/deliberations") },
              { icone: "git-branch-outline", texte: `Qui décide quoi pour ${r.d.nomCommune}`, aller: () => router.push({ pathname: "/qui-decide", params: echelon ? { niveau: echelon } : {} }) },
            ]} />

            <SectionFiche cle="verifier">
            <ModaleExhaustif titre={`Fiche ${de(nomVu)}`} visible={tout} onFermer={() => setTout(false)} sections={[
              { titre: "Comment Repère compte les votes", contenu: depute
                  ? `Repère prend les votes publiés par l'Assemblée nationale où ${nomVu} a une position (pour, contre ou abstention), du plus récent au plus ancien, et affiche d'abord les trois premiers. Les scrutins sans position de ce député ne sont pas comptés.`
                  : "Cette fonction ne vote pas au Parlement : Repère ne compte aucun vote." },
              { titre: "Le relevé des votes", contenu: releveVotes ? `Relevé le ${dateFr(releveVotes)}.` : "La date du relevé n'est pas publiée.", source: "Assemblée nationale" },
              { titre: "Le répertoire des élus", contenu: "Les noms et les fonctions sont écrits comme le Répertoire national des élus les publie.", source: srcElus(r.srcElus ?? null)?.producteur },
              { titre: "Ce que Repère n'affiche pas", contenu: "Le patrimoine des élus, et leur présence ou absence aux séances, ne figurent jamais." },
              { titre: "Lien officiel", contenu: lienElus
                  ? <Pressable onPress={() => ouvrirLien(lienElus)} accessibilityRole="link" accessibilityLabel="Le répertoire des élus, sur le site officiel, ouvre un site externe"
                      style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
                      <Text style={TYPO.corps}>Le répertoire des élus, sur le site officiel (site externe)</Text>
                    </Pressable>
                  : "Aucun lien officiel publié." },
            ]} />

            <LigneHatvp mandat={depute ? "deputes" : null} id={refDepute} />
            <Details titre="D'où viennent ces informations">
              <ContacterElu nom={nom} courriel={(p as { courriel?: string | null }).courriel ?? null} lienSource={lienElus}
                sourceNom="Répertoire national des élus" />
              <PastilleSource source={srcElus(r.srcElus ?? null)} />
            {/* NIVEAU 3 (« Tout voir ») : méthode, dates de relevé, source officielle. */}
            <Pressable onPress={() => setTout(true)} accessibilityRole="button" accessibilityLabel={`Tout voir sur ${nomVu} : méthode, sources, lien officiel`}
              style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start", ...enfonce(pressed) })}>
              <Text style={TYPO.note}>Tout voir : méthode et sources</Text>
            </Pressable>
            {/* 28/12/2026 (porteur) : les deux phrases du pied se déplient ici, mot pour mot. Aucun partage par élu (porteur, 25/12/2026 : « un tract pré-mâché »). */}
              {!depute || groupe === GROUPE_INCONNU ? <Text style={TYPO.micro}>{PARTI_NON_PUBLIE}</Text> : null}
              <Text style={TYPO.micro}>Repère n'affiche que les faits de mandat publiés. Le patrimoine des élus, et leur présence ou absence aux séances, ne figurent jamais.</Text>
            </Details>
            <SignalerErreur contexte={`la fiche ${de(nomVu)}`} donnee={[nom, libelleRole, p.institution].filter(Boolean).join(" · ")} />

            </SectionFiche>
            </>} />
            </SectionsFiche>
          </Animated.View>
        </Page>
      );
    }} />
  );
}
