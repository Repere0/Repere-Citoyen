/* @repere/core — LA LECTURE D'UN SCRUTIN, SANS INTERFACE (29/09/2026).
 * Deplace depuis apps/web/src/lib/votes.jsx pour etre lu a l'identique par le
 * web et par l'application mobile. Aucun import de React, du DOM ou d'un
 * composant : ce fichier ne rend rien, il lit. `LigneVote`, qui rend, reste
 * dans l'application web. */
/* LA LECTURE D'UN SCRUTIN, ECRITE UNE SEULE FOIS.
 *
 * POURQUOI CE FICHIER EXISTE. Deux ecrans lisent les memes scrutins : « Qui
 * decide » les montre tous, « Ce qui a ete decide » les prend pour son fil
 * date. La recherche de commune avait deja ete derivee deux fois dans ce
 * produit, les deux copies avaient divergé, et « Évry » ne donnait plus aucun
 * resultat pendant des semaines (decision D-15). On ne refait pas cette
 * faute : la regle vit ici, les ecrans l'importent.
 *
 * Le banc echoue si `titreLisible` reapparait ailleurs.
 *
 * LE TRI SOLENNEL/DETAIL NE VIT PLUS ICI. Jusqu'au 17/09/2026, `estSolennel`
 * etait definie dans ce fichier et appelee par les deux ecrans pour ne garder
 * que les votes sur l'ensemble d'un texte (huit sur quatre-vingts). Le
 * BLOCKER M-2 a deplace ce filtre a l'ECRITURE (mono/scripts/extract-html.js) :
 * seuls les scrutins solennels sont desormais publies, donc plus aucun ecran
 * n'a besoin de refaire le tri — `cat.scrutins` est deja le bon sous-ensemble.
 * Le predicat `/solennel/i.test(sc.tv)` existe maintenant a un seul endroit,
 * dans extract-html.js — pas ici, parce que ce fichier de build ne peut pas
 * importer du JSX (React) sans transpilateur. */

import { dateFr } from "./format.js";

export const MOTS = { p: "Pour", c: "Contre", a: "Abstention" };
/* Deplace de QuiDecide.jsx le 28/09/2026 pour servir aussi a Aujourdhui.jsx : une seule regle d'ecriture des rangs. */
export function ordinal(n) { return n === 1 ? "1re" : n + "e"; }

const PROCEDURES = [
  "texte de la commission mixte paritaire",
  "première lecture",
  "nouvelle lecture",
  "seconde délibération",
  "lecture définitive",
];

function suffixeProcedure(t) {
  const texte = String(t || "");
  let fin = texte.length;
  while (fin > 0 && texte[fin - 1].trim() === "") fin--;
  if (fin > 0 && texte[fin - 1] === ".") {
    fin--;
    while (fin > 0 && texte[fin - 1].trim() === "") fin--;
  }
  if (fin === 0 || texte[fin - 1] !== ")") return null;

  const fermeture = fin - 1;
  const precedente = texte.lastIndexOf(")", fermeture - 1);
  for (let ouverture = precedente + 1; ouverture < fermeture; ouverture++) {
    if (texte[ouverture] !== "(") continue;
    const procedure = PROCEDURES.find(nom =>
      texte.slice(ouverture + 1, ouverture + 1 + nom.length).toLowerCase() === nom
    );
    if (procedure) return { ouverture, procedure };
  }
  return null;
}

/* L'INTITULE OFFICIEL, ALLEGE DE SA PROCEDURE — ET DE RIEN D'AUTRE.
 * On retire deux choses, toutes deux redondantes une fois la ligne mise en forme :
 * l'amorce « l'ensemble de la / du », et la parenthese de lecture, qui est
 * REAFFICHEE a cote de la date plutot que supprimee. Aucune reformulation, aucun
 * mot ajoute : le lien vers le scrutin officiel donne le texte integral. */
const AMORCES_INTITULE = [
  "l'ensemble de la",
  "l'ensemble du",
  "l'ensemble des",
  "l'ensemble de l'",
];

function retirerAmorceIntitule(titre) {
  const amorce = AMORCES_INTITULE.find(texte =>
    titre.slice(0, texte.length).toLowerCase() === texte
  );
  if (!amorce) return titre;
  let debut = amorce.length;
  while (debut < titre.length && titre[debut].trim() === "") debut++;
  return titre.slice(debut);
}

