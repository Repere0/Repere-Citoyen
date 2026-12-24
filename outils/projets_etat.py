#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Les projets d'investissement finances par l'Etat, commune par commune.

CE QU'IL PRODUIT :
  mono/scripts/projets.json   { insee : [ projets ] } pour les huit departements
                              de la beta, avec son bloc de provenance.

POURQUOI CE FICHIER EXISTE. « Ce qui a ete decide » n'a rien a montrer tant
qu'aucun fait date n'entre dans le produit. Celui-ci est le plus concret qui
existe en donnee publique homogene sur toute la France : un equipement, son
intitule, ce que l'Etat a verse, l'annee. C'est aussi le seul qui reponde
litteralement a « qu'est-ce qui se passe chez moi ».

SOURCE, verifiee le 14/09/2026 :
  Direction generale des collectivites locales — « Projets finances par les
  dotations de soutien a l'investissement des collectivites territoriales ».
  Licence Ouverte 2.0. Mise a jour annuelle, derniere le 24/07/2026.
  Quatre dispositifs : DETR, DSIL, DPV, DSID. 16 799 lignes pour 2025.

QUATRE REFUS, ET ILS SONT LA RAISON D'ETRE DU SCRIPT :

  1. On n'ecrit RIEN si la source est absente, vide ou manifestement tronquee.
     Un releve valide d'hier vaut mieux qu'un fichier vide d'aujourd'hui.

  2. On ne rattache JAMAIS une ligne sans code INSEE. La source en publie :
     les projets portes par un EPCI, un departement ou une region n'ont pas de
     commune, et certains gestionnaires y ont mis le siege administratif. Ces
     lignes sont comptees, annoncees, et jetees. Deviner serait afficher chez
     un habitant une decision qui n'est pas la sienne.

  3. Une seule exception au refus 2, et elle est nominative. « Ville de Paris »
     porte le SIREN 217500016 sans code INSEE. L'identite est verifiee a la
     source (annuaire des entreprises : SIREN 217500016 = VILLE DE PARIS,
     nature juridique 7229, commune) et le code de la commune de Paris au COG
     est 75056. Ce n'est pas une deduction depuis le SIREN — le decoupage du
     SIREN donnerait 75001, c'est-a-dire le 1er arrondissement, et il aurait
     donc ete faux. Toute autre ligne sans code INSEE reste refusee.

     Un code qui n'existe pas, ou qui manque a cote d'un beneficiaire de type
     « commune » (24/12/2026, #256), est un autre cas.
     Mesure sur les exercices 2018 a 2025 : « 75000 », « 92300 », « 92420 »…
     ne sont le code d'aucune commune, mais la source ecrit a cote le nom du
     beneficiaire. On rattache si ce nom est EXACTEMENT (accents, casse et
     tirets mis a part) celui d'une seule commune du departement annonce ; la
     ligne garde le code publie, et l'ecran le dit. Un nom approchant, ou un
     beneficiaire qui n'est pas une commune (« Office national des forets »),
     est refuse et compte.

  4. On n'ecrit rien qui n'ait producteur, licence, adresse et date de relevé.

CE QU'ON N'AJOUTE PAS. Aucun montant par habitant, aucun total par commune
compare a une autre, aucun classement : la regle du produit interdit toute
comparaison entre communes, et un « par habitant » en est une deguisee.

Usage :  python3 outils/projets_etat.py [racine du depot]
         python3 outils/projets_etat.py --test     (autotest, sans reseau)
Sortie : 0 si le releve est a jour, 1 sinon.
"""
import io, os, re, sys, csv, json, datetime, unicodedata, urllib.request

RACINE = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else "."
AUJ = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")

# Les huit departements de la beta, tels que la source les ecrit : sur trois
# caracteres, zero en tete. « 93 » ne trouverait rien.
BETA = {"075", "077", "078", "091", "092", "093", "094", "095"}

# Les deux exercices les plus recents publies. On en garde deux et pas un :
# un fil qui ne porte qu'une seule annee n'est pas un fil.
EXERCICES = ("2025", "2024")
# 16/12/2026 (porteur) : les exercices plus anciens que la DGCL publie aussi
# (2018 a 2023), pour suivre les projets d'une commune sur plusieurs annees.
# Ils sont FACULTATIFS : un fichier absent du catalogue, ou dont aucune ligne
# n'est retenue (colonnes renommees dans un ancien fichier), est ecarte avec un
# avertissement, et `exercices` ne liste que ceux qui ont ete lus. Les deux
# exercices recents restent obligatoires, comme avant.
ANCIENS = ("2023", "2022", "2021", "2020", "2019", "2018")

JEU = ("https://www.data.gouv.fr/api/1/datasets/"
       "projets-finances-par-les-dotations-de-soutien-a-linvestissement-"
       "des-collectivites-territoriales/")

PAGE = ("https://www.data.gouv.fr/datasets/projets-finances-par-les-dotations-"
        "de-soutien-a-linvestissement-des-collectivites-territoriales")

# Le seul rattachement nominatif autorise — voir le refus 3 en tete de fichier.
# Les trois champs doivent correspondre exactement, sinon la ligne est refusee.
RATTACHEMENTS = {
    ("217500016", "collectivité à statut particulier", "Ville de Paris"): "75056",
}

# Ce que chaque sigle veut dire, mot pour mot comme la DGCL les developpe. On
# n'invente aucun libelle : un sigle inconnu est affiche tel quel.
DISPOSITIFS = {
    "DETR": "Dotation d'équipement des territoires ruraux",
    "DSIL": "Dotation de soutien à l'investissement local",
    "DPV":  "Dotation politique de la ville",
    "DSID": "Dotation de soutien à l'investissement des départements",
}


def entier(v):
    """Un montant, ou None. La source ecrit parfois vide, parfois avec virgule."""
    if v is None:
        return None
    t = str(v).strip().replace(" ", "").replace(" ", "").replace(",", ".")
    if not t:
        return None
    try:
        return int(round(float(t)))
    except ValueError:
        return None


def nu(nom):
    """« Levallois-perret », « LEVALLOIS PERRET » : meme nom ; « Brosse-montceaux (la) » : « La Brosse-Montceaux »."""
    nom = re.sub(r"^(.*\S)\s*\((la|le|les|l')\)$", r"\2 \1", (nom or "").strip(), flags=re.I)
    t = unicodedata.normalize("NFD", nom or "").encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z]+", " ", t.lower()).strip()


def referentiel():
    """Le Code officiel geographique du depot : codes valides, et code par (departement, nom)."""
    global _REF
    if _REF is None:
        chemin = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "mono", "scripts", "noms-communes.json")
        d = json.load(io.open(chemin, encoding="utf-8"))
        par_nom = {}
        for code, nom in d["noms"].items():
            par_nom.setdefault((code[:2], nu(nom)), []).append(code)
        # Un ancien code dont le successeur a change de departement (« 78027 », Seine-et-Oise) n'est plus valide ici.
        anciens = {c for c, s in d["successeurs"].items() if s["code"][:2] == c[:2]}
        _REF = (set(d["noms"]) | anciens, par_nom)
    return _REF


_REF = None
NON_RECONNUS = []                               # ecrits au journal : un refus se verifie


def retenir(ligne, refus):
    """Une ligne de la source -> un projet rattache, ou None avec un motif compte.

    C'est la seule fonction qui decide d'un rattachement, et c'est elle que
    l'autotest interroge : tout ce qui suit depend d'elle.
    """
    dep = (ligne.get("beneficiaire_dep") or "").strip()
    if dep not in BETA:
        return None                              # hors beta : ni retenu ni refuse

    insee = (ligne.get("beneficiaire_code_insee") or "").strip()
    publie = None
    connus, par_nom = referentiel()
    genre = (ligne.get("beneficiaire_type") or "").strip()
    memes = par_nom.get((dep[1:], nu(ligne.get("beneficiaire_nom"))), []) if genre == "commune" else []
    # Vu a la source le 24/12/2026 : le code officiel ecrit dans la colonne du NOM (« 77083 »), celle du code ne portant
    # pas un code (vide, ou autre chose : les deux colonnes ont l'air interverties sur ces lignes).
    # Un arrondissement de Paris (75111) est une partie de la commune 75056 : ses projets sont ceux de la Ville.
    ecrit = (ligne.get("beneficiaire_nom") or "").strip()
    if not re.match(r"^\d[\dAB]\d{3}$", insee) and genre == "commune" and re.match(r"^\d{5}$", ecrit):
        insee = "75056" if re.match(r"^751(0[1-9]|1\d|20)$", ecrit) else ecrit
    if len(insee) != 5 or not insee[:2].isdigit():
        cle = ((ligne.get("beneficiaire_siren") or "").strip(),
               (ligne.get("beneficiaire_type") or "").strip(),
               (ligne.get("beneficiaire_nom") or "").strip())
        insee = RATTACHEMENTS.get(cle, "")
        if not insee and len(memes) == 1:        # refus 3, second cas : une commune nommee, sans code
            publie, insee = "", memes[0]
        if not insee:
            if genre == "commune":
                NON_RECONNUS.append("%s, code « %s » (%s)" % (cle[2], ligne.get("beneficiaire_code_insee") or "", dep))
            refus.setdefault(cle[1] or "type absent", 0)
            refus[cle[1] or "type absent"] += 1
            return None

    if insee[:2] != dep[1:]:                     # « 093 » -> « 93 »
        refus.setdefault("code INSEE hors de son departement", 0)
        refus["code INSEE hors de son departement"] += 1
        return None

    if insee not in connus:                      # refus 3, second cas : voir en tete
        if len(memes) != 1:
            NON_RECONNUS.append("%s, code %s (%s)" % (ligne.get("beneficiaire_nom"), insee, dep))
            refus.setdefault("code INSEE inexistant, nom non reconnu", 0)
            refus["code INSEE inexistant, nom non reconnu"] += 1
            return None
        publie, insee = insee, memes[0]

    intitule = (ligne.get("intitule") or "").strip()
    subvention = entier(ligne.get("subvention"))
    if not intitule or subvention is None:
        refus.setdefault("ligne sans intitule ou sans montant", 0)
        refus["ligne sans intitule ou sans montant"] += 1
        return None

    exercice = entier(ligne.get("exercice"))
    projet = {
        "insee": insee,
        "annee": exercice,
        "dispositif": (ligne.get("dispositif") or "").strip(),
        "intitule": intitule,                    # verbatim : voir la note ci-dessous
        "subvention": subvention,
    }
    cout = entier(ligne.get("cout_ht") or ligne.get("cou_ht"))
    if cout:
        projet["cout"] = cout
    if publie is not None:
        projet["code_publie"] = publie
    return projet


# L'INTITULE EST RECOPIE MOT POUR MOT, ACCENTS MANQUANTS COMPRIS. La source
# ecrit « Renovation de la halle du Montfort » sans accent : les remettre serait
# reecrire un intitule officiel, ce que le produit s'interdit, et personne ne
# sait si « Realisation » devait porter un accent sur le premier e, le second,
# ou les deux. Le lien vers la source donne le texte tel qu'il est publie.


def telecharger(url):
    req = urllib.request.Request(url, headers={"User-Agent": "repere-collecte"})
    with urllib.request.urlopen(req, timeout=180) as r:
        return r.read()


def ressources():
    """L'adresse de chaque exercice, demandee au catalogue plutot que codee en dur.

    Les adresses de fichiers portent la date de depot ; les coder en dur les
    ferait pourrir a la prochaine publication.
    """
    jeu = json.loads(telecharger(JEU).decode("utf-8"))
    trouvees = {}
    for r in jeu.get("resources", []):
        titre = (r.get("title") or "").lower()
        if (r.get("format") or "").lower() != "csv":
            continue
        for ex in EXERCICES + ANCIENS:
            if ex in titre and r.get("url"):
                trouvees.setdefault(ex, {"url": r["url"],
                                         "maj": (r.get("last_modified") or "")[:10]})
    return trouvees, (jeu.get("license") or ""), (jeu.get("last_update") or "")[:10]


def collecter():
    trouvees, licence, maj_jeu = ressources()
    manquants = [e for e in EXERCICES if e not in trouvees]
    if manquants:
        raise SystemExit("exercice(s) introuvable(s) au catalogue : "
                         + ", ".join(manquants))

    par_commune, refus, lus, lus_ex = {}, {}, 0, []
    for ex in EXERCICES + ANCIENS:                # du plus recent au plus ancien
        if ex not in trouvees:
            print("::warning::projets de l'Etat : exercice %s absent du catalogue, ecarte" % ex)
            continue
        try:
            brut = telecharger(trouvees[ex]["url"]).decode("utf-8-sig", "replace")
            dialecte = csv.Sniffer().sniff(brut[:4096], delimiters=",;\t")
            retenus = []
            for ligne in csv.DictReader(io.StringIO(brut), dialect=dialecte):
                lus += 1
                p = retenir(ligne, refus)
                if p:
                    retenus.append(p)
        except Exception as e:
            if ex in EXERCICES:
                raise
            print("::warning::projets de l'Etat : exercice %s illisible (%s), ecarte" % (ex, e))
            continue
        if not retenus and ex in ANCIENS:
            print("::warning::projets de l'Etat : exercice %s lu mais aucune ligne retenue (colonnes ?), ecarte" % ex)
            continue
        lus_ex.append(ex)
        for p in retenus:
            par_commune.setdefault(p.pop("insee"), []).append(p)

    return par_commune, refus, lus, licence, maj_jeu, trouvees, lus_ex


def ecrire(par_commune, refus, lus, licence, maj_jeu, trouvees, lus_ex=EXERCICES):
    dest = os.path.join(RACINE, "mono", "scripts", "projets.json")

    # Refus 1 : on n'ecrase un releve valide que par quelque chose de complet.
    # 1 262 communes de beta, et la DGCL finance des milliers de projets par an :
    # moins de cent communes servies veut dire que quelque chose a casse en amont.
    if len(par_commune) < 100:
        ancien = os.path.exists(dest)
        print("::warning::seulement %d communes servies : le releve n'est PAS "
              "ecrase%s" % (len(par_commune), " (celui de la veille reste)" if ancien else ""))
        return 1

    paquet = {
        "source": {
            "producteur_affiche": "Direction générale des collectivités locales",
            "producteur_citoyen": "l'État",
            "licence": "Licence Ouverte 2.0",
            "url": PAGE,
            "exercices": list(lus_ex),
            "mis_a_jour_le": maj_jeu,
            "releve_le": AUJ,
        },
        "dispositifs": DISPOSITIFS,
        "communes": {k: v for k, v in sorted(par_commune.items())},
    }
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    brut = json.dumps(paquet, ensure_ascii=False, separators=(",", ":"))
    io.open(dest, "w", encoding="utf-8").write(brut)

    relu = json.load(io.open(dest, encoding="utf-8"))
    s = relu["source"]
    for champ in ("producteur_affiche", "licence", "url", "mis_a_jour_le", "releve_le"):
        assert s.get(champ), "la source ecrite ne porte pas « %s »" % champ
    assert relu["communes"], "aucune commune dans le fichier relu"

    total = sum(len(v) for v in par_commune.values())
    print("projets.json               %s  (%.0f Ko)" % (dest, len(brut.encode("utf-8")) / 1024))
    print("lignes lues                %d sur %s" % (lus, " + ".join(lus_ex)))
    print("projets retenus            %d, repartis sur %d communes"
          % (total, len(par_commune)))
    corriges = [p for v in par_commune.values() for p in v if "code_publie" in p]
    if NON_RECONNUS:
        print("communes non reconnues : " + " ; ".join(sorted(set(NON_RECONNUS))))
    print("codes corriges d'apres le nom  %d" % len(corriges))
    if licence and "lov2" not in licence.lower() and "ouverte" not in licence.lower():
        print("::warning::la licence annoncee par le catalogue a change : %s" % licence)
    for motif, n in sorted(refus.items(), key=lambda x: -x[1]):
        print("refuse (%-42s) %d" % (motif, n))
    return 0


# ------------------------------------------------------------------- autotest
CAS = [
    # Les six premieres lignes sont recopiees telles quelles de la source, lues
    # le 14/09/2026 par l'API tabulaire de data.gouv.fr. Ce ne sont pas des
    # exemples inventes : c'est ce que le script devra lire pour de vrai.
    ("commune de beta, tout est la",
     {"exercice": 2025, "dispositif": "DPV", "beneficiaire_type": "commune",
      "beneficiaire_siren": "219300019", "beneficiaire_dep": "093",
      "beneficiaire_nom": "AUBERVILLIERS", "beneficiaire_code_insee": "93001",
      "intitule": "Renovation de la halle du Montfort",
      "cout_ht": 1333667, "subvention": 533466},
     {"insee": "93001", "annee": 2025, "dispositif": "DPV",
      "intitule": "Renovation de la halle du Montfort",
      "subvention": 533466, "cout": 1333667}),

    ("hors beta : ignore sans etre compte comme un refus",
     {"exercice": 2025, "dispositif": "DPV", "beneficiaire_type": "commune",
      "beneficiaire_siren": "210100533", "beneficiaire_dep": "001",
      "beneficiaire_nom": "BOURG-EN-BRESSE", "beneficiaire_code_insee": "01053",
      "intitule": "Renovation de plusieurs groupes scolaires",
      "cout_ht": 937443, "subvention": 508068},
     None),

    ("Ville de Paris : le seul rattachement nominatif, et il donne 75056",
     {"exercice": 2025, "dispositif": "DSIL",
      "beneficiaire_type": "collectivité à statut particulier",
      "beneficiaire_siren": "217500016", "beneficiaire_dep": "075",
      "beneficiaire_nom": "Ville de Paris", "beneficiaire_code_insee": None,
      "intitule": "Creation de 3 sites de baignade en milieu naturel",
      "cout_ht": 11085751, "subvention": 1700346},
     {"insee": "75056", "annee": 2025, "dispositif": "DSIL",
      "intitule": "Creation de 3 sites de baignade en milieu naturel",
      "subvention": 1700346, "cout": 11085751}),

    ("un EPCI de beta sans code INSEE : refuse, jamais rattache au siege",
     {"exercice": 2025, "dispositif": "DSIL", "beneficiaire_type": "EPCI",
      "beneficiaire_siren": "200057867", "beneficiaire_dep": "093",
      "beneficiaire_nom": "CA PLAINE COMMUNE", "beneficiaire_code_insee": "",
      "intitule": "Piscine intercommunale", "cout_ht": 4000000,
      "subvention": 800000},
     None),

    ("un SIREN inconnu sans code INSEE : refuse, l'exception n'est pas une regle",
     {"exercice": 2025, "dispositif": "DSIL",
      "beneficiaire_type": "collectivité à statut particulier",
      "beneficiaire_siren": "229200000", "beneficiaire_dep": "092",
      "beneficiaire_nom": "Autre collectivite", "beneficiaire_code_insee": None,
      "intitule": "Projet quelconque", "subvention": 1000},
     None),

    ("code INSEE d'un autre departement que celui annonce : refuse",
     {"exercice": 2025, "dispositif": "DETR", "beneficiaire_type": "commune",
      "beneficiaire_siren": "217700000", "beneficiaire_dep": "077",
      "beneficiaire_nom": "AILLEURS", "beneficiaire_code_insee": "45001",
      "intitule": "Salle des fetes", "subvention": 20000},
     None),

    ("montant absent : refuse — un projet sans montant n'apprend rien",
     {"exercice": 2025, "dispositif": "DETR", "beneficiaire_type": "commune",
      "beneficiaire_siren": "217700001", "beneficiaire_dep": "077",
      "beneficiaire_nom": "MEAUX", "beneficiaire_code_insee": "77284",
      "intitule": "Ecole", "subvention": ""},
     None),

    ("intitule vide : refuse — on n'affiche pas « projet sans titre »",
     {"exercice": 2025, "dispositif": "DETR", "beneficiaire_type": "commune",
      "beneficiaire_siren": "217700001", "beneficiaire_dep": "077",
      "beneficiaire_nom": "MEAUX", "beneficiaire_code_insee": "77284",
      "intitule": "   ", "subvention": 20000},
     None),

    ("cout absent : retenu, mais sans la cle cout",
     {"exercice": 2024, "dispositif": "DSIL", "beneficiaire_type": "commune",
      "beneficiaire_siren": "219500000", "beneficiaire_dep": "095",
      "beneficiaire_nom": "CERGY", "beneficiaire_code_insee": "95127",
      "intitule": "Renovation thermique du gymnase", "cout_ht": "",
      "subvention": "150000"},
     {"insee": "95127", "annee": 2024, "dispositif": "DSIL",
      "intitule": "Renovation thermique du gymnase", "subvention": 150000}),

    # 24/12/2026 (#256), lignes lues a la source par l'API tabulaire de data.gouv.fr.
    ("75000 n'est le code d'aucune commune, le nom est « Paris » : rattache, et le code publie est garde",
     {"exercice": 2023, "dispositif": "DSIL", "beneficiaire_type": "commune",
      "beneficiaire_siren": None, "beneficiaire_dep": "075",
      "beneficiaire_nom": "Paris", "beneficiaire_code_insee": "75000",
      "intitule": "Réaménagement de l'axe Marx-Dormoy", "cout_ht": 37961243, "subvention": 5773507},
     {"insee": "75056", "annee": 2023, "dispositif": "DSIL",
      "intitule": "Réaménagement de l'axe Marx-Dormoy", "subvention": 5773507, "cout": 37961243, "code_publie": "75000"}),
    ("meme code, mais l'Office national des forêts : refuse, ce n'est pas la Ville",
     {"exercice": 2022, "dispositif": "DSIL", "beneficiaire_type": "commune",
      "beneficiaire_siren": None, "beneficiaire_dep": "075",
      "beneficiaire_nom": "Office national des forêts", "beneficiaire_code_insee": "75000",
      "intitule": "Rendre les forets accessibles", "subvention": 200000},
     None),
    ("code inconnu, nom ecrit autrement (« Levallois-perret ») : rattache",
     {"exercice": 2023, "dispositif": "DSIL", "beneficiaire_type": "commune",
      "beneficiaire_siren": None, "beneficiaire_dep": "092",
      "beneficiaire_nom": "Levallois-perret", "beneficiaire_code_insee": "92300",
      "intitule": "Micro-folies", "subvention": 32000},
     {"insee": "92044", "annee": 2023, "dispositif": "DSIL", "intitule": "Micro-folies",
      "subvention": 32000, "code_publie": "92300"}),
    ("commune nommee sans aucun code : rattachee, et l'absence de code est gardee",
     {"exercice": 2025, "dispositif": "DETR", "beneficiaire_type": "commune",
      "beneficiaire_siren": None, "beneficiaire_dep": "077",
      "beneficiaire_nom": "MELUN", "beneficiaire_code_insee": "",
      "intitule": "Ecole", "subvention": 1000},
     {"insee": "77288", "annee": 2025, "dispositif": "DETR", "intitule": "Ecole", "subvention": 1000, "code_publie": ""}),
    ("article ecrit apres le nom, sans code : reconnu",
     {"exercice": 2022, "dispositif": "DETR", "beneficiaire_type": "commune",
      "beneficiaire_siren": None, "beneficiaire_dep": "077",
      "beneficiaire_nom": "Brosse-montceaux (la)", "beneficiaire_code_insee": "",
      "intitule": "Fenetres", "subvention": 1000},
     {"insee": "77054", "annee": 2022, "dispositif": "DETR", "intitule": "Fenetres", "subvention": 1000, "code_publie": ""}),
    ("code officiel ecrit dans la colonne du nom : lu tel quel",
     {"exercice": 2019, "dispositif": "DSIL", "beneficiaire_type": "commune",
      "beneficiaire_siren": None, "beneficiaire_dep": "077",
      "beneficiaire_nom": "77083", "beneficiaire_code_insee": "",
      "intitule": "Ecole", "subvention": 1000},
     {"insee": "77083", "annee": 2019, "dispositif": "DSIL", "intitule": "Ecole", "subvention": 1000}),
    ("colonnes interverties, le nom a la place du code : lu aussi",
     {"exercice": 2019, "dispositif": "DSIL", "beneficiaire_type": "commune",
      "beneficiaire_siren": None, "beneficiaire_dep": "077",
      "beneficiaire_nom": "77083", "beneficiaire_code_insee": "Champs-sur-Marne",
      "intitule": "Ecole", "subvention": 1000},
     {"insee": "77083", "annee": 2019, "dispositif": "DSIL", "intitule": "Ecole", "subvention": 1000}),
    ("« Non renseigné » : refuse",
     {"exercice": 2019, "dispositif": "DSIL", "beneficiaire_type": "commune",
      "beneficiaire_siren": None, "beneficiaire_dep": "093",
      "beneficiaire_nom": "Non renseigné", "beneficiaire_code_insee": "",
      "intitule": "Ecole", "subvention": 1000},
     None),
    ("code inconnu et nom approchant : refuse, on ne devine pas",
     {"exercice": 2023, "dispositif": "DSIL", "beneficiaire_type": "commune",
      "beneficiaire_siren": None, "beneficiaire_dep": "092",
      "beneficiaire_nom": "Levallois", "beneficiaire_code_insee": "92300",
      "intitule": "Micro-folies", "subvention": 32000},
     None),
]


def autotest():
    echecs = 0
    for nom, ligne, attendu in CAS:
        refus = {}
        obtenu = retenir(ligne, refus)
        if obtenu != attendu:
            echecs += 1
            print("ECHEC  %s\n       attendu %r\n       obtenu  %r" % (nom, attendu, obtenu))
        else:
            print("ok     %s" % nom)

    # Le refus doit etre compte, pas seulement silencieux : sans cela une source
    # qui se degraderait passerait inapercue.
    refus = {}
    retenir({"exercice": 2025, "beneficiaire_type": "EPCI", "beneficiaire_dep": "093",
             "beneficiaire_siren": "200057867", "beneficiaire_nom": "X",
             "beneficiaire_code_insee": "", "intitule": "Y", "subvention": 1}, refus)
    if refus.get("EPCI") != 1:
        echecs += 1
        print("ECHEC  un refus doit etre compte par motif, obtenu %r" % refus)
    else:
        print("ok     un refus est compte par motif")

    # 16/12/2026 : un exercice ANCIEN absent, illisible ou sans ligne retenue est
    # ecarte sans faire tomber le releve, et n'est pas annonce dans `exercices`.
    # Un exercice RECENT absent arrete le releve, comme avant.
    global ressources, telecharger
    vraies = (ressources, telecharger)
    ligne = "exercice;dispositif;beneficiaire_type;beneficiaire_dep;beneficiaire_code_insee;intitule;subvention\n"
    bonne = ligne + "%s;DSIL;commune;077;77288;Ecole;10\n"
    autre = "annee;montant\n2019;5\n"                     # colonnes renommees : rien de retenu
    fichiers = {"u25": bonne % 2025, "u24": bonne % 2024, "u23": bonne % 2023, "u19": autre}
    ressources = lambda: ({"2025": {"url": "u25"}, "2024": {"url": "u24"}, "2023": {"url": "u23"},
                           "2019": {"url": "u19"}, "2018": {"url": "u18"}}, "lov2", "2026-07-24")
    def faux(url):
        if url not in fichiers:
            raise IOError("404")
        return fichiers[url].encode("utf-8")
    telecharger = faux
    try:
        par_commune, _, _, _, _, _, lus_ex = collecter()
        if lus_ex != ["2025", "2024", "2023"] or [p["annee"] for p in par_commune.get("77288", [])] != [2025, 2024, 2023]:
            echecs += 1
            print("ECHEC  exercices anciens : attendu 2025, 2024, 2023 lus, obtenu %r" % lus_ex)
        else:
            print("ok     un exercice ancien absent, illisible ou vide est ecarte, les autres sont lus")
        ressources = lambda: ({"2025": {"url": "u25"}}, "lov2", "2026-07-24")
        try:
            collecter()
            echecs += 1
            print("ECHEC  un exercice recent absent doit arreter le releve")
        except SystemExit:
            print("ok     un exercice recent absent arrete le releve")
    finally:
        ressources, telecharger = vraies

    print("\n%d cas, %d echec(s)." % (len(CAS) + 3, echecs))
    return 1 if echecs else 0


if __name__ == "__main__":
    if "--test" in sys.argv:
        sys.exit(autotest())
    try:
        sys.exit(ecrire(*collecter()))
    except Exception as e:
        print("::warning::projets de l'Etat : %s — le releve precedent est conserve" % e)
        sys.exit(1)
