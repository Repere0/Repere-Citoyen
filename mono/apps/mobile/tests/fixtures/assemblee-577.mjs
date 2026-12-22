/* L'HÉMICYCLE COMPLET, SYNTHÉTIQUE (22/12/2026) : 577 sièges, noms et tailles de groupes INVENTÉS (« Groupe d'essai A »…).
 * Servie par les tests seulement, jamais écrite dans data/ : le conteneur ne joint pas assemblee-nationale.fr. */
export const GROUPES = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K"].map(l => "ESSAI-" + l);
export const TAILLES = [17, 70, 40, 65, 25, 35, 90, 35, 50, 122, 28];
export const TOTAL = TAILLES.reduce((a, b) => a + b, 0);
const source = { producteur: "Assemblée nationale (fixture de test)", licence: "Licence Ouverte 2.0", url: "https://exemple.invalid/" };
/* 12 rangs concentriques ; chaque rang reçoit une part de sièges proportionnelle à son rayon, le reste va au dernier. */
export const plan = (() => {
  const rayons = Array.from({ length: 12 }, (_, i) => 0.35 + (0.65 * i) / 11);
  const somme = rayons.reduce((a, b) => a + b, 0);
  const parts = rayons.map(r => Math.floor((TOTAL * r) / somme));
  parts[11] += TOTAL - parts.reduce((a, b) => a + b, 0);
  const sieges = rayons.flatMap((r, k) => Array.from({ length: parts[k] }, (_, i) => {
    const a = Math.PI * (1 - i / (parts[k] - 1));
    return { a, x: Math.round(r * Math.cos(a) * 1e4) / 1e4, y: Math.round(r * Math.sin(a) * 1e4) / 1e4 };
  })).sort((p, q) => q.a - p.a).map(({ x, y }, i) => ({ n: i + 1, x, y, acteur: "PA" + (i + 1) }));
  return { v: 1, genere_le: "2026-12-22", source, sieges };
})();
export const groupes = (() => {
  const t = {}; let i = 0;
  GROUPES.forEach((g, k) => { for (let j = 0; j < TAILLES[k]; j++, i++) t["PA" + (i + 1)] = { groupe: g, nom: `Député d'essai ${i + 1}` }; });
  return { v: 1, genere_le: "2026-12-22", source, groupes: t };
})();
