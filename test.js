"use strict";

const assert = require("assert");
const path = require("path");
const { spawn } = require("child_process");

function runServer(requests) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(__dirname, "bin", "8d-capa-mcp.js")], {
      stdio: ["pipe", "pipe", "pipe"],
    });
    const responses = [];
    let buf = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      buf += chunk.toString("utf8");
      const lines = buf.split("\n");
      buf = lines.pop();
      for (const l of lines) {
        if (l.trim()) responses.push(JSON.parse(l));
      }
    });
    child.stderr.on("data", (c) => (stderr += c.toString("utf8")));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) return reject(new Error(`exit ${code}: ${stderr}`));
      resolve(responses);
    });

    for (const r of requests) {
      child.stdin.write(JSON.stringify(r) + "\n");
    }
    child.stdin.end();
  });
}

(async () => {
  const res = await runServer([
    { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "1.0" } } },
    { jsonrpc: "2.0", method: "notifications/initialized" },
    { jsonrpc: "2.0", id: 2, method: "tools/list" },
    { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "generate_8d_report", arguments: { part: "HSG-114", defect: "Bore diameter oversize", line: "L2", station: "OP20", lot: "2412-07", measured: "25.043 mm", spec: "25.000-25.021 mm", defect_qty: 14, sample_size: 100, repeat_count: 3 } } },
    { jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "audit_8d_completeness", arguments: { report_text: "D1 Team: QA. D2 Defect: 5 parts cracked. D3 Quarantined lot." } } },
    { jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "build_5why_ishikawa", arguments: { defect: "Edge burr on machined housing", station: "CNC-04", whys: ["Insert tip chipped after 420 cycles"] } } },
  ]);

  assert.strictEqual(res.length, 5, `expected 5 responses, got ${res.length}`);
  assert.strictEqual(res[0].result.serverInfo.name, "8d-capa-mcp");
  assert.strictEqual(res[1].result.tools.length, 3);

  const r8d = res[2].result.structuredContent;
  assert.strictEqual(r8d.priority, "HIGH");
  assert.ok(r8d.markdown.includes("## D1. Team") && r8d.markdown.includes("## D8. Closure"));

  const audit = res[3].result.structuredContent;
  assert.strictEqual(audit.score, 40);
  assert.strictEqual(audit.status, "INCOMPLETE");
  assert.ok(audit.missing.some((m) => m.discipline === "D4"));

  const why = res[4].result.structuredContent;
  assert.strictEqual(why.whys.length, 5);
  assert.strictEqual(why.whys[0].status, "provided");
  assert.ok(why.markdown.includes("## 6M Ishikawa"));

  console.log("ALL 5 MCP STDIO TESTS PASSED");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
