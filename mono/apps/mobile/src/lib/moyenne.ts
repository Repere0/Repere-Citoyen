/* LA MOYENNE RÉGIONALE D'UN MONTANT PAR HABITANT — 30/10/2026 (D23, ADR 0002).
 *
 * Lit les fichiers publics de chaque departement de la region (les memes que l'ecran
 * d'une commune ; invariant 2 : aucune adresse ne porte un code de commune), puis
 * @repere/core (moyenneParHabitant) calcule une moyenne SIMPLE : chaque commune compte
 * pour une. Le calcul est fait une fois par region et par exercice, puis garde en memoire
 * pour la session (rien n'est ecrit sur le telephone).
 *
 * Les phrases disent « plus que », « moins que », « comme » : jamais un rang, jamais un
 * jugement (invariant 3 amende). */
import { useEffect, useState } from "react";
import { medianeDeStrate, medianeParHabitant, medianeParStrate, phrasesStrate } from "@repere/core";
import { chargerAgregatsRegionaux, chargerDepartement } from "./donnees";

/* `strates` (V10.1 P1-4, 15/12/2026) : la médiane de chaque strate de population (DGCL). La comparaison affichée est
   désormais celle de la strate de la commune ; la médiane brute de la région ne sert plus de point de comparaison. */
type Strates = Record<string, { mediane: number; n: number; total: number }>;
export type Moyenne = { mediane: number; n: number; total: number; an: string; region: string; strates?: Strates };
type Dep = { code: string; region?: string; region_code?: string | null };
const enCours = new Map<string, Promise<Moyenne | null>>();

/* V15 bloc 4 : d'abord le fichier pre-calcule par la chaine de publication
   (agregats-regionaux.json, environ 1 Ko compresse). S'il manque (publication anterieure
   a ce fichier), repli : le calcul sur les departements de la region, comme avant. */
type Agregats = { regions?: Record<string, { nom?: string; exercices?: Record<string, { mediane: number; n: number; total: number; strates?: Strates }> }> };
function calculer(deps: Dep[], region: string, an: string, code: string, recalcul: boolean): Promise<Moyenne | null> {
  if (__DEV__) console.time(`comparaison ${code} ${an}`);
  const fin = <T,>(v: T) => { if (__DEV__) console.timeEnd(`comparaison ${code} ${an}`); return v; };
  return chargerAgregatsRegionaux().then(r => {
    const e = r.donnees ? (r.donnees as Agregats).regions?.[code]?.exercices?.[an] : undefined;
    if (e && typeof e.mediane === "number") return fin({ mediane: e.mediane, n: e.n, total: e.total, an, region, strates: e.strates });
    /* V20 : sans fichier pre-calcule, le recalcul (tous les departements de la region, ~250 Ko
       compresses en IDF) n'est fait que si l'ecran le demande expressement (budget). */
    return recalcul ? recalculer(deps, region, an).then(fin) : fin(null);
  }).catch(() => (recalcul ? recalculer(deps, region, an).then(fin) : fin(null)));
}
function recalculer(deps: Dep[], region: string, an: string): Promise<Moyenne | null> {
  return Promise.all(deps.map(d => chargerDepartement(d.code))).then(rs => {
    /* Un departement qui n'arrive pas : pas de moyenne partielle presentee comme regionale. */
    if (rs.some(r => !r.donnees)) return null;
    /* A1 : la mediane, pas la moyenne (tiree par les petits villages). */
    const m = medianeParHabitant(rs.map(r => r.donnees), 1, an);
    return m ? { mediane: m.mediane, n: m.n, total: m.total, an, region, strates: medianeParStrate(rs.map(r => r.donnees), 1, an) as Strates } : null;
  }).catch(() => null);
}

/* agregat 1 : « Dépenses totales » (ordre des agregats publies dans l'index). */
/* « recalcul » (V20) : faux sur l'accueil (premier lancement leger), vrai sur le budget. */
/* 30/12/2026 : `undefined` tant que le calcul est en cours, `null` s'il est fini sans résultat (pas de région, pas d'exercice,
   lecture en échec). L'accueil réservait la place de la comparaison tant que la valeur était `null` : quand la médiane ne
   pouvait pas être calculée, 122 px restaient vides pour toujours. Les appelants qui testent `moyenne ?` ne changent pas. */
export function useMoyenneDepenses(index: { departements?: Dep[] } | null | undefined, dep: string | null, an: string | null, recalcul = false): Moyenne | null | undefined {
  const [m, setM] = useState<Moyenne | null | undefined>(undefined);
  useEffect(() => {
    setM(undefined);
    const liste = index && Array.isArray(index.departements) ? index.departements : [];
    const moi = liste.find(d => d.code === dep);
    if (!moi || !moi.region_code || !moi.region || !an) { if (index && an) setM(null); return undefined; }
    const deps = liste.filter(d => d.region_code === moi.region_code);
    const cle = moi.region_code + "|" + an + (recalcul ? "|r" : "");
    if (!enCours.has(cle)) enCours.set(cle, calculer(deps, moi.region, an, moi.region_code, recalcul));
    let vivant = true;
    enCours.get(cle)!.then(v => { if (vivant) setM(v ?? null); }, () => { if (vivant) setM(null); });
    return () => { vivant = false; };
  }, [index, dep, an, recalcul]);
  return m;
}

