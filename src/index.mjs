/**
 * Visa VAMP (Visa Acquirer Monitoring Program) Ratio Monitor.
 * Computes combined (TC40 fraud + TC15 disputes - qualifying exclusions) / TC05 settled
 * transactions against the 1.50% excessive merchant threshold and headroom count,
 * plus card-enumeration attack ratio diagnostics. Zero external dependencies.
 */

export const DEFAULT_VAMP_INPUT = Object.freeze({
  merchantName: "BrightLeaf Direct Commerce",
  period: "2026-11",
  settledTc05Count: 14800,
  tc40FraudCount: 112,
  tc15DisputeCount: 86,
  ce30ExcludedCount: 14,
  rdrResolvedExcludedCount: 9,
  enumerationAttackCount: 32,
  merchantThresholdPct: 1.5,
  earlyWarningPct: 1.1,
  avgDisputeFeeUsd: 15,
});

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

export function evaluateVampRisk(rawInput = {}) {
  const i = { ...DEFAULT_VAMP_INPUT, ...rawInput };

  const tc05 = Math.max(1, Math.floor(Number(i.settledTc05Count) || 1));
  const tc40 = Math.max(0, Math.floor(Number(i.tc40FraudCount) || 0));
  const tc15 = Math.max(0, Math.floor(Number(i.tc15DisputeCount) || 0));
  const ce30 = Math.max(0, Math.floor(Number(i.ce30ExcludedCount) || 0));
  const rdr = Math.max(0, Math.floor(Number(i.rdrResolvedExcludedCount) || 0));
  const enumCount = Math.max(0, Math.floor(Number(i.enumerationAttackCount) || 0));

  const thresholdPct = Math.max(0.1, Number(i.merchantThresholdPct) || 1.5);
  const earlyWarningPct = Math.max(0.1, Number(i.earlyWarningPct) || 1.1);
  const avgFeeUsd = Math.max(0, Number(i.avgDisputeFeeUsd) || 15);

  const grossEvents = tc40 + tc15;
  const totalExclusions = Math.min(grossEvents, ce30 + rdr);
  const netCountedEvents = grossEvents - totalExclusions;

  const grossRatioPct = round2((grossEvents / tc05) * 10000) / 100;
  const netRatioPct = round2((netCountedEvents / tc05) * 10000) / 100;
  const enumerationRatioPct = round2((enumCount / tc05) * 10000) / 100;

  const maxAllowedEvents = Math.floor((tc05 * thresholdPct) / 100);
  const headroomEvents = maxAllowedEvents - netCountedEvents;
  const additionalCleanTxNeeded =
    netRatioPct >= thresholdPct ? Math.ceil((netCountedEvents * 100) / thresholdPct) - tc05 : 0;

  let status = "HEALTHY";
  if (netRatioPct >= thresholdPct) status = "EXCESSIVE_BREACH";
  else if (netRatioPct >= earlyWarningPct) status = "EARLY_WARNING";

  const minVolumeCheckMet = netCountedEvents >= 1500;
  const estimatedDisputeFeeUsd = round2(tc15 * avgFeeUsd);

  const actions = [];
  if (status === "EXCESSIVE_BREACH") {
    actions.push(
      `Net VAMP ratio (${netRatioPct.toFixed(2)}%) meets or exceeds ${thresholdPct.toFixed(2)}%. Reduce net events by ${Math.abs(headroomEvents)} or add ${additionalCleanTxNeeded} clean TC05 settlements.`
    );
  } else if (status === "EARLY_WARNING") {
    actions.push(
      `Net VAMP ratio (${netRatioPct.toFixed(2)}%) is inside the early-warning zone. Only ${headroomEvents} event(s) of headroom remain before ${thresholdPct.toFixed(2)}%.`
    );
  }
  if (enumerationRatioPct >= 0.2) {
    actions.push(
      `Enumeration signals are ${enumerationRatioPct.toFixed(2)}% of settled volume. Enable bot/rate limits on checkout endpoints.`
    );
  }
  if (!minVolumeCheckMet) {
    actions.push(
      `Net counted events (${netCountedEvents}) are below 1,500 monthly enforcement floor, though acquirers may still apply internal risk rules.`
    );
  }

  return {
    merchantName: i.merchantName,
    period: i.period,
    counts: {
      settledTc05Count: tc05,
      tc40FraudCount: tc40,
      tc15DisputeCount: tc15,
      grossEvents,
      ce30ExcludedCount: ce30,
      rdrResolvedExcludedCount: rdr,
      totalExclusions,
      netCountedEvents,
      enumerationAttackCount: enumCount,
    },
    ratios: {
      grossRatioPct,
      netRatioPct,
      merchantThresholdPct: thresholdPct,
      earlyWarningPct,
      enumerationRatioPct,
    },
    headroom: {
      maxAllowedEvents,
      headroomEvents,
      additionalCleanTxNeeded,
      minVolumeThresholdReached: minVolumeCheckMet,
    },
    exposure: {
      estimatedDisputeFeeUsd,
    },
    status,
    actions,
  };
}

export function formatVampReport(res) {
  const lines = [
    `Visa VAMP Ratio Monitor — ${res.merchantName} (${res.period})`,
    `Status: ${res.status} | Net Ratio: ${res.ratios.netRatioPct.toFixed(2)}% (Threshold: ${res.ratios.merchantThresholdPct.toFixed(2)}%)`,
    "=".repeat(68),
    `  Settled Transactions (TC05):    ${res.counts.settledTc05Count.toLocaleString()}`,
    `  TC40 Fraud Reports:             ${res.counts.tc40FraudCount}`,
    `  TC15 Dispute / Chargebacks:     ${res.counts.tc15DisputeCount}`,
    `  Qualifying Exclusions (CE3/RDR):-${res.counts.totalExclusions}`,
    `  Net Counted VAMP Events:        ${res.counts.netCountedEvents}`,
    "-".repeat(68),
    `  Gross Ratio (pre-exclusion):    ${res.ratios.grossRatioPct.toFixed(2)}%`,
    `  Net VAMP Ratio:                 ${res.ratios.netRatioPct.toFixed(2)}%`,
    `  Headroom to ${res.ratios.merchantThresholdPct.toFixed(2)}% Cap:        ${res.headroom.headroomEvents} event(s)`,
    `  Estimated Dispute Fees:         $${res.exposure.estimatedDisputeFeeUsd.toFixed(2)} USD`,
    `  Enumeration Ratio:              ${res.ratios.enumerationRatioPct.toFixed(2)}%`,
  ];
  if (res.actions.length > 0) {
    lines.push("", "Risk Notes:");
    for (const a of res.actions) lines.push(`  [!] ${a}`);
  }
  lines.push(
    "",
    "Browser Monitor & Offline Pack ($0.00 USD / $49.00 USD): https://tools.universomaoai.com/tools/visa-vamp-monitor/"
  );
  return lines.join("\n");
}
