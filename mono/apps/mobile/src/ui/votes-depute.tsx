/* LES DERNIERS VOTES D'UN DÉPUTÉ, SUR SA FICHE (25/12/2026 ; sorti de app/elu.tsx). Son identifiant et son département viennent du fichier des
 * députés ; ses positions, du fichier de CE département (@repere/core, votesDuDepute). La commune du lecteur n'entre pas dans le calcul : elle
 * faisait dire « Repère ne retrouve pas… » de tout député élu ailleurs. L'adresse demandée porte un département, jamais un député. */
import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { copieVoteVide, dateCourte, dateFr, decompte, demandeVotesElu, ETAT_VOTE, lienScrutin, nomPropre, normaliserSautsDeLigne, repartitionVote, titreLisible, votesDuDepute } from "@repere/core";
import { Vide } from "../lib/composants";
import { useCouleurVote } from "../lib/couleur-vote";
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";
import { chargerCatalogueScrutins, chargerDeputes, chargerEvenements, chargerVotes } from "../lib/donnees";
import { deputeParNom } from "../lib/groupes";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { CIBLE, couleurs, OMBRE, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { DataBadge } from "./donnees";
import { enfonce } from "./mouvement";
import { useBasSur } from "./page";
import { AvecPicto } from "./picto";
import { SquelettesListe } from "./squelette";
import { niveauTitre } from "./titre";
import { TitreDepliable } from "./titre-depliable";
import { Repartition } from "./visuels";

type Scrutin = { n: string; t: string; d: string; sl?: string; dec?: unknown };
type FaitElu = { position: string; qui: string; sc: Scrutin };
type Resume = { id: string; axes?: string; src?: string; srcn?: string };
type Catalogue = { url_scrutin?: string; source?: { portee?: string; releve_le?: string } };
type Lu = { etat: string | null; votes: FaitElu[]; cat: Catalogue | null };

const POSITION: Record<string, string> = { p: "Pour", c: "Contre", a: "Abstention" };
/* Trois cartes d'abord ; les autres se déplient ici même (avant, le lien menait aux votes du député de la commune choisie). */
const SYNTHESE = 3;

function Lien({ texte, onPress, etiquette }: { texte: string; onPress: () => void; etiquette?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={etiquette ?? texte}
      style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start", ...enfonce(pressed) })}>
      <Text style={{ color: couleurs.lien, fontWeight: "500", fontSize: 16 }}>{texte}</Text>
    </Pressable>
  );
}

function CarteVote({ f, onComprendre }: { f: FaitElu; onComprendre: () => void }) {
  const COULEUR_VOTE = useCouleurVote();
  const pos = f.position as string;
  const rep = repartitionVote(f.sc);
  const qui = f.qui;
  return (
    <View role="group" style={{ gap: PAS * 3, padding: PAS * 4, borderRadius: RAYON.bloc, backgroundColor: couleurs.carte, ...OMBRE }}
      accessibilityLabel={`${dateFr(f.sc.d)} : ${POSITION[pos]} sur ${titreLisible(f.sc.t)}`}>
      {/* 07/11/2026 : la position dans un badge écrit, la date en chiffres (forme commune des listes). */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2 }}>
        <DataBadge texte={POSITION[pos]} couleur={COULEUR_VOTE[pos as keyof typeof COULEUR_VOTE]} />
        <Text style={[TYPO.donnee, { marginLeft: "auto" }]}>{dateCourte(f.sc.d)}</Text>
      </View>
      <TitreDepliable texte={titreLisible(f.sc.t)} style={{ ...TYPO.corps, fontFamily: POLICE.titre }} />
      {/* V13 bloc C : la micro-jauge du scrutin entier, et son decompte en toutes lettres. */}
      {rep ? (
        <View style={{ gap: PAS }}>
          <Repartition compact segments={rep.segments} total={rep.total} position={pos} qui={qui} />
          <Text style={TYPO.micro}>L'Assemblée : {decompte(f.sc.dec)}.</Text>
        </View>
      ) : null}
      <Lien texte="Comprendre ce vote" etiquette={`Comprendre ce vote : ${titreLisible(f.sc.t)}`} onPress={onComprendre} />
    </View>
  );
}

