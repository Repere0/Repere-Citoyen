#!/usr/bin/env node
/* CHAQUE FICHE D'ÉLU MÈNE-T-ELLE À LA BONNE PERSONNE ? (porteur, 26/12/2026). À lancer avant toute fusion qui touche les élus.
 *   node scripts/audit-matching.mjs [--source <adresse ou dossier des données>] [--sortie <fichier.csv>]
 * Sans option : les données en ligne, et le fichier audit-matching.csv dans le dossier courant (jamais versionné).
 * Sortie : nom ; fiche ; matching (ok, fail, ambiguous) ; raison. Code de sortie 1 s'il reste un « fail ».
 *
 * Mêmes règles que l'application : le code vient de @repere/core (memeNom, votesDuDepute), rien n'est recopié ici.
 * INVARIANT 8 : ce rapport dit si l'identifiant est retrouvé, jamais combien de fois ni à quels scrutins une personne a voté. */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { cleNom, memeNom } from "../mono/packages/core/src/noms.js";
import { ETAT_VOTE, votesDuDepute } from "../mono/packages/core/src/votesVides.js";

export const EN_LIGNE = "https://repere-enq.pages.dev/data/";
const ligne = (nom, fiche, matching, raison) => ({ nom, fiche, matching, raison });
const compter = liste => liste.reduce((m, k) => m.set(k, (m.get(k) || 0) + 1), new Map());

/* `noms` : pour chaque identifiant vu dans les scrutins, les écritures de son nom. */
export function auditerDeputes({ deputes, cat, positions, noms }) {
  const tous = Object.entries(deputes?.deputes || {}).map(([cle, d]) => ({ cle, dep: cle.slice(0, cle.lastIndexOf("-")), ref: d?.acteurRef || null, nom: [d?.prenom, d?.nom].filter(Boolean).join(" ") }));
  const parNom = compter(tous.map(d => cleNom(d.nom))), parRef = compter(tous.map(d => d.ref).filter(Boolean));
  return tous.map(({ cle, dep, ref, nom }) => {
    const fiche = `/elu?${new URLSearchParams({ nom, echelon: "france", niveau: "Assemblée nationale", role: "Député", institution: "Assemblée nationale" })}`;
    const r = (m, raison) => ligne(nom || `(sans nom, ${cle})`, fiche, m, raison);
    if (!nom) return r("fail", "aucun nom dans le fichier des députés");
    if (!ref) return r("fail", "aucun identifiant de l'Assemblée : la fiche ne peut pas lire ses votes");
    if (parRef.get(ref) > 1) return r("fail", `identifiant ${ref} porté par deux députés`);
    if (parNom.get(cleNom(nom)) > 1) return r("ambiguous", "homonyme : la fiche s'ouvre par le nom, elle peut montrer l'autre personne");
    const { etat } = votesDuDepute({ cat, pos: positions[dep], ref });
    if (etat === ETAT_VOTE.RELEVE_NON_LU) return r("fail", `votes du département ${dep} non lus`);
    if (etat === ETAT_VOTE.RELEVE_INCOHERENT) return r("fail", `votes du département ${dep} : relevé incohérent avec la liste des scrutins`);
    if (etat === ETAT_VOTE.DONNEE_ILLISIBLE) return r("fail", "une position publiée n'est ni pour, ni contre, ni abstention");
    const ecrits = noms.get(ref);
    if (!ecrits) return r("ambiguous", "identifiant introuvable dans les scrutins publiés : à vérifier à la main (mandat récent ?)");
    const autre = [...ecrits].find(n => !memeNom(n, nom));
    if (autre) return r("fail", `le même identifiant porte un autre nom dans les scrutins : ${autre}`);
    return r("ok", "nom unique, identifiant retrouvé dans les scrutins, même nom");
  });
}