export const fr1 = (x: number) => x.toLocaleString("fr-FR", { maximumFractionDigits: 1, minimumFractionDigits: x % 1 ? 1 : 0 });

/* TITRE-CONCLUSION : l'écart à la médiane des communes de sa taille, en euros par habitant. Le signe décide. */
export function titreEcart(valeur: number, m: Moyenne, { insee, pop }: { insee: string | null; pop: number | null }): string {
  const s = medianeDeStrate({ strates: m.strates }, pop, insee) as { mediane: number } | null;
  if (!s) return "Le détail des dépenses";
  const ecart = Math.round(valeur - s.mediane);
  if (Math.abs(ecart) < 1) return "Comme la médiane des communes de sa taille";
  const somme = `${Math.abs(ecart).toLocaleString("fr-FR")} €`;
  return ecart > 0 ? `${somme} de plus par habitant que la médiane des communes de sa taille`
    : `${somme} de moins par habitant que la médiane des communes de sa taille`;
}

/* V10.1 P1-4 (décision du porteur du 15/12/2026) : la comparaison se fait à la médiane des communes de la MÊME strate
   de population (DGCL), plus à la médiane brute de la région. Sans médiane de strate (moins de 5 communes, Paris) :
   `absente` porte la phrase vraie, et aucun chiffre n'est comparé (invariant 5). Une seule règle : @repere/core. */
export type PhrasesComparaison = { court: string; ecart: string; position: string; rapport: string; note: string; absente?: string; lecture?: string; multiple?: string };
export function phrasesMoyenne(nom: string, valeur: number, m: Moyenne, { insee, pop }: { insee: string | null; pop: number | null }): PhrasesComparaison | null {
  /* Fichier publié avant les strates (la collecte ne l'a pas encore refait) : rien plutôt qu'une phrase fausse
     (« moins de 5 communes ») ou un repli sur la médiane brute. */
  if (!m.strates) return null;
  const s = medianeDeStrate({ strates: m.strates }, pop, insee) as { mediane: number; n: number; strate: { libelle: string } } | null;
  const p = phrasesStrate(nom, valeur, s ? { ...s, an: m.an, region: m.region } : null, { insee, pop, region: m.region }) as Partial<PhrasesComparaison> & { absente?: string };
  /* 26/12/2026 (porteur) : la phrase qui ouvre l'écran du budget, avant tout graphique. */
  const lecture = s && !p.absente ? `contre une médiane de ${s.mediane.toLocaleString("fr-FR")} € pour les communes ${s.strate.libelle} d'Île-de-France` : "";
  return p.absente ? { court: "", ecart: "", position: "", rapport: "", note: p.absente, absente: p.absente } : ({ ...p, lecture, multiple: s && valeur / s.mediane >= 2 ? `soit ${fr1(Math.round((valeur / s.mediane) * 10) / 10)}\u00a0fois cette médiane` : undefined } as PhrasesComparaison);
}

/* La comparaison en une phrase, sous le chiffre de « Ma commune » (porteur, 26/12/2026). « Plus », « moins », « comme » (ADR 0002), jamais un adjectif. */
export function phraseComparaison(valeur: number, m: Moyenne | null, o: { insee: string | null; pop: number | null }): string | null {
  const s = m && m.strates ? (medianeDeStrate({ strates: m.strates }, o.pop, o.insee) as { mediane: number } | null) : null;
  if (!s || !m) return null;
  const p = phrasesMoyenne("", valeur, m, o), e = Math.round(valeur - s.mediane), med = `${s.mediane.toLocaleString("fr-FR")}\u00a0€`;
  if (!p || p.absente) return null;
  return e === 0 ? `Comme la médiane des communes de sa taille (calcul Repère).` : `${e > 0 ? "Plus" : "Moins"} que la médiane des communes de sa taille : ${med}, soit ${ecartLisible(p.ecart, valeur / s.mediane)} (calcul Repère).`;
}

/* « +705 % » ne se lit pas (Roissy-en-France, vu en ligne le 26/12/2026) : à partir du double, on écrit le nombre de fois. */
export const ecartLisible = (ecart: string, rapport: number) => (rapport >= 2 ? `${fr1(Math.round(rapport * 10) / 10)}\u00a0fois cette médiane` : ecart.replace(/ %/, "\u00a0%"));
export function finDePhrase(comparaison: { ecart: string } | null, depenses: number, mediane: number | null): string {
  if (!comparaison?.ecart || !mediane) return "";
  const rapport = depenses / mediane;
  return rapport >= 2 ? `, soit ${fr1(Math.round(rapport * 10) / 10)}\u00a0fois la médiane des communes de sa taille` : `, ${comparaison.ecart.replace(/ %/, "\u00a0%")} par rapport à la médiane des communes de sa taille`;
}
export const medianeDeSaTaille = (m: Moyenne | null, o: { insee: string | null; pop: number | null }) => (m && m.strates ? (medianeDeStrate({ strates: m.strates }, o.pop, o.insee) as { mediane: number } | null)?.mediane ?? null : null);
