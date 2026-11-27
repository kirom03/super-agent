# Document & PDF Intelligence Skill

## Mission Objective
Enable rapid parsing, extraction, statistical calculation, and high-fidelity synthesis of local and online documents (PDF, CSV, Markdown, Text, Codebases).

## Operational Workflow
1. **Document Inspection**:
   - For local text/code/markdown files: use `read_file`.
   - For structured tabular data (CSV/Excel/JSON): use `execute_python_code` with pandas or csv module to compute summaries, statistics, null counts, and column correlations.
   - For downloaded PDFs: inspect text blocks and extract tables into clean markdown tables.

2. **Executive Synthesis**:
   - Provide a concise 3-sentence summary of the core thesis.
   - Highlight key quantitative findings, dates, figures, and takeaways.
   - Outline key risks, assumptions, and methodologies used.
