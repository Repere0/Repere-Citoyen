# -*- coding: utf-8 -*-
"""patch_38_licence_rne.py — la licence du Repertoire national des elus, telle que la fiche officielle la donne (28/12/2026).

Repere affichait « ODbL 1.0 ». La fiche data.gouv.fr du jeu annonce la Licence Ouverte 2.0 (champ license = lov2, lu le
28/12/2026), et outils/rne.py l'ecrivait deja. Decision du porteur : corriger avant le gel. Seule la mention change ;
aucun nom, aucune fonction, aucune date du bloc REPERE_RNE n'est touche (verifie en bas)."""
import io, json, re

APP, SOURCES = "app_repere_v18_20.html", "mono/apps/web/src/routes/Sources.jsx"
URL = "https://www.data.gouv.fr/pages/legal/licences/etalab-2.0"
bloc = lambda s: json.loads(re.search(r"window\.REPERE_RNE = (\{.*\});?\n", s).group(1))

s = io.open(APP, encoding="utf-8").read()
avant = bloc(s)
for a, b, n in [
    ("(ministère de l'Intérieur, ODbL 1.0)", "(ministère de l'Intérieur, Licence Ouverte 2.0)", 1),
    ("(ministère de l\\'Intérieur, ODbL 1.0)", "(ministère de l\\'Intérieur, Licence Ouverte 2.0)", 1),
    ("diffusé sous licence ODbL 1.0 : mentionner", "diffusé sous Licence Ouverte 2.0 : mentionner", 1),
    ("diffusé sous licence ODbL 1.0, qui impose", "diffusé sous Licence Ouverte 2.0, qui impose", 1),
    ("Répertoire national des élus (ODbL 1.0).", "Répertoire national des élus (Licence Ouverte 2.0).", 1),
    ("ministère de l'Intérieur, licence ODbL 1.0. Affiliation", "ministère de l'Intérieur, Licence Ouverte 2.0. Affiliation", 1),
    ('"licence":"ODbL 1.0","licence_url":"https://opendatacommons.org/licenses/odbl/1-0/"', '"licence":"Licence Ouverte 2.0","licence_url":"' + URL + '"', 1),
    ("Licence    : ODbL 1.0 — https://opendatacommons.org/licenses/odbl/1-0/", "Licence    : Licence Ouverte 2.0 — " + URL, 1),
    ("Producteur : ministère de l'Intérieur. Licence ODbL 1.0", "Producteur : ministère de l'Intérieur. Licence Ouverte 2.0", 2),
    ("/* ODbL 1.0", "/* Licence Ouverte 2.0", 3),
]:
    assert s.count(a) == n, "%s : %d fois au lieu de %d" % (a, s.count(a), n)
    s = s.replace(a, b)
assert "ODbL" not in s
apres = bloc(s)
for m in (avant["meta"], apres["meta"]):
    m.pop("licence"); m.pop("licence_url")
assert avant == apres, "le bloc a change ailleurs que sur sa licence"
io.open(APP, "w", encoding="utf-8", newline="").write(s)

w = io.open(SOURCES, encoding="utf-8").read()
a = "(ministère de l'Intérieur, ODbL 1.0)"
assert w.count(a) == 1
io.open(SOURCES, "w", encoding="utf-8", newline="").write(w.replace(a, "(ministère de l'Intérieur, Licence Ouverte 2.0)"))
print("licence du RNE corrigee")