export function titreLisible(t) {
  let x = String(t || "").trim();
  x = retirerAmorceIntitule(x);
  const suffixe = suffixeProcedure(x);
  if (suffixe) x = x.slice(0, suffixe.ouverture).trimEnd();
  x = x.replace(/\.\s*$/, "");
  return x.charAt(0).toUpperCase() + x.slice(1);
}
export function procedure(t) {
  const suffixe = suffixeProcedure(t);
  return suffixe ? suffixe.procedure : "";
}
export function decompte(d) {
  if (!d) return "";
  /* Un decompte incomplet le dit : jamais « null » ecrit a l'ecran (invariant 5). */
  const absent = v => v === null || v === undefined || String(v).trim() === "";
  if (absent(d.pour) || absent(d.contre) || absent(d.abstentions)) return "décompte non publié";
  const n = Number(d.abstentions);
  return `${d.pour} pour, ${d.contre} contre, ${d.abstentions} abstention${n > 1 ? "s" : ""}`;
}

/* LES POSITIONS SONT APPARIEES, ET L'APPARIEMENT EST VERIFIE.
 *
 * LE DEFAUT, TROUVE PAR LA RED TEAM LE 14/09/2026, ETAIT ARME ET NON DECLENCHE.
 * Les positions etaient stockees comme une CHAINE de caracteres dont le rang i
 * correspondait au rang i du catalogue. Or la decision D-12 prevoit explicitement
 * qu'un releve absent soit remplace par celui de la veille : « la chaine continue
 * avec le releve de la veille ». Le jour ou le catalogue gagne un scrutin et ou le
 * fichier des positions echoue, les deux fichiers n'auraient plus eu la meme
 * longueur, et TOUTES les positions affichees auraient glisse d'un rang —
 * « Pour » sur un texte rejete, sur un elu nomme, sans aucun signal.
 *
 * LE CORRECTIF DU 17/09/2026 (BLOCKER M-2) ELIMINE CETTE CLASSE DE DEFAUT A LA
 * RACINE : les positions sont desormais indexees par NUMERO DE SCRUTIN, jamais
 * par un rang de tableau — une position s'identifie par le scrutin qu'elle
 * concerne, elle ne peut plus glisser. La garde qui suit verifie qu'aucun
 * fichier de positions ne reference un scrutin absent du catalogue (un
 * decalage de collecte, pas un decalage de rang) et que les deux relevés
 * portent la meme date.
 *
 * Elle vit ici, et pas dans un ecran, parce que DEUX ecrans lisent ces positions.
 * Le banc echoue si une seconde definition apparait. */
export function positionsFiables(cat, pos) {
  if (!cat || !pos || !Array.isArray(cat.scrutins) || !pos.positions) return false;
  const numeros = new Set(cat.scrutins.map(sc => sc.n));
  for (const n of Object.keys(pos.positions)) {
    if (!numeros.has(n)) return false;
  }
  /* Deux dates de relevé differentes veulent dire deux collectes differentes,
     donc un alignement qui n'est plus garanti. */
  const dCat = (cat.source && cat.source.releve_le) || "";
  const dPos = pos.releve_le || "";
  if (dCat && dPos && dCat !== dPos) return false;
  return true;
}

/* La position d'un depute sur un scrutin donne — jamais un rang de tableau.
   `pos.positions` vaut { "8434": { "PA721908": "p" }, ... } : seuls les
   scrutins SOLENNELS y figurent (BLOCKER M-2). Un depute absent de la table
   d'un scrutin n'a simplement pas vote, et ce n'est jamais represente par un
   caractere de remplissage — l'absence de cle EST l'absence de position. */
export function positionSur(pos, acteurRef, scrutinN) {
  const table = pos && pos.positions && pos.positions[scrutinN];
  return table ? table[acteurRef] : undefined;
}

/* La phrase a afficher quand la garde refuse. Elle dit ce qui se passe, elle
   n'invente pas une panne, et elle renvoie a la source officielle. */
