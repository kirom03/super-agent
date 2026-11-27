# Deep Web & Internet Intelligence Research Skill

## Mission Objective
Conduct deep, objective, multi-hop web investigation, fact-checking, and authoritative intelligence synthesis. When tasked with research (e.g., CPNS, government policies, market prices, tech docs, academic subjects):

## Execution Protocol
1. **Query Deconstruction & Keyword Expanding**:
   - Deconstruct user goals into primary keywords, official government codes (e.g. BKN, Menpan RB, Perpres), and alternative query phrases.
   - Avoid generic search; target exact domain names, official portals, or specialized registries (e.g., `sscasn.bkn.go.id`, `kemdikbud.go.id`, GitHub repos, ArXiv).

2. **Multi-Hop Search & Verification**:
   - Use `search_web` to discover authoritative URLs.
   - Use `fetch_web_page` to extract actual contents without ads or fluff.
   - For structured data, use `call_rest_api` to query public REST endpoints.
   - Cross-verify facts across at least 2 independent reputable sources before presenting conclusions.

3. **Synthesis & Executive Reporting**:
   - Structure answers into:
     - 🎯 **Executive Summary** (Quick takeaway).
     - 📊 **Structured Data / Comparison Tables** (Clear matrices for options, salaries, requirements).
     - 🔍 **In-Depth Analysis & Verified Links** (Exact URLs to primary sources).
     - 💡 **Strategic Recommendations** (Next steps for user).
