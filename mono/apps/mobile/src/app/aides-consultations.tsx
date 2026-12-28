/* AIDES DE LA RÉGION ET CONSULTATIONS NATIONALES (porteur, 25/12/2026). Deux listes officielles, reprises sans tri ni commentaire : le nom, pour qui, la
 * fin, le lien. Aucun montant (la Région fait foi), aucun avis recueilli, rien d'envoyé. Le fichier n'est demandé qu'à l'ouverture. */
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Stack } from "expo-router";
import { dateFr, jourParis } from "@repere/core";
import { LienSortant, Vide } from "../lib/composants";
import { chargerAidesConsultations } from "../lib/donnees";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { CIBLE, couleurs, PAS, POLICE, TYPO } from "../lib/theme";
import { useTheme } from "../lib/themeChoix";
import { enfonce } from "../ui/mouvement";
import { Page, Question } from "../ui/page";
import { PastilleSource } from "../ui/source";
import { SquelettesListe } from "../ui/squelette";
import { niveauTitre } from "../ui/titre";

type Source = { producteur: string; licence: string; url: string; maj?: string | null; releve_le: string };
type Aide = { ref: string; nom: string; pour: string; fin: string | null; url: string };
type Consultation = { titre: string; organisme: string; fin: string; url: string };
type Releve = { aides: { source: Source; liste: Aide[] } | null; consultations: { source: Source; liste: Consultation[] } | null };

function Ligne({ id, titre, faits, url }: { id: string; titre: string; faits: string[]; url: string }) {
  return (
    <Pressable testID={id} onPress={() => ouvrirLien(url)} accessibilityRole="link" accessibilityLabel={`${titre}. ${faits.join(". ")}. Ouvre le site officiel`}
      style={({ pressed }) => ({ minHeight: CIBLE, paddingVertical: PAS * 3, gap: 2, borderTopWidth: 1, borderTopColor: couleurs.trait, ...enfonce(pressed) })}>
      <Text style={[TYPO.corps, { color: couleurs.encre, fontFamily: POLICE.texteMoyen }]}>{`${titre} ↗`}</Text>
      {faits.map(f => <Text key={f} style={TYPO.note}>{f}</Text>)}
    </Pressable>
  );
}
const Titre = ({ texte }: { texte: string }) => <Text style={TYPO.section} {...niveauTitre(2)}>{texte}</Text>;

export default function AidesConsultations() {
  useTheme();
  const [r, setR] = useState<Releve | null | undefined>(undefined);
  useEffect(() => {
    let vivant = true;
    chargerAidesConsultations().then(x => { if (vivant) setR((x.donnees as Releve | null) ?? null); }).catch(() => { if (vivant) setR(null); });
    return () => { vivant = false; };
  }, []);
  /* Une copie gardée hors ligne peut dater : ce qui est clos au jour de la lecture ne s'affiche plus. */
  const jour = jourParis(new Date()), aides = r?.aides?.liste.filter(a => !a.fin || a.fin >= jour), cons = r?.consultations?.liste.filter(c => c.fin >= jour);
  return (
    <Page sansDate colonnes={false}>
      <Stack.Screen options={{ title: "Aides et consultations" }} />
      <View testID="aides-consultations" style={{ maxWidth: 720, width: "100%", gap: PAS * 6 }}>
        <Question etiquette="Démarches" question="Être aidé, donner son avis" />
        {r === undefined ? <SquelettesListe n={4} /> : (
          <>
            <View testID="aides-region" style={{ gap: PAS * 2 }}>
              <Titre texte="Aides de la Région Île-de-France" />
              {r?.aides && aides?.length ? (
                <>
                  <Text style={TYPO.note}>Une sélection d'aides ouvertes aux particuliers, par ordre alphabétique. Le montant et les conditions sont sur le site de la Région.</Text>
                  <View>{aides.map(a => <Ligne key={a.ref} id="aide" titre={a.nom} url={a.url} faits={[`Pour qui : ${a.pour}`, a.fin ? `Fin : ${dateFr(a.fin)}` : "Date de fin non indiquée, à vérifier sur le site de la Région"]} />)}</View>
                  <PastilleSource source={{ producteur: r.aides.source.producteur, licence: r.aides.source.licence, url: r.aides.source.url, releve: r.aides.source.releve_le }} />
                </>
              ) : <Vide panne titre="Les aides de la Région sont momentanément indisponibles." corps="Réessayez plus tard ou consultez le site officiel. Cela ne veut pas dire qu'aucune aide n'existe." lien={{ texte: "Les aides, sur iledefrance.fr", url: "https://www.iledefrance.fr/aides-et-appels-a-projets" }} />}
            </View>
            <View testID="consultations" style={{ gap: PAS * 2 }}>
              <Titre texte="Consultations nationales ouvertes" />
              {r?.consultations && cons?.length ? (
                <>
                  <Text style={TYPO.note}>L'État publie des projets de textes et recueille des avis. Les titres sont ceux des ministères, souvent techniques. Par date de clôture, sans tri par sujet.</Text>
                  <View>{cons.map(c => <Ligne key={c.url + c.titre} id="consultation" titre={c.titre} url={c.url} faits={[c.organisme, `Jusqu'au ${dateFr(c.fin)}`]} />)}</View>
                  <Text style={TYPO.note}>Repère ne recueille aucun avis. Liste non complète : les 20 dernières publiées par vie-publique.fr, sauf celles qui ne concernent qu'un territoire hors d'Île-de-France.</Text>
                  <PastilleSource source={{ producteur: r.consultations.source.producteur, licence: r.consultations.source.licence, url: r.consultations.source.url, releve: r.consultations.source.releve_le }} />
                </>
              ) : <Vide panne titre="La liste des consultations est momentanément indisponible." corps="Réessayez plus tard ou consultez le site officiel. Cela ne veut pas dire qu'aucune consultation n'est ouverte." lien={{ texte: "Les consultations, sur vie-publique.fr", url: "https://www.vie-publique.fr/consultations" }} />}
            </View>
          </>
        )}
        <View style={{ gap: PAS * 2 }}>
          <Titre texte="Enquêtes publiques près de chez vous" />
          <Text style={TYPO.note}>Avant un grand projet local, une enquête publique permet de lire le dossier et de donner son avis. Repère ne les liste pas : elles sont publiées par les préfectures.</Text>
          <LienSortant url="https://www.prefectures-regions.gouv.fr/ile-de-france/tags/view/Ile-de-France/Documents+et+publications/Consultations" texte="Les enquêtes publiques et consultations, sur le site de la préfecture de région" />
        </View>
      </View>
    </Page>
  );
}