export const REFUS_APPARIEMENT = {
  titre: "Les votes ne sont pas affichés : les deux relevés de l'Assemblée ne se correspondent pas.",
  corps: "Le catalogue des scrutins et les positions des députés ont été relevés à des"
    + " dates différentes. Plutôt que d'afficher une position qui pourrait être celle"
    + " d'un autre scrutin, Repère n'affiche rien. Le reste de l'écran est complet.",
};

/* Un decompte absent n'est JAMAIS un zero (doctrine du vide). Number(null) et
   Number("") valent 0 : on teste l'absence avant toute conversion. */
export function decompteAbsent(v) {
  return v === null || v === undefined || String(v).trim() === "" || !Number.isFinite(Number(v));
}
export function nombreDecompte(v) {
  return decompteAbsent(v) ? "—" : Number(v).toLocaleString("fr-FR");
}
export function resultatDecompteCourt(dec) {
  return [
    decompteAbsent(dec.pour) ? null : `${nombreDecompte(dec.pour)} pour`,
    decompteAbsent(dec.contre) ? null : `${nombreDecompte(dec.contre)} contre`,
    decompteAbsent(dec.abstentions) ? null : `${nombreDecompte(dec.abstentions)} abstention${Number(dec.abstentions) > 1 ? "s" : ""}`,
  ].filter(Boolean).join(" · ");
}

/* DE QUOI PARLE LE TEXTE (05/11/2026). Le dossier legislatif d'un scrutin, tel que
   l'Assemblee le publie (objet.dossierLegislatif : intitule et reference), et qui a
   demande le scrutin public (demandeur.texte). Le lien est construit sur le format
   verifie le 05/11/2026 (www.assemblee-nationale.fr/dyn/17/dossiers/<reference>) et
   seulement pour une reference de la forme publiee : jamais un lien devine.
   Retourne null quand le scrutin ne porte aucun dossier (doctrine du vide : l'ecran
   dit alors une phrase vraie et renvoie au scrutin officiel). */
const REF_DOSSIER = /^DLR5L17N\d+$/;
/* Vrai si le releve a LU le dossier de ce scrutin (marqueur dq) : alors l'absence d'intitule
   est une absence dans la source. Faux : le releve ne lisait pas encore ce champ, et
   l'ecran ne doit rien affirmer. */
export const dossierReleve = sc => !!sc && sc.dq === 1;

/* LES ETAPES DU TEXTE (05/11/2026) : les actes dates du dossier legislatif, tels que
   l'Assemblee les publie (libelles recopies, aucune reformulation). [] quand le releve
   n'en porte pas : l'ecran n'affiche alors pas la section. Une etape sans date ISO ou
   sans libelle est ecartee, jamais completee. */
export function etapesDuScrutin(sc) {
  if (!sc || !Array.isArray(sc.et)) return [];
  return sc.et
    .filter(e => e && typeof e.d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(e.d) && typeof e.l === "string" && e.l.trim())
    .map(e => ({ date: e.d, fin: typeof e.f === "string" && /^\d{4}-\d{2}-\d{2}$/.test(e.f) && e.f > e.d ? e.f : null, libelle: e.l.trim(), lien: null, ...(typeof e.c === "string" && e.c ? { code: e.c } : {}) }));
}
/* « du 15 au 18 décembre 2026 » : le mois et l'année ne se répètent pas. */
export function plageDates(debut, fin) {
  if (!fin || fin === debut) return dateFr(debut);
  const a = dateFr(debut).split(" "), b = dateFr(fin).split(" ");
  const court = a[2] !== b[2] ? a : a[1] !== b[1] ? a.slice(0, 2) : a.slice(0, 1);
  return `du ${court.join(" ")} au ${b.join(" ")}`;
}
/* Les etapes rangees par lecture et par chambre (porteur, 24/12/2026). Le libelle de la lecture est celui de l'Assemblee ;
   la chambre vient du code de l'acte (AN…, SN…, CMP…), jamais devinee : sans code, le libelle seul. La declaration
   d'urgence du Gouvernement (…-PROCACC) reste avec la lecture en cours : elle n'ouvre pas les travaux d'une chambre. */
