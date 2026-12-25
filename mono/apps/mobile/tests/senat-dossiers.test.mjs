/* DOSSIERS DU SÉNAT (porteur, 25/12/2026) : les documents d'un même rapport sous une seule carte, sans rien rapprocher d'autre.
 * Les titres et adresses sont ceux publiés par le Sénat, relevés le 25/12/2026. */
import test from "node:test";
import assert from "node:assert/strict";
const { estDossier, faitsRecents, organismeLisible, parNature, regrouper } = await import("../src/lib/senat-travaux.ts");
const e = (num, titre, date = "2026-09-07", cat = "enquetes") => ({ cat, date, titre, organisme: "CE Universités", url: `https://www.senat.fr/notice-rapport/2025/r25-${num}-notice.html` });

test("deux documents du même rapport : une carte, le rapport d'abord", () => {
  const l = regrouper([e("943-2", "Universités : assumer l'excellence - Comptes rendus"), e("943-1", "Universités : assumer l'excellence - Rapport et annexes")]);
  assert.equal(l.length, 1); assert.ok(estDossier(l[0]));
  assert.equal(l[0].titre, "Universités : assumer l'excellence");
  assert.deepEqual(l[0].docs.map(d => d.nature), ["Rapport et annexes", "Comptes rendus"]);
});
test("deux documents du même nom se distinguent, sans numéro de tome inventé", () => {
  const t = "Quand la guerre des prix affaiblit l'agriculture et l'industrie : vers un partage plus équitable de la valeur - ";
  const [d] = regrouper([e("632-3", t + "Comptes rendus"), e("632-1", t + "Rapport"), e("632-2", t + "Comptes rendus")]);
  assert.deepEqual(d.docs.map(x => x.nature), ["Rapport", "Comptes rendus, document 1", "Comptes rendus, document 2"]);
  assert.match(d.docs[1].e.url, /632-2/);
});
test("un titre fait de milliers d'espaces ne ralentit pas la lecture", () => {
  const debut = performance.now();
  regrouper([e("1-1", "a" + " ".repeat(60000) + "b")]);
  assert.ok(performance.now() - debut < 200);
});
test("le reste n'est jamais rapproché, et rien ne se perd", () => {
  const seul = { ...e("834", "Libre administration des collectivités : une urgence démocratique et écologique") };
  const orphelin = e("757-1", "Ces dizaines de milliards qui gangrènent la société - Rapport");
  const autre = e("757-2", "Un autre titre - Comptes rendus");
  const texte = { ...e("33-1", "Un texte - Rapport"), cat: "textes" };
  const es = [seul, orphelin, autre, texte];
  assert.deepEqual(regrouper(es), es);
});
test("les faits récents : cinq au plus, tous types mêlés, jamais un document à venir", () => {
  const es = [e("1-1", "A - Rapport", "2027-01-05"), ...Array.from({ length: 8 }, (_, i) => ({ cat: i % 2 ? "textes" : "questions", date: `2026-12-0${i + 1}`, titre: `T${i}`, url: "x" }))];
  const r = faitsRecents(es, "2026-12-25");
  assert.deepEqual(r.map(x => x.date), ["2026-12-08", "2026-12-07", "2026-12-06", "2026-12-05", "2026-12-04"]);
});
test("les responsabilités : la commission permanente d'abord, les missions ensemble, le nom de la commission d'enquête en entier", () => {
  const g = parNature([{ organisme: "Délégation aux outre-mer", type: "Délégation" }, { organisme: "Mission d'évaluation", type: "Mission d'évaluation et de contrôle de la sécurité sociale" },
    { organisme: "commission des affaires sociales", type: "Commission permanente" }, { organisme: "Délégation aux droits des femmes", type: "Délégation" }]);
  assert.deepEqual(g.map(x => x.nature), ["Commission permanente", "Délégations", "Mission"]);
  assert.deepEqual(g[1].organismes.map(a => a.organisme), ["Délégation aux droits des femmes", "Délégation aux outre-mer"]);
  assert.equal(organismeLisible("CE Universités"), "Commission d'enquête : Universités");
});
