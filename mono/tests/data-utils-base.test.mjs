import test from "node:test";
import assert from "node:assert/strict";
import { adresseIndex, BASE_DONNEES, configurerBase } from "../packages/data-utils/src/client.js";

test("configurerBase retire les slashs finaux et conserve les adresses", () => {
  configurerBase("/data///");
  assert.equal(BASE_DONNEES, "/data");
  assert.equal(adresseIndex(), "/data/index.json");
  configurerBase("/data");
});
