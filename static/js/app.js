/**
 * Bejo Main Dashboard Application Logic
 * Integrates SSE streaming, 9Router controls, System telemetry, and Sandbox previews.
 */

let isStreaming = false;
let currentThinkingBlock = null;
let currentMessageCard = null;
let attachedImages = [];
let attachedDocuments = [];

function initDashboard() {
  // Initialize 2D Office Ecosystem Core safely if not already mounted
  try {
    const targetViewport = document.getElementById("office2DViewport");
    const targetId = targetViewport ? targetViewport.id : "office2DViewport";
    if (typeof Office2DCore !== "undefined" && (!window.hologramCore || !targetViewport?.querySelector("canvas"))) {
      window.hologramCore = new Office2DCore(targetId);
    }
  } catch (err) {
    console.error("Office 2D Engine init error:", err);
  }

  // Initialize DAG Renderer safely
  try {
    if (typeof DAGRenderer !== "undefined") {
      const dagElem = document.getElementById("dagCanvasContainer");
      if (dagElem) window.dagRenderer = new DAGRenderer("dagCanvasContainer");
    }
  } catch (err) {
    console.error("DAGRenderer init error:", err);
  }

  // Fetch initial telemetry & status
  fetchRouterStatus();
  fetchTelemetry();
  fetchSandboxFiles();
  fetchVSCodeStatus();
  fetchSkills();
  fetchScheduledTasks();
  fetchGoogleAuthStatus();
  fetchTelegramStatus();

  // Check Google OAuth callback notification in URL
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get("auth") === "google_success") {
    showToast("🎉 Akun Google berhasil terhubung! Gmail API aktif.");
    window.history.replaceState({}, document.title, window.location.pathname);
  } else if (urlParams.get("auth_error")) {
    showToast("⚠️ Autentikasi Google gagal: " + decodeURIComponent(urlParams.get("auth_error")));
    window.history.replaceState({}, document.title, window.location.pathname);
  }

  // Polling timers
  setInterval(fetchRouterStatus, 8000);
  setInterval(fetchTelemetry, 3500);
  setInterval(fetchSandboxFiles, 8000);
  setInterval(pollSimulatorStatus, 4000);
  setInterval(fetchGoogleAuthStatus, 15000);
  setInterval(fetchTelegramStatus, 15000);

  // Setup tabs
  setupTabs();

  // Setup prompt form
  const form = document.getElementById("chatForm");
  if (form) {
    form.addEventListener("submit", handleChatSubmit);
  }

  // Setup Clipboard Paste & Drag-and-Drop for Screenshots / Photos
  setupImageClipboardAndDragDrop();

  // Setup Global Keyboard Shortcuts (Ctrl+K, etc.)
  setupKeyboardShortcuts();

  // Phone Clock update
  setInterval(updatePhoneClock, 1000);
  updatePhoneClock();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initDashboard);
} else {
  initDashboard();
}

function toggleChatHUD() {
  const hud = document.getElementById("floatingChatHUD");
  if (!hud) return;
  if (hud.classList.contains("collapsed")) {
    maximizeChatHUD();
  } else {
    minimizeChatHUD();
  }
}

function minimizeChatHUD(e) {
  if (e) e.stopPropagation();
  const hud = document.getElementById("floatingChatHUD");
  const dock = document.getElementById("minimizedChatDock");
  const btn = document.getElementById("btnToggleChat");
  if (hud) hud.classList.add("collapsed");
  if (dock) dock.classList.remove("hidden");
  if (btn) btn.classList.remove("text-cyan-400");
  document.body.classList.add("chat-collapsed");
}

function maximizeChatHUD() {
  const hud = document.getElementById("floatingChatHUD");
  const dock = document.getElementById("minimizedChatDock");
  const btn = document.getElementById("btnToggleChat");
  if (hud) hud.classList.remove("collapsed");
  if (dock) dock.classList.add("hidden");
  if (btn) btn.classList.add("text-cyan-400");
  document.body.classList.remove("chat-collapsed");
}

function handlePhoneChatSubmit(e) {
  if (e) {
    if (typeof e.preventDefault === 'function') e.preventDefault();
    if (typeof e.stopPropagation === 'function') e.stopPropagation();
  }
  const phoneInput = document.getElementById("phoneUserInput");
  const mainInput = document.getElementById("userInput");
  if (!phoneInput) return false;
  const val = phoneInput.value.trim();
  if (!val) return false;
  if (mainInput) mainInput.value = val;
  phoneInput.value = "";
  handleChatSubmit(e);
  return false;
}

function updateDockTicker(text) {
  const ticker = document.getElementById("dockLastMessage");
  const dockTime = document.getElementById("dockTime");
  if (ticker && text) ticker.textContent = text;
  if (dockTime) dockTime.textContent = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
}

function updatePhoneClock() {
  const clockEl = document.getElementById("phoneClock");
  if (clockEl) {
    clockEl.textContent = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
  }
}

// Panel Toggle Functions
function toggleLeftPanel() {
  const panel = document.getElementById("leftSidebar");
  const btn = document.getElementById("btnToggleLeft");
  if (!panel) return;
  panel.classList.toggle("collapsed");
  if (btn) {
    btn.classList.toggle("text-cyan-400", !panel.classList.contains("collapsed"));
  }
}

function toggleRightPanel() {
  const panel = document.getElementById("rightSidebar");
  const btn = document.getElementById("btnToggleRight");
  if (!panel) return;
  panel.classList.toggle("collapsed");
  if (btn) {
    btn.classList.toggle("text-cyan-400", !panel.classList.contains("collapsed"));
  }
  if (!panel.classList.contains("collapsed")) {
    if (window.dagRenderer) setTimeout(() => window.dagRenderer.drawLinks(), 300);
    if (window.hologramCore) setTimeout(() => window.hologramCore.onResize(), 300);
  }
}

// Command Palette Logic
const PALETTE_COMMANDS = [
  { id: "model-auto", title: "Ganti Model ke Auto-Switch Gemini (Cerdas & Kuota 95%)", cat: "Model", icon: "fa-brain", action: () => selectModelByName("auto-gemini") },
  { id: "model-ollama", title: "Ganti Model ke Ollama Local (Qwen 2.5 1.5B Offline / Bebas Kuota)", cat: "Model", icon: "fa-hard-drive", action: () => selectModelByName("ollama/local") },
  { id: "model-flash-low", title: "Ganti Model ke Gemini 3.8 Flash Low (Super Cepat)", cat: "Model", icon: "fa-bolt", action: () => selectModelByName("ag/gemini-3.8-flash-low") },
  { id: "model-flash", title: "Ganti Model ke Gemini 3.8 Flash (Standar & Stabil)", cat: "Model", icon: "fa-bolt", action: () => selectModelByName("ag/gemini-3.8-flash") },
  { id: "model-flash-med", title: "Ganti Model ke Gemini 3.8 Flash Medium (Kode & Logika)", cat: "Model", icon: "fa-code", action: () => selectModelByName("ag/gemini-3.8-flash-medium") },
  { id: "model-flash-high", title: "Ganti Model ke Gemini 3.8 Flash High (Detail Analisis)", cat: "Model", icon: "fa-lightbulb", action: () => selectModelByName("ag/gemini-3.8-flash-high") },
  { id: "floor-all", title: "3D View: Tampilkan Semua Lantai (Overview Gedung)", cat: "3D Office", icon: "fa-expand", action: () => { if(window.hologramCore) window.hologramCore.overviewBuildingView(700); } },
  { id: "floor-3", title: "3D View: Lantai 3 (Executive Suite: Bos Bejo & Abah Kiki)", cat: "3D Office", icon: "fa-user-tie", action: () => { if(window.hologramCore) window.hologramCore.goToFloor(3); } },
  { id: "floor-2", title: "3D View: Lantai 2 (Dev & Design: Nexus, Hunter, Arka, Krea, Docu)", cat: "3D Office", icon: "fa-laptop-code", action: () => { if(window.hologramCore) window.hologramCore.goToFloor(2); } },
  { id: "floor-1", title: "3D View: Lantai 1 (Pusat Data & Security: Aria, Vera, Ledger)", cat: "3D Office", icon: "fa-shield-halved", action: () => { if(window.hologramCore) window.hologramCore.goToFloor(1); } },
  { id: "floor-0", title: "3D View: Lantai B (Gudang Logistik Karis & Rest Room)", cat: "3D Office", icon: "fa-warehouse", action: () => { if(window.hologramCore) window.hologramCore.goToFloor(0); } },
  { id: "tab-dag", title: "Buka Modal: Neural DAG Execution Graph", cat: "Navigasi", icon: "fa-diagram-project", action: () => openDagModal() },
  { id: "tab-prev", title: "Buka Modal: Live Web Sandbox Preview", cat: "Navigasi", icon: "fa-eye", action: () => openPreviewModal() },
  { id: "tab-skills", title: "Buka Drawer: Active Skills & Tasks", cat: "Navigasi", icon: "fa-wand-magic-sparkles", action: () => toggleDrawer('drawerRight') },
  { id: "tab-laptop", title: "Buka Drawer: Laptop Hardware & Sandbox", cat: "Navigasi", icon: "fa-microchip", action: () => toggleDrawer('drawerLeft') },
  { id: "iot-scan", title: "Scan USB Serial Mikrokontroler (ESP32/Arduino)", cat: "Hardware", icon: "fa-satellite-dish", action: () => scanSerialPorts() },
  { id: "relay-on", title: "Nyalakan MQTT Relay (ON)", cat: "IoT", icon: "fa-toggle-on", action: () => quickMqtt('super_agent/laptop/relay', 'ON') },
  { id: "relay-off", title: "Matikan MQTT Relay (OFF)", cat: "IoT", icon: "fa-toggle-off", action: () => quickMqtt('super_agent/laptop/relay', 'OFF') },
  { id: "toggle-chat", title: "Toggle Sembunyikan/Tampilkan Terminal Dialog Bejo", cat: "Tampilan", icon: "fa-comments", action: () => toggleChatHUD() },
  { id: "reset-chat", title: "Reset Seluruh Sesi Percakapan & Graf", cat: "Sesi", icon: "fa-rotate-left", action: () => resetSession() }
];

let selectedCmdIndex = 0;
let filteredCommands = [...PALETTE_COMMANDS];

function setupKeyboardShortcuts() {
  document.addEventListener("keydown", (e) => {
    // Ctrl + K or Cmd + K
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      toggleCommandPalette();
    }
    // Escape closes any active modal immediately (Preview, DAG, Code, Command Palette)
    if (e.key === "Escape") {
      if (typeof closeAllModals === "function") {
        closeAllModals();
      } else {
        if (typeof closePreviewModal === "function") closePreviewModal();
        if (typeof closeDagModal === "function") closeDagModal();
        if (typeof closeCodeModal === "function") closeCodeModal();
      }
      const modal = document.getElementById("cmdPaletteModal");
      if (modal && !modal.classList.contains("hidden")) {
        toggleCommandPalette();
      }
    }
  });
}

function toggleCommandPalette() {
  const modal = document.getElementById("cmdPaletteModal");
  if (!modal) return;
  const isHidden = modal.classList.toggle("hidden");
  if (!isHidden) {
    const input = document.getElementById("cmdPaletteInput");
    input.value = "";
    filterCommandPalette("");
    setTimeout(() => input.focus(), 50);
  }
}

function filterCommandPalette(query) {
  const q = query.toLowerCase().trim();
  filteredCommands = PALETTE_COMMANDS.filter(cmd => 
    cmd.title.toLowerCase().includes(q) || cmd.cat.toLowerCase().includes(q)
  );
  selectedCmdIndex = 0;
  renderCommandList();
}

function renderCommandList() {
  const container = document.getElementById("cmdPaletteResults");
  if (!container) return;

  if (filteredCommands.length === 0) {
    container.innerHTML = `<div class="p-4 text-center text-slate-500 italic">Tidak ada perintah yang cocok.</div>`;
    return;
  }

  container.innerHTML = filteredCommands.map((cmd, idx) => `
    <div 
      onclick="executePaletteCommand(${idx})" 
      class="cmd-item p-2.5 rounded-xl border border-transparent cursor-pointer flex items-center justify-between ${idx === selectedCmdIndex ? 'active' : ''}"
    >
      <div class="flex items-center space-x-3">
        <div class="w-7 h-7 rounded-lg bg-slate-900 border border-slate-700/60 flex items-center justify-center text-cyan-400">
          <i class="fa-solid ${cmd.icon}"></i>
        </div>
        <div>
          <span class="text-xs font-medium text-slate-200">${cmd.title}</span>
          <span class="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 font-mono">${cmd.cat}</span>
        </div>
      </div>
      <i class="fa-solid fa-arrow-turn-down text-slate-600 text-xs rotate-90"></i>
    </div>
  `).join('');
}

function handleCommandKey(e) {
  if (e.key === "ArrowDown") {
    e.preventDefault();
    if (filteredCommands.length > 0) {
      selectedCmdIndex = (selectedCmdIndex + 1) % filteredCommands.length;
      renderCommandList();
    }
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    if (filteredCommands.length > 0) {
      selectedCmdIndex = (selectedCmdIndex - 1 + filteredCommands.length) % filteredCommands.length;
      renderCommandList();
    }
  } else if (e.key === "Enter") {
    e.preventDefault();
    executePaletteCommand(selectedCmdIndex);
  }
}

function executePaletteCommand(idx) {
  const cmd = filteredCommands[idx];
  if (cmd && typeof cmd.action === "function") {
    toggleCommandPalette();
    cmd.action();
  }
}

function selectModelByName(modelName) {
  const sel = document.getElementById("routerModelSelect");
  if (sel) {
    sel.value = modelName;
    handleModelChange({ target: sel });
  }
}

// Setup Right Panel Tabs (3D Hologram vs DAG vs Live Preview vs Skills vs Scheduler vs Code Inspector)
function setupTabs() {
  const tabs = ["tabHologram", "tabDag", "tabPreview", "tabSkills", "tabScheduler", "tabCode"];
  const panes = ["paneHologram", "paneDag", "panePreview", "paneSkills", "paneScheduler", "paneCode"];

  tabs.forEach((tabId, idx) => {
    const btn = document.getElementById(tabId);
    if (!btn) return;
    btn.addEventListener("click", () => {
      tabs.forEach((t, i) => {
        const b = document.getElementById(t);
        const p = document.getElementById(panes[i]);
        if (i === idx) {
          b.className = "px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/40";
          p.classList.remove("hidden");
        } else {
          b.className = "px-2.5 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white";
          p.classList.add("hidden");
        }
      });
      if (tabId === "tabHologram" && window.hologramCore) {
        setTimeout(() => window.hologramCore.onResize(), 60);
      }
      if (tabId === "tabDag" && window.dagRenderer) {
        setTimeout(() => window.dagRenderer.drawLinks(), 100);
      }
    });
  });
}

