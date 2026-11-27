import os
import sys
import json
import asyncio
from pathlib import Path
from typing import Dict, Any, Optional, List

# Patch Windows asyncio WinError 10054 on client disconnect
if sys.platform == "win32":
    try:
        import socket
        from asyncio.proactor_events import _ProactorBasePipeTransport

        def _safe_call_connection_lost(self, exc):
            if self._called_connection_lost:
                return
            try:
                self._protocol.connection_lost(exc)
            finally:
                if hasattr(self._sock, "shutdown") and self._sock.fileno() != -1:
                    try:
                        self._sock.shutdown(socket.SHUT_RDWR)
                    except OSError:
                        pass
                if self._sock is not None:
                    self._sock.close()
                    self._sock = None
                server = self._server
                if server is not None:
                    server._detach()
                    self._server = None
                self._called_connection_lost = True

        _ProactorBasePipeTransport._call_connection_lost = _safe_call_connection_lost
    except Exception:
        pass

from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import HTMLResponse, JSONResponse, StreamingResponse, FileResponse, Response, RedirectResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import webbrowser

# 1x1 transparent PNG bytes to safely satisfy missing scraped preview image requests without JSON 404
TRANSPARENT_PNG = b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4\x00\x00\x00\rIDATx\x9cc`\x00\x00\x00\x02\x00\x01H\xaf\xa4q\x00\x00\x00\x00IEND\xaeB`\x82'

from core.config import (
    BASE_DIR,
    SANDBOX_DIR,
    OUTPUTS_DIR,
    TEMPLATES_DIR,
    STATIC_DIR,
    ROUTER_BASE_URL,
    DEFAULT_MODEL,
    save_config
)
from core.agent import SuperAgent
from core.llm_client import ACTIVE_GEMINI_MODELS
from core.vscode_bridge import is_vscode_running, open_file_in_vscode, get_vscode_integration_info
from tools.local_tools import get_system_metrics, list_directory, read_file
from tools.iot_tools import serial_scan_ports, mqtt_publish
from tools.virtual_esp32 import virtual_esp32
from core.skills import SkillManager
from core.scheduler import TaskScheduler
from core.security import redact_object, redact_sensitive
from core.google_auth import (
    get_auth_status,
    generate_authorization_url,
    exchange_code_for_tokens,
    logout_google,
    resolve_redirect_uri,
    send_email_via_gmail_api
)
from core.telegram_remote import TelegramRemoteBridge
from tools.career_tools import compose_employee_onboarding_email, send_email_message

app = FastAPI(title="Super Agent Neural Dashboard", version="2.0.0")

# Enable CORS for local VS Code webviews and external previews
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static files
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

# Shared singletons
agent = SuperAgent()
skill_manager = SkillManager()
scheduler = TaskScheduler(agent_instance=agent)
telegram_remote = TelegramRemoteBridge(agent_instance=agent)

@app.on_event("startup")
async def on_startup():
    from core.local_llm_runner import start_local_runner
    try:
        start_local_runner()
    except Exception:
        pass
    if telegram_remote.bot_token:
        telegram_remote.start()

@app.on_event("shutdown")
async def on_shutdown():
    from core.local_llm_runner import stop_local_runner
    try:
        stop_local_runner()
    except Exception:
        pass
    telegram_remote.stop()

# Request schemas
class ChatRequest(BaseModel):
    prompt: str
    images: Optional[List[str]] = None
    files: Optional[List[Dict[str, Any]]] = None
    model: Optional[str] = None

class FileUploadPayload(BaseModel):
    filename: str
    content_base64: str

class ModelSelectRequest(BaseModel):
    model: str

class VSCodeOpenRequest(BaseModel):
    filepath: str
    line: Optional[int] = 1

class MqttPublishRequest(BaseModel):
    topic: str
    payload: str

class GoogleCredentialsRequest(BaseModel):
    client_id: str
    client_secret: str
    redirect_uri: Optional[str] = None

