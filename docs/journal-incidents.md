# Journal des incidents et des corrections

Public à l'adresse `/incidents` (`mono/apps/mobile/src/lib/textes/incidents.json`). Le plus récent d'abord. Une entrée dit ce qui était faux, ce que le lecteur a vu, la durée si elle est connue, et ce qui a changé. Une durée non établie s'écrit ainsi. Le journal est tenu depuis le 26/12/2026 : les erreurs plus anciennes n'y sont pas toutes.

| Date | Ce qui n'allait pas | Durée | Ce qui a changé | Preuve |
|---|---|---|---|---|
| 26/12/2026 | Les délibérations de Lisses et de Nandy, et une partie de celles de Cachan, étaient affichées sans licence déclarée par la ville. | du 09/12 au 26/12/2026 | Rien n'est publié sans licence, jeu par jeu ; l'écran dit pourquoi ; demande aux trois mairies à envoyer (`lettre-type-commune.md`) | `deliberations-classeurs.test.mjs` |
| 26/12/2026 | Le quiz civique donnait des points, des rangs et une carte à partager. Le Manifeste dit que Repère n'est pas un jeu. | du 13/11 au 26/12/2026 | Points, rangs et partage retirés ; l'explication et le texte officiel à la place | ADR 0043, #303 |
| 26/12/2026 | Un écran demandait un prénom avant l'accueil, alors que l'accès est promis « sans condition ». | du 02/12 au 26/12/2026 | L'accueil s'affiche d'abord | ADR 0042, #302 |
| 26/12/2026 | Les questions écrites des députés ont disparu du site : l'archive officielle était arrivée coupée. | environ 40 minutes | Le téléchargement reprend là où il s'est arrêté ; à défaut, la dernière version publiée reste, avec sa date | #300 |
| 26/12/2026 | Une page Actualités, et l'ancien site, montraient des faits choisis à la main. | durée non établie | Page retirée ; l'ancienne adresse renvoie vers l'application | #294, #301 |
| 25/12/2026 | La fiche d'un député cherchait ses votes parmi ceux du député de la commune du lecteur. Pour environ 570 députés sur 574, elle disait ne pas retrouver la personne, et un lien ouvrait les votes d'un autre député. | durée non établie | Votes cherchés par l'identifiant du député ; les 574 fiches vérifiées une à une | #276 |
| 25/12/2026 | Des photos d'élus ne respectaient pas les critères de neutralité. | durée non établie | 737 photos relues : 13 remplacées, 13 retirées ; toute photo nouvelle attend sa relecture | ADR 0039, #276 |
| 15/12/2026 | Une motion de censure affichée « 166 pour, 0 contre », sans le résultat : on pouvait la croire adoptée. | durée non établie | Le résultat publié d'abord ; seuls les votes « pour » sont comptés, et c'est écrit | `issue-scrutin.test.mjs` |
| 09/12/2026 | Deux collectes se sont chevauchées ; deux mises en ligne ont été refusées. Les contrôles ont bloqué la publication : aucune donnée fausse n'est partie. | une soirée | Une seule collecte à la fois | #110 |

## Tenir ce journal

- Une entrée par erreur visible d'un lecteur, qu'elle vienne d'un signalement ou de Repère.
- Aucun nom de personne, ni de celui qui signale, ni de l'élu concerné.
- La page publique et ce tableau disent la même chose.