/* `travaux` : pour chaque matricule, le contenu de senat/senateurs/<matricule>.json, ou null. */
export function auditerSenateurs({ senateurs, travaux }) {
  const complet = s => [s?.prenom, s?.nom].filter(Boolean).join(" ");
  const tous = senateurs?.senateurs || [], parNom = compter(tous.map(s => cleNom(complet(s)))), parId = compter(tous.map(s => s.id));
  return tous.map(s => {
    const nom = complet(s), r = (m, raison) => ligne(nom || "(sans nom)", `/senateur?m=${s.id || ""}`, m, raison);
    if (!nom) return r("fail", "aucun nom dans le fichier des sénateurs");
    if (!/^\d{5}[A-Z]$/.test(s.id || "")) return r("fail", "matricule du Sénat manquant ou mal formé");
    if (parId.get(s.id) > 1) return r("fail", `matricule ${s.id} porté par deux sénateurs`);
    const t = travaux[s.id];
    if (!t) return r("fail", "matricule sans fichier de travaux : la fiche serait vide");
    if (t.matricule !== s.id) return r("fail", `le fichier de travaux est celui du matricule ${t.matricule}`);
    if (!memeNom(complet(t.senateur), nom)) return r("fail", `le même matricule porte un autre nom dans les travaux : ${complet(t.senateur) || "(aucun)"}`);
    const homonyme = parNom.get(cleNom(nom)) > 1 ? " ; homonyme, sans effet : la fiche s'ouvre par le matricule" : "";
    return r("ok", `matricule unique, même nom dans les travaux du Sénat ; Repère ne publie pas de vote nominatif du Sénat${homonyme}`);
  });
}

/* Point-virgule et marque UTF-8 : le fichier s'ouvre tel quel dans un tableur français. Une cellule ne peut pas devenir une formule. */
const cellule = v => { const t = String(v ?? "").replace(/^[=+\-@]/, "'$&"); return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
export const enCsv = lignes => "\uFEFF" + [["chambre", "nom", "fiche", "matching", "raison"], ...lignes.map(l => [l.chambre, l.nom, l.fiche, l.matching, l.raison])].map(l => l.map(cellule).join(";")).join("\r\n") + "\r\n";

export async function auditer(lire) {
  const [deputes, cat, index, senateurs] = await Promise.all(["deputes.json", "scrutins.json", "scrutins-index.json", "senateurs.json"].map(lire));
  const deps = [...new Set(Object.keys(deputes.deputes).map(k => k.slice(0, k.lastIndexOf("-"))))], positions = {}, noms = new Map();
  for (const d of deps) positions[d] = await lire(`scrutins/${d}.json`).catch(() => null);
  /* Des derniers scrutins vers les premiers, jusqu'à avoir retrouvé tout le monde. */
  const attendus = new Set(Object.values(deputes.deputes).map(d => d.acteurRef).filter(Boolean));
  for (let lot = Math.ceil(index.total_publics / index.taille_lot) - 1; lot >= 0 && attendus.size; lot--) {
    const p = await lire(`scrutins-details/${String(lot).padStart(4, "0")}.json`);
    for (const s of p.scrutins) for (const g of s.groupes) for (const x of g.positions) { if (!noms.has(x.a)) noms.set(x.a, new Set()); noms.get(x.a).add(x.n); attendus.delete(x.a); }
  }
  const travaux = {}, ids = (senateurs.senateurs || []).map(s => s.id).filter(Boolean);
  for (let i = 0; i < ids.length; i += 10) await Promise.all(ids.slice(i, i + 10).map(async m => { travaux[m] = await lire(`senat/senateurs/${m}.json`).catch(() => null); }));
  const trier = l => l.sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  return [...trier(auditerDeputes({ deputes, cat, positions, noms })).map(l => ({ chambre: "Assemblée nationale", ...l })), ...trier(auditerSenateurs({ senateurs, travaux })).map(l => ({ chambre: "Sénat", ...l }))];
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const option = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
  const source = option("--source", EN_LIGNE), sortie = option("--sortie", "audit-matching.csv");
  const lire = /^https:\/\//.test(source)
    ? async f => { const r = await fetch(new URL(f, source.replace(/\/?$/, "/")), { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(`${r.status} ${f}`); return r.json(); }
    : async f => JSON.parse(fs.readFileSync(path.join(source, f), "utf8"));
  const lignes = await auditer(lire);
  if (!lignes.some(l => l.chambre === "Sénat") || !lignes.some(l => l.chambre !== "Sénat")) throw new Error("une des deux chambres est vide : rien n'est conclu");
  fs.writeFileSync(sortie, enCsv(lignes));
  for (const c of ["Assemblée nationale", "Sénat"]) { const l = lignes.filter(x => x.chambre === c); console.log(`${c} : ${l.length} fiches, ` + ["ok", "ambiguous", "fail"].map(m => `${l.filter(x => x.matching === m).length} ${m}`).join(", ")); }
  for (const l of lignes.filter(l => l.matching !== "ok").slice(0, 40)) console.log(`${l.matching} ${l.nom} : ${l.raison}`);
  console.log(`Rapport : ${sortie}`);
  process.exitCode = lignes.some(l => l.matching === "fail") ? 1 : 0;
}