class OnboardingEmailRequest(BaseModel):
    employee_name: str
    position: str
    department: Optional[str] = "Technology & Development"
    start_date: Optional[str] = "Senin Depan, Pukul 09.00 WIB"
    manager_name: Optional[str] = "Abah Kiki"
    office_location: Optional[str] = "Bejo Corp Tower - Lantai 4 Executive Suite"
    work_mode: Optional[str] = "Hybrid"
    notes: Optional[str] = None
    tone: Optional[str] = "warm"

class SendEmailRequest(BaseModel):
    recipient_email: str
    subject: str
    message: str
    html_message: Optional[str] = None
    attachments: Optional[List[str]] = None

class TelegramConfigRequest(BaseModel):
    bot_token: str
    chat_id: Optional[str] = None

@app.get("/", response_class=HTMLResponse)
async def index():
    index_file = TEMPLATES_DIR / "index.html"
    if not index_file.exists():
        return HTMLResponse("<h1>Super Agent Dashboard loading...</h1>")
    with open(index_file, "r", encoding="utf-8") as f:
        return HTMLResponse(f.read())

@app.post("/api/chat/stream")
async def chat_stream(req: ChatRequest):
    """Server-Sent Events (SSE) streaming endpoint for live ReAct loop, thought traces, and DAG updates."""
    prompt = req.prompt.strip()
    images = req.images or []
    files = req.files or []
    if not prompt and not images and not files:
        raise HTTPException(status_code=400, detail="Prompt, image, or document attachment cannot be empty.")

    if req.model:
        chosen = req.model.strip()
        if chosen == "auto-gemini" or not chosen:
            chosen = "ag/gemini-3.8-flash-low"
        agent.update_model(chosen)

    async def event_generator():
        try:
            async for event in agent.run_stream(prompt, images=images, files=files):
                yield f"data: {json.dumps(event, ensure_ascii=False)}\n\n"
        except Exception as e:
            err_event = {"type": "error", "message": str(e)}
            yield f"data: {json.dumps(err_event, ensure_ascii=False)}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )

@app.post("/api/chat/upload-attachment")
async def upload_chat_attachment(req: FileUploadPayload):
    """Decodes uploaded base64 file (PDF/Word/Text/Image), extracts readable text, and saves to sandbox/uploads."""
    import base64
    from tools.document_parser import save_uploaded_document
    try:
        raw_b64 = req.content_base64
        if "," in raw_b64:
            raw_b64 = raw_b64.split(",", 1)[1]
        file_bytes = base64.b64decode(raw_b64)
        result = save_uploaded_document(req.filename, file_bytes)
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Gagal memproses berkas: {str(e)}")

@app.post("/api/chat/reset")
async def chat_reset():
    agent.reset_conversation()
    return {"status": "success", "message": "Conversation history and artifacts reset."}

@app.get("/api/router/status")
async def router_status():
    """Returns 9Router connection health, latency, active model, and model list with cooldown statuses."""
    import time as _t
    status = agent.client.check_connection()
    models = agent.client.list_models()
    now_ts = _t.time()
    return {
        "status": status,
        "active_model": agent.client.current_model,
        "models": models,
        "base_url": agent.client.base_url,
        "active_gemini_models": ACTIVE_GEMINI_MODELS,
        "cooldowns": {k: max(0, round(v - now_ts, 0)) for k, v in agent.client.model_cooldowns.items() if v > now_ts}
    }

@app.post("/api/router/set-model")
async def set_model(req: ModelSelectRequest):
    target = req.model
    if target == "auto-gemini":
        target = "ag/gemini-3.8-flash-low"
    agent.update_model(target)
    save_config("DEFAULT_MODEL", target)
    return {"status": "success", "active_model": target}

@app.get("/api/system/telemetry")
async def system_telemetry():
    """Real-time laptop hardware metrics."""
    metrics_str = get_system_metrics()
    return json.loads(metrics_str)

@app.get("/api/outputs/files")
@app.get("/api/sandbox/files")
async def get_files_list():
    """Lists files inside the outputs directory (separated cleanly from template resources)."""
    files_str = list_directory("", recursive=True, max_items=100)
    return json.loads(files_str)

@app.get("/api/outputs/file")
@app.get("/api/sandbox/file")
async def get_file_content(path: str):
    """Reads content of a file in outputs/ or sandbox/."""
    res = read_file(path)
    return json.loads(res)

