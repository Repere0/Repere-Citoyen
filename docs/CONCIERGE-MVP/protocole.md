# Protocole du test « Concierge » — Repère

*Rédigé le 15/12/2026. Le test est manuel : aucune ligne de code. Le porteur envoie lui-même les messages.*

## 1. La question que le test tranche

> Un dossier manuel qui suit **une** décision publique, de l'annonce au bilan, avec ses sources et ses limites, est-il
> **compris**, **jugé fiable** et **jugé utile** par les personnes à qui Repère s'adresse ?

Si oui, la « mémoire des décisions » (`docs/SPEC-MEMOIRE-DECISIONS.md`) mérite d'être construite. Si non, on sait
pourquoi avant d'écrire du code.

## 2. Ce qui est testé, et ce qui ne l'est pas

| Testé | Pas testé |
|---|---|
| La compréhension du fait en moins d'une minute | L'interface de Repère |
| La confiance accordée aux sources | La capacité à produire des dossiers en volume |
| L'utilité perçue de la chronologie et des limites | Le prix, un modèle économique |
| L'envie d'en recevoir d'autres, et sur quoi | La couverture géographique |

## 3. Les 5 interlocuteurs

Profils, pas des personnes nommées ; le porteur choisit qui, dans son entourage ou par recommandation. **Un seul
interlocuteur par profil.**

1. **Habitant de Melun sans lien avec la vie publique**, idéalement parent d'élève. C'est le test central.
2. **Élu municipal ou ancien élu** d'une commune d'Île-de-France (pas nécessairement de Melun). Il juge l'exactitude
   et l'équité de la présentation.
3. **Journaliste local ou de presse régionale.** Il juge la vérifiabilité : peut-il réutiliser le dossier ?
4. **Agent public** d'une collectivité, en finances, commande publique ou politique de la ville. Il juge la justesse
   technique (DPV, marchés, réception).
5. **Personne concernée par l'accessibilité** : parent d'un enfant en situation de handicap, association. Il juge si le
   dossier répond aux vraies questions.

**Règle d'équilibre** : ne pas choisir deux personnes du même bord politique connu ; ne pas solliciter un élu de la
majorité ou de l'opposition de Melun directement concerné par le dossier (conflit d'intérêts).

## 4. Déroulé (par interlocuteur, 20 minutes au plus)

1. **Envoi** du message type (`email-type.md`) avec le dossier en pièce jointe (PDF ou lien).
2. **Lecture libre**, sans explication préalable. On ne présente pas Repère avant la lecture.
3. **Cinq questions**, posées par écrit ou en appel de 10 minutes, toujours dans cet ordre :
   1. En une phrase, qu'est-ce qui a été décidé ? *(compréhension)*
   2. Sur une échelle de 1 à 5, croyez-vous ce dossier ? Pourquoi pas plus ? *(confiance)*
   3. Qu'est-ce qui vous a manqué, ou qu'est-ce qui était de trop ? *(contenu)*
   4. Auriez-vous trouvé ces informations seul ? Combien de temps cela vous aurait-il pris ? *(valeur)*
   5. Sur quelle autre décision voudriez-vous un tel dossier ? *(demande réelle)*
4. **Notes** : réponses recopiées telles quelles dans `docs/CONCIERGE-MVP/retours/<profil>.md`, avec la date, **sans nom**
   ni coordonnées (aucune donnée personnelle conservée dans le dépôt).

## 5. Critères de réussite, fixés avant le test

| Critère | Seuil |
|---|---|
| Compréhension : la phrase de la question 1 contient l'école, le montant de l'État et l'année | 4 sur 5 |
| Confiance : note de 4 ou 5 | 3 sur 5 |
| Valeur : « je n'aurais pas trouvé seul », ou plus d'une heure de recherche estimée | 3 sur 5 |
| Demande : au moins une autre décision demandée spontanément | 3 sur 5 |
| **Erreur factuelle signalée et confirmée** | **0** (une seule suffit à arrêter et corriger) |

Les seuils ne se modifient pas après coup. Un échec est un résultat : il est écrit tel quel dans le bilan.

## 6. Ce qui est interdit pendant le test

- Défendre le dossier ou expliquer ce que l'interlocuteur n'a pas compris : on note, on ne corrige pas.
- Promettre une fonctionnalité, une date ou une gratuité au-delà du manifeste (`docs/MANIFESTE.md`).
- Recueillir des données personnelles au-delà du nécessaire pour répondre ; ne rien conserver d'identifiant.
- Présenter le dossier comme produit par une machine ou par l'État : c'est un dossier rédigé à la main pour Repère.

## 7. Calendrier

| Étape | Durée |
|---|---|
| Choix des 5 interlocuteurs par le porteur | 1 jour |
| Envoi des messages | 1 jour |
| Réponses et entretiens | 5 à 7 jours |
| Bilan écrit (`docs/CONCIERGE-MVP/bilan.md`) | 1 jour |

## 8. Bilan attendu

Une page :
- le tableau des critères, rempli ;
- les erreurs signalées ;
- les manques cités au moins deux fois ;
- les décisions demandées ;
- une recommandation : construire, modifier ou abandonner la mémoire des décisions.
