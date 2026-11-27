import os
import json
import time
import base64
import urllib.parse
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.application import MIMEApplication
from pathlib import Path
from typing import Dict, Any, Optional, List
import httpx

from core.config import (
    BASE_DIR,
    SANDBOX_DIR,
    OUTPUTS_DIR,
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    GOOGLE_REDIRECT_URI,
    GOOGLE_AUTH_FILE,
    SERVER_PORT,
    save_config,
)

GOOGLE_AUTH_SCOPES = [
    "openid",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/userinfo.profile",
    "https://www.googleapis.com/auth/gmail.send",
]

def resolve_redirect_uri(request_host: Optional[str] = None) -> str:
    """Returns the effective OAuth2 redirect URI."""
    configured = os.getenv("GOOGLE_REDIRECT_URI") or GOOGLE_REDIRECT_URI
    if configured:
        return configured
    if request_host:
        return f"http://{request_host}/api/auth/google/callback"
    return f"http://localhost:{SERVER_PORT}/api/auth/google/callback"

def get_auth_tokens() -> Optional[Dict[str, Any]]:
    """Loads stored Google OAuth tokens if available."""
    if not GOOGLE_AUTH_FILE.exists():
        return None
    try:
        with open(GOOGLE_AUTH_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
            return data
    except Exception:
        return None

def save_auth_tokens(tokens: Dict[str, Any]):
    """Persists Google OAuth tokens safely."""
    with open(GOOGLE_AUTH_FILE, "w", encoding="utf-8") as f:
        json.dump(tokens, f, indent=2, ensure_ascii=False)

def refresh_access_token() -> Optional[str]:
    """Refreshes expired access token using stored refresh token."""
    tokens = get_auth_tokens()
    if not tokens or not tokens.get("refresh_token"):
        return None

    client_id = os.getenv("GOOGLE_CLIENT_ID") or GOOGLE_CLIENT_ID
    client_secret = os.getenv("GOOGLE_CLIENT_SECRET") or GOOGLE_CLIENT_SECRET
    if not client_id or not client_secret:
        return None

    try:
        resp = httpx.post(
            "https://oauth2.googleapis.com/token",
            data={
                "client_id": client_id,
                "client_secret": client_secret,
                "refresh_token": tokens["refresh_token"],
                "grant_type": "refresh_token",
            },
            timeout=15.0,
        )
        if resp.status_code == 200:
            new_data = resp.json()
            tokens["access_token"] = new_data["access_token"]
            tokens["expires_at"] = time.time() + new_data.get("expires_in", 3600) - 60
            if "refresh_token" in new_data:
                tokens["refresh_token"] = new_data["refresh_token"]
            save_auth_tokens(tokens)
            return tokens["access_token"]
    except Exception:
        pass
    return None

def get_valid_access_token() -> Optional[str]:
    """Gets currently valid access token, auto-refreshing if expired."""
    tokens = get_auth_tokens()
    if not tokens:
        return None

    expires_at = tokens.get("expires_at", 0)
    if time.time() < expires_at:
        return tokens.get("access_token")

    return refresh_access_token()

def get_auth_status() -> Dict[str, Any]:
    """Returns Google authentication status, profile info, and config presence."""
    client_id = os.getenv("GOOGLE_CLIENT_ID") or GOOGLE_CLIENT_ID
    client_secret = os.getenv("GOOGLE_CLIENT_SECRET") or GOOGLE_CLIENT_SECRET
    tokens = get_auth_tokens()

    if not tokens:
        return {
            "logged_in": False,
            "configured": bool(client_id and client_secret),
            "client_id_preview": client_id[:12] + "..." if len(client_id) > 12 else client_id,
            "user": None,
        }

    # Verify or refresh token
    token = get_valid_access_token()
    if not token:
        return {
            "logged_in": False,
            "configured": bool(client_id and client_secret),
            "error": "Token expired and refresh failed",
            "user": None,
        }

    user_info = tokens.get("user_info", {})
    return {
        "logged_in": True,
        "configured": bool(client_id and client_secret),
        "user": {
            "email": user_info.get("email", ""),
            "name": user_info.get("name", "Pengguna Google"),
            "picture": user_info.get("picture", ""),
        },
        "has_gmail_send": "gmail.send" in tokens.get("scope", "") or "https://www.googleapis.com/auth/gmail.send" in tokens.get("scope", ""),
    }

def generate_authorization_url(redirect_uri: str, state: Optional[str] = None) -> str:
    """Builds Google OAuth2 consent URL."""
    client_id = os.getenv("GOOGLE_CLIENT_ID") or GOOGLE_CLIENT_ID
    if not client_id:
        raise ValueError("GOOGLE_CLIENT_ID belum diatur.")

    params = {
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": " ".join(GOOGLE_AUTH_SCOPES),
        "access_type": "offline",
        "prompt": "consent",
    }
    if state:
        params["state"] = state

    return f"https://accounts.google.com/o/oauth2/v2/auth?{urllib.parse.urlencode(params)}"

def exchange_code_for_tokens(code: str, redirect_uri: str) -> Dict[str, Any]:
    """Exchanges authorization code for access and refresh tokens, saving profile data."""
    client_id = os.getenv("GOOGLE_CLIENT_ID") or GOOGLE_CLIENT_ID
    client_secret = os.getenv("GOOGLE_CLIENT_SECRET") or GOOGLE_CLIENT_SECRET

    if not client_id or not client_secret:
        raise ValueError("GOOGLE_CLIENT_ID atau GOOGLE_CLIENT_SECRET belum diatur.")

    token_resp = httpx.post(
        "https://oauth2.googleapis.com/token",
        data={
            "client_id": client_id,
            "client_secret": client_secret,
            "code": code,
            "grant_type": "authorization_code",
            "redirect_uri": redirect_uri,
        },
        timeout=15.0,
    )

    if token_resp.status_code != 200:
        raise RuntimeError(f"Gagal menukar token OAuth: {token_resp.text}")

    token_data = token_resp.json()
    access_token = token_data.get("access_token")

    # Fetch user profile
    user_info = {}
    try:
        user_resp = httpx.get(
            "https://www.googleapis.com/oauth2/v2/userinfo",
            headers={"Authorization": f"Bearer {access_token}"},
            timeout=10.0,
        )
        if user_resp.status_code == 200:
            user_info = user_resp.json()
    except Exception:
        pass

    stored = {
        "access_token": access_token,
        "refresh_token": token_data.get("refresh_token"),
        "expires_at": time.time() + token_data.get("expires_in", 3600) - 60,
        "scope": token_data.get("scope", ""),
        "token_type": token_data.get("token_type", "Bearer"),
        "user_info": user_info,
        "updated_at": time.time(),
    }
    save_auth_tokens(stored)
    return stored

def logout_google():
    """Revokes local Google auth session."""
    if GOOGLE_AUTH_FILE.exists():
        try:
            GOOGLE_AUTH_FILE.unlink()
        except Exception:
            pass

def send_email_via_gmail_api(
    recipient_email: str,
    subject: str,
    message: str,
    html_message: Optional[str] = None,
    attachment_filenames: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """Sends email directly through Gmail REST API using OAuth2 user credentials."""
    token = get_valid_access_token()
    if not token:
        raise RuntimeError("Akun Google belum terhubung atau token kedaluwarsa. Silakan login terlebih dahulu.")

    tokens = get_auth_tokens() or {}
    user_info = tokens.get("user_info", {})
    sender_email = user_info.get("email", "me")
    sender_name = user_info.get("name", "Super Agent")

    # Construct MIME message
    msg = MIMEMultipart("alternative") if html_message else MIMEMultipart()
    msg["From"] = f"{sender_name} <{sender_email}>"
    msg["To"] = recipient_email
    msg["Subject"] = subject

    msg.attach(MIMEText(message, "plain", "utf-8"))
    if html_message:
        msg.attach(MIMEText(html_message, "html", "utf-8"))

    # Attachments
    attached_count = 0
    if attachment_filenames:
        for fname in attachment_filenames:
            target_path = None
            for cand_dir in [OUTPUTS_DIR, SANDBOX_DIR, BASE_DIR]:
                cand = cand_dir / fname
                if cand.exists() and cand.is_file():
                    target_path = cand
                    break
            if target_path:
                with open(target_path, "rb") as af:
                    part = MIMEApplication(af.read(), Name=target_path.name)
                part['Content-Disposition'] = f'attachment; filename="{target_path.name}"'
                msg.attach(part)
                attached_count += 1

    # Base64url encode raw MIME
    raw_bytes = msg.as_bytes()
    raw_b64 = base64.urlsafe_b64encode(raw_bytes).decode("ascii")

    resp = httpx.post(
        "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
        json={"raw": raw_b64},
        timeout=20.0,
    )

    if resp.status_code not in [200, 201]:
        raise RuntimeError(f"Gagal mengirim pesan via Gmail API: {resp.text}")

    resp_json = resp.json()
    return {
        "status": "success",
        "provider": "gmail_api",
        "message_id": resp_json.get("id"),
        "thread_id": resp_json.get("threadId"),
        "sender": sender_email,
        "recipient": recipient_email,
        "subject": subject,
        "attachments_count": attached_count,
    }
