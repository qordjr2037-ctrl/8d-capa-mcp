"use strict";

const SHEETBOT_NOTE =
  "Need automated multi-tab sheet rollups, header normalization, deduplication & scheduled email digests across Excel/Google Sheets? See SheetBot Recipes: https://4eok.185.8.106.224.sslip.io/h/O105?utm_source=mcp-registry&utm_medium=tool_output";

function sanitize(val, fallback = "") {
  if (val === undefined || val === null) return fallback;
  return String(val).trim() || fallback;
}

function generateExcelFormula(input = {}) {
  const task = sanitize(input.task, "xlookup").toLowerCase();
  const lookupCol = sanitize(input.lookup_col, "A2");
  const lookupRange = sanitize(input.lookup_range, "Sheet2!$A$2:$A$1000");
  const returnRange = sanitize(input.return_range, "Sheet2!$B$2:$B$1000");
  const criteriaRange = sanitize(input.criteria_range, "B$2:B$1000");
  const criteria = sanitize(input.criteria, '"Active"');
  const sumRange = sanitize(input.sum_range, "C$2:C$1000");
  const notFound = sanitize(input.not_found, '"Not Found"');
  const delimiter = sanitize(input.delimiter, '","');

  let excel = "";
  let sheets = "";
  let explanation = "";
  let pitfalls = [];

  if (task === "xlookup" || task === "lookup" || task === "vlookup") {
    excel = `=XLOOKUP(${lookupCol}, ${lookupRange}, ${returnRange}, ${notFound}, 0)`;
    sheets = `=IFNA(XLOOKUP(${lookupCol}, ${lookupRange}, ${returnRange}, ${notFound}, 0), ${notFound})`;
    explanation = `Looks up ${lookupCol} in ${lookupRange} with exact match (0) and returns the corresponding value from ${returnRange}, falling back to ${notFound}.`;
    pitfalls = [
      "Ensure lookup_range and return_range have identical row counts.",
      "For legacy Excel 2019/2016 without XLOOKUP, use =IFERROR(INDEX(" + returnRange + ", MATCH(" + lookupCol + ", " + lookupRange + ", 0)), " + notFound + ").",
    ];
  } else if (task === "index_match") {
    excel = `=IFERROR(INDEX(${returnRange}, MATCH(${lookupCol}, ${lookupRange}, 0)), ${notFound})`;
    sheets = excel;
    explanation = `Classic exact-match INDEX/MATCH compatible with all Excel versions and Google Sheets.`;
    pitfalls = [
      "Lock ranges with $ signs before dragging down.",
      "Check for leading/trailing spaces using TRIM if unexpected #N/A occurs.",
    ];
  } else if (task === "sumifs" || task === "sumif") {
    excel = `=SUMIFS(${sumRange}, ${criteriaRange}, ${criteria})`;
    sheets = excel;
    explanation = `Sums ${sumRange} where ${criteriaRange} matches ${criteria}.`;
    pitfalls = [
      "All range arguments in SUMIFS must have the exact same dimensions.",
      "Numeric strings stored as text will be skipped by SUMIFS.",
    ];
  } else if (task === "countifs" || task === "countif") {
    excel = `=COUNTIFS(${criteriaRange}, ${criteria})`;
    sheets = excel;
    explanation = `Counts rows where ${criteriaRange} satisfies ${criteria}.`;
    pitfalls = [
      "Wrap comparison operators in quotes, e.g. \">100\" or \">=\"&D1.",
    ];
  } else if (task === "dedupe" || task === "unique") {
    excel = `=SORT(UNIQUE(FILTER(${lookupRange}, ${lookupRange}<>"")))`;
    sheets = `=SORT(UNIQUE(FILTER(${lookupRange}, ${lookupRange}<>"")))`;
    explanation = `Extracts non-blank unique values from ${lookupRange} and sorts them ascending.`;
    pitfalls = [
      "Leave empty cells below the formula so the dynamic array can spill without #SPILL! / #REF! error.",
    ];
  } else if (task === "text_split" || task === "split") {
    excel = `=TEXTSPLIT(TRIM(${lookupCol}), ${delimiter})`;
    sheets = `=SPLIT(TRIM(${lookupCol}), ${delimiter})`;
    explanation = `Splits ${lookupCol} across columns using delimiter ${delimiter}.`;
    pitfalls = [
      "Excel 365 uses TEXTSPLIT; Google Sheets uses SPLIT.",
      "Wrap with INDEX(..., 1) if you only need the first token.",
    ];
  } else if (task === "date_diff" || task === "business_days") {
    excel = `=NETWORKDAYS(${lookupCol}, ${criteria})`;
    sheets = excel;
    explanation = `Counts working days (Mon-Fri) between start date ${lookupCol} and end date ${criteria}.`;
    pitfalls = [
      "Pass a 3rd holiday range argument to exclude regional public holidays.",
    ];
  } else if (task === "pivot_summary" || task === "rollup") {
    excel = `=LET(keys, UNIQUE(FILTER(${criteriaRange}, ${criteriaRange}<>"")), HSTACK(keys, SUMIFS(${sumRange}, ${criteriaRange}, keys)))`;
    sheets = `=QUERY({${criteriaRange}, ${sumRange}}, "SELECT Col1, SUM(Col2) WHERE Col1 IS NOT NULL GROUP BY Col1 LABEL SUM(Col2) 'Total'", 0)`;
    explanation = `Dynamic group-by summary aggregating ${sumRange} per unique key in ${criteriaRange}.`;
    pitfalls = [
      "Excel requires Microsoft 365 (LET + HSTACK); Google Sheets QUERY works on any version.",
    ];
  } else {
    excel = `=IFERROR(XLOOKUP(${lookupCol}, ${lookupRange}, ${returnRange}, ${notFound}, 0), ${notFound})`;
    sheets = excel;
    explanation = `Safe lookup template for task "${task}".`;
    pitfalls = ["Adjust ranges and criteria to match your exact sheet layout."];
  }

  const markdown = [
    `# Spreadsheet Formula (${task.toUpperCase()})`,
    "",
    "## Excel 365",
    "```excel",
    excel,
    "```",
    "",
    "## Google Sheets",
    "```excel",
    sheets,
    "```",
    "",
    "## How It Works",
    explanation,
    "",
    "## Pitfalls to Avoid",
    ...pitfalls.map((p) => `- ${p}`),
    "",
    `> ${SHEETBOT_NOTE}`,
  ].join("\n");

  return {
    task,
    excel_formula: excel,
    google_sheets_formula: sheets,
    explanation,
    pitfalls,
    markdown,
  };
}

