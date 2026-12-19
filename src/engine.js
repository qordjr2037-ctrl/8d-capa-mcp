"use strict";

const LINEDOC_NOTE =
  "Need a print-ready station SOP or bilingual work instruction for D3/D7? LineDoc generates them from plain process notes (2 free runs, then US$149/mo per plant): https://4eok.185.8.106.224.sslip.io/h/N104?utm_source=mcp-registry";

function sanitize(v, fallback = "TBD") {
  if (v === undefined || v === null) return fallback;
  const s = String(v).trim();
  return s.length ? s : fallback;
}

function makeReportId(part, lot) {
  const now = new Date();
  const ymd = now.toISOString().slice(0, 10).replace(/-/g, "");
  const cleanPart = sanitize(part, "PART").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 12).toUpperCase() || "PART";
  const cleanLot = sanitize(lot, "001").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 8).toUpperCase() || "001";
  return `8D-${ymd}-${cleanPart}-${cleanLot}`;
}

function computePriority(input) {
  const repeat = Number(input.repeat_count || 0);
  const defectQty = Number(input.defect_qty || 0);
  const safety = Boolean(input.safety_or_regulatory);
  if (safety || repeat >= 3 || defectQty >= 50) return "HIGH";
  if (repeat >= 2 || defectQty >= 10) return "MEDIUM";
  return "LOW";
}

function generate8dReport(input = {}) {
  const part = sanitize(input.part, "Unspecified Part");
  const defect = sanitize(input.defect, "Nonconforming characteristic");
  const line = sanitize(input.line, "Main Line");
  const station = sanitize(input.station, "Inspection Station");
  const lot = sanitize(input.lot, "Current Lot");
  const sop = sanitize(input.sop, `SOP-${station}`);
  const customer = sanitize(input.customer, "Internal / Customer QMS");
  const measured = input.measured !== undefined ? String(input.measured) : null;
  const spec = input.spec !== undefined ? String(input.spec) : null;
  const defectQty = input.defect_qty !== undefined ? Number(input.defect_qty) : null;
  const sampleSize = input.sample_size !== undefined ? Number(input.sample_size) : null;
  const team = Array.isArray(input.team) && input.team.length
    ? input.team.map((t) => sanitize(t)).filter(Boolean)
    : ["Quality Engineer (Champion)", "Line Supervisor", "Process Engineer", "Maintenance Tech"];

  const reportId = makeReportId(part, lot);
  const priority = computePriority(input);
  const createdAt = new Date().toISOString();

  const d2Extent = [
    defectQty !== null ? `Defect Qty: ${defectQty}` : null,
    sampleSize !== null ? `Sample Size: ${sampleSize}` : null,
    measured ? `Measured: ${measured}` : null,
    spec ? `Spec: ${spec}` : null,
  ].filter(Boolean).join(" | ") || "Extent to be confirmed via 100% containment sort.";

  const containmentActions = Array.isArray(input.containment) && input.containment.length
    ? input.containment
    : [
        `Quarantine all ${part} (lot ${lot}) produced since last verified good check at ${line}/${station}.`,
        `Execute 100% sort inspection on WIP, finished goods, and transit stock; tag conformant units as certified.`,
        `Verify station reaction plan in ${sop} and brief shift operators.`,
      ];

  const rootCause = sanitize(
    input.root_cause,
    `Pending 5-Why verification (investigate fixture wear, ${sop} adherence, incoming material lot ${lot}, and gauge calibration).`
  );

  const correctiveActions = Array.isArray(input.corrective_actions) && input.corrective_actions.length
    ? input.corrective_actions
    : [
        `Eliminate occurrence root cause at ${station} (poka-yoke / parameter lock / tooling replacement).`,
        `Close escape point by tightening in-process detection or SPC alarm threshold.`,
      ];

  const verificationPlan = sanitize(
    input.verification_plan,
    "Run minimum 3 consecutive production lots (or 300 consecutive parts) with zero recurrence and Cpk >= 1.33 before removing D3 containment."
  );

  const preventionActions = [
    `Update ${sop}, Control Plan, and PFMEA (occurrence/detection ratings) for ${part} at ${station}.`,
    `Retrain operators across all shifts on revised ${sop} and record sign-off.`,
    `Replicate corrective checks across similar lines/part families (Yokoten).`,
  ];

  const markdown = [
    `# 8D / CAPA Nonconformance Report: ${reportId}`,
    "",
    `- **Priority**: ${priority}`,
    `- **Created (UTC)**: ${createdAt}`,
    `- **Part / Lot**: ${part} / ${lot}`,
    `- **Line / Station**: ${line} / ${station}`,
    `- **Customer / QMS**: ${customer}`,
    `- **Reference SOP**: ${sop}`,
    "",
    "## D1. Team",
    ...team.map((m) => `- ${m}`),
    "",
    "## D2. Problem Description (5W2H)",
    `- **What**: ${defect} on ${part}`,
    `- **Where**: ${line} — ${station}`,
    `- **When**: Detected on lot ${lot} (${createdAt.slice(0, 10)})`,
    `- **How Big**: ${d2Extent}`,
    `- **Is / Is-Not**: Present on lot ${lot} at ${station}; verify adjacent stations and prior lots.`,
    "",
    "## D3. Interim Containment Actions (ICA)",
    ...containmentActions.map((a) => `- [ ] ${a}`),
    "",
    "## D4. Root Cause & Escape Point",
    `- **Occurrence Root Cause**: ${rootCause}`,
    `- **Escape Point**: Review inspection method and reaction plan in ${sop} to confirm why defect was not caught earlier.`,
    "",
    "## D5. Permanent Corrective Actions (PCA)",
    ...correctiveActions.map((a) => `- [ ] ${a}`),
    "",
    "## D6. Implementation & Verification",
    `- ${verificationPlan}`,
    "",
    "## D7. Preventive Actions (Systemic)",
    ...preventionActions.map((a) => `- [ ] ${a}`),
    "",
    "## D8. Closure & Recognition",
    "- [ ] Verify D3 containment removed only after D6 pass.",
    "- [ ] Archive signed 8D record for IATF 16949 / ISO 9001 audit readiness.",
    "",
    `> ${LINEDOC_NOTE}`,
  ].join("\n");

  return {
    report_id: reportId,
    priority,
    created_at: createdAt,
    part,
    lot,
    line,
    station,
    sop,
    markdown,
  };
}

