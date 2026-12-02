#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Contrôle de outils/rne_elus.py sur des tables FACTICES (02/12/2026).

Les vraies tables du RNE n'ont pas été lues depuis ce conteneur (data.gouv.fr y est injoignable) : les en-têtes
ci-dessous suivent la forme de la table des maires lue par rne.py. Le runner annonce les vrais en-têtes
(« décrire avant de deviner ») ; si une colonne n'est pas reconnue, la section vaut null et le bloc figé reste.

Lancer : python3 -m unittest outils/test_rne_elus.py
"""
import os, sys, unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rne_elus  # noqa: E402

EPCI = ["Code du département", "Libellé du département", "N° SIREN", "Libellé de l'EPCI", "Code de la commune",
        "Libellé de la commune", "Nom de l'élu", "Prénom de l'élu", "Code sexe", "Date de naissance",
        "Libellé de la fonction", "Date de début de la fonction"]
CD = ["Code du département", "Libellé du département", "Code du canton", "Libellé du canton", "Nom de l'élu",
      "Prénom de l'élu", "Code sexe", "Date de naissance", "Libellé de la fonction", "Date de début de la fonction"]
CR = ["Code de la région", "Libellé de la région", "Nom de l'élu", "Prénom de l'élu", "Code sexe",
      "Date de naissance", "Libellé de la fonction", "Date de début de la fonction"]


class RneElus(unittest.TestCase):
    def test_epci_par_commune_sans_donnee_personnelle(self):
        lignes = [["77", "Seine-et-Marne", "200000001", "CA ESSAI", "288", "Melun", "DUPONT", "Anne", "F", "01/01/1960", "Président", "15/07/2020"],
                  ["77", "Seine-et-Marne", "200000001", "CA ESSAI", "288", "Melun", "MARTIN", "Jean", "M", "02/02/1970", "", ""]]
        out, n = rne_elus.lire_epci(EPCI, iter(lignes))
        self.assertEqual(n, 2)
        self.assertEqual(out["77288"]["epci"], "CA ESSAI")
        self.assertEqual(out["77288"]["delegues"][0], {"nom": "Anne DUPONT", "fonction": "Président", "debut": "15/07/2020"})
        self.assertEqual(out["77288"]["delegues"][1]["debut"], None, "une date vide n'est pas inventée")
        texte = repr(out)
        self.assertNotIn("1960", texte, "la date de naissance n'est jamais gardée")
        self.assertNotIn("'F'", texte, "le sexe n'est jamais gardé")

    def test_cd_par_departement_avec_canton(self):
        out, n = rne_elus.lire_cd(CD, iter([["77", "Seine-et-Marne", "7712", "Melun", "PETIT", "Léa", "F", "01/01/1980", "Président du conseil départemental", "01/07/2021"]]))
        self.assertEqual(n, 1)
        self.assertEqual(out["77"][0], {"nom": "Léa PETIT", "fonction": "Président du conseil départemental", "debut": "01/07/2021", "canton": "7712"})

    def test_cr_par_region(self):
        out, n = rne_elus.lire_cr(CR, iter([["11", "Île-de-France", "DURAND", "Paul", "M", "01/01/1970", "", ""]]))
        self.assertEqual(out["11"][0]["nom"], "Paul DURAND")

    def test_colonnes_non_reconnues_refusees(self):
        with self.assertRaises(ValueError):
            rne_elus.lire_cd(["A", "B", "C"], iter([["1", "2", "3"]]))

    def test_seuils_presents(self):
        self.assertTrue(all(rne_elus.SEUILS[k] > 0 for k in ("epci", "cd", "cr")))


if __name__ == "__main__":
    unittest.main()
