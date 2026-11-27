import os
import sys
import json
import subprocess
import psutil
from pathlib import Path
from typing import Dict, Any, List, Optional
from core.config import BASE_DIR, SANDBOX_DIR, OUTPUTS_DIR, COMMAND_TIMEOUT_SECONDS

def get_system_metrics() -> str:
    """Returns real-time laptop telemetry: CPU, RAM, Disk, Battery, and top processes."""
    try:
        cpu_usage = psutil.cpu_percent(interval=0.1)
        cpu_count_logical = psutil.cpu_count(logical=True)
        cpu_count_physical = psutil.cpu_count(logical=False)
        cpu_freq = psutil.cpu_freq()
        
        mem = psutil.virtual_memory()
        ram_total_gb = round(mem.total / (1024 ** 3), 2)
        ram_used_gb = round(mem.used / (1024 ** 3), 2)
        ram_available_gb = round(mem.available / (1024 ** 3), 2)
        ram_percent = mem.percent

        # Disks (C: and D: if available)
        disks = []
        for partition in psutil.disk_partitions(all=False):
            try:
                usage = psutil.disk_usage(partition.mountpoint)
                disks.append({
                    "device": partition.device,
                    "mountpoint": partition.mountpoint,
                    "fstype": partition.fstype,
                    "total_gb": round(usage.total / (1024 ** 3), 2),
                    "free_gb": round(usage.free / (1024 ** 3), 2),
                    "used_percent": usage.percent
                })
            except Exception:
                pass

        # Battery
        battery_info = {}
        battery = psutil.sensors_battery()
        if battery:
            battery_info = {
                "percent": battery.percent,
                "power_plugged": battery.power_plugged,
                "charging": battery.power_plugged
            }
        else:
            battery_info = {"status": "AC Desktop or battery sensor unavailable"}

        # Top 5 processes by memory
        top_processes = []
        for proc in sorted(psutil.process_iter(['pid', 'name', 'cpu_percent', 'memory_percent']),
                            key=lambda p: p.info['memory_percent'] or 0, reverse=True)[:5]:
            try:
                top_processes.append({
                    "pid": proc.info['pid'],
                    "name": proc.info['name'],
                    "cpu_percent": proc.info['cpu_percent'],
                    "memory_percent": round(proc.info['memory_percent'] or 0, 1)
                })
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                pass

        return json.dumps({
            "status": "success",
            "cpu": {
                "usage_percent": cpu_usage,
                "logical_cores": cpu_count_logical,
                "physical_cores": cpu_count_physical,
                "current_freq_mhz": round(cpu_freq.current, 1) if cpu_freq else None
            },
            "ram": {
                "used_percent": ram_percent,
                "used_gb": ram_used_gb,
                "available_gb": ram_available_gb,
                "total_gb": ram_total_gb
            },
            "disks": disks,
            "battery": battery_info,
            "top_processes": top_processes
        }, indent=2)
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})

