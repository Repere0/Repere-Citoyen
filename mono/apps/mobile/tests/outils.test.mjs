/* Le Hub des outils citoyens (27/11/2026) : la liste, la détection du téléphone, la recherche, l'ordre. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const { systemeMobile, lienApp, filtrerOutils, parCategorie, aUneApp, selectionner, besoinsPour, parNom, parSection } = await import("../src/lib/outils.ts");
const { estIos } = await import("../src/lib/installation.ts");
const LISTE = JSON.parse(fs.readFileSync(new URL("../src/lib/outils-citoyens.json", import.meta.url), "utf8"));

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36";
const PC = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const impots = LISTE.outils.find(o => o.id === "impots");

/* 16/12/2026 (porteur) : 17 services pour tous (les 10 du 27/11 et 7 ajoutés), 15 pour les professionnels, dans une
   section distincte. Toute adresse ajoutée le 16/12 porte la page officielle qui la cite. */
/* 23/12/2026 (porteur : « élargir le nombre de sites ») : six services des agents publics, 21 professionnels. */
test("la liste : 17 services pour tous, 21 professionnels, chacun complet, adresses officielles en https, sans doublon", () => {
  const citoyens = LISTE.outils.filter(o => o.public === "citoyen"), pros = LISTE.outils.filter(o => o.public === "pro");
  assert.equal(citoyens.length, 17, "services pour tous");
  assert.equal(pros.length, 21, "services professionnels");
  assert.equal(citoyens.length + pros.length, LISTE.outils.length, "chaque service a sa section");
  for (const id of ["ameli", "ants", "caf", "france-travail", "franceconnect", "impots", "legifrance", "mes-droits-sociaux", "mon-compte-formation", "service-public"])
    assert.ok(citoyens.some(o => o.id === id), id + " : les dix du 27/11 restent");
  assert.equal(new Set(LISTE.outils.map(o => o.id)).size, LISTE.outils.length, "aucun identifiant en double");
  const hote = u => new URL(u).hostname.replace(/^www\./, "");
  assert.equal(new Set(LISTE.outils.map(o => hote(o.url_web))).size, LISTE.outils.length, "aucun site en double");
  for (const o of LISTE.outils) {
    if (o.public === "citoyen") assert.ok(LISTE.categories.includes(o.categorie), o.id + " : catégorie connue");
    else assert.ok(o.categorie === "Professionnels" && LISTE.metiers.includes(o.metier), o.id + " : métier connu");
    assert.ok(o.profils?.length && o.profils.every(p => LISTE.profils.some(([k]) => k === p)), o.id + " : profils connus");
    assert.ok(o.besoins?.length && o.besoins.every(x => LISTE.besoins.some(([k]) => k === x)), o.id + " : besoins connus");
    assert.ok(/^https:\/\/(www\.)?[a-z0-9.-]+\.(gouv\.fr|fr)$/.test(o.url_web), o.id + " : site officiel " + o.url_web);
    assert.ok(o.description_simple.split(/[.!?](\s|$)/).filter(x => x && x.trim()).length === 1, o.id + " : une phrase");
    assert.ok(o.app_store_url === null || /^https:\/\/apps\.apple\.com\/fr\/app\/id\d+$/.test(o.app_store_url), o.id + " : App Store");
    assert.ok(o.play_store_url === null || /^https:\/\/play\.google\.com\/store\/apps\/details\?id=[\w.]+$/.test(o.play_store_url), o.id + " : Play Store");
    assert.ok(!/mieux|meilleur|top|incontournable|note|score/i.test(o.description_simple), o.id + " : aucun mot de classement (invariant 3)");
  }
  const anciens = ["ameli", "ants", "caf", "france-travail", "franceconnect", "impots", "legifrance", "mes-droits-sociaux", "mon-compte-formation", "service-public"];
  for (const o of LISTE.outils.filter(o => !anciens.includes(o.id)))
    assert.ok(o.verification?.page && /^\d{4}-\d{2}-\d{2}$/.test(o.verification.le), o.id + " : page officielle qui cite l'adresse, et sa date");
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(LISTE.verifie_le), "date de vérification");
});

