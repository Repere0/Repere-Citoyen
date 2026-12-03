/* CARTEPARTAGE (porteur, 03/12/2026, hotfix partage V1.2) : LA carte de partage, selon le type de contenu. Un
   seul gabarit dessous (CarteStory, 9:16, zones sûres des stories), un modèle par type :
   vote (VoteStory), budget (BudgetStory), actu ou agenda (ActuStory, l'affiche), quiz (QuizStory, le score). */
import type { ComponentProps } from "react";
import { ActuStory } from "./variantes/actu.story";
import { BudgetStory } from "./variantes/budget.story";
import { QuizStory } from "./variantes/quiz.story";
import { VoteStory } from "./variantes/vote.story";

export type ContenuPartage =
  | ({ type: "vote" } & ComponentProps<typeof VoteStory>)
  | ({ type: "budget" } & ComponentProps<typeof BudgetStory>)
  | ({ type: "actu" } & ComponentProps<typeof ActuStory>)
  | ({ type: "quiz" } & ComponentProps<typeof QuizStory>);

export function CartePartage(p: ContenuPartage) {
  switch (p.type) {
    case "vote": return <VoteStory {...p} />;
    case "budget": return <BudgetStory {...p} />;
    case "actu": return <ActuStory {...p} />;
    case "quiz": return <QuizStory {...p} />;
  }
}
