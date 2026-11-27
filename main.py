"""
BEJO AI / Super Agent - Interactive Terminal CLI
Allows executing instructions directly from the terminal with real-time streaming,
tool execution monitoring, and structured final reports.
"""

import sys
import os
import asyncio

# Force UTF-8 encoding on Windows console
if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

from rich.console import Console
from rich.panel import Panel
from rich.markdown import Markdown
from rich.prompt import Prompt

from core.config import SANDBOX_DIR, DEFAULT_MODEL, ROUTER_BASE_URL
from core.agent import SuperAgent

console = Console()

def print_welcome_banner(agent: SuperAgent):
    banner = f"""[bold cyan]
███████╗██╗   ██╗██████╗ ███████╗██████╗      █████╗ ██╗
██╔════╝██║   ██║██╔══██╗██╔════╝██╔══██╗    ██╔══██╗██║
███████╗██║   ██║██████╔╝█████╗  ██████╔╝    ███████║██║
╚════██║██║   ██║██╔═══╝ ██╔══╝  ██╔══██╗    ██╔══██║██║
███████║╚██████╔╝██║     ███████╗██║  ██║    ██║  ██║██║
╚══════╝ ╚═════╝ ╚═╝     ╚══════╝╚═╝  ╚═╝    ╚═╝  ╚═╝╚═╝
[/bold cyan]
[bold green]⚡ BEJO AI // Terminal CLI Command Interface[/bold green]
[dim]• Workspace Sandbox: {SANDBOX_DIR}[/dim]
[dim]• Gateway: 9Router ({ROUTER_BASE_URL}) | Model: [bold]{agent.client.current_model}[/bold][/dim]
[dim]• Ketik instruksi apa pun, '/help' untuk bantuan, '/exit' untuk keluar.[/dim]
"""
    console.print(Panel(banner, border_style="cyan"))

def show_help():
    help_text = """
[bold yellow]Contoh Perintah Terminal yang Bisa Diberikan:[/bold yellow]

[bold green]1. Riset Web & Internet:[/bold green]
   - "Cari berita teknologi AI terbaru minggu ini dan rangkum"
   - "Cari dokumentasi API Fastify atau Flask terbaru"

[bold green]2. Manajemen File & Aplikasi:[/bold green]
   - "Buatkan aplikasi web kalkulator sains di sandbox"
   - "Baca file config.py dan jelaskan isinya"

[bold green]3. Perintah Sistem & Terminal Lokal:[/bold green]
   - "Cek spesifikasi hardware dan beban kerja laptop saya"
   - "Jalankan git status di direktori ini"

[bold green]4. IoT & Mikrokontroler:[/bold green]
   - "Scan port USB apakah ada Arduino atau ESP32"
   - "Kirim perintah MQTT ke topic 'super_agent/laptop/relay' dengan payload 'ON'"

[bold green]Perintah Khusus:[/bold green]
   - [cyan]/reset[/cyan]        : Bersihkan riwayat percakapan memori
   - [cyan]/model <nama>[/cyan] : Ganti model 9Router (mis: /model ag/claude-sonnet-4-6)
   - [cyan]/help[/cyan]         : Menampilkan panduan ini
   - [cyan]/exit[/cyan]         : Keluar dari CLI
"""
    console.print(Panel(help_text, title="📖 Panduan Bejo CLI", border_style="yellow"))

async def run_prompt_cli(agent: SuperAgent, prompt: str):
    console.print(Panel(f"[bold cyan]Instruksi:[/bold cyan] {prompt}", border_style="cyan"))
    
    current_text = ""
    async for event in agent.run_stream(prompt):
        ev_type = event.get("type")
        
        if ev_type == "thinking_start":
            msg = event.get("message", "Berpikir...")
            console.print(f"[dim purple]🧠 {msg}[/dim purple]")
            
        elif ev_type == "tool_start":
            tool_name = event.get("tool_name")
            args = event.get("args", {})
            console.print(f"[bold yellow]⚡ Menjalankan Alat:[/bold yellow] [bold green]{tool_name}[/bold green] [dim]({args})[/dim]")
            
        elif ev_type == "tool_end":
            tool_name = event.get("tool_name")
            status = event.get("status")
            latency = event.get("latency_ms", 0)
            if status == "error":
                console.print(f"[bold red]❌ Selesai {tool_name} (Error - {latency}ms)[/bold red]")
            else:
                console.print(f"[bold green]✓ Selesai {tool_name} ({latency}ms)[/bold green]")
                
        elif ev_type == "token":
            content = event.get("content", "")
            sys.stdout.write(content)
            sys.stdout.flush()
            current_text += content
            
        elif ev_type == "done":
            sec = event.get("latency_sec", 0)
            console.print(f"\n\n[bold green]✓ Selesai tuntas ({sec}s)[/bold green]\n")
            
        elif ev_type == "error":
            console.print(f"\n[bold red]Error: {event.get('message')}[/bold red]\n")

def main():
    agent = SuperAgent()

    # If instruction was passed via command line arguments
    if len(sys.argv) > 1 and not sys.argv[1].startswith("--"):
        command = " ".join(sys.argv[1:])
        asyncio.run(run_prompt_cli(agent, command))
        return

    print_welcome_banner(agent)

    # Interactive Loop
    while True:
        try:
            user_input = Prompt.ask("\n[bold cyan]Bejo AI >>[/bold cyan]").strip()
            
            if not user_input:
                continue

            if user_input.lower() in ["/exit", "exit", "quit", ":q"]:
                console.print("[yellow]Sampai jumpa! Bejo AI CLI ditutup.[/yellow]")
                break

            if user_input.lower() in ["/help", "help", "?"]:
                show_help()
                continue

            if user_input.lower() in ["/reset", "reset", "clear"]:
                agent.reset_conversation()
                console.print("[green]✓ Memori percakapan dibersihkan.[/green]")
                continue

            if user_input.lower().startswith("/model"):
                parts = user_input.split(maxsplit=1)
                if len(parts) > 1:
                    new_model = parts[1].strip()
                    agent.update_model(new_model)
                    console.print(f"[green]✓ Model dialihkan ke: [bold]{new_model}[/bold][/green]")
                else:
                    console.print(f"[dim]Model saat ini: {agent.client.current_model}[/dim]")
                continue

            asyncio.run(run_prompt_cli(agent, user_input))

        except (KeyboardInterrupt, EOFError):
            console.print("\n[yellow]Operasi dibatalkan. Sampai jumpa![/yellow]")
            break
        except Exception as e:
            console.print(f"[red]Error: {e}[/red]")

if __name__ == "__main__":
    main()