function FeuilleVote({ f, nom, resume, base, onFermer }: { f: FaitElu | null; nom: string; resume: Resume | null; base: string | null; onFermer: () => void }) {
  const lien = f && base ? lienScrutin(base, f.sc) : null;
  const bas = useBasSur(PAS * 6);
  return (
    <Modal aria-label="Comprendre ce vote" visible={!!f} animationType="slide" presentationStyle="pageSheet" onRequestClose={onFermer}>
      {f ? (
        <ScrollView {...MARQUE_DEFILEMENT} style={{ backgroundColor: couleurs.sol }} contentContainerStyle={{ padding: PAS * 6, paddingBottom: bas, gap: PAS * 3, maxWidth: 640, width: "100%", alignSelf: "center" }}>
          <Text style={TYPO.question} {...niveauTitre(2)}>Comprendre ce vote</Text>
          <Text style={TYPO.micro}>Scrutin n° {f.sc.n}, {dateFr(f.sc.d)}</Text>
          <Text style={[TYPO.corps, { fontWeight: "600" }]}>{titreLisible(f.sc.t)}</Text>
          <Text style={TYPO.corps}>{nom} : {POSITION[f.position as string].toLowerCase()}.</Text>
          {/* D24 : la repartition du scrutin, en couleurs de vote, avec sa legende chiffree. */}
          {/* Sur une carte, jamais sur le sol : le vert y fait 3,22:1 au lieu de 2,88:1 (ADR 0003). */}
          {repartitionVote(f.sc) ? (
            <View style={{ padding: PAS * 4, borderRadius: RAYON.bloc, backgroundColor: couleurs.carte }}>
              <Repartition segments={repartitionVote(f.sc)!.segments} total={repartitionVote(f.sc)!.total} position={f.position} qui={nom} />
            </View>
          ) : null}
          {f.sc.sl ? <Text style={TYPO.corps}>{f.sc.sl.charAt(0).toUpperCase() + f.sc.sl.slice(1)}{f.sc.dec ? `, ${decompte(f.sc.dec)}` : ""}.</Text> : null}
          {resume && resume.axes ? (
            <View style={{ gap: PAS * 2, padding: PAS * 4, borderRadius: RAYON.bloc, backgroundColor: couleurs.carte }}>
              <Text style={[TYPO.corps, { fontWeight: "600" }]} {...niveauTitre(2)}>Ce que change ce texte</Text>
              <Text style={TYPO.corps}>{normaliserSautsDeLigne(resume.axes)}</Text>
              <Text style={TYPO.note}>Résumé de la rédaction Repère{resume.srcn ? `, d'après : ${resume.srcn}` : ""}.</Text>
              {resume.src ? <Lien texte="Lire la source officielle" etiquette="Lire la source officielle, ouvre un site externe" onPress={() => ouvrirLien(resume.src as string)} /> : null}
            </View>
          ) : (
            <Text style={TYPO.note}>Repère n'a pas encore de résumé de ce texte. Le scrutin officiel donne le texte complet et le détail des votes.</Text>
          )}
          {lien ? <Lien texte="Voir le scrutin sur le site de l'Assemblée" etiquette={`${lien.texte}, ouvre un site externe`} onPress={() => ouvrirLien(lien.url)} /> : null}
          <Pressable onPress={onFermer} accessibilityRole="button"
            style={({ pressed }) => ({ minHeight: CIBLE, alignItems: "center", justifyContent: "center", borderRadius: 999, borderWidth: 1, borderColor: couleurs.trait, marginTop: PAS * 2, ...enfonce(pressed) })}>
            <Text style={[TYPO.corps, { fontWeight: "500" }]}>Fermer</Text>
          </Pressable>
        </ScrollView>
      ) : null}
    </Modal>
  );
}


