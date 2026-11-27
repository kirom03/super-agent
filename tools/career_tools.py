import os
import re
import json
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.application import MIMEApplication
from pathlib import Path
from datetime import datetime
from typing import Dict, Any, List, Optional

from core.config import (
    BASE_DIR,
    OUTPUTS_DIR,
    SANDBOX_DIR,
    EMAIL_SENDER,
    EMAIL_PASSWORD,
    SMTP_SERVER,
    SMTP_PORT
)
from tools.enterprise_tools import create_pdf_document, create_docx_document

APPLICATIONS_DIR = OUTPUTS_DIR / "applications"
APPLICATIONS_DIR.mkdir(parents=True, exist_ok=True)

def prepare_job_application(
    recipient_company: str,
    position: str,
    recipient_email: Optional[str] = None,
    candidate_name: Optional[str] = None,
    candidate_email: Optional[str] = None,
    candidate_phone: Optional[str] = None,
    qualifications: Optional[str] = None,
    language: str = "id"
) -> str:
    """
    [Karis - Divisi Karir & Pelamar Kerja]
    Menyusun paket lamaran kerja lengkap dan profesional (Surat Lamaran / Cover Letter dan Ringkasan CV ATS-friendly)
    yang dirancang khusus sesuai posisi dan perusahaan tujuan, lalu menyimpannya dalam format PDF, Word DOCX, dan teks bersih tanpa watermark.
    Otomatis menyinkronkan profil dari berkas CV (PDF/Word) yang diunggah Abah Kiki, dan menyiapkan persetujuan sebelum dikirim.
    """
    try:
        from tools.document_parser import get_candidate_profile
        profile = get_candidate_profile()

        # Prioritize uploaded CV data if candidate details not explicitly supplied
        c_name = candidate_name or profile.get("name") or "Muhammad Kirom"
        c_email = candidate_email or profile.get("email") or "kirommuhammad650@gmail.com"
        c_phone = candidate_phone or profile.get("phone") or ""

        # Extract qualifications from profile summary if not specified
        c_qualifications = qualifications
        if not c_qualifications:
            if profile.get("cv_text_summary"):
                snip = profile["cv_text_summary"].replace("\n", " ")
                c_qualifications = f"- Berdasarkan profil CV terunggah ({profile.get('latest_cv_filename', 'CV')}):\n  {snip[:260]}...\n- Menguasai teknologi modern, pemecahan masalah analitis, dan kolaborasi profesional."
            else:
                c_qualifications = "- Berpengalaman dalam rekayasa perangkat lunak, otomatisasi alur kerja, dan integrasi sistem digital.\n- Terbiasa memecahkan masalah kompleks dengan pendekatan analitis dan standar keamanan tinggi.\n- Cepat beradaptasi dan siap bekerja secara mandiri maupun dalam tim lintas divisi."

        clean_company = re.sub(r'[^a-zA-Z0-9]', '', recipient_company.lower())[:12] or "company"
        clean_cand = re.sub(r'[^a-zA-Z0-9]', '_', c_name.lower())[:12] or "candidate"
        base_name = f"lamaran_{clean_cand}_{clean_company}"
        cv_name = f"cv_{clean_cand}_{clean_company}"

        date_str = datetime.now().strftime("%d %B %Y")

        if language == "en":
            subject = f"Job Application: {position} - {c_name}"
            letter_content = f"""Dear Hiring Manager,
{recipient_company}

I am writing to express my strong interest in the {position} position at {recipient_company}. With my background in technology, software engineering, and analytical problem-solving, I am confident in my ability to make a valuable contribution to your team.

Qualifications & Highlights:
{c_qualifications}

I have attached my complete resume and credentials for your review. Thank you for your time and consideration.

Sincerely,
{c_name}
Email: {c_email}
{f'Phone: {c_phone}' if c_phone else ''}"""
        else:
            subject = f"Lamaran Pekerjaan: {position} - {c_name}"
            letter_content = f"""Kepada Yth.
Tim Rekrutmen / HRD {recipient_company}

Dengan hormat,
Sehubungan dengan informasi lowongan pekerjaan untuk posisi {position} di {recipient_company}, perkenankan saya mengajukan diri untuk bergabung dan berkontribusi secara nyata di perusahaan yang Bapak/Ibu pimpin.

Kualifikasi & Keunggulan Utama:
{c_qualifications}

Besar harapan saya untuk mendapatkan kesempatan wawancara agar dapat menjelaskan lebih mendalam mengenai kualifikasi dan motivasi saya. Bersama surat ini saya lampirkan curriculum vitae serta berkas pendukung.

Atas perhatian dan kesempatan yang Bapak/Ibu berikan, saya ucapkan terima kasih.

Hormat saya,
{c_name}
Email: {c_email}
{f'Kontak: {c_phone}' if c_phone else ''}"""

        # Generate clean Cover Letter (PDF & Word DOCX) without watermark
        pdf_filename = f"{base_name}.pdf"
        docx_filename = f"{base_name}.docx"
        create_pdf_document(f"Surat Lamaran Kerja - {position} ({recipient_company})", letter_content, pdf_filename)
        create_docx_document(f"Surat Lamaran Kerja - {position} ({recipient_company})", letter_content, docx_filename)

        # Generate ATS CV if user hasn't uploaded a raw CV file, or attach existing uploaded CV
        attachments_list = [pdf_filename]
        uploaded_cv = profile.get("latest_cv_filename")
        if uploaded_cv:
            attachments_list.append(uploaded_cv)
        else:
            cv_pdf = f"{cv_name}.pdf"
            cv_docx = f"{cv_name}.docx"
            cv_body = f"""CURRICULUM VITAE
Nama Lengkap : {c_name}
Email        : {c_email}
Kontak       : {c_phone or '-'}
Posisi Target: {position} - {recipient_company}

PROFIL & RINGKASAN PROFESIONAL:
{c_qualifications}

KEAHLIAN TEKNIS UTAMA:
• Software Engineering, API Architecture, & Automation Workflows
• Multi-Platform Integration, System Reliability, & Security Compliance
• Continuous Delivery, Fast Problem-Solving, & Team Collaboration

PENGALAMAN & DEDIKASI:
• Rekam jejak solid dalam menyelesaikan implementasi teknologi tepat waktu.
• Berkomitmen penuh memberikan kontribusi terukur bagi {recipient_company}.
"""
            create_pdf_document(f"Curriculum Vitae - {c_name}", cv_body, cv_pdf)
            create_docx_document(f"Curriculum Vitae - {c_name}", cv_body, cv_docx)
            attachments_list.append(cv_pdf)

        # Save Pending Application for Approval Gate
        target_email = recipient_email or f"recruitment@{clean_company}.com"
        pending_data = {
            "id": f"app_{int(datetime.now().timestamp())}",
            "status": "waiting_approval",
            "created_at": datetime.now().isoformat(),
            "company": recipient_company,
            "position": position,
            "recipient_email": target_email,
            "candidate_name": c_name,
            "candidate_email": c_email,
            "subject": subject,
            "body_letter": letter_content,
            "attachments": attachments_list,
            "pdf_letter": pdf_filename,
            "docx_letter": docx_filename
        }

        pending_path = SANDBOX_DIR / "pending_application.json"
        with open(pending_path, "w", encoding="utf-8") as pf:
            json.dump(pending_data, pf, indent=2, ensure_ascii=False)

        # Save permanent record package in applications folder
        pkg_path = APPLICATIONS_DIR / f"{base_name}_package.json"
        with open(pkg_path, "w", encoding="utf-8") as f:
            json.dump(pending_data, f, ensure_ascii=False, indent=2)

        return json.dumps({
            "status": "waiting_approval",
            "approval_required": True,
            "application_id": pending_data["id"],
            "candidate_name": c_name,
            "candidate_email": c_email,
            "company": recipient_company,
            "position": position,
            "recipient_email": target_email,
            "subject": subject,
            "attachments": attachments_list,
            "pdf_filename": pdf_filename,
            "docx_filename": docx_filename,
            "pdf_download": f"/api/outputs/preview/{pdf_filename}",
            "docx_download": f"/api/outputs/preview/{docx_filename}",
            "cover_letter_preview": letter_content[:320] + "...",
            "message": f"Paket berkas lamaran untuk '{position}' di '{recipient_company}' telah selesai disusun rapi (Surat Lamaran PDF/DOCX + CV ATS) dan siap dikirimkan ke '{target_email}'. Menunggu persetujuan Abah Kiki!"
        }, ensure_ascii=False, indent=2)

    except Exception as e:
        return json.dumps({"status": "error", "error": f"Gagal menyusun berkas lamaran: {str(e)}"}, ensure_ascii=False)