@app.post("/api/outputs/open-folder")
@app.post("/api/sandbox/open-folder")
async def open_output_folder():
    """Opens Windows File Explorer directly at the outputs directory where user generated work is stored."""
    if os.name == "nt":
        os.startfile(str(OUTPUTS_DIR))
    return {"status": "success", "folder": str(OUTPUTS_DIR)}

def resolve_preview_target(filename: str) -> Optional[Path]:
    """Smartly resolves preview target across outputs, sandbox, and project subdirectories."""
    import urllib.parse
    cleaned = urllib.parse.unquote(filename).strip().replace("\\", "/")

    p = Path(cleaned)
    if p.is_absolute() and p.is_file():
        return p

    # Direct match relative to project root
    base_target = BASE_DIR / cleaned
    if base_target.is_file():
        return base_target

    parts = [part for part in cleaned.split("/") if part]

    # If prefixed with outputs/ or sandbox/
    if parts and parts[0] == "outputs":
        sub_path = "/".join(parts[1:])
        cand = OUTPUTS_DIR / sub_path
        if cand.is_file():
            return cand
    elif parts and parts[0] == "sandbox":
        sub_path = "/".join(parts[1:])
        cand = SANDBOX_DIR / sub_path
        if cand.is_file():
            return cand

    # Match in outputs
    out_target = OUTPUTS_DIR / cleaned
    if out_target.is_file():
        return out_target

    # Match in outputs/web
    web_target = OUTPUTS_DIR / "web" / cleaned
    if web_target.is_file():
        return web_target

    # Match in outputs/documents
    doc_target = OUTPUTS_DIR / "documents" / cleaned
    if doc_target.is_file():
        return doc_target

    # Match in sandbox
    sb_target = SANDBOX_DIR / cleaned
    if sb_target.is_file():
        return sb_target

    # Fallback recursive search if file is in a project subfolder
    fname = p.name
    if fname:
        for search_dir in [OUTPUTS_DIR, SANDBOX_DIR]:
            for match in search_dir.rglob(fname):
                if match.is_file():
                    return match

    return None

