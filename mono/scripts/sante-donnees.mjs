/* SANTÉ DES DONNÉES (02/12/2026, chantier 4 du porteur : « améliorer la collecte sans mentir sur la date »).
 *
 * Un tableau, source par source, qui sépare TROIS dates qu'on confond facilement :
 *   - la date de la SOURCE (ce que le producteur publie : `maj` de l'index) ;
 *   - la date du RELEVÉ par Repère (`releve_le`, ou l'exécution de la collecte) ;
 *   - pour un fil de faits, la date du FAIT LE PLUS RÉCENT (un fichier republié chaque jour peut ne porter que des faits
 *     anciens : sa date de publication ne dit pas que son contenu est frais).
 * Et si la source est COLLECTÉE chaque jour (présente dans data/journal_collecte.json) ou non.
 * Aucune date n'est déduite d'une autre : une date absente s'écrit « non publiée ». Fonction pure, testée
 * (tests/sante-donnees.test.mjs) ; la ligne de commande écrit le tableau en Markdown.
 * Usage : node scripts/sante-donnees.mjs [AAAA-MM-JJ] */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/* Clé de l'index → clé du journal de collecte (data/journal_collecte.json). Une clé absente : non collectée. */
export const COLLECTE = { deputes: "organes_an", scrutins: "scrutins_an", questionsGouvernement: "questions_gouvernement", circonscriptions: "circos_min" };
/* Au-delà de ce nombre de jours, une source NON collectée est signalée « ancienne » (seuil d'alerte, pas une règle produit). */
export const SEUIL_ANCIENNE = 60;
/* Une source que son producteur ne publie qu'une fois l'an (les comptes des collectivités, OFGL) n'est pas « ancienne »
   parce qu'elle a plus de 60 jours : on dit son rythme. */
export const ANNUELLES = new Set(["comptes"]);

const jours = (de, a) => (de && a ? Math.round((Date.parse(a) - Date.parse(de)) / 864e5) : null);

export function etatDesSources({ index, journal, evenements, aujourdhui }) {
  const collectees = new Map(((journal && journal.sources) || []).map(s => [s.cle, s]));
  const execute = journal && journal.execute_le ? String(journal.execute_le).slice(0, 10) : null;
  const lignes = [];
  for (const [cle, s] of Object.entries((index && index.sources) || {})) {
    if (!s || Array.isArray(s) || typeof s !== "object") continue;
    const cleJournal = COLLECTE[cle];
    const j = cleJournal ? collectees.get(cleJournal) : null;
    const source = s.maj || null;
    const releve = s.releve_le || (j && j.ok ? execute : null);
    const ligne = { cle, producteur: s.producteur || "non publié", source, releve, collectee: !!(j && j.ok), age: jours(source || releve, aujourdhui) };
    if (cle === "evenements" && evenements && Array.isArray(evenements.r)) {
      const dates = evenements.r.map(f => f.d).filter(Boolean).sort();
      ligne.faitRecent = dates.length ? dates[dates.length - 1] : null;
      ligne.age = jours(ligne.faitRecent, aujourdhui);
    }
    ligne.etat = ligne.collectee ? "collectée chaque jour"
      : ANNUELLES.has(cle) ? "publication annuelle du producteur"
      : ligne.age !== null && ligne.age > SEUIL_ANCIENNE ? `ancienne (plus de ${SEUIL_ANCIENNE} jours)`
      : source || releve ? "non collectée chaque jour" : "date non publiée";
    lignes.push(ligne);
    /* Les MAIRES (et le nombre d'adjoints) sont relevés chaque jour par outils/rne.py, hors du journal de collecte :
       l'index porte alors leur date propre (maires_maj, maires_releves_le). Le reste des élus garde la date du bloc. */
    if (cle === "elus" && s.maires_maj) {
      lignes.push({ cle: "elus (maires et adjoints)", producteur: ligne.producteur, source: s.maires_maj, releve: s.maires_releves_le || null,
        collectee: true, age: jours(s.maires_maj, aujourdhui), etat: "collectée chaque jour (outils/rne.py)" });
      ligne.cle = "elus (autres que les maires)";
    }
    /* 02/12/2026 (RNE, étape 2) : intercommunalités, conseils départementaux et régionaux relevés chaque nuit par
       outils/rne_elus.py. La version figée ne sert plus que de repli ; un repli est une ANOMALIE, dite avec sa raison. */
    const L = cle === "elus" ? s.locaux : null;
    if (L && (L.intercos_maj || L.departements_maj || L.regions_maj)) {
      const maj = [L.intercos_maj, L.departements_maj, L.regions_maj].filter(Boolean).sort()[0];
      const gardes = Object.entries(L.departements_gardes || {}).map(([d, g]) => `${g && g.nom ? `${g.nom} (${d})` : d} : ${(g && g.raison) || "raison non publiée"}`);
      if (L.departements_gardes_ailleurs) gardes.push(`${L.departements_gardes_ailleurs} autre(s) département(s) hors bêta`);
      for (const [r, raison] of Object.entries(L.regions_gardees || {})) gardes.push(`région ${r} : ${raison}`);
      lignes.push({ cle: "elus (intercommunalités, départements, régions)", producteur: ligne.producteur, source: maj, releve: L.releve_le || null,
        collectee: true, age: jours(maj, aujourdhui),
        etat: "collectée chaque jour (outils/rne_elus.py)" + (gardes.length ? ` ; anomalie : version du ${s.maj} gardée pour ${gardes.join(" ; ")}` : "") });
      ligne.cle = "elus (version figée, repli)";
    }
  }
  return lignes;
}

