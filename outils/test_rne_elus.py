#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Contrôle de outils/rne_elus.py sur des tables FACTICES (02/12/2026).

Les en-têtes ci-dessous sont ceux que le runner a annoncés le 02/12/2026 (run 46916627341, tables modifiées le
20/11/2026), recopiés tels quels. Les VALEURS restent factices : le conteneur ne joint pas data.gouv.fr.

Lancer : python3 -m unittest outils/test_rne_elus.py
"""
import os, sys, unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rne_elus  # noqa: E402

EPCI = ["Code du département", "Libellé du département", "Code de la collectivité à statut particulier",
        "Libellé de la collectivité à statut particulier", "N° SIREN", "Libellé de l'EPCI",
        "Code de la commune de rattachement", "Libellé de la commune de rattachement", "Nom de l'élu", "Prénom de l'élu",
        "Code sexe", "Date de naissance", "Code de la catégorie socio-professionnelle",
        "Libellé de la catégorie socio-professionnelle", "Date de début du mandat", "Libellé de la fonction",
        "Date de début de la fonction"]
CD = ["Code du département", "Libellé du département", "Code du canton", "Libellé du canton", "Nom de l'élu",
      "Prénom de l'élu", "Code sexe", "Date de naissance", "Code de la catégorie socio-professionnelle",
      "Libellé de la catégorie socio-professionnelle", "Date de début du mandat", "Libellé de la fonction",
      "Date de début de la fonction"]
CR = ["Code de la région", "Libellé de la région", "Code de la section départementale",
      "Libellé de la section départementale", "Nom de l'élu", "Prénom de l'élu", "Code sexe", "Date de naissance",
      "Code de la catégorie socio-professionnelle", "Libellé de la catégorie socio-professionnelle",
      "Date de début du mandat", "Libellé de la fonction", "Date de début de la fonction"]


def ligne_epci(siren, epci, com, nom, prenom, fonction, debut):
    return ["77", "Seine-et-Marne", "", "", siren, epci, com, "Melun", nom, prenom, "F", "01/01/1960", "23", "Cadre",
            "01/07/2020", fonction, debut]


class RneElus(unittest.TestCase):
    def test_epci_par_commune_sans_donnee_personnelle(self):
        lignes = [ligne_epci("200000001", "CA ESSAI", "288", "DUPONT", "Anne", "Président", "15/07/2020"),
                  ligne_epci("200000001", "CA ESSAI", "288", "MARTIN", "Jean", "", "")]
        out, n = rne_elus.lire_epci(EPCI, iter(lignes))
        self.assertEqual(n, 2)
        self.assertEqual(out["77288"]["epci"], "CA ESSAI")
        self.assertEqual(out["77288"]["delegues"][0], {"nom": "Anne DUPONT", "fonction": "Président", "debut": "15/07/2020", "sexe": "F"},
                         "le Code sexe passe dans le fichier de travail, pour accorder la fonction ; extract-html.js ne le publie pas (ADR 0046)")
        self.assertEqual(out["77288"]["delegues"][1]["debut"], None, "une date vide n'est pas inventée")
        texte = repr(out)
        self.assertNotIn("1960", texte, "la date de naissance n'est jamais gardée")
        self.assertNotIn("Cadre", texte, "la profession n'est jamais gardée")
        self.assertNotIn("multiple", out["77288"], "une seule intercommunalité : rien à signaler")

    def test_epci_commune_sous_deux_intercommunalites_signalee(self):
        """Une commune listée sous deux SIREN ne mélange jamais leurs délégués sous un seul nom."""
        lignes = [ligne_epci("200000001", "CA ESSAI", "288", "DUPONT", "Anne", "Président", ""),
                  ligne_epci("200000002", "EPT ESSAI", "288", "MARTIN", "Jean", "", "")]
        out, _ = rne_elus.lire_epci(EPCI, iter(lignes))
        self.assertEqual(out["77288"]["multiple"], ["CA ESSAI", "EPT ESSAI"])

    def test_cd_par_departement_avec_canton(self):
        out, n = rne_elus.lire_cd(CD, iter([["77", "Seine-et-Marne", "12", "Melun", "PETIT", "Léa", "F", "01/01/1980", "38", "Cadre", "01/07/2021", "Président du conseil départemental", "01/07/2021"]]))
        self.assertEqual(n, 1)
        self.assertEqual(out["77"][0], {"nom": "Léa PETIT", "fonction": "Président du conseil départemental", "debut": "01/07/2021",
                                        "canton": "12", "canton_nom": "Melun", "sexe": "F"},
                         "le NOM du canton est gardé : le bloc figé ne connaît les cantons que par leur nom (RNE.cn)")

    def test_cr_par_region(self):
        out, n = rne_elus.lire_cr(CR, iter([["11", "Île-de-France", "77", "Seine-et-Marne", "DURAND", "Paul", "M", "01/01/1970", "", "", "", "", ""]]))
        self.assertEqual(out["11"][0]["nom"], "Paul DURAND")

    def test_colonnes_non_reconnues_refusees(self):
        with self.assertRaises(ValueError):
            rne_elus.lire_cd(["A", "B", "C"], iter([["1", "2", "3"]]))

    def test_seuils_presents(self):
        self.assertTrue(all(rne_elus.SEUILS[k] > 0 for k in ("epci", "cd", "cr")))


if __name__ == "__main__":
    unittest.main()
