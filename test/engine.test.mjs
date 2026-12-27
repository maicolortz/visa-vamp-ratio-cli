import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_VAMP_INPUT, evaluateVampRisk } from "../src/index.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CLI = path.join(ROOT, "bin", "cli.mjs");

test("computes gross and net VAMP ratios with CE3.0 and RDR exclusions", () => {
  const res = evaluateVampRisk(DEFAULT_VAMP_INPUT);
  assert.equal(res.counts.grossEvents, 198);
  assert.equal(res.counts.netCountedEvents, 175);
  assert.equal(res.ratios.netRatioPct, 1.1824);
  assert.equal(res.status, "EARLY_WARNING");
});

test("flags EXCESSIVE_BREACH at or above 1.50% and computes clean tx needed", () => {
  const res = evaluateVampRisk({
    ...DEFAULT_VAMP_INPUT,
    tc40FraudCount: 160,
    tc15DisputeCount: 110,
    ce30ExcludedCount: 10,
    rdrResolvedExcludedCount: 5,
  });
  assert.equal(res.status, "EXCESSIVE_BREACH");
  assert.ok(res.headroom.headroomEvents < 0);
  assert.ok(res.headroom.additionalCleanTxNeeded > 0);
});

test("clamps exclusions so net counted events never turn negative", () => {
  const res = evaluateVampRisk({
    ...DEFAULT_VAMP_INPUT,
    tc40FraudCount: 5,
    tc15DisputeCount: 5,
    ce30ExcludedCount: 20,
    rdrResolvedExcludedCount: 10,
  });
  assert.equal(res.counts.netCountedEvents, 0);
  assert.equal(res.status, "HEALTHY");
});

test("CLI --demo, --json, and --input work cleanly", () => {
  const out = execFileSync("node", [CLI, "--demo"], { encoding: "utf8" });
  assert.match(out, /EARLY_WARNING/);
  assert.match(out, /1\.18%/);

  const parsed = JSON.parse(
    execFileSync("node", [CLI, "--input", "examples/merchant-monthly.json", "--tc40", "200", "--json"], {
      cwd: ROOT,
      encoding: "utf8",
    })
  );
  assert.equal(parsed.status, "EXCESSIVE_BREACH");
});
