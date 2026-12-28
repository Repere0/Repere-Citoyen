# Charte de refus

Actée par le porteur le 25/12/2026, complétée le 26/12/2026 (point 10) et le 27/12/2026 (points 11 à 13). Source : les huit principes du [Manifeste](MANIFESTE.md) ; un refus sans principe derrière lui n'a pas sa place ici.
Texte public : `/charte-de-refus`.

Repère refuse, qui que ce soit qui demande :

1. de ranger les élus, les partis ou les communes du premier au dernier, ou de leur donner des points ;
2. un compteur d'activité, de présence ou d'absence d'un élu ;
3. d'afficher le patrimoine d'un élu ;
4. une carte à partager sur un élu ou sur son vote ;
5. un conseil de vote, ou un test « de quel candidat êtes-vous proche ? » ;
6. un résumé écrit par une machine sans la source à côté et sans relecture humaine ;
7. une donnée sans producteur, sans date ou sans licence claire ;
8. un compte obligatoire, un traceur, une publicité, un accès payant ;
9. ce qui pousse à revenir : relances, pastilles, séries de visites, défilement sans fin ;
10. un fil d'actualité dont les sujets seraient choisis à la main.

Trois refus ajoutés par le porteur le 27/12/2026, dans ses mots :

11. Aucune couleur de parti sur un vote, un résultat ou une carte.
12. Repère ne vend rien aux collectivités qu'il documente. Pas de SaaS, pas de prestation, pas de droit de regard.
13. Aucun titre tronqué sans bouton « Lire tout ».

**Point 11, la règle.** Les couleurs de groupe servent seulement à reconnaître un groupe : le badge, la pastille ou le contour de la photo d'un élu, la place dans
l'hémicycle et la pastille devant le nom d'un groupe. Elles ne colorent jamais un vote, un résultat, un rang ni un élément d'interface. Ces teintes sont un choix de Repère (`palette.ts`, ADR 0001), pas des couleurs officielles.

**Point 12.** Il découle du principe 6 (gratuit, sans condition) et du principe 3 (neutre) : vendre à une collectivité que l'on documente est un conflit d'intérêt direct.
Une subvention sans contrepartie reste possible, selon la [convention type](convention-subvention-type.md). Seule une ADR peut lever ce refus.

**Point 13.** Gardé par `mono/apps/mobile/tests/troncature-partout-web.mjs`, à 390, 1 024 et 1 440 px.

**À FAIRE RELIRE PAR UN JURISTE AVANT PUBLICATION DÉFINITIVE** : une demande de retrait d'un fait public exact. Une erreur, elle, se corrige aussitôt et se dit.
Ce point touche au droit de réponse, au droit d'opposition et au droit à l'effacement ; il n'en limite aucun.

Quand Repère refuse, il le dit, donne la règle et, s'il existe, le lien officiel qui répond.