export function phasesDuTexte(etapes) {
  const phases = [];
  for (const e of etapes) {
    const i = e.libelle.indexOf(" · "), code = e.code || "";
    const lecture = i > 0 ? e.libelle.slice(0, i) : e.libelle;
    const chambre = i > 0 ? (/^AN/.test(code) ? "Assemblée nationale · " : /^SN/.test(code) ? "Sénat · " : "") : "";
    const derniere = phases[phases.length - 1];
    let phase = /PROCACC$/.test(code) && derniere ? derniere : phases.find(p => p.titre === chambre + lecture);
    if (!phase) phases.push(phase = { titre: chambre + lecture, etapes: [] });
    phase.etapes.push({ ...e, libelle: i > 0 ? e.libelle.slice(i + 3) : e.libelle });
  }
  return phases.map(p => ({ ...p, quand: plageDates(p.etapes[0].date, p.etapes.reduce((m, e) => ((e.fin || e.date) > m ? e.fin || e.date : m), "")) }));
}
export function dossierDuScrutin(sc) {
  if (!sc || typeof sc.dl !== "string" || !sc.dl.trim()) return null;
  const ref = typeof sc.dr === "string" && REF_DOSSIER.test(sc.dr) ? sc.dr : null;
  return {
    intitule: sc.dl.trim(),
    ref,
    url: ref ? `https://www.assemblee-nationale.fr/dyn/17/dossiers/${ref}` : null,
    demandeur: typeof sc.dm === "string" && sc.dm.trim() ? sc.dm.trim() : null,
  };
}

/* La ligne de metadonnees sous le titre, sans le decompte (il est affiche en grand). */
export function metaScrutin(sc) {
  const proc = procedure(sc.t);
  const sort = sc.s === "adopté" ? "Texte adopté" : sc.s === "rejeté" ? "Texte rejeté" : "Scrutin";
  return `${sort} le ${dateFr(sc.d)}${proc ? " · " + proc.charAt(0).toUpperCase() + proc.slice(1) : ""}`;
}

/* Le statut du scrutin pour le badge : « p » si adopte (le pour l'a emporte), « c » si rejete,
   null sinon (aucun badge : on n'interprete pas un autre resultat). */
export const resultatScrutin = sc => (sc && sc.s === "adopté" ? "p" : sc && sc.s === "rejeté" ? "c" : null);

/* LE RÉSULTAT D'UN SCRUTIN (V10, 15/12/2026). Lu dans le champ publié par l'Assemblée (`s`), jamais déduit des nombres :
   une motion de censure à 166 « pour » et « 0 contre » n'est PAS adoptée (il faut la majorité absolue des membres).
   Valeurs mesurées sur les 10 427 scrutins publiés : « L'Assemblée nationale n'a pas adopté » et « l'Assemblée nationale
   a adopté ». Toute autre valeur : null, rien n'est écrit (jamais deviné). */
