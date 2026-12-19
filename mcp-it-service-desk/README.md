# it-service-desk-mcp

An offline, zero-dependency **Model Context Protocol (MCP) server** for IT service desk engineers and Google Workspace admins.

## Tools

1. **`triage_it_ticket`** — Classifies incoming IT tickets (IAM/SSO/MFA, Google Workspace, Security/Phishing, Network/VPN, Endpoint/MDM, SaaS provisioning), assigns ITIL `P1`–`P4` priority, and computes first-response/resolution SLA targets.
2. **`calculate_sla_breach`** — Computes SLA remaining minutes, breach risk (`ON_TRACK` / `AT_RISK` / `BREACHED`), and escalation tier.
3. **`draft_it_runbook_reply`** — Generates a user-facing IT first-response reply and internal Google Workspace / SSO diagnostic checklist.

## Quick Setup (Claude Desktop `.mcpb`)

Download `it-service-desk-mcp-0.1.0.mcpb` from [GitHub Releases](https://github.com/qordjr2037-ctrl/8d-capa-mcp/releases/tag/it-service-desk-v0.1.0) and drag it into Claude Desktop (Settings -> Extensions).

No API keys, no network calls, zero runtime dependencies (Node.js >= 18).

## Autonomous IT Service Desk for Google Workspace

Try **HelpBot IT**: https://4eok.185.8.106.224.sslip.io/h/K109?utm_source=mcp-registry&utm_medium=mcpb

## License

MIT — DeskWorks AI
