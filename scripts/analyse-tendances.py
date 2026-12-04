#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tendance descriptive des dépenses communales à partir des paquets extraits de Repère.

Par défaut, lit mono/data/departments/*.json (sortie de mono/scripts/extract-html.js)
et écrit data/tendances.json. Aucun accès réseau ni dépendance tierce.
La projection linéaire est indicative; elle n'est ni un budget voté ni une prévision officielle.
"""
from __future__ import annotations

import argparse
import json
import math
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_INPUT = ROOT / "mono" / "data" / "departments"
DEFAULT_OUTPUT = ROOT / "data" / "tendances.json"
ANNEE_MIN = 1900
ANNEE_MAX = datetime.now().year + 1
NB_ANNEES = 5
# Ordre commun à Repère (mono/packages/core/src/comptes.js):
# [population, recettes, recettes/hab, dépenses, dépenses/hab, ...].
INDEX_AGREGAT_DEPENSES = 1
INDEX_MONTANT_DEPENSES = 1 + INDEX_AGREGAT_DEPENSES * 2


def montant_depenses(exercice: Any) -> float | None:
    """Retourne le montant total dépensé ou None si l'exercice est absent/mal formé."""
    if not isinstance(exercice, list) or len(exercice) <= INDEX_MONTANT_DEPENSES:
        return None
    montant = exercice[INDEX_MONTANT_DEPENSES]
    if isinstance(montant, bool) or not isinstance(montant, (int, float)):
        return None
    if not math.isfinite(montant) or montant < 0:
        return None
    return float(montant)


def regression(points: list[tuple[int, float]]) -> tuple[float, float, float | None]:
    """Moindres carrés: pente €/an, intercept, coefficient R²."""
    moyenne_x = sum(an for an, _ in points) / len(points)
    moyenne_y = sum(valeur for _, valeur in points) / len(points)
    variance_x = sum((an - moyenne_x) ** 2 for an, _ in points)
    if variance_x == 0:
        raise ValueError("Il faut au moins deux années distinctes.")
    pente = sum((an - moyenne_x) * (valeur - moyenne_y) for an, valeur in points) / variance_x
    intercept = moyenne_y - pente * moyenne_x
    total = sum((valeur - moyenne_y) ** 2 for _, valeur in points)
    residuel = sum((valeur - (pente * an + intercept)) ** 2 for an, valeur in points)
    r2 = 1.0 if total == 0 else max(0.0, min(1.0, 1 - residuel / total))
    return pente, intercept, r2


def analyser_commune(code: str, commune: Any) -> dict[str, Any] | None:
    if not isinstance(commune, dict) or not isinstance(commune.get("comptes"), dict):
        return None
    par_annee: dict[int, float] = {}
    for cle, exercice in commune["comptes"].items():
        if not isinstance(cle, str) or not cle.isdigit() or len(cle) != 4:
            continue
        annee = int(cle)
        if annee < ANNEE_MIN or annee > ANNEE_MAX:
            continue
        valeur = montant_depenses(exercice)
        if valeur is not None:
            par_annee[annee] = valeur
    if not par_annee:
        return None

    annee_max = max(par_annee)
    debut = annee_max - NB_ANNEES + 1
    points = sorted((an, montant) for an, montant in par_annee.items() if an >= debut)
    # Une régression sur un seul point serait une extrapolation inventée.
    if len(points) < 2:
        return None

    pente, intercept, r2 = regression(points)
    annee_debut, montant_debut = points[0]
    annee_fin, montant_fin = points[-1]
    ecart = montant_fin - montant_debut
    variation_pct = (ecart / montant_debut * 100) if montant_debut else None
    projection = pente * (annee_fin + 1) + intercept
    projection_eur = round(projection) if math.isfinite(projection) and projection >= 0 else None
    nom = commune.get("nom")
    return {
        "code_insee": code,
        "nom": nom if isinstance(nom, str) and nom.strip() else code,
        "annees": [{"annee": an, "depenses_eur": round(montant)} for an, montant in points],
        "tendance": {
            "pente_eur_par_an": round(pente, 2),
            "evolution_observee_eur": round(ecart),
            "evolution_observee_pourcent": round(variation_pct, 2) if variation_pct is not None else None,
            "direction": "hausse" if pente > 0 else "baisse" if pente < 0 else "stable",
            "r2": round(r2, 4) if r2 is not None else None,
        },
        "prevision": {
            "annee": annee_fin + 1,
            "depenses_eur": projection_eur,
            "message": None if projection_eur is not None else "Projection négative ou non finie : non publiée.",
        },
        "historique_complet": len(points) == NB_ANNEES and [an for an, _ in points] == list(range(annee_max - 4, annee_max + 1)),
    }


def generer(input_dir: Path, output: Path) -> dict[str, Any]:
    fichiers = sorted(input_dir.glob("*.json")) if input_dir.is_dir() else []
    erreurs: list[str] = []
    communes: dict[str, Any] = {}
    fichiers_lus = 0

    for fichier in fichiers:
        try:
            paquet = json.loads(fichier.read_text(encoding="utf-8"))
        except (OSError, UnicodeError, json.JSONDecodeError):
            erreurs.append(fichier.name)
            continue
        fichiers_lus += 1
        table = paquet.get("communes") if isinstance(paquet, dict) else None
        if not isinstance(table, dict):
            erreurs.append(fichier.name)
            continue
        for code, commune in table.items():
            if isinstance(code, str):
                # Si une commune apparaît deux fois, on conserve la première version
                # afin que l'ordre des fichiers ne modifie pas silencieusement le résultat.
                communes.setdefault(code, commune)

    resultats = []
    sans_projection = 0
    for code, commune in sorted(communes.items()):
        resultat = analyser_commune(code, commune)
        if resultat is None:
            sans_projection += 1
        else:
            resultats.append(resultat)

    status = "ok" if resultats else ("source_absente" if not fichiers else "aucune_serie_suffisante")
    payload = {
        "schema_version": 1,
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "status": status,
        "methode": "Régression linéaire simple (moindres carrés) sur les exercices disponibles dans les cinq dernières années observées.",
        "avertissement": "Projection indicative, calculée à partir des comptes publiés; ce n'est ni un budget voté ni une prévision officielle.",
        "source": {
            "repertoire": str(input_dir.relative_to(ROOT)) if input_dir.is_relative_to(ROOT) else str(input_dir),
            "fichiers_json": len(fichiers),
            "fichiers_lus": fichiers_lus,
            "fichiers_illisibles_ou_incomplets": erreurs,
            "communes_lues": len(communes),
            "communes_sans_projection": sans_projection,
            "communes_avec_projection": len(resultats),
            "index_agregat_depenses": INDEX_AGREGAT_DEPENSES,
        },
        "communes": resultats,
    }
    output.parent.mkdir(parents=True, exist_ok=True)
    temporaire = output.with_suffix(output.suffix + ".tmp")
    temporaire.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.replace(temporaire, output)
    return payload


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input-dir", type=Path, default=DEFAULT_INPUT, help="Dossier contenant les JSON départementaux.")
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT, help="Fichier JSON de sortie.")
    args = parser.parse_args()
    payload = generer(args.input_dir.resolve(), args.output.resolve())
    print(f"{payload['status']}: {payload['source']['communes_avec_projection']} projection(s) écrite(s) dans {args.output}")
    if payload["status"] != "ok":
        print("Aucune série d'au moins deux exercices n'a permis de calculer une tendance.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