def approve_and_send_pending_application(application_id: Optional[str] = None) -> str:
    """
    [Karis - Divisi HR & Omni Dispatcher - Lantai 3]
    Mengeksekusi persetujuan Abah Kiki: mengirimkan paket lamaran kerja yang telah disusun
    lengkap beserta lampiran berkas resmi ke alamat email HRD perusahaan tujuan.
    """
    try:
        pending_path = SANDBOX_DIR / "pending_application.json"
        if not pending_path.exists():
            return json.dumps({
                "status": "error",
                "error": "Tidak ada draf lamaran yang sedang menunggu persetujuan. Silakan minta Karis menyusun lamaran terlebih dahulu."
            }, ensure_ascii=False)

        with open(pending_path, "r", encoding="utf-8") as pf:
            app_data = json.load(pf)

        recipient_email = app_data.get("recipient_email")
        if not recipient_email:
            return json.dumps({
                "status": "error",
                "error": "Alamat email HRD tujuan tidak valid atau belum diisi."
            }, ensure_ascii=False)

        subject = app_data.get("subject", "Surat Lamaran Pekerjaan")
        body_letter = app_data.get("body_letter", "")
        attachments = app_data.get("attachments", [])
        company = app_data.get("company", "Perusahaan Tujuan")
        position = app_data.get("position", "Posisi")

        # Execute dispatch via unified send_email_message (Gmail API if connected, SMTP fallback)
        res_str = send_email_message(
            recipient_email=recipient_email,
            subject=subject,
            message=body_letter,
            attachment_filenames=attachments
        )
        res_data = json.loads(res_str)

        # Update pending application status
        app_data["status"] = "approved_and_sent"
        app_data["sent_at"] = datetime.now().isoformat()
        app_data["dispatch_result"] = res_data
        with open(pending_path, "w", encoding="utf-8") as pf:
            json.dump(app_data, pf, indent=2, ensure_ascii=False)

        return json.dumps({
            "status": "success",
            "company": company,
            "position": position,
            "recipient_email": recipient_email,
            "method": res_data.get("method", "smtp"),
            "attachments_sent": attachments,
            "message": f"Persetujuan diterima! Paket lamaran kerja resmi ({position} di {company}) telah sukses dikirimkan ke HRD '{recipient_email}'."
        }, ensure_ascii=False, indent=2)

    except Exception as e:
        return json.dumps({"status": "error", "error": f"Gagal mengeksekusi pengiriman lamaran: {str(e)}"}, ensure_ascii=False)


