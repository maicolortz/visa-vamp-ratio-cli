#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_VAMP_INPUT, evaluateVampRisk, formatVampReport } from "../src/index.mjs";

const args = process.argv.slice(2);

function printHelp() {
  console.log(`visa-vamp-ratio-cli — Offline Visa VAMP 1.50% ratio threshold monitor

Usage:
  node bin/cli.mjs --demo
  node bin/cli.mjs --demo --json
  node bin/cli.mjs --input examples/merchant-monthly.json --tc40 160 --tc15 110

Options:
  --demo                Run bundled merchant monthly snapshot
  --input <file.json>   Load custom TC05/TC40/TC15 counts JSON
  --tc05 <n>            Override settled transaction count (TC05)
  --tc40 <n>            Override fraud report count (TC40)
  --tc15 <n>            Override dispute count (TC15)
  --ce30 <n>            Override Compelling Evidence 3.0 exclusions
  --rdr <n>             Override RDR resolved exclusions
  --json                Emit structured JSON
  --help                Show this help text
`);
}

function readVal(flag) {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) return undefined;
  return args[idx + 1];
}

if (args.includes("--help") || args.includes("-h")) {
  printHelp();
  process.exit(0);
}

let input = args.includes("--demo") ? { ...DEFAULT_VAMP_INPUT } : {};
const file = readVal("--input");
if (file) {
  const loaded = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), file), "utf8"));
  input = { ...input, ...loaded };
}

for (const [f, k] of [
  ["--tc05", "settledTc05Count"],
  ["--tc40", "tc40FraudCount"],
  ["--tc15", "tc15DisputeCount"],
  ["--ce30", "ce30ExcludedCount"],
  ["--rdr", "rdrResolvedExcludedCount"],
]) {
  const v = readVal(f);
  if (v !== undefined) input[k] = Number(v);
}

if (!args.includes("--demo") && !file) {
  printHelp();
  process.exit(1);
}

const result = evaluateVampRisk(input);
if (args.includes("--json")) console.log(JSON.stringify(result, null, 2));
else console.log(formatVampReport(result));
