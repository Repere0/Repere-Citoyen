/* @repere/core — LA LECTURE DES COMPTES, SANS INTERFACE (29/09/2026).
 * Deplace depuis apps/web/src/lib/comptes.jsx : valeur, population, pourCent,
 * rapports (en texte), dernierExercice, evolution. Le web habille `rapports`
 * (un mot du dictionnaire devient un bouton) ; le calcul, lui, n'existe qu'ici. */
/* Le tableau plat des comptes : [population, montant0, parHab0, montant1, ...].
   Voir OuVaArgent.jsx pour l'historique de la garde zero/absence (15/09/2026). */
export function valeur(ex, i) {
  if (!Array.isArray(ex)) return null;
  const m = ex[1 + i * 2], h = ex[2 + i * 2];
  const mm = typeof m === "number" ? m : null;
  const hh = typeof h === "number" ? h : null;
  return mm === null && hh === null ? null : { m: mm, hab: hh, zero: mm === 0 };
}
export const population = ex => (Array.isArray(ex) && ex[0] > 0 ? ex[0] : null);
export const pourCent = (a, b) => Math.round((a / b) * 100);

/* TRADUIRE, pas afficher. Chaque phrase porte ce qu'elle NE veut PAS dire.
   Aucun de ces rapports ne sort du territoire affiche — invariant 3.
   `mot` : le terme du dictionnaire contenu dans `l`, que chaque interface
   habille a sa maniere (bouton de definition sur le web). */
/* `niveau` (08/10/2026, audit) : « Ce sont les agents qui tiennent l'école, la
   cantine, l'état civil » etait repete sous les salaires du DEPARTEMENT et de la
   REGION, qui ne tiennent ni l'ecole primaire, ni la cantine, ni l'etat civil.
   Hors commune, l'explication ne nomme plus de services. */
export function rapports(ex, niveau = "commune") {
  const v = i => valeur(ex, i);
  const [rec, dep, det, inv, sal, imp] = [0, 1, 2, 3, 4, 5].map(v);
  const nn = x => x && typeof x.m === "number" && x.m > 0;
  /* numerateur : un montant publie a zero reste zero (le site l'affiche « 0 € ») */
  const nnNum = x => !!(x && typeof x.m === "number" && Number.isFinite(x.m) && x.m >= 0);
  const out = [];
  if (nnNum(det) && nn(rec)) out.push({
    l: "Son encours de dette", mot: "encours de dette",
    v: (det.m / (rec.m / 12)).toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " mois de recettes",
    d: "Si tout ce qui est encaissé allait au remboursement, il faudrait ce temps-là. Ce n'est pas ce qui se passe : une dette se rembourse sur des années, et un emprunt sert le plus souvent à payer un équipement qui durera plus longtemps que lui.",
  });
  if (nnNum(sal) && nn(dep)) out.push({
    l: "Sur 100 € dépensés", v: pourCent(sal.m, dep.m) + " € de salaires",
    d: (niveau === "commune" ? "Ce sont les agents qui tiennent l'école, la cantine, l'état civil, les espaces verts." : "Ce sont les agents de la collectivité.")
      + " Une part élevée n'est pas un gaspillage : c'est souvent le signe d'une collectivité qui rend ses services elle-même plutôt que de les acheter à l'extérieur.",
  });
  if (nnNum(inv) && nn(dep)) out.push({
    l: "Sur 100 € dépensés", v: pourCent(inv.m, dep.m) + " € pour investir",
    d: "Investir, c'est payer ce qui durera : des travaux, des bâtiments, des équipements, et parfois une aide versée au projet d'un autre. Cette part bouge beaucoup d'une année à l'autre — haute l'année d'un chantier, basse ensuite. Une seule année ne dit rien d'une tendance.",
  });
  if (nnNum(imp) && nn(rec)) {
    const p = pourCent(imp.m, rec.m);
    out.push({
      l: "Sur 100 € encaissés", v: p + " € d'impôts et taxes",
      d: `Les ${100 - p} € restants viennent d'ailleurs : dotations versées par l'État, subventions d'autres collectivités, sommes payées par les usagers de certains services. Repère ne détaille pas cette composition — le fichier ne la porte pas.`,
    });
  }
  if (nnNum(dep)) out.push({
    l: "Ses dépenses", v: Math.round(dep.m / 365).toLocaleString("fr-FR") + " € par jour",
    d: "Moyenne sur l'année, pas un rythme réel : les dépenses d'une collectivité sont très irrégulières. C'est une façon de rendre un total annuel imaginable, rien de plus.",
  });
  return out;
}

