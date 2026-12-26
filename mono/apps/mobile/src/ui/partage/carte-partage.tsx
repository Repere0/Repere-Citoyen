/* CARTEPARTAGE (porteur, 03/12/2026, hotfix partage V1.2) : LA carte de partage, selon le type de contenu. Un
   seul gabarit dessous (CarteStory, 9:16, zones sûres des stories), un modèle par type :
   budget (BudgetStory), résumé d'une commune (CommuneStory), mot du dictionnaire (TermeStory). */
import type { ComponentProps } from "react";
import { BudgetStory } from "./variantes/budget.story";
import { CommuneStory } from "./variantes/commune.story";
import { TermeStory } from "./variantes/terme.story";

export type ContenuPartage =
  | ({ type: "budget" } & ComponentProps<typeof BudgetStory>)
  | ({ type: "commune" } & ComponentProps<typeof CommuneStory>)
  | ({ type: "terme" } & ComponentProps<typeof TermeStory>);

export function CartePartage(p: ContenuPartage) {
  switch (p.type) {
    case "budget": return <BudgetStory {...p} />;
    case "commune": return <CommuneStory {...p} />;
    case "terme": return <TermeStory {...p} />;
  }
}
