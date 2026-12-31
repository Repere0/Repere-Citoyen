# Gel de décembre 2026

- **Tag** : `v1.0-gel-decembre-2026`, posé sur le HEAD de `main` après la fusion de cette note.
- **Dernier commit de code avant le gel** : `dc1100dece3d8c8112e3cbe15152fc04bce8af8e` (`main`, fusion de la #399, 31/12/2026 à 12 h 43, heure de Paris).
- **Décision** : porteur, 31/12/2026, « sprint final avant gel ». Après le tag, plus aucune fusion sur `main`, sauf un retour arrière urgent.

## Ce qui est gelé

- 229 PR fusionnées entre le 15/12 et le 31/12 au matin (recherche GitHub `is:pr is:merged merged:>=2026-12-15`), puis le sprint final : #397, #398, #399 et cette note.
- Le sprint final, d'après les décisions du porteur du 31/12 :
  - **#397** : Budget avec un seul chiffre (la phrase du haut est retirée, la comparaison à la strate passe dans la carte) ; titres de variation en deux lignes ; Qui décide sans pastilles d'accès au téléphone (l'ordinateur les garde).
  - **#398** : ADR 0049, jauge en sable monochrome (amende l'ADR 0021) ; invariant 7 corrigé dans CLAUDE.md et AGENTS.md ; sceau refait ; séparateur contrasté entre segments, désormais gardé.
  - **#399** : les projets aidés annoncés en tête de Budget (option B, ligne de synthèse). Budget à 390 px : 1 832 px pour un plafond de 1 850.
- La page des fins de page (point 7) n'a pas eu de PR : « L'État : préfet de région » et « Trois questions » se replient déjà ; la barre Copier / Signaler et les liens tiennent chacun sur une ligne, dans le pied de `Page`.

## Dette d'épreuve

Le site de l'Assemblée nationale est en maintenance depuis le 30/12 au matin, après une défiguration revendiquée dans la nuit du 29 au 30. Depuis, l'épreuve s'arrête sur `pas de releve du jour (… reponse anormalement petite (562 octets) …)`, à la ligne 274 de `outils/pipeline.sh` (agenda de l'Assemblée).

Ces PR ont été fusionnées avec la règle du porteur du 30/12, 16 h 48 : échec externe prouvé par la ligne exacte, tous les autres contrôles verts, et aucun chemin qui déclenche `collecte.yml`.

#385, #386, #387, #388, #349, #393, #389, #391, #392, #394, #395, #396, #397, #398, #399, ainsi que cette note (documentation seule).

## À faire après le gel

1. **Au retour de l'Assemblée** : lancer une épreuve complète, volontaire, sur `main`. Elle valide d'un coup la dette ci-dessus.
2. **#349** (script de collecte, sans chemin qui déclenche `collecte.yml`) : elle est validée par la première collecte réussie ; sinon, retour arrière de la #349.
3. Rouvrir les fusions seulement après ces deux points.
4. Confirmer, ou laisser hors de toute communication, trois chiffres qui n'ont pas pu être vérifiés le 31/12 : 469 fichiers sans donnée personnelle, axe-core sur 22 écrans (dernier relevé : 31/10), 27 familles sur 29 (relevé du 29/12).

## État de la collecte au moment du gel

- Dernière collecte publiée : 30/12/2026 à 5 h 23 (heure de Paris).
- Aucune collecte réussie depuis ; aucune n'a tourné le 31 au matin.
- L'app montre les données du 30/12 comme une publication précédente (invariant 9).
- Avertissements de la collecte du 30/12 : `senateurs.json.groupes[].libelle` absent ; `A VERIFIER URLError senatl.html`.

## Documents

- Patch note de décembre (avec une annexe interne) : `docs/patch-notes-decembre-2026.md`.
- Version publiable, sans l'annexe : `docs/patch-notes-publiees.md`.
- Textes pour les réseaux : dans le projet claude.ai, `claude/Repere_Patch_Note_Decembre_Reseaux_31_12_2026.md`.