// Switch directly to a specific tab
function switchTab(targetTab) {
  const btn = document.getElementById(`tab${targetTab}`);
  if (btn) btn.click();
}

// 9Router Status & Model Switcher
async function fetchRouterStatus() {
  try {
    const res = await fetch("/api/router/status");
    const data = await res.json();

    const statusBadge = document.getElementById("routerStatusBadge");
    const latencyBadge = document.getElementById("routerLatency");
    const modelSelect = document.getElementById("routerModelSelect");

    if (data.status && data.status.online) {
      if (statusBadge) statusBadge.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400 mr-1.5"></span> 9Router Online`;
      if (latencyBadge) latencyBadge.textContent = `${Math.round(data.status.latency_ms || 24)} ms`;
    } else {
      if (statusBadge) statusBadge.innerHTML = `<span class="w-2 h-2 rounded-full bg-rose-400 mr-1.5"></span> 9Router Offline`;
      if (latencyBadge) latencyBadge.textContent = "ERR";
    }

    if (modelSelect) {
      const currentSelected = modelSelect.value || data.active_model || "auto-gemini";
      modelSelect.innerHTML = `
        <option value="auto-gemini">⚡ Auto-Switch Dual Provider (Gemini + AI Studio)</option>
        <optgroup label="⚡ Local Offline LLM (Bebas Kuota / 100% Offline)">
          <option value="ollama/local">ollama/local (Qwen 2.5 1.5B Offline)</option>
        </optgroup>
        <optgroup label="⚡ Jalur Cepat (Google AI Studio)">
          <option value="gemini/gemini-3.6-flash">gemini/gemini-3.6-flash (3s Respons Langsung)</option>
          <option value="gemini/gemini-3.8-flash">gemini/gemini-3.8-flash (AI Studio Stabil)</option>
          <option value="gemini/gemini-3.5-flash-lite">gemini/gemini-3.5-flash-lite (Lite)</option>
        </optgroup>
        <optgroup label="🌟 Antigravity Pool (Kuota 95%)">
          <option value="ag/gemini-3.8-flash-low">ag/gemini-3.8-flash-low (Antigravity Cepat)</option>
          <option value="ag/gemini-3.8-flash">ag/gemini-3.8-flash (Antigravity Standar)</option>
          <option value="ag/gemini-3.8-flash-medium">ag/gemini-3.8-flash-medium (Logika)</option>
          <option value="ag/gemini-3.8-flash-high">ag/gemini-3.8-flash-high (Detail Analisis)</option>
        </optgroup>
        <optgroup label="⚠️ Claude / GPT (Limit Mingguan)">
          <option value="ag/claude-sonnet-4-6">ag/claude-sonnet-4-6 (Claude)</option>
          <option value="ag/claude-opus-4-6-thinking">ag/claude-opus-4-6-thinking (Opus)</option>
          <option value="ag/gpt-oss-120b-medium">ag/gpt-oss-120b-medium (Open GPT)</option>
        </optgroup>
      `;
      if (currentSelected && modelSelect.querySelector(`option[value="${currentSelected}"]`)) {
        modelSelect.value = currentSelected;
      } else {
        modelSelect.value = "auto-gemini";
      }
    }
  } catch (err) {
    console.error("Router status error:", err);
  }
}

async function handleModelChange(e) {
  const newModel = e.target.value;
  try {
    const res = await fetch("/api/router/set-model", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: newModel })
    });
    const data = await res.json();
    if (data.status === "success") {
      showToast(`Model dialihkan ke: ${newModel}`);
    }
  } catch (err) {
    alert("Gagal mengubah model: " + err.message);
  }
}

// Laptop System Telemetry
async function fetchTelemetry() {
  try {
    const res = await fetch("/api/system/telemetry");
    const data = await res.json();
    if (data.status !== "success") return;

    // CPU gauge
    const cpuVal = data.cpu?.usage_percent || 0;
    const cpuValEl = document.getElementById("cpuGaugeVal");
    if (cpuValEl) cpuValEl.textContent = `${cpuVal}%`;
    const cpuBarEl = document.getElementById("cpuProgressBar");
    if (cpuBarEl) cpuBarEl.style.width = `${Math.min(cpuVal, 100)}%`;

    // RAM gauge
    const ramVal = data.ram?.used_percent || 0;
    const ramValEl = document.getElementById("ramGaugeVal");
    if (ramValEl) ramValEl.textContent = `${ramVal}%`;
    const ramDetailEl = document.getElementById("ramGaugeDetail");
    if (ramDetailEl && data.ram) ramDetailEl.textContent = `${data.ram.used_gb} / ${data.ram.total_gb} GB`;
    const ramBarEl = document.getElementById("ramProgressBar");
    if (ramBarEl) ramBarEl.style.width = `${Math.min(ramVal, 100)}%`;

    // Battery
    const bat = data.battery;
    const batEl = document.getElementById("batteryStatus");
    if (batEl && bat && bat.percent !== undefined) {
      batEl.innerHTML = `<i class="fa-solid fa-battery-${bat.percent > 70 ? 'full' : (bat.percent > 30 ? 'half' : 'quarter')} ${bat.charging ? 'text-emerald-400' : 'text-slate-300'} mr-1"></i> ${bat.percent}% ${bat.charging ? '⚡' : ''}`;
    }

    // Disk C: and D:
    if (data.disks && data.disks.length > 0) {
      const diskC = data.disks.find(d => d.mountpoint.toUpperCase().includes("C:"));
      if (diskC) {
        const cVal = document.getElementById("diskGaugeVal");
        if (cVal) cVal.textContent = `${diskC.free_gb} GB Free (${diskC.used_percent}%)`;
        const cBar = document.getElementById("diskProgressBar");
        if (cBar) cBar.style.width = `${Math.min(diskC.used_percent, 100)}%`;
      }
      const diskD = data.disks.find(d => d.mountpoint.toUpperCase().includes("D:"));
      if (diskD) {
        const dVal = document.getElementById("diskD_GaugeVal");
        if (dVal) dVal.textContent = `${diskD.free_gb} GB Free (${diskD.used_percent}%)`;
        const dBar = document.getElementById("diskD_ProgressBar");
        if (dBar) dBar.style.width = `${Math.min(diskD.used_percent, 100)}%`;
      }
      const diskList = document.getElementById("diskList");
      if (diskList) {
        diskList.innerHTML = data.disks.map(d => `
          <div class="flex items-center justify-between text-[11px] font-mono bg-slate-950/60 p-1.5 rounded border border-slate-800">
            <span class="text-cyan-300 font-bold">${d.mountpoint}</span>
            <span class="text-slate-400">${d.free_gb} GB Free (${d.used_percent}%)</span>
          </div>
        `).join('');
      }
    }
  } catch (err) {
    // Silent telemetry retry
  }
}

// VS Code Status
async function fetchVSCodeStatus() {
  try {
    const res = await fetch("/api/vscode/status");
    const data = await res.json();
    const el = document.getElementById("vscodeStatusBadge");
    if (el) {
      if (data.vscode_running) {
        el.innerHTML = `<i class="fa-solid fa-code text-blue-400 mr-1"></i> VS Code Active`;
      } else {
        el.innerHTML = `<i class="fa-solid fa-code text-slate-500 mr-1"></i> VS Code Standby`;
      }
    }
  } catch (err) {}
}

