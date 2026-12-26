/* LA CARTE-RÉSUMÉ DE LA COMMUNE (porteur, 26/12/2026), dans l'en-tête de « Aujourd'hui ». La règle qui choisit ce qu'elle dit est fixe et la même pour
 * toutes les communes : dépense par habitant du dernier exercice publié ; médiane de sa strate, si elle se calcule ; premier projet aidé du relevé le
 * plus récent. Un texte qui nomme un élu, un parti ou un vote : pas de carte (cartes.js). */
import { dateFr, medianeDeStrate, montantCourt, parHabitant, population } from "@repere/core";
import { useMoyenneDepenses } from "../../lib/moyenne";
import { titreProjet } from "../../lib/projets";
import { PartagerCarte } from "./bouton-partage";
import { CartePartage } from "./carte-partage";

type Projet = { annee: string | number; subvention: number; intitule: string };
export function PartageCommune({ nom, insee, dep, index, exercice, projet, producteur, maj, majProjets }: {
  nom: string; insee: string | null; dep: string; index: Parameters<typeof useMoyenneDepenses>[0]; exercice: { an: string; ex: unknown } | null | undefined; projet: Projet | null | undefined;
  producteur: string | undefined; maj: string | null | undefined; majProjets: string | null | undefined;
}) {
  const m = useMoyenneDepenses(index, dep, exercice ? exercice.an : null, true);
  const hab = exercice ? parHabitant(exercice.ex) : null;
  /* Paris est commune et département : seule, sa dépense par habitant serait comparée à tort aux autres cartes. */
  if (!exercice || !hab || hab.depenses === null || insee === "75056") return null;
  const s = m?.strates ? (medianeDeStrate({ strates: m.strates }, population(exercice.ex), insee) as { mediane: number; strate: { libelle: string } } | null) : null;
  const montant = projet ? montantCourt(projet.subvention) : null;
  const fait = projet && montant && majProjets ? { annee: projet.annee, montant: `${montant.arrondi ? "environ " : ""}${montant.texte}`, titre: titreProjet(projet.intitule) } : null;
  const sigle = (p => /\(([^)]+)\)/.exec(p)?.[1] || p)(producteur || "OFGL");
  return (
    <PartagerCarte enTete paresseux etiquette={`Partager le résumé : ${nom}`}
      controle={{ source: sigle, dateSource: maj, dateFait: exercice.an, textes: [nom, `${Math.round(hab.depenses)} € dépensés par habitant en ${exercice.an}`, fait?.titre] }}
      rendu={ref => <CartePartage type="commune" refCarte={ref} commune={nom} an={exercice.an} parHabitant={hab.depenses as number} mediane={s ? s.mediane : null} strate={s ? s.strate.libelle : null} fait={fait}
        source={`Source : ${sigle}, ${dateFr(maj as string)}${fait ? ` ; projet : DGCL, ${dateFr(majProjets as string)}` : ""}.${s ? " Médiane : calcul Repère." : ""}`} />} />
  );
}