test("chambres consulaires : leurs services publics seulement, aucune formation mise en avant (porteur, 16/12/2026)", () => {
  for (const id of ["chambres-agriculture", "artisanat"]) {
    const o = LISTE.outils.find(x => x.id === id);
    assert.ok(o && !/formation|stage|payant|tarif|offre/i.test(o.description_simple), id + " : " + (o && o.description_simple));
  }
});

test("la phrase de couverture dit les vrais nombres, et ne prétend jamais à l'exhaustivité", () => {
  const n = LISTE.outils.length, c = LISTE.outils.filter(o => o.public === "citoyen").length, p = n - c;
  const chiffres = (LISTE.couverture.match(/\d+/g) || []).map(Number);
  assert.deepEqual(chiffres, [n, c, p], LISTE.couverture);
  assert.ok(/n'est pas la liste de tous les sites publics/.test(LISTE.couverture), "limite écrite");
});

test("« Je suis… » puis « Je veux… » : chaque choix restreint, aucun besoin proposé ne mène à une liste vide", () => {
  const ordre = LISTE.besoins.map(([k]) => k);
  for (const [profil] of LISTE.profils) {
    const besoins = besoinsPour(LISTE.outils, profil, ordre);
    assert.ok(besoins.length > 0, profil + " : au moins un besoin");
    for (const b of besoins) assert.ok(selectionner(LISTE.outils, { profil, besoin: b }).length > 0, profil + " / " + b);
  }
  assert.deepEqual(selectionner(LISTE.outils, { profil: "agriculteur", besoin: "declarer" }).map(o => o.id).sort(), ["msa", "portailpro", "telepac"]);
  assert.equal(selectionner(LISTE.outils, {}).length, LISTE.outils.length, "aucun choix : tout");
  assert.deepEqual(selectionner(LISTE.outils, { categorie: "Agriculture" }).map(o => o.id).sort(), ["chambres-agriculture", "msa", "telepac"], "le thème d'un métier");
});

test("deux sections, toujours dans cet ordre : pour tous, puis professionnels par métier ; jamais un pro chez les citoyens", () => {
  const s = parSection(LISTE.outils, LISTE.categories, LISTE.metiers);
  assert.deepEqual(s.map(x => x.section), ["citoyen", "pro"]);
  assert.ok(s[0].groupes.every(g => g.outils.every(o => o.public !== "pro")));
  assert.ok(s[1].groupes.every(g => g.outils.every(o => o.public === "pro")));
  assert.deepEqual(s[1].groupes.map(g => g.categorie), LISTE.metiers.filter(m => LISTE.outils.some(o => o.metier === m)), "métiers dans l'ordre fixe");
  assert.deepEqual(parSection(selectionner(LISTE.outils, { profil: "jeune" }), LISTE.categories, LISTE.metiers).map(x => x.section), ["citoyen"], "section vide cachée");
});

test("Télécharger l'app : App Store sur iPhone, Play Store sur Android, site officiel ailleurs", () => {
  const sys = ua => systemeMobile(ua, estIos(ua));
  assert.equal(sys(IPHONE), "ios");
  assert.equal(sys(ANDROID), "android");
  assert.equal(sys(PC), null);
  assert.equal(lienApp(impots, "ios").url, impots.app_store_url);
  assert.equal(lienApp(impots, "android").url, impots.play_store_url);
  assert.equal(lienApp(impots, null).url, impots.url_web);
  assert.equal(lienApp({ ...impots, play_store_url: null }, "android").url, impots.url_web, "pas d'app sur ce magasin : le site");
  assert.equal(aUneApp(LISTE.outils.find(o => o.id === "franceconnect")), false, "sans app : bouton masqué");
});

test("recherche sans accents ni majuscules, sur le nom, la description et la catégorie", () => {
  /* 16/12/2026 : « impôt » trouve aussi Portailpro (impôts professionnels), à sa place dans la section des pros. */
  assert.deepEqual(filtrerOutils(LISTE.outils, "IMPOT").map(o => o.id), ["impots", "portailpro"]);
  assert.ok(filtrerOutils(LISTE.outils, "santé").some(o => o.id === "ameli"));
  assert.ok(filtrerOutils(LISTE.outils, "passeport").some(o => o.id === "ants"));
  assert.equal(filtrerOutils(LISTE.outils, "zzz").length, 0);
  assert.equal(filtrerOutils(LISTE.outils, "  ").length, LISTE.outils.length);
});

test("ordre fixe des catégories, alphabétique dans chacune : pas un classement", () => {
  const g = parCategorie(LISTE.outils, LISTE.categories);
  assert.deepEqual(g.map(x => x.categorie), LISTE.categories);
  for (const x of g) assert.deepEqual(x.outils.map(o => o.nom), [...x.outils.map(o => o.nom)].sort((a, b) => a.localeCompare(b, "fr")));
  assert.deepEqual(parCategorie(filtrerOutils(LISTE.outils, "impot"), LISTE.categories).map(x => x.categorie), ["Impôts"], "catégorie vide cachée");
});

/* 27/11/2026, soir (porteur, ADR 0014) : une teinte pastel par catégorie, variante daltonienne, clair et sombre.
   La couleur ne dit jamais seule la catégorie : son nom reste écrit sur la carte (vérifié dans outils-web.mjs). */
const { TEINTES_OUTILS, NEUTRES_PAR_MODE, rapportContraste, COULEURS_VOTE, COULEURS_VOTE_DALTONIEN, COULEURS_GROUPES } = await import("../src/lib/palette.ts");

test("teintes du Hub : six catégories, dans chaque mode et chaque variante, toutes distinctes", () => {
  for (const mode of ["clair", "sombre"]) for (const v of ["normal", "daltonien"]) {
    const t = TEINTES_OUTILS[mode][v];
    assert.deepEqual(Object.keys(t), LISTE.categories, `${mode}/${v} : les six catégories, dans l'ordre fixe`);
    assert.equal(new Set(Object.values(t).map(h => h.toLowerCase())).size, 6, `${mode}/${v} : six teintes distinctes`);
  }
});

test("teintes du Hub : le pictogramme (encre) reste lisible sur sa teinte, 3:1 au moins (élément graphique, WCAG 1.4.11)", () => {
  for (const mode of ["clair", "sombre"]) for (const v of ["normal", "daltonien"]) for (const [c, h] of Object.entries(TEINTES_OUTILS[mode][v])) {
    const r = rapportContraste(NEUTRES_PAR_MODE[mode].encre, h);
    assert.ok(r >= 3, `${mode}/${v}/${c} : ${r.toFixed(2)}:1`);
  }
});

test("teintes du Hub : jamais une couleur de vote ni de groupe politique (invariant 7)", () => {
  const interdites = new Set([...Object.values(COULEURS_VOTE), ...Object.values(COULEURS_VOTE_DALTONIEN), ...Object.values(COULEURS_GROUPES)].map(h => String(h).toLowerCase()));
  for (const mode of ["clair", "sombre"]) for (const v of ["normal", "daltonien"]) for (const [c, h] of Object.entries(TEINTES_OUTILS[mode][v]))
    assert.ok(!interdites.has(h.toLowerCase()), `${mode}/${v}/${c} : ${h} sert déjà à un vote ou un groupe`);
});

test("la carte : plus de bouton « Site web », un seul lien pour toute la carte, l'application à part", () => {
  const ecran = fs.readFileSync(new URL("../src/app/(onglets)/outils.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(ecran, /texte="Site web"/, "le bouton « Site web » a disparu");
  assert.match(ecran, /testID=\{`lien-\$\{o\.id\}`\}/, "la carte entière est un lien (testID lien-<id>)");
  assert.match(ecran, /useTeinteOutil/, "la teinte suit le mode et le réglage daltonien");
});

test("téléphone : chaque service professionnel est dans une famille et une seule, aucun métier oublié (23/12/2026)", async () => {
  const { parFamille, FAMILLES_PRO } = await import("../src/lib/outils.ts");
  assert.deepEqual(FAMILLES_PRO.flatMap(([, m]) => m).sort(), [...LISTE.metiers].sort(), "métiers des familles = métiers de la liste");
  const vus = parFamille(LISTE.outils).flatMap(g => g.outils.map(o => o.id));
  assert.deepEqual([...vus].sort(), LISTE.outils.filter(o => o.public === "pro").map(o => o.id).sort());
});

test("l'ordre alphabétique est celui du français, sans en charger les règles", () => {
  const noms = LISTE.outils.map(o => ({ nom: o.nom }));
  assert.deepEqual([...noms].sort(parNom), [...noms].sort((a, b) => a.nom.localeCompare(b.nom, "fr")));
});
