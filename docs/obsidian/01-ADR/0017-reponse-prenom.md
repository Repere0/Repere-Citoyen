---
type: adr
numero: "0017"
source: docs/adr/0017-reponse-prenom.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0017-reponse-prenom.md` : toute modification passe par une PR sur ce fichier.

# ADR 0017 — La réponse à la question du prénom, sans « Citoyen »

- Date : 2 décembre 2026
- Statut : accepté (décision du porteur du 02/12/2026, onboarding V1.1)
- Amende : invariant 2 (contenu de `repere.profil`) ; remplace la règle du 14/11/2026 (« Passer » donne « Citoyen »)

## Le contexte

Un testeur trouvait l'onboarding « trop brutal » : on demandait la ville sans dire ce qu'est Repère. Le porteur a
retenu le mélange recommandé par la spécification (`claude/Repere_Spec_Onboarding_V1_1_02_12_2026.md`, projet) :

- un seul écran d'arrivée porte la promesse (« La vie publique, près de chez vous. »), trois preuves de valeur et la
  recherche de commune : aucun écran de plus avant la valeur ;
- le prénom est proposé APRÈS la première valeur, par une carte facultative, quand le lecteur revient (une commune
  retenue dès l'ouverture), une fois la question des alertes réglée ;
- « Passer » ne garde plus « Citoyen » : un masculin par défaut, qui faisait croire à un prénom donné.

Sans prénom gardé, il fallait pourtant retenir que la question a eu sa réponse : sinon la carte reviendrait à chaque
ouverture, et la barrière de bienvenue ne se fermerait plus.

## La décision

Un champ de plus dans `repere.profil` : **`prenomRepondu`**, un booléen, faux par défaut.

- Vrai après « Non merci » (carte), « Pas de prénom » (écran du prénom) ou un prénom donné.
- Rien d'autre : ni date, ni compteur d'ouvertures, ni nombre de refus. Le retour du lecteur se lit dans la commune
  déjà retenue (`lib/selection.tsx`, `revient`), sans rien garder de plus.
- Gardé sur l'appareil seulement, jamais transmis ; pas de troisième clé.
- « Choisir un prénom » (Réglages) le remet à faux, le temps de répondre.

Les profils gardés avant le 02/12 avec le prénom « Citoyen » ne sont pas réécrits : on ne devine pas si c'était un
choix. Le lecteur le change dans Réglages.

## Preuve

- `tests/profil.test.mjs` : booléen, faux par défaut, toute autre valeur refusée (vu rouge avant le code).
- `apps/mobile/tests/onboarding-web.mjs` : la promesse, trois preuves et la recherche dans le premier écran à 390 × 844 ;
  aucun champ prénom avant la commune ; « Pas de prénom » ne garde aucun prénom ; la carte absente à la première
  ouverture, présente à la suivante, « Non merci » définitif ; aucune autre clé de stockage (vu rouge avant le code).

## Amendement du 2 décembre 2026 (après-midi) : l'onboarding en trois étapes

Après son test sur téléphone, le porteur a jugé l'écran unique trop fonctionnel (« on a perdu l'âme de l'application »)
et a décidé un parcours en trois étapes :

1. à la première ouverture de l'accueil (question du prénom sans réponse, aucune commune retenue), l'écran de bienvenue :
   le logo, la promesse, « Comment doit-on vous appeler ? » (facultatif), « Commencer » ;
2. l'accueil devient « Où habitez-vous ? », avec une illustration et la recherche ; la commune choisie, Repère propose
   de la retenir ;
3. l'accueil, tableau de bord : « Bonjour », la commune, et quatre cartes (Présidentielle 2027, Le Parlement, Trouver
   mes élus, Outils).

La carte du prénom proposée au retour disparaît : le prénom se demande à l'étape 1. `prenomRepondu` garde le même sens
(« Commencer » sans prénom y répond) ; l'invariant 2 ne change pas. Un lien partagé ouvre toujours son contenu (ADR 0012).
Ce qui a été accepté en connaissance de cause : le prénom est demandé avant la première valeur (la spécification du
matin le déconseillait ; facultatif, un seul geste, « Commencer » sans rien écrire suffit).