export function issueDuScrutin(sc) {
  const s = String((sc && sc.s) || "").trim().toLowerCase();
  if (/^l'assembl[ée]e nationale n'a pas adopt[ée]/.test(s)) return { adopte: false, libelle: "Non adopté" };
  if (/^l'assembl[ée]e nationale a adopt[ée]/.test(s)) return { adopte: true, libelle: "Adopté" };
  return null;
}

/* LA PHRASE QUI OUVRE LA FICHE D'UN SCRUTIN (porteur, 26/12/2026) : « Ce vote a adopté : l'ensemble du projet de loi … ». Le résultat vient du champ
   publié (issueDuScrutin), l'objet du titre officiel : rien n'est résumé ni inventé. « N'a pas adopté », les mots de l'Assemblée, plutôt que
   « rejeté » : une motion de censure sans majorité n'est pas rejetée par un vote contre. Résultat illisible : le titre seul. */
export function phraseDuVote(sc) {
  const issue = issueDuScrutin(sc);
  if (!issue || !(sc && sc.t)) return titreLisible(sc && sc.t);
  /* L'objet garde son article (« l'ensemble du projet de loi … »), que titreLisible retire ; la mention de procédure part, comme dans le titre. */
  let objet = String(sc.t).trim();
  const suffixe = suffixeProcedure(objet);
  if (suffixe) objet = objet.slice(0, suffixe.ouverture).trimEnd();
  return `Ce vote ${issue.adopte ? "a adopté" : "n'a pas adopté"} : ${objet.replace(/\.\s*$/, "")}`;
}

/* LE DÉCOMPTE, LISIBLE (V10, 15/12/2026). Motion de censure : seuls les votes « pour » sont recensés (Constitution,
   art. 49) ; « 0 contre » n'est pas un fait mais l'absence de décompte : il n'est jamais écrit, la note dit pourquoi.
   Le seuil n'est pas écrit en chiffres : les sièges vacants le font varier. */
export function decompteLisible(sc) {
  const dec = (sc && sc.dec) || {};
  const censure = /motion de censure/i.test(String((sc && sc.ty) || ""));
  if (censure) {
    const pour = decompteAbsent(dec.pour) ? null : nombreDecompte(dec.pour);
    return {
      phrase: pour === null ? "" : `${pour} vote${Number(dec.pour) > 1 ? "s" : ""} pour`,
      note: "Pour une motion de censure, seuls les votes « pour » sont comptés : elle n'est adoptée qu'avec la majorité absolue des membres de l'Assemblée (Constitution, article 49).",
      parts: pour === null ? [] : [{ cle: "pour", valeur: pour }],
    };
  }
  return {
    phrase: resultatDecompteCourt(dec),
    note: null,
    parts: ["pour", "contre", "abstentions"].filter(k => !decompteAbsent(dec[k])).map(k => ({ cle: k, valeur: nombreDecompte(dec[k]) })),
  };
}

/* L'ARRONDI DES POURCENTAGES D'UN VOTE (V10.1 P1-1, 15/12/2026). Mesuré : 420 pour, 0 contre, 1 abstention donnaient
 * « Pour 100 % » et « Abstention 0 % ». Une part non nulle n'est jamais « 0 % » (« moins de 1 % ») ; une part n'est
 * « 100 % » que si elle est seule (sinon « plus de 99 % »). Ailleurs, la méthode des plus forts restes : les entiers
 * affichés font 100. Aucun vote : null partout, aucun pourcentage inventé. Entrée : des nombres, dans l'ordre affiché. */
export function pourcentagesVote(nombres) {
  const n = (nombres || []).map(x => (Number(x) > 0 ? Number(x) : 0));
  const total = n.reduce((a, b) => a + b, 0);
  if (!total) return n.map(() => null);
  const brut = n.map(x => (x * 100) / total);
  const ent = brut.map(Math.floor);
  let reste = 100 - ent.reduce((a, b) => a + b, 0);
  brut.map((b, i) => ({ i, r: b - ent[i] })).sort((a, b) => b.r - a.r || a.i - b.i)
    .forEach(({ i }) => { if (reste > 0 && n[i] > 0) { ent[i]++; reste--; } });
  const nonNuls = n.filter(x => x > 0).length;
  return ent.map((p, i) => {
    if (n[i] > 0 && p === 0) return "moins de 1 %";
    if (p >= 100 && nonNuls > 1) return "plus de 99 %";
    return `${p} %`;
  });
}

/* « X DÉPUTÉS ONT VOTÉ » (V10.1 P0-2, décision du porteur du 15/12/2026). `nv` publié = nombre de VOTANTS. On l'écrit,
 * et l'effectif en exercice avec SA date (celle du fichier des groupes, pas forcément celle du vote) : deux faits.
 * Aucune soustraction : calculer des absents toucherait l'invariant 8 (ADR 0024 rédigée, non appliquée). Motion de
 * censure : seuls les « pour » sont recensés, decompteLisible le dit ; ici, rien. */
/** @param {{ nv?: string | number, ty?: string } | null} sc @param {{ membres: number, date: string } | null} [effectif] */
export function phraseVotants(sc, effectif = null) {
  if (!sc || /motion de censure/i.test(String(sc.ty || ""))) return null;
  const n = Number(sc.nv);
  if (!Number.isFinite(n) || n <= 0 || String(sc.nv ?? "").trim() === "") return null;
  const votants = n === 1 ? "1 député a voté." : `${n.toLocaleString("fr-FR").replace(/[  ]/g, " ")} députés ont voté.`;
  return effectif && effectif.membres > 0 && effectif.date
    ? `${votants} L'Assemblée compte ${effectif.membres.toLocaleString("fr-FR").replace(/[  ]/g, " ")} députés en exercice au ${dateFr(effectif.date)}.`
    : votants;
}
