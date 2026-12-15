/* SURVEILLANCE DES COLLECTES, SOURCE PAR SOURCE (porteur, 15/12/2026, phase 1.3 du V8).
 *
 * Ce que les gardes existantes ne voyaient pas : une SEULE source qui échoue chaque jour pendant que les autres
 * passent. La veille (outils/veille_collecte.mjs) regarde si la collecte vit ; l'alerte des étapes
 * (outils/alerte_collecte.mjs, data/etat_collecte.json) regarde les avertissements de la chaîne. Ici :
 * data/etat_collectes.json garde, pour chaque source de outils/collecte.py, sa dernière réussite, sa dernière
 * tentative et ses échecs consécutifs. (Les deux fichiers d'état sont distincts : « collecte » = les étapes,
 * « collectes » = les sources.)
 *
 * Retard :
 *   - cadence quotidienne : aucune réussite depuis plus de 48 h ;
 *   - cadence annuelle : plus de 400 jours ;
 *   - toute autre cadence (figée, à chaque scrutin) : jamais par l'âge, seulement deux échecs de suite ;
 *   - toute source jamais réussie : deux échecs de suite.
 * Un retard ouvre UNE issue GitHub (publierIssue, partagée avec les autres alertes), mise à jour sans bruit,
 * fermée au retour. Aucun service tiers, aucun secret neuf.
 *
 * Usage : node mono/scripts/verifier-collectes.mjs <etat_collectes.json> <journal_collecte.json> [--maintenant ISO] [--a-sec]
 *   --a-sec : écrit l'état et le diagnostic, ne touche à aucune issue. */
import fs from "node:fs";
import { fileURLToPath } from "node:url";

export const SEUILS_HEURES = { quotidienne: 48, annuelle: 400 * 24 };
export const TITRE = "[ALERTE] collecte : une source n'a pas été rafraîchie à temps";
const ECHECS_MAX = 2;

const heures = (de, a) => (Date.parse(a) - Date.parse(de)) / 3600e3;
const duree = h => (h >= 48 ? `${Math.floor(h / 24)} jours (${Math.round(h)} h)` : `${Math.round(h)} h`);

/* RÈGLE PURE. precedent : { sources: { [cle]: {...} } } ; journal : sortie de outils/collecte.py ; maintenant : ISO. */
export function calculerEtat(precedent, journal, maintenant) {
  const sources = JSON.parse(JSON.stringify((precedent && precedent.sources) || {}));
  for (const r of (journal && journal.sources) || []) {
    if (!r || !r.cle) continue;
    const a = sources[r.cle] || { derniere_reussite: null, echecs_consecutifs: 0, derniere_erreur: null };
    sources[r.cle] = {
      titre: r.titre || a.titre || r.cle,
      cadence: r.cadence || a.cadence || null,
      derniere_reussite: r.ok ? r.tentee_le : (a.derniere_reussite || null),
      derniere_tentative: r.tentee_le || a.derniere_tentative || null,
      echecs_consecutifs: r.ok ? 0 : (a.echecs_consecutifs || 0) + 1,
      derniere_erreur: r.ok ? null : (r.erreur || "échec sans message"),
    };
  }
  const retards = [];
  for (const [cle, s] of Object.entries(sources).sort(([a], [b]) => a.localeCompare(b))) {
    const seuil = SEUILS_HEURES[s.cadence];
    if (seuil && s.derniere_reussite) {
      const age = heures(s.derniere_reussite, maintenant);
      if (age > seuil) retards.push({ cle, titre: s.titre, pourquoi: `aucune réussite depuis ${duree(age)} (seuil : ${duree(seuil)})${s.derniere_erreur ? `, dernière erreur : ${s.derniere_erreur}` : ""}` });
    } else if ((s.echecs_consecutifs || 0) >= ECHECS_MAX) {
      retards.push({ cle, titre: s.titre, pourquoi: `${s.echecs_consecutifs} échecs de suite${s.derniere_reussite ? "" : ", jamais réussie"}${s.derniere_erreur ? `, dernière erreur : ${s.derniere_erreur}` : ""}` });
    }
  }
  return { etat: { v: 1, maj: maintenant, sources }, retards };
}

export function corps(retards, maintenant, urlRun) {
  return [
    `Relevé du ${maintenant}. Ces sources n'ont pas été rafraîchies à temps. La collecte peut rester verte : les autres sources passent, mais ces données vieillissent à l'écran (invariant 9 : elles doivent alors être dites « publication précédente » ou « impossible à vérifier »).`,
    "",
    ...retards.map(r => `- **${r.cle}** (${r.titre}) : ${r.pourquoi}`),
    "",
    `Dernier run : ${urlRun || "inconnu"}`,
    "",
    "Cette issue se ferme seule quand toutes les sources sont à jour. Outil : `mono/scripts/verifier-collectes.mjs`, état : `data/etat_collectes.json`.",
  ].join("\n");
}

async function main() {
  const args = process.argv.slice(2);
  const [fEtat, fJournal] = args.filter(a => !a.startsWith("--") && args[args.indexOf(a) - 1] !== "--maintenant");
  const iM = args.indexOf("--maintenant");
  const maintenant = iM >= 0 ? args[iM + 1] : new Date().toISOString().slice(0, 19) + "Z";
  const aSec = args.includes("--a-sec");
  const lire = f => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } };
  const journal = lire(fJournal);
  if (!journal) { console.error(`journal illisible : ${fJournal}`); process.exit(1); }
  const { etat, retards } = calculerEtat(lire(fEtat), journal, maintenant);
  fs.writeFileSync(fEtat, JSON.stringify(etat, null, 1) + "\n");
  const texte = corps(retards, maintenant, process.env.URL_RUN);
  console.log(retards.length ? texte : `Toutes les sources sont à jour (${Object.keys(etat.sources).length} suivies).`);
  if (aSec) { console.log(`\n(à sec : aucune issue touchée ; retards = ${retards.length})`); return; }
  const { publierIssue } = await import("../../outils/alerte_collecte.mjs");
  publierIssue({ titre: TITRE, texte, alerte: retards.length > 0, fermeture: `Toutes les sources sont à jour (relevé du ${maintenant}).`, resume: retards.map(r => r.cle).join(", ") });
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
