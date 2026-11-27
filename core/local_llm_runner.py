import os
import sys
import time
import socket
import logging
import subprocess
from pathlib import Path
from typing import Optional

logger = logging.getLogger("super_agent.local_runner")

LLAMA_SERVER_PATHS = [
    Path(os.environ.get("LOCALAPPDATA", "")) / "Programs" / "Ollama" / "lib" / "ollama" / "llama-server.exe",
    Path("C:/Users/GT-KOMSEL/AppData/Local/Programs/Ollama/lib/ollama/llama-server.exe"),
]

MODEL_GGUF_CANDIDATES = [
    Path(os.environ.get("USERPROFILE", "")) / ".ollama" / "models" / "blobs" / "sha256-183715c435899236895da3869489cc30ac241476b4971a20285b1a462818a5b4",  # Qwen 2.5 1.5B
    Path(os.environ.get("USERPROFILE", "")) / ".ollama" / "models" / "blobs" / "sha256-c5396e06af294bd101b30dce59131a76d2b773e76950acc870eda801d3ab0515",   # Qwen 2.5 0.5B
    Path(os.environ.get("USERPROFILE", "")) / ".ollama" / "models" / "blobs" / "sha256-2af3b81862c6be03c769683af18efdadb2c33f60ff32ab6f83e42c043d6c7816",   # TinyLlama 1.1B
]

_runner_process: Optional[subprocess.Popen] = None

def get_llama_server_binary() -> Optional[Path]:
    for p in LLAMA_SERVER_PATHS:
        if p.exists() and p.is_file():
            return p
    return None

def find_all_gguf_models() -> list[Path]:
    """Dynamically discovers all valid completed GGUF models on laptop, ordered by size descending."""
    candidates = []
    search_dirs = [
        Path(os.environ.get("USERPROFILE", "")) / ".ollama" / "models" / "blobs",
        Path(__file__).resolve().parent.parent / "models",
    ]
    for d in search_dirs:
        if d.exists() and d.is_dir():
            for f in d.iterdir():
                if f.is_file() and f.stat().st_size > 100_000_000 and not f.name.endswith("-partial") and not f.name.endswith(".tmp"):
                    try:
                        with open(f, "rb") as fp:
                            if fp.read(4) == b"GGUF":
                                candidates.append((f.stat().st_size, f))
                    except Exception:
                        pass
    candidates.sort(reverse=True, key=lambda x: x[0])
    return [p for _, p in candidates]

def get_default_gguf_model() -> Optional[Path]:
    for p in MODEL_GGUF_CANDIDATES:
        if p.exists() and p.is_file() and p.stat().st_size > 100_000_000:
            return p
    models = find_all_gguf_models()
    if models:
        return models[0]
    return None

def is_port_listening(port: int = 11435, host: str = "127.0.0.1") -> bool:
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.settimeout(0.5)
        res = s.connect_ex((host, port))
        s.close()
        return res == 0
    except Exception:
        return False

def start_local_runner(port: int = 11435, threads: int = 4, ctx_size: int = 4096) -> bool:
    """Starts native llama-server with tuned 4-thread CPU parameters for stable 12-15 token/s generation."""
    global _runner_process

    if is_port_listening(port):
        return True

    exe = get_llama_server_binary()
    model = get_default_gguf_model()

    if not exe or not model:
        logger.warning(f"Local runner prerequisite missing: exe={exe}, model={model}")
        return False

    cmd = [
        str(exe),
        "-m", str(model),
        "--port", str(port),
        "--host", "127.0.0.1",
        "-c", str(ctx_size),
        "-np", "1",
        "-b", "512",
        "-ub", "256",
        "--alias", "qwen2.5:1.5b",
        "--threads", str(threads)
    ]

    try:
        flags = 0
        if sys.platform == "win32":
            flags = subprocess.CREATE_NO_WINDOW

        _runner_process = subprocess.Popen(
            cmd,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            creationflags=flags
        )

        # Wait up to 10 seconds for model to load into memory and /health to return 200
        for _ in range(20):
            time.sleep(0.5)
            if is_port_listening(port):
                try:
                    import httpx
                    res = httpx.get(f"http://127.0.0.1:{port}/health", timeout=1.0)
                    if res.status_code == 200 and res.json().get("status") == "ok":
                        logger.info(f"Local LLM Runner (qwen2.5:1.5b) online & healthy on port {port}")
                        return True
                except Exception:
                    pass

        return is_port_listening(port)
    except Exception as e:
        logger.error(f"Failed to start local runner: {e}")
        return False

def stop_local_runner():
    """Stops the managed llama-server process."""
    global _runner_process
    if _runner_process:
        try:
            _runner_process.terminate()
            _runner_process.wait(timeout=2.0)
        except Exception:
            try:
                _runner_process.kill()
            except Exception:
                pass
        _runner_process = None
