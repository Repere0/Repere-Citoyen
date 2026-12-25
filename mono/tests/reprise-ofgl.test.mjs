/* 25/12/2026 : un refus passager de l'OFGL (HTTP 401) ne fait plus abandonner le relevé des comptes ; une adresse fausse échoue tout de suite. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const jouer = codes => spawnSync("python3", ["-c", `
import sys, io, urllib.error, urllib.request
sys.path.insert(0, ${JSON.stringify(fileURLToPath(new URL("../../outils", import.meta.url)))}); sys.argv = ["ofgl.py"]
import ofgl
codes = ${JSON.stringify(codes)}; pauses = []; appels = []
def ouvrir(req, timeout=None):
    appels.append(1); c = codes.pop(0)
    if c != 200: raise urllib.error.HTTPError(req.full_url, c, "essai", {}, None)
    return io.BytesIO(b'{"ok": 1}')
urllib.request.urlopen = ouvrir; ofgl.time.sleep = pauses.append
try: r = ofgl.lire("/x")
except urllib.error.HTTPError as e: r = e.code
print("RESULTAT", r, len(appels), pauses)`], { encoding: "utf8" });
const fin = r => (/RESULTAT .*/.exec(r.stdout) || [r.stderr])[0];
test("deux refus passagers, puis la réponse", () => assert.equal(fin(jouer([401, 503, 200])), "RESULTAT {'ok': 1} 3 [10, 30]"));
test("quatre refus : l'échec est rendu, la chaîne avertit comme avant", () => assert.equal(fin(jouer([401, 401, 401, 401])), "RESULTAT 401 4 [10, 30, 60]"));
test("adresse fausse : un seul essai", () => assert.equal(fin(jouer([404])), "RESULTAT 404 1 []"));