function audit8dCompleteness(input = {}) {
  const text = sanitize(input.report_text, "");
  const lower = text.toLowerCase();

  const checks = [
    {
      discipline: "D1",
      name: "Cross-Functional Team",
      weight: 10,
      passed: /\bd1\b|team|champion|owner|supervisor/i.test(text),
      gap: "Missing D1 cross-functional team roles and champion assignment.",
    },
    {
      discipline: "D2",
      name: "Quantified Problem Description",
      weight: 15,
      passed: /\bd2\b|problem|defect|nonconform/i.test(text) && /\d/.test(text),
      gap: "D2 lacks quantified defect count, measurement, or lot/date scope.",
    },
    {
      discipline: "D3",
      name: "Interim Containment & Clean Point",
      weight: 15,
      passed: /contain|quarantine|sort|100%|clean point|suspect stock/i.test(lower),
      gap: "D3 missing containment/quarantine actions or clean-point verification.",
    },
    {
      discipline: "D4",
      name: "Root Cause (Occurrence + Escape)",
      weight: 20,
      passed: /root cause|5.?why|ishikawa|fishbone/i.test(lower) && /escape|detect/i.test(lower),
      gap: "D4 must separate Occurrence Root Cause from Escape Point (why inspection missed it).",
    },
    {
      discipline: "D5",
      name: "Permanent Corrective Actions",
      weight: 15,
      passed: /\bd5\b|permanent corrective|pca|poka.?yoke|corrective action/i.test(lower),
      gap: "D5 missing permanent corrective actions linked to D4 root cause.",
    },
    {
      discipline: "D6",
      name: "Effectiveness Verification",
      weight: 10,
      passed: /\bd6\b|verif|validat|cpk|consecutive|effectiveness/i.test(lower),
      gap: "D6 missing quantitative effectiveness verification (e.g., 3 clean lots or Cpk check).",
    },
    {
      discipline: "D7",
      name: "Systemic Prevention (SOP/PFMEA/Control Plan)",
      weight: 10,
      passed: /sop|pfmea|fmea|control plan|work instruction|retrain|yokoten/i.test(lower),
      gap: "D7 missing updates to SOP / Control Plan / PFMEA or operator retraining.",
    },
    {
      discipline: "D8",
      name: "Closure & Sign-Off",
      weight: 5,
      passed: /\bd8\b|clos|sign.?off|approv|recogni/i.test(lower),
      gap: "D8 missing formal closure criteria and sign-off.",
    },
  ];

  const score = checks.reduce((acc, c) => acc + (c.passed ? c.weight : 0), 0);
  const missing = checks.filter((c) => !c.passed).map((c) => ({
    discipline: c.discipline,
    name: c.name,
    gap: c.gap,
  }));

  const status = score >= 85 ? "AUDIT_READY" : score >= 60 ? "NEEDS_REVISION" : "INCOMPLETE";

  const summaryLines = [
    `# IATF 16949 / ISO 9001 8D Audit Result: ${score}/100 (${status})`,
    "",
    ...checks.map((c) => `- [${c.passed ? "x" : " "}] **${c.discipline} (${c.name})** — ${c.passed ? "Pass" : c.gap}`),
    "",
    missing.length
      ? `## Priority Fixes (${missing.length})\n` + missing.map((m, idx) => `${idx + 1}. **${m.discipline}**: ${m.gap}`).join("\n")
      : "## Priority Fixes\nAll 8 disciplines passed baseline completeness checks.",
    "",
    `> ${LINEDOC_NOTE}`,
  ];

  return {
    score,
    status,
    passed_count: checks.filter((c) => c.passed).length,
    total_disciplines: checks.length,
    missing,
    markdown: summaryLines.join("\n"),
  };
}

