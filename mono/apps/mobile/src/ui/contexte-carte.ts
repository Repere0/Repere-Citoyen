/* Une ligne d'action sait où elle est posée (porteur, 26/12/2026) : seule sur le sol, elle a sa surface ; dans une carte ou un groupe, elle n'en ajoute pas. */
import { createContext } from "react";
export const DansUneCarte = createContext<null | "carte" | "groupe">(null);