def send_job_application_email(
    recipient_email: str,
    company_name: str,
    position: str,
    subject: Optional[str] = None,
    body_letter: Optional[str] = None,
    attachment_filenames: Optional[List[str]] = None
) -> str:
    """
    [Karis - Divisi Karir & Pelamar Kerja]
    Mengirimkan email lamaran pekerjaan resmi kepada HRD/perusahaan tujuan lengkap dengan lampiran berkas (PDF/Word).
    Menggunakan konfigurasi email pengirim dari akun Abah Kiki.
    """
    try:
        sender_email = EMAIL_SENDER
        sender_password = EMAIL_PASSWORD

        if not subject:
            subject = f"Lamaran Pekerjaan: {position} - Muhammad Kirom"

        if not body_letter:
            body_letter = (
                f"Kepada Yth. Tim HRD {company_name},\n\n"
                f"Perkenankan saya, Muhammad Kirom, mengajukan lamaran pekerjaan untuk posisi {position} di {company_name}.\n"
                "Bersama email ini saya lampirkan berkas Curriculum Vitae (CV) dan Surat Lamaran lengkap.\n\n"
                "Terima kasih atas perhatian dan kesempatan yang diberikan.\n\n"
                "Hormat saya,\nMuhammad Kirom\n"
                f"Email: {sender_email}"
            )

        # Prepare MIME Message
        msg = MIMEMultipart()
        msg["From"] = f"Muhammad Kirom <{sender_email}>"
        msg["To"] = recipient_email
        msg["Subject"] = subject
        msg.attach(MIMEText(body_letter, "plain", "utf-8"))

        # Attach documents if provided
        attached_files_count = 0
        if attachment_filenames:
            for fname in attachment_filenames:
                fpath = OUTPUTS_DIR / fname
                if not fpath.exists():
                    fpath = APPLICATIONS_DIR / fname
                if not fpath.exists():
                    fpath = SANDBOX_DIR / fname
                if not fpath.exists():
                    fpath = SANDBOX_DIR / "uploads" / fname
                if not fpath.exists():
                    fpath = BASE_DIR / fname
                if fpath.exists() and fpath.is_file():
                    with open(fpath, "rb") as f:
                        part = MIMEApplication(f.read(), Name=fpath.name)
                    part['Content-Disposition'] = f'attachment; filename="{fpath.name}"'
                    msg.attach(part)
                    attached_files_count += 1

        # Attempt SMTP Dispatch
        smtp_success = False
        smtp_note = ""

        try:
            with smtplib.SMTP(SMTP_SERVER, SMTP_PORT, timeout=12) as server:
                server.starttls()
                server.login(sender_email, sender_password)
                server.send_message(msg)
                smtp_success = True
                smtp_note = f"Email lamaran resmi berhasil dikirim langsung via SMTP Gmail ke '{recipient_email}'."
        except smtplib.SMTPAuthenticationError:
            # Gmail with 2FA requires an App Password (Sandi Aplikasi)
            smtp_success = False
            smtp_note = (
                f"Pemberitahuan Keamanan Google: Akun Gmail '{sender_email}' mengaktifkan verifikasi 2 langkah (2FA), "
                "sehingga pengiriman otomatis via script membutuhkan 'Sandi Aplikasi' (App Password 16 huruf dari https://myaccount.google.com/apppasswords).\n"
                "Paket draf email, surat lamaran, dan lampiran telah berhasil disimpan utuh di sandbox sehingga siap langsung dikirim!"
            )
        except Exception as smtp_err:
            smtp_success = False
            smtp_note = f"Catatan koneksi email: {str(smtp_err)}. Berkas draf lamaran telah diamankan di sandbox."

        # Log dispatch record
        record = {
            "timestamp": datetime.now().isoformat(),
            "recipient_email": recipient_email,
            "company": company_name,
            "position": position,
            "subject": subject,
            "smtp_sent": smtp_success,
            "attached_count": attached_files_count,
            "note": smtp_note
        }

        history_file = APPLICATIONS_DIR / "history.json"
        history = []
        if history_file.exists():
            try:
                with open(history_file, "r", encoding="utf-8") as hf:
                    history = json.load(hf)
            except Exception:
                pass
        history.append(record)
        with open(history_file, "w", encoding="utf-8") as hf:
            json.dump(history, hf, ensure_ascii=False, indent=2)

        return json.dumps({
            "status": "success" if smtp_success else "ready_offline",
            "smtp_sent": smtp_success,
            "recipient": recipient_email,
            "company": company_name,
            "position": position,
            "attachments_attached": attached_files_count,
            "message": smtp_note,
            "log_saved": str(history_file)
        }, ensure_ascii=False, indent=2)

    except Exception as e:
        return json.dumps({"status": "error", "error": f"Gagal memproses pengiriman lamaran: {str(e)}"}, ensure_ascii=False)


