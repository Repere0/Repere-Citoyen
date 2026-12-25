/* LES RÈGLES D'UNE CARTE EN IMAGE (porteur, 25/12/2026, 22 h 06), les mêmes pour tous les sujets :
 *   la source et sa date, la date du fait ; aucun élu, aucun parti, aucun vote ; un ton neutre.
 * Question à se poser : « un directeur de campagne pourrait-il l'utiliser ? ». Une carte qui ne passe pas n'est pas proposée ; l'écran, lui, ne change pas.
 * Limite connue : un nom d'élu n'est reconnu que s'il est précédé de sa civilité ou de sa fonction, ou s'il figure dans `noms`. */
const sansAccent = t => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const mots = t => ` ${sansAccent(t).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
const NOM = "[A-Z\u00C0-\u00DD][\\p{L}'-]+";
const ELU = new RegExp(`(^|[^\\p{L}])(MM?\\.|Mmes?|Mlle)\\s+${NOM}|(^|[^\\p{L}])(député|députée|sénateur|sénatrice|ministre|maire|conseiller|conseillère)s?\\s+${NOM}\\s+${NOM}`, "u");
/* Un nom de parti qui est aussi un mot courant (Renaissance, Horizons) n'est retenu qu'après « parti », « groupe » ou « mouvement ». */
const PARTI = /rassemblement national|(la )?france insoumise|parti (socialiste|communiste|radical|de gauche)|les republicains|les ecologistes|europe ecologie|reconquete!|droite republicaine|union des droites|debout la france|place publique|modem|(parti|groupe|mouvement) (politique )?(renaissance|horizons|ensemble|democrate|socialistes?|ecologiste|liot|rn|lfi|epr|soc|dr|dem|hor|udr|gdr|ecos|lr|ps|pcf)\b/;
const VOTE = /\b(a|ont|avait|avaient) vote (pour|contre|en faveur|le|la|les|l'|un|une)|\bs'(est|etait|etaient) abstenue?s?\b|\bse sont abstenue?s?\b|\b(pour|contre|abstentions?|votants)\s*:\s*\d|\bscrutin (public )?n[°o]|\bresultat du scrutin\b/;
const TON = /\b(enfin|encore|scandale\w*|scandaleu\w+|honteu\w+|terribles?|polemiques?|incroyables?|revoltant\w*)\b/;

/** @param {{ source?: string | null, dateSource?: string | null, dateFait?: string | number | null, textes?: (string | null | undefined)[] }} c @param {(string | null | undefined)[]} [noms] @returns {string[]} */
export function defautsDeCarte(c, noms = []) {
  const d = [], t = (c?.textes || []).filter(Boolean).join(" \n "), bas = sansAccent(t).toLowerCase().replace(/\u2019/g, "'"), m = mots(t);
  if (!String(c?.source ?? "").trim()) d.push("source absente");
  if (!/^\d{4}-\d{2}-\d{2}/.test(String(c?.dateSource ?? ""))) d.push("date de la source absente");
  if (!/\d{4}/.test(String(c?.dateFait ?? ""))) d.push("date du fait absente");
  if (!t.trim()) d.push("carte vide");
  if (ELU.test(t) || noms.some(n => mots(n).trim().includes(" ") && m.includes(mots(n)))) d.push("nom d'élu");
  if (PARTI.test(bas)) d.push("parti");
  if (VOTE.test(bas)) d.push("vote");
  if (TON.test(bas)) d.push("ton");
  return d;
}