// Sandbox Files Explorer
async function fetchSandboxFiles() {
  try {
    const res = await fetch("/api/sandbox/files");
    const data = await res.json();
    const listEl = document.getElementById("sandboxFileList");
    if (!listEl) return;

    if (!data.items || data.items.length === 0) {
      listEl.innerHTML = `<span class="text-slate-500 italic text-[11px]">Belum ada file di sandbox.</span>`;
      return;
    }

    const nonDirItems = data.items.filter(item => !item.is_directory);
    if (!nonDirItems || nonDirItems.length === 0) {
      listEl.innerHTML = `<span class="text-slate-500 italic text-[11px]">Belum ada berkas di outputs.</span>`;
      return;
    }

    listEl.innerHTML = nonDirItems.map(item => {
      const filePath = (item.relative_path || item.name || "").replace(/\\/g, "/");
      const isPdf = filePath.endsWith('.pdf');
      const isDocx = filePath.endsWith('.docx') || filePath.endsWith('.doc');
      const isHtml = filePath.endsWith('.html') || filePath.endsWith('.htm');
      const isImg = filePath.endsWith('.png') || filePath.endsWith('.jpg') || filePath.endsWith('.jpeg') || filePath.endsWith('.webp') || filePath.endsWith('.svg');
      const isData = filePath.endsWith('.txt') || filePath.endsWith('.csv') || filePath.endsWith('.json') || filePath.endsWith('.bib') || filePath.endsWith('.ris');

      let icon = 'fa-file text-emerald-400';
      let tagHtml = '';

      if (filePath.startsWith('documents/') || isPdf || isDocx) {
        icon = isPdf ? 'fa-file-pdf text-rose-400' : 'fa-file-word text-blue-400';
        tagHtml = '<span class="px-1.5 py-0.5 rounded text-[8px] font-mono font-bold bg-rose-950 text-rose-300 border border-rose-800/60">DOCS</span>';
      } else if (filePath.startsWith('web/') || isHtml) {
        icon = 'fa-file-code text-cyan-400';
        tagHtml = '<span class="px-1.5 py-0.5 rounded text-[8px] font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-800/60">WEB</span>';
      } else if (filePath.startsWith('images/') || isImg) {
        icon = 'fa-file-image text-purple-400';
        tagHtml = '<span class="px-1.5 py-0.5 rounded text-[8px] font-mono font-bold bg-purple-950 text-purple-300 border border-purple-800/60">IMAGE</span>';
      } else if (filePath.startsWith('data/') || isData) {
        icon = 'fa-database text-amber-400';
        tagHtml = '<span class="px-1.5 py-0.5 rounded text-[8px] font-mono font-bold bg-amber-950 text-amber-300 border border-amber-800/60">DATA</span>';
      } else if (filePath.startsWith('code/')) {
        icon = 'fa-laptop-code text-emerald-400';
        tagHtml = '<span class="px-1.5 py-0.5 rounded text-[8px] font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-800/60">CODE</span>';
      }

      const displayName = item.relative_path || item.name;

      return `
        <div class="flex items-center justify-between p-2 rounded-lg bg-slate-950/60 hover:bg-slate-900 border border-slate-800 transition">
          <div class="flex items-center space-x-2 truncate cursor-pointer" onclick="${isPdf || isDocx ? `window.open('/api/outputs/preview/${filePath}', '_blank')` : `viewFileContent('${filePath}')`}">
            <i class="fa-solid ${icon} text-xs"></i>
            <span class="text-xs text-slate-200 truncate font-mono">${displayName}</span>
            ${tagHtml}
          </div>
          <div class="flex items-center space-x-1 shrink-0">
            ${isPdf || isDocx || isImg ? `
              <a href="/api/outputs/preview/${filePath}" download="${item.name}" target="_blank" title="Unduh File" class="p-1 rounded text-emerald-400 hover:text-white text-xs">
                <i class="fa-solid fa-download"></i>
              </a>
            ` : ''}
            ${isHtml ? `
              <button onclick="previewFileInFrame('${filePath}')" title="Live Web Preview" class="p-1 rounded text-cyan-400 hover:text-white text-xs">
                <i class="fa-solid fa-play"></i>
              </button>
            ` : ''}
            <button onclick="openInVSCode('${filePath}')" title="Buka di VS Code" class="p-1 rounded text-blue-400 hover:text-white text-xs">
              <i class="fa-solid fa-arrow-up-right-from-square"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {}
}

// View file in Code Inspector
async function viewFileContent(filename) {
  try {
    const res = await fetch(`/api/sandbox/file?path=${encodeURIComponent(filename)}`);
    const data = await res.json();
    if (data.status === "success") {
      if (typeof openCodeModal === "function") {
        openCodeModal(filename, data.content);
      } else {
        const codeBlock = document.getElementById("codeViewerContent");
        if (codeBlock) {
          codeBlock.textContent = data.content;
          if (window.hljs) hljs.highlightElement(codeBlock);
        }
      }
    }
  } catch (err) {
    showToast("Gagal membaca file: " + err.message);
  }
}

// Open Live Preview Frame
function previewFileInFrame(filename) {
  let clean = (filename || "").trim().replace(/\\/g, "/");
  if (clean.startsWith("outputs/")) clean = clean.substring(8);
  else if (clean.startsWith("sandbox/")) clean = clean.substring(8);

  const cleanPath = clean.split("/").map(encodeURIComponent).join("/");
  const url = `/api/outputs/preview/${cleanPath}`;
  if (typeof openPreviewModal === "function") {
    openPreviewModal(url);
    const titleEl = document.getElementById("previewModalTitle");
    if (titleEl) titleEl.textContent = `Live Preview: ${clean}`;
  } else {
    const iframe = document.getElementById("previewFrame");
    if (iframe) iframe.src = url;
  }
}

// Open File directly in VS Code
async function openInVSCode(filename) {
  try {
    const res = await fetch("/api/vscode/open", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filepath: filename })
    });
    const data = await res.json();
    if (data.status === "success") {
      showToast(`File dibuka di VS Code!`);
    } else {
      alert("Error: " + data.error);
    }
  } catch (err) {
    alert("Gagal membuka di VS Code: " + err.message);
  }
}

// Open Outputs Folder in Windows File Explorer
async function openFolderInExplorer() {
  try {
    const res = await fetch("/api/outputs/open-folder", { method: "POST" });
    const data = await res.json();
    if (data.status === "success") {
      showToast("📂 Folder outputs dibuka di File Explorer Windows!");
    }
  } catch (err) {
    showToast("Gagal membuka folder: " + err.message);
  }
}

async function openOutputsFolder() {
  return openFolderInExplorer();
}

async function openSandboxFolder() {
  return openFolderInExplorer();
}

// Serial COM Ports Scan
async function scanSerialPorts() {
  const container = document.getElementById("serialPortList");
  container.innerHTML = `<span class="text-cyan-400 animate-pulse text-[11px]">Scanning USB ports...</span>`;
  try {
    const res = await fetch("/api/iot/scan-serial");
    const data = await res.json();
    if (data.status === "success" && data.ports && data.ports.length > 0) {
      container.innerHTML = data.ports.map(p => `
        <div class="p-1.5 rounded bg-slate-900 border border-slate-800 text-[11px]">
          <span class="font-bold text-cyan-300">${p.port}</span>: ${p.description}
        </div>
      `).join('');
    } else {
      container.innerHTML = `<span class="text-slate-500 text-[11px]">Tidak ada port USB COM terdeteksi.</span>`;
    }
  } catch (err) {
    container.innerHTML = `<span class="text-rose-400 text-[11px]">Error scanning ports.</span>`;
  }
}

// Quick MQTT Publish
async function quickMqtt(topic, payload) {
  try {
    const res = await fetch("/api/iot/mqtt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic, payload })
    });
    const data = await res.json();
    if (data.status === "success") {
      showToast(`MQTT [${topic}] -> ${payload}`);
    }
  } catch (err) {}
}

// Quick Prompt sender
function sendQuickPrompt(promptText) {
  const input = document.getElementById("userInput");
  if (input) input.value = promptText;
  handleChatSubmit();
}

// Reset Conversation
async function resetSession() {
  if (!confirm("Reset seluruh percakapan dan graph?")) return;
  try {
    await fetch("/api/chat/reset", { method: "POST" });
    document.getElementById("chatStream").innerHTML = "";
    if (window.dagRenderer) window.dagRenderer.clearGraph();
    showToast("Sesi berhasil di-reset.");
  } catch (err) {}
}

// Image Upload & Clipboard Paste System with Auto-Compression (drops MBs to ~80KB)
function processAndAttachImageFile(file, toastMsg = null) {
  if (!file || !file.type.startsWith("image/")) return;
  const reader = new FileReader();
  reader.onload = (loadEvt) => {
    const rawDataUrl = loadEvt.target.result;
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const MAX_DIM = 1200;
        let w = img.width;
        let h = img.height;
        if (w > MAX_DIM || h > MAX_DIM) {
          if (w > h) {
            h = Math.round((h * MAX_DIM) / w);
            w = MAX_DIM;
          } else {
            w = Math.round((w * MAX_DIM) / h);
            h = MAX_DIM;
          }
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        // Compress to JPEG with 0.82 quality to prevent megabyte network stalls
        const compressed = canvas.toDataURL("image/jpeg", 0.82);
        attachedImages.push(compressed);
        renderImagePreviews();
        if (toastMsg) showToast(toastMsg);
      } catch (err) {
        attachedImages.push(rawDataUrl);
        renderImagePreviews();
        if (toastMsg) showToast(toastMsg);
      }
    };
    img.onerror = () => {
      attachedImages.push(rawDataUrl);
      renderImagePreviews();
    };
    img.src = rawDataUrl;
  };
  reader.readAsDataURL(file);
}

function processAndAttachDocumentFile(file) {
  showToast(`⏳ Mengekstrak teks dari berkas ${file.name}...`);
  const reader = new FileReader();
  reader.onload = async (loadEvt) => {
    try {
      const res = await fetch("/api/chat/upload-attachment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          content_base64: loadEvt.target.result
        })
      });
      const data = await res.json();
      if (res.ok && data.status === "success") {
        attachedDocuments.push({
          name: data.filename,
          type: file.name.split('.').pop().toLowerCase(),
          extracted_text: data.extracted_text,
          char_count: data.char_count,
          is_cv: data.is_cv,
          detected_fields: data.detected_fields
        });
        renderImagePreviews();
        if (data.is_cv) {
          showToast(`📄 CV/Data diri "${data.detected_fields?.candidate_name || data.filename}" berhasil diekstrak (${data.char_count} huruf)!`);
        } else {
          showToast(`📄 Dokumen "${data.filename}" berhasil dilampirkan (${data.char_count} huruf)!`);
        }
      } else {
        showToast("Gagal memproses dokumen: " + (data.detail || "Error"));
      }
    } catch (err) {
      showToast("Error upload berkas: " + err.message);
    }
  };
  reader.readAsDataURL(file);
}

function handleImageFileSelect(e) {
  const files = e.target.files;
  if (!files || files.length === 0) return;
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    const ext = f.name.split('.').pop().toLowerCase();
    if (f.type.startsWith("image/")) {
      processAndAttachImageFile(f);
    } else if (["pdf", "docx", "doc", "txt", "json", "md", "csv"].includes(ext)) {
      processAndAttachDocumentFile(f);
    } else {
      processAndAttachDocumentFile(f);
    }
  }
  e.target.value = "";
}

function setupImageClipboardAndDragDrop() {
  // Listen for paste event on document and input field
  window.addEventListener("paste", (e) => {
    const items = (e.clipboardData || e.originalEvent?.clipboardData)?.items;
    if (!items) return;

    let hasImage = false;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf("image") !== -1) {
        const file = items[i].getAsFile();
        if (file) {
          hasImage = true;
          processAndAttachImageFile(file, "📷 Screenshot berhasil dikompresi & ditempel!");
        }
      }
    }
    if (hasImage) {
      e.preventDefault();
    }
  });

  // Drag and drop onto chat form
  const dropZone = document.getElementById("chatForm");
  if (dropZone) {
    dropZone.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropZone.classList.add("border-cyan-400");
    });
    dropZone.addEventListener("dragleave", (e) => {
      e.preventDefault();
      dropZone.classList.remove("border-cyan-400");
    });
    dropZone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropZone.classList.remove("border-cyan-400");
      const files = e.dataTransfer?.files;
      if (files) {
        for (let i = 0; i < files.length; i++) {
          const f = files[i];
          const ext = f.name.split('.').pop().toLowerCase();
          if (f.type.startsWith("image/")) {
            processAndAttachImageFile(f, "📷 Foto berhasil dilampirkan!");
          } else {
            processAndAttachDocumentFile(f);
          }
        }
      }
    });
  }
}

function renderImagePreviews() {
  const container = document.getElementById("imagePreviewContainer");
  const badge = document.getElementById("imageCountBadge");
  if (!container) return;

  const totalAttachments = attachedImages.length + attachedDocuments.length;
  if (totalAttachments === 0) {
    container.innerHTML = "";
    container.classList.add("hidden");
    if (badge) badge.classList.add("hidden");
    return;
  }

  container.classList.remove("hidden");
  if (badge) {
    badge.textContent = totalAttachments;
    badge.classList.remove("hidden");
  }

  let html = "";

  // Render images
  html += attachedImages.map((img, idx) => `
    <div class="relative group shrink-0">
      <img src="${img}" class="w-14 h-14 object-cover rounded-xl border border-cyan-500/50 shadow-md bg-slate-900" />
      <button 
        type="button" 
        onclick="removeAttachedImage(${idx})" 
        class="absolute -top-1.5 -right-1.5 w-5 h-5 bg-rose-600 hover:bg-rose-500 text-white rounded-full flex items-center justify-center text-[10px] shadow cursor-pointer"
        title="Hapus foto"
      >
        <i class="fa-solid fa-xmark"></i>
      </button>
    </div>
  `).join("");

  // Render documents (PDF / DOCX / TXT)
  html += attachedDocuments.map((doc, idx) => {
    const isPdf = doc.type === "pdf";
    const isDocx = doc.type === "docx" || doc.type === "doc";
    const icon = isPdf ? "fa-file-pdf text-rose-400" : (isDocx ? "fa-file-word text-blue-400" : "fa-file-lines text-amber-400");
    return `
      <div class="relative group shrink-0 px-2.5 py-1.5 rounded-xl bg-slate-900/95 border border-cyan-500/40 shadow-md flex items-center gap-2 max-w-[200px]">
        <i class="fa-solid ${icon} text-lg shrink-0"></i>
        <div class="overflow-hidden">
          <div class="font-bold text-cyan-200 text-[11px] truncate" title="${doc.name}">${doc.name}</div>
          <div class="text-[9px] text-slate-400 font-mono truncate">${doc.char_count} chars ${doc.is_cv ? '• CV' : ''}</div>
        </div>
        <button 
          type="button" 
          onclick="removeAttachedDocument(${idx})" 
          class="w-4 h-4 bg-rose-600 hover:bg-rose-500 text-white rounded-full flex items-center justify-center text-[9px] ml-1 shrink-0"
          title="Hapus dokumen"
        >
          ✕
        </button>
      </div>
    `;
  }).join("");

  container.innerHTML = html;
}

function removeAttachedImage(idx) {
  attachedImages.splice(idx, 1);
  renderImagePreviews();
}

function removeAttachedDocument(idx) {
  attachedDocuments.splice(idx, 1);
  renderImagePreviews();
}

// Handle User Chat Submit via SSE Stream
async function handleChatSubmit(e) {
  if (e) {
    if (typeof e.preventDefault === 'function') e.preventDefault();
    if (typeof e.stopPropagation === 'function') e.stopPropagation();
  }
  if (isStreaming) return false;

  const input = document.getElementById("userInput");
  const phoneInput = document.getElementById("phoneUserInput");
  const prompt = ((input ? input.value : "") || (phoneInput ? phoneInput.value : "")).trim();
  const imagesToSend = [...attachedImages];
  const documentsToSend = [...attachedDocuments];

  if (!prompt && imagesToSend.length === 0 && documentsToSend.length === 0) return false;

  if (input) input.value = "";
  if (phoneInput) phoneInput.value = "";
  attachedImages = [];
  attachedDocuments = [];
  renderImagePreviews();

  // Auto-maximize chat HUD so user immediately sees live conversation
  const hud = document.getElementById("floatingChatHUD");
  if (hud && hud.classList.contains("collapsed") && typeof maximizeChatHUD === "function") {
    maximizeChatHUD();
  }

  isStreaming = true;
  const sendBtn = document.getElementById("sendBtn");
  if (sendBtn) {
    sendBtn.disabled = true;
    sendBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i>`;
  }

  // Render User Message Card with images and attached documents
  appendUserMessage(prompt, imagesToSend, documentsToSend);

  // Sync with 3D Hologram Core Pipeline
  if (window.hologramCore && typeof window.hologramCore.onUserPromptReceived === "function") {
    try {
      window.hologramCore.onUserPromptReceived(prompt);
    } catch (hErr) {
      console.warn("Hologram prompt sync error:", hErr);
    }
  }

  // Clear or prepare DAG graph
  if (window.dagRenderer) {
    try {
      window.dagRenderer.clearGraph();
    } catch (dErr) {}
  }

  // Create Assistant Streaming Message Card
  const assistantCard = createAssistantCard();
  const streamContainer = document.getElementById("chatStream");
  if (streamContainer) {
    streamContainer.appendChild(assistantCard);
    streamContainer.scrollTo({ top: streamContainer.scrollHeight, behavior: "smooth" });
  }

  const modelSelect = document.getElementById("routerModelSelect");
  let chosenModel = modelSelect ? modelSelect.value : null;
  if (!chosenModel || chosenModel === "auto-gemini") {
    chosenModel = "ag/gemini-3.8-flash-low";
  }

  try {
    const response = await fetch("/api/chat/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, images: imagesToSend, files: documentsToSend, model: chosenModel })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${await response.text()}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n\n");
      buffer = lines.pop(); // keep remainder

      for (const block of lines) {
        if (block.startsWith("data: ")) {
          try {
            const eventData = JSON.parse(block.replace("data: ", "").trim());
            handleServerEvent(eventData, assistantCard);
          } catch (pErr) {
            console.error("Parse event error:", pErr);
          }
        }
      }
    }
  } catch (err) {
    appendErrorCard(err.message);
  } finally {
    isStreaming = false;
    document.getElementById("sendBtn").disabled = false;
    document.getElementById("sendBtn").innerHTML = `<span>Kirim</span><i class="fa-solid fa-paper-plane text-xs"></i>`;
    fetchSandboxFiles();
  }
}

function getEmployeeForTool(toolName) {
  const t = (toolName || "").toLowerCase();
  if (t.includes("bejo") || t.includes("executive")) {
    return {
      name: "Bos Bejo",
      dept: "Executive Suite & General Management",
      floor: "Lantai 3",
      icon: "👔",
      badgeClass: "bg-cyan-950/80 text-cyan-300 border border-cyan-700/60",
      avatarBg: "bg-cyan-600",
      statusText: "Sedang Melakukan Audit Mutu Eksekutif (Lantai 3)",
      colleagueGreeting: "Lapor Yang Mulia Abah Kiki! Seluruh pekerjaan tim sedang saya periksa kelengkapan, mutu, dan zero-watermark sebelum saya sampaikan."
    };
  } else if (t.includes("wa") || t.includes("whatsapp") || t.includes("tele") || t.includes("telegram") || t.includes("email") || t.includes("dispatch") || t.includes("job") || t.includes("application") || t.includes("lamaran") || t.includes("karis")) {
    return {
      name: "Karis",
      dept: "Gudang Logistik & Omni Dispatcher",
      floor: "Lantai B (Gudang)",
      icon: "📨",
      badgeClass: "bg-blue-950/80 text-blue-300 border border-blue-700/60",
      avatarBg: "bg-blue-600",
      statusText: "Sedang Menyiapkan & Mengirim Berkas",
      colleagueGreeting: "Halo Bos Bejo & Abah Kiki! Berkas logistik siap saya proses di gudang Lantai B untuk dikirimkan ke target."
    };
  } else if (t.includes("bug") || t.includes("hunter") || t.includes("scan_code") || t.includes("flaw") || t.includes("cve") || t.includes("threat")) {
    return {
      name: "Hunter",
      dept: "Divisi Bug Hunter & Threat Intelligence",
      floor: "Lantai 2",
      icon: "🐞",
      badgeClass: "bg-red-950/80 text-red-300 border border-red-700/60",
      avatarBg: "bg-red-600",
      statusText: "Sedang Memburu Bug & CVE Threat Intel (Semgrep/TruffleHog)",
      colleagueGreeting: "Siap Bos Bejo! Kode program dan CVE feed langsung saya teliti baris per baris untuk memburu bug dan celah keamanan."
    };
  } else if (t.includes("architecture") || t.includes("build") || t.includes("check_code")) {
    return {
      name: "Arka",
      dept: "Divisi Software Architect & Build",
      floor: "Lantai 2",
      icon: "🏗️",
      badgeClass: "bg-amber-950/80 text-amber-300 border border-amber-700/60",
      avatarBg: "bg-amber-600",
      statusText: "Sedang Memeriksa Arsitektur & Build",
      colleagueGreeting: "Siap Bos Bejo! Struktur arsitektur modular software dan uji build kompilasi segera saya validasi."
    };
  } else if (t.includes("pdf") || t.includes("docx") || t.includes("document") || t.includes("bundle") || t.includes("summarize")) {
    return {
      name: "Docu",
      dept: "Divisi Rangkuman Dokumen PDF & Word",
      floor: "Lantai 2",
      icon: "📄",
      badgeClass: "bg-indigo-950/80 text-indigo-300 border border-indigo-700/60",
      avatarBg: "bg-indigo-600",
      statusText: "Sedang Menyusun Dokumen PDF & Word",
      colleagueGreeting: "Siap Bos Bejo! Rangkuman laporan resmi langsung saya tata rapi ke format dokumen PDF & Word tanpa watermark."
    };
  } else if (t.includes("browser") || t.includes("preview") || t.includes("html") || t.includes("photo") || t.includes("chart") || t.includes("media")) {
    return {
      name: "Krea",
      dept: "Divisi Desain UI & Web Builder",
      floor: "Lantai 2",
      icon: "🎨",
      badgeClass: "bg-rose-950/80 text-rose-300 border border-rose-700/60",
      avatarBg: "bg-rose-600",
      statusText: "Sedang Merancang Visual & Web Preview",
      colleagueGreeting: "Siap Bos Bejo! Tampilan grafis modern, chart visual, dan live preview web sedang saya rancang interaktif."
    };
  } else if (t.includes("write") || t.includes("edit") || t.includes("terminal") || t.includes("python") || t.includes("code") || t.includes("vscode")) {
    return {
      name: "Nexus",
      dept: "Divisi Senior Dev & Coding God",
      floor: "Lantai 2",
      icon: "💻",
      badgeClass: "bg-purple-950/80 text-purple-300 border border-purple-700/60",
      avatarBg: "bg-purple-600",
      statusText: "Sedang Eksekusi Kode / Terminal (Lantai 2)",
      colleagueGreeting: "Siap Bos Bejo! Skill Dewa Coding aktif penuh, file kode langsung saya buat, eksekusi dan buka di VS Code."
    };
  } else if (t.includes("validate") || t.includes("security") || t.includes("safety") || t.includes("audit_data")) {
    return {
      name: "Vera",
      dept: "Penyaring Data & Chief Security",
      floor: "Lantai 1",
      icon: "🛡️",
      badgeClass: "bg-orange-950/80 text-orange-300 border border-orange-700/60",
      avatarBg: "bg-orange-600",
      statusText: "Sedang Menyaring Data & Validasi Keamanan (Lantai 1)",
      colleagueGreeting: "Siap Bos Bejo! Penyaringan keamanan dan keabsahan domain resmi langsung saya periksa agar 100% bebas hoax."
    };
  } else if (t.includes("search") || t.includes("fetch") || t.includes("rest_api") || t.includes("web") || t.includes("download")) {
    return {
      name: "Aria",
      dept: "Pusat Pencarian Data & Riset Web",
      floor: "Lantai 1",
      icon: "🔍",
      badgeClass: "bg-sky-950/80 text-sky-300 border border-sky-700/60",
      avatarBg: "bg-sky-600",
      statusText: "Sedang Mencari Data & Riset Web (Lantai 1)",
      colleagueGreeting: "Siap Bos Bejo! Data internet dan portal online resmi langsung saya jelajahi secara mendalam."
    };
  } else {
    return {
      name: "Ledger",
      dept: "Divisi QA & Hardware Telemetry",
      floor: "Lantai 1",
      icon: "⚙️",
      badgeClass: "bg-emerald-950/80 text-emerald-300 border border-emerald-700/60",
      avatarBg: "bg-emerald-600",
      statusText: "Sedang Audit Laptop & IoT (Lantai 1)",
      colleagueGreeting: "Siap Bos Bejo! Telemetri beban CPU/RAM dan status perangkat keras laptop sedang saya pantau presisi."
    };
  }
}

function formatHumanToolAction(toolName, args) {
  const t = (toolName || "").toLowerCase();
  let actionTitle = "Instruksi Kerja Karyawan";
  let icon = "fa-briefcase";
  let humanDesc = "";

  if (t === "bejo_executive_audit") {
    actionTitle = "Audit Eksekutif Mutu Hasil Kerja (Bos Bejo)";
    icon = "fa-clipboard-check";
    humanDesc = `Bos Bejo memverifikasi kelengkapan berkas di folder outputs, memeriksa zero-bug, eliminasi placeholder, dan memastikan kepatuhan 100% bebas watermark sebelum presentasi ke Abah Kiki.`;
  } else if (t === "search_cve_and_threat_intel") {
    actionTitle = "Pencarian CVE & Threat Intelligence (Hunter)";
    icon = "fa-shield-halved";
    humanDesc = `Memindai database kerentanan NVD NIST, MITRE CVE, dan feed Telegram threat intelligence untuk: <strong class="text-rose-400 font-mono">"${args?.query || ''}"</strong>.`;
  } else if (t === "send_whatsapp_message") {
    actionTitle = "Pengiriman Pesan WhatsApp (wa.me)";
    icon = "fa-brands fa-whatsapp";
    humanDesc = `Menyiapkan pengiriman pesan WhatsApp ke nomor: <strong class="text-emerald-300 font-mono">${args?.phone_number || ''}</strong>.`;
  } else if (t === "send_telegram_message") {
    actionTitle = "Pengiriman Pesan Telegram (t.me)";
    icon = "fa-brands fa-telegram";
    humanDesc = `Menyiapkan pengiriman pesan Telegram ke target: <strong class="text-sky-300 font-mono">@${args?.target_chat_or_username || ''}</strong>.`;
  } else if (t === "send_email_message" || t === "omni_dispatch_message") {
    actionTitle = "Pengiriman Pesan Omni Dispatcher (Email/WA/Tele)";
    icon = "fa-paper-plane";
    humanDesc = `Mengirimkan pesan/berkas ke target: <strong class="text-blue-300 font-mono">${args?.recipient || args?.recipient_email || ''}</strong> via saluran ${args?.channel || 'resmi'}.`;
  } else if (t === "prepare_job_application") {
    actionTitle = "Penyusunan Paket Lamaran Kerja & CV ATS";
    icon = "fa-file-signature";
    humanDesc = `Menyusun Surat Lamaran (Cover Letter) dan CV ATS-friendly untuk posisi <strong class="text-amber-200">"${args?.position || ''}"</strong> di <strong class="text-cyan-300">"${args?.recipient_company || ''}"</strong> (format PDF & DOCX tanpa watermark).`;
  } else if (t === "research_and_extract_job_vacancies") {
    actionTitle = "Riset Peluang Lowongan Kerja & Kontak HRD";
    icon = "fa-briefcase";
    humanDesc = `Mencari lowongan kerja aktif untuk posisi: <strong class="text-cyan-300 font-mono">"${args?.position || ''}"</strong> di <strong class="text-amber-200">"${args?.location || ''}"</strong>, memvalidasi keamanan domain, dan mengekstrak kontak HRD.`;
  } else if (t === "send_job_application_email") {
    actionTitle = "Pengiriman Email Lamaran Kerja Resmi";
    icon = "fa-paper-plane";
    humanDesc = `Mengirimkan email lamaran kerja resmi ke HRD: <span class="font-mono text-cyan-300">${args?.recipient_email || ''}</span> (${args?.company_name || ''} - ${args?.position || ''}) lengkap dengan lampiran berkas.`;
  } else if (t === "compose_contextual_message") {
    actionTitle = "Penyusunan Pesan / Email Kontekstual (Karis)";
    icon = "fa-envelope-open-text";
    humanDesc = `Menyusun draf pesan untuk tujuan: <strong class="text-amber-300 font-mono">"${args?.purpose || ''}"</strong> kepada <strong class="text-cyan-300 font-mono">"${args?.recipient || ''}"</strong> (subjek: "${args?.subject || ''}").`;
  } else if (t === "approve_and_send_pending_application") {
    actionTitle = "Eksekusi Persetujuan & Pengiriman Lamaran (Karis)";
    icon = "fa-paper-plane";
    humanDesc = `Mengeksekusi persetujuan Abah Kiki: mengirimkan paket berkas lamaran lengkap (Surat Lamaran PDF/DOCX & CV ATS) ke email HRD resmi.`;
  } else if (t === "scan_code_bugs") {
    actionTitle = "Audit Kode, Berburu Bug & Celah Keamanan";
    icon = "fa-bug";
    humanDesc = `Memindai potensi bug, syntax error, memory leak, dan celah keamanan pada: <strong class="text-rose-400 font-mono">${args?.filepath || ''}</strong>.`;
  } else if (t === "check_code_architecture") {
    actionTitle = "Pemeriksaan Arsitektur Software & Uji Build";
    icon = "fa-cubes";
    humanDesc = `Menganalisis arsitektur modular, kelengkapan dependensi, dan menguji kompilasi build pada: <strong class="text-amber-300 font-mono">${args?.filepath || ''}</strong>.`;
  } else if (t === "search_web") {
    actionTitle = "Pencarian Data & Riset Web Online";
    icon = "fa-magnifying-glass";
    humanDesc = `Mencari informasi di web internet mengenai: <strong class="text-amber-200">"${args?.query || ''}"</strong>`;
  } else if (t === "fetch_web_page") {
    actionTitle = "Menganalisis & Mengekstrak Halaman Web";
    icon = "fa-globe";
    humanDesc = `Membaca artikel dan data resmi dari: <a href="${args?.url || '#'}" target="_blank" class="text-cyan-300 underline font-mono text-[11px] break-all">${args?.url || ''}</a>`;
  } else if (t === "validate_data_security") {
    actionTitle = "Penyaringan Data & Audit Keaslian Sumber (Anti-Hoax)";
    icon = "fa-shield-halved";
    humanDesc = `Menyaring data, memverifikasi legalitas domain pemerintah resmi, dan memeriksa ketiadaan watermark untuk: <strong class="text-orange-300">"${args?.target || ''}"</strong>`;
  } else if (t === "create_pdf_document") {
    actionTitle = "Penerbitan Dokumen Resmi (Format PDF)";
    icon = "fa-file-pdf";
    humanDesc = `Menata dan merangkum laporan resmi ke file PDF: <strong class="text-indigo-300">"${args?.title || ''}"</strong>`;
  } else if (t === "create_docx_document") {
    actionTitle = "Penerbitan Dokumen Microsoft Word (Format DOCX)";
    icon = "fa-file-word";
    humanDesc = `Menata dan merangkum laporan resmi ke file Word (DOCX): <strong class="text-blue-300">"${args?.title || ''}"</strong>`;
  } else if (t === "export_document_bundle") {
    actionTitle = "Penerbitan Paket Dokumen Lengkap (PDF & DOCX)";
    icon = "fa-file-zipper";
    humanDesc = `Menerbitkan paket dokumen laporan resmi utuh (format PDF dan Word): <strong class="text-indigo-300">"${args?.title || ''}"</strong>`;
  } else if (t === "write_file") {
    actionTitle = "Penyusunan & Penyimpanan Berkas Komputer";
    icon = "fa-file-pen";
    humanDesc = `Menyimpan berkas di komputer: <span class="font-mono text-cyan-300">${args?.filepath || ''}</span>`;
  } else if (t === "open_file_in_vscode") {
    actionTitle = "Membuka Berkas Langsung di Editor VS Code";
    icon = "fa-code";
    humanDesc = `Membuka file di editor VS Code agar dapat dilihat & diedit langsung oleh Abah Kiki: <strong class="text-blue-400 font-mono">${args?.filepath || ''}</strong>`;
  } else if (t === "get_system_metrics") {
    actionTitle = "Pemeriksaan Telemetri & Beban Kerja Laptop";
    icon = "fa-gauge";
    humanDesc = "Membaca kondisi nyata CPU, RAM, kapasitas penyimpanan Disk C:/D:, dan persentase baterai laptop.";
  } else if (t === "execute_terminal_command") {
    actionTitle = "Eksekusi Perintah Terminal PowerShell";
    icon = "fa-terminal";
    humanDesc = `Menjalankan perintah terminal: <code class="text-amber-300 font-mono px-1 py-0.5 rounded bg-slate-900">${args?.command || ''}</code>`;
  } else if (t === "execute_python_code") {
    actionTitle = "Eksekusi Script Python Sandbox";
    icon = "fa-code";
    humanDesc = "Menjalankan script Python mandiri untuk pemrosesan data atau simulasi.";
  } else {
    actionTitle = `Aktivitas Divisi: ${toolName}`;
    icon = "fa-gear";
    humanDesc = `Memproses tugas dengan parameter yang ditentukan.`;
  }

  return { actionTitle, icon, humanDesc };
}

function formatHumanToolResult(toolName, outputText) {
  if (!outputText) return "";
  const t = (toolName || "").toLowerCase();

  try {
    const data = JSON.parse(outputText);

    // 1. Dokumen PDF / DOCX
    if (data.download_url || (data.pdf && data.pdf.download_url)) {
      const pdfUrl = data.pdf?.download_url || (data.format === "PDF" ? data.download_url : null);
      const docxUrl = data.docx?.download_url || (data.format === "DOCX" ? data.download_url : null);
      const filename = data.filename || data.pdf?.filename || data.docx?.filename || "dokumen";

      return `
        <div class="mt-2 p-2.5 rounded-xl bg-gradient-to-r from-indigo-950/60 to-slate-900 border border-indigo-500/40 space-y-2">
          <div class="flex items-center gap-2 text-indigo-300 font-bold text-xs">
            <i class="fa-solid fa-circle-check text-emerald-400"></i>
            <span>Dokumen Berhasil Diterbitkan Bersih (Tanpa Watermark)!</span>
          </div>
          <div class="p-1.5 rounded bg-slate-950/90 text-[10px] font-mono text-cyan-300 break-all border border-slate-800 flex items-center justify-between">
            <span>📁 Lokasi di Laptop: D:\\super agent\\sandbox\\${filename}</span>
            <button onclick="openFolderInExplorer()" class="text-amber-400 hover:text-amber-300 ml-2 shrink-0 font-bold underline cursor-pointer">Buka Folder</button>
          </div>
          <p class="text-[11px] text-slate-300">${data.message || 'Dokumen telah selesai disusun dan disimpan di sandbox.'}</p>
          <div class="flex flex-wrap items-center gap-2 pt-1">
            ${pdfUrl ? `
              <a href="${pdfUrl}" target="_blank" download="${filename}" class="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold shadow flex items-center gap-1.5 transition">
                <i class="fa-solid fa-file-pdf"></i>
                <span>Unduh PDF</span>
              </a>
            ` : ''}
            ${docxUrl ? `
              <a href="${docxUrl}" target="_blank" download="${filename}" class="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold shadow flex items-center gap-1.5 transition">
                <i class="fa-solid fa-file-word"></i>
                <span>Unduh Word (DOCX)</span>
              </a>
            ` : ''}
            <button onclick="openInVSCode('${filename}')" class="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 text-[11px] flex items-center gap-1.5 transition">
              <i class="fa-solid fa-code"></i>
              <span>Buka di VS Code</span>
            </button>
            <button onclick="openFolderInExplorer()" class="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 text-[11px] flex items-center gap-1.5 transition">
              <i class="fa-solid fa-folder-open"></i>
              <span>Buka Folder Laptop</span>
            </button>
          </div>
        </div>
      `;
    }

    // 2. Audit Security & Validasi Data (Vera)
    if (data.safety_score !== undefined || data.human_summary) {
      const isSafe = data.is_valid && data.safety_score >= 70;
      return `
        <div class="mt-2 p-2.5 rounded-xl bg-gradient-to-r ${isSafe ? 'from-emerald-950/50 to-slate-900 border-emerald-500/40' : 'from-rose-950/50 to-slate-900 border-rose-500/40'} border space-y-1.5">
          <div class="flex items-center justify-between">
            <span class="font-bold text-xs ${isSafe ? 'text-emerald-300' : 'text-rose-300'} flex items-center gap-1.5">
              <i class="fa-solid ${isSafe ? 'fa-shield-check' : 'fa-triangle-exclamation'}"></i>
              <span>Status Keabsahan: ${data.risk_level || 'Terverifikasi'}</span>
            </span>
            <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold ${isSafe ? 'bg-emerald-900/80 text-emerald-300' : 'bg-rose-900/80 text-rose-300'}">
              Skor Keamanan: ${data.safety_score}/100
            </span>
          </div>
          <div class="text-[11px] text-slate-200 leading-relaxed whitespace-pre-wrap">${data.human_summary || data.message || ''}</div>
        </div>
      `;
    }

    // 3. Write File (Nexus / Krea - Website, Script, Code)
    if (t === "write_file" && data.status === "success") {
      const isHtml = data.filename?.endsWith('.html');
      return `
        <div class="mt-2 p-2.5 rounded-xl bg-slate-900/90 border border-emerald-500/30 space-y-2">
          <div class="flex items-center gap-2 text-emerald-300 font-bold text-xs">
            <i class="fa-solid fa-circle-check text-emerald-400"></i>
            <span>Berkas Berhasil Dibuat & Disimpan di Komputer!</span>
          </div>
          <div class="p-1.5 rounded bg-slate-950 text-[10px] font-mono text-cyan-300 break-all border border-slate-800 flex items-center justify-between">
            <span>📁 Lokasi: ${data.filepath || 'D:\\super agent\\sandbox\\' + data.filename}</span>
            <button onclick="openFolderInExplorer()" class="text-amber-400 hover:text-amber-300 ml-2 shrink-0 font-bold underline cursor-pointer">Buka Folder</button>
          </div>
          <div class="flex flex-wrap items-center gap-2 pt-0.5">
            ${isHtml ? `
              <button onclick="previewFileInFrame('${data.filename}')" class="px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-bold shadow flex items-center gap-1.5 transition">
                <i class="fa-solid fa-play"></i> Live Preview Web
              </button>
            ` : ''}
            <button onclick="openInVSCode('${data.filename}')" class="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold shadow flex items-center gap-1.5 transition">
              <i class="fa-solid fa-code"></i> Buka di VS Code
            </button>
            <button onclick="openFolderInExplorer()" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 text-[11px] flex items-center gap-1.5 transition">
              <i class="fa-solid fa-folder-open"></i> Buka Folder
            </button>
          </div>
        </div>
      `;
    }

    // 4. Photo & Media Studio (Krea)
    if ((t === "edit_photo_media" || t === "create_chart_visualization") && data.status === "success") {
      return `
        <div class="mt-2 p-2.5 rounded-xl bg-slate-900/90 border border-rose-500/30 space-y-2">
          <div class="flex items-center gap-2 text-rose-300 font-bold text-xs">
            <i class="fa-solid fa-image text-rose-400"></i>
            <span>Visualisasi / Gambar Bersih Tanpa Watermark!</span>
          </div>
          <div class="p-1.5 rounded bg-slate-950 text-[10px] font-mono text-cyan-300 break-all border border-slate-800 flex items-center justify-between">
            <span>📁 Lokasi: ${data.filepath || 'D:\\super agent\\sandbox\\' + data.filename}</span>
            <button onclick="openFolderInExplorer()" class="text-amber-400 hover:text-amber-300 ml-2 shrink-0 font-bold underline cursor-pointer">Buka Folder</button>
          </div>
          <div class="flex flex-wrap items-center gap-2 pt-0.5">
            <a href="${data.download_url}" target="_blank" download="${data.filename}" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shadow flex items-center gap-1.5 transition">
              <i class="fa-solid fa-download"></i> Unduh Gambar
            </a>
            <button onclick="openInVSCode('${data.filename}')" class="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold shadow flex items-center gap-1.5 transition">
              <i class="fa-solid fa-code"></i> Buka di VS Code
            </button>
            <button onclick="openFolderInExplorer()" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 text-[11px] flex items-center gap-1.5 transition">
              <i class="fa-solid fa-folder-open"></i> Buka Folder
            </button>
          </div>
        </div>
      `;
    }

    // 5. VS Code Open File
    if (t === "open_file_in_vscode" && data.status === "success") {
      return `
        <div class="mt-1.5 p-2 rounded-lg bg-blue-950/40 border border-blue-500/30 text-[11px] text-blue-200 flex items-center gap-2">
          <i class="fa-solid fa-circle-check text-blue-400"></i>
          <span>Berkas berhasil dibuka di editor VS Code: <strong>${data.filepath || ''}</strong></span>
        </div>
      `;
    }

    // 5.5 Job Vacancies Researcher (Aria & Vera)
    if (t === "research_and_extract_job_vacancies" && data.vacancies) {
      return `
        <div class="mt-2 p-2.5 rounded-xl bg-gradient-to-r from-sky-950/70 to-slate-900 border border-sky-500/40 space-y-2.5">
          <div class="flex items-center justify-between">
            <span class="font-bold text-xs text-sky-300 flex items-center gap-1.5">
              <i class="fa-solid fa-briefcase text-amber-400"></i>
              <span>Daftar Lowongan Kerja Tervalidasi (${data.position || ''})</span>
            </span>
            <span class="text-[9px] font-mono px-2 py-0.5 rounded bg-sky-900/60 text-sky-200 border border-sky-700/50">
              ${data.leads_count || 0} Lowongan Ditemukan
            </span>
          </div>
          <div class="space-y-2">
            ${(data.vacancies || []).map((v) => `
              <div class="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5 hover:border-cyan-500/40 transition">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <div class="font-bold text-white text-xs">${v.company_name}</div>
                    <div class="text-[10px] text-cyan-300 font-mono">${v.job_title} • ${v.location}</div>
                  </div>
                  <span class="text-[9px] font-mono px-1.5 py-0.2 rounded ${v.is_verified_safe ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-amber-950 text-amber-300 border border-amber-800'}">
                    ${v.is_verified_safe ? '✓ Terverifikasi' : '⚠️ Periksa'}
                  </span>
                </div>
                <div class="text-[10px] text-slate-300 leading-relaxed">${v.summary}</div>
                <div class="pt-1 border-t border-slate-900 flex items-center justify-between text-[10px]">
                  <span class="font-mono text-amber-300 truncate max-w-[200px]" title="${v.hr_email}">✉️ HRD: ${v.hr_email}</span>
                  <button onclick="sendQuickPrompt('Karis, siapkan paket surat lamaran dan CV ATS resmi untuk ${v.company_name.replace(/'/g, '')} posisi ${v.job_title.replace(/'/g, '')} ke email ${v.hr_email}, lalu minta persetujuan saya sebelum dikirim!')" class="px-2 py-0.5 rounded bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-[10px] font-bold shadow flex items-center gap-1 transition cursor-pointer">
                    <i class="fa-solid fa-file-signature text-[9px]"></i> Susun Lamaran
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    // 6. Job Application & Career Dispatcher (Karis)
    if ((t === "prepare_job_application" || t === "send_job_application_email") && data.status) {
      const pdfUrl = data.pdf_download || (data.pdf_filename ? `/api/sandbox/preview/${data.pdf_filename}` : null);
      const docxUrl = data.docx_download || (data.docx_filename ? `/api/sandbox/preview/${data.docx_filename}` : null);
      const isSent = data.smtp_sent === true;

      return `
        <div class="mt-2 p-2.5 rounded-xl bg-gradient-to-r from-blue-950/70 to-slate-900 border border-blue-500/40 space-y-2">
          <div class="flex items-center justify-between">
            <span class="font-bold text-xs ${isSent ? 'text-emerald-300' : 'text-blue-300'} flex items-center gap-1.5">
              <i class="fa-solid ${isSent ? 'fa-circle-check text-emerald-400' : 'fa-envelope-circle-check text-blue-400'}"></i>
              <span>${isSent ? 'Email Lamaran Berhasil Terkirim ke HRD!' : 'Paket Berkas Lamaran Siap Dispatched!'}</span>
            </span>
            <span class="text-[9px] font-mono px-2 py-0.5 rounded bg-blue-900/60 text-blue-300 border border-blue-700/50">
              ${data.company || data.recipient || 'HRD'}
            </span>
          </div>
          <div class="p-1.5 rounded bg-slate-950 text-[10px] font-mono text-cyan-300 break-all border border-slate-800 flex items-center justify-between">
            <span>📁 Lokasi Berkas: D:\\super agent\\sandbox\\${data.pdf_filename || data.docx_filename || 'applications'}</span>
            <button onclick="openFolderInExplorer()" class="text-amber-400 hover:text-amber-300 ml-2 shrink-0 font-bold underline cursor-pointer">Buka Folder</button>
          </div>
          <p class="text-[11px] text-slate-200 leading-relaxed">${data.message || ''}</p>
          <div class="flex flex-wrap items-center gap-2 pt-1">
            ${pdfUrl ? `
              <a href="${pdfUrl}" target="_blank" download="${data.pdf_filename}" class="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold shadow flex items-center gap-1.5 transition">
                <i class="fa-solid fa-file-pdf"></i> Unduh Surat (PDF)
              </a>
            ` : ''}
            ${docxUrl ? `
              <a href="${docxUrl}" target="_blank" download="${data.docx_filename}" class="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold shadow flex items-center gap-1.5 transition">
                <i class="fa-solid fa-file-word"></i> Unduh Word (DOCX)
              </a>
            ` : ''}
            <button onclick="openFolderInExplorer()" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 text-[11px] flex items-center gap-1.5 transition">
              <i class="fa-solid fa-folder-open"></i> Buka Folder Laptop
            </button>
          </div>
          ${data.approval_required ? `
            <div class="mt-2.5 pt-2 border-t border-blue-800/60 flex flex-wrap items-center justify-between gap-2">
              <span class="approval-status-badge text-[10px] text-amber-300 font-bold font-mono flex items-center gap-1">
                <i class="fa-solid fa-shield-halved text-amber-400"></i> Menunggu Persetujuan Kirim
              </span>
              <div class="flex items-center gap-2">
                <button onclick="approveAndSendApplicationNow(this)" class="px-3 py-1 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-[11px] font-bold shadow flex items-center gap-1.5 transition cursor-pointer">
                  <i class="fa-solid fa-paper-plane"></i>
                  <span>Setujui & Kirim Sekarang</span>
                </button>
                <button onclick="sendQuickPrompt('Karis, saya ingin merevisi surat lamaran ini.')" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] border border-slate-700 transition">
                  Minta Revisi
                </button>
              </div>
            </div>
          ` : ''}
        </div>
      `;
    }

    // 6.2 Contextual Message Composer (Karis)
    if (t === "compose_contextual_message" && data.status) {
      return `
        <div class="mt-2 p-2.5 rounded-xl bg-gradient-to-r from-slate-900 to-indigo-950/60 border border-indigo-500/40 space-y-2">
          <div class="flex items-center justify-between">
            <span class="font-bold text-xs text-indigo-300 flex items-center gap-1.5">
              <i class="fa-solid fa-envelope-open-text text-amber-400"></i>
              <span>Draf Pesan Kontekstual (${data.purpose || 'Resmi'})</span>
            </span>
            <span class="text-[9px] font-mono px-2 py-0.5 rounded bg-indigo-900/60 text-indigo-200 border border-indigo-700/50">
              Saluran: ${data.channel?.toUpperCase() || 'EMAIL'}
            </span>
          </div>
          <div class="p-1.5 rounded bg-slate-950 text-[10px] font-mono text-cyan-300 border border-slate-800 space-y-0.5">
            <div><strong>Tujuan:</strong> ${data.recipient}</div>
            <div><strong>Subjek:</strong> ${data.subject}</div>
          </div>
          <p class="text-[11px] text-slate-200 leading-relaxed bg-slate-950/80 p-2 rounded-lg border border-slate-800 whitespace-pre-wrap">${data.body_preview || ''}</p>
          ${data.attachments && data.attachments.length > 0 ? `
            <div class="text-[10px] text-slate-400 font-mono">
              📎 Lampiran: ${data.attachments.join(', ')}
            </div>
          ` : ''}
          <div class="mt-2.5 pt-2 border-t border-indigo-800/60 flex flex-wrap items-center justify-between gap-2">
            <span class="approval-status-badge text-[10px] text-amber-300 font-bold font-mono flex items-center gap-1">
              <i class="fa-solid fa-shield-halved text-amber-400"></i> Menunggu Persetujuan Kirim
            </span>
            <div class="flex items-center gap-2">
              <button onclick="approveAndSendApplicationNow(this)" class="px-3 py-1 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-[11px] font-bold shadow flex items-center gap-1.5 transition cursor-pointer">
                <i class="fa-solid fa-paper-plane"></i>
                <span>Setujui & Kirim Sekarang</span>
              </button>
              <button onclick="sendQuickPrompt('Karis, saya ingin merevisi pesan ini.')" class="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] border border-slate-700 transition">
                Minta Revisi
              </button>
            </div>
          </div>
        </div>
      `;
    }

    // 6.5 Execution Approval Dispatcher (Karis)
    if (t === "approve_and_send_pending_application" && data.status) {
      return `
        <div class="mt-2 p-2.5 rounded-xl bg-gradient-to-r from-emerald-950/80 to-slate-900 border border-emerald-500/50 space-y-2">
          <div class="flex items-center justify-between">
            <span class="font-bold text-xs text-emerald-300 flex items-center gap-1.5">
              <i class="fa-solid fa-circle-check text-emerald-400"></i>
              <span>Persetujuan Diterima & Berkas Sukses Terkirim!</span>
            </span>
            <span class="text-[9px] font-mono px-2 py-0.5 rounded bg-emerald-900/60 text-emerald-300 border border-emerald-700/50">
              ${data.company || 'HRD'}
            </span>
          </div>
          <p class="text-[11px] text-slate-200 leading-relaxed">${data.message || ''}</p>
          <div class="p-1.5 rounded bg-slate-950 text-[10px] font-mono text-cyan-300 border border-slate-800 flex items-center justify-between">
            <span>✉️ Tujuan: ${data.recipient_email} (${data.method === 'gmail_api' ? 'Gmail API Resmi' : 'SMTP'})</span>
            <span class="text-emerald-400 font-bold">✓ Terkirim</span>
          </div>
        </div>
      `;
    }

    // 7. WhatsApp Dispatcher (Karis)
    if (t === "send_whatsapp_message" && data.whatsapp_url) {
      return `
        <div class="mt-2 p-2.5 rounded-xl bg-gradient-to-r from-emerald-950/70 to-slate-900 border border-emerald-500/40 space-y-2">
          <div class="flex items-center justify-between">
            <span class="font-bold text-xs text-emerald-300 flex items-center gap-1.5">
              <i class="fa-brands fa-whatsapp text-emerald-400 text-sm"></i>
              <span>Pesan WhatsApp Siap Dikirim!</span>
            </span>
            <span class="text-[10px] font-mono text-emerald-200 bg-emerald-900/60 px-2 py-0.5 rounded border border-emerald-700/50">
              ${data.recipient_phone}
            </span>
          </div>
          <p class="text-[11px] text-slate-200 leading-relaxed bg-slate-950/80 p-2 rounded-lg border border-slate-800">${data.message_preview || ''}</p>
          <div class="flex items-center gap-2 pt-0.5">
            <a href="${data.whatsapp_url}" target="_blank" class="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shadow flex items-center gap-1.5 transition">
              <i class="fa-brands fa-whatsapp"></i>
              <span>Kirim Sekarang via WhatsApp</span>
            </a>
          </div>
        </div>
      `;
    }

    // 8. Telegram Dispatcher (Karis)
    if (t === "send_telegram_message" && data.telegram_url) {
      return `
        <div class="mt-2 p-2.5 rounded-xl bg-gradient-to-r from-sky-950/70 to-slate-900 border border-sky-500/40 space-y-2">
          <div class="flex items-center justify-between">
            <span class="font-bold text-xs text-sky-300 flex items-center gap-1.5">
              <i class="fa-brands fa-telegram text-sky-400 text-sm"></i>
              <span>Pesan Telegram Siap Dikirim!</span>
            </span>
            <span class="text-[10px] font-mono text-sky-200 bg-sky-900/60 px-2 py-0.5 rounded border border-sky-700/50">
              @${data.target}
            </span>
          </div>
          <p class="text-[11px] text-slate-200 leading-relaxed bg-slate-950/80 p-2 rounded-lg border border-slate-800">${data.message_preview || ''}</p>
          <div class="flex items-center gap-2 pt-0.5">
            <a href="${data.telegram_url}" target="_blank" class="px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold shadow flex items-center gap-1.5 transition">
              <i class="fa-brands fa-telegram"></i>
              <span>Buka di Telegram</span>
            </a>
          </div>
        </div>
      `;
    }

    // 9. Bug Hunter & Code Auditor (Hunter)
    if (t === "scan_code_bugs" && data.health_score) {
      const isClean = data.is_healthy;
      return `
        <div class="mt-2 p-2.5 rounded-xl bg-gradient-to-r from-slate-900 to-rose-950/40 border border-rose-500/40 space-y-2">
          <div class="flex items-center justify-between">
            <span class="font-bold text-xs ${isClean ? 'text-emerald-300' : 'text-rose-300'} flex items-center gap-1.5">
              <i class="fa-solid fa-bug text-rose-400"></i>
              <span>Laporan Bug Hunter (Hunter)</span>
            </span>
            <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded ${isClean ? 'bg-emerald-900/80 text-emerald-300' : 'bg-rose-900/80 text-rose-300'}">
              Skor Kesehatan: ${data.health_score}
            </span>
          </div>
          <div class="text-[11px] text-slate-200 leading-relaxed">${data.summary || ''}</div>
          ${data.findings && data.findings.length > 0 ? `
            <div class="space-y-1 pt-1 max-h-36 overflow-y-auto">
              ${data.findings.map(f => `
                <div class="text-[10px] p-1.5 rounded bg-slate-950/90 border border-slate-800 flex items-start gap-1.5">
                  <span class="px-1 py-0.2 rounded font-mono font-bold text-[8px] ${f.severity === 'CRITICAL' ? 'bg-rose-900 text-rose-200' : (f.severity === 'HIGH' ? 'bg-orange-900 text-orange-200' : 'bg-slate-800 text-slate-300')}">${f.severity}</span>
                  <span class="text-slate-300">${f.description} (Baris ${f.line})</span>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      `;
    }

    // 10. Software Architecture & Build (Arka)
    if (t === "check_code_architecture" && data.verification_note) {
      const isOk = data.build_successful;
      return `
        <div class="mt-2 p-2.5 rounded-xl bg-gradient-to-r from-slate-900 to-amber-950/40 border border-amber-500/40 space-y-1.5">
          <div class="flex items-center justify-between">
            <span class="font-bold text-xs ${isOk ? 'text-emerald-300' : 'text-amber-300'} flex items-center gap-1.5">
              <i class="fa-solid fa-cubes text-amber-400"></i>
              <span>Audit Arsitektur & Build (Arka)</span>
            </span>
            <span class="text-[9px] font-mono px-2 py-0.5 rounded ${isOk ? 'bg-emerald-900/80 text-emerald-300' : 'bg-amber-900/80 text-amber-300'}">
              ${isOk ? 'BUILD LULUS' : 'PERIKSA BUILD'}
            </span>
          </div>
          <div class="text-[11px] text-slate-200">${data.message || ''}</div>
          <div class="text-[10px] font-mono text-cyan-300 bg-slate-950 p-1.5 rounded border border-slate-800">${data.verification_note}</div>
        </div>
      `;
    }

  } catch (e) {
    // If not JSON, render clean text preview
  }

  // General clean preview for search / reading / scripts
  const cleanSnippet = outputText.length > 500 ? outputText.slice(0, 480) + "...\n(dan data lengkap lainnya telah dicatat oleh sistem)" : outputText;
  return `
    <div class="mt-1.5 text-[11px] text-slate-300 bg-slate-950/90 p-2 rounded-lg border border-slate-800">
      <div class="text-[10px] text-slate-400 font-bold mb-1 flex items-center gap-1">
        <i class="fa-solid fa-list-check text-cyan-400"></i>
        <span>Hasil / Rangkuman Kerja:</span>
      </div>
      <div class="whitespace-pre-wrap leading-relaxed">${cleanSnippet}</div>
    </div>
  `;
}

function handleServerEvent(event, card) {
  const textBody = card.querySelector(".agent-text-body");
  const toolsContainer = card.querySelector(".agent-tools-container");
  const thinkingContainer = card.querySelector(".agent-thinking-container");

  switch (event.type) {
    case "node_update":
      if (window.dagRenderer) {
        window.dagRenderer.updateNode(event.node);
      }
      break;

    case "thinking_start":
      if (window.hologramCore) window.hologramCore.setState("thinking");
      thinkingContainer.classList.remove("hidden");
      thinkingContainer.querySelector(".thinking-status").textContent = event.message;
      card.querySelector(".agent-header-status").innerHTML = `<span class="text-purple-400 font-mono text-[10px] flex items-center"><i class="fa-solid fa-brain fa-pulse mr-1"></i> ${event.message || 'Berpikir...'}</span>`;
      break;

    case "thinking_content":
      if (window.hologramCore) window.hologramCore.setState("thinking");
      thinkingContainer.classList.remove("hidden");
      const thinkingBody = thinkingContainer.querySelector(".thinking-body");
      thinkingBody.textContent += event.content;
      break;

    case "tool_start":
      if (window.hologramCore) {
        window.hologramCore.setState("working");
        if (typeof window.hologramCore.handoverToToolAgent === "function") {
          window.hologramCore.handoverToToolAgent(event.tool_name, event.args);
        }
      }
      const emp = getEmployeeForTool(event.tool_name);
      const actionInfo = formatHumanToolAction(event.tool_name, event.args);

      card.querySelector(".agent-header-status").innerHTML = `<span class="text-cyan-400 font-mono text-[10px] flex items-center"><i class="fa-solid fa-gear fa-spin mr-1"></i> ${emp.name} (${actionInfo.actionTitle})...</span>`;
      
      // Update Facebook-style minimized dock notification ticker
      updateDockTicker(`${emp.name}: Sedang ${actionInfo.actionTitle}...`);

      // INCOMING CHAT BUBBLE DARI KARYAWAN (MESSENGER CHAT BUBBLE)
      const toolEl = document.createElement("div");
      const toolDomId = event.call_id ? `tool_ui_${event.call_id}` : `tool_ui_${event.step}_${event.tool_name}`;
      toolEl.id = toolDomId;
      toolEl.className = "flex items-start gap-2 mb-2 animate-fadeIn text-xs";
      toolEl.innerHTML = `
        <div class="relative shrink-0 mt-0.5">
          <div class="w-7 h-7 rounded-full ${emp.avatarBg} flex items-center justify-center text-xs text-white shadow">
            ${emp.icon}
          </div>
          <span class="absolute -bottom-0.5 -right-0.5 w-2 h-2 bg-emerald-400 rounded-full border border-slate-900 animate-pulse" title="Online Aktif"></span>
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-1.5 mb-1">
            <span class="font-bold text-slate-100 text-[11px]">${emp.name}</span>
            <span class="text-[8px] font-mono px-1.5 py-0.2 rounded ${emp.badgeClass}">${emp.floor}</span>
            <span class="text-[8px] text-slate-400 font-mono ml-auto flex items-center gap-1">
              <i class="fa-solid fa-check-double text-cyan-400"></i>
              ${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
            </span>
          </div>
          <div class="p-2.5 rounded-2xl rounded-tl-sm bg-slate-800/95 border border-slate-700/80 text-xs text-slate-200 shadow space-y-2">
            <!-- Pesan percakapan rekan kerja manusiawi -->
            <p class="text-[11px] text-slate-100 italic leading-relaxed">"${emp.colleagueGreeting || 'Siap Bos Bejo, instruksi langsung saya kerjakan sekarang!'}"</p>
            
            <div class="p-2 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
              <div class="flex items-center gap-1.5 text-cyan-300 font-semibold text-[10px]">
                <i class="fa-solid ${actionInfo.icon} text-cyan-400 text-xs"></i>
                <span>${actionInfo.actionTitle}</span>
              </div>
              <p class="text-[10px] text-slate-300 leading-relaxed">${actionInfo.humanDesc}</p>
            </div>

            <div class="tool-status-line flex items-center gap-1.5 text-[9px] text-cyan-400 font-mono pt-0.5">
              <span class="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping"></span>
              <span class="tool-status-text">Sedang mengerjakan tugas...</span>
            </div>
            <div class="tool-result-box hidden mt-1.5 pt-1.5 border-t border-slate-700/60"></div>
          </div>
        </div>
      `;
      toolsContainer.appendChild(toolEl);
      break;

    case "tool_end":
      if (window.hologramCore && typeof window.hologramCore.onToolCompleted === "function") {
        window.hologramCore.onToolCompleted(event.tool_name);
      }
      card.querySelector(".agent-header-status").innerHTML = `<span class="text-teal-400 font-mono text-[10px] flex items-center"><i class="fa-solid fa-check mr-1"></i> Selesai: ${event.tool_name}</span>`;
      updateDockTicker(`${event.tool_name} selesai dikerjakan`);

      const targetDomId = event.call_id ? `tool_ui_${event.call_id}` : `tool_ui_${event.step}_${event.tool_name}`;
      const existingTool = document.getElementById(targetDomId) || document.getElementById(`tool_ui_${event.step}_${event.tool_name}`);
      if (existingTool) {
        const isErr = event.status === "error";
        const statusLine = existingTool.querySelector(".tool-status-line");
        if (statusLine) {
          statusLine.innerHTML = isErr
            ? `<i class="fa-solid fa-xmark text-rose-400 mr-1"></i> <span class="text-rose-400 font-bold">Gagal diproses (${event.latency_ms} ms)</span>`
            : `<i class="fa-solid fa-check text-emerald-400 mr-1"></i> <span class="text-emerald-400 font-bold">Selesai dikerjakan (${event.latency_ms} ms)</span>`;
        }
        const resultBox = existingTool.querySelector(".tool-result-box");
        if (resultBox && event.output) {
          resultBox.classList.remove("hidden");
          const humanResHtml = formatHumanToolResult(event.tool_name, event.output);
          resultBox.innerHTML = `
            ${humanResHtml}
            <details class="text-[9px] text-slate-500 mt-1">
              <summary class="cursor-pointer hover:text-slate-400 font-mono">Lihat rincian teknis (${event.output.length} bytes)</summary>
              <pre class="mt-1 whitespace-pre-wrap max-h-32 overflow-y-auto text-[9px] text-slate-400 bg-slate-950 p-1.5 rounded border border-slate-900 font-mono">${event.output}</pre>
            </details>
          `;
        }
      }
      break;

    case "token":
      if (window.marked) {
        card.rawText = (card.rawText || "") + event.content;
        textBody.innerHTML = marked.parse(card.rawText);
        if (window.hljs) {
          textBody.querySelectorAll("pre code").forEach(el => hljs.highlightElement(el));
        }
      } else {
        textBody.textContent += event.content;
      }
      break;

    case "done":
      if (window.hologramCore) {
        window.hologramCore.setState("done");
        if (typeof window.hologramCore.onPipelineFinished === "function") {
          window.hologramCore.onPipelineFinished();
        }
      }
      card.querySelector(".agent-header-status").innerHTML = `<span class="text-emerald-400 text-[10px] font-mono font-bold flex items-center"><i class="fa-solid fa-circle-check mr-1"></i> Tuntas (${event.latency_sec || 0}s)</span>`;
      updateDockTicker("Titah selesai sempurna! ✓");

      // Clean up any remaining spinner in toolsContainer so nothing gets stuck in "Sedang mengerjakan"
      if (toolsContainer) {
        toolsContainer.querySelectorAll(".tool-status-line").forEach(line => {
          if (line.textContent.includes("Sedang")) {
            line.innerHTML = `<i class="fa-solid fa-check text-emerald-400 mr-1"></i> <span class="text-emerald-400 font-bold">Selesai dieksekusi</span>`;
          }
        });
      }

      if (!card.rawText || card.rawText.trim().length === 0) {
        card.rawText = event.message || "✓ Seluruh instruksi dan langkah telah selesai dijalankan. Hasil keluaran alat dapat dilihat pada kartu eksekusi di atas.";
        textBody.innerHTML = window.marked ? marked.parse(card.rawText) : card.rawText;
      }

      // Add File Location Notice & Artifact List
      const artifacts = event.artifacts || [];
      let artifactsListHtml = '';
      if (artifacts && artifacts.length > 0) {
        artifactsListHtml = `
          <div class="mt-2 pt-2 border-t border-slate-800 space-y-1.5">
            <span class="text-[10px] text-amber-300 font-bold uppercase tracking-wider flex items-center gap-1">
              <i class="fa-solid fa-file-circle-check text-emerald-400"></i>
              <span>Daftar Berkas yang Selesai Dibuat:</span>
            </span>
            <div class="space-y-1">
              ${artifacts.map(f => {
                const isPdf = f.endsWith('.pdf');
                const isDocx = f.endsWith('.docx');
                const isHtml = f.endsWith('.html');
                const icon = isPdf ? 'fa-file-pdf text-rose-400' : (isDocx ? 'fa-file-word text-blue-400' : (isHtml ? 'fa-file-code text-cyan-400' : 'fa-file text-emerald-400'));
                return `
                  <div class="flex items-center justify-between p-1.5 rounded-xl bg-slate-900/90 border border-slate-800 text-[11px]">
                    <div class="flex items-center gap-1.5 truncate">
                      <i class="fa-solid ${icon}"></i>
                      <span class="font-mono text-cyan-200 font-bold truncate">${f}</span>
                    </div>
                    <div class="flex items-center gap-1 shrink-0">
                      ${isPdf || isDocx ? `
                        <a href="/api/outputs/preview/${encodeURIComponent(f)}" target="_blank" download="${f}" class="px-2 py-0.5 rounded bg-emerald-700/80 hover:bg-emerald-600 text-white text-[10px] font-bold flex items-center gap-1">
                          <i class="fa-solid fa-download"></i> Unduh
                        </a>
                      ` : ''}
                      ${isHtml ? `
                        <button onclick="previewFileInFrame('${f}')" class="px-2 py-0.5 rounded bg-cyan-700/80 hover:bg-cyan-600 text-white text-[10px] font-bold flex items-center gap-1">
                          <i class="fa-solid fa-play"></i> Preview
                        </button>
                      ` : ''}
                      <button onclick="openInVSCode('${f}')" class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[10px] font-mono flex items-center gap-1 border border-cyan-500/30">
                        <i class="fa-solid fa-arrow-up-right-from-square"></i> VS Code
                      </button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `;
      }

      const fileLocationBox = document.createElement("div");
      fileLocationBox.className = "mt-2 p-2.5 rounded-xl bg-slate-950/90 border border-emerald-500/30 text-xs shadow space-y-1.5";
      fileLocationBox.innerHTML = `
        <div class="flex items-center justify-between">
          <span class="font-bold text-emerald-300 text-[11px] flex items-center gap-1.5">
            <i class="fa-solid fa-folder-open text-emerald-400"></i>
            <span>Lokasi Berkas di Laptop:</span>
          </span>
          <span class="text-[10px] font-mono text-cyan-300">D:\\super agent\\outputs</span>
        </div>
        ${artifactsListHtml}
        <div class="flex items-center gap-2 pt-1 border-t border-slate-900">
          <button onclick="openOutputsFolder()" class="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-[10px] flex items-center gap-1 shadow cursor-pointer">
            <i class="fa-solid fa-folder-open"></i> Buka Folder Outputs di File Explorer
          </button>
          <button onclick="toggleDrawer('drawerLeft')" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/20 text-[10px] flex items-center gap-1 cursor-pointer">
            <i class="fa-solid fa-list-check"></i> Kelola Berkas Sandbox & Outputs
          </button>
        </div>
      `;
      card.appendChild(fileLocationBox);

      // Add Abah Kiki (Dewa) Closing Remark
      const dewaClosing = document.createElement("div");
      dewaClosing.className = "mt-2 p-2.5 rounded-xl bg-gradient-to-r from-amber-950/40 to-slate-900 border border-amber-500/40 text-xs shadow";
      dewaClosing.innerHTML = `
        <div class="flex items-center gap-1.5 font-bold text-amber-300 text-[10px] mb-0.5">
          <span class="w-4 h-4 rounded-full bg-amber-500 flex items-center justify-center text-[9px] text-white">👑</span>
          <span>Abah Kiki (Dewa) • Apresiasi Pemilik Tertinggi:</span>
        </div>
        <p class="text-amber-100 text-[11px] italic">"Luar biasa kerja kerasmu Bejo dan segenap tim Bejo Corp! Titah telah tuntas dikerjakan dengan rapi dan sempurna."</p>
      `;
      card.appendChild(dewaClosing);
      break;

    case "error":
      if (window.hologramCore) {
        if (typeof window.hologramCore.onError === "function") {
          window.hologramCore.onError(event.message);
        } else {
          window.hologramCore.setState("idle");
        }
      }
      const headerStatus = card.querySelector(".agent-header-status");
      if (headerStatus) {
        headerStatus.innerHTML = `<span class="text-rose-400 text-[10px] font-mono font-bold flex items-center"><i class="fa-solid fa-triangle-exclamation mr-1"></i> Terkendala</span>`;
      }
      updateDockTicker("Terkendala: sistem siap menerima perintah baru.");

      const errBox = document.createElement("div");
      errBox.className = "p-3 rounded-2xl bg-rose-950/80 border border-rose-800 text-xs text-rose-200 mt-2 space-y-1.5 shadow-lg";
      errBox.innerHTML = `
        <div class="font-bold flex items-center gap-1.5 text-rose-300">
          <i class="fa-solid fa-circle-exclamation text-rose-400"></i>
          <span>Pemberitahuan Sistem AI Gateway</span>
        </div>
        <p class="leading-relaxed text-[11px] text-rose-100">${event.message}</p>
        <div class="pt-1 text-[10px] text-slate-300 border-t border-rose-800/60 font-mono">
          💡 <em>Tips: Periksa status 9Router, pilih model lain di selector, atau kirim ulang perintah.</em>
        </div>
      `;
      textBody.appendChild(errBox);
      break;
  }

  const streamContainer = document.getElementById("chatStream");
  streamContainer.scrollTo({ top: streamContainer.scrollHeight, behavior: "smooth" });
}

function appendUserMessage(text, images = [], documents = []) {
  const container = document.getElementById("chatStream");
  const el = document.createElement("div");
  el.className = "flex items-start justify-end gap-2 mb-3.5";
  
  let imagesHtml = '';
  if (images && images.length > 0) {
    imagesHtml = `
      <div class="flex flex-wrap gap-2 mb-2 justify-end">
        ${images.map(img => `
          <img src="${img}" class="max-h-48 max-w-xs rounded-xl border border-amber-500/40 shadow-lg object-contain bg-slate-950/80 cursor-pointer hover:scale-102 transition" onclick="window.open('${img}', '_blank')" alt="Screenshot" />
        `).join('')}
      </div>
    `;
  }

  let docsHtml = '';
  if (documents && documents.length > 0) {
    docsHtml = `
      <div class="flex flex-wrap gap-1.5 mb-2 justify-end">
        ${documents.map(doc => {
          const isPdf = doc.type === 'pdf';
          const isDocx = doc.type === 'docx' || doc.type === 'doc';
          const icon = isPdf ? 'fa-file-pdf text-rose-400' : (isDocx ? 'fa-file-word text-blue-400' : 'fa-file-lines text-amber-400');
          return `
            <div class="px-2.5 py-1 rounded-xl bg-slate-950/90 border border-amber-500/30 text-[10px] font-mono text-cyan-200 flex items-center gap-1.5">
              <i class="fa-solid ${icon}"></i>
              <span class="font-bold">${doc.name}</span>
              <span class="text-slate-400 text-[9px]">(${doc.char_count} chars)</span>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  el.innerHTML = `
    <div class="glass-panel p-3.5 rounded-2xl max-w-xl border-amber-500/40 text-xs text-slate-100 bg-amber-950/30 shadow-xl">
      <div class="flex items-center justify-between gap-3 mb-1.5 border-b border-amber-500/25 pb-1">
        <span class="font-bold text-amber-300 font-mono text-[10px] flex items-center gap-1.5">
          <span class="w-4 h-4 rounded-full bg-amber-500 flex items-center justify-center text-[9px] text-white">👑</span>
          <span>Titah Abah Kiki (Dewa)</span>
        </span>
        <span class="text-[9px] text-amber-400 font-mono">Titah Pemilik Tertinggi</span>
      </div>
      ${imagesHtml}
      ${docsHtml}
      ${text ? `<p class="leading-relaxed whitespace-pre-wrap text-slate-200 text-xs">${text}</p>` : ''}
    </div>
  `;
  container.appendChild(el);
  container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
}

function createAssistantCard() {
  const el = document.createElement("div");
  el.className = "space-y-2 mb-3.5 group-work-turn";
  el.innerHTML = `
    <!-- Manager Bos Bejo Card -->
    <div class="p-3.5 rounded-2xl bg-slate-900/90 border border-cyan-500/30 text-xs space-y-2.5 shadow-xl">
      <div class="flex items-center justify-between border-b border-slate-800 pb-2">
        <div class="flex items-center gap-2">
          <div class="relative">
            <span class="w-7 h-7 rounded-full bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-sm text-white shadow">👔</span>
            <span class="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 border border-slate-900 animate-pulse"></span>
          </div>
          <div>
            <div class="font-bold text-white flex items-center gap-1.5 text-xs">
              <span>Bos Bejo</span>
              <span class="text-[9px] font-mono text-cyan-300 px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-800">GENERAL MANAGER</span>
            </div>
            <div class="text-[9px] text-slate-400 font-mono">Mengkoordinasikan tim kantor & interkom divisi bawahan</div>
          </div>
        </div>
        <div class="agent-header-status text-xs text-slate-400 font-mono flex items-center space-x-1">
          <i class="fa-solid fa-phone fa-bounce text-cyan-400"></i>
          <span>Menghubungi tim...</span>
        </div>
      </div>

      <!-- Thinking Drawer (Collapsible) -->
      <div class="agent-thinking-container hidden thinking-box rounded-xl p-2.5 text-xs">
        <details>
          <summary class="cursor-pointer font-bold text-purple-300 flex items-center justify-between text-[11px]">
            <span class="thinking-status">Alur Berpikir & Delegasi</span>
            <i class="fa-solid fa-chevron-down text-[10px]"></i>
          </summary>
          <pre class="thinking-body mt-2 whitespace-pre-wrap font-mono text-[10px] text-slate-300 max-h-32 overflow-y-auto"></pre>
        </details>
      </div>

      <!-- Karyawan Tool Execution Messages (Chat Anggota Tim) -->
      <div class="agent-tools-container space-y-2"></div>

      <!-- Bejo Final Synthesis / Report Message -->
      <div class="agent-text-body prose prose-cyber prose-invert text-slate-200 text-xs leading-relaxed pt-1"></div>
    </div>
  `;
  return el;
}

function appendErrorCard(msg) {
  const container = document.getElementById("chatStream");
  const el = document.createElement("div");
  el.className = "p-4 rounded-2xl bg-rose-950/80 border border-rose-700 text-sm text-rose-200 mb-4";
  el.innerHTML = `<strong>Error:</strong> ${msg}`;
  container.appendChild(el);
}

// Simple Toast Notification
function showToast(msg) {
  const toast = document.createElement("div");
  toast.className = "fixed bottom-5 right-5 z-50 glass-panel px-4 py-2.5 rounded-xl border border-cyan-500/50 text-xs text-cyan-300 shadow-2xl flex items-center space-x-2 animate-bounce";
  toast.innerHTML = `<i class="fa-solid fa-circle-check text-emerald-400"></i> <span>${msg}</span>`;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
}

// Fetch and render Skills
async function fetchSkills() {
  try {
    const res = await fetch("/api/skills");
    const skills = await res.json();
    const container = document.getElementById("skillsContainer");
    if (!container) return;

    if (!skills || skills.length === 0) {
      container.innerHTML = `<div class="text-xs text-slate-500 italic">Tidak ada skill terpasang.</div>`;
      return;
    }

    container.innerHTML = skills.map(s => `
      <div class="p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-cyan-500/40 transition">
        <div class="flex items-center justify-between mb-1">
          <span class="text-xs font-bold text-white">${s.displayName || s.name}</span>
          <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800 uppercase">${s.risk || 'safe'}</span>
        </div>
        <p class="text-[11px] text-slate-400 mb-2 leading-relaxed">${s.description || ''}</p>
        <div class="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-1 border-t border-slate-800/60 mt-2">
          <span class="text-emerald-400 font-bold flex items-center gap-1"><i class="fa-solid fa-circle-check text-[9px]"></i> Aktif Permanen</span>
          <button onclick="sendQuickPrompt('Jalankan tugas analisis dan eksekusi menggunakan kapabilitas ${s.displayName || s.name}')" class="text-cyan-400 hover:text-cyan-300 font-bold flex items-center gap-1"><i class="fa-solid fa-bolt text-[9px]"></i> Gunakan Skill</button>
        </div>
      </div>
    `).join('');
  } catch (err) {}
}

// Fetch and render Scheduled Tasks
async function fetchScheduledTasks() {
  try {
    const res = await fetch("/api/scheduler/tasks");
    const tasks = await res.json();
    const container = document.getElementById("tasksContainer");
    if (!container) return;

    container.innerHTML = tasks.map(t => `
      <div class="p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-amber-500/40 transition">
        <div class="flex items-center justify-between mb-1">
          <span class="text-xs font-bold text-white">${t.title}</span>
          <label class="relative inline-flex items-center cursor-pointer">
            <input type="checkbox" ${t.enabled ? 'checked' : ''} onchange="toggleScheduledTask('${t.id}', this.checked)" class="sr-only peer">
            <div class="w-8 h-4 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-amber-500"></div>
          </label>
        </div>
        <p class="text-[11px] text-slate-400 mb-2 leading-relaxed">${t.prompt}</p>
        <div class="text-[10px] font-mono text-slate-500 flex items-center justify-between">
          <span>Interval: ${t.interval_seconds}s</span>
          <span class="${t.enabled ? 'text-emerald-400' : 'text-slate-500'}">${t.enabled ? 'ACTIVE' : 'IDLE'}</span>
        </div>
      </div>
    `).join('');
  } catch (err) {}
}

async function toggleScheduledTask(taskId, enabled) {
  try {
    await fetch("/api/scheduler/toggle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task_id: taskId, enabled })
    });
    showToast(`Task ${taskId} ${enabled ? 'diaktifkan' : 'dinonaktifkan'}`);
  } catch (err) {}
}

// Virtual ESP32 Simulator Controls
async function toggleVirtualSimulator() {
  try {
    const res = await fetch("/api/simulator/esp32/toggle", { method: "POST" });
    const data = await res.json();
    updateSimulatorUI(data);
    showToast(data.running ? "Virtual ESP32 aktif!" : "Virtual ESP32 dimatikan");
  } catch (err) {}
}

async function pollSimulatorStatus() {
  try {
    const res = await fetch("/api/simulator/esp32/status");
    const data = await res.json();
    updateSimulatorUI(data);
  } catch (err) {}
}

function updateSimulatorUI(data) {
  const btn = document.getElementById("toggleSimulatorBtn");
  const statusEl = document.getElementById("simStatus");
  const relayEl = document.getElementById("simRelay");
  const sensorEl = document.getElementById("simSensors");

  if (!btn || !statusEl) return;

  if (data.running) {
    btn.textContent = "Stop Node";
    btn.className = "px-2.5 py-1 rounded text-[11px] font-bold bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/40";
    statusEl.textContent = "ONLINE (Simulating ESP32)";
    statusEl.className = "text-emerald-400 font-bold";
  } else {
    btn.textContent = "Start Node";
    btn.className = "px-2.5 py-1 rounded text-[11px] font-bold bg-pink-600/20 hover:bg-pink-600/30 text-pink-300 border border-pink-500/40";
    statusEl.textContent = "STOPPED";
    statusEl.className = "text-slate-500";
  }

  if (relayEl) {
    relayEl.textContent = data.relay;
    relayEl.className = data.relay === "ON" ? "text-emerald-400 font-bold" : "text-rose-400";
  }
  if (sensorEl) {
    sensorEl.textContent = `Temp: ${data.temperature} °C | Hum: ${data.humidity} %`;
  }
}

// ==========================================
// Google Auth & Email Management
// ==========================================
let googleAuthState = { logged_in: false, configured: false, user: null };

async function fetchGoogleAuthStatus() {
  try {
    const res = await fetch("/api/auth/google/status");
    const data = await res.json();
    googleAuthState = data;

    const label = document.getElementById("googleAuthLabel");
    const chip = document.getElementById("btnGoogleAuth");
    const sendBadge = document.getElementById("onboardSendMethodBadge");

    if (data.logged_in && data.user) {
      if (label) label.textContent = (data.user.name || data.user.email.split("@")[0] || "Google").slice(0, 10);
      if (chip) {
        chip.className = "tactical-chip py-1 px-2 text-xs font-semibold text-emerald-300 hover:text-white border border-emerald-500/40 hover:border-emerald-400 transition flex items-center gap-1.5";
        chip.title = `Terhubung: ${data.user.email} (Gmail API Aktif)`;
      }
      if (sendBadge) {
        sendBadge.textContent = `Metode: Gmail API (${data.user.email})`;
        sendBadge.className = "text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800";
      }
    } else {
      if (label) label.textContent = "Google";
      if (chip) {
        chip.className = "tactical-chip py-1 px-2 text-xs font-semibold text-rose-300 hover:text-white border border-rose-500/40 hover:border-rose-400 transition flex items-center gap-1.5";
        chip.title = "Belum Terhubung: Hubungkan Akun Google";
      }
      if (sendBadge) {
        sendBadge.textContent = "Metode: SMTP Fallback / Belum Login";
        sendBadge.className = "text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300";
      }
    }

    renderGoogleModalContent();
  } catch (err) {
    console.warn("fetchGoogleAuthStatus error:", err);
  }
}

function renderGoogleModalContent() {
  const connectedBox = document.getElementById("googleStatusConnected");
  const disconnectedBox = document.getElementById("googleStatusDisconnected");
  const nameEl = document.getElementById("googleUserName");
  const emailEl = document.getElementById("googleUserEmail");
  const picEl = document.getElementById("googleUserPic");

  if (!connectedBox || !disconnectedBox) return;

  if (googleAuthState.logged_in && googleAuthState.user) {
    connectedBox.classList.remove("hidden");
    disconnectedBox.classList.add("hidden");
    if (nameEl) nameEl.textContent = googleAuthState.user.name || "Pengguna Google";
    if (emailEl) emailEl.textContent = googleAuthState.user.email || "";
    if (picEl && googleAuthState.user.picture) picEl.src = googleAuthState.user.picture;
  } else {
    connectedBox.classList.add("hidden");
    disconnectedBox.classList.remove("hidden");
  }
}

function openGoogleAuthModal() {
  const m = document.getElementById("googleAuthModal");
  if (m) {
    m.classList.remove("hidden");
    renderGoogleModalContent();
  }
}

function closeGoogleAuthModal() {
  const m = document.getElementById("googleAuthModal");
  if (m) m.classList.add("hidden");
}

function toggleGoogleCredsForm() {
  const form = document.getElementById("googleCredsForm");
  const arrow = document.getElementById("googleCredsArrow");
  if (!form) return;
  const isHidden = form.classList.toggle("hidden");
  if (arrow) arrow.className = isHidden ? "fa-solid fa-chevron-down" : "fa-solid fa-chevron-up";
}

async function saveGoogleCredentials() {
  const clientId = document.getElementById("inputGoogleClientId")?.value.trim();
  const clientSecret = document.getElementById("inputGoogleClientSecret")?.value.trim();

  if (!clientId || !clientSecret) {
    alert("Harap isi Client ID dan Client Secret Google.");
    return;
  }

  try {
    const res = await fetch("/api/auth/google/credentials", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: clientId, client_secret: clientSecret })
    });
    const data = await res.json();
    if (res.ok) {
      showToast("Kredensial Google berhasil disimpan ke .env!");
      toggleGoogleCredsForm();
      fetchGoogleAuthStatus();
    } else {
      alert("Error: " + (data.detail || data.error));
    }
  } catch (err) {
    alert("Gagal menyimpan kredensial: " + err.message);
  }
}

function startGoogleLogin() {
  window.location.href = "/api/auth/google/login";
}

async function logoutGoogleAccount() {
  if (!confirm("Putuskan hubungan akun Google dari Super Agent?")) return;
  try {
    await fetch("/api/auth/google/logout", { method: "POST" });
    showToast("Akun Google telah diputuskan.");
    fetchGoogleAuthStatus();
  } catch (err) {
    alert("Gagal logout: " + err.message);
  }
}

// ==========================================
// Onboarding Email Modal Management
// ==========================================
function openOnboardingEmailModal() {
  const m = document.getElementById("onboardingEmailModal");
  if (m) {
    m.classList.remove("hidden");
    if (!document.getElementById("onboardEmailSubject")?.value) {
      generateOnboardingEmail();
    }
  }
}

function closeOnboardingEmailModal() {
  const m = document.getElementById("onboardingEmailModal");
  if (m) m.classList.add("hidden");
}

async function generateOnboardingEmail() {
  const name = document.getElementById("onboardEmpName")?.value.trim() || "Karyawan Baru";
  const role = document.getElementById("onboardEmpRole")?.value.trim() || "Staff";
  const dept = document.getElementById("onboardEmpDept")?.value.trim() || "Technology & Development";
  const startDate = document.getElementById("onboardEmpStartDate")?.value.trim() || "Senin Depan, 09.00 WIB";
  const workMode = document.getElementById("onboardEmpWorkMode")?.value || "Hybrid";
  const manager = document.getElementById("onboardEmpManager")?.value.trim() || "Abah Kiki";
  const notes = document.getElementById("onboardEmpNotes")?.value.trim() || "";
  const tone = document.getElementById("onboardEmpTone")?.value || "warm";

  const subjectInput = document.getElementById("onboardEmailSubject");
  const bodyInput = document.getElementById("onboardEmailBody");

  try {
    const res = await fetch("/api/email/compose-onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employee_name: name,
        position: role,
        department: dept,
        start_date: startDate,
        work_mode: workMode,
        manager_name: manager,
        notes: notes,
        tone: tone
      })
    });
    const data = await res.json();
    if (res.ok && data.status === "success") {
      if (subjectInput) subjectInput.value = data.subject;
      if (bodyInput) bodyInput.value = data.body_text;
      showToast("✨ Pesan onboarding profesional berhasil disusun!");
    } else {
      showToast("Gagal menyusun pesan: " + (data.error || "Unknown"));
    }
  } catch (err) {
    console.error("generateOnboardingEmail error:", err);
  }
}

async function sendOnboardingEmailNow() {
  const recipient = document.getElementById("onboardEmpEmail")?.value.trim();
  const subject = document.getElementById("onboardEmailSubject")?.value.trim();
  const body = document.getElementById("onboardEmailBody")?.value.trim();
  const btn = document.getElementById("btnSendOnboardingEmail");
  const statusBox = document.getElementById("onboardStatusBox");

  if (!recipient) {
    alert("Harap masukkan alamat email karyawan penerima.");
    return;
  }
  if (!subject || !body) {
    alert("Subjek dan isi pesan tidak boleh kosong. Klik 'Susun Pesan Profesional' terlebih dahulu.");
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-1.5"></i> Mengirim email...`;
  }

  if (statusBox) {
    statusBox.classList.remove("hidden");
    statusBox.className = "p-2.5 rounded-lg text-[11px] bg-slate-950 border border-slate-800 text-slate-300";
    statusBox.innerHTML = `<span>⏳ Menghubungkan ke layanan email...</span>`;
  }

  try {
    const res = await fetch("/api/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipient_email: recipient,
        subject: subject,
        message: body
      })
    });
    const data = await res.json();

    if (res.ok && data.status === "success") {
      if (statusBox) {
        statusBox.className = "p-2.5 rounded-lg text-[11px] bg-emerald-950/80 border border-emerald-500/50 text-emerald-300";
        statusBox.innerHTML = `<i class="fa-solid fa-circle-check text-emerald-400 mr-1.5"></i> ${data.message || 'Email berhasil dikirim!'}`;
      }
      showToast(`🎉 Email berhasil terkirim ke ${recipient}!`);
    } else {
      if (statusBox) {
        statusBox.className = "p-2.5 rounded-lg text-[11px] bg-amber-950/80 border border-amber-500/50 text-amber-300";
        statusBox.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-amber-400 mr-1.5"></i> ${data.message || data.error || 'Pengiriman offline/gagal'}`;
      }
    }
  } catch (err) {
    if (statusBox) {
      statusBox.className = "p-2.5 rounded-lg text-[11px] bg-rose-950/80 border border-rose-500/50 text-rose-300";
      statusBox.innerHTML = `<i class="fa-solid fa-circle-xmark text-rose-400 mr-1.5"></i> Gagal: ${err.message}`;
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `<i class="fa-solid fa-paper-plane mr-1.5"></i> Kirim Email Sekarang`;
    }
  }
}

// Approval Gate: Approve and Dispatch Job Application
async function approveAndSendApplicationNow(btnElement) {
  if (btnElement) {
    btnElement.disabled = true;
    btnElement.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-1"></i> Mengirim...`;
  }
  showToast("⏳ Mengeksekusi pengiriman berkas resmi ke HRD...");

  try {
    const res = await fetch("/api/application/approve", { method: "POST" });
    const data = await res.json();
    if (res.ok && data.status === "success") {
      showToast(`🎉 Lamaran berhasil dikirimkan ke ${data.recipient_email}!`);
      if (btnElement) {
        const parent = btnElement.closest(".group-work-turn") || btnElement.parentElement;
        const badge = parent ? parent.querySelector(".approval-status-badge") : null;
        if (badge) {
          badge.className = "text-[10px] text-emerald-400 font-bold font-mono";
          badge.innerHTML = "✓ Disetujui & Telah Terkirim ke HRD";
        }
        btnElement.remove();
      }
    } else {
      showToast("Gagal mengirim: " + (data.message || data.error || "Offline"));
      if (btnElement) {
        btnElement.disabled = false;
        btnElement.innerHTML = `<i class="fa-solid fa-paper-plane mr-1"></i> Coba Kirim Ulang`;
      }
    }
  } catch (err) {
    showToast("Error persetujuan: " + err.message);
    if (btnElement) {
      btnElement.disabled = false;
      btnElement.innerHTML = `<i class="fa-solid fa-paper-plane mr-1"></i> Coba Kirim Ulang`;
    }
  }
}

// ==========================================
// Telegram Remote Bot Management
// ==========================================
let telegramStatusState = { configured: false, is_running: false };

async function fetchTelegramStatus() {
  try {
    const res = await fetch("/api/telegram/status");
    const data = await res.json();
    telegramStatusState = data;

    const label = document.getElementById("telegramStatusLabel");
    const chip = document.getElementById("btnTelegramRemote");
    const botNameEl = document.getElementById("telegramBotName");
    const badgeEl = document.getElementById("telegramPollingBadge");
    const dotEl = document.getElementById("telegramStatusDot");
    const chatIdText = document.getElementById("telegramChatIdText");

    if (data.configured && data.is_running) {
      const username = data.bot_info?.username ? `@${data.bot_info.username}` : "Online";
      if (label) label.textContent = username.slice(0, 12);
      if (chip) {
        chip.className = "tactical-chip py-1 px-2 text-xs font-semibold text-emerald-300 hover:text-white border border-emerald-500/40 hover:border-emerald-400 transition flex items-center gap-1.5";
        chip.title = `Telegram Aktif: ${username} (Siap terima prompt dari HP)`;
      }
      if (botNameEl) botNameEl.textContent = `Bot: ${data.bot_info?.first_name || 'Super Agent'} (${username})`;
      if (badgeEl) {
        badgeEl.textContent = "LISTENER AKTIF";
        badgeEl.className = "text-[9px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800";
      }
      if (dotEl) dotEl.className = "w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse";
      if (chatIdText) chatIdText.textContent = `Chat ID HP: ${data.chat_id || 'Terkoneksi'}`;
    } else {
      if (label) label.textContent = "Telegram HP";
      if (chip) {
        chip.className = "tactical-chip py-1 px-2 text-xs font-semibold text-sky-300 hover:text-white border border-sky-500/40 hover:border-sky-400 transition flex items-center gap-1.5";
        chip.title = "Belum Terhubung: Hubungkan Bot Telegram untuk Kontrol HP";
      }
      if (botNameEl) botNameEl.textContent = data.error ? `Status: ${data.error}` : "Bot Telegram: Belum Dikonfigurasi";
      if (badgeEl) {
        badgeEl.textContent = "OFFLINE";
        badgeEl.className = "text-[9px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400";
      }
      if (dotEl) dotEl.className = "w-2.5 h-2.5 rounded-full bg-slate-500";
      if (chatIdText) chatIdText.textContent = "Chat ID HP: Belum terhubung";
    }
  } catch (err) {
    console.warn("fetchTelegramStatus error:", err);
  }
}

function openTelegramModal() {
  const m = document.getElementById("telegramModal");
  if (m) {
    m.classList.remove("hidden");
    fetchTelegramStatus();
  }
}

function closeTelegramModal() {
  const m = document.getElementById("telegramModal");
  if (m) m.classList.add("hidden");
}

async function saveTelegramConfig() {
  const token = document.getElementById("inputTelegramBotToken")?.value.trim();
  const chatId = document.getElementById("inputTelegramChatId")?.value.trim();

  if (!token) {
    alert("Harap masukkan TELEGRAM_BOT_TOKEN dari @BotFather.");
    return;
  }

  showToast("⏳ Mengaktifkan listener bot Telegram...");

  try {
    const res = await fetch("/api/telegram/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bot_token: token, chat_id: chatId })
    });
    const data = await res.json();
    if (res.ok && data.status === "success") {
      showToast("🎉 Bot Telegram berhasil aktif & tersambung ke HP!");
      fetchTelegramStatus();
    } else {
      alert("Error: " + (data.detail || data.error));
    }
  } catch (err) {
    alert("Gagal menghubungkan Telegram: " + err.message);
  }
}

async function testTelegramPing() {
  showToast("⏳ Mengirim notifikasi test ke HP via Telegram...");
  try {
    const res = await fetch("/api/telegram/test", { method: "POST" });
    const data = await res.json();
    if (res.ok && data.status === "success" && data.sent) {
      showToast("🎉 Notifikasi berhasil terkirim ke Telegram HP!");
    } else {
      showToast("Gagal kirim test: pastikan Bot Token & Chat ID sudah terisi.");
    }
  } catch (err) {
    showToast("Error test ping: " + err.message);
  }
}


