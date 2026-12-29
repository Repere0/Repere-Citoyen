# Parler de Repère

Kit média, version du 29/12/2026. Le même texte que la page `/kit-media` : toute modification se fait dans les deux (`mono/apps/mobile/src/lib/textes/kit-media.json`).

Repère est un décodeur de données publiques, gratuit et sans étiquette politique. Il répond à deux questions pour chaque commune d'Île-de-France : qui décide, et où va l'argent.

Il montre aussi les votes de l'Assemblée nationale, les travaux du Sénat et les dates utiles. Chaque chiffre porte sa source et sa date. Repère est en bêta : c'est un projet citoyen indépendant, encore en test.

Repère ne vend rien. Il n'a ni compte, ni publicité, ni mesure d'audience. Il n'utilise que des données publiques.

## Les chiffres, au 29 décembre 2026

- 1 266 communes couvertes : toute l'Île-de-France, et elle seule.
- 574 députés et 348 sénateurs ont une fiche.
- 29 familles de données suivies. Le 29 décembre, 27 étaient sans anomalie ; les 2 autres le disent sur la page « Couverture des données ».
- 114 mots expliqués dans le dictionnaire, chacun avec une page officielle.
- 19 653 rapports publics référencés depuis 1994, d'après vie-publique.fr.

## Ce que Repère a pour les communes

- Budget 2025 : 1 266 communes sur 1 266.
- Nom du maire : 1 265 sur 1 266.
- Projets aidés par l'État : au moins un pour 1 173 communes. Pour les 93 autres, Repère n'en a trouvé aucun dans la source.
- Délibérations : 16 communes sur 1 266. Les autres ne les publient pas en données ouvertes, ou sans licence déclarée, ou Repère ne les a pas trouvées.

## Cinq des huit principes du Manifeste

- La donnée publique est un droit : Repère la rend facile à trouver.
- Neutre, sans étiquette : aucun élu, aucun parti, aucune commune n'est noté ni recommandé.
- Le local d'abord : la commune, l'intercommunalité, le département.
- Gratuit, sans condition : ni abonnement, ni compte, ni publicité, ni traceur.
- Traçable jusqu'à la source : quand une donnée manque, Repère l'écrit.

## La méthode

- Les sources sont officielles : ministères, Assemblée nationale, Sénat, Observatoire des finances locales, collectivités.
- Sans licence déclarée par le producteur, la donnée n'est pas publiée.
- Un calcul de Repère, comme la médiane des communes de même taille, est annoncé comme un calcul.
- Une collecte automatique relit les sources chaque jour. Si une source ne répond pas, la version précédente reste, avec sa date.

## Les limites connues

- Repère ne couvre pas les autres régions.
- Les comptes des communes sont annuels : 2025 est le dernier exercice publié.
- Aucun niveau d'accessibilité n'est encore établi. Safari sur iPhone et les lecteurs d'écran restent à vérifier.
- Repère peut se tromper. Les erreurs corrigées sont écrites dans un journal public.

## Citer Repère

Toute citation est la bienvenue. Merci d'indiquer « Repère », l'adresse repere-enq.pages.dev et la date de la collecte, écrite sur la page « Couverture des données ».

Pour un chiffre, citez aussi son producteur : son nom est écrit à côté.

Donnez aussi l'adresse de la page et le jour où vous l'avez consultée : une page de Repère change à chaque collecte, et Repère ne garde pas encore d'archive de ses pages.

Exemple : Repère, « Budget » de Melun (Seine-et-Marne), https://repere-enq.pages.dev/finances#melun-77, consulté le 29 décembre 2026. Source du chiffre : OFGL, comptes 2025.

## Les licences

Textes éditoriaux : CC BY-SA 4.0 (attribution + partage à l'identique). Données : leur licence d'origine, indiquée sur chaque source.

Les textes éditoriaux sont ceux que Repère a écrits : le Manifeste, Nos refus, Neutralité 2027, les définitions du dictionnaire et les textes des pages. Un texte repris ailleurs garde sa propre licence.

Le code de Repère est sous licence AGPL-3.0.

- [La licence CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.fr)

## Contact

repere0@protonmail.com. Cette adresse est temporaire. Repère ne commente ni un élu, ni un parti, ni un candidat.

## Pour vérifier

- [Le Manifeste](https://repere-enq.pages.dev/manifeste)
- [Nos refus](https://repere-enq.pages.dev/charte-de-refus)
- [Neutralité 2027](https://repere-enq.pages.dev/neutralite-2027)
- [Les sources et leurs licences](https://github.com/Repere0/Repere-Citoyen/blob/main/docs/SOURCES.md)
- [La couverture des données](https://repere-enq.pages.dev/donnees-etat)
- [Le journal des corrections](https://repere-enq.pages.dev/incidents)

## Pour l'éditeur (pas sur la page)

- Les chiffres sont relevés le 29/12/2026 sur les données en ligne (`etat-donnees.json`, `couverture-idf.json`, `rapports-publics/`). Ils sont écrits à la main : à relire à chaque mise à jour, avec la date du titre.
- 574 députés et 348 sénateurs : audit du 26/12/2026 (`mono/scripts/audit-matching.mjs`).
- Licence des textes : décision du porteur, 29/12/2026. Contact : l'adresse du projet, décision du même jour.