/* Le dernier exercice qui porte au moins un montant — meme regle que
   OuVaArgent.jsx, pour ne jamais choisir un exercice different du meme ecran. */
/* L'exercice publié d'une année donnée (lien profond « #melun-77/2024 », V1.1), ou null s'il n'est pas publié. */
export function exerciceDe(comptes, an) {
  return comptes && /^\d{4}$/.test(String(an)) && Object.prototype.hasOwnProperty.call(comptes, an) && comptes[an] ? { an: String(an), ex: comptes[an] } : null;
}

export function dernierExercice(c, agregats) {
  if (!c || !c.comptes) return null;
  const ans = Object.keys(c.comptes).filter(a => /^\d{4}$/.test(a)).sort();
  for (let i = ans.length - 1; i >= 0; i--) {
    if (agregats.some((_, j) => valeur(c.comptes[ans[i]], j))) return { an: ans[i], ex: c.comptes[ans[i]] };
  }
  return null;
}

/* D'UN EXERCICE A L'AUTRE (29/09/2026) — l'ecran que la reprise du 16/09 designait
 * comme celui qui rendrait Repere utile, et pas seulement vrai : « deux montants
 * dates, la difference en euros, aucun pourcentage ».
 *
 * CE QUI EST COMPARE : les deux exercices publies les plus recents, s'ils se
 * suivent (2024 et 2025 aujourd'hui ; 2021 n'est jamais compare a 2024 — trois
 * ans d'ecart ne disent pas « depuis l'an dernier »).
 *
 * CE QUI N'EST PAS COMPARE : deux exercices dont la population differe de plus
 * de 10 %. Mesure : une population legale bouge de quelques pour cent par an ;
 * au-dela, le territoire a change (fusion de communes, comme Saint-Denis et
 * Pierrefitte au 1er janvier 2025) et la difference mesurerait la fusion, pas
 * la gestion. On le dit au lieu de soustraire.
 *
 * AUCUN POURCENTAGE, AUCUNE COULEUR DE JUGEMENT : une hausse n'est ni bonne ni
 * mauvaise. La difference est un calcul de Repere, annonce comme tel. */
export const SEUIL_PERIMETRE = 0.10;
export function evolution(c, agregats) {
  if (!c || !c.comptes) return null;
  const ans = Object.keys(c.comptes).filter(a => /^\d{4}$/.test(a)
    && agregats.some((_, j) => valeur(c.comptes[a], j))).sort();
  if (ans.length < 2) return null;
  const an2 = ans[ans.length - 1], an1 = ans[ans.length - 2];
  if (Number(an2) - Number(an1) !== 1) return null;
  const ex1 = c.comptes[an1], ex2 = c.comptes[an2];
  const p1 = population(ex1), p2 = population(ex2);
  const perimetreChange = !!(p1 && p2 && Math.abs(p2 - p1) / p1 > SEUIL_PERIMETRE);
  const lignes = agregats.map((a, i) => {
    const v1 = valeur(ex1, i), v2 = valeur(ex2, i);
    const m1 = v1 && typeof v1.m === "number" ? v1.m : null;
    const m2 = v2 && typeof v2.m === "number" ? v2.m : null;
    return { libelle: a[1], agregat: a[0], m1, m2, diff: m1 !== null && m2 !== null ? m2 - m1 : null };
  });
  return { an1, an2, p1, p2, perimetreChange, lignes };
}

/* MOYENNE PAR HABITANT D'UN AGREGAT SUR UN ENSEMBLE DE COMMUNES — 30/10/2026 (D23, ADR 0002).
 * Comparaison FACTUELLE permise par l'invariant 3 amende : une moyenne SIMPLE (chaque
 * commune compte pour un, quelle que soit sa taille) des montants par habitant PUBLIES
 * par l'OFGL, pour un meme exercice. Aucun rang, aucun tri : une moyenne, son nombre de
 * communes, et le nombre de communes lues. `couverture` : la part des communes lues qui
 * publient ce montant ; sous `COUVERTURE_MIN`, la moyenne n'est pas rendue (elle
 * decrirait une partie de la region, pas la region). */
