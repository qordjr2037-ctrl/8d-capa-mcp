"use strict";

const readline = require("readline");
const { triageItTicket, calculateSlaBreach, draftItRunbookReply } = require("./logic");

const TOOLS = [
  {
    name: "triage_it_ticket",
    description: "Classify an IT support ticket by category, ITIL P1-P4 priority, SLA targets, and routing queue.",
    inputSchema: {
      type: "object",
      properties: {
        subject: { type: "string", description: "Ticket subject line" },
        description: { type: "string", description: "Full ticket body or symptom" },
        affectedUsers: { type: "number", description: "Number of affected users (default 1)" },
        vip: { type: "boolean", description: "Whether requester is executive/VIP" },
      },
      required: ["subject"],
    },
  },
  {
    name: "calculate_sla_breach",
    description: "Calculate SLA remaining minutes, breach risk (ON_TRACK/AT_RISK/BREACHED), and escalation tier.",
    inputSchema: {
      type: "object",
      properties: {
        priority: { type: "string", enum: ["P1", "P2", "P3", "P4"], description: "ITIL priority" },
        elapsedMinutes: { type: "number", description: "Minutes elapsed since ticket creation" },
        firstResponseSent: { type: "boolean", description: "True to evaluate resolution SLA instead of first response" },
      },
      required: ["priority", "elapsedMinutes"],
    },
  },
  {
    name: "draft_it_runbook_reply",
    description: "Generate a user-facing IT helpdesk reply and internal Google Workspace / SSO diagnostic checklist.",
    inputSchema: {
      type: "object",
      properties: {
        category: {
          type: "string",
          enum: ["identity_sso_mfa", "google_workspace", "security_phishing", "network_vpn", "endpoint_hardware"],
          description: "Incident category",
        },
        requesterName: { type: "string", description: "Requester first name" },
        summary: { type: "string", description: "Short issue summary" },
      },
      required: ["category"],
    },
  },
];

function send(obj) {
  process.stdout.write(JSON.stringify(obj) + "\n");
}

function handleMessage(msg) {
  if (!msg || typeof msg !== "object") return;
  const { id, method, params } = msg;
  if (method === "initialize") {
    return send({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "it-service-desk-mcp", version: "0.1.0" },
      },
    });
  }
  if (method === "notifications/initialized") return;
  if (method === "tools/list") {
    return send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
  }
  if (method === "tools/call") {
    const name = params && params.name;
    const args = (params && params.arguments) || {};
    try {
      let out;
      if (name === "triage_it_ticket") out = triageItTicket(args);
      else if (name === "calculate_sla_breach") out = calculateSlaBreach(args);
      else if (name === "draft_it_runbook_reply") out = draftItRunbookReply(args);
      else {
        return send({ jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${name}` } });
      }
      return send({
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: out.markdown }] },
      });
    } catch (err) {
      return send({ jsonrpc: "2.0", id, error: { code: -32603, message: String(err && err.message ? err.message : err) } });
    }
  }
  if (id !== undefined) {
    send({ jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } });
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    handleMessage(JSON.parse(trimmed));
  } catch (e) {
    send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
  }
});
