/* TAUX DE CHÔMAGE AU SENS DU RECENSEMENT (porteur, 09/12/2026, lot 2 de la V2).
 * Source : Insee, recensement de la population, republié sur data.gouv.fr (« Taux de chômage (au sens du recensement) »,
 * licence ODbL), ressources « commune » et « france ». Ce taux N'EST PAS celui du BIT (le taux officiel, enquête Emploi) :
 * l'écran le dit, et ne compare une commune qu'à la France AU SENS DU RECENSEMENT, la même année (ADR 0002).
 * Sortie : <sortie>/insee-idf.json { source, annee, france: { taux }, communes: { insee: taux } } pour les communes
 * d'Île-de-France seulement (un seul fichier, comme decoupage-idf.json ; aucune adresse ne dit la commune lue).
 * Le runner seul joint data.gouv.fr. Diagnostic : l'en-tête réel est écrit, et le script échoue sans rien écrire s'il ne
 * reconnaît pas ses colonnes. Usage : node scripts/collecte-insee.mjs <sortie> [decoupage-idf.json] */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { lireCsv } from "./deliberations/scdl.mjs";

export const RESSOURCES = {
  commune: "https://www.data.gouv.fr/api/1/datasets/r/b803ffbc-92cc-4f2f-b919-dcf4a44b21b9",
  france: "https://www.data.gouv.fr/api/1/datasets/r/4e045ea5-b50f-4dfa-bf40-25e90f8294fb",
};
export const PAGE = "https://www.data.gouv.fr/datasets/taux-de-chomage-au-sens-du-recensement";

/* Les colonnes, reconnues par leur nom (l'en-tête exact est vérifié par l'essai du runner). */
export function colonnes(entete) {
  const k = entete.map(x => String(x).toLowerCase());
  const trouve = motifs => k.find(c => motifs.some(m => m.test(c))) ?? null;
  return {
    code: trouve([/^geocode_commune$/, /^codgeo$/, /^code_?commune/, /^code_?insee/]),
    pays: trouve([/^geocode_country$/]),
    annee: trouve([/^annee$/, /^année$/, /^year$/, /^millesime/]),
    /* En-tête réel (essai du 09/12/2026) : valeur = taux, numerateur = chômeurs, denominateur = actifs. */
    taux: trouve([/^valeur$/, /^taux/]),
    chomeurs: trouve([/^numerateur$/, /^pop_chomeurs/]),
    actifs: trouve([/^denominateur$/, /^pop_actifs/]),
  };
}

const nombre = v => { const n = Number(String(v ?? "").replace(",", ".").trim()); return String(v ?? "").trim() !== "" && Number.isFinite(n) ? n : null; };
/* Le taux d'une ligne : la colonne publiée si elle existe, sinon le calcul de la source (chômeurs / actifs × 100). */
function tauxDe(l, c) {
  if (c.taux && nombre(l[c.taux]) !== null) return nombre(l[c.taux]);
  const ch = c.chomeurs ? nombre(l[c.chomeurs]) : null, ac = c.actifs ? nombre(l[c.actifs]) : null;
  return ch !== null && ac ? (ch / ac) * 100 : null;
}

export function extraire(texteCommunes, texteFrance, codesIdf) {
  const lc = lireCsv(texteCommunes), lf = lireCsv(texteFrance);
  if (!lc.length || !lf.length) throw new Error("fichier vide");
  const c = colonnes(Object.keys(lc[0])), cf = colonnes(Object.keys(lf[0]));
  if (!c.code || !c.annee || (!c.taux && !(c.chomeurs && c.actifs))) throw new Error("colonnes non reconnues (communes) : " + Object.keys(lc[0]).join(","));
  if (!cf.annee || (!cf.taux && !(cf.chomeurs && cf.actifs))) throw new Error("colonnes non reconnues (France) : " + Object.keys(lf[0]).join(","));
  const annee = String(Math.max(...lf.map(l => Number(l[cf.annee])).filter(Number.isFinite)));
  /* La France ENTIÈRE (FR_TOT, hors Mayotte), pas la métropole : le fichier donne les trois, l'écran dit laquelle. */
  const france = lf.find(l => String(l[cf.annee]) === annee && (!cf.pays || l[cf.pays] === "FR_TOT"));
  if (!france) throw new Error("ligne FR_TOT introuvable pour " + annee);
  const communes = {};
  for (const l of lc) {
    const code = String(l[c.code] || "").padStart(5, "0");
    if (String(l[c.annee]) !== annee || !codesIdf.has(code)) continue;
    const t = tauxDe(l, c);
    if (t !== null && t >= 0 && t <= 100) communes[code] = Math.round(t * 10) / 10;
  }
  const tf = tauxDe(france, cf);
  if (tf === null) throw new Error("taux de la France introuvable pour " + annee);
  return { annee, france: { taux: Math.round(tf * 10) / 10, territoire: "France entière (hors Mayotte)" }, communes };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const ici = path.dirname(fileURLToPath(import.meta.url));
  const sortie = process.argv[2] || ici;
  const codes = new Set(JSON.parse(fs.readFileSync(process.argv[3] || path.join(ici, "decoupage-idf.json"), "utf8")).communes.map(c => c.codeInsee));
  const lire = async u => { const r = await fetch(u, { redirect: "follow", signal: AbortSignal.timeout(120000) }); if (!r.ok) throw new Error(r.status + " " + u); return r.text(); };
  const [tc, tfr] = await Promise.all([lire(RESSOURCES.commune), lire(RESSOURCES.france)]);
  console.log("en-tête communes : " + tc.split(/\r?\n/, 1)[0]);
  console.log("en-tête France : " + tfr.split(/\r?\n/, 1)[0] + " | " + tfr.split(/\r?\n/).slice(1, 4).join(" | "));
  const r = extraire(tc, tfr, codes);
  const jour = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date());
  const n = Object.keys(r.communes).length;
  if (n < 1000) { console.error(`seulement ${n} communes d'Île-de-France sur ${codes.size} : rien n'est écrit`); process.exit(1); }
  fs.writeFileSync(path.join(sortie, "insee-idf.json"), JSON.stringify({ v: 1, maj: jour,
    source: { producteur: "Insee, recensement de la population (via data.gouv.fr)", url: PAGE, licence: "ODbL", portee: "taux de chômage des 15 ans ou plus AU SENS DU RECENSEMENT (différent du taux du BIT)" },
    ...r }));
  console.log(`chômage au sens du recensement, ${r.annee} : ${n} communes d'Île-de-France ; France ${r.france.taux} % ; Melun ${r.communes["77288"] ?? "?"} %`);
}