def resolve_target_path(filepath: str, for_writing: bool = False) -> Path:
    """
    Intelligently resolves paths:
    1. If absolute, return directly.
    2. If relative:
       - If already exists in BASE_DIR (e.g. run.py, server.py, templates/index.html), resolve to BASE_DIR.
       - If targets known project directories (templates/, static/, core/, tools/, skills/), resolve to BASE_DIR.
       - If targets outputs/ or sandbox/, resolve under BASE_DIR.
       - If for_writing:
         * Web project files (.html, .css) without subfolder -> outputs/web_project/
         * New deliverable/artifact files -> outputs/
       - If reading/editing:
         * Check outputs/, sandbox/, well-known subfolders, and BASE_DIR.
    """
    cleaned = filepath.strip()
    # Normalize leading slashes (e.g. "/outputs/..." or "\outputs\..." or "/web_project/...")
    # so Windows doesn't treat them as drive-root paths like D:\outputs
    if cleaned.startswith(("/", "\\")) and not (len(cleaned) > 2 and cleaned[1] == ":"):
        cleaned = cleaned.lstrip("/\\")

    p = Path(cleaned)
    if p.is_absolute():
        # If absolute path erroneously targets D:\outputs instead of D:\super agent\outputs
        try:
            if "outputs" in p.parts and "super agent" not in p.parts:
                out_idx = p.parts.index("outputs")
                return OUTPUTS_DIR / Path(*p.parts[out_idx + 1:])
        except Exception:
            pass
        return p

    parts = p.parts

    # 1. Existing file/directory in project root takes priority (for editing in place)
    direct_match = BASE_DIR / p
    if direct_match.exists():
        return direct_match

    # 2. Explicit project directories
    if parts and parts[0] in ["templates", "static", "core", "tools", "skills"]:
        return BASE_DIR / p

    # 3. Explicit outputs or sandbox directory
    if parts and parts[0] in ["outputs", "sandbox"]:
        if len(parts) == 2 and parts[0] == "outputs":
            fname = parts[1]
            sub_p = Path(fname)
            sub_ext = sub_p.suffix.lower()
            if sub_ext in [".pdf", ".docx", ".doc", ".md"]:
                return OUTPUTS_DIR / "documents" / sub_p
            elif sub_ext in [".html", ".htm", ".css", ".js"]:
                return OUTPUTS_DIR / "web" / sub_p
            elif sub_ext in [".png", ".jpg", ".jpeg", ".webp", ".svg", ".gif"]:
                return OUTPUTS_DIR / "images" / sub_p
            elif sub_ext in [".py", ".sh", ".ps1", ".bat"]:
                return OUTPUTS_DIR / "code" / sub_p
            elif sub_ext in [".txt", ".json", ".csv", ".log", ".bib", ".ris"]:
                return OUTPUTS_DIR / "data" / sub_p
        return BASE_DIR / p

    if for_writing:
        ext = p.suffix.lower()
        if len(parts) == 1:
            if ext in [".pdf", ".docx", ".doc", ".md"]:
                return OUTPUTS_DIR / "documents" / p
            elif ext in [".html", ".htm", ".css", ".js"]:
                return OUTPUTS_DIR / "web" / p
            elif ext in [".png", ".jpg", ".jpeg", ".webp", ".svg", ".gif"]:
                return OUTPUTS_DIR / "images" / p
            elif ext in [".py", ".sh", ".ps1", ".bat"]:
                return OUTPUTS_DIR / "code" / p
            elif ext in [".txt", ".json", ".csv", ".log", ".bib", ".ris"]:
                return OUTPUTS_DIR / "data" / p
            return OUTPUTS_DIR / p
        elif len(parts) >= 2:
            # If creating a project folder (e.g. web_rumah_makan/index.html or toko/app.js)
            if parts[0] not in ["documents", "web", "images", "data", "code", "applications"]:
                if ext in [".html", ".htm", ".css", ".js"] or "web" in parts[0].lower() or "app" in parts[0].lower():
                    return OUTPUTS_DIR / "web" / p
            return OUTPUTS_DIR / p
        return OUTPUTS_DIR / p

    # Read resolution:
    out_target = OUTPUTS_DIR / p
    if out_target.exists():
        return out_target

    # Search in structured subfolders in outputs/
    sub_candidates = [
        OUTPUTS_DIR / "web" / p,
        OUTPUTS_DIR / "documents" / p,
        OUTPUTS_DIR / "images" / p,
        OUTPUTS_DIR / "data" / p,
        OUTPUTS_DIR / "code" / p,
        OUTPUTS_DIR / "documents" / p.name,
        OUTPUTS_DIR / "web" / p.name,
        OUTPUTS_DIR / "images" / p.name,
        OUTPUTS_DIR / "data" / p.name,
        OUTPUTS_DIR / "code" / p.name,
        OUTPUTS_DIR / "media" / p.name,
    ]
    for sc in sub_candidates:
        if sc.exists() and sc.is_file():
            return sc

    sb_target = SANDBOX_DIR / p
    if sb_target.exists():
        return sb_target

    name = p.name
    candidates = [
        BASE_DIR / "templates" / name,
        BASE_DIR / "static" / "css" / name,
        BASE_DIR / "static" / "js" / name,
        BASE_DIR / "core" / name,
        BASE_DIR / "tools" / name,
        BASE_DIR / "skills" / name,
        BASE_DIR / name
    ]
    for candidate in candidates:
        if candidate.exists():
            return candidate

    return direct_match

