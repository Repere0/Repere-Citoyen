/* Les réseaux de Repère, lus dans app.json (expo.extra.reseaux), seule source. Voir reseaux-regle.ts. */
import Constants from "expo-constants";
import { reseauxValides, type Reseau } from "./reseaux-regle";

export const RESEAUX: Reseau[] = reseauxValides((Constants.expoConfig?.extra as { reseaux?: unknown } | undefined)?.reseaux);
