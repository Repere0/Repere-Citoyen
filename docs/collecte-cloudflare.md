# La collecte remet ses données à Cloudflare, sans Netlify

Date : 28/12/2026. **Avancé avant le gel (porteur, 28/12/2026) : Netlify ne sera pas rechargé, c'est le seul chemin de publication.**

## Pourquoi

Le 28/12/2026, le compte Netlify n'avait plus de crédits. La collecte avait enregistré son manifeste d'empreintes dans Git, Netlify refusait les données, et Cloudflare refusait donc toute mise en ligne, y compris du code. Le site dépendait d'un second hébergeur pour une simple copie de fichiers.

## Ce qui change

| avant | après |
|---|---|
| collecte → Netlify → Cloudflare | collecte → artefact GitHub `donnees-collecte` → Cloudflare |
| Netlify en échec : collecte rouge, site bloqué | Netlify en échec : avertissement, le site suit |
| la chaîne relit la version précédente sur Netlify | elle la relit sur `repere-enq.pages.dev/data` |
| la veille compare Netlify et Git | elle compare le site en ligne (`data/publication.json`) et Git |

Sans artefact disponible, la construction lit Netlify comme avant : la fusion ne demande donc aucune bascule.

## Les quatre points à connaître

- **Jetons.** Aucun nouveau. `cloudflare.yml` lit l'artefact avec le jeton du workflow (`actions: read`). `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID` ne changent pas.
- **CORS.** Rien à ouvrir. Le site lit `/data/` sur sa propre adresse ; les en-têtes restent fermés.
- **Stockage.** L'artefact pèse environ 54 Mo compressé (mesuré sur les données du 28/12/2026 : 1 427 fichiers, 270 Mo) et reste 90 jours. Le dépôt est public : d'après la documentation de GitHub, les artefacts y sont gratuits (non vérifié sur ton compte). Les données servies vivent dans le déploiement Cloudflare Pages.
- **Vérification.** Inchangée : chaque fichier doit avoir l'empreinte SHA-256 du manifeste de Git, sinon rien n'est mis en ligne. L'artefact n'est déposé qu'après l'enregistrement dans Git. Seul un artefact produit par `main` de ce dépôt est accepté, jamais celui d'une copie.

## Ce qui reste sur Netlify

L'**application sur téléphone** lit encore `repereapp.netlify.app/data` (`mono/apps/mobile/src/lib/donnees.ts`), et la page Confidentialité le dit. Les deux doivent changer ensemble : c'est une décision séparée. D'ici là, l'étape Netlify reste ; sans crédits elle échoue, avec un simple avertissement, et l'application sur téléphone garde les données du dernier envoi réussi. Pour l'arrêter, variable du dépôt `PUBLIER_NETLIFY` = `non` : l'application sur téléphone garderait alors des données qui vieillissent.

Netlify redirige aussi les anciennes adresses vers le site : ne pas supprimer le compte.

## Mettre en service

1. Ouvrir la PR, CI et épreuve vertes. La branche modifie `collecte.yml` et `pipeline.sh`, comme la PR #334 : la seconde fusionnée devra être mise à jour.
2. Fusionner juste avant une collecte. `collecte.yml` change, donc une collecte part seule.
3. Vérifier : l'étape « Remettre les donnees a Cloudflare » est verte ; le journal de Cloudflare dit « Donnees de la collecte lues dans : l'artefact de la collecte » ; `https://repere-enq.pages.dev/data/publication.json` porte l'heure de cette collecte et `"statut":"ok"`.

Retour arrière : annuler la fusion par une PR. Netlify redeviendrait la source ; sans crédits, plus rien ne serait publié.

## Vérifié en local

Construction complète avec les données réelles du 28/12/2026, sans Netlify : réussie, conforme au manifeste. Un seul fichier modifié dans le dossier : construction refusée, rien à mettre en ligne.

## Non vérifié

- Le dépôt et la lecture d'un vrai artefact : ils n'existent que sur GitHub. En local, l'API est simulée.
- À la première collecte, l'historique de volumes (`_lineage.json`) peut repartir de zéro : le site ne le servait pas avant ce changement.
