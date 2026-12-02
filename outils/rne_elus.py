#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Les AUTRES élus locaux, relevés à la source (RNE) chaque nuit — 02/12/2026 (porteur : « la même méthode que
pour les maires »).

POURQUOI. Les maires et leurs adjoints sont relevés chaque nuit par outils/rne.py (table du RNE du 20/11/2026 lue le
02/12/2026). Les autres élus viennent encore du bloc REPERE_RNE du fichier autonome, figé au 11/08/2026 :
  - les délégués qu'une commune envoie à son intercommunalité (table des conseillers communautaires) ;
  - le conseil départemental (table des conseillers départementaux) ;
  - le conseil régional (table des conseillers régionaux).

CE QUE FAIT CE SCRIPT (sur le runner : le conteneur ne joint pas data.gouv.fr). Il lit les trois tables, annonce leur
en-tête tel qu'il est publié (« décrire avant de deviner »), et écrit mono/scripts/elus-locaux.json :

    { v, source: { producteur, licence, url, releve_le, tables: { epci|cd|cr: { titre, modifie, lignes } } },
      epci: { insee: { epci, delegues: [ {nom, fonction, debut} ] } } | null,
      departements: { "77": [ {nom, fonction, debut, canton} ] } | null,
      regions: { "11": [ {nom, fonction, debut} ] } | null }

