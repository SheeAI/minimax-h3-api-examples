import test from "node:test";
import assert from "node:assert/strict";
import { run } from "./vgenv-node/cli.mjs";
import { writeFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Client from "./vgenv-node/index.mjs";
test("V3 estimate never creates", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (url, req) => {
    calls++;
    assert.equal(url, "https://api.vgenv.com/v3/videos/quote");
    assert.equal(JSON.parse(req.body).model, "base");
    return Response.json({ price: { currency: "USD", amount_micros: 19500 } });
  });
  const c = new Client({ apiKey: "fixture" });
  await run(["estimate", "--duration", "10", "--count", "100"], c, (x) =>
    assert.equal(x.total, 1.95),
  );
  await assert.rejects(run(["estimate", "--submit", "valid-key"], c));
  await assert.rejects(run(["generate", "--duration", "1"], c));
  assert.equal(calls, 1);
});
test("only submit after all quotes, stable keys", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "batch-"));
  t.after(() => rm(dir, { recursive: true }));
  const f = join(dir, "shots.jsonl");
  await writeFile(f, '{"prompt":"a"}\n{"prompt":"b"}');
  const keys = [];
  let currency = "CNY";
  const c = {
    quoteVideo: ({ prompt }) => ({
      price: { amount_micros: 10, currency: prompt === "a" ? "USD" : currency },
    }),
    createVideo: (_, o) => ({ id: keys.push(o.idempotencyKey) }),
  };
  const go = () => run(["batch", f, "--submit", "batch-123"], c, () => {});
  await assert.rejects(go());
  assert.deepEqual(keys, []);
  currency = "USD";
  await go();
  await go();
  assert.deepEqual(keys, [
    "batch-123-1",
    "batch-123-2",
    "batch-123-1",
    "batch-123-2",
  ]);
});
test("public budget does not send credentials or prompt", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, "https://api.vgenv.com/v1/billing/config");
    assert.equal(init.headers, undefined);
    assert.equal(init.body, undefined);
    return Response.json({
      models: {
        standard: {
          products: {
            swift: {
              displayUnitPriceMicrosByResolution: { "768p": { USD: 1950 } },
            },
          },
        },
      },
    });
  });
  await run(["estimate", "--duration", "10", "--count", "100"], null, (r) =>
    assert.equal(r.total, 1.95),
  );
});
