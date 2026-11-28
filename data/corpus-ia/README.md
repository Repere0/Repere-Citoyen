# Corpus d'essai pour l'IA (Mistral)

28/11/2026 · **cinq textes d'essai, non officiels**, pour vérifier qu'un modèle de langue résume sans contresens les tournures qui piègent le plus : double négation, exception dans l'exception, amendement de suppression, conditions cumulatives et seuil, sous-amendement qui reporte une date.

- Les textes sont **rédigés pour le test** sur le modèle des textes parlementaires. Ils ne reproduisent aucun texte réel et ne nomment personne. Ils ne sont **jamais affichés ni publiés** : `data/` à la racine n'est pas copié dans le site (seul `mono/data` l'est).
- Chaque texte porte ce que le résumé **doit dire** et ce qu'il **ne doit jamais dire**. Un seul contresens = échec du texte. Le critère de passage proposé est 5 sur 5 : un résumé civique faux est pire qu'aucun résumé.
- Ce corpus sert à évaluer, pas à produire : la règle reste qu'aucun texte écrit par une IA n'est affiché sans validation humaine (`valide: true`).

## Avant tout appel à Mistral

- **Dépense** : une clé d'API Mistral peut être payante selon l'offre et le volume. Rien n'est branché ; tout essai se signale d'abord au porteur (règle du projet).
- **Données envoyées** : ces textes ne contiennent aucune donnée personnelle. Ne jamais envoyer à un service tiers un signalement de testeur ni une donnée qui n'est pas publique.
- **À ajouter ensuite** : des textes **réels** (amendements publiés par l'Assemblée nationale, sous Licence Ouverte), avec leur numéro, leur date et leur lien, quand la collecte des amendements existera (backlog V1.1).
