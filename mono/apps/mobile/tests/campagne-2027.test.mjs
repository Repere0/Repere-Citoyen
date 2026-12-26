/* Candidatures déclarées (ADR 0038), présidentielles depuis 1965, dernière visite (ADR 0037). Porteur, 25/12/2026. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { faitsDuTour, parAnnee } from "../../../packages/core/src/presidentielles-passees.js";
import { valideProfil } from "../../../packages/core/src/profil.js";
import { nouveautes } from "../../../packages/core/src/alertes.js";
const lire = f => JSON.parse(readFileSync(new URL(`../src/lib/${f}`, import.meta.url), "utf8"));
const JOUR = /^20\d\d-\d\d-\d\d$/;

test("candidatures déclarées : la même forme pour chaque ligne, une source datée, aucun champ de plus", () => {
  const { declares, retraits, relueLe } = lire("candidats-declares.json");
  assert.match(relueLe, JOUR); assert.ok(declares.length >= 20);
  for (const c of declares) {
    const qui = `${c.prenom} ${c.nom}`;
    assert.deepEqual(Object.keys(c), ["prenom", "nom", "etiquette", "date", "condition", "source", ...(c.autres ? ["autres"] : [])], qui);
    /* 25/12/2026 (porteur) : un nom que LCP dit « potentiel » n'entre qu'avec deux autres médias distincts. */
    if (c.autres) { assert.ok(new Set(c.autres.map(s => s.nom)).size >= 2, qui); assert.ok(!c.autres.some(s => /LCP/.test(s.nom)), qui); }
    assert.equal(typeof c.condition, "boolean", qui); assert.ok(c.etiquette === null || c.etiquette.length > 1, qui);
    assert.ok(c.date === null || (JOUR.test(c.date) && c.date <= relueLe && c.source.date >= c.date), `${qui} : la source est du jour de la déclaration ou après`);
  }
  for (const r of retraits) { assert.deepEqual(Object.keys(r), ["prenom", "nom", "date", "source"], r.nom); assert.match(r.date, JOUR); }
  for (const { nom, s } of [...declares, ...retraits].flatMap(c => [c.source, ...(c.autres || [])].map(s => ({ nom: c.nom, s })))) { assert.deepEqual(Object.keys(s), ["nom", "url", "date"], nom); assert.match(s.url, /^https:\/\//, nom); assert.match(s.date, JOUR, nom); }
  const noms = [...declares, ...retraits].map(c => c.prenom + c.nom); assert.equal(new Set(noms).size, noms.length, "personne n'est à la fois déclaré et retiré, ni en double");
});

test("présidentielles depuis 1965 : onze élections, vingt-deux tours, chaque chiffre avec sa décision", () => {
  const { tours } = lire("presidentielles-passees.json"), a = parAnnee(tours);
  assert.deepEqual(a.map(x => x.annee), [2022, 2017, 2012, 2007, 2002, 1995, 1988, 1981, 1974, 1969, 1965]);
  assert.ok(a.every(x => x.tours.map(t => t.tour).join() === "1,2")); assert.equal(new Set(tours.map(t => t.url)).size, 22);
  for (const t of tours) {
    const q = `${t.annee}, tour ${t.tour}`;
    assert.ok(t.inscrits > t.votants && t.votants > t.exprimes && t.exprimes > t.inscrits / 2, q);
    assert.ok(t.blancs === null || t.blancs <= t.votants - t.exprimes, q); assert.equal(t.blancs !== null, t.annee >= 2017, q);
    assert.match(t.url, new RegExp(`^https://www\\.conseil-constitutionnel\\.fr/decision/${t.annee}/`), q); assert.ok(t.rendueLe.startsWith(String(t.annee)), q);
  }
  /* Relu à la main dans la décision 2002-111 PDR. */
  const f = faitsDuTour(a.find(x => x.annee === 2002).tours[1]).join(" ").replace(/\s/g, " ");
  assert.match(f, /Participation : 79,7 %\. Abstention : 20,3 %\. 41 191 169 inscrits, 32 832 295 votants\. 31 062 988 suffrages exprimés ; 1 769 307 blancs et nuls\./);
});

test("dernière visite : un jour, seulement avec un sujet choisi ; illisible ou futur ignoré", () => {
  const v = "2026-12-20";
  assert.equal(valideProfil({ alertes: ["votes"], vuLe: v }).vuLe, v);
  for (const p of [{ alertes: [], vuLe: v }, { vuLe: v }, { alertes: ["votes"], vuLe: "2026-12-20T10:00" }, { alertes: ["votes"], vuLe: "2026-02-31" }, { alertes: ["votes"] }]) assert.equal(valideProfil(p).vuLe, null, JSON.stringify(p));
  const s = d => ({ n: d, d, t: "vote" }), scrutins = [s("2026-12-10"), s("2026-12-15"), s("2026-12-24")], n = depuis => nouveautes({ sujets: ["votes"], aujourdhui: "2026-12-25", scrutins, depuis }).map(x => x.d);
  assert.deepEqual(n("2026-12-15"), ["2026-12-24", "2026-12-15"], "le jour de la visite compte : un fait du jour a pu être publié après elle");
  assert.deepEqual(n("2026-12-23"), ["2026-12-24"]);
  for (const d of [null, "2027-01-01", "hier"]) assert.deepEqual(n(d), ["2026-12-24"], String(d));
});

