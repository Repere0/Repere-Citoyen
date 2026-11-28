/* LES LIENS VERS LES RÉSEAUX DE REPÈRE, LA RÈGLE (28/11/2026, décision du porteur). Fichier sans dépendance : le banc
 * (tests/reseaux.test.mjs) l'importe tel quel. Une adresse vide, en http, sur un autre domaine, ou qui porte un
 * paramètre ou une ancre (un suivi possible) n'est PAS affichée : mieux vaut aucun lien qu'un lien mort ou qui suit. */
export type CleReseau = "instagram" | "x" | "linkedin";
export type Reseau = { cle: CleReseau; nom: string; icone: "logo-instagram" | "logo-x" | "logo-linkedin"; url: string; etiquette: string };

const CONNUS: { cle: CleReseau; nom: string; icone: Reseau["icone"]; domaines: string[] }[] = [
  { cle: "instagram", nom: "Instagram", icone: "logo-instagram", domaines: ["instagram.com"] },
  { cle: "x", nom: "X", icone: "logo-x", domaines: ["x.com", "twitter.com"] },
  { cle: "linkedin", nom: "LinkedIn", icone: "logo-linkedin", domaines: ["linkedin.com"] },
];

export function reseauxValides(brut: unknown): Reseau[] {
  const t = (brut && typeof brut === "object" ? brut : {}) as Record<string, unknown>;
  const sortie: Reseau[] = [];
  for (const r of CONNUS) {
    const v = typeof t[r.cle] === "string" ? (t[r.cle] as string).trim() : "";
    if (!v) continue;
    let u: URL;
    try { u = new URL(v); } catch { continue; }
    const hote = u.hostname.replace(/^www\./, "");
    if (u.protocol !== "https:" || !r.domaines.includes(hote) || u.search || u.hash || u.username || u.password) continue;
    sortie.push({ cle: r.cle, nom: r.nom, icone: r.icone, url: u.toString(), etiquette: `Repère sur ${r.nom}, ouvre un site externe` });
  }
  return sortie;
}
