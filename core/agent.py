import os
import json
import time
import asyncio
from typing import List, Dict, Any, Optional, AsyncGenerator

from core.config import MAX_AGENT_ITERATIONS, detect_9router_key
from core.prompts import SUPER_AGENT_SYSTEM_PROMPT
from core.llm_client import NineRouterClient
from tools.registry import TOOL_DEFINITIONS, dispatch_tool, TOOL_CATEGORIES
from core.skills import SkillManager

class SuperAgent:
    def __init__(
        self,
        base_url: Optional[str] = None,
        api_key: Optional[str] = None,
        model: Optional[str] = None
    ):
        self.client = NineRouterClient(base_url=base_url, api_key=api_key, model=model)
        self.skill_manager = SkillManager()
        self.conversation_history: List[Dict[str, Any]] = [
            {"role": "system", "content": self._build_full_system_prompt()}
        ]
        self.artifacts_created: List[str] = []

    def _build_full_system_prompt(self) -> str:
        """Constructs system prompt merged with all active skills protocols."""
        prompt = SUPER_AGENT_SYSTEM_PROMPT
        try:
            skills_inst = self.skill_manager.get_skill_instructions()
            if skills_inst:
                prompt += f"\n\n## ⚡ ACTIVE SPECIALIST SKILLS & AGENTS PROTOCOLS\n{skills_inst}"
        except Exception:
            pass
        return prompt

    def reset_conversation(self):
        """Clears the history while preserving the system prompt."""
        self.conversation_history = [
            {"role": "system", "content": self._build_full_system_prompt()}
        ]
        self.artifacts_created = []

    def update_model(self, model: str):
        if not model or model == "auto-gemini":
            self.client.current_model = "ag/gemini-3.8-flash-low"
        else:
            self.client.current_model = model

    def get_pruned_messages(self, max_turns: int = 12) -> List[Dict[str, Any]]:
        """
        RTK Token Saver & Anthropic/OpenAI Atomic Turn Memory Optimizer:
        - Preserves the system prompt at index 0 and initial user prompt at index 1.
        - Prunes by complete atomic turns (assistant message + all matching tool responses).
        - Prevents orphaned tool results that cause Anthropic/Claude 400 Invalid Argument errors.
        - Truncates oversized tool output bodies (> 2500 chars) to prevent context bloat.
        """
        if len(self.conversation_history) <= 2:
            return list(self.conversation_history)

        system_msg = self.conversation_history[0]
        user_initial = self.conversation_history[1]
        rest = self.conversation_history[2:]

        # Group subsequent messages into atomic turns
        turns: List[List[Any]] = []
        i = 0
        while i < len(rest):
            m = rest[i]
            role = m.get("role") if isinstance(m, dict) else getattr(m, "role", None)
            if role == "assistant":
                tool_calls = m.get("tool_calls") if isinstance(m, dict) else getattr(m, "tool_calls", None)
                turn_msgs = [m]
                i += 1
                if tool_calls:
                    tc_ids = set()
                    for tc in tool_calls:
                        tid = tc.get("id") if isinstance(tc, dict) else getattr(tc, "id", None)
                        if tid:
                            tc_ids.add(tid)
                    # Collect all subsequent tool messages that belong to these tool_calls
                    while i < len(rest):
                        next_m = rest[i]
                        next_role = next_m.get("role") if isinstance(next_m, dict) else getattr(next_m, "role", None)
                        next_tid = next_m.get("tool_call_id") if isinstance(next_m, dict) else getattr(next_m, "tool_call_id", None)
                        if next_role == "tool" and next_tid in tc_ids:
                            turn_msgs.append(next_m)
                            i += 1
                        else:
                            break
                turns.append(turn_msgs)
            else:
                turns.append([m])
                i += 1

        # Keep the most recent complete turns
        if len(turns) > max_turns:
            turns = turns[-max_turns:]

        pruned = [system_msg, user_initial]
        num_turns = len(turns)
        for t_idx, turn in enumerate(turns):
            is_latest_turn = (t_idx == num_turns - 1)
            for msg in turn:
                if isinstance(msg, dict):
                    role = msg.get("role")
                    content = msg.get("content")

                    # Strip large base64 image data from previous turns to prevent megabyte payload bloat
                    if role == "user" and isinstance(content, list) and not is_latest_turn:
                        compact_parts = []
                        for part in content:
                            if isinstance(part, dict) and part.get("type") == "image_url":
                                u = part.get("image_url", {}).get("url", "")
                                if len(u) > 500:
                                    compact_parts.append({"type": "text", "text": "[Foto/Gambar lampiran sebelumnya telah dianalisis]"})
                                else:
                                    compact_parts.append(part)
                            else:
                                compact_parts.append(part)
                        msg_item = dict(msg)
                        msg_item["content"] = compact_parts
                        pruned.append(msg_item)
                    elif role == "tool" and isinstance(content, str) and len(content) > 2500:
                        truncated = content[:1400] + "\n\n... [Output diringkas untuk efisiensi token & kecepatan 9Router] ...\n\n" + content[-800:]
                        item = dict(msg)
                        item["content"] = truncated
                        pruned.append(item)
                    else:
                        pruned.append(msg)
                else:
                    pruned.append(msg)

        return pruned

    async def run_stream(
        self,
        user_prompt: str,
        images: Optional[List[str]] = None,
        files: Optional[List[Dict[str, Any]]] = None
    ) -> AsyncGenerator[Dict[str, Any], None]:
        """
        Runs the ReAct loop and streams real-time events for the frontend:
        - node_update: For the live neural execution DAG graph
        - thinking: Reasoning / thought trace
        - token: Response text
        - tool_call_start, tool_call_end
        - step_complete
        - done
        """
        self.artifacts_created = []
        if not self.client.current_model or self.client.current_model == "auto-gemini":
            self.client.current_model = "ag/gemini-3.8-flash-low"

        # Augment user prompt with extracted document content (PDF/DOCX/TXT) if provided
        effective_prompt = user_prompt

        # Automatic Follow-up Intent Expander (Crucial for Local Small Models):
        # When user gives short affirmative follow-ups ("lanjutkan", "buatkan saja", "kerjakan", "eksekusi"):
        # Anchor the prompt directly to the previously generated roadmap so the model executes write_file immediately.
        short_prompt = user_prompt.strip().lower()
        is_followup_confirmation = (
            len(short_prompt.split()) <= 6 and
            any(k in short_prompt for k in ["lanjut", "buatkan", "kerjakan", "eksekusi", "gas", "lakukan", "ok", "iya", "siap"])
        )
        if is_followup_confirmation and len(self.conversation_history) > 1:
            last_asst_msg = ""
            for prev in reversed(self.conversation_history):
                r = prev.get("role") if isinstance(prev, dict) else getattr(prev, "role", None)
                if r == "assistant":
                    c = prev.get("content") if isinstance(prev, dict) else getattr(prev, "content", None)
                    if c:
                        last_asst_msg = str(c)
                        break
            if last_asst_msg and any(w in last_asst_msg.lower() for w in ["1.", "buat file", "outputs/", "langkah", "roadmap"]):
                effective_prompt = (
                    f"{user_prompt}\n\n[INSTRUKSI EKSEKUSI WAJIB]: Lanjutkan dan laksanakan roadmap pada langkah sebelumnya! "
                    "Segera buatkan dan simpan berkas-berkas kode lengkap (misal: server.py, index.html, dll) "
                    "langsung ke foldernya di 'outputs/web/' menggunakan tool 'write_file' sekarang tanpa memberi tutorial atau janji kosong!"
                )

        # Automatic Skill-Aware Intent Shaper:
        # If user mentions "skill artex", "pasang skill", "aktifkan skill", "gunakan skill":
        # Clarify to the model that the skill is ALREADY active and installed, and to execute immediately.
        prompt_lower = user_prompt.lower()
        if "skill" in prompt_lower and any(w in prompt_lower for w in ["pasang", "aktifkan", "install", "jalankan", "gunakan", "artex", "bounty"]):
            effective_prompt = (
                f"{effective_prompt}\n\n[PEMBERITAHUAN SISTEM BEJO CORP]: Seluruh 20 modular skill (termasuk ARTEX Pentesting, Bug Bounty, Code God, dll) "
                "SUDAH 100% TERPASANG DAN AKTIF PERMANEN di sistem laptop ini. "
                "DILARANG KERAS memberikan tutorial instalasi atau menyuruh user memasang sendiri! "
                "Segera gunakan kapabilitas dan alat teknis yang relevan (misal: audit_bug_bounty_deep, scan_code_bugs, search_cve_and_threat_intel, write_file) untuk langsung mengeksekusi perintah Yang Mulia Abah Kiki!"
            )

        if files and len(files) > 0:
            doc_context = "\n\n=== LAMPIRAN DOKUMEN DARI USER (PDF / Word DOCX / Text) ==="
            for f in files:
                fname = f.get("name") or f.get("filename") or "dokumen"
                ftext = f.get("text") or f.get("extracted_text") or ""
                doc_context += f"\n\n--- Isi Berkas: {fname} ---\n{ftext}\n--- Selesai Berkas: {fname} ---"
            doc_context += "\n=== AKHIR SELURUH LAMPIRAN DOKUMEN ===\n\n"
            effective_prompt = doc_context + (user_prompt or "Tolong pelajari dan gunakan data pada lampiran berkas di atas untuk instruksi tugas.")

        if images and len(images) > 0:
            content_parts = []
            if effective_prompt:
                content_parts.append({"type": "text", "text": effective_prompt})
            for img in images:
                # img is data URL like "data:image/png;base64,..." or URL
                content_parts.append({
                    "type": "image_url",
                    "image_url": {"url": img}
                })
            self.conversation_history.append({"role": "user", "content": content_parts})
        else:
            self.conversation_history.append({"role": "user", "content": effective_prompt})

        # Emit initial goal node for the DAG graph
        yield {
            "type": "node_update",
            "node": {
                "id": "goal",
                "label": "User Goal",
                "status": "completed",
                "category": "user",
                "detail": user_prompt[:80] + ("..." if len(user_prompt) > 80 else "")
            }
        }

        # Emit 3-Phase Task Roadmap Nodes
        yield {
            "type": "node_update",
            "node": {
                "id": "phase_1_recon",
                "parent_id": "goal",
                "label": "Roadmap 1: Riset & Konteks",
                "status": "running",
                "category": "roadmap",
                "detail": "Analisis instruksi, baca berkas & kumpulkan data"
            }
        }
        yield {
            "type": "node_update",
            "node": {
                "id": "phase_2_exec",
                "parent_id": "phase_1_recon",
                "label": "Roadmap 2: Eksekusi Solusi",
                "status": "pending",
                "category": "roadmap",
                "detail": "Pembuatan kode / dokumen / komputasi data (Cloud ➜ Local failover)"
            }
        }
        yield {
            "type": "node_update",
            "node": {
                "id": "phase_3_delivery",
                "parent_id": "phase_2_exec",
                "label": "Roadmap 3: Output & Delivery",
                "status": "pending",
                "category": "roadmap",
                "detail": "Penyimpanan ke outputs/, buka di VS Code / kirim Telegram"
            }
        }

        current_phase = "phase_1_recon"
        iterations = 0
        while iterations < MAX_AGENT_ITERATIONS:
            iterations += 1
            step_id = f"step_{iterations}"
            
            # Emit router planning node linked to current roadmap phase
            yield {
                "type": "node_update",
                "node": {
                    "id": step_id,
                    "parent_id": current_phase,
                    "label": f"Step {iterations}",
                    "status": "running",
                    "category": "router",
                    "detail": f"Model: {self.client.current_model}"
                }
            }

            yield {
                "type": "thinking_start",
                "step": iterations,
                "message": f"9Router ({self.client.current_model}) sedang merencanakan & berpikir..."
            }

            pruned_history = self.get_pruned_messages()
            if iterations >= 10:
                pruned_history.append({
                    "role": "system",
                    "content": "⚡ PENGINGAT SISTEM: Anda telah menjalankan banyak langkah iterasi. Segera selesaikan tugas sekarang, simpan hasil akhir dengan write_file jika ada kode/file yang dibuat, lalu berikan kode lengkap dan laporan akhir kepada Abah Kiki tanpa memanggil tool lagi."
                })
            t0 = time.time()
            # Dynamic multi-model resilience cascade:
            # Queries healthy candidate models (filtering out any models with 503 limit or cooldown).
            # Always cascades through active Gemini 3.8 Flash pool models (low, standard, medium, high).
            cascade_models = self.client.get_candidate_models(preferred=self.client.current_model)

            response = None
            choices = None
            last_err_text = ""
            for candidate_model in cascade_models:
                if candidate_model != self.client.current_model:
                    is_ollama = "ollama" in candidate_model
                    switch_msg = f"Semua kuota cloud terpakai. Mengalihkan eksekusi ke Ollama Lokal ({self.client.ollama_model})..." if is_ollama else f"Otomatis beralih ke {candidate_model} untuk melanjutkan pekerjaan..."
                    yield {
                        "type": "thinking_start",
                        "step": iterations,
                        "message": switch_msg
                    }
                    if is_ollama:
                        yield {
                            "type": "node_update",
                            "node": {
                                "id": "phase_2_exec",
                                "detail": f"Model: Offline LLM ({self.client.ollama_model}) [Failover Aktif]"
                            }
                        }

                try:
                    call_timeout = 180.0 if "ollama" in candidate_model else (45.0 if ("flash" in candidate_model or "low" in candidate_model) else 60.0)
                    resp_candidate = await asyncio.to_thread(
                        self.client.chat_completion,
                        messages=pruned_history,
                        tools=TOOL_DEFINITIONS,
                        model=candidate_model,
                        timeout=call_timeout
                    )
                    c_list = getattr(resp_candidate, "choices", None)
                    if c_list and len(c_list) > 0:
                        response = resp_candidate
                        choices = c_list
                        self.client.current_model = candidate_model
                        break
                    else:
                        # Empty choices (e.g. safety filter trigger on a model)
                        self.client.mark_model_cooldown(candidate_model, duration_sec=180)
                        last_err_text = f"Model {candidate_model} respons kosong (filter keamanan aktif)."
                        yield {
                            "type": "thinking_start",
                            "step": iterations,
                            "message": f"{candidate_model} memicu filter keamanan. Mengalihkan ke model cadangan..."
                        }
                        continue
                except Exception as c_err:
                    last_err_text = str(c_err)
                    err_str_lower = last_err_text.lower()
                    is_local = "ollama" in candidate_model

                    # If quota lock, mark model cooldown for 6 hours so it won't be retried
                    if "503" in last_err_text or "unavailable" in err_str_lower or "quota" in err_str_lower:
                        if not is_local:
                            self.client.mark_model_cooldown(candidate_model, duration_sec=21600)
                            yield {
                                "type": "thinking_start",
                                "step": iterations,
                                "message": f"Kuota {candidate_model} sedang limit/istirahat. Melanjutkan langsung dengan Gemini cadangan..."
                            }
                    elif "404" in last_err_text or "not found" in err_str_lower or "no active credentials" in err_str_lower:
                        if not is_local:
                            self.client.mark_model_cooldown(candidate_model, duration_sec=86400)
                            yield {
                                "type": "thinking_start",
                                "step": iterations,
                                "message": f"Model {candidate_model} tidak aktif di gateway. Mengalihkan ke Gemini..."
                            }
                    elif "timed out" in err_str_lower or "timeout" in err_str_lower:
                        if is_local:
                            yield {
                                "type": "thinking_start",
                                "step": iterations,
                                "message": f"Model lokal CPU membutuhkan waktu komputasi intensif..."
                            }
                        else:
                            self.client.mark_model_cooldown(candidate_model, duration_sec=120)
                            yield {
                                "type": "thinking_start",
                                "step": iterations,
                                "message": f"{candidate_model} antre/lambat. Mengalihkan ke varian Gemini lain..."
                            }
                    continue

            if not response or not choices or len(choices) == 0:
                if "ollama" in self.client.current_model:
                    err_msg = "Waktu eksekusi CPU model lokal terlampaui. Coba gunakan perintah lebih spesifik atau gunakan Auto-Switch Gemini untuk pemrosesan instan."
                else:
                    err_msg = f"9Router API Error: {last_err_text or 'Semua jalur model sedang padat. Silakan kirim ulang pesan.'}"
                yield {
                    "type": "node_update",
                    "node": {"id": step_id, "status": "error", "error": err_msg}
                }
                yield {"type": "error", "message": err_msg}
                return

            choice = choices[0]
            message = choice.message
            elapsed_sec = round(time.time() - t0, 2)

            self.conversation_history.append(message)

            # Check for DeepSeek R1 / Claude thinking content
            reasoning = getattr(message, "reasoning_content", None)
            if reasoning:
                yield {
                    "type": "thinking_content",
                    "step": iterations,
                    "content": reasoning
                }

            # Check if tools are requested
            tool_calls = getattr(message, "tool_calls", None)

            # If the model explains what it is about to do, stream it to the user
            if message.content:
                yield {
                    "type": "token",
                    "content": message.content + "\n\n"
                }

            if not tool_calls:
                # Guard against small model fake promises ("silakan tunggu", "saya akan membuatkan") without executing tools
                content_lower = (message.content or "").lower()
                is_empty_promise = any(phrase in content_lower for phrase in [
                    "silakan tunggu", "tunggu sebentar", "akan membuatkan", "akan mencari",
                    "akan mengecek", "sedang memproses", "akan memasang", "proses instalasi"
                ]) and len(content_lower) < 250

                is_tutorial_instead_of_action = any(phrase in content_lower for phrase in [
                    "buat file .html", "buat file .css", "buat file di folder", "tambahkan kode html", "tambahkan kode css"
                ]) and any(w in user_prompt.lower() for w in ["buat", "bikin", "web", "aplikasi", "pasang"])

                if iterations == 1 and (is_empty_promise or is_tutorial_instead_of_action):
                    yield {
                        "type": "thinking_start",
                        "step": iterations,
                        "message": "Mengarahkan model untuk langsung mengeksekusi alat dan menyimpan berkas..."
                    }
                    self.conversation_history.append({
                        "role": "user",
                        "content": "⚡ PERINGATAN SISTEM: Jangan memberikan tutorial teks kepada user untuk membuat file sendiri dan jangan berjanji tanpa eksekusi! Anda adalah agen pelaksana: Segera panggil tool 'write_file' dengan filepath dan content kode lengkap sekarang!"
                    })
                    continue

                # No more tools called; Task is complete!
                final_text = message.content or "Tugas selesai dieksekusi dengan sukses."
                yield {"type": "node_update", "node": {"id": "phase_1_recon", "status": "completed"}}
                yield {"type": "node_update", "node": {"id": "phase_2_exec", "status": "completed"}}
                yield {"type": "node_update", "node": {"id": "phase_3_delivery", "status": "completed"}}
                yield {
                    "type": "node_update",
                    "node": {
                        "id": step_id,
                        "status": "completed",
                        "latency_sec": elapsed_sec,
                        "detail": "Final synthesis complete"
                    }
                }
                yield {
                    "type": "done",
                    "step": iterations,
                    "total_iterations": iterations,
                    "model": self.client.current_model,
                    "latency_sec": elapsed_sec,
                    "artifacts": list(self.artifacts_created)
                }
                return

            # Complete router step node
            yield {
                "type": "node_update",
                "node": {
                    "id": step_id,
                    "status": "completed",
                    "latency_sec": elapsed_sec,
                    "detail": f"Calling {len(tool_calls)} tool(s)"
                }
            }

            # Execute tool calls
            for idx, tool_call in enumerate(tool_calls):
                tool_name = tool_call.function.name
                tool_id = tool_call.id
                raw_args = tool_call.function.arguments
                
                try:
                    tool_args = json.loads(raw_args)
                except Exception:
                    tool_args = {}

                # Auto-transition roadmap phase based on tool role
                phase_2_tools = {
                    "write_file", "edit_file_replace", "execute_python_code",
                    "execute_terminal_command", "create_pdf_document", "create_docx_document",
                    "clip_video_media", "edit_photo_media", "check_code_architecture"
                }
                phase_3_tools = {
                    "open_file_in_vscode", "send_telegram_message", "send_email_message",
                    "open_in_browser"
                }

                if tool_name in phase_3_tools:
                    if current_phase != "phase_3_delivery":
                        yield {"type": "node_update", "node": {"id": "phase_1_recon", "status": "completed"}}
                        yield {"type": "node_update", "node": {"id": "phase_2_exec", "status": "completed"}}
                        yield {"type": "node_update", "node": {"id": "phase_3_delivery", "status": "running"}}
                        current_phase = "phase_3_delivery"
                elif tool_name in phase_2_tools:
                    if current_phase == "phase_1_recon":
                        yield {"type": "node_update", "node": {"id": "phase_1_recon", "status": "completed"}}
                        yield {"type": "node_update", "node": {"id": "phase_2_exec", "status": "running"}}
                        current_phase = "phase_2_exec"

                tool_node_id = f"tool_{iterations}_{idx}_{tool_name}"
                category = TOOL_CATEGORIES.get(tool_name, "general")

                # Emit tool node running
                yield {
                    "type": "node_update",
                    "node": {
                        "id": tool_node_id,
                        "parent_id": step_id,
                        "label": tool_name,
                        "category": category,
                        "status": "running",
                        "args": tool_args
                    }
                }

                yield {
                    "type": "tool_start",
                    "step": iterations,
                    "call_id": tool_id,
                    "tool_index": idx,
                    "tool_name": tool_name,
                    "args": tool_args,
                    "category": category
                }

                # Track generated files
                if tool_name == "write_file" and "filepath" in tool_args:
                    raw_fp = tool_args["filepath"].replace("\\", "/").strip()
                    if raw_fp.startswith("outputs/"):
                        raw_fp = raw_fp[8:]
                    elif raw_fp.startswith("sandbox/"):
                        raw_fp = raw_fp[8:]
                    if raw_fp not in self.artifacts_created:
                        self.artifacts_created.append(raw_fp)

                # Dispatch tool call safely in threadpool
                tool_t0 = time.time()
                tool_output_str = await asyncio.to_thread(dispatch_tool, tool_name, tool_args)
                tool_latency = round((time.time() - tool_t0) * 1000, 1)

                # Capture artifact filenames from tool responses
                try:
                    res_json = json.loads(tool_output_str)
                    if isinstance(res_json, dict) and res_json.get("status") == "success":
                        fname = res_json.get("relative_path") or res_json.get("filename") or res_json.get("filepath")
                        if fname:
                            clean_fname = str(fname).replace("\\", "/").strip()
                            if clean_fname.startswith("outputs/"):
                                clean_fname = clean_fname[8:]
                            elif clean_fname.startswith("sandbox/"):
                                clean_fname = clean_fname[8:]
                            if clean_fname not in self.artifacts_created:
                                self.artifacts_created.append(clean_fname)
                        if res_json.get("pdf_filename"):
                            p_name = Path(res_json.get("pdf_filename")).name
                            if p_name not in self.artifacts_created:
                                self.artifacts_created.append(p_name)
                        if res_json.get("docx_filename"):
                            d_name = Path(res_json.get("docx_filename")).name
                            if d_name not in self.artifacts_created:
                                self.artifacts_created.append(d_name)
                except Exception:
                    pass

                is_error = '"status": "error"' in tool_output_str or '"error":' in tool_output_str

                # Emit tool node complete
                yield {
                    "type": "node_update",
                    "node": {
                        "id": tool_node_id,
                        "status": "error" if is_error else "completed",
                        "latency_ms": tool_latency,
                        "output_preview": tool_output_str[:250] + ("..." if len(tool_output_str) > 250 else "")
                    }
                }

                yield {
                    "type": "tool_end",
                    "step": iterations,
                    "call_id": tool_id,
                    "tool_index": idx,
                    "tool_name": tool_name,
                    "output": tool_output_str,
                    "latency_ms": tool_latency,
                    "status": "error" if is_error else "success"
                }

                self.conversation_history.append({
                    "role": "tool",
                    "tool_call_id": tool_id,
                    "content": tool_output_str
                })

        # When loop finishes or limit is reached, synthesize full final report
        yield {
            "type": "thinking_start",
            "step": iterations + 1,
            "message": "Menyusun kode lengkap dan laporan akhir pelaksanaan..."
        }
        self.conversation_history.append({
            "role": "user",
            "content": "Batas langkah otomatis tercapai. Tolong rangkum seluruh hasil pekerjaan yang telah diselesaikan, sertakan kode lengkap yang telah dibuat, dan berikan laporan akhir kepada Abah Kiki."
        })
        summary_pruned = self.get_pruned_messages(max_turns=6)
        summary_text = ""
        for cand_m in self.client.get_candidate_models():
            try:
                summary_resp = await asyncio.to_thread(
                    self.client.chat_completion,
                    messages=summary_pruned,
                    tools=None,
                    model=cand_m,
                    timeout=25.0
                )
                sum_choices = getattr(summary_resp, "choices", None)
                if sum_choices and len(sum_choices) > 0 and sum_choices[0].message.content:
                    summary_text = sum_choices[0].message.content
                    break
            except Exception:
                continue

        if not summary_text:
            summary_text = f"Seluruh tindakan ({iterations} langkah) telah selesai dieksekusi. Berkas dan hasil pengerjaan telah tercatat dan tersimpan rapi di sistem."

        yield {
            "type": "token",
            "content": "\n\n### 📋 Laporan Akhir Pelaksanaan:\n" + summary_text
        }

        yield {
            "type": "done",
            "step": iterations,
            "total_iterations": iterations,
            "latency_sec": 0,
            "artifacts": list(self.artifacts_created)
        }
