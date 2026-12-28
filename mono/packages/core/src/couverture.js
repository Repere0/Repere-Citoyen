/* CE QUE REPÈRE A POUR CHAQUE COMMUNE (porteur, 24/12/2026, Bloc 3). Une seule règle, refaite à l'écran avec la date du jour
 * (invariant 9). Elle décrit la donnée publiée, jamais la commune : « partielle » ne dit rien de la mairie.
 *   complète     : tout ce que la règle attend est publié ;
 *   partielle    : publié, mais ancien, court ou avec un trou ;
 *   anomalie     : la source devrait la porter, et ne la porte pas ;
 *   indisponible : aucune donnée ouverte trouvée.
 * Délibérations : 120 jours d'écart admis, et non 30. Un conseil municipal se réunit au moins une fois par trimestre
 * (article L2121-7 du code général des collectivités territoriales) : 30 jours mettraient toutes les communes en défaut l'été. */
import { dateFr } from "./format.js";
import { de } from "./phrases.js";
export const STATUTS_COUVERTURE = { "complète": "Couverture complète", partielle: "Couverture partielle", anomalie: "Source en anomalie", indisponible: "Source indisponible" };
/* Les trois mots lus par un habitant sur sa commune (porteur, 25/12/2026) : « Partiel » décrit la donnée, jamais la mairie. */
export const ETATS_COMMUNE = { "complète": "Disponible", partielle: "Partiel", anomalie: "Non disponible", indisponible: "Non disponible" };
/* L'absence de délibérations, en quatre temps : le fait, la raison, le démenti, la suite (l'appelant donne le lien).
 * `lu` : le fichier du département est arrivé ; sinon la raison reste ouverte. */
/* `sansLicence` (26/12/2026) : la commune en publie, mais sans dire à quelles conditions les reprendre. */
export function deliberationsNonDisponibles(nom, lu, sansLicence = false) {
  return {
    fait: `Les délibérations ${de(nom)} ne sont pas disponibles dans Repère.`,
    raison: sansLicence ? "La commune en met en ligne, sans déclarer de licence de réutilisation. Repère ne reprend que des données sous licence déclarée." : lu ? "La commune n'en publie pas en données ouvertes dans les sources que Repère consulte." : "La commune n'en publie pas en données ouvertes, ou le fichier n'est pas arrivé sur cet appareil.",
    dementi: "Cela ne signifie pas qu'aucune décision n'a été prise.",
    suite: "À partir de 3 500 habitants, une commune publie ses actes sur son site ; en dessous, elle peut choisir l'affichage (code général des collectivités territoriales, article L. 2131-1).",
  };
}
export const FAMILLES_COUVERTURE = [{ cle: "elus", nom: "Élus" }, { cle: "budget", nom: "Budget" }, { cle: "projets", nom: "Projets aidés" }, { cle: "deliberations", nom: "Délibérations" }];
export const ECART_MAX = 120;
const jours = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

function budget(ex, dernier) {
  if (!ex.length) return ["indisponible", "aucun exercice publié"];
  const l = [...ex].sort((a, b) => a - b), fin = l[l.length - 1], manque = [];
  for (let a = l[0]; a < fin; a++) if (!l.includes(a)) manque.push(a);
  if (dernier && fin < dernier) return ["partielle", `${dernier} pas encore publié, dernier exercice : ${fin}`];
  if (l.length < 3) return ["partielle", `${l.length} exercice${l.length > 1 ? "s" : ""} seulement`];
  return manque.length ? ["partielle", `il manque ${manque.join(", ")}`] : ["complète", null];
}
function deliberations(d, auj) {
  if (!d || !d.n) return ["indisponible", "aucun jeu ouvert trouvé"];
  if (jours(d.a, auj) > ECART_MAX) return ["partielle", `dernière publiée le ${dateFr(d.a)}`];
  if (jours(d.de, auj) < 365) return ["partielle", "moins de 12 mois publiés"];
  return d.ecart > ECART_MAX ? ["partielle", `${d.ecart} jours sans décision publiée depuis un an`] : ["complète", null];
}
/* `u` : { maire, exercices, projets, delib } de couverture-idf.json. */
export function couvertureCommune(u, dernierExercice, aujourdhui) {
  const r = [
    u.maire ? ["complète", null] : ["anomalie", "maire absent du Répertoire national des élus"],
    budget(u.exercices || [], dernierExercice),
    typeof u.projets === "number" ? ["complète", null] : ["anomalie", "le fichier du département n'est pas arrivé"],
    deliberations(u.delib, aujourdhui),
  ];
  return bilan(FAMILLES_COUVERTURE.map((f, i) => ({ ...f, statut: r[i][0], raison: r[i][1] })));
}
function bilan(familles) {
  const a = s => familles.filter(f => f.statut === s).length, n = familles.length;
  return { statut: a("anomalie") ? "anomalie" : a("complète") === n ? "complète" : a("indisponible") === n ? "indisponible" : "partielle", familles };
}
/* Une des 17 unités de Paris : { nom, maire, conseil, budget }. Les projets aidés n'y sont pas : l'État les publie pour toute la Ville. */
export function couvertureArrondissement(u, aujourdhui) {
  const f = (cle, statut, raison) => ({ ...FAMILLES_COUVERTURE.find(x => x.cle === cle), statut, raison });
  return bilan([
    u.maire && u.conseil ? f("elus", "complète", null) : f("elus", "anomalie", "conseil ou maire absent du relevé"),
    !u.budget ? f("budget", "indisponible", "dotation de la Ville non publiée dans le relevé")
      : u.budget < Number(aujourdhui.slice(0, 4)) ? f("budget", "partielle", `dernier budget voté en données ouvertes : ${u.budget}`) : f("budget", "complète", null),
    f("deliberations", "indisponible", "publiées en PDF seulement, que Repère ne lit pas"),
  ]);
}
