# Dossier exemple — La mise en accessibilité de l'école maternelle des Capucins, à Melun

*Dossier documenté à la main, le 15/12/2026, pour le test « Concierge » de Repère. Chaque affirmation renvoie à une source
numérotée (§ 2). Ce qui n'a pas été trouvé est écrit comme tel. Ce dossier ne porte aucun jugement sur la décision.*

---

## 1. Le fait documenté

**En 2024, la ville de Melun a demandé et obtenu de l'État une subvention de 73 336 € pour rendre accessible l'école
maternelle des Capucins, sur un coût de 91 670 € hors taxe. Les travaux étaient prévus pendant les vacances d'été 2024.**

En trois lignes :

- **Qui** : la ville de Melun (conseil municipal présidé par le maire, Kadir Mebarek) et l'État (Dotation politique de la
  ville, DPV, attribuée par le préfet).
- **Quoi** : des travaux d'accessibilité : sanitaires pour les personnes à mobilité réduite, remplacement de portes non
  conformes. Ils s'inscrivent dans l'agenda d'accessibilité programmée de la ville (Ad'AP).
- **Combien** : 91 670 € HT de travaux ; 73 336 € de DPV, soit 80 % ; le reste, 18 334 € HT, à la charge de la ville
  (calcul : 91 670 − 73 336).

| Statut de chaque étape | Documenté ? |
|---|---|
| Annonce (inscription au budget) | **Documenté** (source C) |
| Marché de travaux lancé | **Documenté, source secondaire** (source D) |
| Vote du conseil municipal | **Documenté** (source A) |
| Financement de l'État | **Documenté** (source B) |
| Exécution (travaux réalisés) | **Non documenté** |
| Bilan (réception, coût final) | **Non documenté** |

---

## 2. Sources

### Sources primaires (3)

**A. Compte rendu analytique du conseil municipal de Melun du 23 mai 2024.** Ville de Melun.
<https://www.ville-melun.fr/images/Conseil-Municipal/2024/2024-05-23_CM-CR-ANA.pdf> (consulté le 15/12/2026).

- Point 5 de l'ordre du jour : « Dotation politique de la ville 2024 : approbation du programme des opérations, demande
  de subvention et autorisation de signature ».
- **Dossier n° 5** : mise en accessibilité de l'école maternelle Capucin. Coût HT : **91 670 €**. DPV sollicitée :
  **73 336 €, soit 80 % du montant HT**.
- En séance, le maire présente ce dossier en arrondissant à « 91 000 € ».
- Total de DPV sollicitée pour les cinq dossiers : **1 239 784,83 €** selon le texte de la délibération.
- Vote : le texte porte la mention « adopté à l'unanimité » (voir les limites, § 5).

**B. Jeu de données « Projets financés par les dotations de soutien à l'investissement des collectivités territoriales ».**
Direction générale des collectivités locales (DGCL), data.gouv.fr, Licence Ouverte 2.0, mise à jour du 24/07/2026.
<https://www.data.gouv.fr/datasets/projets-finances-par-les-dotations-de-soutien-a-linvestissement-des-collectivites-territoriales>

- Ligne : exercice **2024**, dispositif **DPV**, commune de Melun (code Insee 77288), intitulé « Mise en accessibilité de
  l'école Maternelle CAPUCIN », **subvention 73 336 €**, **coût 91 670 €**.
- Cette ligne est déjà publiée par Repère : fichier `/data/projets/77.json`, relevé le 15/12/2026.

**C. Décision modificative n° 3 de l'exercice 2023, note de présentation (délibération n° 2023.11.9.201).** Ville de Melun.
<https://www.ville-melun.fr/images/01-DOC/01-FINANCES/2023/2023-DM-3_Note-de-Presentation.pdf>

- L'opération « Mise en accessibilité Capucins Maternelle » figure au tableau des investissements avec la mention
  « DPV 2024 » et une recette attendue de **73 333 €**.
- La même note distingue une autre opération, « Mise en accessibilité Capucins Élémentaire ». C'est **une autre école**
  (voir § 5).

### Source secondaire (1)

**D. Avis de marché « Mise en accessibilité de l'école maternelle les Capucins ».** Ville de Melun, procédure adaptée,
relayé par le site agrégateur e-marchespublics.com :
<https://www.e-marchespublics.com/appel-offre/ile-de-france/seine-et-marne/melun/1007776/31894>

- Ce qu'en montre le moteur de recherche le 15/12/2026, la page elle-même refusant la lecture automatique :
  - date limite des offres : 19/04/2024 à 12 h ;
  - marché de moins de 90 000 € ;
  - travaux pendant les vacances d'été 2024 ;
  - objet : sanitaires PMR et portes à deux vantaux non conformes ;
  - bâtiment de plain-pied.
- **Source à remplacer par la primaire** : l'avis au profil acheteur de la ville ou au BOAMP, et surtout l'avis
  d'attribution (titulaire, montant). Non trouvés.

---

## 3. Méthodologie

