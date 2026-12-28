/* LA LANGUE DU CITOYEN — une seule table, pour ne pas refaire l'erreur du
 * monolithe : `DEFS` et `DICO` y coexistent, redefinissent en partie les memes
 * mots (delegation, scrutin, enquete publique...) avec des textes qui ont
 * fini par diverger. Ici, une seule cle par mot, et le composant <Mot> comme
 * le futur ecran "Comprendre" (s'il existe un jour) liront la meme table.
 *
 * CHAQUE DEFINITION EST EXACTE SUR LE PLAN INSTITUTIONNEL, PAS SIMPLIFIEE
 * JUSQU'A DEVENIR FAUSSE. Deux ou trois phrases, jamais un cours. Aucun mot
 * ne nomme une personne ni un camp — la neutralite du produit et l'interdiction
 * de ranger des territoires ou des personnes s'appliquent aussi au glossaire. */
export const GLOSSAIRE = {
  /* 26/11/2026 (porteur : « les termes essentiels manquants », niveau 15 ans). Quinze mots de base de la vie
     publique. Chaque définition évite de citer son propre mot : sinon le quiz « quel mot ? » ne peut pas la poser. */
  "navette parlementaire": {
    titre: "Navette parlementaire",
    corps: "Aller-retour d'un texte de loi entre l'Assemblée nationale et le Sénat, jusqu'à ce que les deux votent exactement la même version. Pour la plupart des lois, si le désaccord dure, le gouvernement peut demander à l'Assemblée nationale de trancher.",
  },
  "scrutin uninominal": {
    titre: "Scrutin uninominal",
    corps: "Mode d'élection où l'on vote pour une seule personne, et non pour une liste. Les législatives et la présidentielle se votent ainsi, en deux tours.",
  },
  "scrutin proportionnel": {
    titre: "Scrutin proportionnel",
    corps: "Mode d'élection où chaque liste obtient un nombre de sièges en rapport avec sa part des voix. Les élections européennes se votent ainsi en France.",
  },
  constitution: {
    titre: "Constitution",
    corps: "Texte qui fixe les règles de base de l'État : qui fait la loi, qui gouverne, qui juge, et les droits de chacun. Celle de la France date du 4 octobre 1958.",
  },
  promulgation: {
    titre: "Promulgation",
    corps: "Signature, par le président de la République, d'une loi que le Parlement a votée, pour qu'elle puisse s'appliquer. Il a quinze jours pour le faire, et peut demander au Parlement de voter le texte une nouvelle fois.",
  },
  "journal officiel": {
    titre: "Journal officiel (JO)",
    corps: "Publication de l'État où paraissent les lois et les décrets. Un texte s'applique à la date qu'il prévoit, ou sinon le lendemain de sa parution.",
  },
  "suffrage universel": {
    titre: "Suffrage universel",
    corps: "Droit de vote de tous les citoyens majeurs, sans condition de fortune ni de diplôme. En France, les femmes ont obtenu ce droit en 1944 et ont voté pour la première fois en 1945.",
  },
  "vote blanc": {
    titre: "Vote blanc",
    corps: "Bulletin vide, ou enveloppe vide, mis dans l'urne pour dire qu'on ne choisit aucun candidat. Depuis 2014, il est compté à part, mais pas dans les suffrages exprimés : il ne change pas le résultat.",
  },
  procuration: {
    titre: "Procuration",
    corps: "Démarche qui permet à un électeur absent le jour de l'élection de confier son choix à un autre électeur, qui votera à sa place. Elle se demande en ligne, puis se valide au commissariat, à la gendarmerie ou au consulat ; avec une identité numérique certifiée, tout se fait en ligne.",
  },
  dissolution: {
    titre: "Dissolution",
    corps: "Décision du président de la République de mettre fin avant terme au mandat des députés, ce qui entraîne de nouvelles élections législatives. Il ne peut pas recommencer dans l'année qui suit ces élections.",
  },
  gouvernement: {
    titre: "Gouvernement",
    corps: "Le Premier ministre et les ministres. Il conduit la politique de la nation, et l'Assemblée nationale peut le renverser par une motion de censure.",
  },
  "premier ministre": {
    titre: "Premier ministre",
    corps: "Chef du gouvernement, nommé par le président de la République. Il dirige l'action du gouvernement et propose les noms de ceux qui en feront partie.",
  },
  "president de la republique": {
    titre: "Président de la République",
    corps: "Chef de l'État, élu au suffrage universel direct pour cinq ans. Il nomme le Premier ministre, peut dissoudre l'Assemblée nationale et est le chef des armées.",
  },
  abstention: {
    titre: "Abstention",
    corps: "À une élection, fait de ne pas aller voter quand on est inscrit sur les listes électorales. Pour un député, c'est ne voter ni pour ni contre : l'une des trois positions de vote à l'Assemblée nationale.",
  },
  "conseil des ministres": {
    titre: "Conseil des ministres",
    corps: "Réunion du gouvernement chaque semaine, présidée par le président de la République. On y adopte les projets de loi et certains décrets.",
  },
  circonscription: {
    titre: "Circonscription",
    corps: "Territoire dans lequel les électeurs élisent un député à l'Assemblée nationale. La France en compte 577. Une commune peut être partagée entre plusieurs circonscriptions.",
  },
  mandat: {
    titre: "Mandat",
    corps: "Durée pendant laquelle un élu exerce la fonction pour laquelle il a été élu. Elle est fixée par la Constitution ou par la loi, pas par l'élu lui-même.",
  },
  exercice: {
    titre: "Exercice budgétaire",
    corps: "Année de référence sur laquelle une collectivité prévoit puis exécute ses recettes et dépenses. Un même montant peut différer d'un exercice à l'autre : ce n'est jamais un chiffre figé dans le temps.",
  },
  "encours de dette": {
    titre: "Encours de dette",
    corps: "Montant des emprunts et des dettes qu'une collectivité doit encore rembourser à la fin de l'année. Rapporté aux recettes de fonctionnement, il donne un ordre de grandeur, pas une alerte.",
  },
  "scrutin solennel": {
    titre: "Scrutin solennel",
    corps: "Vote à l'Assemblée nationale portant sur l'ensemble d'un texte (et non sur un article de détail), dont la position de chaque député est enregistrée et publiée officiellement.",
  },
  "groupe parlementaire": {
    titre: "Groupe parlementaire",
    corps: "Formation qui réunit des parlementaires par affinités politiques, à partir d'un seuil de membres : quinze députés à l'Assemblée nationale. Un groupe est distinct d'un parti, et un parlementaire n'est pas obligé d'en rejoindre un.",
  },
  intercommunalité: {
    titre: "Intercommunalité",
    corps: "Regroupement de communes qui exerce ensemble certaines compétences (transports, déchets, eau…). À partir de 1 000 habitants, ses conseillers sont élus sur le bulletin des municipales ; en dessous, des conseillers municipaux y siègent.",
  },
  "conseil départemental": {
    titre: "Conseil départemental",
    corps: "Assemblée élue du département. Elle décide notamment des collèges, des routes départementales et d'une partie des aides sociales.",
  },
  "conseil régional": {
    titre: "Conseil régional",
    corps: "Assemblée élue de la région. Elle décide notamment des lycées, des trains express régionaux et de la formation professionnelle.",
  },
  "adjoint au maire": {
    titre: "Adjoint au maire",
    corps: "Conseiller municipal élu par le conseil pour exercer des fonctions déléguées par le maire. Le nombre d'adjoints ne peut pas dépasser 30 % de l'effectif légal du conseil, sauf exception dans les grandes villes.",
  },
  "assemblée nationale": {
    titre: "Assemblée nationale",
    corps: "Une des deux chambres du Parlement. Ses membres, les députés, sont élus directement dans les circonscriptions. Elle vote la loi avec le Sénat et contrôle l'action du gouvernement.",
  },
  "sénat": {
    titre: "Sénat",
    corps: "Chambre du Parlement élue au suffrage indirect, en grande partie par des élus locaux. Ses membres, les sénateurs, sont choisis par un collège de grands électeurs, composé de députés, de sénateurs et d'élus locaux : conseillers régionaux, conseillers départementaux et délégués des conseils municipaux. Il vote la loi avec l'Assemblée nationale.",
  },
  scrutin: {
    titre: "Scrutin",
    corps: "Vote organisé sur un texte ou une proposition. Lorsqu'il est public, la position de chaque député est enregistrée et publiée : c'est ce qui permet de savoir comment il a voté.",
  },
  séance: {
    titre: "Séance",
    corps: "Réunion au cours de laquelle une assemblée débat et vote sur les textes inscrits à son ordre du jour.",
  },
  "ordre du jour": {
    titre: "Ordre du jour",
    corps: "Liste des textes qu'une assemblée doit examiner pendant une séance, fixée à l'avance et modifiable.",
  },
  subvention: {
    titre: "Subvention",
    corps: "Somme versée par l'État ou une collectivité pour aider à financer un projet ou une activité, sans contrepartie directe de biens ou de services. Elle ne couvre souvent qu'une partie du coût total.",
  },
  investissement: {
    titre: "Investissement",
    corps: "Dépense qui crée ou améliore un bien durable : route, école, équipement. Elle se distingue du fonctionnement, qui couvre les dépenses courantes.",
  },
  fonctionnement: {
    titre: "Fonctionnement",
    corps: "Dépenses courantes d'une collectivité ou de l'État : salaires, énergie, entretien, fournitures. Elles reviennent chaque année, à la différence de l'investissement.",
  },
  préfet: {
    titre: "Préfet",
    corps: "Représentant de l'État dans un département ou une région. Il fait appliquer la loi au niveau local et contrôle la légalité des décisions des collectivités. Il n'est pas élu.",
  },
  /* SIGLES DE LA VIE PUBLIQUE (30/10/2026). Titres et définitions vérifiés contre les
     textes et les sites officiels ; les sigles de partis politiques n'y figurent pas
     (règle « aucun mot ne nomme un camp »). */
  an: {
    titre: "AN (Assemblée nationale)",
    corps: "Abréviation de l'Assemblée nationale, l'une des deux chambres du Parlement. Ses députés sont élus directement dans les circonscriptions.",
  },
  pjl: {
    titre: "PJL (projet de loi)",
    corps: "Texte de loi présenté par le gouvernement et déposé devant le Parlement. Il se distingue de la proposition de loi, qui vient des parlementaires.",
  },
  ppl: {
    titre: "PPL (proposition de loi)",
    corps: "Texte de loi déposé par des parlementaires, et non par le gouvernement. Il suit ensuite la même procédure parlementaire qu'un projet de loi.",
  },
  plf: {
    titre: "PLF (projet de loi de finances)",
    corps: "Texte que le gouvernement dépose chaque année, à l'automne, pour fixer les recettes et les dépenses de l'État pour l'année suivante.",
  },
  plfr: {
    titre: "PLFR (projet de loi de finances rectificative)",
    corps: "Texte qui modifie en cours d'année le budget de l'État voté dans la loi de finances.",
  },
  plfss: {
    titre: "PLFSS (projet de loi de financement de la sécurité sociale)",
    corps: "Texte que le gouvernement dépose chaque année, à l'automne, pour fixer les recettes et les dépenses de la sécurité sociale.",
  },
  lolf: {
    titre: "LOLF (loi organique relative aux lois de finances)",
    corps: "Loi organique de 2001, appliquée au budget de l'État depuis le 1er janvier 2006. Elle présente le budget par missions, programmes et actions.",
  },
  "loi organique": {
    titre: "Loi organique",
    corps: "Loi qui précise l'application de la Constitution sur un point donné. Elle suit une procédure plus stricte qu'une loi ordinaire, et le Conseil constitutionnel la contrôle avant sa promulgation.",
  },
  "49.3": {
    titre: "49.3 (article 49, alinéa 3 de la Constitution)",
    corps: "Le Premier ministre engage la responsabilité du gouvernement sur un texte, qui est alors adopté sans vote, sauf si une motion de censure est votée. Cette procédure peut être utilisée sans limite pour le budget et le financement de la sécurité sociale, et pour un autre texte par session ordinaire.",
  },
  "motion de censure": {
    titre: "Motion de censure",
    corps: "Texte déposé par des députés pour renverser le gouvernement. Elle doit être votée à la majorité des membres de l'Assemblée nationale pour aboutir.",
  },
  cmp: {
    titre: "CMP (commission mixte paritaire)",
    corps: "Commission de sept députés et sept sénateurs chargée de chercher un texte commun lorsque les deux assemblées ne se sont pas mises d'accord.",
  },
  amendement: {
    titre: "Amendement",
    corps: "Proposition de modification d'un texte en cours d'examen. Un parlementaire ou le gouvernement peut en déposer, et il est voté ou rejeté.",
  },
  qag: {
    titre: "QAG (questions au gouvernement)",
    corps: "Temps de séance où des parlementaires interrogent oralement les membres du gouvernement. Les questions et les réponses sont publiées au compte rendu.",
  },
  qe: {
    titre: "QE (question écrite)",
    corps: "Question posée par écrit par un parlementaire à un ministre. La réponse est publiée au Journal officiel.",
  },
  qpc: {
    titre: "QPC (question prioritaire de constitutionnalité)",
    corps: "Question posée au cours d'un procès pour contester une loi en vigueur au motif qu'elle porte atteinte aux droits et libertés garantis par la Constitution. Applicable depuis le 1er mars 2010.",
  },
  cc: {
    titre: "CC (Conseil constitutionnel)",
    corps: "Institution qui veille à la conformité des lois à la Constitution. Elle examine les lois organiques avant leur promulgation et peut être saisie des autres lois.",
  },
  ce: {
    titre: "CE (Conseil d'État)",
    corps: "Juridiction administrative suprême, qui conseille aussi le gouvernement. Il donne son avis sur les projets de loi et d'ordonnance.",
  },
  cese: {
    titre: "CESE (Conseil économique, social et environnemental)",
    corps: "Assemblée consultative composée de représentants de la société civile. Elle donne des avis sur les projets de loi et sur les questions économiques, sociales et environnementales.",
  },
  cnil: {
    titre: "CNIL (Commission nationale de l'informatique et des libertés)",
    corps: "Autorité administrative indépendante qui veille à la protection des données personnelles, dans les fichiers publics comme privés.",
  },
  "commission permanente": {
    titre: "Commission permanente",
    corps: "Groupe de parlementaires spécialisé dans un domaine, comme les finances ou les lois. Un texte y est examiné avant d'arriver dans l'hémicycle.",
  },
  "commission d'enquête": {
    titre: "Commission d'enquête",
    corps: "Groupe de parlementaires créé pour enquêter sur des faits précis, ou sur la gestion d'un service public ou d'une entreprise nationale. Elle peut entendre des personnes et demander des documents.",
  },
  "procédure accélérée": {
    titre: "Procédure accélérée",
    corps: "Le gouvernement peut demander qu'un texte ne soit examiné qu'une fois par assemblée, avant la commission mixte paritaire. Elle est prévue par l'article 45 de la Constitution.",
  },
  ordonnance: {
    titre: "Ordonnance",
    corps: "Texte pris par le gouvernement dans un domaine que le Parlement lui a délégué par une loi. Elle n'a valeur de loi qu'une fois ratifiée par le Parlement.",
  },
  "décret": {
    titre: "Décret",
    corps: "Texte réglementaire pris par le Premier ministre ou par le président de la République. Il précise l'application d'une loi, ou porte sur une matière que la Constitution ne réserve pas à la loi.",
  },
  rapporteur: {
    titre: "Rapporteur",
    corps: "Parlementaire désigné par sa commission pour étudier un texte et présenter un rapport. Il peut aussi proposer des amendements.",
  },
  referendum: {
    titre: "Référendum",
    corps: "Vote direct des électeurs sur une question. La Constitution en prévoit les cas, notamment à son article 11.",
  },
  maire: {
    titre: "Maire",
    corps: "Élu à la tête de la commune. Il exécute les délibérations du conseil municipal, et il est officier d'état civil.",
  },
  "conseiller municipal": {
    titre: "Conseiller municipal",
    corps: "Élu du conseil municipal. Le conseil vote le budget de la commune et délibère sur ses affaires.",
  },
  "conseiller départemental": {
    titre: "Conseiller départemental",
    corps: "Élu du conseil départemental, qui représente un canton. Le département gère notamment l'aide sociale et les collèges.",
  },
  bp: {
    titre: "BP (budget primitif)",
    corps: "Budget voté par la collectivité pour une année : au plus tard le 15 avril de cette année, ou le 30 avril quand le conseil vient d'être renouvelé. Il peut être modifié ensuite par des décisions modificatives.",
  },
  ca: {
    titre: "CA (compte administratif)",
    corps: "Bilan de l'année écoulée : ce que la collectivité a réellement dépensé et encaissé, voté par son conseil. À partir des comptes 2026, le compte financier unique le remplace, avec le compte de gestion du comptable public.",
  },
  dgf: {
    titre: "DGF (dotation globale de fonctionnement)",
    corps: "Somme versée par l'État aux collectivités territoriales pour leur fonctionnement, sans affectation précise.",
  },
  epci: {
    titre: "EPCI (établissement public de coopération intercommunale)",
    corps: "Structure qui regroupe plusieurs communes pour exercer des compétences en commun : communauté de communes, communauté d'agglomération, communauté urbaine ou métropole.",
  },
  crc: {
    titre: "CRC (chambre régionale des comptes)",
    corps: "Juridiction financière qui contrôle les comptes et la gestion des collectivités et des établissements publics de sa région. Elle ne se prononce pas sur l'opportunité de leurs choix.",
  },
  ofgl: {
    titre: "OFGL (Observatoire des finances et de la gestion publique locales)",
    corps: "Organisme qui publie des données sur les finances des collectivités locales, à partir des comptes publiés par la direction générale des Finances publiques.",
  },
  insee: {
    titre: "INSEE (Institut national de la statistique et des études économiques)",
    corps: "Direction générale du ministère de l'Économie et des Finances. Il collecte, analyse et publie des statistiques sur l'économie, la société et les territoires français, dont le recensement de la population.",
  },
  hatvp: {
    titre: "HATVP (Haute Autorité pour la transparence de la vie publique)",
    corps: "Autorité indépendante qui reçoit et contrôle les déclarations de certains responsables publics, et qui publie une partie de ces déclarations.",
  },
  tva: {
    titre: "TVA (taxe sur la valeur ajoutée)",
    corps: "Impôt indirect sur la consommation. Les entreprises le collectent et le reversent à l'État ; c'est l'acheteur final qui le supporte, dans le prix payé.",
  },
  csg: {
    titre: "CSG (contribution sociale généralisée)",
    corps: "Prélèvement sur la plupart des revenus, qui finance la protection sociale. Son taux varie selon le type de revenu et la situation de la personne.",
  },
  crds: {
    titre: "CRDS (contribution pour le remboursement de la dette sociale)",
    corps: "Prélèvement sur une assiette proche de celle de la CSG, destiné à rembourser la dette de la sécurité sociale.",
  },
  ars: {
    titre: "ARS (agence régionale de santé)",
    corps: "Établissement public de l'État, présent dans chaque région, qui organise l'offre de santé et régule l'hôpital et les soins de ville.",
  },
  ue: {
    titre: "UE (Union européenne)",
    corps: "Union politique et économique d'États européens. Ses règles s'imposent en partie au droit national.",
  },
  ocde: {
    titre: "OCDE (Organisation de coopération et de développement économiques)",
    corps: "Organisation internationale d'États, qui publie des analyses et des statistiques comparées sur l'économie et les politiques publiques.",
  },
  pac: {
    titre: "PAC (politique agricole commune)",
    corps: "Politique commune aux pays de l'Union européenne. Elle soutient l'agriculture, en particulier le revenu des agriculteurs, avec des aides financées par le budget européen.",
  },
  rsa: {
    titre: "RSA (revenu de solidarité active)",
    corps: "Prestation sociale qui complète les revenus des personnes sans ressources suffisantes. Il est versé par la caisse d'allocations familiales ou la Mutualité sociale agricole, et financé par les départements, sauf dans quelques-uns où l'État a pris le relais, comme la Seine-Saint-Denis.",
  },
  apl: {
    titre: "APL (aide personnalisée au logement)",
    corps: "Aide versée pour réduire le loyer, ou la redevance d'un logement en établissement, selon les revenus et la situation du ménage.",
  },
  caf: {
    titre: "CAF (caisse d'allocations familiales)",
    corps: "Organisme qui verse les prestations familiales et certaines aides au logement, dans chaque département.",
  },
  cpam: {
    titre: "CPAM (caisse primaire d'assurance maladie)",
    corps: "Organisme de la sécurité sociale qui rembourse les soins des salariés, des indépendants et des autres assurés du régime général, dans chaque département.",
  },
  urssaf: {
    titre: "URSSAF (Unions de recouvrement des cotisations de sécurité sociale et d'allocations familiales)",
    corps: "Organisme qui encaisse les cotisations sociales des employeurs et des travailleurs indépendants.",
  },
  ehpad: {
    titre: "EHPAD (établissement d'hébergement pour personnes âgées dépendantes)",
    corps: "Établissement qui accueille des personnes âgées en perte d'autonomie, avec un hébergement et des soins.",
  },
  ter: {
    titre: "TER (train express régional)",
    corps: "Transport régional, par train ou par car, organisé par la région, qui décide des dessertes et des tarifs. En Île-de-France, les trains régionaux portent le nom de Transilien.",
  },
  ccas: {
    titre: "CCAS (centre communal d'action sociale)",
    corps: "Établissement public rattaché à la commune, qui mène son action sociale locale : aide aux personnes en difficulté, aide aux personnes âgées.",
  },
  detr: {
    titre: "DETR (dotation d'équipement des territoires ruraux)",
    corps: "Subvention versée par l'État à des communes et intercommunalités rurales pour financer des équipements.",
  },
  dsil: {
    titre: "DSIL (dotation de soutien à l'investissement local)",
    corps: "Aide de l'État aux communes et à leurs groupements pour financer des travaux : rénovation énergétique, écoles, mises aux normes. Elle est attribuée projet par projet.",
  },
  dpv: {
    titre: "DPV (dotation politique de la ville)",
    corps: "Aide de l'État aux communes en difficulté qui comptent des quartiers prioritaires. Elle passe par une convention signée avec le préfet du département.",
  },
  "délégation": {
    titre: "Délégation parlementaire",
    corps: "Groupe de députés ou de sénateurs chargé de suivre un sujet dans la durée, comme les droits des femmes ou les collectivités territoriales. Elle informe son assemblée et publie des rapports ; elle n'examine pas les textes à la place des commissions.",
  },
  fctva: {
    titre: "FCTVA (fonds de compensation pour la TVA)",
    corps: "Aide de l'État aux collectivités. Elle compense, à un taux fixe, la TVA payée sur leurs dépenses d'investissement et qu'elles ne peuvent pas récupérer autrement.",
  },
  sdis: {
    titre: "SDIS (service départemental d'incendie et de secours)",
    corps: "Établissement public du département qui organise les pompiers et les secours. Il est financé en partie par les communes et le département.",
  },
  plh: {
    titre: "PLH (programme local de l'habitat)",
    corps: "Document par lequel une intercommunalité programme sa politique du logement : logements à construire, amélioration du parc existant, réponses aux personnes mal logées.",
  },
  scot: {
    titre: "SCOT (schéma de cohérence territoriale)",
    corps: "Document d'urbanisme qui fixe les grandes orientations d'aménagement d'un territoire regroupant plusieurs communes, pour plusieurs années.",
  },
  plu: {
    titre: "PLU (plan local d'urbanisme)",
    corps: "Document qui fixe, à l'échelle d'une commune ou d'une intercommunalité, les règles d'utilisation des sols et de construction.",
  },
  /* SIGLES DE PARTIS (30/10/2026, arbitrage du CEO). Définitions factuelles seulement :
     nom, date de création, renommage. Aucun qualificatif de camp, aucun nom de dirigeant.
     Le sigle LFI et le sigle EPR ont aussi un autre sens : la définition le dit. */
  ps: {
    titre: "PS (Parti socialiste)",
    corps: "Formation politique française. La commission des comptes de campagne et des financements politiques (CNCCFP) publie ses comptes chaque année. Un parti et un groupe parlementaire sont deux choses différentes : voir « Groupe parlementaire ».",
  },
  lr: {
    titre: "LR (Les Républicains)",
    corps: "Formation politique française. La commission des comptes de campagne et des financements politiques (CNCCFP) publie ses comptes chaque année. Un parti et un groupe parlementaire sont deux choses différentes : voir « Groupe parlementaire ».",
  },
  rn: {
    titre: "RN (Rassemblement national)",
    corps: "Formation politique française. La commission des comptes de campagne et des financements politiques (CNCCFP) publie ses comptes chaque année. Un parti et un groupe parlementaire sont deux choses différentes : voir « Groupe parlementaire ».",
  },
  lfi: {
    titre: "LFI (La France insoumise)",
    corps: "Formation politique française. La commission des comptes de campagne et des financements politiques (CNCCFP) publie ses comptes chaque année. Un parti et un groupe parlementaire sont deux choses différentes : voir « Groupe parlementaire ». Le sigle LFI désigne aussi, dans le budget de l'État, la loi de finances initiale : le contexte indique lequel est visé.",
  },
  eelv: {
    titre: "EELV (Europe Écologie Les Verts)",
    corps: "Formation politique française. La commission des comptes de campagne et des financements politiques (CNCCFP) publie ses comptes chaque année. Elle y figure aussi sous le nom « Les Écologistes ». Un parti et un groupe parlementaire sont deux choses différentes : voir « Groupe parlementaire ».",
  },
  epr: {
    titre: "EPR (Ensemble pour la République)",
    corps: "Sigle du groupe parlementaire « Ensemble pour la République » à l'Assemblée nationale (17e législature). Un groupe et un parti sont deux choses différentes : voir « Groupe parlementaire ». Le sigle EPR désigne aussi, dans un autre domaine, un type de réacteur nucléaire : le contexte indique lequel est visé.",
  },
  pcf: {
    titre: "PCF (Parti communiste français)",
    corps: "Formation politique française. La commission des comptes de campagne et des financements politiques (CNCCFP) publie ses comptes chaque année. Un parti et un groupe parlementaire sont deux choses différentes : voir « Groupe parlementaire ».",
  },
  modem: {
    titre: "MoDem (Mouvement démocrate)",
    corps: "Formation politique française. La commission des comptes de campagne et des financements politiques (CNCCFP) publie ses comptes chaque année. Un parti et un groupe parlementaire sont deux choses différentes : voir « Groupe parlementaire ».",
  },
  /* SIGLES DE GROUPES DE L'ASSEMBLEE (30/10/2026, sprint v10, bloc F). Verifies sur
     datan.fr (pages des groupes de la 17e legislature) le 30/10/2026. Meme regle : nom,
     date de formation, nom precedent ; aucun qualificatif, aucun dirigeant. */
  hor: {
    titre: "HOR (Horizons & Indépendants)",
    corps: "Sigle du groupe parlementaire « Horizons & Indépendants » à l'Assemblée nationale (17e législature). Un groupe et un parti sont deux choses différentes : voir « Groupe parlementaire ».",
  },
  dem: {
    titre: "DEM (Les Démocrates)",
    corps: "Sigle du groupe parlementaire « Les Démocrates » à l'Assemblée nationale (17e législature). Un groupe et un parti sont deux choses différentes : voir « Groupe parlementaire ».",
  },
  gdr: {
    titre: "GDR (Gauche démocrate et républicaine)",
    corps: "Sigle du groupe parlementaire « Gauche démocrate et républicaine » à l'Assemblée nationale (17e législature). Un groupe et un parti sont deux choses différentes : voir « Groupe parlementaire ».",
  },
  liot: {
    titre: "LIOT (Libertés, indépendants, outre-mer et territoires)",
    corps: "Sigle du groupe parlementaire « Libertés, indépendants, outre-mer et territoires » à l'Assemblée nationale (17e législature). Un groupe et un parti sont deux choses différentes : voir « Groupe parlementaire ».",
  },
  "groupe rn": {
    titre: "RN (groupe Rassemblement National)",
    corps: "Sigle du groupe parlementaire « Rassemblement National » à l'Assemblée nationale (17e législature). Un groupe et un parti sont deux choses différentes : voir « Groupe parlementaire ».",
  },
  "lfi-nfp": {
    titre: "LFI-NFP (La France insoumise - Nouveau Front Populaire)",
    corps: "Sigle du groupe parlementaire « La France insoumise - Nouveau Front Populaire » à l'Assemblée nationale (17e législature). Un groupe et un parti sont deux choses différentes : voir « Groupe parlementaire ».",
  },
  soc: {
    titre: "SOC (Socialistes et apparentés)",
    corps: "Sigle du groupe parlementaire « Socialistes et apparentés » à l'Assemblée nationale (17e législature). Un groupe et un parti sont deux choses différentes : voir « Groupe parlementaire ».",
  },
  dr: {
    titre: "DR (Droite Républicaine)",
    corps: "Sigle du groupe parlementaire « Droite Républicaine » à l'Assemblée nationale (17e législature). Un groupe et un parti sont deux choses différentes : voir « Groupe parlementaire ».",
  },
  ecos: {
    titre: "EcoS (Écologiste et Social)",
    corps: "Sigle du groupe parlementaire « Écologiste et Social » à l'Assemblée nationale (17e législature). Un groupe et un parti sont deux choses différentes : voir « Groupe parlementaire ».",
  },
  udr: {
    titre: "UDR (Union des droites pour la République)",
    corps: "Sigle du groupe parlementaire « Union des droites pour la République » à l'Assemblée nationale (17e législature). Un groupe et un parti sont deux choses différentes : voir « Groupe parlementaire ».",
  },
  udi: {
    titre: "UDI (Union des démocrates et indépendants)",
    corps: "Formation politique française. La commission des comptes de campagne et des financements politiques (CNCCFP) publie ses comptes chaque année. Un parti et un groupe parlementaire sont deux choses différentes : voir « Groupe parlementaire ».",
  },
};

