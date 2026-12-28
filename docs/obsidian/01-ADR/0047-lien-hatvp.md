---
type: adr
numero: "0047"
source: docs/adr/0047-lien-hatvp.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0047-lien-hatvp.md` : toute modification passe par une PR sur ce fichier.

# ADR 0047 : un lien vers la page HATVP d'un élu, jamais le contenu

- **Date** : 28/12/2026. **Décision** : porteur. Remplace celle du 15/12/2026 (« disponible mais non collectée, à revoir en V2 »).
- **Invariant 8 inchangé** : jamais le patrimoine d'un élu. Un lien vers la page officielle n'en montre rien.
- **Ce que Repère publie** : `hatvp.json`, une adresse de page par député et par sénateur, la source et la date de la liste. Rien d'autre :
  ni type, ni statut, ni date de dépôt, ni photo, ni contenu d'une déclaration.
- **Une seule ligne, la même pour tous**, dans « Où vérifier » de la fiche :
  - page trouvée : le lien, sans « oui » ni commentaire ;
  - page non trouvée : « Non trouvé dans la liste », **jamais « non déclaré »**, et la phrase dit que cela ne prouve rien ;
  - liste non lue : Repère dit que le rapprochement n'est pas disponible, pas « non trouvé » ;
  - autre fonction : le lien vers la recherche officielle, sans rapprochement, car la liste n'a pas d'identifiant et les homonymes sont nombreux.
- **Pourquoi pas « déclaration : oui / non »** : la liste contient des lignes « En cours », « dispense » et « Déclaration non déposée ». Y figurer ne
  prouve pas une déclaration, et ne pas y figurer ne prouve pas un manquement.
- **Rapprochement** : l'identifiant de l'Assemblée ou du Sénat, et le même nom. Sans identifiant publié : nom et prénom exacts, si une seule page répond et si aucune ligne
  du même nom ne porte un autre identifiant. Nom trouvé mais lien incertain : « Adresse exacte indisponible », jamais « non trouvé ».
- **Mesuré le 28/12/2026** sur les données en ligne : 348 sénateurs sur 348, 573 députés sur 574. Aucun lien incertain.
- **Jamais** : un compte, un filtre, une liste ou une couleur tirés de ce fichier.
- **Licence** : la fiche data.gouv.fr dit « Licence Ouverte », sans numéro de version ; l'écran l'écrit ainsi.