export const COUVERTURE_MIN = 0.8;
export function moyenneParHabitant(paquets, agregat, an) {
  let somme = 0, n = 0, total = 0;
  for (const p of paquets || []) {
    if (!p || !p.communes) continue;
    for (const c of Object.values(p.communes)) {
      total++;
      const ex = c && c.comptes ? c.comptes[an] : null;
      const v = ex ? valeur(ex, agregat) : null;
      if (v && typeof v.hab === "number") { somme += v.hab; n++; }
    }
  }
  if (!total || !n || n / total < COUVERTURE_MIN) return null;
  return { moyenne: Math.round(somme / n), n, total, an, couverture: n / total };
}

/* MEDIANE PAR HABITANT (A1, 30/10/2026). La moyenne simple etait tiree par les nombreux
 * petits villages : la mediane dit « la commune du milieu », la moitie des communes
 * depense moins, l'autre moitie plus. Meme garde de couverture que la moyenne. Rend aussi
 * la moyenne, pour les statistiques internes : l'interface n'affiche que la mediane. */
export function mediane(valeurs) {
  const v = (valeurs || []).filter(x => typeof x === "number" && Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}
export function medianeParHabitant(paquets, agregat, an) {
  const vals = [];
  let total = 0;
  for (const p of paquets || []) {
    if (!p || !p.communes) continue;
    for (const c of Object.values(p.communes)) {
      total++;
      const ex = c && c.comptes ? c.comptes[an] : null;
      const v = ex ? valeur(ex, agregat) : null;
      if (v && typeof v.hab === "number") vals.push(v.hab);
    }
  }
  if (!total || !vals.length || vals.length / total < COUVERTURE_MIN) return null;
  const somme = vals.reduce((a, b) => a + b, 0);
  return { mediane: Math.round(mediane(vals)), moyenne: Math.round(somme / vals.length), n: vals.length, total, an, couverture: vals.length / total };
}

/* LA POPULATION DU CALCUL, ÉCRITE À CÔTÉ DU MONTANT PAR HABITANT (audit V4, R3, 15/12/2026).
 * L'OFGL publie le montant par habitant avec SA population (premier nombre de l'exercice). La page Commune affiche
 * aussi la population du découpage Etalab (Insee) : pour Melun 2025, 43 919 contre 45 995. Sans la population du
 * calcul, le lecteur ne retrouve pas le montant. Une seule règle, ici ; aucune population n'est inventée. */
/* 27/12/2026 : espace insécable ; « 43 919 » se coupait entre 43 et 919 à 375 px. */
const nombreFr = n => n.toLocaleString("fr-FR").replace(/\s/g, "\u00a0");
export function mentionPopulationComptes(ex) {
  const p = population(ex);
  return p === null ? null : `population retenue par l'OFGL : ${nombreFr(p)} habitants`;
}
export function phraseDepensesParHabitant(nom, an, depenses, ex) {
  const base = `En ${an}, ${nom} a dépensé ${nombreFr(depenses)} € par habitant`;
  const m = mentionPopulationComptes(ex);
  return m ? `${base} (${m}).` : `${base}.`;
}

/* LES STRATES DE POPULATION (V10.1 P1-4, décision du porteur du 15/12/2026). Celles de la DGCL pour les finances des
 * communes (« Les finances des communes », comptes de gestion) : coupures à 500, 2 000, 3 500, 5 000, 10 000, 20 000,
 * 50 000 et 100 000 habitants. La population est celle que l'OFGL publie avec l'exercice, la même que celle du montant
 * par habitant. Paris (75056) n'entre dans aucune strate : commune et département à la fois, sans équivalent. */
export const STRATES_DGCL = [[0, 499], [500, 1999], [2000, 3499], [3500, 4999], [5000, 9999], [10000, 19999], [20000, 49999], [50000, 99999], [100000, Infinity]];
export const STRATE_MIN = 5;
const milliers = n => n.toLocaleString("fr-FR").replace(/[  ]/g, " ");
/** @param {number | null | undefined} pop @param {string | null} [insee] */
export function strateDe(pop, insee = null) {
  if (insee === "75056" || !(pop > 0)) return null;
  const s = STRATES_DGCL.find(([a, b]) => pop >= a && pop <= b);
  if (!s) return null;
  const [a, b] = s;
  return b === Infinity
    ? { cle: `${a}+`, libelle: `de ${milliers(a)} habitants ou plus` }
    : { cle: `${a}-${b}`, libelle: a === 0 ? `de moins de ${milliers(b + 1)} habitants` : `de ${milliers(a)} à ${milliers(b)} habitants` };
}
/* La médiane d'un montant par habitant, strate par strate. Même règle que medianeParHabitant (couverture d'au moins
 * COUVERTURE_MIN), et au moins STRATE_MIN communes : en dessous, pas de médiane (la strate est absente du résultat). */
export function medianeParStrate(paquets, agregat, an) {
  const par = new Map();
  for (const p of paquets || []) {
    if (!p || !p.communes) continue;
    for (const [insee, c] of Object.entries(p.communes)) {
      const ex = c && c.comptes ? c.comptes[an] : null;
      const s = ex ? strateDe(population(ex), insee) : null;
      if (!s) continue;
      const e = par.get(s.cle) || { vals: [], total: 0 };
      e.total++;
      const v = valeur(ex, agregat);
      if (v && typeof v.hab === "number") e.vals.push(v.hab);
      par.set(s.cle, e);
    }
  }
  const r = {};
  for (const [cle, e] of par) {
    if (e.vals.length < STRATE_MIN || e.vals.length / e.total < COUVERTURE_MIN) continue;
    r[cle] = { mediane: Math.round(mediane(e.vals)), n: e.vals.length, total: e.total };
  }
  return r;
}
/* La médiane de la strate d'une commune, lue dans l'exercice d'agregats-regionaux.json. Aucune médiane pour sa strate
 * (moins de STRATE_MIN communes), ou Paris : null. Jamais de repli sur la médiane brute de la région : c'est elle que la
 * décision du 15/12/2026 remplace. */
export function medianeDeStrate(exercice, pop, insee) {
  const s = strateDe(pop, insee);
  const e = s && exercice && exercice.strates ? exercice.strates[s.cle] : null;
  return e && typeof e.mediane === "number" ? { mediane: e.mediane, n: e.n, total: e.total, strate: s } : null;
}
const unDecimal = x => x.toLocaleString("fr-FR", { maximumFractionDigits: 1, minimumFractionDigits: x % 1 ? 1 : 0 });
const deRegionStrate = r => (r === "Île-de-France" ? "d'Île-de-France" : `de la région ${r}`);
/* Les phrases de la comparaison par strate. « comme », « au-dessus », « en dessous », « fois » : des faits, aucun mot
 * de rang (invariant 3, ADR 0002). `m` : { mediane, n, strate: { libelle }, an, region } ; null : la phrase d'absence. */
/** @param {string} nom @param {number} valeur @param {any} m
 *  @param {{ insee?: string | null, pop?: number | null, region?: string }} [opts] */
export function phrasesStrate(nom, valeur, m, { insee = null, pop = null, region = "Île-de-France" } = {}) {
  if (!m) {
    const s = strateDe(pop, insee);
    const dr = deRegionStrate(region);
    return { absente: insee === "75056"
      ? "Paris est à la fois une commune et un département : aucune commune d'Île-de-France n'a sa taille ni ses compétences. Repère ne la compare pas."
      : s ? `Moins de ${STRATE_MIN} communes ${dr} ${s.libelle} publient ce montant : Repère ne calcule pas de médiane sur si peu de communes.`
        : "La population de la commune n'est pas publiée avec ses comptes : Repère ne peut pas la comparer aux communes de sa taille." };
  }
  const dr = deRegionStrate(m.region);
  const r = Math.round((valeur / m.mediane) * 10) / 10;
  const pct = Math.round(((valeur - m.mediane) / m.mediane) * 100);
  const egal = r >= 0.95 && r <= 1.05;
  return {
    court: `Communes ${m.strate.libelle} ${dr} : médiane ${milliers(m.mediane)} €`,
    ecart: `${pct > 0 ? "+" : pct < 0 ? "−" : ""}${Math.abs(pct)} %`,
    position: egal ? `${nom} est au niveau de la médiane des communes de sa taille.`
      : r > 1 ? `${nom} est au-dessus de la médiane des communes de sa taille.` : `${nom} est en dessous de la médiane des communes de sa taille.`,
    rapport: egal ? "Comme la médiane des communes de sa taille" : `${unDecimal(r)} fois la médiane des communes de sa taille`,
    note: `Calcul Repère, comparaison factuelle, aucune commune n'est rangée : sur ${milliers(m.n)} communes ${dr} ${m.strate.libelle} en ${m.an}, la moitié dépense moins de ${milliers(m.mediane)} € par habitant, l'autre moitié plus. Strates de population de la DGCL ; population publiée par l'OFGL avec les comptes.`,
  };
}
