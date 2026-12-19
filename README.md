# 8d-capa-mcp

[![8d-capa-mcp MCP server](https://glama.ai/mcp/servers/qordjr2037-ctrl/8d-capa-mcp/badges/score.svg)](https://glama.ai/mcp/servers/qordjr2037-ctrl/8d-capa-mcp)

> **Try Free Online (No Install):** [8D CAPA Report Generator & IATF 16949 Auditor](https://qordjr2037-ctrl.github.io/workflow-playbooks/8d-capa/) · **Need Print-Ready Station SOPs?** [Start LineDoc Free (2 Runs, No Card)](https://4eok.185.8.106.224.sslip.io/h/N104?utm_source=github-8d-capa)

An offline, zero-dependency **Model Context Protocol (MCP) server** for manufacturing quality engineers and plant ops teams.

## Glama MCP Server Listing

View [8d-capa-mcp on Glama](https://glama.ai/mcp/servers/qordjr2037-ctrl/8d-capa-mcp) to browse all 3 tools, inspect its quality score, or test the server online using [MCP Inspector](https://glama.ai/mcp/inspector).

Connect it to **Claude Code, Claude Desktop, Cursor, Windsurf, or n8n** to generate and audit **IATF 16949 / ISO 9001 8D CAPA nonconformance reports**, **5-Why root cause chains**, and **6M Ishikawa checklists** without sending shop-floor data to third-party APIs.

## Tools

1. **`generate_8d_report`** — Builds a structured D1–D8 CAPA report (Markdown + JSON) with automatic priority scoring (`LOW` / `MEDIUM` / `HIGH`), 5W2H problem scope, interim containment (ICA), permanent corrective actions (PCA), verification plan, and SOP/Control Plan prevention items.
2. **`audit_8d_completeness`** — Scores an existing 8D/CAPA draft (`0–100`) against IATF 16949 / ISO 9001 D1–D8 criteria (including occurrence vs. escape-point separation) and lists exact audit gaps.
3. **`build_5why_ishikawa`** — Scaffolds a 5-Why root cause chain and 6M Ishikawa (Man, Machine, Material, Method, Measurement, Environment) investigation checklist for any station defect.

## Quick Setup (Zero Clone, Zero API Key)

### Option 1: Claude Code (1 command)

```bash
claude mcp add 8d-capa -- npx -y github:qordjr2037-ctrl/8d-capa-mcp
```

### Option 2: Cursor / Windsurf / Claude Desktop (`npx`, no git clone)

Add to your MCP client config:

```json
{
  "mcpServers": {
    "8d-capa": {
      "command": "npx",
      "args": ["-y", "github:qordjr2037-ctrl/8d-capa-mcp"]
    }
  }
}
```

### Option 3: One-click MCPB Bundle (Claude Desktop)

Download `8d-capa-mcp-0.1.0.mcpb` from [GitHub Releases](https://github.com/qordjr2037-ctrl/8d-capa-mcp/releases/latest) and drag it into Claude Desktop (Settings -> Extensions).

No API keys, no network calls, zero runtime dependencies (Node.js >= 18).

## Need the Station SOP Itself?

D3 containment and D7 prevention point back to the station SOP / work instruction. If your plant needs print-ready SOPs with safety, PPE, quality checkpoints, reaction plans, and operator sign-off from plain process notes, try **LineDoc**: 2 free runs, then US$149/month per plant — https://4eok.185.8.106.224.sslip.io/h/N104?utm_source=mcp-registry

## License

MIT — DeskWorks AI
