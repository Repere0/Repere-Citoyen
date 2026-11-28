# Créer l'association qui portera Repère (loi 1901)

28/11/2026 · statut : **procédure préparée, rien n'est engagé**. Ce document n'est pas un conseil juridique ; les étapes viennent des fiches officielles (service-public.gouv.fr), vérifiées le 28/11/2026.

## ⚠️ À lire avant de commencer : l'association met fin à l'anonymat de l'éditeur

Aujourd'hui, Repère est édité « à titre non professionnel par une personne physique », ce qui permet d'afficher seulement « L'équipe Repère » (loi du 21 juin 2004, LCEN, art. 1-1, II). **Une association est une personne morale : cette exception ne s'applique plus.** Les mentions légales devront alors nommer :
- la dénomination et le siège de l'association ;
- le **directeur ou la directrice de la publication**, en principe le président ou la présidente (nom publié).

Décision à prendre avant la déclaration : qui accepte d'être nommé comme directeur de la publication. Le test `conformite.test.mjs` (qui refuse tout nom de personne dans les mentions) devra être modifié dans la même PR que les nouvelles mentions.

## Les étapes

1. **Réunir au moins deux personnes.** La loi de 1901 exige deux membres fondateurs au minimum, majeurs et capables de contracter.
2. **Écrire les statuts.** Contenu minimal : nom, objet, siège, durée, conditions d'adhésion, organes (assemblée générale, bureau), ressources, dissolution. Points propres à Repère, à inscrire dans l'objet ou en article dédié :
   - objet : « rendre accessibles à tous, gratuitement et sans publicité, des informations publiques sourcées sur les institutions et les finances locales et nationales, de façon neutre » ;
   - **neutralité** : l'association ne soutient aucun candidat, parti ni position politique ; reprendre les sept promesses de `docs/MANIFESTE.md` ;
   - **gratuité** : l'application reste gratuite ; ressources : cotisations, dons, subventions publiques sans contrepartie éditoriale ;
   - **indépendance** : aucun financeur ne peut intervenir sur le contenu.
3. **Tenir l'assemblée générale constitutive.** Elle adopte les statuts et élit le bureau. Rédiger un procès-verbal signé.
4. **Composer le bureau.** Président·e (représentant légal, directeur de la publication), trésorier·ère, secrétaire. Un même membre ne cumule pas présidence et trésorerie (recommandé, pas obligatoire).
5. **Déclarer l'association.** En ligne sur service-public.gouv.fr (« Le Compte Asso »), ou par le formulaire Cerfa 13973 au greffe des associations du département du siège. Pièces : statuts signés, procès-verbal, liste des dirigeants. **Gratuit** depuis le 1er janvier 2020.
6. **Récépissé, puis publication au Journal officiel (JOAFE).** Automatique et **gratuite** après la déclaration, environ une à deux semaines plus tard. C'est elle qui donne à l'association sa capacité juridique (ouvrir un compte, recevoir des dons, signer).
7. **Après la publication.**
   - Demander un numéro SIRET seulement si l'association en a besoin (subvention, emploi) ; ce n'est pas automatique.
   - Ouvrir un compte bancaire au nom de l'association. Frais bancaires possibles : **dépense à signaler avant** (règle du projet).
   - **Reçus fiscaux** : n'en délivrer aucun sans avoir vérifié que l'association est « d'intérêt général » (procédure de rescrit fiscal possible). Un reçu délivré à tort expose l'association à une amende.
   - Transférer à l'association : le nom de domaine (une fois acheté), les comptes Cloudflare, Netlify et GitHub (organisation), les adresses de contact, les comptes sur les réseaux.
   - Mettre à jour les mentions légales (document et écran), `docs/MANIFESTE.md` et `CONTEXTE_PROJET.md`.

## Les quatre rôles

Les rôles décrivent un travail, pas une fonction élue : une même personne peut en tenir plusieurs au début. Chacun a un **suppléant** dès que possible, pour qu'aucune connaissance ne dépende d'une seule personne.

| Rôle | Responsable de | Peut | Ne peut pas |
|---|---|---|---|
| **Technique** | le code, la CI, l'hébergement (Cloudflare, Netlify), la sécurité, les sauvegardes | fusionner une PR dont la CI est verte, après relecture | toucher un invariant sans décision de l'assemblée ou du bureau (ADR) |
| **Données** | la collecte, les sources, la fraîcheur, les signalements d'erreurs (`docs/CORRECTION_DONNEES.md`) | corriger une erreur de Repère, retirer une donnée douteuse | modifier une donnée officielle à la main ; ajouter une source sans provenance |
| **Éditorial** | les textes affichés (dictionnaire, Mot du jour, résumés, fil éditorial), la neutralité | valider (`valide: true`) un texte, refuser un brouillon | publier un texte non sourcé ; laisser une IA publier seule |
| **Associatif** | les statuts, l'assemblée, les adhésions, les dons, la trésorerie, les mentions légales | signer pour l'association (président·e), engager une dépense votée | engager une dépense non votée ; accepter un financement assorti d'une condition sur le contenu |

Toute décision qui change une promesse du manifeste ou un invariant de `CLAUDE.md` est prise collectivement et écrite dans un ADR (`docs/adr/`).

## Sources

- service-public.gouv.fr, « Combien coûte la publication au Journal officiel pour une association ? » (fiche F34724, vérifiée le 09/09/2025) : publication gratuite.
- Loi du 1er juillet 1901, article 1er (deux personnes au moins) ; décret du 16 août 1901.
- Loi n° 2004-575 du 21 juin 2004 (LCEN), article 1-1 : mentions obligatoires de l'éditeur d'un service en ligne.
