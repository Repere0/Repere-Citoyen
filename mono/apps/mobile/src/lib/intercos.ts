/* Le relevé des intercommunalités (BANATIC), lié à ses règles de lecture (lib/intercos-lecture.ts). */
import RELEVE from "./intercos-idf.json";
import { lireInterco, type Releve } from "./intercos-lecture";
export { nommerEpt } from "./intercos-lecture";
const R = RELEVE as Releve;
export const SOURCE_INTERCOS = R.source;
export const intercoDe = (code: string | null | undefined) => lireInterco(R, code);
