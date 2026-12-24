/* Textes de repli des cartes de partage : repris si la capture d'image echoue.
   Ils ne portent que les valeurs passees par l'ecran appelant. */
export function messageActu({ titre, source, lien }: { titre: string; source: string; lien: string }): string {
  return [
    titre,
    ...(source ? [`Source : ${source}.`] : []),
    "",
    "Résumé Repère, à partir de la source officielle citée. Le site officiel fait foi.",
    lien,
  ].join("\n");
}

export function messageAgenda({ titre, quand, lien }: { titre: string; quand: string; lien: string | null }): string {
  return [
    `À venir au Parlement : ${titre}`,
    `${quand}.`,
    "",
    "Résumé Repère, à partir de l'agenda publié. L'agenda peut changer : le site officiel fait foi.",
    ...(lien ? [lien] : []),
  ].join("\n");
}