/* 25/12/2026 (porteur) : « interdit : bouton partager dans l'interface, carte de partage dessinée pour circuler, bouton Tweeter le vote de X ». */
test("aucun écran d'un élu, d'un groupe, d'un vote ou d'un candidat ne propose de partager", () => {
  const ECRANS = ["app/elu.tsx", "app/senateur.tsx", "app/annuaire-fiche.tsx", "app/vote.tsx", "app/groupe.tsx", "app/scrutins.tsx", "app/candidats.tsx", "app/elus.tsx", "ui/votes-depute.tsx", "ui/questions-depute.tsx", "ui/candidats-declares.tsx", "ui/senat-travaux.tsx"];
  const fautes = ECRANS.filter(f => /Share\.share|PartagerCarte|BoutonPartager|Partag(e|er)Texte|usePartageStory|navigator\.share|(twitter|x)\.com\/intent|wa\.me/.test(readFileSync(new URL("../src/" + f, import.meta.url), "utf8")));
  assert.deepEqual(fautes, []);
});

/* 25/12/2026 (porteur) : « le citoyen peut copier l'URL et composer son propre texte, mais Repère ne prépare jamais de texte pré-écrit ». */
const SOURCES = readdirSync(new URL("../src", import.meta.url), { recursive: true }).filter(f => /\.tsx?$/.test(f)).map(f => [f, readFileSync(new URL("../src/" + f, import.meta.url), "utf8")]);
const sansNotes = t => t.replace(/\/\*[\s\S]*?\*\//g, "");
test("aucun texte pré-écrit dans toute l'application : ni citation, ni tweet, ni phrase prête à coller", () => {
  const LIBELLE = /(Copier|Partager|Tweeter) (la |le |ce |cette |un )?(citation|texte|phrase|message|tweet|vote|fiche)|(citation|tweet|message|texte) prêt|Tweeter/i;
  assert.deepEqual(SOURCES.filter(([, t]) => LIBELLE.test(sansNotes(t))).map(([f]) => f), [], "libellé");
  /* Le partage et la copie n'ont que ces deux portes, et elles ne connaissent que l'adresse de la page. */
  const portes = SOURCES.filter(([, t]) => /Share\.share|\bshare\(\{|clipboard/.test(sansNotes(t))).map(([f]) => f).sort();
  assert.deepEqual(portes, ["ui/partage/partager-texte.tsx", "ui/partage/partager.ts"]);
  assert.deepEqual(SOURCES.filter(([, t]) => /partager(Chaine)?\(\{[^}]*(texte|message)/.test(sansNotes(t))).map(([f]) => f), [], "partager ne reçoit aucun texte");
});
test("« Copier le lien » reste au bas de chaque page, et sur le vote, le groupe, les élus et le Parlement", () => {
  const lu = f => SOURCES.find(([x]) => x === f)[1];
  assert.match(lu("ui/page.tsx"), /<PiedDePage/);
  for (const f of ["ui/pied-de-page.tsx", "app/vote.tsx", "app/groupe.tsx", "app/elus.tsx", "app/scrutins.tsx"]) assert.match(lu(f), /<BoutonCopierLien/, f);
  assert.match(lu("ui/partage/partager-texte.tsx"), /copier\(lienDeLaPage\(/);
});
/* 26/12/2026 (porteur) : « aucun flux éditorialisé (sélection manuelle) ». Le fichier evenements.json ne sert plus qu'à joindre une explication relue au
   scrutin que le lecteur a sous les yeux ; aucune liste, aucun rappel, aucune carte n'en part. */
test("aucun fil d'actualité choisi à la main", async () => {
  const code = SOURCES.map(([f, t]) => [f, sansNotes(t)]);
  assert.deepEqual(code.filter(([, t]) => /chargerEvenements|ActusHebdo|evenements\.json/.test(t)).map(([f]) => f), ["ui/votes-depute.tsx"], "un seul lecteur : l'explication d'un scrutin");
  assert.deepEqual(code.filter(([, t]) => /["'`]\/actus/.test(t)).map(([f]) => f), [], "aucun lien vers l'ancienne page");
  assert.match(code.find(([f]) => f === "app/actus.tsx")[1], /return <Redirect href="\/scrutins" \/>;/);
  const client = readFileSync(new URL("../../../packages/data-utils/src/client.js", import.meta.url), "utf8"); assert.doesNotMatch(client, /actus-hebdo/);
  const { briefingHebdo } = await import("../../../packages/core/src/briefing.js"), fil = [{ id: "x", d: "2026-12-26", t: "Le budget est voté" }];
  assert.deepEqual(briefingHebdo({ aujourdhui: "2026-12-26", evenements: fil }).elements, []);
  assert.deepEqual(nouveautes({ sujets: ["votes", "budgets", "actus"], aujourdhui: "2026-12-26", evenements: fil }), []);
});
