/* Le module de fichiers du téléphone, remplacé sur le web par metro.config.js (23/12/2026). Le web garde ses réglages dans
 * localStorage et ses données dans IndexedDB : appeler ces classes ici serait une erreur, elles le disent. */
const absent = () => { throw new Error("expo-file-system : réservé au téléphone"); };
export class File { constructor() { absent(); } }
export class Directory { constructor() { absent(); } }
export const Paths = {};
