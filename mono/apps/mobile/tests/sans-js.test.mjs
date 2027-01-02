/* PAGES LISIBLES SANS JAVASCRIPT (ADR 0031, 23/12/2026) : titre, donnée sourcée, date ; et rien qu'on ne puisse tenir. */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { avecSansJs, calendrier, contenusSansJs, ecrireSenateurs } from "../scripts/sans-js.mjs";
import { ecrireSeo } from "../scripts/seo.mjs";
import { preparer } from "../scripts/cloudflare.mjs";

const maintenant = new Date("2027-01-04T20:30:00Z"); /* 21 h 30 à Paris */
const agendaAN = { source: { producteur: "Assemblée nationale", licence: "Licence ouverte", url: "https://www.assemblee-nationale.fr/dyn/agenda", releve_le: "2027-01-04" },
  evenements: [
    { debut: "2027-01-04T15:00", titre: "Séance déjà passée", categorie: "Séance publique" },
    { debut: "2027-01-04T21:30", fin: "2027-01-05T00:00", titre: "Discussion de la proposition de loi visant à protéger <les> forêts", categorie: "Séance publique", description: "Également à l'ordre du jour : A ; B" },
    { debut: "2027-01-12T09:00", titre: "Questions orales", categorie: "Séance publique", lieu: "Hémicycle" },
    { debut: "2027-02-20T09:00", titre: "Trop loin", categorie: "Séance publique" }] };
const cal = { source: { producteur: "Sénat", licence: "non précisée par le Sénat", url: "https://www.senat.fr/agenda", releve_le: "2026-12-30" }, evenements: [{ debut: "2027-01-05T10:00", titre: "Audition", categorie: "Commission" }] };