1. **Point de départ** : une ligne déjà publiée par Repère (source B), choisie parce qu'elle est datée, chiffrée et
   locale, et qu'elle concerne l'école (lien avec le test central, voir `docs/VERIF-TEST-CENTRAL.md`).
2. **Remontée vers la décision locale** : recherche du vote qui demande la subvention, dans les comptes rendus du conseil
   municipal publiés par la ville (source A).
3. **Remontée vers l'annonce** : recherche de l'inscription au budget, dans les décisions modificatives et le budget
   primitif (source C).
4. **Descente vers l'exécution** : recherche du marché de travaux (source D), puis d'une réception ou d'un bilan
   (rien trouvé).
5. **Recoupement des montants** : les sources A et B donnent exactement les mêmes chiffres (91 670 € et 73 336 €). La
   source C donne 73 333 € : 3 € d'écart, prévision budgétaire faite six mois avant la demande.
6. **Aucune interprétation** : le dossier ne dit pas si la dépense est bonne, suffisante ou en retard. Il dit ce qui a été
   décidé, par qui, quand, pour combien, et ce qui manque.

*Outils : moteur de recherche, lecture des PDF publiés par la ville et des données de Repère. Note : le produit ne lit
jamais les pages de mairie (ADR 0005) ; ce dossier est un travail manuel, hors produit.*

---

## 4. Chronologie

| Date | Étape | Ce qui se passe | Source |
|---|---|---|---|
| Novembre 2023 (n° 2023.11.9.201 ; jour exact à vérifier) | **Annonce** | Le conseil inscrit l'opération au budget 2023, avec une recette de DPV 2024 attendue de 73 333 €. | C |
| Avant le 19/04/2024 | **Marché lancé** | Avis de marché en procédure adaptée ; offres attendues jusqu'au 19 avril 2024. | D (secondaire) |
| 23/05/2024 | **Vote** | Le conseil approuve le programme DPV 2024 ; dossier n° 5 : 91 670 € HT, 73 336 € sollicités (80 %). | A |
| Été 2024 | **Exécution prévue** | Travaux annoncés pendant les vacances scolaires. Réalisation **non documentée**. | D (secondaire) |
| Exercice 2024, publié le 24/07/2026 | **Financement** | L'État retient 73 336 € de DPV pour ce projet. | B |
| — | **Bilan** | Aucune réception de travaux ni aucun coût final trouvés. **Non documenté.** | — |

**Remarque d'ordre, sans interprétation** : l'appel d'offres (avril) précède le vote de la demande de subvention (mai).
Les sources ne disent pas si c'est la règle de la DPV ou un choix de calendrier de la ville.

---

## 5. Limites

1. **Exécution et bilan non documentés.** On sait que les travaux étaient prévus à l'été 2024, pas qu'ils ont eu lieu.
   Il manque : l'avis d'attribution du marché, le procès-verbal de réception, le compte administratif 2024 de la ville
   (dépense réalisée) et la date de versement de la DPV par l'État.
2. **Maternelle et élémentaire des Capucins, deux écoles, deux dossiers.**
   - Les débats du conseil en 2025 portent sur le **report** de la mise en accessibilité de l'école **élémentaire**
     des Capucins (ascenseur sur trois niveaux), pas sur la maternelle.
   - Un lecteur pressé pourrait confondre les deux. Le dossier ne parle que de la **maternelle**.
3. **Le vote n'est pas décompté.**
   - Le texte de la délibération dit « adopté à l'unanimité ».
   - Pendant la séance, deux élus annoncent une abstention ou des réserves sur **d'autres** dossiers du même programme
     (n° 1 et n° 2).
   - Le compte rendu ne donne aucun décompte. Rien n'indique d'opposition au dossier n° 5.
4. **Source D secondaire.** Les informations sur le marché viennent d'un agrégateur, lues via un moteur de recherche ; la
   page n'a pas pu être lue directement.
5. **Écart de 3 €** entre la prévision budgétaire (73 333 €, source C) et la subvention demandée puis obtenue (73 336 €,
   sources A et B). Il n'est pas expliqué ; arrondi probable, non vérifié.
6. **Montants HT.** Le coût publié par l'État (91 670 €) est le montant hors taxe de la délibération ; le coût TTC n'est
   pas publié.
7. **La date du jeu de données n'est pas celle de la décision.** Le jeu B est mis à jour en juillet 2026 pour l'exercice
   2024 ; il ne dit pas quand l'arrêté préfectoral d'attribution a été pris.

---

## 6. Ce qu'un citoyen apprend de ce dossier

- Une école de sa ville a reçu de l'argent de l'État pour devenir accessible, combien, et ce que la ville paie elle-même.
- Le conseil municipal a voté la demande en mai 2024. Il peut lire la délibération (lien A).
- On ne sait pas, à partir des documents publics trouvés, si les travaux ont été faits et à quel coût final. Il peut le
  demander à la mairie (Commission d'accès aux documents administratifs en dernier recours) ou en séance publique.
