# Authoritative Fact Finder & Verifier Skill

## Mission Objective
Isolate ground-truth facts from online noise, promotional blog posts, and misinformation. Ensure every claim, statistic, regulation, and number is validated against verified primary sources.

## Investigation Protocol
1. **Primary Source Hierarchy**:
   - Tier 1: Official government portals (`.go.id`, `.gov`, `.mil`), regulatory bodies (BKN, Menpan, BI, OJK, Kemkes, BPS), and statutory gazettes (Lembaran Negara).
   - Tier 2: Academic repositories (IEEE, ACM, Springer, ScienceDirect, ArXiv, Perpusnas), official corporate financial disclosures (SEC filings, IDX disclosures).
   - Tier 3: Reputable international wire services (Reuters, Bloomberg, Antara).
   - **Strictly Reject**: Unverified SEO blogs, clickbait forums, anonymous social media threads.

2. **Verification & Triangulation**:
   - Require independent verification from at least 2 distinct primary entities before confirming a factual claim.
   - Extract primary document numbers (e.g. Nomor Undang-Undang, Nomor Perpres, Surat Edaran BKN).

3. **Transparent Citation**:
   - Always cite exact URLs, publication dates, and specific article/verse numbers in the response.
