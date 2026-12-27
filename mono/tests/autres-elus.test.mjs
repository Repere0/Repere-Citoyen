/* ÉLUS LOCAUX DU RELEVÉ — ÉTAPE 2 (02/12/2026, porteur : « nom + département ; si un canton ne peut pas être
 * rapproché avec certitude, on garde la version du 11 août pour ce département, et on note l'anomalie »).
 *
 * Le bloc figé ne connaît pas les codes officiels des cantons : RNE.ccan et RNE.depcan sont des index dans RNE.cn,
 * une liste de noms. Le rapprochement se fait donc par département et par NOM de canton normalisé. Valeurs
 * factices : le conteneur ne joint pas data.gouv.fr. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { normCanton, dateIso, conseilDepartementalReleve, conseilRegionalReleve, intercoReleve, cantonsAJour } from "../scripts/extract-html.js";
import { accorderFonction, accordElu, delegationIntercommunalite, fonctionDepute } from "../packages/core/src/index.js";

const CN = ["Melun", "Fontainebleau", "Savigny-le-Temple", "Mitry-Mory"];
const p = (nom, fonction, canton_nom, debut = "01/07/2021") => ({ nom, fonction, debut, canton: "99", canton_nom });

test("cantons : la normalisation ignore accents, casse, tirets et apostrophes, rien d'autre", () => {
  assert.equal(normCanton("Savigny-le-Temple"), normCanton("SAVIGNY LE TEMPLE"));
  assert.equal(normCanton("Plateau d’Hauteville"), normCanton("Plateau d'Hauteville"));
  assert.equal(normCanton("Châtillon"), normCanton("Chatillon"));
  assert.notEqual(normCanton("Bourg-en-Bresse-1"), normCanton("Bourg-en-Bresse-2"), "deux cantons numérotés restent distincts");
});

test("dates : JJ/MM/AAAA et AAAA-MM-JJ deviennent AAAA-MM-JJ, comme le bloc ; le reste vaut null", () => {
  assert.equal(dateIso("01/07/2021"), "2021-07-01");
  assert.equal(dateIso("2021-07-01"), "2021-07-01");
  assert.equal(dateIso("2021-07-01T00:00:00"), "2021-07-01");
  assert.equal(dateIso("juillet 2021"), null);
  assert.equal(dateIso(""), null);
});

test("département : tous les cantons retrouvés -> le conseil du relevé, cantons en index du bloc, rangé par fonction", () => {
  const r = conseilDepartementalReleve(CN, [0, 0, 1, 1], [
    p("Anne A", "Conseiller départemental", "MELUN"), p("Paul P", "Président du conseil départemental", "Fontainebleau"),
    p("Léa L", "1er vice-président", "melun"), p("Jean J", "Conseiller départemental", "FONTAINEBLEAU")]);
  assert.equal(r.garde, undefined);
  assert.deepEqual(r.conseil.map(x => [x.nom, x.canton]), [["Paul P", 1], ["Léa L", 0], ["Anne A", 0], ["Jean J", 1]]);
  assert.equal(r.conseil[0].debut, "2021-07-01");
});

test("département : un seul canton du relevé introuvable -> version figée gardée, anomalie nommée", () => {
  const r = conseilDepartementalReleve(CN, [0, 1], [p("Anne A", "", "Melun"), p("Paul P", "", "Fontainebleau-Nord")]);
  assert.equal(r.conseil, undefined);
  assert.match(r.garde, /1 canton\(s\) du relevé non retrouvé\(s\) \(Fontainebleau-Nord\)/);
});

test("département : un canton du bloc sans aucun élu dans le relevé -> version figée gardée", () => {
  const r = conseilDepartementalReleve(CN, [0, 1, 2], [p("Anne A", "", "Melun"), p("Paul P", "", "Fontainebleau")]);
  assert.equal(r.conseil, undefined);
  assert.match(r.garde, /1 canton\(s\) sans élu dans le relevé \(Savigny-le-Temple\)/);
});

test("département : deux cantons du bloc au même nom normalisé -> pas de certitude, version figée gardée", () => {
  const r = conseilDepartementalReleve(["Melun", "MELUN"], [0, 1], [p("Anne A", "", "Melun")]);
  assert.equal(r.conseil, undefined);
  assert.match(r.garde, /non retrouvé/);
});

test("département : absent du relevé, ou sans cantons dans le bloc -> version figée gardée", () => {
  assert.match(conseilDepartementalReleve(CN, [0], null).garde, /absent du relevé/);
  assert.match(conseilDepartementalReleve(CN, [], [p("A", "", "Melun")]).garde, /aucun canton/);
});

test("région : le relevé remplace le bloc ; maigre (moins de la moitié) -> version figée gardée", () => {
  const bloc = new Array(10).fill(0);
  const elus = [{ nom: "Paul P", fonction: "Conseiller régional", debut: "" }, { nom: "Léa L", fonction: "Président du conseil régional", debut: "01/07/2021" }];
  assert.match(conseilRegionalReleve(bloc, elus).garde, /maigre/);
  const r = conseilRegionalReleve([0], elus);
  assert.deepEqual(r.elus.map(x => x.nom), ["Léa L", "Paul P"]);
  assert.equal(r.elus[1].debut, null, "une date vide n'est pas inventée");
  assert.match(conseilRegionalReleve([0], []).garde, /absent du relevé/);
});

test("intercommunalité : les délégués de la commune ; une commune sous deux intercommunalités -> null (version figée)", () => {
  const r = intercoReleve({ epci: "CA ESSAI", delegues: [{ nom: "Jean J", fonction: "", debut: "" }, { nom: "Anne A", fonction: "Président", debut: "15/07/2020" }] });
  assert.deepEqual(r, { nom: "CA ESSAI", delegues: [{ nom: "Anne A", fonction: "Président(e)", debut: "2020-07-15" }, { nom: "Jean J", fonction: "Conseiller(ère) communautaire", debut: null }] });
  assert.equal(intercoReleve({ epci: "CA", delegues: [{ nom: "A" }], multiple: ["CA", "EPT"] }), null);
  assert.equal(intercoReleve({ epci: "CA", delegues: [] }), null);
  assert.equal(intercoReleve(undefined), null);
});

test("canton renommé par décret (Évry, 2021-213) : retrouvé dans le relevé ; un nom voisin ne l'est pas", () => {
  const cn = ["Massy", "Évry"], releve = [p("Anne A", "", "Massy"), p("Paul P", "", "Evry-Courcouronnes")];
  assert.match(conseilDepartementalReleve(cn, [0, 1], releve).garde, /Evry-Courcouronnes/, "sans le décret : département gardé");
  const r = conseilDepartementalReleve(cantonsAJour(cn), [0, 1], releve);
  assert.equal(r.garde, undefined);
  assert.deepEqual(r.conseil.map(x => x.canton), [0, 1]);
  assert.deepEqual(cantonsAJour(["Évry", "Évry-Nord", "Massy"]), ["Évry-Courcouronnes", "Évry-Nord", "Massy"]);
});

/* 27/12/2026 (porteur, ADR 0046) : la fonction s'accorde d'après la source ; le « Code sexe » n'est jamais publié. */
test("la fonction s'accorde, le rang s'écrit « 2e », et le sexe ne sort pas", () => {
  const e = intercoReleve({ epci: "CA ESSAI", delegues: [{ nom: "Jean M", fonction: "", debut: "", sexe: "M" }, { nom: "Anne D", fonction: "2eme Vice-président du conseil communautaire", debut: "", sexe: "F" }, { nom: "X Y", fonction: "Président du conseil communautaire", debut: "" }] });
  assert.deepEqual(e.delegues.map(x => x.fonction), ["Président(e) du conseil communautaire", "2e Vice-présidente du conseil communautaire", "Conseiller communautaire"], "présidence d'abord ; sans fonction publiée, un membre du conseil");
  assert.ok(!JSON.stringify(e).includes("sexe"));
  const r = conseilRegionalReleve([], [{ nom: "Valérie P", fonction: "Président du conseil régional", debut: "", sexe: "F" }, { nom: "Paul Q", fonction: "1er Vice-président du conseil régional", debut: "", sexe: "M" }, { nom: "Léa R", fonction: "1er Vice-président du conseil régional", debut: "", sexe: "F" }, { nom: "Zoé S", fonction: "", debut: "", sexe: "F" }]);
  assert.deepEqual(r.elus.map(x => x.fonction), ["Présidente du conseil régional", "1er Vice-président du conseil régional", "1re Vice-présidente du conseil régional", "Conseillère régionale"]);
});
test("accorderFonction : « Maire » ne change pas, une forme déjà accordée non plus ; sans sexe publié, « (e) »", () => {
  for (const [f, s, a] of [["Maire", "F", "Maire"], ["Maire d'arrondissement", "F", "Maire d'arrondissement"], ["Présidente du conseil régional", "F", "Présidente du conseil régional"], ["Conseiller départemental", "F", "Conseillère départementale"],
    ["Conseiller départemental", null, "Conseiller(ère) départemental(e)"], ["12ème Vice-président du conseil départemental", "M", "12e Vice-président du conseil départemental"], ["", "F", ""], ["Vice-président délégué du conseil départemental", "F", "Vice-présidente déléguée du conseil départemental"], ["Membre de l'assemblée", "F", "Membre de l'assemblée"]])
    assert.equal(accorderFonction(f, s), a);
  assert.equal(fonctionDepute({ prenom: "A" }), "Député(e)"); assert.equal(fonctionDepute({ fonction: "Députée" }), "Députée");
  assert.deepEqual(["Députée", "Député", "Député(e)"].map(accordElu), ["Élue", "Élu", "Élu(e)"]);
});
/* Trouvé en relisant #319 : « Conseiller(ère) communautaire » n'était pas reconnu, toute la liste se serait dépliée. */
test("les conseillers communautaires se replient, quelle que soit la forme de leur fonction", () => {
  const l = [["Présidente du conseil communautaire", "P"], ...["Conseiller", "Conseillère", "Conseiller(ère)"].flatMap(c => [1, 2, 3].map(i => [`${c} communautaire`, c + i]))].map(([fonction, nom]) => ({ nom, fonction }));
  assert.deepEqual(delegationIntercommunalite(l).visibles.map(x => x.nom), ["P"]);
});
/* CodeQL sur #319 : l'expression des rangs ralentissait sur une longue suite d'espaces. */
test("accorderFonction reste rapide sur une chaîne d'espaces", () => {
  const t = performance.now(); accorderFonction("0e" + " ".repeat(100000) + "\nx\ny", "F");
  assert.ok(performance.now() - t < 500);
});
