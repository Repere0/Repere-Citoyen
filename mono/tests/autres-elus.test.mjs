/* ÉLUS LOCAUX DU RELEVÉ — ÉTAPE 2 (02/12/2026, porteur : « nom + département ; si un canton ne peut pas être
 * rapproché avec certitude, on garde la version du 11 août pour ce département, et on note l'anomalie »).
 *
 * Le bloc figé ne connaît pas les codes officiels des cantons : RNE.ccan et RNE.depcan sont des index dans RNE.cn,
 * une liste de noms. Le rapprochement se fait donc par département et par NOM de canton normalisé. Valeurs
 * factices : le conteneur ne joint pas data.gouv.fr. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { normCanton, dateIso, conseilDepartementalReleve, conseilRegionalReleve, intercoReleve, cantonsAJour } from "../scripts/extract-html.js";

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
  assert.deepEqual(r, { nom: "CA ESSAI", delegues: [{ nom: "Anne A", fonction: "Président", debut: "2020-07-15" }, { nom: "Jean J", fonction: "", debut: null }] });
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
