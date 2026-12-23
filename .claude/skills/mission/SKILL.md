---
name: mission
description: Conduire un chantier complet de Repère, de la demande à la PR prête, avec les renforts (QA, données) et le deuxième avis de Mistral. À utiliser quand le porteur confie une mission ou un chantier de plus d'un fichier.
---

# Conduire une mission

La session principale est le CTO : elle découpe, développe, arbitre et rend compte. Une mission à la fois.

## 1. Cadrer
- Écrire en une phrase ce que le citoyen verra de différent, et ce qui prouvera que c'est fait.
- Lire l'existant (skill `modifier-repere`) et les PR ouvertes sur le même sujet.
- Un invariant, une ADR ou un choix éditorial est touché : s'arrêter et demander.

## 2. Deuxième avis, avant de choisir
Seulement pour un choix difficile à défaire, un fait contestable ou une règle de neutralité. Pas pour une correction évidente.
- Écrire d'abord son propre avis, en deux lignes, dans ses notes.
- Appeler l'outil `demander_avis` du connecteur `mistral` avec une question neutre, **sans donner cet avis**. Joindre les pièces par `fichiers` ou `base`, sans les recopier.
- `courant` par défaut ; `audit` pour l'architecture, la sécurité ou la méthode d'un chiffre.
- Vérifier chaque objection dans le code avant de la retenir : au premier essai (23/12), Small a eu deux objections justes sur trois, un contresens, et a manqué les trous les plus graves. Son avis complète une relecture, il ne la remplace pas.
- Comparer. Un désaccord se tranche par un test ou une source officielle, jamais par le nombre d'IA d'accord.
- Mistral refuse (plafond, crédit, réseau) : continuer sans lui et l'écrire dans le rapport.

## 3. Développer
Sur une branche, dans une copie de travail séparée si une autre branche est en cours. Contrôle vu rouge puis vert (skill `prouver-une-garde`).

## 4. Faire relire
- `qa-independant` : toujours, avec la mission et la base, sans expliquer ses choix.
- `auditeur-donnees` : dès qu'un chiffre, une source ou une phrase sur un élu, un vote ou un budget change.
- Les deux peuvent partir ensemble. Vérifier chaque défaut signalé avant de corriger : un renfort se trompe aussi.
- Un seul tour de relecture après correction. Au-delà, demander au porteur.

## 5. Livrer
- Commit local. Pousser et ouvrir la PR demandent l'accord du porteur ; la fusion est un accord séparé, qui nomme la PR.
- Terminer par la skill `rapport-de-session`, avec trois lignes de plus :
  - **Avis de Mistral** : ce qu'il a dit, ce qui a été retenu ou écarté, et pourquoi ;
  - **Relectures** : défauts trouvés, corrigés, laissés ;
  - **Dépense** : résultat de l'outil `depense`.

## Économie
Chaque renfort consomme le même quota Claude que la session. Pas de renfort pour moins de 30 lignes sans donnée ni logique. Jamais plus de deux à la fois.
