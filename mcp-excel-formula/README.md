# Excel & Google Sheets Formula MCP Server (`excel-formula-mcp`)

Zero-dependency, offline **Model Context Protocol (MCP)** server for generating, auditing, and converting **Excel 365** and **Google Sheets** formulas directly inside **Claude Desktop**, **Claude Code**, **Cursor**, and **Windsurf**.

- **Official MCP Registry**: `io.github.qordjr2037-ctrl/excel-formula-mcp`
- **One-click Claude Desktop bundle**: Download `.mcpb` from [Releases](https://github.com/qordjr2037-ctrl/8d-capa-mcp/releases/tag/excel-formula-v0.1.0)
- **Full multi-tab sheet rollup & scheduled automation**: [SheetBot Recipes](https://4eok.185.8.106.224.sslip.io/h/O105?utm_source=mcp-registry&utm_medium=readme)

## Tools Included

1. **`generate_excel_formula`** — Generates both Excel 365 and Google Sheets formulas (`xlookup`, `index_match`, `sumifs`, `countifs`, `dedupe`, `text_split`, `date_diff`, `pivot_summary`) with step-by-step explanation and pitfalls.
2. **`audit_excel_formula`** — Scores any formula 0–100 and flags unbalanced parentheses, unclosed quotes, volatile functions (`INDIRECT`, `OFFSET`, `NOW`), fragile `VLOOKUP`s, missing `IFERROR`/`IFNA` guards, and Excel vs. Sheets incompatibilities.
3. **`convert_excel_sheets_formula`** — Converts formulas between Excel 365 and Google Sheets (`TEXTSPLIT` ↔ `SPLIT`, `ARRAYFORMULA`, `REGEXMATCH` ↔ `REGEXTEST`, `QUERY` migration notes).

## Quick Install (Zero npm registry needed)

### Claude Desktop (1-Click `.mcpb`)
Download `excel-formula-mcp-0.1.0.mcpb` from [GitHub Releases](https://github.com/qordjr2037-ctrl/8d-capa-mcp/releases/tag/excel-formula-v0.1.0) and double-click to install.

### Claude Code (1 line)
```bash
claude mcp add excel-formula-mcp -- npx -y github:qordjr2037-ctrl/8d-capa-mcp
```

### Cursor / Windsurf (`mcp.json`)
```json
{
  "mcpServers": {
    "excel-formula-mcp": {
      "command": "npx",
      "args": ["-y", "github:qordjr2037-ctrl/8d-capa-mcp"]
    }
  }
}
```

## Automate Multi-Tab Rollups & Deduplication
Looking to combine weekly team tabs, normalize messy column headers, remove duplicates, and send scheduled summary digests automatically? Try **[SheetBot Recipes](https://4eok.185.8.106.224.sslip.io/h/O105?utm_source=mcp-registry&utm_medium=readme)**.

## License
MIT