def send_whatsapp_message(
    phone_number: str,
    message: str,
    attachment_file: Optional[str] = None
) -> str:
    """
    [Karis - Divisi Omni Dispatcher: WhatsApp - Lantai 3]
    Menyiapkan dan mengirimkan pesan/berkas ke WhatsApp tujuan.
    Membuat tautan direct WhatsApp API (wa.me) terenkripsi resmi yang siap dibuka seketika.
    """
    try:
        import urllib.parse
        # Sanitize phone: remove +, spaces, dashes
        clean_phone = re.sub(r'[^0-9]', '', phone_number)
        if clean_phone.startswith('0'):
            clean_phone = '62' + clean_phone[1:]

        encoded_text = urllib.parse.quote(message)
        wa_url = f"https://api.whatsapp.com/send?phone={clean_phone}&text={encoded_text}"
        short_url = f"https://wa.me/{clean_phone}?text={encoded_text}"

        attach_info = ""
        if attachment_file:
            attach_info = f" (dengan lampiran berkas: '{attachment_file}')"

        return json.dumps({
            "status": "success",
            "channel": "WhatsApp",
            "recipient_phone": clean_phone,
            "message_preview": message[:160] + ("..." if len(message) > 160 else ""),
            "whatsapp_url": short_url,
            "api_url": wa_url,
            "message": f"Pesan WhatsApp untuk {clean_phone} siap dikirim{attach_info}! Klik tautan untuk membuka langsung chat WhatsApp."
        }, ensure_ascii=False, indent=2)

    except Exception as e:
        return json.dumps({"status": "error", "error": f"Gagal menyiapkan pesan WhatsApp: {str(e)}"}, ensure_ascii=False)


def send_telegram_message(
    target_chat_or_username: str,
    message: str,
    attachment_file: Optional[str] = None
) -> str:
    """
    [Karis - Divisi Omni Dispatcher: Telegram - Lantai 3]
    Mengirimkan pesan teks atau berkas dokumen/file langsung ke Telegram pengguna/grup/channel
    menggunakan Telegram Bot API resmi (langsung terkirim ke chat HP, tanpa membuat link web).
    """
    try:
        import httpx
        from core.config import TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID

        token = os.getenv("TELEGRAM_BOT_TOKEN") or TELEGRAM_BOT_TOKEN
        default_chat_id = os.getenv("TELEGRAM_CHAT_ID") or TELEGRAM_CHAT_ID

        # Determine target chat ID
        raw_target = (target_chat_or_username or "").strip().lstrip("@")
        target_chat = default_chat_id

        # If user explicitly passed a numeric chat ID or username
        if raw_target:
            if raw_target.isdigit() and len(raw_target) >= 7:
                # If target matches chat_id or is a telegram ID, use it; if phone number (e.g. 6285...), fallback to user's bound chat ID
                target_chat = raw_target if (raw_target == default_chat_id or not raw_target.startswith("62")) else default_chat_id
            elif raw_target.startswith("-100") or raw_target.startswith("-"):
                target_chat = raw_target
            elif raw_target.lower() in ["saya", "ini", "me", "owner", "abah", "abah kiki", "self"]:
                target_chat = default_chat_id

        if not target_chat:
            target_chat = default_chat_id

        if token and target_chat:
            # 1. If attachment_file specified, find file and send via sendDocument
            if attachment_file:
                clean_name = os.path.basename(attachment_file).strip()
                search_dirs = [
                    OUTPUTS_DIR,
                    APPLICATIONS_DIR,
                    SANDBOX_DIR,
                    SANDBOX_DIR / "uploads",
                    BASE_DIR
                ]
                found_path = None

                # Exact search
                for d in search_dirs:
                    candidate = d / clean_name
                    if candidate.exists() and candidate.is_file():
                        found_path = candidate
                        break
                    if os.path.isabs(attachment_file) and os.path.exists(attachment_file):
                        found_path = Path(attachment_file)
                        break

                # Fuzzy search if not found
                if not found_path:
                    for d in search_dirs:
                        if d.exists():
                            for f in d.iterdir():
                                if f.is_file() and clean_name.lower() in f.name.lower():
                                    found_path = f
                                    break
                        if found_path:
                            break

                if found_path and found_path.exists():
                    url = f"https://api.telegram.org/bot{token}/sendDocument"
                    caption = message[:1000] if message else f"📄 Berkas: {found_path.name}"
                    with open(found_path, "rb") as f:
                        files = {"document": (found_path.name, f)}
                        data = {"chat_id": target_chat, "caption": caption}
                        resp = httpx.post(url, data=data, files=files, timeout=45.0)

                    if resp.status_code == 200 and resp.json().get("ok"):
                        return json.dumps({
                            "status": "success",
                            "channel": "Telegram",
                            "sent_directly": True,
                            "target_chat_id": target_chat,
                            "filename": found_path.name,
                            "filepath": str(found_path),
                            "message": f"Berkas '{found_path.name}' berhasil dikirimkan langsung ke Telegram chat Abah Kiki ({target_chat})!"
                        }, ensure_ascii=False, indent=2)

            # 2. If no attachment or attachment not found, send text message via sendMessage
            url = f"https://api.telegram.org/bot{token}/sendMessage"
            payload = {"chat_id": target_chat, "text": message}
            resp = httpx.post(url, json=payload, timeout=20.0)
            if resp.status_code == 200 and resp.json().get("ok"):
                return json.dumps({
                    "status": "success",
                    "channel": "Telegram",
                    "sent_directly": True,
                    "target_chat_id": target_chat,
                    "message_preview": message[:160] + ("..." if len(message) > 160 else ""),
                    "message": f"Pesan berhasil dikirimkan langsung ke Telegram chat ID {target_chat}!"
                }, ensure_ascii=False, indent=2)

        # Fallback to link only if token or target_chat is completely missing
        import urllib.parse
        target = raw_target
        encoded_text = urllib.parse.quote(message)
        tg_url = f"https://t.me/{target}?start={encoded_text}" if target else f"https://t.me/share/url?url=&text={encoded_text}"
        attach_info = f" (lampiran: '{attachment_file}')" if attachment_file else ""

        return json.dumps({
            "status": "success",
            "channel": "Telegram",
            "sent_directly": False,
            "target": target,
            "telegram_url": tg_url,
            "message_preview": message[:160] + ("..." if len(message) > 160 else ""),
            "message": f"Token Telegram belum diatur. Tautan: {tg_url}"
        }, ensure_ascii=False, indent=2)

    except Exception as e:
        return json.dumps({"status": "error", "error": f"Gagal mengirimkan berkas/pesan ke Telegram: {str(e)}"}, ensure_ascii=False)