def write_file(filepath: str, content: str) -> str:
    """Creates or overwrites a file on the local laptop with specified content in outputs/."""
    try:
        target = resolve_target_path(filepath, for_writing=True)
        target.parent.mkdir(parents=True, exist_ok=True)
        with open(target, "w", encoding="utf-8", errors="replace") as f:
            f.write(content)

        rel_path = target.name
        try:
            rel_path = str(target.relative_to(OUTPUTS_DIR)).replace("\\", "/")
        except ValueError:
            try:
                rel_path = str(target.relative_to(BASE_DIR)).replace("\\", "/")
            except ValueError:
                rel_path = target.name

        return json.dumps({
            "status": "success",
            "filepath": str(target),
            "bytes_written": len(content.encode("utf-8")),
            "filename": target.name,
            "relative_path": rel_path
        })
    except Exception as e:
        return json.dumps({"status": "error", "filepath": filepath, "error": str(e)})

def read_file(filepath: str, max_chars: int = 12000) -> str:
    """Reads the content of a file on the local laptop."""
    try:
        target = resolve_target_path(filepath)
        if not target.exists():
            return json.dumps({"status": "error", "filepath": str(target), "error": "File does not exist."})
        if not target.is_file():
            return json.dumps({"status": "error", "filepath": str(target), "error": "Target is a directory, not a file."})

        with open(target, "r", encoding="utf-8", errors="replace") as f:
            content = f.read()

        truncated = False
        if len(content) > max_chars:
            content = content[:max_chars]
            truncated = True

        return json.dumps({
            "status": "success",
            "filepath": str(target),
            "filename": target.name,
            "truncated": truncated,
            "length": len(content),
            "content": content
        })
    except Exception as e:
        return json.dumps({"status": "error", "filepath": filepath, "error": str(e)})

def edit_file_replace(filepath: str, old_text: str, new_text: str) -> str:
    """Replaces exact target text inside an existing file with line ending resilience."""
    try:
        target = resolve_target_path(filepath, for_writing=False)
        if not target.exists():
            if (BASE_DIR / filepath).exists():
                target = BASE_DIR / filepath
            else:
                return json.dumps({"status": "error", "filepath": str(target), "error": "File not found."})

        with open(target, "r", encoding="utf-8", errors="replace") as f:
            content = f.read()

        # Handle exact match or normalized line endings (CRLF vs LF)
        if old_text in content:
            new_content = content.replace(old_text, new_text, 1)
        elif old_text.replace("\r\n", "\n") in content.replace("\r\n", "\n"):
            is_crlf = "\r\n" in content
            c_norm = content.replace("\r\n", "\n")
            o_norm = old_text.replace("\r\n", "\n")
            n_norm = new_text.replace("\r\n", "\n")
            new_content = c_norm.replace(o_norm, n_norm, 1)
            if is_crlf:
                new_content = new_content.replace("\n", "\r\n")
        elif old_text.strip() in content:
            new_content = content.replace(old_text.strip(), new_text.strip(), 1)
        else:
            return json.dumps({
                "status": "error",
                "filepath": str(target),
                "error": "Target string not found in file. Ensure exact match or read the file first."
            })

        with open(target, "w", encoding="utf-8", errors="replace") as f:
            f.write(new_content)

        return json.dumps({
            "status": "success",
            "filepath": str(target),
            "filename": target.name,
            "message": "Text replaced successfully."
        })
    except Exception as e:
        return json.dumps({"status": "error", "filepath": filepath, "error": str(e)})

