import os
import json
import asyncio
import logging
from typing import Dict, Any, Optional, List
import httpx

from core.config import (
    TELEGRAM_BOT_TOKEN,
    TELEGRAM_CHAT_ID,
    save_config,
    SANDBOX_DIR,
    OUTPUTS_DIR
)

logger = logging.getLogger("TelegramRemote")

class TelegramRemoteBridge:
    def __init__(self, agent_instance=None):
        self.agent = agent_instance
        self.bot_token = os.getenv("TELEGRAM_BOT_TOKEN") or TELEGRAM_BOT_TOKEN
        self.chat_id = os.getenv("TELEGRAM_CHAT_ID") or TELEGRAM_CHAT_ID
        self.is_running = False
        self.offset = 0
        self._task: Optional[asyncio.Task] = None

    def update_credentials(self, token: str, chat_id: Optional[str] = None):
        """Updates bot token and optional target chat ID."""
        self.bot_token = token.strip()
        save_config("TELEGRAM_BOT_TOKEN", self.bot_token)
        if chat_id:
            self.chat_id = chat_id.strip()
            save_config("TELEGRAM_CHAT_ID", self.chat_id)

    async def get_me(self) -> Dict[str, Any]:
        """Validates bot token against Telegram API."""
        if not self.bot_token:
            return {"ok": False, "error": "TELEGRAM_BOT_TOKEN belum diatur."}
        url = f"https://api.telegram.org/bot{self.bot_token}/getMe"
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.get(url)
                if resp.status_code == 200:
                    data = resp.json()
                    return {"ok": True, "bot": data.get("result", {})}
                return {"ok": False, "error": f"HTTP {resp.status_code}: {resp.text}"}
        except Exception as e:
            return {"ok": False, "error": str(e)}

    async def send_message(
        self,
        text: str,
        chat_id: Optional[str] = None,
        reply_markup: Optional[Dict[str, Any]] = None,
        parse_mode: str = "Markdown"
    ) -> bool:
        """Sends a text message to user's Telegram."""
        token = self.bot_token
        target_chat = chat_id or self.chat_id
        if not token or not target_chat:
            return False

        url = f"https://api.telegram.org/bot{token}/sendMessage"
        payload = {
            "chat_id": target_chat,
            "text": text,
            "parse_mode": parse_mode
        }
        if reply_markup:
            payload["reply_markup"] = reply_markup

        try:
            async with httpx.AsyncClient(timeout=12.0) as client:
                resp = await client.post(url, json=payload)
                if resp.status_code == 200:
                    return True
                # Retry without markdown if parsing fails
                if "can't parse entities" in resp.text:
                    payload.pop("parse_mode", None)
                    resp = await client.post(url, json=payload)
                    return resp.status_code == 200
        except Exception as e:
            logger.warning(f"Telegram send_message error: {e}")
        return False

    async def send_document(
        self,
        file_path: str,
        caption: Optional[str] = None,
        chat_id: Optional[str] = None
    ) -> bool:
        """Sends a document/file directly to user's Telegram."""
        token = self.bot_token
        target_chat = chat_id or self.chat_id
        if not token or not target_chat:
            return False

        from pathlib import Path
        path_obj = Path(file_path)
        if not path_obj.exists():
            return False

        url = f"https://api.telegram.org/bot{token}/sendDocument"
        try:
            async with httpx.AsyncClient(timeout=45.0) as client:
                with open(path_obj, "rb") as f:
                    files = {"document": (path_obj.name, f)}
                    data = {"chat_id": target_chat}
                    if caption:
                        data["caption"] = caption[:1000]
                    resp = await client.post(url, data=data, files=files)
                    return resp.status_code == 200 and resp.json().get("ok", False)
        except Exception as e:
            logger.warning(f"Telegram send_document error: {e}")
            return False

    async def send_approval_card(self, app_data: Dict[str, Any], chat_id: Optional[str] = None):
        """Sends an interactive approval card with inline buttons to user's mobile."""
        company = app_data.get("company") or app_data.get("recipient", "Target")
        position = app_data.get("position") or app_data.get("purpose", "Pesan Resmi")
        recipient = app_data.get("recipient_email") or app_data.get("recipient", "")
        subject = app_data.get("subject", "")
        attachments = app_data.get("attachments", [])

        attach_text = ", ".join(attachments) if attachments else "Tanpa lampiran"

        text = (
            f"🔔 *PERMINTAAN PERSETUJUAN (SUPER AGENT)*\n\n"
            f"🏢 *Tujuan:* {company}\n"
            f"💼 *Posisi / Perihal:* {position}\n"
            f"✉️ *Email HRD:* `{recipient}`\n"
            f"📋 *Subjek:* {subject}\n"
            f"📎 *Lampiran:* {attach_text}\n\n"
            f"Paket berkas lamaran/pesan telah siap. Apakah Abah Kiki menyetujui pengiriman ini sekarang?"
        )

        inline_keyboard = {
            "inline_keyboard": [
                [
                    {"text": "✅ Setujui & Kirim", "callback_data": "approve_dispatch"},
                    {"text": "❌ Batalkan", "callback_data": "reject_dispatch"}
                ]
            ]
        }

        await self.send_message(text, chat_id=chat_id, reply_markup=inline_keyboard)

    def start(self):
        """Starts background long-polling task."""
        if not self.is_running and self.bot_token:
            self.is_running = True
            self._task = asyncio.create_task(self._polling_loop())

    def stop(self):
        """Stops background long-polling task."""
        self.is_running = False
        if self._task:
            self._task.cancel()
            self._task = None

    async def _polling_loop(self):
        """Continuous long-polling loop to receive prompts from phone."""
        while self.is_running:
            token = self.bot_token
            if not token:
                await asyncio.sleep(5)
                continue

            url = f"https://api.telegram.org/bot{token}/getUpdates"
            try:
                async with httpx.AsyncClient(timeout=25.0) as client:
                    resp = await client.get(url, params={"offset": self.offset, "timeout": 15})
                    if resp.status_code == 200:
                        data = resp.json()
                        updates = data.get("result", [])
                        for upd in updates:
                            self.offset = upd["update_id"] + 1
                            await self._handle_update(upd)
                    elif resp.status_code == 409:
                        # Conflict: another instance polling
                        await asyncio.sleep(5)
                    else:
                        await asyncio.sleep(3)
            except asyncio.CancelledError:
                break
            except Exception as e:
                await asyncio.sleep(3)

    async def _handle_update(self, upd: Dict[str, Any]):
        """Processes single Telegram update (message or inline callback)."""
        # 1. Handle Inline Button Click (Approval)
        if "callback_query" in upd:
            cb = upd["callback_query"]
            data = cb.get("data")
            from_chat_id = str(cb.get("message", {}).get("chat", {}).get("id", ""))
            cb_id = cb.get("id")

            # Acknowledge callback query
            try:
                async with httpx.AsyncClient(timeout=5.0) as client:
                    await client.post(
                        f"https://api.telegram.org/bot{self.bot_token}/answerCallbackQuery",
                        json={"callback_query_id": cb_id}
                    )
            except Exception:
                pass

            if data == "approve_dispatch":
                from tools.career_tools import approve_and_send_pending_application
                res_str = approve_and_send_pending_application()
                res = json.loads(res_str)
                if res.get("status") == "success":
                    await self.send_message(
                        f"🎉 *BERKAS TERKIRIM!*\n\n{res.get('message')}\n\nPenerima: `{res.get('recipient_email')}`",
                        chat_id=from_chat_id
                    )
                else:
                    await self.send_message(
                        f"⚠️ *CATATAN PENGIRIMAN:*\n{res.get('error') or res.get('message')}",
                        chat_id=from_chat_id
                    )
            elif data == "reject_dispatch":
                await self.send_message("❌ Pengiriman dibatalkan sesuai perintah Abah Kiki.", chat_id=from_chat_id)
            return

        # 2. Handle Text Prompt Message
        message = upd.get("message")
        if not message:
            return

        text = message.get("text", "").strip()
        from_chat_id = str(message.get("chat", {}).get("id", ""))
        user_name = message.get("from", {}).get("first_name", "Abah Kiki")

        # Auto-bind chat ID if first time
        if not self.chat_id:
            self.chat_id = from_chat_id
            save_config("TELEGRAM_CHAT_ID", from_chat_id)

        # Standard Telegram Bot Commands
        if text.lower() == "/start":
            welcome_msg = (
                f"👑 *Selamat Datang, Yang Mulia {user_name}!* ⚡\n\n"
                f"Saya *Bos Bejo (Super Agent)* terhubung langsung ke laptop Anda.\n"
                f"Anda dapat memerintahkan apa saja langsung dari Telegram:\n"
                f"• Kirim prompt instruksi tugas\n"
                f"• Riset loker & buat surat lamaran\n"
                f"• Periksa hardware laptop (`/status`)\n"
                f"• Setujui pengiriman draf (`/approve`)\n\n"
                f"Ketik instruksi apa saja sekarang untuk mulai bekerja!"
            )
            await self.send_message(welcome_msg, chat_id=from_chat_id)
            return

        if text.lower() == "/status":
            from tools.local_tools import get_system_metrics
            try:
                metrics = json.loads(get_system_metrics())
                cpu = metrics.get("cpu_percent", 0)
                ram = metrics.get("ram_used_percent", 0)
                bat = metrics.get("battery_percent", "N/A")
                stat_text = (
                    f"💻 *TELEMETRI LAPTOP:*\n\n"
                    f"• CPU Load: `{cpu}%`\n"
                    f"• RAM Usage: `{ram}%`\n"
                    f"• Baterai: `{bat}%`\n"
                    f"• Sistem: `ONLINE & SIAGA`"
                )
            except Exception:
                stat_text = "💻 Laptop dalam kondisi online dan siap menerima perintah."
            await self.send_message(stat_text, chat_id=from_chat_id)
            return

        if text.lower() in ["/approve", "setuju", "kirim"]:
            from tools.career_tools import approve_and_send_pending_application
            res_str = approve_and_send_pending_application()
            res = json.loads(res_str)
            if res.get("status") == "success":
                await self.send_message(f"🎉 *Persetujuan Diterima!*\n\n{res.get('message')}", chat_id=from_chat_id)
            else:
                await self.send_message(f"⚠️ {res.get('error') or res.get('message')}", chat_id=from_chat_id)
            return

        # 3. Process Prompt via Super Agent
        if not self.agent:
            await self.send_message("⚠️ Agent core belum terhubung ke bridge.", chat_id=from_chat_id)
            return

        await self.send_message(f"⏳ *Titah Diterima:* \"{text}\"\n_Bos Bejo sedang mengkoordinasikan tim kantor..._", chat_id=from_chat_id)

        try:
            final_reply = ""
            async for event in self.agent.run_stream(text):
                if event.get("type") == "token":
                    final_reply += event.get("content", "")
                elif event.get("type") == "tool_end":
                    # Check if pending application was created that needs approval
                    tool_out = event.get("output", "")
                    if "approval_required" in tool_out:
                        try:
                            t_data = json.loads(tool_out)
                            if t_data.get("approval_required"):
                                await self.send_approval_card(t_data, chat_id=from_chat_id)
                        except Exception:
                            pass

            if not final_reply.strip():
                final_reply = "✓ Perintah telah selesai diproses oleh tim kantor Bejo Corp."

            # Send clean reply to Telegram (capped to 4000 chars per Telegram message limit)
            if len(final_reply) > 3800:
                final_reply = final_reply[:3800] + "\n\n...(laporan lengkap tersimpan di folder outputs)"

            await self.send_message(final_reply, chat_id=from_chat_id)

        except Exception as e:
            await self.send_message(f"⚠️ Terkendala saat memproses: {str(e)}", chat_id=from_chat_id)
