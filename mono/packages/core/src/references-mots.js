/* LA RÉFÉRENCE INSTITUTIONNELLE D'UN MOT (porteur, 26/12/2026, ADR 0043) : le texte ou la page officielle qui le définit ou l'organise.
 * Chaque référence a été relue sur la source avant d'être écrite ici (26/12/2026). Un mot sans référence relue n'en porte pas, et le quiz ne
 * le pose pas : mieux vaut moins de questions. Les articles du code général des collectivités territoriales ne sont pas cités : le livre
 * budgétaire a été réécrit au 1er janvier 2026 et ses numéros ont changé. */
const CONSTITUTION = "https://www.conseil-constitutionnel.fr/le-bloc-de-constitutionnalite/texte-integral-de-la-constitution-du-4-octobre-1958-en-vigueur";
const BUDGET = "https://www.collectivites-locales.gouv.fr/gerer-les-finances-publiques-locales/budget/les-documents-budgetaires";
const REGLEMENT = "https://www.assemblee-nationale.fr/connaissance/reglement.pdf";
const article = n => ({ texte: `Constitution, article ${n}`, url: CONSTITUTION });

export const REFERENCES_MOTS = Object.freeze({
  constitution: { texte: "Constitution du 4 octobre 1958, texte en vigueur", url: CONSTITUTION },
  "suffrage universel": article(3),
  "president de la republique": { texte: "Constitution, articles 5 et 6", url: CONSTITUTION },
  "premier ministre": { texte: "Constitution, articles 8 et 21", url: CONSTITUTION },
  "conseil des ministres": article(9),
  promulgation: article(10),
  referendum: article(11),
  dissolution: article(12),
  gouvernement: article(20),
  "décret": article(21),
  "assemblée nationale": article(24),
  "sénat": article(24),
  ordonnance: article(38),
  pjl: article(39),
  ppl: article(39),
  "commission permanente": article(43),
  amendement: article(44),
  "navette parlementaire": article(45),
  "procédure accélérée": article(45),
  "loi organique": article(46),
  plf: article(47),
  "ordre du jour": article(48),
  "motion de censure": article(49),
  "préfet": article(72),
  /* Relues le 27/12/2026, pour les questions de « Qui décide ». */
  maire: { texte: "Le maire, chef de l'administration municipale, collectivites-locales.gouv.fr", url: "https://www.collectivites-locales.gouv.fr/node/501", relu: "2026-12-27" },
  "intercommunalité": { texte: "La coopération intercommunale et les EPCI, vie-publique.fr", url: "https://www.vie-publique.fr/fiches/20118-la-cooperation-intercommunale-et-les-epci", relu: "2026-12-27" },
  "vote blanc": { texte: "Code électoral, article L. 65 (loi du 21 février 2014)", url: "https://questions.assemblee-nationale.fr/dyn/14/questions/QANR5L14QE54552.pdf" },
  scrutin: { texte: "Règlement de l'Assemblée nationale, article 63", url: REGLEMENT },
  "scrutin solennel": { texte: "Règlement de l'Assemblée nationale, article 65", url: REGLEMENT },
  subvention: { texte: "Loi du 12 avril 2000, article 9-1", url: "https://conseil-etat.fr/Media/contenu-froid/documents/guide-des-outils-d-action-economique/gae_2026/f02-2026" },
  "commission d'enquête": { texte: "Ordonnance du 17 novembre 1958, article 6 (fiche de l'Assemblée nationale)", url: "https://www.assemblee-nationale.fr/dyn/contenu/telechargement/629158/file/Fiche%2061%20-%20Commissions%20d%27enqu%C3%AAte.pdf" },
  "délégation": { texte: "Les délégations parlementaires (fiche n° 17 de l'Assemblée nationale)", url: "https://www.assemblee-nationale.fr/dyn/contenu/telechargement/627151/file/fiche%2017%20-%20les%20d%C3%A9l%C3%A9gations%20parlementaires.pdf" },
  dpv: { texte: "Dotation politique de la ville, collectivites-locales.gouv.fr", url: "https://www.collectivites-locales.gouv.fr/node/1313" },
  dsil: { texte: "Les dotations d'investissement, collectivites-locales.gouv.fr", url: "https://www.collectivites-locales.gouv.fr/node/1310" },
  exercice: { texte: "Les documents budgétaires, collectivites-locales.gouv.fr", url: BUDGET },
  investissement: { texte: "Les documents budgétaires, collectivites-locales.gouv.fr", url: BUDGET },
  fonctionnement: { texte: "Les documents budgétaires, collectivites-locales.gouv.fr", url: BUDGET },
});
/* Le jour où les références et les définitions ont été relues sur leurs sources : écrit sur les cartes à partager. */
export const REFERENCES_RELUES_LE = "2026-12-26";
/* Un mot relu plus tard porte sa propre date (`relu`). */
export const dateDeRelecture = cle => REFERENCES_MOTS[cle]?.relu ?? REFERENCES_RELUES_LE;
export const referenceDuMot = cle => (Object.hasOwn(REFERENCES_MOTS, cle) ? REFERENCES_MOTS[cle] : null);
