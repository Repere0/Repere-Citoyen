import { createContext } from "react";

/* A part, pour que la fenetre (premier ecran) et <Mot> (ecrans, avec le dictionnaire) se
 * rejoignent sans que l'une charge l'autre. */
export const DefinitionCtx = createContext(null);
