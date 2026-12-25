/* CARTEPARTAGE (porteur, 03/12/2026, hotfix partage V1.2) : LA carte de partage, selon le type de contenu. Un
   seul gabarit dessous (CarteStory, 9:16, zones sûres des stories), un modèle par type :
   budget (BudgetStory), quiz (QuizStory, le score). */
import type { ComponentProps } from "react";
import { BudgetStory } from "./variantes/budget.story";
import { QuizStory } from "./variantes/quiz.story";

export type ContenuPartage =
  | ({ type: "budget" } & ComponentProps<typeof BudgetStory>)
  | ({ type: "quiz" } & ComponentProps<typeof QuizStory>);

export function CartePartage(p: ContenuPartage) {
  switch (p.type) {
    case "budget": return <BudgetStory {...p} />;
    case "quiz": return <QuizStory {...p} />;
  }
}