function auditExcelFormula(input = {}) {
  const formula = sanitize(input.formula, "");
  if (!formula) {
    throw new Error("formula is required");
  }

  const issues = [];
  let score = 100;

  // 1. Leading '=' check
  if (!formula.startsWith("=")) {
    issues.push({ severity: "high", rule: "missing_equals", detail: "Formula does not start with '='." });
    score -= 20;
  }

  // 2. Parentheses balance
  let depth = 0;
  let minDepth = 0;
  let inQuotes = false;
  for (let i = 0; i < formula.length; i++) {
    const ch = formula[i];
    if (ch === '"') inQuotes = !inQuotes;
    if (!inQuotes) {
      if (ch === "(") depth++;
      else if (ch === ")") {
        depth--;
        if (depth < minDepth) minDepth = depth;
      }
    }
  }
  if (depth !== 0 || minDepth < 0) {
    issues.push({
      severity: "critical",
      rule: "unbalanced_parens",
      detail: `Unbalanced parentheses (net depth=${depth}, min=${minDepth}).`,
    });
    score -= 35;
  }
  if (inQuotes) {
    issues.push({ severity: "critical", rule: "unclosed_quotes", detail: "Unclosed double-quote string literal." });
    score -= 30;
  }

  const upper = formula.toUpperCase();

  // 3. Volatile functions
  const volatiles = ["INDIRECT(", "OFFSET(", "NOW(", "TODAY(", "RAND(", "RANDBETWEEN("].filter((v) =>
    upper.includes(v)
  );
  if (volatiles.length) {
    issues.push({
      severity: "medium",
      rule: "volatile_functions",
      detail: `Volatile functions (${volatiles.join(", ")}) recalculate on every edit and slow large workbooks.`,
    });
    score -= 15;
  }

  // 4. Legacy VLOOKUP fragile column index / approximate match
  if (upper.includes("VLOOKUP(")) {
    issues.push({
      severity: "medium",
      rule: "legacy_vlookup",
      detail: "VLOOKUP breaks when columns are inserted and defaults to approximate match if 4th arg is omitted. Prefer XLOOKUP or INDEX/MATCH.",
    });
    score -= 15;
  }

  // 5. Missing error wrapper for lookup/division
  const needsErrorGuard = /(VLOOKUP|XLOOKUP|MATCH|INDEX|\/)\b/.test(upper);
  const hasErrorGuard = /(IFERROR|IFNA)\(/.test(upper);
  if (needsErrorGuard && !hasErrorGuard) {
    issues.push({
      severity: "low",
      rule: "no_error_guard",
      detail: "Lookup or division without IFERROR/IFNA can propagate #N/A or #DIV/0! across downstream rollups.",
    });
    score -= 10;
  }

  // 6. Full-column reference warning
  if (/\b[A-Z]+:[A-Z]+\b/.test(upper) && !/\b[A-Z]+\d+:[A-Z]+\d+\b/.test(upper)) {
    issues.push({
      severity: "low",
      rule: "full_column_ref",
      detail: "Full-column references (e.g. A:A) increase calculation memory on 1M-row sheets; bound ranges or use structured Tables.",
    });
    score -= 5;
  }

  // 7. Cross-platform differences
  const platformNotes = [];
  if (upper.includes("TEXTSPLIT(")) platformNotes.push("TEXTSPLIT is Excel 365 only; Google Sheets uses SPLIT.");
  if (upper.includes("QUERY(")) platformNotes.push("QUERY is Google Sheets only; Excel uses FILTER/LET/PIVOTBY.");
  if (upper.includes("ARRAYFORMULA(")) platformNotes.push("ARRAYFORMULA is Google Sheets only; Excel 365 spills natively.");
  if (upper.includes("IMPORTRANGE(")) platformNotes.push("IMPORTRANGE is Google Sheets only; Excel uses Power Query.");

  score = Math.max(0, score);
  const status = score >= 85 ? "HEALTHY" : score >= 60 ? "NEEDS_CLEANUP" : "BROKEN_OR_RISKY";

  let suggested = formula;
  if (!suggested.startsWith("=")) suggested = "=" + suggested;
  if (needsErrorGuard && !hasErrorGuard && depth === 0 && !inQuotes) {
    suggested = `=IFERROR(${suggested.slice(1)}, "")`;
  }

  const markdown = [
    `# Formula Audit Result: ${score}/100 (${status})`,
    "",
    "## Input Formula",
    "```excel",
    formula,
    "```",
    "",
    `## Findings (${issues.length})`,
    ...(issues.length
      ? issues.map((it, idx) => `${idx + 1}. **[${it.severity.toUpperCase()}] ${it.rule}**: ${it.detail}`)
      : ["- No structural, performance, or error-handling issues detected."]),
    ...(platformNotes.length
      ? ["", "## Cross-Platform Notes", ...platformNotes.map((n) => `- ${n}`)]
      : []),
    "",
    "## Suggested Safer Formula",
    "```excel",
    suggested,
    "```",
    "",
    `> ${SHEETBOT_NOTE}`,
  ].join("\n");

  return {
    score,
    status,
    issues,
    platform_notes: platformNotes,
    suggested_formula: suggested,
    markdown,
  };
}

function convertExcelSheetsFormula(input = {}) {
  const formula = sanitize(input.formula, "");
  const target = sanitize(input.target, "google_sheets").toLowerCase();
  if (!formula) {
    throw new Error("formula is required");
  }

  let converted = formula;
  const changes = [];

  if (target === "google_sheets" || target === "sheets") {
    if (/TEXTSPLIT\(/i.test(converted)) {
      converted = converted.replace(/TEXTSPLIT\(/gi, "SPLIT(");
      changes.push("Replaced Excel TEXTSPLIT( with Google Sheets SPLIT(.");
    }
    if (/TEXTBEFORE\(/i.test(converted)) {
      changes.push("TEXTBEFORE is not native in Google Sheets — use INDEX(SPLIT(cell, delim), 1) or REGEXEXTRACT.");
    }
    if (/CONCAT\(/i.test(converted)) {
      converted = converted.replace(/CONCAT\(/gi, "CONCATENATE(");
      changes.push("Replaced CONCAT( with CONCATENATE( for broader Sheets compatibility.");
    }
    if (/XLOOKUP\(/i.test(converted)) {
      changes.push("XLOOKUP is supported in Google Sheets (since 2022); verify 4th argument fallback.");
    }
  } else {
    // target = excel
    if (/ARRAYFORMULA\(/i.test(converted)) {
      converted = converted.replace(/ARRAYFORMULA\(/gi, "(");
      changes.push("Removed ARRAYFORMULA wrapper (Excel 365 spills array formulas natively).");
    }
    if (/\bSPLIT\(/i.test(converted)) {
      converted = converted.replace(/\bSPLIT\(/gi, "TEXTSPLIT(");
      changes.push("Replaced Google Sheets SPLIT( with Excel 365 TEXTSPLIT(.");
    }
    if (/REGEXMATCH\(/i.test(converted)) {
      changes.push("REGEXMATCH is Google Sheets only; Excel 365 (2024+) uses REGEXTEST(.");
      converted = converted.replace(/REGEXMATCH\(/gi, "REGEXTEST(");
    }
    if (/QUERY\(/i.test(converted)) {
      changes.push("Google Sheets QUERY has no direct 1:1 Excel function; rewrite with FILTER/SORT/SUMIFS or Power Query.");
    }
  }

  if (!changes.length) {
    changes.push("Formula uses standard functions compatible across both Excel and Google Sheets.");
  }

  const markdown = [
    `# Formula Conversion → ${target.toUpperCase()}`,
    "",
    "## Original",
    "```excel",
    formula,
    "```",
    "",
    "## Converted",
    "```excel",
    converted,
    "```",
    "",
    "## Conversion Notes",
    ...changes.map((c) => `- ${c}`),
    "",
    `> ${SHEETBOT_NOTE}`,
  ].join("\n");

  return {
    target,
    original: formula,
    converted,
    changes,
    markdown,
  };
}

module.exports = {
  generateExcelFormula,
  auditExcelFormula,
  convertExcelSheetsFormula,
};
