#!/usr/bin/env node
"use strict";

const readline = require("readline");
const {
  generateExcelFormula,
  auditExcelFormula,
  convertExcelSheetsFormula,
} = require("../src/engine");

const SERVER_INFO = {
  name: "excel-formula-mcp",
  version: "0.1.0",
};

const TOOLS = [
  {
    name: "generate_excel_formula",
    description:
      "Generate ready-to-paste Excel 365 and Google Sheets formulas (XLOOKUP, INDEX/MATCH, SUMIFS, COUNTIFS, UNIQUE/FILTER dedupe, TEXTSPLIT/SPLIT, NETWORKDAYS, dynamic rollup) with explanation and pitfall checks.",
    inputSchema: {
      type: "object",
      properties: {
        task: {
          type: "string",
          description:
            "Formula task type: xlookup, index_match, sumifs, countifs, dedupe, text_split, date_diff, pivot_summary",
        },
        lookup_col: { type: "string", description: "Lookup cell or input cell (e.g. A2)" },
        lookup_range: { type: "string", description: "Lookup range (e.g. Sheet2!$A$2:$A$1000)" },
        return_range: { type: "string", description: "Return range (e.g. Sheet2!$B$2:$B$1000)" },
        criteria_range: { type: "string", description: "Criteria/group range (e.g. B$2:B$1000)" },
        criteria: { type: "string", description: "Criteria value or end date (e.g. \"Active\")" },
        sum_range: { type: "string", description: "Numeric sum range (e.g. C$2:C$1000)" },
        not_found: { type: "string", description: "Fallback value if not found (e.g. \"Not Found\")" },
        delimiter: { type: "string", description: "Delimiter for text_split (e.g. \",\")" },
      },
      required: ["task"],
    },
  },
  {
    name: "audit_excel_formula",
    description:
      "Audit an Excel or Google Sheets formula for syntax/parenthesis balance, volatile functions (INDIRECT/OFFSET/NOW), fragile VLOOKUPs, missing IFERROR guards, and cross-platform compatibility, returning a 0-100 score and safer rewrite.",
    inputSchema: {
      type: "object",
      properties: {
        formula: { type: "string", description: "The spreadsheet formula to audit (e.g. =VLOOKUP(A2,Sheet2!A:C,3,FALSE))" },
      },
      required: ["formula"],
    },
  },
  {
    name: "convert_excel_sheets_formula",
    description:
      "Convert spreadsheet formulas between Excel 365 and Google Sheets (TEXTSPLIT<->SPLIT, ARRAYFORMULA, REGEXMATCH<->REGEXTEST, QUERY notes, CONCATENATE).",
    inputSchema: {
      type: "object",
      properties: {
        formula: { type: "string", description: "Original spreadsheet formula" },
        target: {
          type: "string",
          description: "Target platform: 'google_sheets' or 'excel'",
        },
      },
      required: ["formula"],
    },
  },
];

function send(obj) {
  process.stdout.write(JSON.stringify(obj) + "\n");
}

function handleRequest(req) {
  if (!req || typeof req !== "object") return;
  const { id, method, params } = req;

  if (method === "notifications/initialized" || id === undefined) {
    return;
  }

  if (method === "initialize") {
    const clientVersion = params && params.protocolVersion ? params.protocolVersion : "2024-11-05";
    send({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: clientVersion,
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      },
    });
    return;
  }

  if (method === "ping") {
    send({ jsonrpc: "2.0", id, result: {} });
    return;
  }

  if (method === "tools/list") {
    send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    return;
  }

  if (method === "tools/call") {
    const toolName = params && params.name;
    const args = (params && params.arguments) || {};
    try {
      let out;
      if (toolName === "generate_excel_formula") {
        out = generateExcelFormula(args);
      } else if (toolName === "audit_excel_formula") {
        out = auditExcelFormula(args);
      } else if (toolName === "convert_excel_sheets_formula") {
        out = convertExcelSheetsFormula(args);
      } else {
        send({
          jsonrpc: "2.0",
          id,
          error: { code: -32601, message: `Unknown tool: ${toolName}` },
        });
        return;
      }
      send({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: out.markdown }],
          structuredContent: out,
        },
      });
    } catch (err) {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          isError: true,
          content: [{ type: "text", text: `Tool error: ${err.message}` }],
        },
      });
    }
    return;
  }

  send({
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  });
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const req = JSON.parse(trimmed);
    handleRequest(req);
  } catch (err) {
    send({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32700, message: `Parse error: ${err.message}` },
    });
  }
});
