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
  "décret": { texte: "Constitution, articles 21 et 37", url: CONSTITUTION },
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
/* LES AUTRES MOTS DU DICTIONNAIRE (porteur, 27/12/2026, P0 vérité). Même règle : définition comparée à la page officielle avant d'écrire la ligne. Ces mots ne
 * passent pas au quiz ni en carte : leurs définitions n'ont pas été éprouvées comme questions (« CSG » et « CRDS » se ressemblent trop). */
const RELU_28 = "2026-12-28";
const PARTI = Object.freeze({ texte: "Publication des comptes des partis, exercice 2024, CNCCFP", url: "https://cnccfp.fr/wp-content/uploads/2026/02/CNCCFP_DP_Avis_2024.pdf", relu: RELU_28 });
const GROUPE = Object.freeze({ texte: "Assemblée nationale, groupes politiques", url: "https://www.assemblee-nationale.fr/dyn/les-groupes-politiques", relu: RELU_28 });
export const REFERENCES_DICO = Object.freeze({
  "an": article(24),
  "ue": article("88-1"),
  "cc": article(61),
  "qpc": article("61-1"),
  "ce": { texte: "Constitution, articles 38 et 39", url: CONSTITUTION },
  "cese": { texte: "Constitution, articles 69 et 70", url: CONSTITUTION },
  "plfss": article("47-1"),
  "qag": article(48),
  "49.3": article(49),
  "scrutin uninominal": { texte: "Les modes de scrutin, vie-publique.fr", url: "https://www.vie-publique.fr/fiches/23948-quels-sont-les-differents-modes-de-scrutin" },
  "scrutin proportionnel": { texte: "Les modes de scrutin, vie-publique.fr", url: "https://www.vie-publique.fr/fiches/23948-quels-sont-les-differents-modes-de-scrutin" },
  "circonscription": { texte: "Législatives, questions-réponses, vie-publique.fr", url: "https://www.vie-publique.fr/questions-reponses/283409-legislatives-2024-lessentiel-en-questions-reponses" },
  "procuration": { texte: "Vote par procuration, service-public.gouv.fr", url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F1604" },
  "conseil départemental": { texte: "Les compétences des départements, vie-publique.fr", url: "https://www.vie-publique.fr/fiches/19620-quelles-sont-les-competences-exercees-par-les-departements" },
  "conseiller départemental": { texte: "Le conseil départemental, vie-publique.fr", url: "https://www.vie-publique.fr/fiches/19623-quest-ce-quun-conseil-departemental" },
  "conseil régional": { texte: "La région, vie-publique.fr", url: "https://www.vie-publique.fr/fiches/19625-quest-ce-que-la-region" },
  "bp": { texte: "Le cycle budgétaire annuel, collectivites-locales.gouv.fr", url: "https://www.collectivites-locales.gouv.fr/gerer-les-finances-publiques-locales/budget/le-cycle-budgetaire-annuel" },
  "ca": { texte: "Le compte financier unique, collectivites-locales.gouv.fr", url: "https://www.collectivites-locales.gouv.fr/gerer-les-finances-publiques-locales/budget/le-compte-financier-unique-cfu" },
  "dgf": { texte: "Guide pratique de la DGF 2026, collectivites-locales.gouv.fr", url: "https://www.collectivites-locales.gouv.fr/actualites/guide-pratique-de-la-dgf-2026" },
  "detr": { texte: "Obtenir des subventions, collectivites-locales.gouv.fr", url: "https://www.collectivites-locales.gouv.fr/gerer-les-finances-publiques-locales/execution-des-recettes-et-des-depenses-locales/recettes-locales/subventions/obtenir-des-subventions" },
  "epci": { texte: "Définition de l'Insee, insee.fr", url: "https://www.insee.fr/fr/metadonnees/definition/c1160" },
  "crc": { texte: "Rôle et activités des chambres régionales, ccomptes.fr", url: "https://www.ccomptes.fr/fr/chambres-regionales-et-territoriales/role-et-activites" },
  "ofgl": { texte: "Observatoire des finances et de la gestion publique locales, data.ofgl.fr", url: "https://data.ofgl.fr/pages/accueil/" },
  "csg": { texte: "Définition de l'Insee, insee.fr", url: "https://www.insee.fr/fr/metadonnees/definition/c1956" },
  "crds": { texte: "CSG et CRDS, economie.gouv.fr", url: "https://www.economie.gouv.fr/particuliers/impots-et-fiscalite/gerer-mes-autres-impots-et-taxes/csg-et-crds-comment-ca-fonctionne" },
  "ars": { texte: "Les agences régionales de santé, vie-publique.fr", url: "https://www.vie-publique.fr/fiches/37936-quel-est-le-role-des-agences-regionales-de-sante-ars" },
  "rsa": { texte: "Le revenu de solidarité active, fiche de la DREES", url: "https://drees.solidarites-sante.gouv.fr/sites/default/files/2025-12/MS2025%20-%20Fiche%2023%20-%20Le%20revenu%20de%20solidarit%C3%A9%20active%20(RSA).pdf" },
  "apl": { texte: "Aide personnalisée au logement, service-public.gouv.fr", url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F12006" },
  "caf": { texte: "La branche Famille de la sécurité sociale, caf.fr", url: "https://www.caf.fr/sites/default/files/medias/cnaf/Nous_connaitre/qui%20sommes%20nous/CNAF_BFF_2022_BaT%20basse%20def.pdf" },
  "cpam": { texte: "Sécurité sociale et Assurance Maladie, ameli.fr", url: "https://www.assurance-maladie.ameli.fr/qui-sommes-nous/organisation/securite-sociale" },
  "urssaf": { texte: "Les branches de la sécurité sociale, vie-publique.fr", url: "https://www.vie-publique.fr/fiches/24139-quentend-par-branches-de-la-securite-sociale" },
  "ehpad": { texte: "Le rôle de l'ARS auprès des Ehpad, ars.sante.fr", url: "https://www.hauts-de-france.ars.sante.fr/lessentiel-sur-le-role-de-lars-en-matiere-de-financement-des-ehpad-et-de-prise-en-charge-des" },
  "ccas": { texte: "Action sociale et santé, collectivites-locales.gouv.fr", url: "https://www.collectivites-locales.gouv.fr/animer-les-territoires/services-la-population/les-services-publics-locaux/action-sociale-et-sante" },
  "sdis": { texte: "Le financement des services d'incendie et de secours, vie-publique.fr", url: "https://www.vie-publique.fr/files/rapport/pdf/288276.pdf" },
  "scot": { texte: "Le SCoT, ecologie.gouv.fr", url: "https://www.ecologie.gouv.fr/politiques-publiques/scot-projet-strategique-partage-lamenagement-dun-territoire" },
  "plu": { texte: "Les plans locaux d'urbanisme, collectivites-locales.gouv.fr", url: "https://www.collectivites-locales.gouv.fr/animer-les-territoires/environnement-et-urbanisme/les-regles-durbanisme/les-documents-durbanisme-et-les-regles-generales-durbanisme/les-plans-locaux-durbanisme" },
  "journal officiel": { texte: "Entrée en vigueur des lois, legifrance.gouv.fr", url: "https://www.legifrance.gouv.fr/contenu/menu/autour-de-la-loi/legislatif-et-reglementaire/application-des-lois", relu: RELU_28 },
  "abstention": { texte: "La signification de l'abstention, vie-publique.fr (et fiche n° 56 de l'Assemblée nationale pour les députés)", url: "https://www.vie-publique.fr/fiches/23958-quelle-est-la-signification-de-labstention", relu: RELU_28 },
  "mandat": { texte: "Les différentes élections en France, vie-publique.fr", url: "https://www.vie-publique.fr/fiches/23949-quelles-sont-les-differentes-elections-en-france", relu: RELU_28 },
  "encours de dette": { texte: "Dette et trésorerie des communes, data.ofgl.fr", url: "https://data.ofgl.fr/pages/analyse-communes-4/", relu: RELU_28 },
  "groupe parlementaire": { texte: "Les groupes politiques (fiche n° 8 de l'Assemblée nationale)", url: "https://www.assemblee-nationale.fr/dyn/synthese/deputes-groupes-parlementaires/les-groupes-politiques", relu: RELU_28 },
  "adjoint au maire": { texte: "Les adjoints au maire, collectivites-locales.gouv.fr", url: "https://www.collectivites-locales.gouv.fr/connaitre-les-acteurs-et-les-institutions/elus-locaux/les-adjoints-au-maire", relu: RELU_28 },
  "séance": { texte: "La séance plénière (fiche n° 50 de l'Assemblée nationale)", url: "https://www.assemblee-nationale.fr/dyn/contenu/telechargement/629125/file/Fiche%2050%20-%20La%20s%C3%A9ance%20pl%C3%A9ni%C3%A8re.pdf", relu: RELU_28 },
  "plfr": { texte: "La loi de finances rectificative, vie-publique.fr", url: "https://www.vie-publique.fr/fiches/21865-quest-ce-quun-collectif-budgetaire-une-loi-de-finances-rectificative", relu: RELU_28 },
  "lolf": { texte: "Guide pratique de la LOLF, budget.gouv.fr", url: "https://www.budget.gouv.fr/documentation/file-download/522", relu: RELU_28 },
  "cmp": { texte: "La commission mixte paritaire, vie-publique.fr", url: "https://www.vie-publique.fr/fiches/19529-procedure-legislative-vote-bloque-493-commission-mixte-paritaire-cmp", relu: RELU_28 },
  "qe": { texte: "Les questions (fiche n° 63 de l'Assemblée nationale)", url: "https://www.assemblee-nationale.fr/dyn/synthese/fonctionnement-assemblee-nationale/evaluation-politiques-publiques-controle-gouvernement/les-questions", relu: RELU_28 },
  "cnil": { texte: "La CNIL, c'est quoi ?, cnil.fr", url: "https://www.cnil.fr/fr/cnil-direct/question/la-cnil-cest-quoi", relu: RELU_28 },
  "rapporteur": { texte: "L'examen des textes en commission (fiche n° 49 de l'Assemblée nationale)", url: "https://www.assemblee-nationale.fr/dyn/synthese/fonctionnement-assemblee-nationale/travail-legislatif/l-examen-des-textes-en-commission", relu: RELU_28 },
  "conseiller municipal": { texte: "Le conseil municipal, collectivites-locales.gouv.fr", url: "https://www.collectivites-locales.gouv.fr/connaitre-les-acteurs-et-les-institutions/structures-territoriales/les-communes/le-conseil-municipal", relu: RELU_28 },
  "insee": { texte: "Connaître l'Insee, insee.fr", url: "https://www.insee.fr/fr/information/1302198", relu: RELU_28 },
  "hatvp": { texte: "Publicité des déclarations, hatvp.fr", url: "https://www.hatvp.fr/la-haute-autorite/la-diffusion-dune-culture-de-lintegrite/promouvoir-la-transparence/", relu: RELU_28 },
  "tva": { texte: "Tout savoir sur la TVA, economie.gouv.fr", url: "https://economie.gouv.fr/facileco/tva-taxe-valeur-ajoutee-definition", relu: RELU_28 },
  "ocde": { texte: "L'OCDE, oecd.org", url: "https://www.oecd.org/fr.html", relu: RELU_28 },
  "pac": { texte: "La politique agricole commune en bref, Commission européenne", url: "https://agriculture.ec.europa.eu/common-agricultural-policy/cap-overview/cap-glance_fr", relu: RELU_28 },
  "ter": { texte: "Les TER et l'ouverture à la concurrence, Cour des comptes", url: "https://www.ccomptes.fr/sites/default/files/2024-09/20240920-S2024-0663-TER-et-ouverture-a-concurrence.pdf", relu: RELU_28 },
  "fctva": { texte: "Le fonds de compensation pour la TVA, collectivites-locales.gouv.fr", url: "https://www.collectivites-locales.gouv.fr/gerer-les-finances-publiques-locales/execution-des-recettes-et-des-depenses-locales/recettes-locales/dotations/soutien-linvestissement-local-dpv-detr-fctva/fonds-de-compensation-pour-la-taxe-sur-la", relu: RELU_28 },
  "plh": { texte: "Le programme local de l'habitat, collectivites-locales.gouv.fr", url: "https://www.collectivites-locales.gouv.fr/animer-les-territoires/services-la-population/les-services-publics-locaux/lhabitat-et-le-logement/le-programme-local-de-lhabitat-plh", relu: RELU_28 },
  /* Sigles (porteur, 27/12/2026) : même règle pour tous. Un parti : son nom dans la publication de la CNCCFP. Un groupe : son nom à l'Assemblée. Aucune date de création, faute de source officielle lue pour chacun. */
  "ps": PARTI,
  "lr": PARTI,
  "rn": PARTI,
  "lfi": PARTI,
  "eelv": PARTI,
  "pcf": PARTI,
  "modem": PARTI,
  "udi": PARTI,
  "epr": GROUPE,
  "hor": GROUPE,
  "dem": GROUPE,
  "gdr": GROUPE,
  "liot": GROUPE,
  "soc": GROUPE,
  "dr": GROUPE,
  "ecos": GROUPE,
  "udr": GROUPE,
  "groupe rn": GROUPE,
  "lfi-nfp": GROUPE,
});
/* Ce qui reste à sourcer. La liste ne peut que raccourcir : un mot neuf sans source fait échouer references-mots.test.mjs. */
export const MOTS_SANS_SOURCE = Object.freeze([]);
/* Le jour où les références et les définitions ont été relues sur leurs sources : écrit sur les cartes à partager. */
export const REFERENCES_RELUES_LE = "2026-12-26";
/* Un mot relu plus tard porte sa propre date (`relu`). */
export const dateDeRelecture = cle => REFERENCES_MOTS[cle]?.relu ?? (Object.hasOwn(REFERENCES_DICO, cle) ? REFERENCES_DICO[cle].relu ?? "2026-12-27" : REFERENCES_RELUES_LE);
/* `referenceDuMot` : le quiz et les cartes. `sourceDuMot` : le dictionnaire, tous les mots sourcés. */
export const referenceDuMot = cle => (Object.hasOwn(REFERENCES_MOTS, cle) ? REFERENCES_MOTS[cle] : null);
export const sourceDuMot = cle => referenceDuMot(cle) ?? (Object.hasOwn(REFERENCES_DICO, cle) ? REFERENCES_DICO[cle] : null);