test("calendrier : quatorze jours à venir, producteur, licence, dates de relevé et d'écriture", () => {
  const h = calendrier({ agendaAN, cal, maintenant });
  assert.match(h, /<h1>/);
  assert.match(h, /Page écrite le lundi 4 janvier 2027 à 21\u00a0h\u00a030, heure de Paris/);
  assert.match(h, /Lundi 4 janvier 2027[\s\S]*Mardi 5 janvier 2027[\s\S]*Mardi 12 janvier 2027/);
  assert.match(h, /Licence ouverte, relevé par Repère le 4 janvier 2027/);
  assert.match(h, /Agenda du Sénat, dernière mise à jour : 30 décembre 2026 \(il y a 5 jours\)/, "relevé ancien : dit");
  assert.match(h, /2 autres points à l.ordre du jour/);
  assert.doesNotMatch(h, /déjà passée|Trop loin/);
  assert.doesNotMatch(h, /<les>/, "le texte publié est échappé");
  assert.doesNotMatch(h, /aujourd'hui|<script|<img|https?:\/\/(?!www\.(assemblee-nationale|senat)\.fr)/i, "invariant 9, aucun script, aucune image, aucun autre site");
});

test("calendrier : agenda absent, dit et relié ; agendas vides, dits ; jamais une forme vide", () => {
  const h = calendrier({ agendaAN, cal: null, maintenant });
  assert.match(h, /L'agenda du Sénat n'était pas disponible quand cette page a été écrite\. <a href="https:\/\/www\.senat\.fr/);
  assert.match(calendrier({ agendaAN: { ...agendaAN, evenements: [] }, maintenant }), /ne portent aucun rendez-vous/);
  const rien = calendrier({ maintenant });
  assert.doesNotMatch(rien, /ne portent aucun rendez-vous/, "rien reçu n'est pas « rien de prévu »");
});

test("invariant 2 : aucune page ni adresse ne porte une commune ; les écrans servis gardent leur propre page", () => {
  const app = join(dirname(fileURLToPath(import.meta.url)), ".."), dist = mkdtempSync(join(tmpdir(), "sansjs-"));
  mkdirSync(join(dist, "data"));
  writeFileSync(join(dist, "data", "agenda-an.json"), JSON.stringify(agendaAN));
  writeFileSync(join(dist, "index.html"), '<html><head><title>x</title><meta name="description" content="x" /><meta property="og:title" content="x" /><meta property="og:description" content="x" /></head><body><noscript>JS</noscript><div id="root"></div></body></html>');
  ecrireSeo(dist, { adresse: "https://exemple.fr", jour: "2027-01-04" });
  preparer(app, dist);
  const regles = readFileSync(join(dist, "_redirects"), "utf8");
  assert.doesNotMatch(regles, /^\/a-venir|^\/finances/m, "une réécriture passerait devant la page (mesuré en production le 23/12/2026)");
  assert.match(regles, /^\/groupe \/ 200$/m);
  assert.doesNotMatch(regles, /^\/(elu|annuaire-fiche|senateur) /m, "28/12/2026 : les fiches ont leur page, pour leur aperçu");
  assert.match(readFileSync(join(dist, "a-venir.html"), "utf8"), /<noscript><style>[\s\S]*Le calendrier du Parlement[\s\S]*<\/noscript><div id="root">/);
  assert.match(readFileSync(join(dist, "index.html"), "utf8"), /<noscript><style>[\s\S]*La vie publique, près de chez vous\./);
  assert.match(readFileSync(join(dist, "finances.html"), "utf8"), /<noscript>JS<\/noscript>/, "un écran qui demande une commune garde le message");
  const plan = readFileSync(join(dist, "sitemap.xml"), "utf8");
  assert.doesNotMatch(regles + plan, /\/commune|melun|\b(75|77|78|9[1-5])\d{3}\b/i);
});

test("balise <noscript> absente : la construction échoue au lieu de publier une page illisible", () => {
  assert.throws(() => avecSansJs("<html></html>", "x"), /noscript/);
});

/* DEUXIÈME TEMPS (porteur, 23/12/2026) : accueil, Parlement, dictionnaire, fiches des sénateurs. */
const SEN = [["12345A", "Zola", "Émile", "Mme"], ["23456B", "Écrivain", "Anne", "M."], ["34567C", "Martin", "Zoé", null]];
function site({ sansFiche = null } = {}) {
  const dist = mkdtempSync(join(tmpdir(), "sansjs-")), ecrire = (f, o) => { mkdirSync(dirname(join(dist, "data", f)), { recursive: true }); writeFileSync(join(dist, "data", f), JSON.stringify(o)); };
  ecrire("scrutins.json", { source: { producteur: "Assemblée nationale", licence: "Licence Ouverte 2.0", url: "https://data.assemblee-nationale.fr/x", releve_le: "2027-01-04" }, url_scrutin: "https://www.assemblee-nationale.fr/dyn/17/scrutins/",
    scrutins: [{ n: "1", d: "2026-12-01", t: "l'ensemble du texte ancien", sl: "l'Assemblée nationale n'a pas adopté", dec: { pour: "1", contre: "300", abstentions: "0" } },
      { n: "2", d: "2026-12-14", t: "la motion de censure", tv: "motion de censure", sl: "l'Assemblée nationale n'a pas adopté", dec: { pour: "120", contre: "0", abstentions: "0" } }] });
  ecrire("senat/travaux/index.json", { genere_le: "2027-01-04", senateurs: SEN.map(s => s[0]), sources: { general: { producteur: "Sénat", licence: "Licence Ouverte", url: "https://data.senat.fr/x.csv" } } });
  ecrire("senateurs.json", { senateurs: SEN.map(([id, , , civilite]) => ({ id, civilite, fiche: `https://www.senat.fr/senateur/${id}.html` })) });
  for (const [m, nom, prenom] of SEN) if (m !== sansFiche) ecrire(`senat/senateurs/${m}.json`, { matricule: m, entrees: [{ cat: "textes" }, { cat: "textes" }], senateur: { nom, prenom, circonscription: "Essonne", groupe: "Groupe X", debut_mandat: "2023-10-02", appartenances: [{ organisme: "Commission des lois", depuis: "2023-10-04" }] } });
  return dist;
}

test("accueil et Parlement : le vote le plus récent d'abord, résultat, source et date ; la censure ne dit jamais « 0 contre »", () => {
  const c = contenusSansJs(site(), { maintenant });
  assert.match(c[""], /14 décembre 2026/); assert.doesNotMatch(c[""], /texte ancien/, "un seul vote sur l'accueil");
  assert.ok(c.scrutins.indexOf("14 décembre 2026") < c.scrutins.indexOf("1er décembre 2026"));
  assert.match(c.scrutins, /120 votes pour/); assert.doesNotMatch(c.scrutins, /\b0 contre/);
  for (const k of ["", "scrutins"]) assert.match(c[k], /Assemblée nationale, licence : Licence Ouverte 2\.0, relevé par Repère le 4 janvier 2027/);
  assert.match(c.dictionnaire, /Navette parlementaire/);
  /* Un texte public (25/12/2026) porte sa date de mise à jour, pas celle de la construction : il ne vieillit pas. */
  for (const [k, h] of Object.entries(c)) { assert.match(h, /<h1>/); assert.match(h, /^(manifeste|charte-de-refus|neutralite-2027|correction|incidents|accessibilite|gouvernance|convention|kit-media|presidentielle-2027|presidentielles-passees)$/.test(k) ? /Texte mis à jour le/ : /Page écrite le lundi 4 janvier 2027/); assert.doesNotMatch(h, /<script|<img/); }
  assert.match(contenusSansJs(mkdtempSync(join(tmpdir(), "vide-")), { maintenant }).scrutins, /n'étaient pas disponibles[\s\S]*senat\.fr\/senateurs/, "rien reçu : dit, avec les liens officiels");
});

test("sénateurs : tous, par ordre alphabétique, sans nombre de travaux ; une fiche manquante : aucune page", () => {
  const dist = site();
  assert.equal(ecrireSenateurs(dist, { maintenant }), 3);
  assert.deepEqual(readdirSync(join(dist, "senateur")).sort(), ["12345A.html", "23456B.html", "34567C.html"]);
  const l = readFileSync(join(dist, "senateurs.html"), "utf8");
  assert.ok(l.indexOf("Écrivain") < l.indexOf("Martin") && l.indexOf("Martin") < l.indexOf("Zola"));
  const f = readFileSync(join(dist, "senateur", "12345A.html"), "utf8");
  assert.match(f, /<title>Émile Zola - Repère<\/title>[\s\S]*Sénatrice · Essonne · Groupe X[\s\S]*Commission des lois[\s\S]*Sénat, licence : Licence Ouverte, relevé par Repère le 4 janvier 2027/);
  assert.doesNotMatch(f, /<script|<img|\b\d+ (travaux|textes)|présen|absen|patrimoine/i, "invariants 3 et 8");
  assert.doesNotMatch(readFileSync(join(dist, "senateur", "34567C.html"), "utf8"), /Sénat(eur|rice) ·/, "civilité non publiée : rien n'est deviné");
  const trou = site({ sansFiche: "23456B" });
  assert.equal(ecrireSenateurs(trou, { maintenant }), 0); assert.ok(!existsSync(join(trou, "senateur")) && !existsSync(join(trou, "senateurs.html")));
  assert.doesNotMatch(contenusSansJs(trou, { maintenant }).scrutins, /href="\/senateurs">Voir les/);
});

test("invariant 2 : chaque page écrite et chaque lien interne est dans une liste fermée, sans commune", () => {
  const dist = site(); ecrireSenateurs(dist, { maintenant });
  const textes = [...Object.values(contenusSansJs(dist, { maintenant })), readFileSync(join(dist, "senateurs.html"), "utf8"), ...readdirSync(join(dist, "senateur")).map(f => readFileSync(join(dist, "senateur", f), "utf8"))];
  const internes = new Set(textes.flatMap(t => [...t.matchAll(/href="(\/[^"]*)"/g)].map(m => m[1])));
  for (const l of internes) assert.match(l, /^\/(|a-venir|scrutins|dictionnaire|manifeste|charte-de-refus|neutralite-2027|correction|incidents|accessibilite|gouvernance|convention|kit-media|donnees-etat|mentions-legales|confidentialite|presidentielle-2027|presidentielles-passees|senateurs|icon-192\.png|senateur\/\d{5}[A-Z]|senateur\?m=\d{5}[A-Z])$/, l);
  assert.deepEqual(Object.keys(contenusSansJs(dist, { maintenant })), ["", "a-venir", "scrutins", "dictionnaire", "presidentielle-2027", "presidentielles-passees", "manifeste", "charte-de-refus", "neutralite-2027", "correction", "incidents", "accessibilite", "gouvernance", "convention", "kit-media"], "une page de plus se décide, elle ne s'ajoute pas");
});

test("plan du site : les grandes familles y sont, toutes les fiches de sénateurs, et chaque adresse a sa page", () => {
  const app = join(dirname(fileURLToPath(import.meta.url)), "..");
  const index = '<html><head><title>x</title><meta name="description" content="x" /><meta property="og:title" content="x" /><meta property="og:description" content="x" /></head><body><noscript>JS</noscript></body></html>';
  const dist = site(); writeFileSync(join(dist, "index.html"), index);
  const r = ecrireSeo(dist, { adresse: "https://exemple.fr", jour: "2027-01-04" }), plan = readFileSync(join(dist, "sitemap.xml"), "utf8");
  assert.deepEqual(r.absentes, []);
  const chemins = [...plan.matchAll(/<loc>https:\/\/exemple\.fr\/([^<]*)<\/loc>/g)].map(m => m[1]);
  assert.equal(chemins.length, new Set(chemins).size, "aucun doublon");
  for (const f of ["", "scrutins", "a-venir", "dictionnaire", "outils", "elus", "senateurs", ...SEN.map(s => `senateur/${s[0]}`)]) assert.ok(chemins.includes(f), `absente du plan : /${f}`);
  for (const c of chemins) assert.ok(existsSync(join(dist, c ? `${c}.html` : "index.html")), `/${c} : dans le plan, sans page`);
  for (const c of chemins.filter(c => c && !c.startsWith("senateur"))) assert.ok(["", "(onglets)"].some(d => existsSync(join(app, "src/app", d, `${c}.tsx`))), `/${c} : aucun écran`);
  assert.doesNotMatch(chemins.join(" "), /commune|melun|[?#]/i, "invariant 2");
  /* Sénat non relevé : le plan ne promet pas des pages absentes, et le dit. */
  const trou = site({ sansFiche: "23456B" }); writeFileSync(join(trou, "index.html"), index);
  assert.deepEqual(ecrireSeo(trou, { adresse: "https://exemple.fr", jour: "2027-01-04" }).absentes, ["sénateurs"]);
  assert.doesNotMatch(readFileSync(join(trou, "sitemap.xml"), "utf8"), /senateur/);
});

/* 25/12/2026 (porteur) : le manifeste et la charte de refus se lisent sans JavaScript, mot pour mot comme à l'écran. */
test("textes publics : huit principes, treize refus actés, un point de plus dit « à faire relire », le même texte dans docs/", async () => {
  const T = (await import("../scripts/textes.mjs")).default, { textePublic } = await import("../scripts/sans-js.mjs");
  const m = textePublic(T.manifeste), c = textePublic(T["charte-de-refus"]);
  assert.equal((m.match(/<h3>\d\. /g) || []).length, 8);
  assert.equal((c.match(/<h3>\d+\. /g) || []).length, 13); assert.equal((c.match(/Pourquoi ce refus/g) || []).length, 13);
  assert.match(c, /à faire relire par un juriste avant sa publication définitive/);
  const doc = f => readFileSync(new URL(`../../../../docs/${f}`, import.meta.url), "utf8");
  for (const { resume: r } of T["charte-de-refus"].sections[0].cartes) assert.ok(doc("charte-de-refus.md").includes(r.replace(/^Repère refuse /, "").replace(/\.$/, "")), r);
  /* 27/12/2026 (porteur) : trois phrases au plus par « Pourquoi ce refus ». */
  for (const x of [...T["charte-de-refus"].sections[0].cartes, ...T["neutralite-2027"].sections[1].cartes]) assert.ok((x.pourquoi.match(/[.?!](?=\s|$)/g) || []).length <= 3, x.titre);
  /* 26/12/2026 (porteur) : le journal public et docs/ disent les mêmes incidents ; aucun niveau d'accessibilité n'est affirmé sans audit. */
  const lignes = doc("journal-incidents.md").split("\n").filter(l => /^\| \d\d\/\d\d\/20\d\d \|/.test(l)), jours = T.incidents.sections.filter(s => /^\d/.test(s.titre));
  assert.equal(jours.length, lignes.length, "une entrée du journal manque d'un côté");
  assert.match(T.accessibilite.intro[0], /^État : non évalué\. .*n'affirme donc aucun niveau de conformité/);
  assert.match(T.correction.sections[0].numeros[0], /48 heures/); assert.match(doc("procedure-correction.md"), /48 heures/);
  assert.match(doc("convention-subvention-type.md"), /Aucun bailleur n'obtient de droit de regard sur le contenu, pas même l'État\./);
  assert.match(T.convention.intro.join(" "), /Aucune convention n'est signée[\s\S]*pas même l'État/);
  /* Une promesse que Repère ne tient pas encore se dit : tant que docs/ écrit « à désigner », la page aussi. */
  assert.equal(/À désigner par le porteur/.test(doc("regle-decision.md")), T.gouvernance.sections.some(s => /pas encore désigné/.test(s.titre)));
  /* 29/12/2026 : docs/kit-media.md et la page disent la même chose, phrase par phrase ; aucun champ laissé à compléter n'est publié. */
  const k = T["kit-media"], md = doc("kit-media.md");
  for (const x of [k.titre, ...k.intro, ...k.sections.flatMap(q => [q.titre, ...(q.puces || []), ...(q.paragraphes || []), ...(q.liens || []).map(l => l.texte)])]) assert.ok(md.includes(x), x);
  assert.doesNotMatch(JSON.stringify(k), /à compléter|TODO|XXX/i);
  /* Temporalité (29/12/2026) : « Citer Repère » donne un exemple complet (page, jour de consultation, producteur), et son
     adresse mène à un écran qui existe ; elle ne porte la commune qu'après « # », jamais envoyé au réseau (invariant 2). */
  const citer = k.sections.find(q => q.titre === "Citer Repère").paragraphes.join(" ");
  assert.match(citer, /Exemple : Repère, [^.]*https:\/\/repere-enq\.pages\.dev\/(\w[\w-]*)#[\w-]+, consulté le \d{1,2}(er)? \S+ 20\d\d\. Source du chiffre : /);
  /* 29/12/2026 (porteur, P7) : l'exemple prend la forme que donne « Copier le lien » (lienDeLaPage : « #melun », le département
     n'étant ajouté que pour un homonyme), mesurée dans le navigateur sur /finances. */
  assert.match(citer, /\/finances#melun, /);
  const ecranCite = citer.match(/pages\.dev\/(\w[\w-]*)#/)[1];
  assert.ok(existsSync(new URL(`../src/app/${ecranCite}.tsx`, import.meta.url)) || existsSync(new URL(`../src/app/(onglets)/${ecranCite}.tsx`, import.meta.url)), ecranCite);
  /* Licence (porteur, 29/12/2026) : la même phrase dans le kit, les mentions légales et « À propos ». Les données ne sont jamais relicenciées. */
  const licence = "Textes éditoriaux : CC BY-SA 4.0 (attribution + partage à l'identique). Données : leur licence d'origine, indiquée sur chaque source.";
  const ecran = f => readFileSync(new URL(`../src/app/${f}`, import.meta.url), "utf8");
  for (const [ou, x] of [["kit", JSON.stringify(k)], ["docs/kit", md], ["mentions", ecran("mentions-legales.tsx")], ["docs/mentions", doc("mentions-legales.md")], ["à propos", ecran("a-propos.tsx")]]) assert.ok(x.includes(licence), ou);
  for (const f of ["correction", "gouvernance"]) assert.match(JSON.stringify(T[f]), /l'éditeur/);
  assert.equal(T.manifeste.sections[0].cartes.length, 8);
  /* 27/12/2026 : chaque phrase du texte de référence est à l'écran, repliée ou non. */
  for (const s of T.manifeste.sections[0].cartes) { assert.ok(doc("MANIFESTE.md").includes(s.titre), s.titre); for (const p of [s.resume, ...(s.detail || [])]) assert.ok(doc("MANIFESTE.md").includes(p), p); }
});

/* 25/12/2026 (porteur) : le hub 2027 se lit sans JavaScript, avec les dates d'elections-dates.json, et ne nomme aucun candidat. */
test("hub 2027 : dates remplies, mention provisoire, liens officiels seulement, les six étapes", async () => {
  const { hub2027, datesDansTexte } = await import("../scripts/sans-js.mjs"), h = hub2027();
  assert.match(h, /5 mars 2027 : dernier jour[\s\S]*11 avril 2027 : premier tour[\s\S]*25 avril 2027 : second tour/);
  assert.match(h, /provisoires, à confirmer après publication du décret/); assert.doesNotMatch(h, /\{\w+\}/);
  for (const t of ["Qui élit le président", "la procuration", "Le Sénat", "Vie-publique.fr", "Qui peut voter", "Transports", "sixième vendredi"]) assert.ok(h.includes(t), t);
  for (const [, u] of h.matchAll(/href="https:\/\/([^/"]+)/g)) assert.match(u, /(\.gouv\.fr|conseil-constitutionnel\.fr|vie-publique\.fr|www\.elysee\.fr|^eur-lex\.europa\.eu)$/, u);
  assert.throws(() => datesDansTexte("{inconnue}"));
});
