import os
import sys

# Force UTF-8 encoding & patch Windows asyncio WinError 10054 on proactor shutdown
if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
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

import time
import webbrowser
import uvicorn
from rich.console import Console
from rich.panel import Panel
from rich.table import Table
from rich.text import Text

from core.config import (
    SERVER_HOST,
    SERVER_PORT,
    ROUTER_BASE_URL,
    ROUTER_API_KEY,
    DEFAULT_MODEL
)
from core.llm_client import NineRouterClient
from core.vscode_bridge import is_vscode_running

console = Console()

def print_banner():
    # Print cool ASCII / rich banner
    banner_text = Text()
    banner_text.append("⚡ SUPER AGENT // NEURAL MATRIX ⚡\n", style="bold cyan")
    banner_text.append("Autonomous AI Agent connected to VS Code, 9Router, Internet & Local Laptop\n\n", style="italic white")
    
    # Table of connection status
    table = Table(show_header=True, header_style="bold magenta")
    table.add_column("Komponen", style="cyan", width=22)
    table.add_column("Status / Endpoint", style="green")
    table.add_column("Keterangan", style="dim")

    # 1. 9Router
    client = NineRouterClient()
    conn = client.check_connection()
    if conn["online"]:
        table.add_row("🧠 9Router Gateway", f"[bold green]ONLINE[/bold green] ({conn['latency_ms']} ms)", f"{conn['models_count']} Model tersedia ({client.current_model})")
    else:
        table.add_row("🧠 9Router Gateway", "[bold yellow]STANDBY[/bold yellow]", f"Endpoint: {ROUTER_BASE_URL}")

    # 2. VS Code
    vscode_active = is_vscode_running()
    table.add_row("💻 VS Code Integration", "[bold green]TERHUBUNG[/bold green]" if vscode_active else "[yellow]STANDBY[/yellow]", "Workspace: d:\\super agent")

    # 3. Local Offline LLM (Ollama GGUF Native)
    from core.local_llm_runner import start_local_runner, is_port_listening
    local_ready = start_local_runner()
    if local_ready or is_port_listening():
        table.add_row("⚡ Local Offline LLM", "[bold green]ONLINE[/bold green] (Port 11435)", "Qwen 2.5 1.5B (GGUF Native / Offline)")
    else:
        table.add_row("⚡ Local Offline LLM", "[bold yellow]STANDBY[/bold yellow]", "Tersedia saat offline")

    # 4. Web Dashboard
    local_url = f"http://localhost:{SERVER_PORT}"
    ip_url = local_url
    try:
        import socket
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        local_ip = s.getsockname()[0]
        s.close()
        ip_url = f"http://{local_ip}:{SERVER_PORT}"
    except Exception:
        local_ip = "127.0.0.1"

    table.add_row("🌐 Neural Dashboard (Laptop)", f"[bold cyan]{local_url}[/bold cyan]", "Buka di Browser Laptop")
    if ip_url != local_url:
        table.add_row("📱 Dashboard Akses Handphone", f"[bold green]{ip_url}[/bold green]", "Buka di Browser HP (Satu Wi-Fi)")

    console.print(Panel(banner_text, border_style="cyan"))
    console.print(table)
    console.print(f"\n[bold green]✓ Buka di Browser Laptop: [link={local_url}]{local_url}[/link][/bold green]")
    if ip_url != local_url:
        console.print(f"[bold cyan]✓ Buka di Browser HP: [link={ip_url}]{ip_url}[/link][/bold cyan]")
    console.print("[dim]Catatan: Browser tidak mengizinkan http://0.0.0.0 (ERR_ADDRESS_INVALID). Gunakan link di atas.[/dim]")
    console.print("[dim]Tekan Ctrl+C untuk menghentikan server.[/dim]\n")

def free_port(port: int = SERVER_PORT):
    """Frees the target port if occupied by a dangling process to prevent [Errno 10048]."""
    try:
        import psutil
        current_pid = os.getpid()
        for conn in psutil.net_connections():
            if conn.laddr and conn.laddr.port == port and conn.status == "LISTEN":
                if conn.pid and conn.pid != current_pid:
                    try:
                        p = psutil.Process(conn.pid)
                        p.terminate()
                        p.wait(timeout=2.0)
                    except Exception:
                        pass
    except Exception:
        pass

def main():
    # If user provided a prompt in command line, run in CLI mode
    if len(sys.argv) > 1 and not sys.argv[1].startswith("--server"):
        import main as cli_runner
        cli_runner.main()
        return

    # Ensure port is clean
    free_port(SERVER_PORT)
    print_banner()
    uvicorn.run("server:app", host=SERVER_HOST, port=SERVER_PORT, reload=False, log_level="warning")

if __name__ == "__main__":
    main()
