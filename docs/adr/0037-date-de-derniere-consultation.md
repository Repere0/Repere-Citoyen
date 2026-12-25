# ADR 0037 — Stockage local de la date de dernière consultation

- Date : 25 décembre 2026
- Statut : **proposé**. Le principe est décidé par le porteur (25/12/2026) ; la variante ci-dessous attend son accord. Aucun code avant.
- Amenderait : invariant 2 (contenu de `repere.profil`)

## Le besoin

Dire « ce qui a été publié depuis votre dernière visite, le 20 décembre », sans compte ni serveur.

## Ce qui est gardé

Un seul champ de plus dans `repere.profil` : `vuLe`, un jour (`AAAA-MM-JJ`, heure de Paris). Ni heure, ni nombre de visites, ni historique :
chaque visite écrase la précédente.

- **Pas un traceur** : rien n'est transmis, aucun identifiant, aucun croisement.
- **Réinitialisable** : un bouton « Effacer la date de ma dernière visite » dans Réglages.
- **Facultatif** : sans cette date, ou si elle est illisible, l'application est complète et la phrase n'existe pas.
- Aucune pastille, aucune relance, aucune série (invariant 6). Rien de neuf : une phrase courte.

## Le point juridique, à dire avant de coder

« Jamais transmis » ne suffit pas. L'article 82 de la loi Informatique et Libertés vise toute écriture sur l'appareil du lecteur, même sans
serveur et même sans donnée personnelle. Elle demande un consentement, sauf si elle est strictement nécessaire à un service que le lecteur a
**expressément demandé**. Garder la date de tous les lecteurs, sans rien leur demander, est donc discutable.

*Lecture faite par un agent, pas par un juriste : à faire relire.*

## Les variantes

| | Qui a une date gardée | Pour | Contre |
|---|---|---|---|
| **A (recommandée)** | Le lecteur qui a répondu « Choisir mes sujets » à « Être prévenu de ce qui change ? » (ADR 0013) | Service expressément demandé ; aucune question de plus ; le bandeau existant dit la date au lieu de « 7 jours » | Moins de lecteurs concernés |
| B | Tous les lecteurs | Le plus visible | Le point juridique ci-dessus |
| C | Une nouvelle question à part | Le plus clair | Une question de plus à l'arrivée |

## Si A est acceptée

- `vuLe` n'est écrit que si `alertes` contient au moins un sujet ; refuser ou vider ses sujets l'efface.
- Lu une fois à l'ouverture, puis remplacé par le jour courant ; deux ouvertures le même jour ne montrent rien de plus.
- Preuves attendues : rien d'écrit sans sujet choisi ; date absente, future ou illisible ignorée ; bouton d'effacement ; aucune requête réseau
  ne porte la date ; toujours deux clés de stockage.
- `CLAUDE.md` (invariant 2), la page Confidentialité et le sceau des invariants changent dans la même PR que le code.
