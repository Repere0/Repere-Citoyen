/* LE PIED DE PAGE (porteur, 09/12/2026, hotfix premium) : « Signaler une erreur » se déclare ici quand l'écran est dans
   une Page ; la Page le pose dans son pied, à côté de « Copier le lien ». Hors d'une Page (panneaux de l'ordinateur),
   SignalerErreur se dessine lui-même, comme avant. */
import { createContext } from "react";
export type Signalement = { contexte: string; donnee: string };
export const ContextePied = createContext<((s: Signalement | null) => void) | null>(null);
