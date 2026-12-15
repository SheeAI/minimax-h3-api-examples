import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const flow = JSON.parse(readFileSync(new URL("video.json", import.meta.url)));
const get = (name) => flow.nodes.find((n) => n.name === name);
test("no credentials or automatic paid submission", () => {
  assert.equal(flow.active, false);
  for (const node of flow.nodes) assert.equal(node.credentials, undefined);
  const config = Function(get("Prepare").parameters.jsCode)()[0].json;
  const expr = (name) =>
    get(name).parameters.conditions.conditions[0].leftValue.slice(3, -2);
  const approve = Function("$", "$json", "return " + expr("Approved"));
  const check = () =>
    approve(() => ({ first: () => ({ json: config }) }), {
      price: { currency: "USD", amount_micros: 9750 },
    });
  assert.equal(check(), false);
  config.submissionKey = "batch-0001";
  config.approvedMicros = 9750;
  assert.equal(check(), true);
  config.currency = "CNY";
  assert.equal(check(), false);
  assert.equal(flow.connections.Approved.main[1][0].node, "Quote only");
  const pending = Function("$json", "$runIndex", "return " + expr("Pending"));
  assert.equal(pending({ status: "running" }, 178), true);
  assert.equal(pending({ status: "running" }, 179), false);
  assert.equal(pending({ status: "failed" }, 1), false);
});
test("Sheets validates the entire bounded batch before processing", () => {
  const batch = JSON.parse(
    readFileSync(new URL("sheets-to-drive.json", import.meta.url)),
  );
  const byName = (name) => batch.nodes.find((n) => n.name === name);
  const validate = Function(
    "$input",
    byName("Validate rows").parameters.jsCode,
  );
  const run = (values) => validate({ first: () => ({ json: { values } }) });
  const row = ["product-001", "fog", "https://example.org/image.png"];
  assert.throws(() => run([row, row]));
  assert.throws(() => run(Array(11).fill(row)));
  const prepared = Function(
    "$input",
    byName("Prepare").parameters.jsCode,
  )({ first: () => run([row])[0] });
  assert.equal(prepared[0].json.approvedMicros, 0);
  assert.equal(byName("Fetch video").parameters.authentication, "none");
  assert.equal(batch.connections["One row"].main[1][0].node, "Prepare");
});
