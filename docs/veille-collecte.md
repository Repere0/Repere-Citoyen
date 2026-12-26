# Veille de la collecte (« Heartbeat »)

Décision du porteur, 27/11/2026. Spec et plan : `claude/Repere_Spec_Plan_Heartbeat_Collecte_27_11_2026.md` (projet).

## Pourquoi

Les deux alertes de collecte (`outils/sante_publique.sh`, `outils/alerte_collecte.mjs`) tournent **dans**
`collecte.yml`. Une collecte qui ne démarre pas ne les déclenche pas. La veille tourne dans un workflow séparé.

## Ce qu'elle regarde (deux fois par jour, 09:23 et 21:41 UTC)

| signal | alerte si |
|---|---|
| dernière collecte réussie sur `main` | plus de 40 h, ou aucune |
| état du workflow `collecte.yml` | autre chose que `active` (alerte immédiate) |
| `build.construit_le` de la production | plus de 40 h alors que la collecte réussit |

La production injoignable s'écrit « impossible à vérifier » et n'alerte jamais à elle seule.

## Le seuil de 40 h

Mesure du 27/11/2026 : le cron de 05:47 UTC démarre entre 13:37 et 16:30 UTC. Deux réussites peuvent être séparées
d'environ 35 h sans panne. Délai de détection au pire : environ 40 h + 12 h.

## L'alerte

Une seule issue, titre fixe « [ALERTE] veille : la collecte ne donne plus signe de vie », assignée au propriétaire
(donc un courriel), mise à jour sans bruit, fermée seule au retour. Le code d'issue est partagé avec
`alerte_collecte.mjs` (`publierIssue`).

## Prouver qu'elle marche

- Local : `node outils/veille_collecte.mjs --a-sec [--seuil 1]` (aucune issue touchée).
- Réel : Actions → « Veille de la collecte » → Run workflow, `seuil_heures` = 1. L'issue doit s'ouvrir et le courriel
  arriver. Attention : il faut que la dernière collecte réussie date de **plus de 2 h** (l'âge est arrondi à l'heure
  inférieure). Puis relancer avec 40 : l'issue doit se fermer.

## Ce qu'elle ne voit pas

Un arrêt de GitHub Actions pour tout le dépôt : la veille vit au même endroit que la collecte. Aucun service tiers
pour la V1 (décision du porteur) ; on réagit à la main.

## Désynchronisation entre Netlify et Git (25/12/2026)

La collecte écrit le même manifeste d'empreintes à deux endroits : dans Git et sur Netlify. L'application refuse de se construire s'ils diffèrent.

| Situation | Ce qui est mis en ligne | Ce que voit le lecteur (Couverture des données) | Alerte |
|---|---|---|---|
| Tout est d'accord | la nouvelle version | « Dernière collecte réussie : … » | aucune |
| L'enregistrement Git échoue | rien, Netlify n'est pas publié non plus | la date de la collecte précédente, dans un cadre au-delà de 24 h | issue de la collecte |
| Netlify et Git diffèrent après une collecte | la dernière version cohérente, à l'identique | « Désynchronisation », dans un cadre | job rouge, puis issue de la veille |
| Netlify et Git diffèrent lors d'un push | rien | rien de nouveau | job rouge |
| Netlify injoignable | rien | la date précédente | job rouge |
| Désaccord, et aucune version gardée | rien | rien de nouveau | job rouge |

**Que faire :** relancer « Collecte quotidienne » depuis `main`, puis vérifier que l'étape « Committer ce qui a change » est verte.

**Prouvé :** `mono/apps/mobile/tests/desynchro.test.mjs` joue ces cas avec le vrai script de construction et les vraies commandes de `cloudflare.yml`, sur un dépôt miniature. **Non prouvé :** le cache de GitHub (la version gardée) et l'envoi à Cloudflare, qui n'existent qu'en ligne. À observer au premier cas réel.

## Une source échoue, le reste se publie (26 décembre 2026)

- **Envoi coupé** : si le serveur s'arrête avant la fin annoncée, la collecte redemande la suite (six fois au plus, sept minutes en tout).
- **Source en échec malgré tout** : pour les scrutins, les questions au Gouvernement, les questions écrites et les rapports des députés, la dernière version publiée est reprise, avec sa date de relevé. Chaque fichier est contrôlé contre le manifeste commité ; toute la famille, ou rien (`mono/scripts/reprendre-publication.mjs`).
- **Pourquoi** : dans la nuit du 25 au 26, l'archive des questions écrites est arrivée coupée. La collecte de 4 h 43 a publié le reste, et les questions écrites ont disparu du site jusqu'à la collecte suivante.
- Dans ce cas, le lancement reste rouge sur GitHub même si le site est à jour : l'étape « Signaler les échecs de collecte » nomme la source.

## Netlify ne sert plus que les données (26 décembre 2026)

Décision du porteur : l'ancien site montrait encore des faits choisis à la main. `mono/scripts/ancien-site.mjs`, lancé par la chaîne, ne laisse que `/data/` sur
`repereapp.netlify.app`. Toute autre adresse mène au site actuel (301). **Ne jamais rediriger `/data/`** : la construction Cloudflare, l'application sur
téléphone et la collecte y lisent les données. Un service worker qui s'efface sort les anciens visiteurs de leur copie en cache.

Retour arrière : annuler la PR puis relancer la collecte, ou republier le déploiement précédent dans Netlify. Un navigateur garde une redirection 301 en mémoire.