export function VotesDepute({ nom, demander = false }: { nom: string; demander?: boolean }) {
  const [lu, setLu] = useState<Lu | null>(null);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [ouvert, setOuvert] = useState<FaitElu | null>(null);
  const [tous, setTous] = useState(false);
  const nomVu = nomPropre(nom);
  useEffect(() => {
    let vivant = true;
    setLu(null); setTous(false);
    (async () => {
      const [de, c] = await Promise.all([chargerDeputes(), chargerCatalogueScrutins()]);
      const cat = (c.donnees ?? null) as Catalogue | null, d = de.donnees ? deputeParNom(de.donnees, nom) : null;
      if (!de.donnees || !cat) return { etat: ETAT_VOTE.RELEVE_NON_LU, votes: [], cat };
      if (!d) return { etat: ETAT_VOTE.ELU_NON_IDENTIFIE, votes: [], cat };
      const r = votesDuDepute({ cat, pos: (await chargerVotes(d.dep)).donnees, ref: d.ref }) as { etat: string | null; votes: { sc: Scrutin; position: string }[] };
      return { etat: r.etat, votes: r.votes.map(v => ({ ...v, qui: nomVu })), cat };
    })().catch(() => ({ etat: ETAT_VOTE.RELEVE_NON_LU, votes: [], cat: null })).then(x => { if (vivant) setLu(x as Lu); });
    chargerEvenements().then(r => { if (vivant && r.donnees) setResumes((r.donnees as { r?: Resume[] }).r || []); }).catch(() => {});
    return () => { vivant = false; };
  }, [nom, nomVu]);
  const vide = lu?.etat ? copieVoteVide(lu.etat, { nom: nomVu, elu: true, releve: lu.cat?.source?.releve_le, portee: lu.cat?.source?.portee }) : null;
  const reste = lu ? lu.votes.length - SYNTHESE : 0;
  return (
    <View testID="votes-depute" style={{ gap: PAS * 3 }}>
      {/* Ni barre ni décompte (porteur, 15/12/2026, redit le 24/12) : compter les positions d'un élu le comparerait aux autres
          (invariants 3 et 8). Chaque vote garde sa position, écrite. */}
      <AvecPicto picto="vote"><Text style={TYPO.etiquette} {...niveauTitre(2)}>Ses derniers votes publiés</Text></AvecPicto>
      {!lu ? <SquelettesListe n={2} /> : vide ? <Vide {...vide} /> : lu.votes.slice(0, tous ? undefined : SYNTHESE).map(f => <CarteVote key={f.sc.n} f={f} onComprendre={() => setOuvert(f)} />)}
      {/* 12/11/2026 (porteur) : message neutre, sans destinataire deviné ; Repère n'envoie rien. */}
      {demander && lu?.etat === ETAT_VOTE.POSITION_ABSENTE ? (
        <View style={{ gap: PAS * 2 }}>
          <Pressable onPress={() => ouvrirLien(demandeVotesElu(nom).url)} accessibilityRole="button"
            accessibilityLabel={`Demander à ${nomVu} de publier ses votes : ouvre un message pré-rempli dans votre messagerie`}
            style={({ pressed }) => ({ minHeight: CIBLE + 4, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: PAS * 2,
              borderRadius: 999, paddingHorizontal: PAS * 6, backgroundColor: couleurs.voile, ...enfonce(pressed) })}>
            <Ionicons name="mail-outline" size={18} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
            <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras }]}>Demander à cet élu de publier ses votes</Text>
          </Pressable>
          <Text style={TYPO.note}>Le message s'ouvre dans votre messagerie, sans destinataire : l'adresse du député est sur sa fiche officielle. Repère n'envoie rien et ne garde rien.</Text>
        </View>
      ) : null}
      {!tous && reste > 0 ? <Lien texte={reste > 1 ? `Voir les ${reste} votes précédents` : "Voir le vote précédent"} onPress={() => setTous(true)} /> : null}
      {lu?.votes.length ? <Text style={TYPO.micro}>Parmi les scrutins solennels publiés par l'Assemblée nationale et relevés par Repère.</Text> : null}
      <FeuilleVote f={ouvert} nom={nomVu} base={lu?.cat?.url_scrutin || null} onFermer={() => setOuvert(null)}
        resume={ouvert ? resumes.find(x => x.id === `scrutin-${ouvert.sc.d}-${ouvert.sc.n}`) || null : null} />
    </View>
  );
}