/* LES FAMILLES PUBLIÉES À PART (23/12/2026, mandat P5) : elles ne sont pas dans index.sources, donc le tableau les ignorait.
   On lit le fichier SERVI : ce qui n'est pas écrit dedans se dit, rien n'est deviné. `seuil` : jours avant « ancienne ». */
export const FAMILLES = [
  { cle: "agenda de l'Assemblée", fichier: "agenda-an.json", seuil: 3 },
  { cle: "agenda du Sénat", fichier: "calendrier-senat.json", seuil: 3 },
  { cle: "sénateurs", fichier: "senateurs.json", seuil: 3 },
  { cle: "travaux du Sénat", fichier: "senat/travaux/index.json", seuil: 3 },
  { cle: "questions écrites", fichier: "questions-ecrites-index.json", seuil: 3 },
  { cle: "questions au Gouvernement", fichier: "questions-gouvernement-index.json", seuil: 3 },
  { cle: "délibérations", fichier: "deliberations/meta.json", seuil: 3 },
  { cle: "photos des élus", fichier: "photos-elus/77.json", seuil: 45 },
  { cle: "démarches de l'État", fichier: "demarches-etat.json", seuil: 3 },
  { cle: "sites de l'État", fichier: "sites-etat.json", seuil: 3 },
];
/* Date ISO, ou date d'en-tête HTTP (« Wed, 23 Dec 2026 05:12:00 GMT », écrite par le Sénat) ; autre chose : dite illisible. */
const jourLu = d => {
  if (!d) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(String(d))) return String(d).slice(0, 10);
  const t = new Date(d);
  return Number.isNaN(+t) ? "illisible" : t.toISOString().slice(0, 10);
};
export function etatDesFamilles({ lire, aujourdhui }) {
  return FAMILLES.map(({ cle, fichier, seuil }) => {
    let o = null, erreur = null;
    try { o = lire(fichier); } catch (e) { erreur = e.code === "ENOENT" ? "absente de cette publication" : `illisible (${e.message})`; }
    if (!o) return { cle, producteur: "non publié", source: null, releve: null, age: null, etat: `anomalie : ${erreur || "vide"}` };
    const s = [].concat(o.source || Object.values(o.sources || {})).find(x => x && typeof x === "object") || {};
    const source = s.maj || s.modifie || null, releve = s.releve_le || o.releve_le || o.genere_le || (o.maj && !s.maj ? o.maj : null) || null;
    const manque = [!s.producteur && "producteur", !s.licence && "licence", (!releve || jourLu(releve) === "illisible") && "date du relevé"].filter(Boolean);
    const age = jourLu(releve) === "illisible" ? null : jours(jourLu(releve), aujourdhui);
    const etat = age !== null && age > seuil ? `ancienne : relevé vieux de ${age} jours, toujours servie` : "servie";
    return { cle, producteur: s.producteur || "non publié", source: jourLu(source), releve: jourLu(releve), age, etat: manque.length ? `${etat} ; non écrit dans le fichier : ${manque.join(", ")}` : etat };
  });
}

export function tableau(lignes, aujourdhui) {
  const d = x => x || "non publiée";
  const t = [`# Santé des données de Repère (${aujourdhui})`, "",
    "| Source | Date de la source | Relevé par Repère | Fait le plus récent | Âge (jours) | État |", "|---|---|---|---|---|---|"];
  for (const l of lignes) t.push(`| ${l.cle} | ${d(l.source)} | ${d(l.releve)} | ${l.faitRecent === undefined ? "—" : d(l.faitRecent)} | ${l.age === null ? "?" : l.age} | ${l.etat} |`);
  t.push("", "La date de la source est celle du producteur ; la date du relevé est celle où Repère a lu le fichier. L'une ne remplace jamais l'autre.");
  return t.join("\n");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const ici = dirname(fileURLToPath(import.meta.url));
  const lire = p => JSON.parse(readFileSync(join(ici, "..", "..", p), "utf8"));
  const aujourdhui = process.argv[2] || new Date().toISOString().slice(0, 10);
  const lignes = [...etatDesSources({ index: lire("mono/data/index.json"), journal: lire("data/journal_collecte.json"), evenements: lire("mono/data/evenements.json"), aujourdhui }),
    ...etatDesFamilles({ lire: f => lire(`mono/data/${f}`), aujourdhui })];
  console.log(tableau(lignes, aujourdhui));
}
