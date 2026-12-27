// Garde : la commune dans l'adresse vit APRÈS le « # » (jamais envoyée au serveur), sans homonyme ni devinette.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { existsSync, readFileSync } from "node:fs";
import { slugNom, tableSlugs, inseeDepuisHash, titreOnglet } from "../packages/core/src/index.js";

const PETITE = { "77288": "Melun", "77034": "Blandy", "91067": "Blandy", "93066": "Saint-Denis", "77001": "Achères-la-Forêt" };

test("slugNom : sans accents ni apostrophes, en minuscules, tirets", () => {
  assert.equal(slugNom("Achères-la-Forêt"), "acheres-la-foret");
  assert.equal(slugNom("L'Haÿ-les-Roses"), "l-hay-les-roses");
  assert.equal(slugNom("  Melun "), "melun");
});

test("tableSlugs : seuls les homonymes prennent le département ; aller-retour exact", () => {
  const t = tableSlugs(PETITE);
  assert.equal(t.parInsee["77288"], "melun");
  assert.equal(t.parInsee["77034"], "blandy-77");
  assert.equal(t.parInsee["91067"], "blandy-91");
  assert.equal(inseeDepuisHash("#blandy-91", t), "91067");
  assert.equal(inseeDepuisHash("#blandy", t), null, "un homonyme sans département ne choisit rien");
});

test("inseeDepuisHash : sans devinette", () => {
  const t = tableSlugs(PETITE);
  assert.equal(inseeDepuisHash("#Melun", t), "77288");
  assert.equal(inseeDepuisHash("#melun%20", t), "77288");
  assert.equal(inseeDepuisHash("#melunn", t), null);
  assert.equal(inseeDepuisHash("", t), null);
  assert.equal(inseeDepuisHash("#__proto__", t), null);
  assert.equal(inseeDepuisHash("#%E0%A4%A", t), null);
});

test("sur toutes les communes publiées : un slug par commune, tous distincts", { skip: !existsSync(new URL("../data/communes-beta.json", import.meta.url)) }, () => {
  const c = JSON.parse(readFileSync(new URL("../data/communes-beta.json", import.meta.url), "utf8")).communes;
  const t = tableSlugs(c);
  assert.equal(Object.keys(t.parInsee).length, Object.keys(c).length);
  assert.equal(Object.keys(t.parSlug).length, Object.keys(c).length, "deux communes ne partagent jamais un slug");
  for (const [insee, slug] of Object.entries(t.parInsee)) assert.equal(inseeDepuisHash("#" + slug, t), insee);
});

test("titreOnglet : l'écran et la commune, sinon « Repère »", () => {
  assert.equal(titreOnglet("/finances", "Melun"), "Budget de Melun - Repère");
  assert.equal(titreOnglet("/finances/", "Melun"), "Budget de Melun - Repère");
  assert.equal(titreOnglet("/finances///", "Melun"), "Budget de Melun - Repère");
  assert.equal(titreOnglet("/finances", ""), "Budget - Repère");
  assert.equal(titreOnglet("/inconnu", "Melun"), "Repère");
  assert.equal(titreOnglet("/", "Melun"), "Accueil - Repère");
  assert.equal(titreOnglet("/scrutins", "Melun", { chambre: "senat" }), "Le Sénat - Repère");
  assert.equal(titreOnglet("/scrutins", "Melun", {}), "Les votes de l'Assemblée - Repère");
  assert.equal(titreOnglet("/annuaire-fiche", "Melun", { nom: "MARIE DURAND" }), "Marie Durand - Repère");
});
/* 27/12/2026 (WCAG 2.4.2) : lu dans le dossier des écrans, un écran neuf sans titre tombe ici. */
test("chaque écran de l'application a son titre d'onglet", () => {
  const app = new URL("../apps/mobile/src/app/", import.meta.url);
  const noms = d => readdirSync(new URL(d, app)).filter(f => f.endsWith(".tsx") && !/^[_+]/.test(f)).map(f => f.replace(".tsx", ""));
  const sans = [...noms("./"), ...noms("(onglets)/")].map(n => (n === "index" ? "/" : `/${n}`)).filter(c => titreOnglet(c, "") === "Repère");
  assert.deepEqual(sans, []);
  /* Vu en production le 27/12 : « Votre député » en titre d'onglet au-dessus de « Qu'a voté votre députée ? ». Un titre fixe ne dit pas le genre d'une personne. */
  assert.deepEqual(["/vote", "/partager"].filter(c => /votre député/i.test(titreOnglet(c, ""))), []);
});

/* V1.1 RECODÉE (porteur, 08/12/2026 ; décision du 28/11 : liens « #melun-77/2025 », les anciens « #melun » restent bons). */
import { lireAncre, ancreBloc, exerciceDe } from "../packages/core/src/index.js";

test("lireAncre : commune, département facultatif, année facultative ; rien n'est deviné", () => {
  const t = tableSlugs(PETITE);
  assert.deepEqual(lireAncre("#melun-77/2025", t), { insee: "77288", annee: "2025" });
  assert.deepEqual(lireAncre("#melun/2024", t), { insee: "77288", annee: "2024" });
  assert.deepEqual(lireAncre("#melun", t), { insee: "77288", annee: null });
  assert.deepEqual(lireAncre("#melun-77", t), { insee: "77288", annee: null });
  assert.deepEqual(lireAncre("#blandy-91/2025", t), { insee: "91067", annee: "2025" });
  assert.equal(lireAncre("#melun-91/2025", t), null, "mauvais département : rien");
  assert.deepEqual(lireAncre("#melun-77/20x5", t), { insee: "77288", annee: null }, "année illisible : ignorée");
  assert.equal(lireAncre("#inconnue/2025", t), null);
  assert.equal(inseeDepuisHash("#melun-77/2025", t), "77288", "l'ancienne fonction lit aussi le nouveau format");
});

test("ancreBloc : « melun-77/2025 », sans doubler le département d'un homonyme", () => {
  const t = tableSlugs(PETITE);
  assert.equal(ancreBloc("77288", t, "2025"), "melun-77/2025");
  assert.equal(ancreBloc("77288", t), "melun-77");
  assert.equal(ancreBloc("91067", t, "2024"), "blandy-91/2024");
  assert.equal(ancreBloc("00000", t, "2025"), null);
});

test("exerciceDe : l'exercice publié d'une année, sinon null", () => {
  const comptes = { "2024": { a: 1 }, "2025": { a: 2 } };
  assert.deepEqual(exerciceDe(comptes, "2024"), { an: "2024", ex: { a: 1 } });
  assert.equal(exerciceDe(comptes, "2019"), null);
  assert.equal(exerciceDe(null, "2024"), null);
});