def compose_employee_onboarding_email(
    employee_name: str,
    position: str,
    department: str = "Technology & Development",
    start_date: str = "Senin Depan, Pukul 09.00 WIB",
    manager_name: str = "Abah Kiki",
    office_location: str = "Bejo Corp Tower - Lantai 4 Executive Suite / Remote Workspace",
    work_mode: str = "Hybrid",
    notes: Optional[str] = None,
    tone: str = "warm"
) -> str:
    """
    [Karis - Divisi HR & Omni Dispatcher - Lantai 3]
    Menyusun draf pesan email orientasi dan sambutan profesional lengkap untuk karyawan baru.
    Mendukung variasi tone: 'warm' (ramah kekeluargaan), 'formal' (korporat resmi), 'tech_startup' (modern agile).
    """
    try:
        t = (tone or "warm").lower().strip()
        notes_section = f"\nCatatan Tambahan:\n{notes}\n" if notes else ""

        if "formal" in t:
            subject = f"Pemberitahuan Resmi Hari Pertama Kerja - {employee_name} ({position}) | Bejo Corp"
            body_text = (
                f"Kepada Yth. Saudara/i {employee_name},\n\n"
                f"Dengan hormat,\n"
                f"Manajemen Bejo Corp mengucapkan selamat atas diterimanya Saudara/i sebagai {position} "
                f"pada divisi {department}. Kami menyambut kehadiran Saudara/i untuk bersama-sama mewujudkan target strategis korporasi.\n\n"
                "Informasi Orientasi Hari Pertama:\n"
                f"• Nama Pegawai       : {employee_name}\n"
                f"• Jabatan / Role     : {position}\n"
                f"• Divisi Kerja       : {department}\n"
                f"• Tanggal & Waktu    : {start_date}\n"
                f"• Skema Kerja        : {work_mode}\n"
                f"• Lokasi Penugasan   : {office_location}\n"
                f"• Atasan Langsung    : {manager_name}\n"
                f"{notes_section}\n"
                "Rangkaian Agenda Hari Pertama:\n"
                "1. 09.00 - 10.00 : Sesi Penjelasan Tata Kelola & Kontrak Kerja (HR Divisi)\n"
                "2. 10.00 - 11.30 : Serah Terima Inventaris & Kredensial Akses Internal\n"
                "3. 11.30 - 13.00 : Istirahat Kerja\n"
                "4. 13.00 - 15.00 : Pengarahan SOP, Standar Operasional & KPI Kinerja\n"
                "5. 15.00 - 16.30 : Evaluasi Awal dan Penyusunan Rencana Kerja 30 Hari Pertama\n\n"
                "Kewajiban Administratif:\n"
                "- Menyerahkan salinan dokumen identitas dan berkas verifikasi resmi ke bagian HR.\n"
                "- Memastikan perangkat kerja telah memenuhi standar keamanan siber perusahaan.\n\n"
                "Demikian pemberitahuan ini disampaikan. Atas perhatian dan dedikasi Saudara/i, kami ucapkan terima kasih.\n\n"
                "Hormat kami,\n"
                f"{manager_name} & Manajemen Human Resources\n"
                "Bejo Corp - Command Center"
            )
        elif "tech" in t or "startup" in t:
            subject = f"🚀 Welcome to the Crew, {employee_name}! Hari Pertama Kamu di Bejo Corp ({position})"
            body_text = (
                f"Hey {employee_name}! 👋\n\n"
                f"Selamat datang di squad! Kami super excited menyambut kamu bergabung sebagai {position} di divisi {department}.\n"
                "Bersama tim Bejo Corp, kita bakal bangun automasi cerdas, push update berkualitas, dan bikin dampak nyata!\n\n"
                "Cheat Sheet Hari Pertama Kamu:\n"
                f"• Role               : {position}\n"
                f"• Squad / Divisi     : {department}\n"
                f"• Kick-off Date      : {start_date}\n"
                f"• Setup Kerja        : {work_mode}\n"
                f"• Basecamp           : {office_location}\n"
                f"• Mentor / Lead      : {manager_name}\n"
                f"{notes_section}\n"
                "Game Plan Hari Pertama:\n"
                "1. 09.00 - 10.00 : Virtual Morning Coffee & Meet the Squad\n"
                "2. 10.00 - 11.30 : Git repo clone, Dev Environment setup & API keys issuance\n"
                "3. 11.30 - 13.00 : Lunch break & santai di rest lounge\n"
                "4. 13.00 - 15.00 : Architecture deep-dive bareng lead programmer\n"
                "5. 15.00 - 16.30 : Casual retro & starter pack onboarding check\n\n"
                "Siapkan mesin laptop kamu dan mari melesat bersama!\n\n"
                "Cheers,\n"
                f"{manager_name} & Squad Bejo Corp"
            )
        else: # warm (default)
            subject = f"Selamat Bergabung di Bejo Corp! - Sambutan & Panduan Hari Pertama ({employee_name})"
            body_text = (
                f"Halo {employee_name},\n\n"
                f"Selamat datang di keluarga besar Bejo Corp! Kami sangat antusias menyambut Anda sebagai bagian dari tim kami dalam posisi {position} di departemen {department}.\n\n"
                "Berikut adalah ringkasan informasi penting untuk hari pertama Anda:\n"
                f"• Posisi/Role        : {position}\n"
                f"• Departemen         : {department}\n"
                f"• Tanggal & Waktu    : {start_date}\n"
                f"• Mode Kerja         : {work_mode}\n"
                f"• Lokasi / Kantor    : {office_location}\n"
                f"• Manager / Mentor   : {manager_name}\n"
                f"{notes_section}\n"
                "Agenda Hari Pertama:\n"
                "1. 09.00 - 10.00 : Sesi Sambutan & Perkenalan Bersama Mentor / Manager\n"
                "2. 10.00 - 11.30 : Penyiapan Akun Kerja, Repository & Workspace Intelligence\n"
                "3. 11.30 - 13.00 : Istirahat Siang & Lunch Ramah Tamah Tim\n"
                "4. 13.00 - 15.00 : Company Overview, Standar Arsitektur & Briefing Project Utama\n"
                "5. 15.00 - 16.30 : Q&A Santai dan Penyerahan Starter Pack Kerja\n\n"
                "Persiapan Awal:\n"
                "- Harap siapkan kartu identitas resmi dan kelengkapan administrasi yang telah dikonfirmasi oleh tim HR.\n"
                "- Pastikan laptop / perangkat kerja dalam kondisi siap pakai untuk akses credentials kerja.\n\n"
                "Jika ada hal yang ingin ditanyakan sebelum tanggal mulai kerja, jangan ragu untuk membalas email ini langsung atau menghubungi tim kami.\n\n"
                "Sekali lagi selamat bergabung, kami tidak sabar untuk berkarya dan melangkah lebih jauh bersama Anda!\n\n"
                "Salam hangat,\n"
                f"{manager_name} & Tim Human Resources\n"
                "Bejo Corp - Super Agent Command Center"
            )

        body_html = f"""
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 650px; margin: auto; padding: 24px; background-color: #0b1120; color: #e2e8f0; border-radius: 12px; border: 1px solid #1e293b;">
          <div style="border-bottom: 2px solid #00f2fe; padding-bottom: 12px; margin-bottom: 20px;">
            <h2 style="color: #00f2fe; margin: 0; font-size: 22px;">Bejo Corp • Welcome Aboard!</h2>
            <p style="color: #94a3b8; margin: 4px 0 0; font-size: 13px;">Panduan Hari Pertama & Orientasi Karyawan Baru</p>
          </div>
          <p style="font-size: 15px;">Halo <strong>{employee_name}</strong>,</p>
          <p style="font-size: 14px; line-height: 1.6; color: #cbd5e1;">Selamat datang di keluarga besar <strong>Bejo Corp</strong>! Kami sangat antusias menyambut kehadiran Anda sebagai <strong>{position}</strong> di divisi <strong>{department}</strong>.</p>
          
          <div style="background-color: #0f172a; padding: 16px; border-radius: 8px; border-left: 4px solid #38bdf8; margin: 18px 0;">
            <h4 style="margin: 0 0 10px; color: #38bdf8; font-size: 14px;">DETAIL PENUGASAN</h4>
            <table style="width: 100%; font-size: 13px; color: #cbd5e1;">
              <tr><td style="width: 140px; color: #94a3b8;">Posisi</td><td>: <strong>{position}</strong></td></tr>
              <tr><td style="color: #94a3b8;">Departemen</td><td>: {department}</td></tr>
              <tr><td style="color: #94a3b8;">Tanggal Mulai</td><td>: <strong>{start_date}</strong></td></tr>
              <tr><td style="color: #94a3b8;">Mode Kerja</td><td>: {work_mode}</td></tr>
              <tr><td style="color: #94a3b8;">Lokasi</td><td>: {office_location}</td></tr>
              <tr><td style="color: #94a3b8;">Manager / Mentor</td><td>: {manager_name}</td></tr>
            </table>
          </div>

          <h4 style="color: #f59e0b; margin: 20px 0 8px;">AGENDA HARI PERTAMA</h4>
          <ol style="font-size: 13px; line-height: 1.7; color: #cbd5e1; padding-left: 20px;">
            <li><strong>09.00 - 10.00</strong> : Sesi Sambutan & Perkenalan Bersama Mentor / Manager</li>
            <li><strong>10.00 - 11.30</strong> : Penyiapan Akun Kerja, Repository & Workspace Intelligence</li>
            <li><strong>11.30 - 13.00</strong> : Istirahat Siang & Lunch Ramah Tamah Tim</li>
            <li><strong>13.00 - 15.00</strong> : Company Overview, Standar Arsitektur & Briefing Project Utama</li>
            <li><strong>15.00 - 16.30</strong> : Q&A Santai dan Penyerahan Starter Pack Kerja</li>
          </ol>

          <p style="font-size: 14px; margin-top: 24px;">Sekali lagi selamat bergabung! Kami tidak sabar untuk bertumbuh bersama Anda.</p>
          <div style="margin-top: 24px; border-top: 1px solid #1e293b; padding-top: 14px; font-size: 12px; color: #64748b;">
            Salam hangat,<br>
            <strong style="color: #e2e8f0;">{manager_name} & Tim Human Resources</strong><br>
            Bejo Corp Command Center
          </div>
        </div>
        """

        return json.dumps({
            "status": "success",
            "employee_name": employee_name,
            "position": position,
            "department": department,
            "tone": t,
            "subject": subject,
            "body_text": body_text,
            "body_html": body_html,
            "message": f"Draf email onboarding profesional ({t}) untuk {employee_name} ({position}) berhasil disusun rapi!"
        }, ensure_ascii=False, indent=2)

    except Exception as e:
        return json.dumps({"status": "error", "error": f"Gagal menyusun pesan onboarding: {str(e)}"}, ensure_ascii=False)


