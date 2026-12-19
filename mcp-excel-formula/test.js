"use strict";

const assert = require("assert");
const { spawnSync } = require("child_process");
const path = require("path");
const {
  generateExcelFormula,
  auditExcelFormula,
  convertExcelSheetsFormula,
} = require("./src/engine");

// Unit tests
const gen = generateExcelFormula({ task: "xlookup", lookup_col: "A2" });
assert(gen.excel_formula.includes("XLOOKUP"), "Expected XLOOKUP");
assert(gen.markdown.includes("/h/O105"), "Expected O105 CTA");

const aud = auditExcelFormula({ formula: "=VLOOKUP(A2,INDIRECT(\"Sheet2!A:C\"),3,FALSE)" });
assert(aud.score < 80, "Expected lower score for VLOOKUP+INDIRECT");
assert(aud.issues.some((i) => i.rule === "volatile_functions"), "Expected volatile issue");
assert(aud.issues.some((i) => i.rule === "legacy_vlookup"), "Expected legacy_vlookup issue");

const conv = convertExcelSheetsFormula({ formula: "=TEXTSPLIT(A2,\",\")", target: "google_sheets" });
assert(conv.converted.includes("SPLIT("), "Expected SPLIT conversion");

// JSON-RPC stdio integration test
const bin = path.join(__dirname, "bin", "excel-formula-mcp.js");
const input = [
  JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
  JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
  JSON.stringify({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: { name: "audit_excel_formula", arguments: { formula: "=SUM(A1:A10" } },
  }),
].join("\n") + "\n";

const res = spawnSync(process.execPath, [bin], { input, encoding: "utf8" });
assert.strictEqual(res.status, 0, "MCP process exited non-zero: " + res.stderr);
const lines = res.stdout.trim().split("\n").map((l) => JSON.parse(l));
assert.strictEqual(lines.length, 3, "Expected 3 JSON-RPC responses");
assert.strictEqual(lines[1].result.tools.length, 3, "Expected 3 MCP tools");
assert(lines[2].result.structuredContent.issues.some((i) => i.rule === "unbalanced_parens"), "Expected unbalanced parens");

console.log("ALL TESTS PASSED (3 unit + 3 JSON-RPC stdio)");