Une section dont la table n'a pas pu être lue, ou qui est trop maigre, vaut null, et on le dit : le bloc figé reste
alors en place pour elle (la règle d'adoption vit dans extract-html.js, comme pour les maires).
Rien d'autre n'est gardé : ni date de naissance, ni sexe, ni profession, ni étiquette (invariant 8, comme rne.py).
Le nom est « Prénom NOM », tel que le RNE l'écrit.

Usage : python3 outils/rne_elus.py --produire
"""
import datetime, json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rne import JEU, annoncer, colonne, code_commune, table, telecharger  # noqa: E402

DEST = "mono/scripts/elus-locaux.json"
# Seuils de vraisemblance (France entière). En dessous, la table est tenue pour incomplète : rien n'est adopté pour
# cette section. Ordres de grandeur publics : ~4 000 conseillers départementaux, ~1 900 régionaux, plus de 60 000
# conseillers communautaires. Les seuils sont volontairement bas : ils arrêtent une table tronquée, pas une variation.
SEUILS = {"epci": 30000, "cd": 2000, "cr": 1000}


def personne(l, c_pre, c_nom, c_fon, c_deb):
    return {
        "nom": ("%s %s" % (l[c_pre].strip(), l[c_nom].strip())).strip() or "Nom non renseigné",
        "fonction": l[c_fon].strip() if c_fon is not None and c_fon < len(l) else "",
        "debut": (l[c_deb].strip() or None) if c_deb is not None and c_deb < len(l) else None,
    }


def colonnes_personne(entete):
    return (colonne(entete, "prenom"), colonne(entete, "nom", "elu", sauf=("prenom",)),
            colonne(entete, "libelle", "fonction"), colonne(entete, "debut", "fonction"))


def lire_epci(entete, lignes):
    c_dep, c_com = colonne(entete, "code", "departement"), colonne(entete, "code", "commune")
    c_epci = colonne(entete, "libelle", "epci")
    c_pre, c_nom, c_fon, c_deb = colonnes_personne(entete)
    if None in (c_com, c_pre, c_nom):
        raise ValueError("colonnes commune/nom/prenom non reconnues")
    out, n = {}, 0
    for l in lignes:
        if len(l) <= max(c_com, c_pre, c_nom):
            continue
        code = code_commune(l, c_dep, c_com)
        e = out.setdefault(code, {"epci": l[c_epci].strip() if c_epci is not None and c_epci < len(l) else None, "delegues": []})
        e["delegues"].append(personne(l, c_pre, c_nom, c_fon, c_deb))
        n += 1
    return out, n


def lire_cd(entete, lignes):
    c_dep, c_can = colonne(entete, "code", "departement"), colonne(entete, "code", "canton")
    c_pre, c_nom, c_fon, c_deb = colonnes_personne(entete)
    if None in (c_dep, c_pre, c_nom):
        raise ValueError("colonnes departement/nom/prenom non reconnues")
    out, n = {}, 0
    for l in lignes:
        if len(l) <= max(c_dep, c_pre, c_nom):
            continue
        p = personne(l, c_pre, c_nom, c_fon, c_deb)
        p["canton"] = (l[c_can].strip() or None) if c_can is not None and c_can < len(l) else None
        out.setdefault(l[c_dep].strip().zfill(2), []).append(p)
        n += 1
    return out, n


def lire_cr(entete, lignes):
    c_reg = colonne(entete, "code", "region")
    c_pre, c_nom, c_fon, c_deb = colonnes_personne(entete)
    if None in (c_reg, c_pre, c_nom):
        raise ValueError("colonnes region/nom/prenom non reconnues")
    out, n = {}, 0
    for l in lignes:
        if len(l) <= max(c_reg, c_pre, c_nom):
            continue
        out.setdefault(l[c_reg].strip().zfill(2), []).append(personne(l, c_pre, c_nom, c_fon, c_deb))
        n += 1
    return out, n


LECTEURS = {"epci": ("conseillers-communautaires", lire_epci), "cd": ("conseillers-departementaux", lire_cd),
            "cr": ("conseillers-regionaux", lire_cr)}
SORTIES = {"epci": "epci", "cd": "departements", "cr": "regions"}


def produire():
    meta = json.loads(telecharger(JEU))
    ress = {(r.get("title") or "").lower(): r for r in meta.get("resources", [])}
    paquet = {"v": 1, "source": {
        "producteur": "Ministère de l'Intérieur — Répertoire national des élus", "licence": "ODbL 1.0",
        "url": "https://www.data.gouv.fr/datasets/repertoire-national-des-elus-1/",
        "releve_le": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d"), "tables": {}}}
    for cle, (motif, lire) in LECTEURS.items():
        r = next((r for t, r in ress.items() if motif in t), None)
        paquet[SORTIES[cle]] = None
        if not r:
            annoncer(cle, "table « %s » introuvable dans le jeu : bloc figé conservé" % motif)
            continue
        try:
            entete, lignes = table(r)
            annoncer(cle, "%s, modifiée %s, en-tête=%s" % (r.get("title"), r.get("last_modified"), json.dumps(entete, ensure_ascii=False)))
            donnees, n = lire(entete, lignes)
        except Exception as e:  # une table illisible : on le dit, les autres continuent
            annoncer(cle, "table illisible (%r) : bloc figé conservé" % (e,))
            continue
        if n < SEUILS[cle]:
            annoncer(cle, "relevé maigre : %d lignes (seuil %d), bloc figé conservé" % (n, SEUILS[cle]))
            continue
        paquet[SORTIES[cle]] = donnees
        paquet["source"]["tables"][cle] = {"titre": r.get("title"), "modifie": str(r.get("last_modified") or "")[:10], "lignes": n}
        annoncer(cle, "%d lignes lues, %d entrées" % (n, len(donnees)))
    os.makedirs(os.path.dirname(DEST), exist_ok=True)
    with open(DEST, "w", encoding="utf-8") as f:
        json.dump(paquet, f, ensure_ascii=False, separators=(",", ":"))
    annoncer("ecrit", "%s : %s, %.1f Mo" % (DEST, ", ".join("%s=%s" % (k, "oui" if paquet[v] else "non") for k, v in SORTIES.items()),
                                              os.path.getsize(DEST) / 1e6))


if __name__ == "__main__":
    if "--produire" in sys.argv:
        try:
            produire()
        except SystemExit:
            raise
        except Exception as e:
            annoncer("echec", repr(e))
            sys.exit(1)
    else:
        print(__doc__)
        sys.exit(2)
