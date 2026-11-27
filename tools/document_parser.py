import os
import io
import re
import json
from pathlib import Path
from typing import Dict, Any, Optional

import pypdf
import docx

from core.config import SANDBOX_DIR, OUTPUTS_DIR

UPLOADS_DIR = SANDBOX_DIR / "uploads"
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
PROFILE_PATH = SANDBOX_DIR / "candidate_profile.json"

def extract_text_from_bytes(file_bytes: bytes, filename: str) -> str:
    """Extracts raw readable text from PDF, DOCX, or text files using already installed libraries."""
    ext = Path(filename).suffix.lower()
    text = ""

    try:
        if ext == ".pdf":
            reader = pypdf.PdfReader(io.BytesIO(file_bytes))
            pages_text = []
            for idx, page in enumerate(reader.pages):
                page_str = page.extract_text() or ""
                if page_str.strip():
                    pages_text.append(f"[Halaman {idx + 1}]\n{page_str.strip()}")
            text = "\n\n".join(pages_text)

        elif ext in [".docx", ".doc"]:
            doc = docx.Document(io.BytesIO(file_bytes))
            para_text = [p.text for p in doc.paragraphs if p.text.strip()]
            for table in doc.tables:
                for row in table.rows:
                    row_vals = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                    if row_vals:
                        para_text.append(" | ".join(row_vals))
            text = "\n".join(para_text)

        else:
            text = file_bytes.decode("utf-8", errors="replace")

    except Exception as e:
        text = f"[Gagal mengekstrak berkas {filename}: {str(e)}]"

    return text.strip()

def extract_candidate_fields(text: str) -> Dict[str, Any]:
    """Heuristic extraction of candidate details (name, email, phone, skills)."""
    # Email detection
    email_match = re.search(r'[\w\.-]+@[\w\.-]+\.\w+', text)
    email = email_match.group(0) if email_match else ""

    # Phone detection (Indonesian / international format)
    phone_match = re.search(r'(\+62|62|08)[\d\s\-]{8,14}', text)
    phone = re.sub(r'[\s\-]', '', phone_match.group(0)) if phone_match else ""

    # Name heuristic: check first 5 non-empty lines
    lines = [l.strip() for l in text.split('\n') if l.strip()]
    candidate_name = ""
    for l in lines[:5]:
        clean_l = re.sub(r'^(curriculum vitae|cv|resume|profil|nama|name)\s*[-–|:]*\s*', '', l, flags=re.I).strip(" -–|:•")
        if clean_l and len(clean_l.split()) in [2, 3, 4] and not any(c in clean_l for c in ['@', 'http', '+', '08', ':']):
            candidate_name = clean_l
            break

    is_cv = bool(re.search(r'(curriculum vitae|resume|riwayat hidup|pengalaman kerja|pendidikan|skills|keahlian|work experience|education)', text, re.I))

    return {
        "candidate_name": candidate_name or "Kandidat",
        "candidate_email": email,
        "candidate_phone": phone,
        "is_cv_or_resume": is_cv,
        "raw_preview": text[:500]
    }

def save_uploaded_document(filename: str, file_bytes: bytes) -> Dict[str, Any]:
    """Saves uploaded file to sandbox/uploads and returns extracted text and metadata."""
    safe_name = re.sub(r'[^\w\.-]', '_', filename)
    target_path = UPLOADS_DIR / safe_name

    with open(target_path, "wb") as f:
        f.write(file_bytes)

    extracted_text = extract_text_from_bytes(file_bytes, filename)
    fields = extract_candidate_fields(extracted_text)

    # Persist or update candidate profile if it looks like a CV
    if fields["is_cv_or_resume"]:
        current_profile = get_candidate_profile()
        if fields["candidate_name"] and fields["candidate_name"] != "Kandidat":
            current_profile["name"] = fields["candidate_name"]
        if fields["candidate_email"]:
            current_profile["email"] = fields["candidate_email"]
        if fields["candidate_phone"]:
            current_profile["phone"] = fields["candidate_phone"]
        current_profile["latest_cv_filename"] = safe_name
        current_profile["latest_cv_path"] = str(target_path)
        current_profile["cv_text_summary"] = extracted_text[:2000]

        with open(PROFILE_PATH, "w", encoding="utf-8") as pf:
            json.dump(current_profile, pf, indent=2, ensure_ascii=False)

    return {
        "status": "success",
        "filename": safe_name,
        "saved_path": str(target_path),
        "file_size": len(file_bytes),
        "char_count": len(extracted_text),
        "extracted_text": extracted_text,
        "is_cv": fields["is_cv_or_resume"],
        "detected_fields": fields
    }

def get_candidate_profile() -> Dict[str, Any]:
    """Retrieves current candidate profile from sandbox or falls back to system defaults."""
    if PROFILE_PATH.exists():
        try:
            with open(PROFILE_PATH, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass

    return {
        "name": "Muhammad Kirom",
        "email": "kirommuhammad650@gmail.com",
        "phone": "",
        "latest_cv_filename": "",
        "latest_cv_path": "",
        "cv_text_summary": ""
    }
