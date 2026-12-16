---
type: adr
numero: "0027"
source: docs/adr/0027-projets-aides-et-finances.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0027-projets-aides-et-finances.md` : toute modification passe par une PR sur ce fichier.

# ADR 0027 — Projets aidés par l'État : titres accentués, thèmes Repère, aperçu en haut de Finances

- Date : 16 décembre 2026
- Statut : **accepté** (porteur, 16/12/2026, 12 h 08 : plafond de 1 900 px quand la commune a des projets, aperçu
  complet gardé, « à condition qu'il reste compact et scannable, 2 ou 3 exemples, pas un mur de tuiles »). La condition
  est gardée par `projets-aides-web.mjs` : avec 86 projets, l'aperçu garde deux exemples et mesure 318 px.
- N'amende aucun invariant. Remplace, pour les projets, la règle « intitulé recopié mot pour mot, accents manquants
  compris » (outils/projets_etat.py, 14/09/2026) **pour le titre affiché seulement**. L'intitulé officiel reste écrit
  mot pour mot dans la fiche.

## Le constat (Melun, 390 × 844)

- La ligne « 22 projets aidés par l'État › » était en bas de Finances, sous « Détails du calcul ».
- La liste empilait des cartes grises. Chaque en-tête était en capitales (« 2025 · AIDE DOTATION DE SOUTIEN… »),
  l'intitulé sans accents entre guillemets, et la même phrase revenait sous chaque projet.
- Aucun filtre par thème ou par année : la source (DGCL) ne publie ni thème ni quartier.

## La décision

1. **Titre accentué, intitulé officiel gardé.** Les accents sont remis par un dictionnaire fermé
   (`src/lib/projets.ts`). Un mot absent du dictionnaire reste tel quel, et « a » ne devient « à » que devant une liste
   fixe de mots. Un test vérifie, sur les 1 620 intitulés de la bêta, que le titre ne diffère de l'intitulé que par les
   accents et la première capitale. La fiche de chaque projet écrit « Intitulé officiel : « … » (accents ajoutés par
   Repère dans le titre) ».
2. **Thème attribué par Repère.** Dix thèmes et « Autre », dans un ordre fixe. Le premier thème dont un mot apparaît
   dans l'intitulé l'emporte ; un mot de quatre lettres ou moins se compare en mot entier (« Pontault » n'est pas un
   pont). Mesure sur la bêta : 141 projets « Autre » sur 1 620. Le filtre est intitulé « Thème (regroupement fait par
   Repère d'après l'intitulé) », et la fiche le redit. **Aucun quartier n'est déduit.** Aucune couleur neuve : l'icône
   et le nom portent le thème (invariant 7).
3. **Aperçu remonté.** Sous le chiffre héros de Finances : le compteur, la somme des aides (« calcul Repère »), deux
   projets de l'exercice le plus récent dans l'ordre de la source (**jamais triés par montant**), « Voir les N projets »
   et la source. La liste complète a des filtres compacts (thème, année, aide), une recherche, et une ligne par projet
   (icône, titre, année · aide · thème, montant de l'État, part du coût en barre). Toucher une ligne la déplie, avec
   `aria-expanded` et `aria-controls`. Le premier projet est ouvert d'office, pour que le détail se voie sans chercher le
   geste ; c'est aussi là que se lit la phrase du site (meme-verite.mjs).
4. **Hauteur de Finances.** La décision C11 (01/12/2026) plafonnait Finances à deux écrans (1 688 px). Avec l'aperçu,
   la mesure donne **1 853 px pour Melun et 1 833 px pour Paris (2,2 écrans)**, même après ces gains :
   - une seule pastille de source dans la carte du chiffre (il y en avait deux) ;
   - pied de page resserré ;
   - « Voir les 22 projets » sur une ligne.
   Le plafond de `ux-p0-web.mjs` passe à **1 900 px** quand la commune a des projets publiés ; il reste à deux écrans
   sans projets. Le chiffre héros reste dans le premier écran (garde inchangée).

## Ce qui a été écarté

- **Remettre les accents dans le fichier de données** : cela aurait réécrit la donnée officielle. Le titre est
  calculé à l'affichage, et la donnée reste celle de la DGCL.
- **Trier l'aperçu par montant** (« projets phares ») : c'est un choix éditorial déguisé. L'ordre reste celui de la
  source, le plus récent d'abord.
- **Un aperçu sur l'accueil** : l'accueil vient d'être validé à 1 245 px (ADR 0026).
