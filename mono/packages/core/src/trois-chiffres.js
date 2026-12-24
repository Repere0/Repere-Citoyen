/* « MA COMMUNE » SUR ORDINATEUR : TROIS CHIFFRES, UNE TENDANCE (porteur, 24/12/2026). Dépenses, investissement et dette par habitant,
 * chacun dit par une phrase entière, avec son année. Trois états par chiffre, jamais confondus (invariant 5) :
 *   publié ; publié à zéro (« aucune dette ») ; non publié (une phrase et un lien, jamais « 0 € »).
 * La dette est ce qui reste dû à la fin de l'année, pas une dépense de l'année (audit du 15/12/2026).
 * La tendance porte ses deux années, jamais une projection (#82). Elle se tait, avec sa raison, quand les deux exercices
 * ne se suivent pas ou que la population publiée diffère de plus de SEUIL_PERIMETRE. */
import { evolution, medianeDeStrate, population } from "./comptes.js";
import { parHabitant } from "./visuels.js";

const eur = n => `${n.toLocaleString("fr-FR").replace(/\s/g, "\u202f")}\u00a0€`;
const CLES = [["depenses", 1, "Dépenses", "es"], ["investissement", 3, "Investissement", ""], ["dette", 2, "Dette", "e"]];
/* « Les Lilas a dépensé » se lit mal ; « la commune des Lilas a dépensé » non. */
const sujet = nom => (/^Les /.test(nom) ? `la commune des ${nom.slice(4)}` : nom);
const region = r => (r === "Île-de-France" ? "en Île-de-France" : `dans la région ${r}`);
/* Un montant publié mais sous 0,50 € par habitant s'arrondit à zéro : il n'est pas nul pour autant. */
const infime = (ex, i, hab) => hab === 0 && ex[1 + i * 2] > 0;

/** @param {string} cle @param {string} nom @param {string} an @param {number} hab @param {boolean} peu
 *  @param {{ mediane: number } | null} m @param {string | null} reg */
function phrase(cle, nom, an, hab, peu, m, reg) {
  const s = sujet(nom), montant = peu ? "moins d'un euro" : eur(hab);
  if (cle === "depenses") return `En ${an}, ${s} a dépensé ${montant} par habitant${m && reg ? `, contre une médiane de ${eur(m.mediane)} ${region(reg)} (communes de même taille)` : ""}.`;
  if (cle === "investissement") return hab === 0 && !peu ? `En ${an}, les comptes publiés ne portent aucun investissement.` : `En ${an}, ${s} a investi ${montant} par habitant, compris dans ses dépenses.`;
  return hab === 0 && !peu ? `Fin ${an}, les comptes publiés ne portent aucune dette.` : `Fin ${an}, ${s} devait encore ${montant} par habitant.`;
}

/** @param {any} fiche @param {{ an: string, ex: any } | null} exercice @param {any[]} agregats @param {string} nom
 *  @param {{ insee?: string | null, moyenne?: { an: string, region: string, strates?: any } | null }} [opts] */
export function troisChiffres(fiche, exercice, agregats, nom, { insee = null, moyenne = null } = {}) {
  if (!exercice) return null;
  const { an, ex } = exercice, hab = /** @type {Record<string, number | null>} */ (parHabitant(ex));
  const m = moyenne && moyenne.an === an ? medianeDeStrate(moyenne, population(ex), insee) : null;
  const chiffres = [], absents = [];
  for (const [cle, i, titre, accord] of /** @type {[string, number, string, string][]} */ (CLES)) {
    const v = hab[cle];
    if (v === null) { absents.push({ cle, titre, accord }); continue; }
    const peu = infime(ex, i, v);
    chiffres.push({ cle, titre, valeur: peu ? "moins d'1\u00a0€" : v === 0 ? (cle === "investissement" ? "Aucun" : "Aucune") : eur(v), phrase: phrase(cle, nom, an, v, peu, cle === "depenses" ? m : null, moyenne ? moyenne.region : null) });
  }
  if (!chiffres.length) return null;
  const [a, b] = absents;
  const manque = !a ? null : b ? `${a.titre} et ${b.titre.toLowerCase()} non publiés pour cette commune.` : `${a.titre} non publié${a.accord} pour cette commune.`;
  return { an, chiffres, manque, tendance: tendanceDepenses(fiche, agregats, an) };
}

/* « 2024 → 2025 : +5,2 % ». Sous 0,5 % : « stable ». Sans année précédente comparable : la raison. */
/** @param {any} fiche @param {any[]} agregats @param {string} an @returns {{ texte: string, lu: string, calcul: boolean } | null} */
export function tendanceDepenses(fiche, agregats, an) {
  const av = String(Number(an) - 1), h = a => { const ex = fiche?.comptes?.[a]; return ex ? parHabitant(ex).depenses : null; };
  const [v1, v2] = [h(av), h(an)];
  if (v2 === null) return null;
  const sans = raison => ({ texte: `${av} → ${an} : ${raison}`, lu: `Dépenses par habitant, de ${av} à ${an} : ${raison}`, calcul: false });
  if (v1 === null || v1 <= 0) return sans(`pas de comparaison, les dépenses ${av} ne sont pas publiées.`);
  const e = evolution({ comptes: { [av]: fiche.comptes[av], [an]: fiche.comptes[an] } }, agregats);
  if (e && e.perimetreChange) return sans("pas de comparaison, la population publiée a trop changé.");
  const pct = Math.round(((v2 - v1) / v1) * 1000) / 10;
  if (Math.abs(pct) < 0.5) return { texte: `${av} → ${an} : stable`, lu: `Dépenses par habitant stables de ${av} à ${an}, à moins de 0,5 % près. Calcul Repère.`, calcul: true };
  const n = Math.abs(pct).toLocaleString("fr-FR", { maximumFractionDigits: 1 });
  return { texte: `${av} → ${an} : ${pct > 0 ? "+" : "−"}${n}\u00a0%`, lu: `Dépenses par habitant, de ${av} à ${an} : ${pct > 0 ? "plus" : "moins"} ${n} %. Calcul Repère.`, calcul: true };
}
