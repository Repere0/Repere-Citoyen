# Coffre Obsidian de Repère

Ce vault contient les décisions, spécifications, retours testeurs et journaux du projet. Les ADR existants de `docs/adr/` sont déjà répliqués dans `01-ADR/`; aucune note source n'est déplacée.

```text
docs/obsidian/
├── 00-Meta/                 Dashboard, conventions, modèles, reprises
├── 01-ADR/                  Copies générées depuis docs/adr/
├── 02-Specs/                Spécifications
├── 03-Retours-Testeurs/     Retours et fiches GitHub anonymisées
└── 04-Journal/              Notes quotidiennes
```

## Ouvrir et configurer

Ouvrir `docs/obsidian/` comme coffre Obsidian. Les réglages versionnés dans `.obsidian/` activent Dataview, Templater et Obsidian Git lorsqu'ils sont installés. Obsidian ne télécharge pas les extensions communautaires depuis `community-plugins.json`: chaque poste doit les installer une fois via **Paramètres → Extensions de la communauté**. Les binaires et réglages locaux restent ignorés par Git; seul le paramétrage Templater demandé est versionné.

Le dashboard est `00-Meta/Dashboard.md`. Dataview affiche les ADR, les retours triés par gravité, les specs en cours et les TODO P0/P1 des reprises. Les templates sont dans `00-Meta/Templates/`; Templater est configuré pour traiter les notes quotidiennes de `04-Journal/`.

## Génération et synchronisation

En local, depuis la racine du dépôt, après installation de GitHub CLI et `gh auth login` :

```bash
bash scripts/sync-obsidian.sh
node scripts/generer-reprise.mjs
node scripts/generer-reprise.mjs --date=2026-12-04
```

Le script de reprise récupère uniquement les métadonnées publiques des PR/Issues (titres, numéros, labels et liens), le nom de la branche principale, les specs, le journal du jour et les invariants explicitement balisés. Il n'importe jamais le corps ni l'auteur des issues. Il génère `claude/Repere_Reprise_AAAA-MM-JJ.md` et une copie d'archive dans `00-Meta/Handovers/`. Les trois priorités utilisent les issues ouvertes P0/P1 en premier, puis les prochaines étapes documentées; les places restantes sont laissées explicitement à documenter.

Le workflow `.github/workflows/obsidian-sync.yml` s'exécute chaque jour à 18 h, heure de Paris (ajustement été/hiver), ou manuellement. Il met à jour une branche d'automatisation et ouvre/actualise une PR vers `main`; aucun push direct de cette automatisation sur `main`. Les fiches `03-Retours-Testeurs/github/` contiennent uniquement métadonnées d'issues étiquetées `retour-testeur`, jamais le texte ou l'identité de l'auteur.

## Confidentialité et invariants

Le dépôt est public et Git conserve son historique. Ne jamais ajouter nom, prénom, courriel, téléphone, ville d'un testeur, secret, jeton ou capture contenant une donnée personnelle. Utiliser T01 à T10 conformément à [[Conventions]]. Les plugins Obsidian Git peuvent pousser des notes selon leur réglage local : vérifier la branche courante avant toute synchronisation manuelle.
