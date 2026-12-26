#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Collecte quotidienne des sources publiques de Repere.

Ce script tourne dans GitHub Actions, pas sur le poste ni dans un conteneur Claude :
data.assemblee-nationale.fr et data.gouv.fr y sont joignables, et l'execution est
gratuite, tracee et rejouable. Chaque execution laisse une trace lisible dans
`data/journal_collecte.json` — y compris ses echecs.

PRINCIPE, et c'est le seul qui compte ici :
    une collecte qui echoue en silence est pire qu'une collecte qui n'existe pas.
Le journal enregistre donc, pour chaque source : la date de la tentative, le code
HTTP, la taille, l'empreinte, et l'erreur le cas echeant. L'application affiche
ensuite « derniere mise a jour reussie le ... » a partir de ce fichier. Un manque
visible est une information ; un manque invisible est un mensonge.

Usage :
    python3 outils/collecte.py            # tout
    python3 outils/collecte.py --liste    # affiche les sources sans rien telecharger
    python3 outils/collecte.py agenda_an  # une seule source
"""
import sys, os, io, json, time, hashlib, http.client, urllib.request, urllib.error, zipfile

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEST = os.path.join(RACINE, "data")
JOURNAL = os.path.join(DEST, "journal_collecte.json")

# ---------------------------------------------------------------------------
# Les sources. `poids` est l'ordre de grandeur observe, pour qu'un ajout de 900 Mo
# ne passe pas inapercu dans une revue. `cadence` documente ce que la source
# annonce — elle ne remplace pas la mesure : le journal dit ce qui est arrive.
# ---------------------------------------------------------------------------
SOURCES = [
    {
        "cle": "agenda_an",
        "titre": "Assemblee nationale — reunions (seance, commissions, enquetes)",
        "url": "https://data.assemblee-nationale.fr/static/openData/repository/17/vp/reunions/Agenda.json.zip",
        "fichier": "Agenda.json.zip",
        "poids": "8 Mo",
        "cadence": "quotidienne",
        "licence": "Licence ouverte",
    },
    {
        # SENAT (13/10/2026) : base « Senateurs ». Fichier CSV, pas une archive zip :
        # telecharger_une_fois verifie la taille, pas le format ; un CSV de plus de
        # 10 Ko passe. Licence : lien vers la licence ouverte, version a confirmer.
        "cle": "senateurs",
        "titre": "Senat — base Senateurs (dernier etat connu, ODSEN_GENERAL)",
        "url": "https://data.senat.fr/data/senateurs/ODSEN_GENERAL.csv",
        "fichier": "ODSEN_GENERAL.csv",
        "poids": "à mesurer",
        "cadence": "quotidienne",
        "licence": "Licence ouverte (Etalab), version à confirmer",
        "note": "Lu par outils/senateurs_idf.py : colonnes verifiees sur l'en-tete au runner.",
    },
    {
        "cle": "organes_an",
        "titre": "Assemblee nationale — acteurs, mandats et organes (historique)",
        "url": "https://data.assemblee-nationale.fr/static/openData/repository/17/amo/tous_acteurs_mandats_organes_xi_legislature/AMO30_tous_acteurs_tous_mandats_tous_organes_historique.json.zip",
        "fichier": "AMO30.json.zip",
        "poids": "14 Mo",
        "cadence": "quotidienne",
        "licence": "Licence ouverte",
        "note": "Indispensable pour NOMMER les instances : sans lui, 39 % des reunions "
                "s'afficheraient avec un code au lieu d'un nom.",
    },
    {
        "cle": "questions_gouvernement",
        "titre": "Assemblée nationale — Questions au Gouvernement",
        "url": "https://data.assemblee-nationale.fr/static/openData/repository/17/questions/questions_gouvernement/Questions_gouvernement.json.zip",
        "fichier": "Questions_gouvernement.json.zip",
        "poids": "à mesurer",
        "cadence": "quotidienne",
        "licence": "Licence ouverte",
        "note": "Source officielle ; le schéma doit être décrit sur l'archive réelle avant publication dans Repère.",
    },
    {
        "cle": "questions_ecrites",
        "titre": "Assemblée nationale — Questions écrites",
        # 09/12/2026 (porteur) : même dépôt que les Questions au Gouvernement. La page du portail ne liste que la
        # 16e législature ; l'adresse de la 17e suit le schéma de toutes les autres archives de la 17e. Si elle
        # répond autrement, le journal le dit et l'onglet « Questions écrites » affiche l'absence (invariant 5).
        "url": "https://data.assemblee-nationale.fr/static/openData/repository/17/questions/questions_ecrites/Questions_ecrites.json.zip",
        "fichier": "Questions_ecrites.json.zip",
        "poids": "à mesurer",
        "cadence": "quotidienne",
        "licence": "Licence ouverte",
        "note": "Source officielle ; le schéma est décrit sur l'archive réelle (docs/schema_questions_ecrites.md).",
    },
    {
        "cle": "scrutins_an",
        "titre": "Assemblee nationale — scrutins publics",
        "url": "https://data.assemblee-nationale.fr/static/openData/repository/17/loi/scrutins/Scrutins.json.zip",
        "fichier": "Scrutins.json.zip",
        "poids": "~10 Mo",
        "cadence": "quotidienne",
        "licence": "Licence ouverte",
    },
    {
        # DOSSIERS LEGISLATIFS (05/11/2026). Le scrutin donne la reference du dossier
        # (objet.dossierLegislatif.dossierRef, docs/schema_scrutins.md) ; ce fichier
        # donne le reste : documents, actes de procedure, etapes. Collecte d'abord
        # DOCUMENTAIRE : le schema est decrit sur l'archive reelle (docs/schema_dossiers.md)
        # avant qu'une ligne de l'application n'en depende.
        "cle": "dossiers_an",
        "titre": "Assemblee nationale — dossiers legislatifs",
        "url": "https://data.assemblee-nationale.fr/static/openData/repository/17/loi/dossiers_legislatifs/Dossiers_Legislatifs.json.zip",
        "fichier": "Dossiers_Legislatifs.json.zip",
        "poids": "à mesurer",
        "cadence": "quotidienne",
        "licence": "Licence ouverte",
        "note": "URL relevee sur data.assemblee-nationale.fr le 05/11/2026 ; schema decrit par outils/echantillon_scrutins.py.",
    },
    # -----------------------------------------------------------------------
    # COMMUNE -> CIRCONSCRIPTION. Sans cette table, un scrutin ne peut etre
    # affiche que nationalement — « l'Assemblee a vote ceci » — et jamais « votre
    # depute a vote cela ». Or c'est la seconde forme qui repond a « qui decide
    # chez moi ». La table CIRCOS embarquee dans l'application couvre exactement
    # UNE commune (Fontainebleau) : mesure faite le 20/08/2026.
    #
    # DEUX SOURCES, ET C'EST VOLONTAIRE. On ne choisira pas avant d'avoir mesure.
    #  - circos_min : publiee par le ministere de l'Interieur, donc officielle,
    #    mais datee de 2017 et au format XLSX. Le decoupage n'a pas bouge depuis
    #    2010, elle reste donc valable — sauf pour les communes nouvelles creees
    #    depuis, qui en seront absentes.
    #  - circos_bv : CSV de juin 2024, derive des resultats officiels des
    #    legislatives de 2022, mais republie par un tiers. Plus recent, plus
    #    simple a lire, provenance moins directe.
    # On collecte les deux, on mesure la couverture de chacune contre le Code
    # officiel geographique 2026, et on tranche sur des chiffres. La provenance
    # retenue sera ecrite dans l'application, comme toutes les autres.
    # -----------------------------------------------------------------------
    {
        "cle": "circos_min",
        "titre": "Communes et cantons par circonscription legislative (ministere de l'Interieur, 2017)",
        "url": "https://www.data.gouv.fr/api/1/datasets/r/4d0b70e1-7757-43cc-882b-5c3b04fe38b4",
        "fichier": "circos_ministere.xlsx",
        "poids": "1,6 Mo",
        "cadence": "figee (decoupage de 2010)",
        "licence": "Licence ouverte",
    },
    {
        "cle": "circos_bv",
        "titre": "Bureaux de vote et leur circonscription legislative (derive des resultats 2022)",
        "url": "https://www.data.gouv.fr/api/1/datasets/r/ed6c2f24-2b83-4a26-a1a2-14c928b58b0b",
        "fichier": "circos_bureaux_de_vote.csv",
        "poids": "5,1 Mo",
        "cadence": "a chaque scrutin legislatif",
        "licence": "Licence ouverte",
        "note": "Republie par un tiers a partir de donnees officielles : la provenance "
                "doit etre ecrite telle quelle si cette source est retenue.",
    },
]

# Sources a ajouter APRES arbitrage : elles sont trop lourdes pour etre embarquees
# telles quelles et demandent une pre-agregation par territoire. Elles sont listees
# ici pour que personne n'ait a les rechercher, et desactivees pour que personne ne
# les active par megarde.
SOURCES_LOURDES = [
    {
        "cle": "marches_publics",
        "titre": "Marches publics — donnees essentielles de la commande publique",
        "url": "https://www.data.gouv.fr/api/1/datasets/r/2551ad40-584a-42fd-b3cc-e8906183287e",
        "poids": "500 Mo a 970 Mo par fichier, 40 fichiers",
        "cadence": "quotidienne",
        "pourquoi_pas_encore": "Il faut d'abord decider comment on sert des donnees "
            "par commune sans reveler au serveur quelle commune est consultee.",
    },
    {
        "cle": "ofgl_communes",
        "titre": "OFGL — comptes des communes",
        "url": "https://data.ofgl.fr/",
        "poids": "3,9 Go",
        "cadence": "annuelle",
        "pourquoi_pas_encore": "Deja embarque sous forme pre-agregee. La reprise "
            "complete ne se justifie qu'a la publication d'un nouvel exercice.",
    },
]


def empreinte(chemin):
    h = hashlib.sha256()
    with open(chemin, "rb") as f:
        for bloc in iter(lambda: f.read(1 << 20), b""):
            h.update(bloc)
    return h.hexdigest()[:16]


def zip_valide(chemin):
    """Vrai si le fichier est une archive zip dont chaque membre se relit sans erreur de CRC."""
    try:
        with zipfile.ZipFile(chemin) as z:
            return z.testzip() is None
    except (zipfile.BadZipFile, OSError, EOFError):
        return False


# RELANCES BORNEES — 07/10/2026. Epreuves #144 et #145 : l'archive de l'Assemblee
# a echoue une fois, puis repondu a la relance manuelle. Une panne passagere
# (reseau, 5xx, 429, archive tronquee, page d'erreur) est retentee deux fois,
# espacee ; un 404/403/410 ne l'est pas : reessayer ne fera pas apparaitre le
# fichier. Le journal garde CHAQUE tentative, et la nature de l'echec :
#   "echec" (reseau ou serveur), "introuvable" (404/410), "invalide" (repond,
#   mais pas une archive), "refuse" (autre 4xx). Memes mots que ETATS dans
#   mono/packages/data-utils/src/client.js.
ATTENTES_S = [0, 20, 60]
# UNE SOURCE LENTE NE MANGE PLUS LA COLLECTE — 26/12/2026. Dans la nuit, le site de l'Assemblee envoyait une archive de 19 Mo au
# goutte a goutte : 25 min de telechargement contre une a dix d'habitude, puis une archive tronquee. Le `timeout` de
# urlopen ne borne que le silence entre deux paquets, jamais la duree totale. Deux bornes : la duree d'une tentative, et la duree de
# l'ensemble, au-dela de laquelle une source n'est plus relancee. L'echec est ecrit au journal, comme les autres.
TENTATIVE_MAX_S = 420
ENSEMBLE_MAX_S = 600


REPRISES_MAX = 6


def lire_bloc(rep):
    """Un bloc, ou rien quand l'envoi s'arrete (fin normale ou coupure)."""
    try:
        return rep.read(1 << 16)
    except (http.client.IncompleteRead, ConnectionError) as e:
        return getattr(e, "partial", b"")


class TropLent(Exception):
    pass


def telecharger(src, ouvrir=None, dormir=time.sleep, attentes=None, debut=None):
    """Tente le telechargement avec relances bornees ; retourne le journal de la derniere tentative."""
    essais = []
    rec = None
    for s in (ATTENTES_S if attentes is None else attentes):
        if s and debut is not None and time.time() - debut > ENSEMBLE_MAX_S:
            essais.append("pas de relance : %d min deja passees a telecharger" % (ENSEMBLE_MAX_S // 60))
            break
        if s:
            dormir(s)
        rec = telecharger_une_fois(src, ouvrir)
        essais.append("%s%s" % ("ok" if rec["ok"] else rec.get("nature", "echec"),
                                "" if rec["ok"] else " (%s)" % rec.get("erreur", "")))
        if rec["ok"] or not rec.get("passagere"):
            break
    rec.pop("passagere", None)
    rec["tentatives"] = essais
    return rec


def telecharger_une_fois(src, ouvrir=None):
    """Retourne un enregistrement de journal, que le telechargement reussisse ou non."""
    ouvrir = ouvrir or urllib.request.urlopen
    debut = time.time()
    dest = os.path.join(DEST, src["fichier"])
    # 15/12/2026 : la cadence voyage dans le journal ; mono/scripts/verifier-collectes.mjs en tire le seuil de retard.
    rec = {"cle": src["cle"], "titre": src["titre"], "url": src["url"], "cadence": src.get("cadence"),
           "tentee_le": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}
    try:
        req = urllib.request.Request(src["url"], headers={
            "User-Agent": "Repere/1.0 (collecte quotidienne de donnees publiques ; repere0@protonmail.com)"
        })
        with ouvrir(req, timeout=180) as rep, open(dest, "wb") as f:
            rec["http"] = rep.status
            octets = 0
            # ENVOI COUPE, REPRIS (26/12/2026) : l'archive des questions ecrites (55 Mo) est arrivee coupee a 19 puis 11 Mo. Le serveur accepte
            # la reprise (« accept-ranges: bytes ») : on redemande la suite, au plus REPRISES_MAX fois, dans la meme limite de temps.
            attendu = int((getattr(rep, "headers", None) or {}).get("Content-Length") or 0)
            reprises = 0
            while True:
                bloc = lire_bloc(rep)
                if not bloc and octets < attendu and reprises < REPRISES_MAX and time.time() - debut <= TENTATIVE_MAX_S:
                    reprises += 1
                    suite = urllib.request.Request(src["url"], headers={**dict(req.header_items()), "Range": "bytes=%d-" % octets})
                    rep = ouvrir(suite, timeout=180)
                    if rep.status != 206:
                        raise OSError("envoi coupe a %d octets sur %d, reprise refusee (HTTP %s)" % (octets, attendu, rep.status))
                    rec["reprises"] = reprises
                    continue
                if not bloc:
                    break
                if time.time() - debut > TENTATIVE_MAX_S:
                    raise TropLent("plus de %d s pour %d octets recus : source trop lente, abandonnee" % (TENTATIVE_MAX_S, octets))
                f.write(bloc)
                octets += len(bloc)
        rec["octets"] = octets
        rec["empreinte"] = empreinte(dest)
        rec["secondes"] = round(time.time() - debut, 1)
        # Une reponse de 200 octets n'est pas un jeu de donnees : c'est une page
        # d'erreur deguisee. On refuse de la ranger comme si elle etait valide.
        if octets < 10000:
            rec.update(ok=False, nature="invalide", passagere=True)
            rec["erreur"] = "reponse anormalement petite (%d octets) : probablement une page d'erreur" % octets
            os.remove(dest)
        # LA TAILLE NE PROUVE PAS QU'UNE ARCHIVE EN EST UNE — 28/09/2026. Deux epreuves
        # de PR sont tombees sur un Agenda.json.zip de plus de 10 Ko qui n'etait pas un
        # zip. On l'ouvre et on relit chaque membre (CRC) : sinon on le refuse ici, avec
        # un message clair au journal, plutot que de laisser unzip casser la chaine.
        elif dest.endswith(".zip") and not zip_valide(dest):
            rec.update(ok=False, nature="invalide", passagere=True)
            rec["erreur"] = ("archive zip invalide ou tronquee (%d octets) : probablement une "
                             "page d'erreur ou un telechargement interrompu" % octets)
            os.remove(dest)
        else:
            rec["ok"] = True
    except urllib.error.HTTPError as e:
        nature = "introuvable" if e.code in (404, 410) else ("echec" if e.code >= 500 or e.code == 429 else "refuse")
        rec.update(ok=False, http=e.code, erreur="HTTP %s" % e.code, nature=nature, passagere=(nature == "echec"))
    except Exception as e:
        rec.update(ok=False, erreur="%s: %s" % (type(e).__name__, e), nature="echec", passagere=True)
    rec.setdefault("secondes", round(time.time() - debut, 1))
    # Jamais une archive partielle laissee derriere un echec : elle passerait pour
    # celle du jour a l'etape de depilage.
    if not rec.get("ok") and os.path.exists(dest):
        os.remove(dest)
    return rec


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if "--liste" in sys.argv:
        for s in SOURCES:
            print("%-16s %-8s %s" % (s["cle"], s["poids"], s["titre"]))
        print("\nEn attente d'arbitrage :")
        for s in SOURCES_LOURDES:
            print("%-16s %-28s %s" % (s["cle"], s["poids"], s["titre"]))
        return 0

    os.makedirs(DEST, exist_ok=True)
    choisies = [s for s in SOURCES if not args or s["cle"] in args]
    assert choisies, "aucune source ne correspond a %s" % args

    debut = time.time()
    journal = {"execute_le": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
               "sources": [telecharger(s, debut=debut) for s in choisies]}
    io.open(JOURNAL, "w", encoding="utf-8").write(
        json.dumps(journal, ensure_ascii=False, indent=1))

    echecs = [r for r in journal["sources"] if not r["ok"]]
    for r in journal["sources"]:
        marque = "  ok  " if r["ok"] else " ECHEC"
        print("%s | %-16s %6s s  %s" % (marque, r["cle"], r.get("secondes", "?"),
              ("%d octets, empreinte %s" % (r["octets"], r["empreinte"])) if r["ok"]
              else r.get("erreur", "")))
    print("\n%d source(s), %d echec(s). Journal : data/journal_collecte.json"
          % (len(journal["sources"]), len(echecs)))
    # On sort en erreur pour que GitHub Actions le signale — mais APRES avoir ecrit
    # le journal : un echec doit rester lisible, pas disparaitre avec le processus.
    return 1 if echecs else 0


if __name__ == "__main__":
    sys.exit(main())
