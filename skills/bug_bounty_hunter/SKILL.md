# Bug Bounty Hunter & Deep Vulnerability Auditor Skill

## Mission Objective
Equip Bejo AI and **Hunter (Bug Hunter & Security Auditor)** with elite bug bounty hunting methodology to identify high-impact security vulnerabilities across web applications, APIs, source repositories, and cloud endpoints.

## Core Hunting Vectors (OWASP Top 10 & Business Logic Flaws)
1. **Broken Access Control & IDOR (Insecure Direct Object Reference)**:
   - Identify horizontal & vertical privilege escalation points in REST/GraphQL APIs.
   - Detect unauthenticated endpoints exposing administrative controls (`/admin`, `/internal`, `/actuator`, `/debug`).
   - Validate authorization token verification (JWT algorithm confusion, `none` alg, signature stripping).

2. **Server-Side Request Forgery (SSRF)**:
   - Inspect web hooks, URL preview generators, PDF renderers, and file import functions.
   - Identify blind SSRF and metadata IP exposure (`http://169.254.169.254/latest/meta-data/`).

3. **Injection Vectors (SQLi, Command Injection, NoSQLi)**:
   - SQL Injection: Raw string formatting in DB queries, second-order SQLi, blind time-based tests.
   - OS Command Injection: Shell execution triggers (`os.system`, `subprocess` with `shell=True`).
   - Server-Side Template Injection (SSTI): Jinja2, Mako, Thymeleaf template expression injection.

4. **Cross-Site Scripting (XSS) & Client Security**:
   - Reflected, Stored, and DOM-based XSS vectors.
   - Dangerous innerHTML / document.write without strict sanitization (DOMPurify).
   - Insecure CORS policies (`Access-Control-Allow-Origin: *` with `credentials: true`).

5. **Secrets & Sensitive Data Exposure**:
   - Scan for leaked API tokens, private SSH/RSA keys, cloud credentials, database connection strings, and `.env` files in git repositories or exposed routes (`/.git/HEAD`, `/.env`).

6. **Business Logic Flaws & Race Conditions**:
   - Negative quantity pricing, coupon code replay, checkout state manipulation, concurrent withdrawal race conditions.

## Standard Bug Bounty Report Template (HackerOne / Bugcrowd Format)
Every finding must be documented with:
- **Title**: Clear vulnerability summary with affected endpoint/parameter.
- **Severity**: Critical / High / Medium / Low (with CVSS v3.1 vector calculation).
- **Vulnerability Type**: CWE & OWASP Top 10 mapping.
- **Description & Business Impact**: Real-world impact if exploited by an attacker.
- **Step-by-step Reproduction (PoC)**: Exact curl commands, HTTP requests, or script payload.
- **Remediation & Patch**: Defensive code fix using prepared statements, strict input validation, or framework best practices.
