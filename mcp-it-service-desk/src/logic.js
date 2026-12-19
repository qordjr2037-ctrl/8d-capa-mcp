"use strict";

const CTA =
  "\n---\nNeed autonomous Google Workspace IT ticket triage, password/MFA reset workflows, and SLA tracking? Try **HelpBot IT**: https://4eok.185.8.106.224.sslip.io/h/K109?utm_source=mcp-registry&utm_medium=mcpb";

const SLA_TARGETS = {
  P1: { firstResponseMin: 15, resolutionMin: 240, escalation: "On-Call IT Lead + Security/Infra immediately" },
  P2: { firstResponseMin: 30, resolutionMin: 480, escalation: "Tier-2 Systems Engineer within 30m" },
  P3: { firstResponseMin: 120, resolutionMin: 1440, escalation: "Service Desk Queue Lead at 75% SLA" },
  P4: { firstResponseMin: 240, resolutionMin: 4320, escalation: "Standard Weekly Backlog Review" },
};

const CATEGORY_RULES = [
  { key: "security_phishing", queue: "SecOps / IT Security", rx: /(phish|compromis|hack|ransom|malware|suspicious login|unauthorized|breach|stolen laptop)/i, baseUrgency: "critical" },
  { key: "identity_sso_mfa", queue: "IAM / Google Workspace Admin", rx: /(sso|okta|2fa|mfa|locked out|password|login|sign[- ]?in|authenticator|suspended)/i, baseUrgency: "high" },
  { key: "google_workspace", queue: "Google Workspace Ops", rx: /(gmail|google drive|shared drive|calendar|meet|google group|workspace|alias|delegate)/i, baseUrgency: "medium" },
  { key: "network_vpn", queue: "Network / NetOps", rx: /(vpn|wi-?fi|dns|firewall|packet|cannot connect|network|proxy)/i, baseUrgency: "high" },
  { key: "endpoint_hardware", queue: "Endpoint / MDM", rx: /(laptop|macbook|windows|monitor|keyboard|battery|screen|mdm|jamf|intune|boot)/i, baseUrgency: "medium" },
  { key: "software_access", queue: "SaaS & App Provisioning", rx: /(license|seat|slack|notion|jira|figma|zoom|install|provision|offboard|onboard)/i, baseUrgency: "low" },
];

function computePriority(impact, urgency) {
  const map = { low: 1, medium: 2, high: 3, critical: 4 };
  const score = (map[impact] || 2) + (map[urgency] || 2);
  if (score >= 7) return "P1";
  if (score >= 5) return "P2";
  if (score >= 3) return "P3";
  return "P4";
}

function triageItTicket({ subject = "", description = "", affectedUsers = 1, vip = false } = {}) {
  const text = `${subject}\n${description}`;
  let matched = { key: "general_it", queue: "Tier-1 Service Desk", baseUrgency: "medium" };
  for (const rule of CATEGORY_RULES) {
    if (rule.rx.test(text)) {
      matched = rule;
      break;
    }
  }
  const impact = affectedUsers >= 20 ? "critical" : affectedUsers >= 5 ? "high" : vip ? "high" : "low";
  let urgency = matched.baseUrgency;
  if (/(urgent|down|outage|blocked|cannot work|all users|production)/i.test(text)) {
    urgency = urgency === "critical" ? "critical" : "high";
  }
  const priority = computePriority(impact, urgency);
  const sla = SLA_TARGETS[priority];

  const markdown = [
    `# IT Ticket Triage Card (${priority})`,
    `- **Subject:** ${subject || "(untitled)"}`,
    `- **Category:** \`${matched.key}\``,
    `- **Routing Queue:** ${matched.queue}`,
    `- **Impact / Urgency:** ${impact} / ${urgency} (affectedUsers=${affectedUsers}, vip=${Boolean(vip)})`,
    `- **ITIL Priority:** **${priority}**`,
    `- **First-Response SLA:** ${sla.firstResponseMin} min`,
    `- **Resolution SLA:** ${sla.resolutionMin} min`,
    `- **Escalation Path:** ${sla.escalation}`,
    CTA,
  ].join("\n");

  return {
    priority,
    category: matched.key,
    queue: matched.queue,
    impact,
    urgency,
    sla,
    markdown,
  };
}