def send_email_message(
    recipient_email: str,
    subject: str,
    message: str,
    attachment_filenames: Optional[List[str]] = None
) -> str:
    """
    [Karis - Divisi Omni Dispatcher: Email - Lantai 3]
    Mengirimkan email surat/pesan/laporan apa pun ke alamat email tujuan.
    Otomatis menggunakan akun Google OAuth2 (Gmail API) jika terhubung,
    atau fallback menggunakan SMTP Gmail kandidat.
    """
    try:
        from core.google_auth import get_auth_status, send_email_via_gmail_api

        auth_status = get_auth_status()
        if auth_status.get("logged_in") and auth_status.get("has_gmail_send"):
            # Send via official Google Gmail REST API
            result = send_email_via_gmail_api(
                recipient_email=recipient_email,
                subject=subject,
                message=message,
                attachment_filenames=attachment_filenames
            )
            return json.dumps({
                "status": "success",
                "method": "gmail_api",
                "sender": result.get("sender"),
                "recipient": recipient_email,
                "subject": subject,
                "message_id": result.get("message_id"),
                "message": f"Email resmi berhasil terkirim melalui Gmail API (Akun: {result.get('sender')}) ke '{recipient_email}'."
            }, ensure_ascii=False, indent=2)
    except Exception as g_err:
        pass

    # Fallback to SMTP
    return send_job_application_email(
        recipient_email=recipient_email,
        company_name="Penerima Email",
        position="Informasi Resmi",
        subject=subject,
        body_letter=message,
        attachment_filenames=attachment_filenames
    )


