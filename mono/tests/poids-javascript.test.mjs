/* LE POIDS DU JAVASCRIPT SERVI (23/12/2026) : octets reçus et compression réels, sur un vrai serveur local. */
import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { brotliCompressSync } from "node:zlib";
import { mesurer, tableau } from "../scripts/poids-javascript.mjs";

const code = Buffer.from("var a = 1;\n".repeat(5000)), br = brotliCompressSync(code), H = "0123456789abcdef".repeat(2);
const site = async page => {
  const s = http.createServer((q, r) => q.url === "/" ? r.end(page) : q.url.includes("entry") ? r.writeHead(200, { "content-encoding": "br" }).end(br) : q.url.includes("commun") ? r.end(code) : r.writeHead(404).end());
  await new Promise(ok => s.listen(0, "127.0.0.1", ok)); return { s, url: `http://127.0.0.1:${s.address().port}` };
};

test("poids : octets reçus, décompressés, compression de chaque script ; un script non compressé se voit", async () => {
  const { s, url } = await site(`<script>1</script><script src="/x/entry-${H}.js" defer></script><script src="/x/commun-${H}.js" defer></script>`);
  try {
    assert.deepEqual(await mesurer(url), [{ nom: "entry", recu: br.length, brut: code.length, compression: "br" }, { nom: "commun", recu: code.length, brut: code.length, compression: "aucune" }]);
  } finally { s.close(); }
  assert.match(tableau([{ nom: "entry", recu: 2048, brut: 10240, compression: "br" }]), /\| \*\*Total\*\* \| 2 Ko \| 10 Ko \|/);
});

test("poids : script absent ou page sans script, une erreur et jamais un zéro", async () => {
  for (const page of [`<script src="/x/perdu-${H}.js"></script>`, "<p>rien</p>"]) { const { s, url } = await site(page); try { await assert.rejects(mesurer(url)); } finally { s.close(); } }
});
