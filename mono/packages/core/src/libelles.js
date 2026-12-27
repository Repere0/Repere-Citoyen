/* LE NOM DE CHAQUE ECRAN, UNE SEULE FOIS — 07/10/2026.
 *
 * Mesure avant ce fichier : le calendrier portait quatre noms (« Ce qui se
 * passe », « Le calendrier », « Ce qui arrive au Parlement », « Au Parlement »),
 * les decisions deux (« Ce qui a ete decide », « Toutes les decisions »),
 * l'accueil deux (« Aujourd'hui » sur le site, « Chez vous » sur le telephone).
 * Un lecteur qui clique « Le calendrier » et arrive sur « Ce qui se passe » se
 * demande s'il est au bon endroit.
 *
 * Le site (barre d'ecrans, boutons d'« Aujourd'hui ») et l'application
 * (en-tetes, boutons de retour, « Aller plus loin ») lisent ces libelles ici.
 * Les TITRES de contenu (« Ce qui se passe prochainement », « D'ou viennent ces
 * informations ? ») restent des phrases-reponses propres a chaque ecran.
 *
 * Decision du porteur (07/10/2026) : l'accueil s'appelle « Aujourd'hui » sur le
 * site ET sur le telephone, et le calendrier « Le calendrier » partout. L'en-tete
 * de contenu mobile « Au Parlement » (au-dessus de « Qu'est-ce qui arrive ? »)
 * reste : c'est une etiquette de contenu, comme « Ce qui se passe prochainement »
 * sur le site, pas le nom de l'ecran. */
export const LIBELLES = Object.freeze({
  /* L'ancien site seulement. Dans l'application, l'onglet est « Ma commune » (porteur, 27/12/2026 ; docs/VOCABULAIRE.md) : le contenu est une commune, pas un jour. */
  aujourdhui: "Aujourd'hui",
  maCommune: "Ma commune",
  decide: "Ce qui a été décidé",
  qui: "Qui décide",
  argent: "Où va l'argent",
  /* Maquettes Stitch (09/11/2026) : l'onglet du budget, sur le téléphone. L'écran garde son titre. */
  finances: "Budget",
  calendrier: "Le calendrier",
  /* 01/12/2026 (porteur, décision C10) : dans la barre d'onglets, « Calendrier » ; l'écran garde « Le calendrier ». */
  calendrierOnglet: "Calendrier",
  /* 26/12/2026 (porteur) : « Budget » et « Démarches » remplacent « Finances » et « Outils », les mots que le citoyen emploie. */
  outils: "Démarches",
  sources: "Sources",
});