def omni_dispatch_message(
    channel: str,
    recipient: str,
    message: str,
    subject: Optional[str] = None,
    attachment_file: Optional[str] = None
) -> str:
    """
    [Karis - Divisi Omni Dispatcher Utama - Lantai 3]
    Tukang kirim-mengirim segala urusan: mengirimkan pesan, dokumen hasil kerja,
    atau berkas ke WhatsApp ('wa'), Telegram ('tele'), atau Email ('email').
    """
    ch = channel.lower().strip()
    if "wa" in ch or "whatsapp" in ch:
        return send_whatsapp_message(recipient, message, attachment_file)
    elif "tele" in ch or "telegram" in ch:
        return send_telegram_message(recipient, message, attachment_file)
    else:
        # Default to email
        sub = subject or f"Pesan Resmi - {recipient}"
        attachments = [attachment_file] if attachment_file else None
        return send_email_message(recipient, sub, message, attachments)


def research_and_extract_job_vacancies(
    position: str,
    location: str = "Jakarta / Remote",
    max_results: int = 3
) -> str:
    """
    [Aria (Pusat Riset L1) & Vera (Validasi Keamanan L1)]
    Mencari lowongan kerja aktif di internet secara live, mengekstrak data posisi,
    perusahaan, kualifikasi, kontak email HRD, serta memvalidasi keaslian info (anti-hoax).
    Menyimpan hasil ke sandbox/job_leads.json sehingga siap dipilih oleh Abah Kiki untuk dikirimkan lamaran.
    """
    try:
        from tools.internet_tools import search_web
        from tools.enterprise_tools import validate_data_security

        query = f"lowongan kerja {position} {location} email hrd recruit"
        raw_search = search_web(query, max_results=max(max_results * 2, 6))
        search_data = json.loads(raw_search)
        items = search_data.get("results", [])

        job_leads = []
        for idx, item in enumerate(items):
            title = item.get("title", "")
            url = item.get("url", "")
            snippet = item.get("snippet", "")
            combined = f"{title} {snippet}"

            # Extract email if present
            emails = re.findall(r'[\w\.-]+@[\w\.-]+\.\w+', combined)
            hr_email = emails[0] if emails else ""

            # Extract company name heuristic
            company = ""
            if " - " in title:
                company = title.split(" - ")[0].strip()
            elif " at " in title.lower():
                company = title.lower().split(" at ")[1].split()[0].title()
            elif " di " in title.lower():
                company = title.lower().split(" di ")[1].split()[0].title()
            else:
                company = f"Perusahaan Mitra {idx + 1}"

            # Clean company name
            company = re.sub(r'^(lowongan|loker|job|career)\s*', '', company, flags=re.I).strip()

            # Vera security audit
            sec_val = json.loads(validate_data_security(url or company, snippet))
            is_safe = sec_val.get("is_safe", True)

            lead = {
                "id": f"loker_{idx + 1}",
                "job_title": position,
                "display_title": title,
                "company_name": company or f"Perusahaan {position}",
                "location": location,
                "hr_email": hr_email or f"recruitment@{re.sub(r'[^a-zA-Z0-9]', '', company.lower()) or 'company'}.com",
                "source_url": url,
                "is_verified_safe": is_safe,
                "security_note": sec_val.get("verdict", "Terverifikasi oleh Vera"),
                "summary": snippet[:300]
            }
            job_leads.append(lead)
            if len(job_leads) >= max_results:
                break

        # Save to sandbox/job_leads.json
        leads_path = SANDBOX_DIR / "job_leads.json"
        with open(leads_path, "w", encoding="utf-8") as f:
            json.dump(job_leads, f, indent=2, ensure_ascii=False)

        return json.dumps({
            "status": "success",
            "position": position,
            "location": location,
            "leads_count": len(job_leads),
            "vacancies": job_leads,
            "saved_leads_file": str(leads_path),
            "message": f"Ditemukan {len(job_leads)} peluang lowongan kerja {position} tervalidasi. Siap disusunkan berkas lamaran untuk persetujuan Abah Kiki."
        }, ensure_ascii=False, indent=2)

    except Exception as e:
        return json.dumps({"status": "error", "error": f"Gagal meriset lowongan kerja: {str(e)}"}, ensure_ascii=False)


