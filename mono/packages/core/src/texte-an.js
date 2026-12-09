/* @repere/core — LE TEXTE BRUT D'UN CHAMP DE L'ASSEMBLÉE (09/12/2026, déplacé de l'écran du Parlement).
 * Les archives des questions contiennent du HTML. Repère n'affiche jamais une balise : il retire la présentation,
 * sans reconstituer ni résumer le contenu. Deux précautions (CodeQL, PR #99) :
 *   - on retire les balises jusqu'à ce qu'il n'en reste plus (« <scr<script>ipt> » ne doit rien laisser) ;
 *   - « &amp; » est décodé en DERNIER, une seule fois : « &amp;lt; » reste « &lt; », il ne devient pas « < ».
 * Le résultat s'affiche toujours comme du texte, jamais comme du HTML. */
export function texteSansBalises(valeur) {
  if (!valeur) return null;
  let x = String(valeur).replace(/<br\s*\/?>/gi, "\n").replace(/<\/p>/gi, "\n\n");
  for (let avant = null; avant !== x;) { avant = x; x = x.replace(/<[^<>]*>/g, ""); }
  x = x.replace(/[<>]/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "‹")
    .replace(/&gt;/gi, "›")
    .replace(/&#(\d+);/g, (_, n) => { const c = String.fromCharCode(Number(n)); return c === "<" ? "‹" : c === ">" ? "›" : c; })
    .replace(/&amp;/gi, "&");
  return x.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim() || null;
}
