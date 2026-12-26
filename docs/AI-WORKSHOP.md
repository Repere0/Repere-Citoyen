# Repère AI Workshop

Une équipe d'agents autour de Repère : Claude Code développe et arbitre, deux renforts relisent, Mistral contredit. Mis en place le 23/12/2026, relu le 26/12/2026.

C'est le seul document sur l'organisation des agents : il n'existe pas de « orchestration.md ».

## Lancer une mission

Dans Claude Code (onglet Code de l'app, ou PC), sur le dépôt Repère :

> /mission Rends la recherche de commune utilisable sans clavier.

Claude cadre, consulte Mistral si le choix le mérite, développe sur une branche, fait relire, puis demande votre accord pour envoyer. La fusion est un second accord.

## Qui fait quoi

| Rôle | Où | Peut | Ne peut pas |
|---|---|---|---|
| CTO et développeur | la session principale, skill `mission` | tout le travail sur une branche | fusionner ou envoyer sans votre accord, donné au cas par cas ou par un mandat daté |
| QA indépendant | `.claude/agents/qa-independant.md` | lire, lancer les tests | modifier, commiter, envoyer |
| Auditeur des données | `.claude/agents/auditeur-donnees.md` | lire, chercher sur le web | lancer une commande, modifier |
| Contradicteur Mistral | `outils/mistral/`, outil `demander_avis` | lire les pièces envoyées | voir le reste du dépôt, agir |

Mistral n'est pas un agent Claude : la session l'appelle directement, ce qui épargne le quota Claude Pro.

## Installation (une fois, par le porteur)

### 1. Mistral
1. Sur la console Mistral, créditer 10 €, sans recharge automatique.
2. Poser une limite mensuelle de 8 € sur la clé.
3. Admin, Privacy : couper « Anonymous improvement data » pour l'API.
4. Créer une clé réservée à l'atelier. Celle de la tâche du dimanche reste à part.

### 2. La clé, jamais dans une conversation ni dans un fichier du dépôt
- **iPhone et cloud** : claude.ai/code, modifier l'environnement, *Network secrets*, *Add secret*, type *Bearer*, site `api.mistral.ai`, coller la clé. Elle n'est visible d'aucun agent.
- **PC** : menu Démarrer, « variables d'environnement », nouvelle variable utilisateur `MISTRAL_API_KEY`. Rouvrir Claude Code. Sur le PC, un programme lancé par un agent pourrait la lire : le cloud est plus sûr.

Essai : demander à Claude « demande un avis courant à Mistral sur LICENSE, puis donne la dépense ».

### 3. Le verrou GitHub (à faire ensemble)
Un second compte GitHub, sans droit d'administrateur, pour les agents ; puis, dans la règle de `main`, une approbation obligatoire. **Dans cet ordre** : l'approbation seule vous bloquerait, car GitHub refuse qu'on approuve sa propre PR.

## Dépense

| Barrière | Valeur | Où |
|---|---|---|
| Crédit prépayé | 10 € | Mistral |
| Limite mensuelle de la clé | 8 € | Mistral, **fait foi** |
| Plafond par mission | 0,50 $ | `REPERE_PLAFOND_MISSION_USD` |
| Plafond du mois sur la machine | 8 $ | `REPERE_PLAFOND_MOIS_USD` |

Une « mission » est ici une session : le compteur repart à zéro quand Claude Code redémarre. Dans le cloud, la machine est effacée : le total du mois se lit chez Mistral. Le journal (`~/.repere/depenses-ia.jsonl`) garde date, modèle, jetons et coût, jamais le contenu.

Tarifs et modèles : `outils/mistral/tarifs.json`, datés. Medium 3.5 et Large 3 sont en fin de vie chez Mistral ; les audits utilisent Large 4.

## Ce que la garde fait, et ne fait pas

`.claude/hooks/garde-agents.mjs` lit chaque commande avant son lancement.
- **Refuse** : fusion directe, envoi sur `main`, force nue, secrets, déploiement, réglages du dépôt.
- **Fait confirmer** : envoi d'une branche, ouverture d'une PR, fusion par `outils/fusionner_pr.mjs`, changement des règles.

Ce n'est pas un verrou : un programme écrit pour la contourner y arriverait. Le verrou est l'étape 3.

## Ajouter OpenAI plus tard
ChatGPT gratuit ne donne pas accès à l'API, qui se paie à part. Le jour venu : ses modèles dans `tarifs.json`, son adresse et sa clé dans `avis.mjs`, sous les mêmes plafonds.