def list_directory(dirpath: str = "", recursive: bool = False, max_items: int = 60) -> str:
    """Lists files and directories inside a local folder (defaults to outputs/ to view generated artifacts)."""
    try:
        if dirpath:
            p = Path(dirpath)
            if p.is_absolute():
                target = p
            elif (OUTPUTS_DIR / p).exists():
                target = OUTPUTS_DIR / p
            elif (SANDBOX_DIR / p).exists():
                target = SANDBOX_DIR / p
            else:
                target = BASE_DIR / p
        else:
            target = OUTPUTS_DIR

        if not target.exists():
            return json.dumps({"status": "error", "error": f"Path '{target}' does not exist."})

        items = []
        pattern = "**/*" if recursive else "*"
        count = 0
        for entry in target.glob(pattern):
            if count >= max_items:
                break
            try:
                rel = entry.relative_to(target)
                is_dir = entry.is_dir()
                size = entry.stat().st_size if not is_dir else 0
                items.append({
                    "name": entry.name,
                    "relative_path": str(rel),
                    "is_directory": is_dir,
                    "size_bytes": size
                })
                count += 1
            except Exception:
                pass

        return json.dumps({
            "status": "success",
            "directory": str(target),
            "count": len(items),
            "items": items
        }, indent=2)
    except Exception as e:
        return json.dumps({"status": "error", "dirpath": dirpath, "error": str(e)})

def execute_terminal_command(command: str, working_dir: Optional[str] = None, timeout_sec: int = COMMAND_TIMEOUT_SECONDS) -> str:
    """Executes a PowerShell shell command on the local laptop and returns stdout, stderr, and exit code."""
    try:
        if working_dir:
            w = Path(working_dir)
            cwd = w if w.is_absolute() else BASE_DIR / w
        else:
            cwd = BASE_DIR
        cwd.mkdir(parents=True, exist_ok=True)

        clean_cmd = command
        # Auto-shim common cross-platform flags and shell syntax for Windows
        if "ping" in clean_cmd and " -c " in clean_cmd:
            clean_cmd = clean_cmd.replace(" -c ", " -n ")

        if "&&" in clean_cmd or "||" in clean_cmd or clean_cmd.strip().startswith("dir "):
            shell_args = ["cmd.exe", "/c", clean_cmd]
        else:
            shell_args = ["powershell.exe", "-NoProfile", "-NonInteractive", "-Command", clean_cmd]

        proc = subprocess.run(
            shell_args,
            cwd=str(cwd),
            capture_output=True,
            text=True,
            timeout=timeout_sec,
            encoding="utf-8",
            errors="replace"
        )

        return json.dumps({
            "status": "completed",
            "exit_code": proc.returncode,
            "stdout": proc.stdout.strip(),
            "stderr": proc.stderr.strip(),
            "working_dir": str(cwd)
        }, ensure_ascii=False)
    except subprocess.TimeoutExpired:
        return json.dumps({
            "status": "timeout",
            "error": f"Command timed out after {timeout_sec} seconds."
        })
    except Exception as e:
        return json.dumps({
            "status": "error",
            "error": str(e)
        })

def execute_python_code(code: str) -> str:
    """Runs a Python script dynamically in the sandbox environment and captures output."""
    temp_script = SANDBOX_DIR / "_exec_tmp.py"
    try:
        script_header = f"import sys\nsys.path.insert(0, r'{str(BASE_DIR)}')\n\n"
        with open(temp_script, "w", encoding="utf-8") as f:
            f.write(script_header + code)

        env = os.environ.copy()
        current_ppath = env.get("PYTHONPATH", "")
        env["PYTHONPATH"] = f"{str(BASE_DIR)}{os.pathsep}{current_ppath}" if current_ppath else str(BASE_DIR)

        proc = subprocess.run(
            [sys.executable, str(temp_script)],
            cwd=str(SANDBOX_DIR),
            capture_output=True,
            text=True,
            timeout=COMMAND_TIMEOUT_SECONDS,
            encoding="utf-8",
            errors="replace",
            env=env
        )

        out_text = proc.stdout.strip()
        err_text = proc.stderr.strip()
        msg = "Script executed successfully."
        if not out_text and not err_text and proc.returncode == 0:
            msg = "Script executed successfully with returncode 0 (completed without console output)."

        return json.dumps({
            "status": "completed" if proc.returncode == 0 else "error",
            "exit_code": proc.returncode,
            "stdout": out_text,
            "stderr": err_text,
            "message": msg
        }, ensure_ascii=False)
    except subprocess.TimeoutExpired:
        return json.dumps({"status": "timeout", "error": f"Python script timed out after {COMMAND_TIMEOUT_SECONDS}s."})
    except Exception as e:
        return json.dumps({"status": "error", "error": str(e)})
    finally:
        if temp_script.exists():
            try:
                temp_script.unlink()
            except Exception:
                pass