@app.get("/api/outputs/preview/{filename:path}")
@app.get("/api/sandbox/preview/{filename:path}")
async def preview_output_file(filename: str):
    """Directly serves a generated artifact file for live browser preview or download."""
    target = resolve_preview_target(filename)
    if target is None:
        ext = Path(filename).suffix.lower()
        if ext in [".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".svg"]:
            return Response(content=TRANSPARENT_PNG, media_type="image/png")
        if ext in [".css", ".js"]:
            return Response(content="", media_type="text/plain")
        raise HTTPException(status_code=404, detail=f"File '{filename}' not found")

    # If serving HTML, inject <base> tag so relative CSS, JS, and image assets load seamlessly in iframe
    if target.suffix.lower() in [".html", ".htm"]:
        try:
            with open(target, "r", encoding="utf-8", errors="replace") as f:
                html_content = f.read()

            if "<base" not in html_content.lower():
                try:
                    rel_dir = target.parent.relative_to(OUTPUTS_DIR).as_posix()
                    base_url = f"/api/outputs/preview/{rel_dir}/" if rel_dir != "." else "/api/outputs/preview/"
                except ValueError:
                    try:
                        rel_dir = target.parent.relative_to(SANDBOX_DIR).as_posix()
                        base_url = f"/api/sandbox/preview/{rel_dir}/" if rel_dir != "." else "/api/sandbox/preview/"
                    except ValueError:
                        base_url = "/api/outputs/preview/"

                base_tag = f'<base href="{base_url}">'
                if "<head>" in html_content:
                    html_content = html_content.replace("<head>", f"<head>\n    {base_tag}", 1)
                elif "<HEAD>" in html_content:
                    html_content = html_content.replace("<HEAD>", f"<HEAD>\n    {base_tag}", 1)
                else:
                    html_content = f"{base_tag}\n{html_content}"
                return HTMLResponse(content=html_content)
            elif "smart.ubhi.ac.id" in html_content:
                base_tag = '<base href="https://smart.ubhi.ac.id/~siakadu/" target="_blank">'
                if "<head>" in html_content:
                    html_content = html_content.replace("<head>", f"<head>{base_tag}", 1)
                else:
                    html_content = f"{base_tag}{html_content}"
                return HTMLResponse(content=html_content)
        except Exception:
            pass

    return FileResponse(str(target))

# Fallback routes for scraped relative URLs (preventing JSON 404 in iframe previews)
@app.get("/~siakadu/{path:path}")
async def handle_siakadu_fallback(path: str):
    """Graceful redirect for scraped SIAKAD relative asset requests."""
    return RedirectResponse(f"https://smart.ubhi.ac.id/~siakadu/{path}")

@app.get("/progress.gif")
async def handle_progress_gif():
    return Response(content=TRANSPARENT_PNG, media_type="image/png")

@app.post("/api/browser/open")
async def open_url_in_browser(req: Dict[str, str]):
    """Launches URL in Windows default browser (Chrome/Edge)."""
    url = req.get("url", "")
    if url:
        webbrowser.open(url)
        return {"status": "success", "url": url}
    return {"status": "error", "error": "URL missing"}

@app.post("/api/vscode/open")
async def open_vscode(req: VSCodeOpenRequest):
    """Opens a file inside VS Code."""
    res = open_file_in_vscode(req.filepath, req.line)
    return res

@app.get("/api/vscode/status")
async def vscode_status():
    return get_vscode_integration_info()

@app.get("/api/iot/scan-serial")
async def iot_scan_serial():
    ports_str = serial_scan_ports()
    return json.loads(ports_str)

@app.post("/api/iot/mqtt")
async def iot_mqtt(req: MqttPublishRequest):
    res_str = mqtt_publish(req.topic, req.payload)
    return json.loads(res_str)

@app.get("/api/skills")
async def get_skills():
    """Returns all declarative skills discovered in skills/ directory."""
    return skill_manager.list_skills()

@app.get("/api/scheduler/tasks")
async def get_scheduled_tasks():
    return scheduler.list_tasks()

class TaskToggleRequest(BaseModel):
    task_id: str
    enabled: bool

@app.post("/api/scheduler/toggle")
async def toggle_scheduled_task(req: TaskToggleRequest):
    scheduler.toggle_task(req.task_id, req.enabled)
    return {"status": "success", "task_id": req.task_id, "enabled": req.enabled}

@app.get("/api/simulator/esp32/status")
async def simulator_status():
    return virtual_esp32.get_state()

@app.post("/api/simulator/esp32/toggle")
async def simulator_toggle():
    if virtual_esp32.is_running:
        virtual_esp32.stop()
    else:
        virtual_esp32.start()
    return virtual_esp32.get_state()

# Google OAuth2 & Gmail API Endpoints
@app.get("/api/auth/google/status")
async def google_auth_status():
    """Returns Google authentication status, connected profile, and credential readiness."""
    return get_auth_status()

@app.get("/api/auth/google/login")
async def google_auth_login(request: Request):
    """Initiates Google OAuth2 consent flow and redirects user to Google accounts page."""
    import urllib.parse
    host = request.headers.get("host")
    redirect_uri = resolve_redirect_uri(host)
    try:
        url = generate_authorization_url(redirect_uri)
        return RedirectResponse(url)
    except Exception as e:
        return RedirectResponse(f"/?auth_error={urllib.parse.quote(str(e))}")

@app.get("/api/auth/google/callback")
async def google_auth_callback(request: Request, code: Optional[str] = None, error: Optional[str] = None):
    """Handles OAuth2 redirect back from Google."""
    import urllib.parse
    if error:
        return RedirectResponse(f"/?auth_error={urllib.parse.quote(error)}")
    if not code:
        return RedirectResponse("/?auth_error=missing_code")

    host = request.headers.get("host")
    redirect_uri = resolve_redirect_uri(host)
    try:
        exchange_code_for_tokens(code, redirect_uri)
        return RedirectResponse("/?auth=google_success")
    except Exception as e:
        return RedirectResponse(f"/?auth_error={urllib.parse.quote(str(e))}")

@app.post("/api/auth/google/credentials")
async def google_save_credentials(req: GoogleCredentialsRequest):
    """Saves Google OAuth2 Client ID and Client Secret into .env."""
    if not req.client_id or not req.client_secret:
        raise HTTPException(status_code=400, detail="Client ID dan Client Secret tidak boleh kosong.")
    save_config("GOOGLE_CLIENT_ID", req.client_id.strip())
    save_config("GOOGLE_CLIENT_SECRET", req.client_secret.strip())
    if req.redirect_uri:
        save_config("GOOGLE_REDIRECT_URI", req.redirect_uri.strip())
    return {"status": "success", "message": "Kredensial Google berhasil disimpan ke .env."}

@app.post("/api/auth/google/logout")
async def google_logout():
    """Disconnects Google account and clears local OAuth session."""
    logout_google()
    return {"status": "success", "message": "Akun Google berhasil diputuskan."}

@app.post("/api/email/compose-onboarding")
async def api_compose_onboarding(req: OnboardingEmailRequest):
    """Generates a professional onboarding email for new employees."""
    res_str = compose_employee_onboarding_email(
        employee_name=req.employee_name,
        position=req.position,
        department=req.department or "Technology & Development",
        start_date=req.start_date or "Senin Depan, Pukul 09.00 WIB",
        manager_name=req.manager_name or "Abah Kiki",
        office_location=req.office_location or "Bejo Corp Tower - Lantai 4 Executive Suite",
        work_mode=req.work_mode or "Hybrid",
        notes=req.notes,
        tone=req.tone or "warm"
    )
    return json.loads(res_str)

@app.post("/api/email/send")
async def api_send_email(req: SendEmailRequest):
    """Sends email via connected Google account (Gmail API) or SMTP fallback."""
    res_str = send_email_message(
        recipient_email=req.recipient_email,
        subject=req.subject,
        message=req.message,
        attachment_filenames=req.attachments
    )
    return json.loads(res_str)

@app.get("/api/application/pending")
async def get_pending_application():
    """Returns the latest pending job application awaiting user approval."""
    pending_path = SANDBOX_DIR / "pending_application.json"
    if not pending_path.exists():
        return {"status": "none", "message": "Tidak ada lamaran yang pending."}
    try:
        with open(pending_path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception as e:
        return {"status": "error", "error": str(e)}

@app.post("/api/application/approve")
async def approve_pending_application():
    """Approves and immediately dispatches the pending application to target HRD."""
    from tools.career_tools import approve_and_send_pending_application
    res_str = approve_and_send_pending_application()
    return json.loads(res_str)

@app.get("/api/application/history")
async def get_application_history():
    """Returns the history of dispatched applications and sent emails."""
    hist_file = OUTPUTS_DIR / "applications" / "history.json"
    if not hist_file.exists():
        return []
    try:
        with open(hist_file, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return []

@app.get("/api/telegram/status")
async def telegram_status():
    """Checks Telegram Bot connection status, active polling state, and bound chat ID."""
    me = await telegram_remote.get_me()
    return {
        "configured": bool(telegram_remote.bot_token),
        "is_running": telegram_remote.is_running,
        "chat_id": telegram_remote.chat_id,
        "bot_info": me.get("bot") if me.get("ok") else None,
        "error": me.get("error") if not me.get("ok") else None
    }

@app.post("/api/telegram/config")
async def telegram_config(req: TelegramConfigRequest):
    """Saves Telegram Bot Token and Chat ID to .env and restarts background polling."""
    telegram_remote.update_credentials(req.bot_token, req.chat_id)
    telegram_remote.stop()
    telegram_remote.start()
    return {"status": "success", "message": "Konfigurasi bot Telegram berhasil disimpan & listener HP aktif!"}

@app.post("/api/telegram/test")
async def telegram_test():
    """Sends a ping test notification to the user's phone via Telegram."""
    ok = await telegram_remote.send_message("👑 *Test Notifikasi Super Agent:* Koneksi jarak jauh dari laptop ke handphone berhasil aktif!")
    return {"status": "success" if ok else "error", "sent": ok}

if __name__ == "__main__":
    import uvicorn
    from core.config import SERVER_HOST, SERVER_PORT
    uvicorn.run("server:app", host=SERVER_HOST, port=SERVER_PORT, reload=False)