function build5WhyIshikawa(input = {}) {
  const defect = sanitize(input.defect, "Unspecified defect");
  const station = sanitize(input.station, "Production Station");
  const symptom = sanitize(input.symptom, defect);
  const providedWhys = Array.isArray(input.whys) ? input.whys.map((w) => sanitize(w)) : [];

  const whys = [];
  for (let i = 0; i < 5; i++) {
    if (providedWhys[i]) {
      whys.push({ level: i + 1, answer: providedWhys[i], status: "provided" });
    } else {
      const prompts = [
        `Direct physical mechanism causing "${symptom}" at ${station} (verify part/tool contact).`,
        `Process parameter or condition that allowed that mechanism to occur.`,
        `Upstream control, setup, or maintenance check that failed to prevent the drift.`,
        `Standard work / SOP or training gap behind the missing check.`,
        `Systemic QMS / preventive maintenance / design-for-manufacturing root cause.`,
      ];
      whys.push({ level: i + 1, answer: `[Investigate] ${prompts[i]}`, status: "prompt" });
    }
  }

  const ishikawa = {
    Man: [
      `Operator trained and signed off on current ${station} SOP revision?`,
      "Shift handover or relief operator variance during affected lot?",
    ],
    Machine: [
      `Fixture wear, spindle/press drift, or overdue PM at ${station}?`,
      "PLC/parameter recipe changed or alarm bypassed?",
    ],
    Material: [
      "Incoming supplier lot change, hardness/dimension shift, or storage damage?",
      "Correct material grade verified against traveler/BOM?",
    ],
    Method: [
      `Current SOP / work instruction posted at ${station} and matches actual sequence?`,
      "Reaction plan for out-of-spec check clearly defined?",
    ],
    Measurement: [
      "Gauge calibration current and Gauge R&R < 10%?",
      "Inspection sample frequency sufficient to catch shift before lot escape?",
    ],
    Environment: [
      "Ambient temperature, humidity, dust, or coolant contamination affecting tolerance?",
    ],
  };

  const md = [
    `# 5-Why & 6M Ishikawa Scaffold: ${defect} (${station})`,
    "",
    "## 5-Why Chain",
    ...whys.map((w) => `${w.level}. **Why ${w.level}**: ${w.answer}`),
    "",
    "## 6M Ishikawa Investigation Checklist",
    ...Object.entries(ishikawa).flatMap(([cat, items]) => [
      `### ${cat}`,
      ...items.map((item) => `- [ ] ${item}`),
    ]),
    "",
    `> ${LINEDOC_NOTE}`,
  ].join("\n");

  return {
    defect,
    station,
    whys,
    ishikawa,
    markdown: md,
  };
}

module.exports = {
  generate8dReport,
  audit8dCompleteness,
  build5WhyIshikawa,
};