/* Les sigles de partis et de groupes (28/12/2026) : la seule liste. Le mot du jour, le quiz et l'accueil de l'ordinateur ne tirent jamais un de ces mots.
 * Avant, le mot du jour les reconnaissait à leur première phrase ; elle a changé, et un parti pouvait redevenir le mot du jour. */
export const SIGLES_POLITIQUES = Object.freeze(["ps", "lr", "rn", "lfi", "eelv", "epr", "pcf", "modem", "hor", "dem", "gdr", "liot", "soc", "dr", "ecos", "udr", "groupe rn", "lfi-nfp", "udi"]);

/* MOTS_ALIAS : au cas ou un texte affiche emploie une variante du mot (au
 * pluriel, ou avec un article) — la cle de recherche dans MOTS reste unique,
 * l'alias n'est qu'une facilite d'appel depuis un composant. */
/* Une cle n'est un mot que si l'objet la porte EN PROPRE : sans cela, « constructor »
 * ou « __proto__ » (heritees de tout objet) passeraient pour des definitions. */
const estMot = (cle) => typeof cle === "string" && Object.prototype.hasOwnProperty.call(GLOSSAIRE, cle);
export function definition(cle) {
  return estMot(cle) ? GLOSSAIRE[cle] : null;
}
/* Le titre a afficher pour un mot tapable, ou null : un mot sans definition n'est
 * jamais tapable (apps/mobile, Segments). Partage par le site et l'application. */
export function titreDuMot(cle) {
  const m = definition(cle);
  return m ? m.titre : null;
}
/* Les mots definis d'une phrase, une fois chacun, avec leur titre. L'application
 * les affiche SOUS la phrase, chacun dans une zone tactile de 44 px : un mot dans
 * la phrase ne fait que ~21 px de haut (refuse par le parcours navigateur de la CI,
 * 29/10/2026). */
export function motsDuTexte(segments) {
  const vus = new Set();
  const sortie = [];
  for (const s of segments || []) {
    const titre = s && s.mot ? titreDuMot(s.mot) : null;
    if (titre && !vus.has(s.mot)) {
      vus.add(s.mot);
      sortie.push({ mot: s.mot, titre });
    }
  }
  return sortie;
}