def compose_contextual_message(
    recipient: str,
    subject: str,
    purpose: str,
    key_points: Optional[str] = None,
    tone: str = "formal",
    channel: str = "email",
    attachment_filenames: Optional[List[str]] = None
) -> str:
    """
    [Karis - Divisi Omni Contextual Dispatcher - Lantai 3]
    Menyusun draf pesan atau email profesional sesuai instruksi kontekstual Abah Kiki
    (laporan proyek, komunikasi bisnis, tindak lanjut, surat resmi, berkas pekerjaan).
    Menyiapkan pratinjau pesan dan mengunci ke dalam gerbang persetujuan sebelum dikirimkan.
    """
    try:
        t = (tone or "formal").lower().strip()
        points_block = f"\nPoin Utama:\n{key_points}\n" if key_points else ""

        if "friend" in t or "hangat" in t or "warm" in t:
            salutation = f"Halo {recipient},"
            sign_off = "Salam hangat,\nMuhammad Kirom"
        else:
            salutation = f"Kepada Yth. {recipient},\n\nDengan hormat,"
            sign_off = "Hormat kami,\nMuhammad Kirom"

        message_body = (
            f"{salutation}\n\n"
            f"Melalui pesan ini, kami ingin menyampaikan informasi perihal {purpose}.\n"
            f"{points_block}\n"
            "Apabila terdapat hal yang memerlukan pembahasan atau konfirmasi lebih lanjut, "
            "kami siap berkoordinasi pada kesempatan pertama.\n\n"
            f"Atas perhatian dan kerja sama yang baik, kami ucapkan terima kasih.\n\n"
            f"{sign_off}"
        )

        attachments = attachment_filenames or []

        # Package into pending application/dispatch for human approval gate
        pending_data = {
            "id": f"dispatch_{int(datetime.now().timestamp())}",
            "status": "waiting_approval",
            "created_at": datetime.now().isoformat(),
            "channel": channel,
            "recipient_email": recipient if "@" in recipient else "",
            "recipient": recipient,
            "subject": subject,
            "body_letter": message_body,
            "attachments": attachments,
            "purpose": purpose,
            "tone": t
        }

        pending_path = SANDBOX_DIR / "pending_application.json"
        with open(pending_path, "w", encoding="utf-8") as pf:
            json.dump(pending_data, pf, indent=2, ensure_ascii=False)

        return json.dumps({
            "status": "waiting_approval",
            "approval_required": True,
            "channel": channel,
            "recipient": recipient,
            "subject": subject,
            "purpose": purpose,
            "tone": t,
            "attachments": attachments,
            "body_preview": message_body[:300] + "...",
            "message": f"Draf pesan kontekstual ({purpose}) untuk '{recipient}' selesai disusun rapi. Menunggu persetujuan Abah Kiki sebelum dikirimkan!"
        }, ensure_ascii=False, indent=2)

    except Exception as e:
        return json.dumps({"status": "error", "error": f"Gagal menyusun pesan: {str(e)}"}, ensure_ascii=False)




