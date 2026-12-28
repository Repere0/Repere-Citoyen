import React, { useContext } from "react";
import { DefinitionCtx } from "./definition-contexte.js";
import { MOTS } from "./mots.js";

/* `<Mot cle="circonscription">circonscription</Mot>` — le texte affiche n'a
 * pas besoin de reprendre exactement la cle (accord, majuscule) : la cle
 * sert a chercher la definition, l'enfant est ce que l'ecran veut ecrire. */
export function Mot({ cle, children }) {
  const ouvrir = useContext(DefinitionCtx);
  if (!ouvrir || !MOTS[cle]) return children;
  return (
    <button type="button" className="mot" onClick={() => ouvrir(MOTS[cle])}>
      {children}
    </button>
  );
}
