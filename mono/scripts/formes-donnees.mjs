/* LES FORMES DONT SONT FAITS LES SCHÉMAS (28/12/2026, P0). Aucune dépendance. */
/* Une forme est une fonction (valeur, chemin, contexte) qui signale les écarts ; une expression régulière vaut un texte. */
const montrer = v => { const t = JSON.stringify(v); return v === undefined ? "absent" : t.length > 40 ? t.slice(0, 40) + "…" : t; };
const simple = (quoi, bon) => (v, ou, c) => { if (!bon(v)) c.ecart(ou, `${quoi} attendu, reçu ${montrer(v)}`); };
const forme = f => (f instanceof RegExp ? simple(`texte de forme ${f.source}`, v => typeof v === "string" && f.test(v)) : f);
const jourReel = v => { const t = Date.parse(v + "T00:00:00Z"); return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === v; };
export const texte = simple("texte non vide", v => typeof v === "string" && v.trim() !== "");
export const entier = simple("entier", v => Number.isInteger(v));
/* Certaines sources écrivent leurs nombres en texte (« 197 ») : admis, un texte vide ou « n.c. » ne l'est pas. */
export const nombre = simple("nombre", v => (typeof v === "number" ? Number.isFinite(v) : typeof v === "string" && /^-?\d+(\.\d+)?$/.test(v)));
export const date = simple("date AAAA-MM-JJ", v => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) && jourReel(v));
export const url = simple("adresse https", v => typeof v === "string" && /^https?:\/\/[^\s/]+\.[^\s]+$/.test(v));
export const vide = simple("rien", v => v === null);
export const insee = /^(\d\d|2[AB])\d{3}$/;
export const dep = /^(\d\d|2[AB]|97\d|98\d)$/;
export const siren = /^\d{9}$/;
export const ou = (...formes) => (v, chemin, c) => {
  let derniers = [];
  for (const f of formes.map(forme)) { const e = []; f(v, chemin, { ...c, ecart: (o, m) => e.push([o, m]) }); if (!e.length) return; derniers = e; }
  derniers.forEach(([o, m]) => c.ecart(o, m));
};
export const objet = (champs, facultatifs = {}) => (v, chemin, c) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) return c.ecart(chemin, `objet attendu, reçu ${montrer(v)}`);
  for (const [k, f] of Object.entries(champs)) forme(f)(v[k], `${chemin}.${k}`, c);
  for (const [k, f] of Object.entries(facultatifs)) if (v[k] !== undefined && v[k] !== null) forme(f)(v[k], `${chemin}.${k}`, c);
};
export const liste = (f, min = 0, max = Infinity) => (v, chemin, c) => {
  if (!Array.isArray(v)) return c.ecart(chemin, `liste attendue, reçu ${montrer(v)}`);
  if (v.length < min || v.length > max) c.ecart(chemin, `${v.length} élément(s), attendu ${min === max ? min : `de ${min} à ${max}`}`);
  v.forEach((x, i) => forme(f)(x, `${chemin}[${i}]`, c));
};
export const table = (cle, f) => (v, chemin, c) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) return c.ecart(chemin, `table attendue, reçu ${montrer(v)}`);
  for (const [k, x] of Object.entries(v)) { if (!cle.test(k)) c.ecart(chemin, `clé inattendue ${montrer(k)}`); forme(f)(x, `${chemin}.${k}`, c); }
};
/* `lignes` compte chaque élément sous un nom, et juge les écarts en proportion. Avec `cle`, les éléments sont ceux d'une table. */
const uneLigne = (nom, f) => (v, chemin, c) => {
  const e = []; forme(f)(v, chemin, { ...c, ecart: (o, m) => e.push(`${o} : ${m}`) });
  const n = (c.compte[nom] ||= { total: 0, fausses: 0, exemples: [] });
  n.total++; if (e.length) { n.fausses++; if (n.exemples.length < 3) n.exemples.push(e[0]); }
};
export const lignes = (nom, f, cle) => (cle ? table(cle, uneLigne(nom, f)) : liste(uneLigne(nom, f)));
lignes.un = uneLigne;
