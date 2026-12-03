/* LE PARTAGE DU BUDGET D'UNE COMMUNE (hotfix partage, 03/12/2026) : l'icône d'en-tête qui ouvre la feuille avec la carte
   budget. Une seule écriture, pour Finances (téléphone) et Ma commune (ordinateur, refonte desktop du 03/12/2026). */
import { LIBELLES, de, parHabitant, repartitionDepenses } from "@repere/core";
import { PartagerCarte } from "./bouton-partage";
import { CartePartage } from "./carte-partage";
import { ligneSource } from "./partager-texte";

export function PartageBudget({ nom, exercice, srcComptes, producteur }: {
  nom: string; exercice: { an: string | number; ex: unknown } | null | undefined;
  srcComptes: Parameters<typeof ligneSource>[0]; producteur: string | undefined;
}) {
  const hab = exercice ? parHabitant(exercice.ex) : null;
  if (!exercice || !hab || hab.depenses === null) return null;
  const sigle = (p => /\(([^)]+)\)/.exec(p)?.[1] || p)(producteur || "OFGL");
  return (
    <PartagerCarte enTete etiquette={`Partager : ${LIBELLES.argent} ${de(nom)}`}
      repli={`${LIBELLES.argent} ${de(nom)} : ${Math.round(hab.depenses).toLocaleString("fr-FR")} € dépensés par habitant en ${exercice.an}. ${ligneSource(srcComptes)}`}
      rendu={ref => <CartePartage type="budget" refCarte={ref} commune={nom} an={exercice.an} parHabitant={hab.depenses as number} parts={repartitionDepenses(exercice.ex)}
        /* Le sigle entre parenthèses (« OFGL ») plutôt que le nom complet : la source tient en deux lignes. */
        source={`Source : ${sigle}, comptes ${exercice.an}. Parts sur 100 € : calcul Repère.`} />} />
  );
}
