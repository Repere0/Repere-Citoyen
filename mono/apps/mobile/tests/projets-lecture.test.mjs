/* Les projets aidés lus pour un citoyen (porteur, 16/12/2026) : titre accentué par dictionnaire fermé, intitulé officiel
   intact, thème attribué par Repère dans un ordre fixe, aperçu jamais trié par montant. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const { titreProjet, accentsAjoutes, themeProjet, apercuProjets, filtrerProjets, themesPresents, totalAides, THEMES_PROJETS, donneesIncompletes, titreCarte, MAX_TITRE_CARTE } = await import("../src/lib/projets.ts");
const DATA = new URL("../../../data/projets/", import.meta.url);
const tous = fs.existsSync(DATA) ? fs.readdirSync(DATA).flatMap(f => Object.values(JSON.parse(fs.readFileSync(new URL(f, DATA), "utf8")).communes).flat()) : [];

test("les accents du dictionnaire, la casse publiée gardée, rien d'autre", () => {
  assert.equal(titreProjet("Amenagement de la place saint jean"), "Aménagement de la place saint jean");
  assert.equal(titreProjet("La creation d'une antenne de police municipale a proximite de la gare"), "La création d'une antenne de police municipale à proximité de la gare");
  assert.equal(titreProjet("Travaux et acquisition sur les ecoles et creches situes dans les QPV"), "Travaux et acquisition sur les écoles et crèches situés dans les QPV");
  assert.equal(titreProjet("renovation de l'ecole"), "Rénovation de l'école");
  assert.equal(titreProjet("Ecole : _x000D_\n- Isolation"), "École : - Isolation");
  assert.equal(titreProjet("RENOVATION ECOLE"), "RÉNOVATION ÉCOLE");
  assert.equal(titreProjet("Il a ete fait"), "Il a ete fait", "un mot hors du dictionnaire n'est jamais deviné ; « a » sans contexte reste « a »");
  assert.equal(titreProjet("Videoprotection hors QPV."), "Vidéoprotection hors QPV.");
  assert.ok(accentsAjoutes("Renovation du city stade") && !accentsAjoutes("Raccordement des batteries"));
});

test("le dictionnaire ne produit que des mots accentués de la même famille (aucune réécriture)", () => {
  for (const p of tous) {
    const a = titreProjet(p.intitule), sans = s => s.replace(/_x000D_/g, " ").replace(/\s+/g, " ").trim().normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    assert.equal(sans(a), sans(p.intitule), `titre réécrit au-delà des accents : « ${p.intitule} » -> « ${a} »`);
  }
});

test("un thème dans un ordre fixe, les mots courts en mot entier", () => {
  assert.equal(themeProjet("Videoprotection de l'ecole Jules Ferry").theme, "Sécurité");
  assert.equal(themeProjet("Renovation du city stade quartier schuman").theme, "Sport");
  assert.equal(themeProjet("Amenagement du parc urbain du centre ville").theme, "Énergie et nature");
  assert.equal(themeProjet("Amenagement de la place saint jean").theme, "Voirie et espaces publics");
  assert.equal(themeProjet("Travaux a Pontault-Combault").theme, "Autre", "« Pontault » n'est pas un pont");
  assert.equal(themeProjet("Acquisition d'un vehicule a Eaubonne").theme, "Autre", "« Eaubonne » n'est pas de l'eau");
  assert.ok(THEMES_PROJETS.every(t => t.mots.every(m => m === m.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase())), "les mots-clés s'écrivent sans accent");
});

test("sur les intitulés réels de la bêta, « Autre » reste minoritaire", () => {
  if (!tous.length) return;
  const autres = tous.filter(p => themeProjet(p.intitule).theme === "Autre").length;
  assert.ok(autres / tous.length < 0.25, `${autres} projets sur ${tous.length} sans thème reconnu`);
});

test("aperçu : l'exercice le plus récent d'abord, ordre de la source, jamais trié par montant", () => {
  const l = [{ annee: 2024, intitule: "a", subvention: 900 }, { annee: 2025, intitule: "b", subvention: 1 }, { annee: 2025, intitule: "c", subvention: 500 }, { annee: 2023, intitule: "d", subvention: 9999 }];
  assert.deepEqual(apercuProjets(l, 3).map(p => p.intitule), ["b", "c", "a"]);
  assert.equal(totalAides(l), 11400);
});

test("filtres : jamais un thème qui mène à vide", () => {
  const l = [{ annee: 2025, dispositif: "DPV", intitule: "Renovation du city stade", subvention: 1 }, { annee: 2024, dispositif: "DSIL", intitule: "Extension du CSU", subvention: 2 }];
  assert.deepEqual(themesPresents(l), ["Sécurité", "Sport"]);
  assert.equal(filtrerProjets(l, { theme: "Sport" }).length, 1);
  assert.equal(filtrerProjets(l, { annee: 2024, dispositif: "DSIL" }).length, 1);
  assert.equal(filtrerProjets(l, { annee: 2024, dispositif: "DPV" }).length, 0);
});

/* Porteur, 24/12/2026 : montant, financeur ou source ambigus, pas de carte à partager. */
test("une carte seulement quand l'aide, le coût, l'intitulé et la source sont publiés et cohérents", () => {
  const p = { annee: 2024, dispositif: "DSIL", intitule: "Renovation de l'ecole", subvention: 40, cout: 100 };
  const source = { producteur: "DGCL", maj: "2026-07-24" };
  assert.equal(donneesIncompletes(p, source), null);
  assert.equal(donneesIncompletes({ ...p, subvention: 100 }, source), null, "une aide égale au coût est publiée ainsi, elle n'est pas ambiguë");
  assert.match(donneesIncompletes({ ...p, cout: undefined }, source), /coût total/);
  assert.match(donneesIncompletes({ ...p, subvention: 120 }, source), /dépasse/);
  assert.match(donneesIncompletes({ ...p, subvention: 0 }, source), /aide/);
  assert.match(donneesIncompletes({ ...p, dispositif: "" }, source), /type d'aide/);
  assert.match(donneesIncompletes({ ...p, intitule: " " }, source), /intitulé/);
  assert.match(donneesIncompletes(p, null), /source/);
  assert.match(donneesIncompletes(p, { producteur: "DGCL" }), /source/);
});

test("titre de carte : jamais coupé sans le dire, jamais au milieu d'un mot", () => {
  assert.deepEqual(titreCarte("Rénovation de l'école"), { texte: "Rénovation de l'école", raccourci: false });
  for (const p of tous) {
    const entier = titreProjet(p.intitule), t = titreCarte(entier);
    assert.ok(t.texte.length <= MAX_TITRE_CARTE, `${t.texte.length} caractères`);
    assert.equal(t.raccourci, t.texte !== entier);
    if (t.raccourci) { const debut = t.texte.replace(/ \[…\]$/, ""); assert.ok(entier.startsWith(debut) && /[\s,;:.]/.test(entier[debut.length]), `coupé dans un mot : ${t.texte.slice(-30)}`); }
  }
});
