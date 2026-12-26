#!/usr/bin/env python3
"""LES COMPETENCES DE CHAQUE INTERCOMMUNALITE D'ILE-DE-FRANCE (porteur, 26/12/2026).

Source : BANATIC, base nationale sur l'intercommunalite (ministere de l'Interieur, DGCL), export « France » en xlsx (80 Mo), publie sur
data.gouv.fr. Lance A LA MAIN sur un runner, jamais par la collecte du matin : une competence change rarement, et 80 Mo de plus chaque
jour fragiliseraient la publication. Le fichier produit est versionne avec sa date de releve, affichee a l'ecran.

Garde : le nom officiel, le nombre de communes, les competences marquees « OUI ». « NON » et les cases vides ne sont pas ecrites.
Jamais repris : le nom du president (l'ecran le lit ailleurs quand la source est a jour), le telephone, le courriel.
Verifie : chaque intercommunalite du decoupage est trouvee, avec au moins ses communes franciliennes (le Pays Houdanais en a quatre
hors de la region) ; sinon rien n'est ecrit.

Usage : python3 outils/banatic_idf.py <export.xlsx> <codes-competences.csv> <categorie-competences.csv> <decoupage-idf.json> <sortie.json> <AAAA-MM-JJ>
"""
import csv
import json
import re
import sys


def lire_csv(chemin):
    with open(chemin, "rb") as f:
        brut = f.read()
    try:
        texte = brut.decode("utf-8-sig")
    except UnicodeDecodeError:
        texte = brut.decode("cp1252")
    return [l for l in csv.reader(texte.splitlines(), delimiter=";") if l and l[0].strip()]


def cle(s):
    return re.sub(r"\W+", "", str(s or "").replace("’", "'")).lower()


def abreger(nom):
    """Sans les renvois d'articles entre parentheses ou en fin de libelle : l'ecran dit que les libelles sont abreges."""
    n = str(nom).replace("’", "'")
    n = re.sub(r"\s*\((?:[^()]*\b(?:L|R|D|V|Art|art|article|articles)\b\.?[^()]*)\)", "", n)
    n = re.sub(r",?\s*(?:en application de|dans les conditions prévues (?:à|au)|au sens de|visées à|en application des) l?(?:'|es )?articles?\b.*$", "", n)
    n = re.sub(r"\s+", " ", n).strip(" ;,.")
    n = re.sub(r"^Exercice de la compétence ", "", n)
    n = re.sub(r"\bE(?=laboration|tudes|clairage)", "É", n)
    return n[0].upper() + n[1:]


def main(xlsx, codes, categories, decoupage, sortie, jour):
    import openpyxl
    cats = {l[0].strip(): l[1].strip() for l in lire_csv(categories)[1:]}
    par_nom = {cle(l[1]): (l[0].strip(), l[2].strip()) for l in lire_csv(codes)[1:]}
    attendu = {}
    for c in json.load(open(decoupage, encoding="utf-8"))["communes"]:
        for k in ("epci", "ept"):
            if c.get(k):
                attendu.setdefault(c[k]["code"], [c[k]["nom"], set()])[1].add(c["codeInsee"])
    feuille = openpyxl.load_workbook(xlsx, read_only=True).worksheets[0]
    lignes = feuille.iter_rows(values_only=True)
    entete = [str(x or "").strip() for x in next(lignes)]
    i_siren, i_nom, i_nature, i_membres = (entete.index(x) for x in ("N° SIREN", "Nom du groupement", "Nature juridique", "Nombre de membres"))
    debut, fin = entete.index("Nombre de compétences exercées") + 1, entete.index("Autres")
    colonnes, inconnues = [], []
    for i in range(debut, fin):
        t = par_nom.get(cle(entete[i]))
        (colonnes if t else inconnues).append((i, entete[i], t))
    lus = {}
    for r in lignes:
        s = str(r[i_siren])
        if s in attendu and s not in lus:
            lus[s] = r
    ecarts = [f"{s} {n[0]} : {lus[s][i_membres] if s in lus else 'absente'} au lieu de {len(n[1])}" for s, n in attendu.items() if s not in lus or int(lus[s][i_membres] or 0) < len(n[1])]
    print(f"BANATIC : {len(lus)} intercommunalites sur {len(attendu)}, {len(colonnes)} competences, {len(inconnues)} sans categorie : {[x[1][:60] for x in inconnues]}", flush=True)
    if ecarts:
        sys.exit("ecarts de perimetre, rien n'est ecrit : " + " ; ".join(ecarts))
    competences = [{"nom": abreger(n), "cat": t[1] if t else None} for _, n, t in colonnes + inconnues]
    out = {}
    for s, r in sorted(lus.items()):
        out[s] = {"nom": attendu[s][0], "nature": r[i_nature], "communes": int(r[i_membres]),
                  "oui": [k for k, (i, _, _) in enumerate(colonnes + inconnues) if r[i] == "OUI"]}
    json.dump({"v": 1, "source": {"producteur": "Ministère de l'Intérieur, BANATIC", "licence": "Licence Ouverte 2.0",
                                  "url": "https://www.data.gouv.fr/datasets/base-nationale-sur-les-intercommunalites", "releve_le": jour},
               "categories": cats, "competences": competences, "intercos": out}, open(sortie, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))


if __name__ == "__main__":
    main(*sys.argv[1:])
