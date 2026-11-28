# Signaler et corriger une donnée fausse

28/11/2026 · procédure pour la bêta (10 testeurs). Elle vaut pour un chiffre, un nom, une date, un vote ou un texte affiché par Repère.

## Pour le testeur : signaler en deux minutes

1. Dans l'application : **Réglages › Laisser un avis**. Votre messagerie s'ouvre avec un message pré-rempli (rien n'est envoyé sans vous). À défaut : `repere0@protonmail.com`.
2. Écrivez quatre choses :
   - **où** : l'écran et la commune (ex. « Finances, Melun ») ;
   - **ce qui est affiché** : le chiffre ou le texte exact, et la date de données affichée en haut de l'écran ;
   - **ce que vous pensez juste**, et **d'où vous le tenez** (un lien vaut mieux qu'un souvenir) ;
   - une capture d'écran si possible.
3. N'envoyez aucune donnée personnelle (adresse, numéro). Repère n'en a pas besoin.

## Pour l'équipe : traiter un signalement

1. **Enregistrer** : ouvrir un ticket GitHub avec le label `retour-testeur` (sans le nom ni l'adresse du testeur). Il se synchronise dans le coffre Obsidian (`03-Retours`).
2. **Accuser réception** au testeur sous 48 heures.
3. **Vérifier contre la source officielle** affichée sous la donnée (lien de la pastille « Source »), à la date du relevé. Trois cas, et seulement trois :

| Cas | Constat | Ce qu'on fait |
|---|---|---|
| **A. Erreur de Repère** | la source dit autre chose que l'écran | correctif dans le code de collecte ou d'affichage, **avec un test qui reproduit l'erreur** (skill `prouver-une-garde`), PR, puis réponse au testeur |
| **B. Donnée dépassée** | la source a changé depuis le relevé | rien à corriger à la main : la collecte suivante la reprendra. Vérifier que l'écran affiche bien l'état « publication précédente » ou « impossible à vérifier » (invariant 9) ; sinon c'est un cas A |
| **C. Erreur à la source** | l'écran reprend fidèlement une source officielle fausse | **Repère ne corrige jamais une donnée officielle à la main.** Signaler l'erreur au producteur (formulaire de contact de data.gouv.fr ou du ministère), noter le signalement dans le ticket, et répondre au testeur avec cette explication |

4. **Si la donnée est grave** (un élu attribué à la mauvaise commune, un vote inversé) et que le correctif prendra du temps : retirer l'affichage de cette donnée, avec une phrase vraie et le lien officiel (doctrine du vide), plutôt que de laisser une erreur visible.
5. **Clore** : réponse au testeur (« corrigé le … », « en attente de la source », « ce n'était pas une erreur, car … »), ticket fermé avec le cas A, B ou C.

## Ce qui est interdit

- Éditer un bloc `REPERE_*` de `app_repere_v18_20.html` ou un fichier de `mono/data` à la main.
- Corriger sans source : « je crois que c'est faux » ne suffit pas, ni pour le testeur ni pour l'équipe.
- Publier le nom du testeur sans son accord.
