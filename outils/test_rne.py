#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Contrôle de outils/rne.py : le maire absent de la table des maires, retrouvé dans celle des conseillers
municipaux (11/12/2026).

POURQUOI. La table des maires du RNE (modifiée le 20/11/2026) porte 34 845 communes pour environ 34 875 :
Villecresnes (94075, 11 647 habitants, maire élu le 15/03/2026 selon le ministère de l'Intérieur) n'y est pas, et
Repère n'affiche donc AUCUNE fiche pour elle. La table des conseillers municipaux, même producteur, même jour,
porte la fonction de chaque élu. En-tête recopié du run 48726598381 ; valeurs factices.

Lancer : python3 -m unittest outils/test_rne.py
"""
import os, sys, unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rne  # noqa: E402

CM = ["Code du département", "Libellé du département", "Code de la collectivité à statut particulier",
      "Libellé de la collectivité à statut particulier", "Code de la commune", "Libellé de la commune", "Nom de l'élu",
      "Prénom de l'élu", "Code sexe", "Date de naissance", "Code de la catégorie socio-professionnelle",
      "Libellé de la catégorie socio-professionnelle", "Date de début du mandat", "Libellé de la fonction",
      "Date de début de la fonction", "Code nationalité"]


def cm(dep, com, nom, prenom, fonction, debut=""):
    return [dep, "X", "", "", com, "Commune", nom, prenom, "M", "01/01/1970", "38", "Ingénieur", "22/03/2026",
            fonction, debut, "FR"]


class MairesDeSecours(unittest.TestCase):
    def test_maire_absent_retrouve_dans_les_conseillers(self):
        communes = {"75056": {"maire": "Anne X", "debut": "x", "adjoints": None}}
        lignes = [cm("94", "075", "RABANY", "Stéphane", "Maire", "22/03/2026"),
                  cm("94", "075", "MARTINS", "Anne-Marie", "1er adjoint au Maire"),
                  cm("94", "075", "MONS", "Sébastien", "")]
        ajoutes, ambigus = rne.maires_de_secours(communes, CM, iter(lignes))
        self.assertEqual(ajoutes, ["94075"])
        self.assertEqual(ambigus, [])
        self.assertEqual(communes["94075"], {"maire": "Stéphane RABANY", "debut": "22/03/2026", "adjoints": None,
                                             "depuis": "conseillers municipaux"})

    def test_une_commune_deja_dans_la_table_des_maires_ne_change_pas(self):
        communes = {"94075": {"maire": "Patrick FARCY", "debut": "x", "adjoints": None}}
        ajoutes, _ = rne.maires_de_secours(communes, CM, iter([cm("94", "075", "RABANY", "Stéphane", "Maire")]))
        self.assertEqual(ajoutes, [])
        self.assertEqual(communes["94075"]["maire"], "Patrick FARCY")

    def test_deux_maires_ou_maire_delegue_jamais_devine(self):
        communes = {}
        lignes = [cm("77", "021", "A", "Un", "Maire"), cm("77", "021", "B", "Deux", "Maire"),
                  cm("77", "253", "C", "Trois", "Maire délégué")]
        ajoutes, ambigus = rne.maires_de_secours(communes, CM, iter(lignes))
        self.assertEqual(ajoutes, [])
        self.assertEqual(ambigus, ["77021"])
        self.assertEqual(communes, {})


if __name__ == "__main__":
    unittest.main()
