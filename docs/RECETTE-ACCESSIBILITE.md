# Recette d'accessibilité : dix écrans, au clavier et au lecteur d'écran

Écrite le 24 décembre 2026 (mandat « Accessibilité et finition », P2). Référence visée : WCAG 2.2, niveau AA.
Ce document dit ce qui est **mesuré par un test**, ce qui **reste à faire à la main**, et par qui. Il ne vaut pas un audit RGAA.

## 1. Ce que les tests mesurent déjà, à chaque PR

| Critère | Mesure | Test |
|---|---|---|
| Repère de contenu, un seul titre principal, aucun niveau sauté (1.3.1) | 25 écrans au téléphone, 10 à l'ordinateur | `clavier-et-reperes-web` |
| Focus visible, 2 px (2.4.7, 2.4.13) et jamais caché en entier (2.4.11) | 45 tabulations par écran, 25 écrans | `clavier-et-reperes-web` |
| Rien ne dépasse à 320 px, soit 400 % de zoom (1.4.10) | 25 écrans | `clavier-et-reperes-web` |
| Feuilles : le focus y reste, Échap ferme, retour au bouton (2.1.2, 2.4.3) | source, outils, partage ; un rendez-vous si les données en portent | `clavier-et-reperes-web` |
| Contrastes du texte et des filets porteurs de sens (1.4.3, 1.4.11) | palette des deux thèmes | `theme.test` |
| Défauts automatiques | règles axe | parcours existants |

Un outil automatique ne voit qu'une partie des défauts. Aucun de ces tests ne dit si la lecture à voix haute **se comprend**.

## 2. Ce qui n'est pas testable par Claude

VoiceOver (iPhone, Mac), TalkBack et NVDA demandent un appareil réel. **Aucun n'a été essayé.** Même chose pour le contraste élevé
de Windows sur une vraie machine : les règles sont écrites, l'effet réel n'est pas vérifié.

## 3. Le script, écran par écran

Avant de commencer : commune « Melun », puis « Cachan » ; thème sombre, puis clair. Noter l'appareil, la version et la date.
Pour chaque écran, trois gestes communs :

1. ouvrir l'écran, écouter le premier élément lu ; « Aller au contenu » doit mener au titre ;
2. parcourir par titres (rotor VoiceOver, touche H de NVDA) : l'ordre raconte l'écran ;
3. parcourir élément par élément : aucun bouton sans nom, aucun chiffre sans ce qu'il compte.

| # | Écran | À vérifier en plus | Réponse attendue |
|---|---|---|---|
| 1 | Accueil sans commune | taper « Mel », écouter les résultats, choisir | le nombre de résultats est annoncé ; Melun est retenue |
| 2 | Accueil avec Melun | la barre « Sur 100 € » | les trois parts sont dites avec leur montant |
| 3 | Ma commune | le vote du député | position, titre du texte, décompte : dits, dans cet ordre |
| 4 | Finances | vue « Évolution », puis la source | chaque année est dite avec son montant ; la médiane nomme les communes de sa taille |
| 5 | Qui décide | ouvrir un niveau, le refermer | « développé » ou « réduit » est annoncé |
| 6 | Calendrier | ouvrir un rendez-vous, le fermer | la feuille s'annonce ; au retour, on est sur le même rendez-vous |
| 7 | Parlement | l'hémicycle, puis « Lire ces chiffres en tableau » | l'image se dit en une phrase ; le tableau se lit ligne par ligne |
| 8 | Détail d'un vote | « Lire tout » | le titre entier est lu sans perdre sa place |
| 9 | Fiche d'une sénatrice | le portrait | « Portrait de … », sa fonction, son département |
| 10 | Outils | chercher « passeport », ouvrir un service | l'ouverture d'un site extérieur est annoncée |

## 4. Noter un défaut

Écran, geste, ce qui est lu, ce qui devrait l'être, appareil. Une gravité :

- **P0** : une information ou une action est hors d'atteinte ;
- **P1** : on y arrive, avec un détour ou un doute ;
- **P2** : gêne de confort.

## 5. Résultats

| Date | Qui | Appareil | Écrans passés | P0 | P1 | P2 |
|---|---|---|---|---|---|---|
| 24/12/2026 | Claude, Chromium automatisé | aucun lecteur d'écran | voir § 1 | corrigés (PR 243 et suivante) | — | — |
| à faire | porteur | VoiceOver, iPhone | | | | |
| à faire | porteur | TalkBack | | | | |
