/* FICHE D'UN ELU DE L'ANNUAIRE : identite, fonction, lieu, debut de fonction, source.
 * Ouverte depuis l'onglet « Élus ». Député : groupe (table AMO30) et photo libre (D27),
 * joints par son identifiant de l'Assemblée ; ses derniers votes, par le même identifiant (25/12/2026), sans commune choisie. */
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";
import { useBasSur } from "../ui/page";
import { ScrollView, Text, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { dateFr, de } from "@repere/core";
import { Carte } from "../lib/composants";
import { couleurs, PAS, TYPO } from "../lib/theme";
import { Avatar, CreditPhoto } from "../ui/avatar";
import { BadgeGroupe } from "../ui/badge-groupe";
import { groupeDe, GROUPE_INCONNU, useGroupes } from "../lib/groupes";
import { usePhotoElu } from "../lib/photos";
import { FilAriane } from "../ui/fil-ariane";
import { Details } from "../ui/details";
import { RapportsDepute } from "../ui/rapports-depute";
import { VotesDepute } from "../ui/votes-depute";
import { VoirAussi } from "../ui/voir-aussi";
import { DeuxColonnes, SectionFiche, SectionsFiche, SousNav } from "../ui/sous-nav";
import { useBureau } from "../lib/bureau";
import { PastilleSource } from "../ui/source";
import { LigneHatvp } from "../ui/hatvp";
import { DatePublication } from "../ui/fraicheur";
import { Entree } from "../ui/entree";
import type { Fiche } from "../types/annuaire";
import { niveauTitre } from "../ui/titre";
import { LiensTextes } from "../ui/pied-de-page";
import { useTheme } from "../lib/themeChoix";
import { useCommuneChoisie } from "../lib/useCommune";

type Params = Partial<Fiche>;

export default function AnnuaireFiche() {
  /* P0 du 09/12/2026 : l'écran s'abonne au thème ; sans cela, la bascule clair / sombre ne le redessinait pas. */
  useTheme();
  const p = useLocalSearchParams<Params>();
  const nom = p.nom || "Élu";
  const fonction = p.fonction || "";
  const lieu = p.lieu || "";
  const dateDebut = p.depuis ? dateFr(p.depuis) : "";
  const depuis = dateDebut ? `En fonction depuis le ${dateDebut}.` : "";
  const groupes = useGroupes();
  const photo = usePhotoElu(p.dep, p.ref);
  const groupe = groupeDe(p.ref || undefined, groupes);
  const manque = [
    !p.ref ? "Ni photo, ni groupe : les données publiées pour cette fonction ne les contiennent pas." : null,
    p.ref && groupe === GROUPE_INCONNU ? "Groupe politique : non publié dans la table de l'Assemblée relevée par Repère." : null,
    p.ref && !photo ? "Pas de photo : Repère n'en publie que sous licence libre, relues, et sans logo ni scène de parti." : null,
  ].filter(Boolean) as string[];
  const source = p.producteur ? `Source : ${p.producteur}${p.maj ? `, relevé le ${dateFr(p.maj)}` : ""}.` : "";
  const bas = useBasSur();
  const { bureau } = useBureau();
  /* EN QUOI ÇA ME CONCERNE (porteur, nuit du 29 au 30/12/2026) : si ce député est celui de la commune choisie, la fiche le dit.
     Par l'identifiant de l'Assemblée et la circonscription publiée de la commune (jamais par le nom) ; une commune partagée
     entre plusieurs circonscriptions est dite partagée. Sans commune choisie, rien. */
  const { r } = useCommuneChoisie();
  const circos = r.pret && p.ref ? ([] as unknown[]).concat(r.d?.fiche?.circo ?? []).map(String) : [];
  const chezVous = circos.length && r.pret ? circos.some(c => r.deputes?.deputes?.[`${r.d.dep}-${c}`]?.acteurRef === p.ref) : false;
  const ligneChezVous = chezVous && r.pret ? (circos.length > 1
    ? `Siège pour l'une des ${circos.length} circonscriptions de ${r.d.nomCommune}, votre commune.`
    : `Siège pour votre circonscription, celle de ${r.d.nomCommune}.`) : null; /* neutre : ni « le » ni « la » député(e) deviné */
  const sansDate = depuis ? null : <Text style={TYPO.note}>Date de début non publiée par la source. Repère ne la devine pas.</Text>;
  const voirAussi = (
        <VoirAussi suites={p.ref ? [
          groupe !== GROUPE_INCONNU && { icone: "people-circle-outline", texte: `Les députés du groupe ${groupe}`, aller: () => router.push({ pathname: "/groupe", params: { g: groupe } }) },
          { icone: "people-outline", texte: "Tous les députés", aller: () => router.push({ pathname: "/elus", params: { f: "deputes" } }) },
          { icone: "business-outline", texte: "Les votes de l'Assemblée nationale", aller: () => router.push("/scrutins") },
        ] : [
          { icone: "people-outline", texte: "Tous les élus", aller: () => router.push("/elus") },
          { icone: "git-branch-outline", texte: "Qui décide quoi chez vous", aller: () => router.push("/qui-decide") },
        ]} />
  );
  return (
    <ScrollView role="main" {...MARQUE_DEFILEMENT} style={{ flex: 1, backgroundColor: couleurs.sol }} contentContainerStyle={{ padding: PAS * 4, paddingBottom: bas, gap: PAS * 4, ...(bureau ? { paddingHorizontal: PAS * 12, maxWidth: 1600, width: "100%", alignSelf: "center" } : null) }}>
      <Stack.Screen options={{ title: "Élu" }} />
      <DatePublication />
      <Entree style={{ gap: PAS * 4 }}>
        {p.ref ? <FilAriane chambre="deputes" nom={nom} /> : null}
        <SectionsFiche>
        <SectionFiche cle="qui">
        <View style={{ alignItems: "center", gap: PAS * 3 }}>
          <Avatar nom={nom} taille={88} photo={photo} groupe={groupe} echelon={p.ref ? "france" : p.id?.startsWith("mai-") ? "ville" : p.id?.startsWith("cd-") ? "dept" : "region"} portrait={["Portrait " + de(nom), p.fonction, p.lieu].filter(Boolean).join(", ")} />
          <Text style={[TYPO.question, { textAlign: "center" }]} {...niveauTitre(1)}>{nom}</Text>
          {p.fonction ? <Text style={[TYPO.corps, { textAlign: "center" }]}>{p.fonction}</Text> : null}
          {p.lieu ? <Text style={[TYPO.note, { textAlign: "center" }]}>{p.lieu}</Text> : null}
          {ligneChezVous ? <Text testID="votre-depute" style={[TYPO.corps, { textAlign: "center", color: couleurs.encre }]}>{ligneChezVous}</Text> : null}
          {depuis ? <Text style={[TYPO.note, { textAlign: "center" }]}>{depuis}</Text> : null}
          {p.ref ? <BadgeGroupe groupe={groupe} /> : null}
        </View>
        </SectionFiche>
        {p.ref ? <SousNav /> : null}
        <DeuxColonnes principal={<>
        {/* Un élu sans vote au Parlement : ni « Rôle » ni « Activité » vides, les suites tiennent la colonne principale. */}
        {p.ref ? (
          <>
            <SectionFiche cle="role">
              <Text style={TYPO.corps} testID="role-depute">Membre de l'Assemblée nationale : participe au vote des lois et au contrôle du Gouvernement.</Text>
              {sansDate}
            </SectionFiche>
            <SectionFiche cle="activite">
              <VotesDepute nom={nom} />
              <Details titre="Rapports de commission"><RapportsDepute refDepute={p.ref} nom={nom} /></Details>
            </SectionFiche>
          </>
        ) : <>{sansDate}{voirAussi}</>}
        </>} cote={<>
        {p.ref ? voirAussi : null}
        <SectionFiche cle="verifier">
        {/* 07/11/2026 : la phrase dit ce qui manque VRAIMENT pour cet élu (avant : « ni photo, ni
            parti » pour tous, faux depuis la table des groupes et les photos libres). */}
        {manque.length ? (
          <Carte titre="Ce que Repère n'affiche pas">
            <Text style={TYPO.note}>{manque.join(" ")}</Text>
          </Carte>
        ) : null}
        <LigneHatvp mandat={p.ref ? "deputes" : null} id={p.ref} />
        {photo ? <CreditPhoto photo={photo} /> : null}
        {p.producteur ? <PastilleSource source={{ producteur: p.producteur, licence: p.licence, maj: p.maj, url: p.url }} /> : null}
        </SectionFiche>
        </>} />
        </SectionsFiche>
      </Entree>
      {/* Aucune carte à partager par élu (porteur, 24/12/2026) : elle servirait de tract. */}
      <LiensTextes />
    </ScrollView>
  );
}