function calculateSlaBreach({ priority = "P3", elapsedMinutes = 0, firstResponseSent = false } = {}) {
  const p = SLA_TARGETS[priority] ? priority : "P3";
  const sla = SLA_TARGETS[p];
  const target = firstResponseSent ? sla.resolutionMin : sla.firstResponseMin;
  const stage = firstResponseSent ? "resolution" : "first_response";
  const remaining = target - Number(elapsedMinutes || 0);
  const pctUsed = target > 0 ? Math.round((Number(elapsedMinutes || 0) / target) * 100) : 100;
  const status = remaining <= 0 ? "BREACHED" : pctUsed >= 75 ? "AT_RISK" : "ON_TRACK";

  const markdown = [
    `# SLA Breach Assessment (${p} — ${status})`,
    `- **Stage:** ${stage}`,
    `- **Elapsed / Target:** ${elapsedMinutes}m / ${target}m (${pctUsed}%)`,
    `- **Remaining:** ${remaining} min`,
    `- **Status:** **${status}**`,
    `- **Escalation Trigger:** ${status === "ON_TRACK" ? "None required" : sla.escalation}`,
    CTA,
  ].join("\n");

  return { priority: p, stage, targetMinutes: target, elapsedMinutes: Number(elapsedMinutes || 0), remainingMinutes: remaining, percentUsed: pctUsed, status, escalation: sla.escalation, markdown };
}

function draftItRunbookReply({ category = "identity_sso_mfa", requesterName = "Team Member", summary = "" } = {}) {
  const checklists = {
    identity_sso_mfa: [
      "Verify user status (Active vs Suspended) in Google Workspace Admin Console -> Directory -> Users.",
      "Check Security -> Login Challenges & Audit Log for failed MFA or suspicious IP blocks.",
      "Reset sign-in cookies and issue temporary 2SV backup code after out-of-band identity verification.",
    ],
    google_workspace: [
      "Inspect Shared Drive / File ACL permissions and external sharing policy in Admin Console.",
      "Verify Google Groups membership and nested group propagation (allow up to 15 min).",
      "Check Email Log Search if mail delivery or alias routing is affected.",
    ],
    security_phishing: [
      "Quarantine reported message across domain via Google Workspace Investigation Tool.",
      "Revoke active OAuth tokens and sign-in cookies for affected account immediately.",
      "Require password rotation + hardware/app MFA re-enrollment and log incident timeline.",
    ],
    network_vpn: [
      "Confirm VPN client version, certificate expiration, and Split-Tunnel DNS resolution.",
      "Check IdP SAML assertion logs for VPN authentication failure.",
      "Test connectivity from alternate network to isolate ISP vs gateway issue.",
    ],
    endpoint_hardware: [
      "Check MDM (Jamf/Intune) check-in timestamp, disk encryption (FileVault/BitLocker), and OS patch level.",
      "Collect device serial number and warranty/spare pool availability.",
      "Schedule loaner swap if hardware blocks daily work.",
    ],
  };
  const steps = checklists[category] || checklists.identity_sso_mfa;
  const reply = [
    `Hi ${requesterName},`,
    "",
    `We received your IT request${summary ? ` regarding "${summary}"` : ""} and have started troubleshooting.`,
    "To speed up resolution, please confirm: (1) exact error message or screenshot, (2) device/browser used, and (3) whether this blocks your current work.",
    "",
    "We will update you shortly.",
    "— IT Service Desk",
  ].join("\n");

  const markdown = [
    `# IT Runbook & First-Response Draft (\`${category}\`)`,
    "## User Reply",
    "```text",
    reply,
    "```",
    "## Internal Diagnostic Checklist",
    ...steps.map((s, i) => `${i + 1}. ${s}`),
    CTA,
  ].join("\n");

  return { category, reply, checklist: steps, markdown };
}

module.exports = { triageItTicket, calculateSlaBreach, draftItRunbookReply };
