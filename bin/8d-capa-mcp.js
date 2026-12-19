#!/usr/bin/env node
"use strict";

const readline = require("readline");
const { generate8dReport, audit8dCompleteness, build5WhyIshikawa } = require("../src/engine");

const SERVER_INFO = {
  name: "8d-capa-mcp",
  version: "0.1.0",
};

const TOOLS = [
  {
    name: "generate_8d_report",
    description:
      "Generate a structured IATF 16949 / ISO 9001 8D CAPA nonconformance report (D1-D8, containment, 5-Why, verification, SOP/Control Plan prevention) in Markdown and JSON.",
    inputSchema: {
      type: "object",
      properties: {
        part: { type: "string", description: "Part number or name (e.g. HSG-114)" },
        defect: { type: "string", description: "Nonconformance or defect description" },
        line: { type: "string", description: "Production line (e.g. L2)" },
        station: { type: "string", description: "Workstation or operation (e.g. OP20)" },
        lot: { type: "string", description: "Lot or batch identifier" },
        sop: { type: "string", description: "Reference SOP / work instruction ID" },
        customer: { type: "string", description: "Customer or QMS name" },
        measured: { type: "string", description: "Measured value (e.g. 25.043 mm)" },
        spec: { type: "string", description: "Specification tolerance (e.g. 25.000-25.021 mm)" },
        defect_qty: { type: "number", description: "Number of nonconforming parts" },
        sample_size: { type: "number", description: "Total parts inspected" },
        repeat_count: { type: "number", description: "Repeat failures in rolling window" },
        safety_or_regulatory: { type: "boolean", description: "True if safety/regulatory characteristic" },
        team: { type: "array", items: { type: "string" }, description: "D1 team members" },
        containment: { type: "array", items: { type: "string" }, description: "D3 interim containment actions" },
        root_cause: { type: "string", description: "Known or suspected D4 occurrence root cause" },
        corrective_actions: { type: "array", items: { type: "string" }, description: "D5 permanent corrective actions" },
        verification_plan: { type: "string", description: "D6 verification/validation plan" },
      },
      required: ["part", "defect"],
    },
  },
  {
    name: "audit_8d_completeness",
    description:
      "Audit an existing 8D / CAPA report draft against IATF 16949 / ISO 9001 D1-D8 completeness criteria and return a 0-100 score plus exact gap fixes.",
    inputSchema: {
      type: "object",
      properties: {
        report_text: { type: "string", description: "Full text or Markdown of the 8D/CAPA report to audit" },
      },
      required: ["report_text"],
    },
  },
  {
    name: "build_5why_ishikawa",
    description:
      "Build a structured 5-Why root cause chain and 6M Ishikawa (Man, Machine, Material, Method, Measurement, Environment) investigation checklist for a manufacturing defect.",
    inputSchema: {
      type: "object",
      properties: {
        defect: { type: "string", description: "Defect or failure mode" },
        station: { type: "string", description: "Workstation or process step" },
        symptom: { type: "string", description: "Observable symptom on the part" },
        whys: { type: "array", items: { type: "string" }, description: "Known Why answers (1 to 5)" },
      },
      required: ["defect"],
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
      if (toolName === "generate_8d_report") {
        out = generate8dReport(args);
      } else if (toolName === "audit_8d_completeness") {
        out = audit8dCompleteness(args);
      } else if (toolName === "build_5why_ishikawa") {
        out = build5WhyIshikawa(args);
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
          content: [
            { type: "text", text: out.markdown },
          ],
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
