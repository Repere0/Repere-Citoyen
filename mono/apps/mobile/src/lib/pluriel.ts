/* LE PLURIEL D'UN COMPTE (audit du 29/12/2026) : « 1 restantes », « 1 familles sur 29 », « 1 autres » pouvaient s'écrire. En
 * français, 0 et 1 prennent le singulier. Une seule règle, pour tout compte affiché qui peut valoir 0 ou 1. */
export const accorder = (n: number, singulier: string, pluriel: string) => (n > 1 ? pluriel : singulier);
export const compte = (n: number, singulier: string, pluriel: string, nombre: (x: number) => string = x => String(x)) => `${nombre(n)} ${accorder(n, singulier, pluriel)}`;
