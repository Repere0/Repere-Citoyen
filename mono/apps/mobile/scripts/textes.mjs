/* Tous les textes publics réunis, pour les pages écrites à la construction (sans-js.mjs, seo.mjs). */
import ENGAGEMENTS from "../src/lib/textes-publics.json" with { type: "json" };
import correction from "../src/lib/textes/correction.json" with { type: "json" };
import incidents from "../src/lib/textes/incidents.json" with { type: "json" };
import accessibilite from "../src/lib/textes/accessibilite.json" with { type: "json" };
import gouvernance from "../src/lib/textes/gouvernance.json" with { type: "json" };
import convention from "../src/lib/textes/convention.json" with { type: "json" };
import kitMedia from "../src/lib/textes/kit-media.json" with { type: "json" };
export default { ...ENGAGEMENTS, correction, incidents, accessibilite, gouvernance, convention, "kit-media": kitMedia };
