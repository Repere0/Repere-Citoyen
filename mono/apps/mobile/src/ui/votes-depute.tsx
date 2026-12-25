/* LES DERNIERS VOTES D'UN DÉPUTÉ, SUR SA FICHE (25/12/2026 ; sorti de app/elu.tsx). Son identifiant et son département viennent du fichier des
 * députés ; ses positions, du fichier de CE département (@repere/core, votesDuDepute). La commune du lecteur n'entre pas dans le calcul : elle
 * faisait dire « Repère ne retrouve pas… » de tout député élu ailleurs. L'adresse demandée porte un département, ou un numéro de rangement (1 sur 20) pour les
 * questions, jamais un député. */
import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { chronologieDepute, copieVoteVide, dateCourte, dateFr, decompte, ETAT_VOTE, fichierQuestions, jourParis, lienScrutin, nomPropre, normaliserSautsDeLigne, repartitionVote, titreLisible, votesDuDepute } from "@repere/core";
import { LienSortant, Vide } from "../lib/composants";
import { useCouleurVote } from "../lib/couleur-vote";
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";
import { chargerCatalogueScrutins, chargerDeputes, chargerEvenements, chargerQuestionsRecentes, chargerVotes } from "../lib/donnees";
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
type QuestionRecente = { uid: string; n: string; d: string; ministere?: string | null; analyse?: string | null; rep?: boolean };
type Lu = { etat: string | null; votes: FaitElu[]; cat: Catalogue | null; ref?: string };
type Fait = { sorte: "vote"; d: string; v: FaitElu } | { sorte: "question"; d: string; q: QuestionRecente };

const POSITION: Record<string, string> = { p: "Pour", c: "Contre", a: "Abstention" };
/* Cinq faits datés, votes et questions mêlés (porteur, 25/12/2026) ; tous les votes se déplient ici même (avant, le lien menait aux votes du député de la commune choisie). */
const SYNTHESE = 5;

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

/* Une question écrite : ce qu'elle est, sa date de publication, son sujet tel que publié, son texte officiel. */
function CarteQuestion({ q }: { q: QuestionRecente }) {
  return (
    <View testID="carte-question" role="group" style={{ gap: PAS, padding: PAS * 4, borderRadius: RAYON.bloc, backgroundColor: couleurs.carte, ...OMBRE }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2 }}>
        <DataBadge texte="Question écrite" />
        <Text style={[TYPO.donnee, { marginLeft: "auto" }]}>{dateCourte(q.d)}</Text>
      </View>
      <Text style={{ ...TYPO.corps, fontFamily: POLICE.titre }}>{q.analyse || `Question n° ${q.n}`}</Text>
      <Text style={TYPO.note}>{[q.ministere, q.rep ? "réponse publiée" : null].filter(Boolean).join(" · ")}</Text>
      <LienSortant url={`https://www.assemblee-nationale.fr/dyn/17/questions/${q.uid}`} texte="Lire la question" etiquette={`Lire la question n° ${q.n} sur le site de l'Assemblée`} />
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


export function VotesDepute({ nom }: { nom: string }) {
  const [lu, setLu] = useState<Lu | null>(null);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [ouvert, setOuvert] = useState<FaitElu | null>(null);
  const [tous, setTous] = useState(false);
  const [questions, setQuestions] = useState<QuestionRecente[]>([]);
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
      return { etat: r.etat, votes: r.votes.map(v => ({ ...v, qui: nomVu })), cat, ref: d.ref };
    })().catch(() => ({ etat: ETAT_VOTE.RELEVE_NON_LU, votes: [], cat: null })).then(x => { if (vivant) setLu(x as Lu); });
    chargerEvenements().then(r => { if (vivant && r.donnees) setResumes((r.donnees as { r?: Resume[] }).r || []); }).catch(() => {});
    return () => { vivant = false; };
  }, [nom, nomVu]);
  /* Les questions arrivent à part : un fichier absent laisse les votes seuls, sans rien affirmer. */
  const ref = lu?.ref;
  useEffect(() => {
    let vivant = true; setQuestions([]);
    const k = fichierQuestions(ref); if (k === null || !ref) return undefined;
    chargerQuestionsRecentes(k).then(r => { if (vivant) setQuestions((r.donnees as { deputes?: Record<string, QuestionRecente[]> } | null)?.deputes?.[ref] || []); }).catch(() => {});
    return () => { vivant = false; };
  }, [ref]);
  const faits = chronologieDepute({ votes: lu?.votes || [], questions, jour: jourParis(new Date()), max: SYNTHESE }) as Fait[];
  const vide = lu?.etat ? copieVoteVide(lu.etat, { nom: nomVu, elu: true, releve: lu.cat?.source?.releve_le, portee: lu.cat?.source?.portee }) : null;
  const montres = faits.filter(f => f.sorte === "vote").length;
  return (
    <View testID="votes-depute" style={{ gap: PAS * 3 }}>
      {/* Ni barre ni décompte (porteur, 15/12/2026, redit le 24/12) : compter les positions d'un élu le comparerait aux autres
          (invariants 3 et 8). Chaque vote garde sa position, écrite. */}
      <AvecPicto picto="vote"><Text style={TYPO.etiquette} {...niveauTitre(2)}>{tous ? "Ses votes publiés" : "Publié récemment"}</Text></AvecPicto>
      {!lu ? <SquelettesListe n={2} /> : (
        <>
          {(tous ? lu.votes.map(v => ({ sorte: "vote", d: v.sc.d, v }) as Fait) : faits).map(f => f.sorte === "vote"
            ? <CarteVote key={"v" + f.v.sc.n} f={f.v} onComprendre={() => setOuvert(f.v)} /> : <CarteQuestion key={f.q.uid} q={f.q} />)}
          {vide ? <Vide {...vide} /> : null}
        </>
      )}
      {!tous && lu && lu.votes.length > montres ? <Lien texte="Voir tous ses votes publiés" onPress={() => setTous(true)} /> : null}
      {tous ? <Lien texte="Revenir aux faits récents" onPress={() => setTous(false)} /> : null}
      {lu?.votes.length ? <Text style={TYPO.micro}>Votes : scrutins solennels relevés par Repère, pas tous les scrutins. {questions.length ? "Questions : questions écrites publiées au Journal officiel. " : ""}Source : Assemblée nationale.</Text> : null}
      <FeuilleVote f={ouvert} nom={nomVu} base={lu?.cat?.url_scrutin || null} onFermer={() => setOuvert(null)}
        resume={ouvert ? resumes.find(x => x.id === `scrutin-${ouvert.sc.d}-${ouvert.sc.n}`) || null : null} />
    </View>
  );
}
