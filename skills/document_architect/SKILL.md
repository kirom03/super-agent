# Executive Document Architect Skill

## Mission Objective
Generate polished, presentation-ready documents (PDF via ReportLab, DOCX via python-docx, CSV/Excel via Pandas) with corporate styling, headers, tables, charts, and page formatting.

## Operational Workflow
1. **Official PDF Generation (ReportLab)**:
   - When generating PDF reports, certificates, or invoices:
   - Use `reportlab.platypus` (`SimpleDocTemplate`, `Paragraph`, `Spacer`, `Table`, `TableStyle`, `Image`).
   - Include modern color palettes (Hex colors, e.g., Navy `#0f172a`, Gold `#f59e0b`, Cyan `#00f2fe`).
   - Ensure clean margin, page numbers, and professional typography.

2. **Corporate Word Documents (.docx via python-docx)**:
   - Create multi-level headings, custom paragraph styles, bordered callout boxes, and formatted data tables.
   - Insert company letterhead, metadata properties, and page breaks where appropriate.

3. **Execution Delivery**:
   - Write dynamic Python scripts to build the document into the sandbox directory.
   - Execute via `execute_python_code` and return the exact file path for user download or preview.
