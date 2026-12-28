---
type: adr
numero: "0046"
source: docs/adr/0046-accord-des-fonctions.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0046-accord-des-fonctions.md` : toute modification passe par une PR sur ce fichier.

# ADR 0046 : la fonction d'un élu s'accorde

- **Date** : 27/12/2026. **Décision** : porteur.
- **Constat** : l'application écrivait « Valérie Pécresse, Président du conseil régional » et « Député » pour toutes les députées. Le Répertoire national des élus publie toute fonction au masculin.
- **Règle** : la fonction s'accorde d'après ce que la source publie, jamais d'après un prénom.
  - Assemblée nationale : `etatCivil.ident.civ` (« M. », « Mme »).
  - Répertoire national des élus : colonne « Code sexe » (« M », « F »).
  - Sans cette information : « Député(e) », « Président(e) », « Conseiller(ère) ». Ni point médian, ni « ou ».
- **Rangs** : « 2e », « 1er », « 1re ». Une ligne sans fonction publiée est celle d'un membre du conseil : « Conseillère régionale ».
- **Données personnelles** : le « Code sexe » passe dans un fichier de travail de la collecte, ni publié ni versionné. Seule la fonction accordée est publiée.
- **Limite** : un département dont les cantons ne se rapprochent pas garde la version d'août, qui ne dit pas le sexe : « (e) ».
- Une seule règle : `accorderFonction` (`mono/packages/core/src/langue.js`).
