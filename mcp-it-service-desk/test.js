"use strict";

const assert = require("assert");
const { spawnSync } = require("child_process");
const path = require("path");
const { triageItTicket, calculateSlaBreach, draftItRunbookReply } = require("./src/logic");

const t1 = triageItTicket({ subject: "All users locked out of Google SSO", description: "Production outage on Okta MFA", affectedUsers: 45 });
assert.strictEqual(t1.priority, "P1");
assert.strictEqual(t1.category, "identity_sso_mfa");
assert.ok(t1.markdown.includes("/h/K109?utm_source=mcp-registry"));

const s1 = calculateSlaBreach({ priority: "P2", elapsedMinutes: 25, firstResponseSent: false });
assert.strictEqual(s1.status, "AT_RISK");
assert.strictEqual(s1.remainingMinutes, 5);

const r1 = draftItRunbookReply({ category: "security_phishing", requesterName: "Alex", summary: "Suspicious invoice link" });
assert.strictEqual(r1.checklist.length, 3);
assert.ok(r1.markdown.includes("/h/K109?utm_source=mcp-registry"));

const bin = path.join(__dirname, "bin", "it-service-desk-mcp.js");
const reqs = [
  JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
  JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
  JSON.stringify({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "triage_it_ticket", arguments: { subject: "Gmail shared drive permission denied" } } }),
].join("\n") + "\n";

const proc = spawnSync(process.execPath, [bin], { input: reqs, encoding: "utf8" });
assert.strictEqual(proc.status, 0, proc.stderr);
const lines = proc.stdout.trim().split("\n").map((l) => JSON.parse(l));
assert.strictEqual(lines.length, 3);
assert.strictEqual(lines[1].result.tools.length, 3);
assert.ok(lines[2].result.content[0].text.includes("google_workspace"));
console.log("ALL 6 TESTS PASSED");
