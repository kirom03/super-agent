/**
 * BEJO CORP HQ - 2D Interactive Office Ecosystem
 * Lightweight High-Performance 2D Vector & Canvas Engine (Zero 3D/WebGL Lag)
 * 
 * - Floor 3: Executive Command Center (Bos Bejo & Proyeksi Abah Kiki)
 * - Floor 2: Programming, Dev, Design & Documents (Nexus, Hunter, Arka, Krea, Docu)
 * - Floor 1: Information, Security & Hardware Lab (Aria, Vera, Ledger)
 * - Floor B: Logistics Warehouse & Lounge (Karis)
 * - Automated Vertical Elevator & Intercom Lines
 */

class Office2DCore {
  constructor(containerId) {
    this.container = document.getElementById(containerId) || document.body;
    this.canvas = null;
    this.ctx = null;
    this.animFrameId = null;

    this.state = "idle";
    this.currentFocusedFloor = "all"; // 'all', 3, 2, 1, 0
    this.activePrompt = "";
    this.activeBotId = "bejo";
    this.activeBeam = null;
    this.dewaVisible = false;
    this.dewaAlpha = 0;
    this.elevatorY = 0;
    this.elevatorTargetY = 0;
    this.elevatorMoving = false;
    this.elevatorCurrentFloor = 4;
    this.elevatorTargetFloor = 4;
    this.elevatorDoorState = 1.0; // 0 = closed, 1 = open
    this.elevatorWaitTimer = 3.5;
    this.elevatorState = "waiting"; // "waiting", "moving"
    this.workflowPackets = [];
    this.cameraY = 0;
    this.targetCameraY = 0;
    this.scale = 1.0;

    // Floor definitions (5 Floors: 2 Dedicated Specialized Floors)
    this.floors = {
      4: { name: "Lantai 4: Executive Suite (Bos Bejo & Abah Kiki)", color: "#00f2fe", badge: "EXECUTIVE" },
      3: { name: "Lantai 3: Programming, Dev & Security (Nexus, Hunter, Arka, Docu)", color: "#a855f7", badge: "DEV & SECURITY" },
      2: { name: "Lantai 2: Studio Video Clipper & Foto Editing (Vidi & Krea)", color: "#ec4899", badge: "STUDIO MULTIMEDIA" },
      1: { name: "Lantai 1: Pusat Data, Security & IoT (Aria, Vera, Ledger)", color: "#38bdf8", badge: "INTELLIGENCE" },
      0: { name: "Lantai B: Grand Rest Lounge (Tempat Istirahat) & Logistik (Karis)", color: "#10b981", badge: "REST LOUNGE & LOGISTICS" }
    };

    // Character definitions with individual personality & visual palette
    this.characters = [
      {
        id: "dewa",
        name: "👑 Abah Kiki (Dewa)",
        role: "owner",
        title: "FOUNDER & MAHA DEWA",
        floor: 4,
        color: "#f59e0b",
        glowColor: "rgba(245, 158, 11, 0.4)",
        dialogue: "Bejo! Ini titah penting dari Abah Kiki: segera pimpin tim kantor untuk eksekusi!",
        skills: ["Titah Pemilik Tertinggi", "Master Control", "Otoritas Penuh"],
        status: "idle",
        xRel: 0.28,
        homeXRel: 0.28,
        currentXRel: 0.28,
        targetXRel: 0.28,
        state: "desk",
        facing: 1,
        walkCycle: 0,
        routineTimer: 0,
        nextRoutineDelay: 9999,
        yFloor: 4
      },
      {
        id: "bejo",
        name: "👔 Bos Bejo (Manager)",
        role: "manager",
        title: "GENERAL MANAGER",
        floor: 4,
        color: "#00f2fe",
        glowColor: "rgba(0, 242, 254, 0.4)",
        dialogue: "Siap sendika dhawuh Yang Mulia Abah Kiki (Dewa)! Saya langsung perintahkan divisi terkait!",
        skills: ["Koordinasi Multi-Bot", "Telepon Interkom", "Rangkuman Eksekutif"],
        status: "idle",
        xRel: 0.60,
        homeXRel: 0.60,
        currentXRel: 0.60,
        targetXRel: 0.60,
        state: "desk",
        facing: 1,
        walkCycle: 0,
        routineTimer: 0,
        nextRoutineDelay: 12 + Math.random() * 14,
        yFloor: 4
      },
      {
        id: "nexus",
        name: "💻 Nexus (Coding God)",
        role: "employee",
        title: "SENIOR FULL-STACK DEV",
        floor: 3,
        color: "#a855f7",
        glowColor: "rgba(168, 85, 247, 0.4)",
        dialogue: "Skill Dewa Coding aktif! Script kode, terminal & integrasi VS Code segera saya proses!",
        skills: ["superpowers_code_god", "unrestricted_coder", "execute_terminal", "open_vscode"],
        status: "idle",
        xRel: 0.14,
        homeXRel: 0.14,
        currentXRel: 0.14,
        targetXRel: 0.14,
        state: "desk",
        facing: 1,
        walkCycle: 0,
        routineTimer: 0,
        nextRoutineDelay: 10 + Math.random() * 14,
        yFloor: 3
      },
      {
        id: "hunter",
        name: "🐞 Hunter (Bug Hunter & Auditor)",
        role: "employee",
        title: "SECURITY AUDITOR & BUG BOUNTY SPECIALIST",
        floor: 3,
        color: "#ef4444",
        glowColor: "rgba(239, 68, 68, 0.4)",
        dialogue: "Audit keamanan mendalam, deteksi celah OWASP Top 10 & Bug Bounty aktif berburu!",
        skills: ["claude_security_sentinel", "bug_bounty_hunter", "scan_code_bugs", "audit_bug_bounty_deep", "search_cve_and_threat_intel"],
        status: "idle",
        xRel: 0.38,
        homeXRel: 0.38,
        currentXRel: 0.38,
        targetXRel: 0.38,
        state: "desk",
        facing: 1,
        walkCycle: 0,
        routineTimer: 0,
        nextRoutineDelay: 14 + Math.random() * 14,
        yFloor: 3
      },
      {
        id: "arka",
        name: "🏗️ Arka (Software Architect)",
        role: "employee",
        title: "SOFTWARE ARCHITECT & QA BUILD",
        floor: 3,
        color: "#eab308",
        glowColor: "rgba(234, 179, 8, 0.4)",
        dialogue: "Struktur arsitektur modular dan uji kompilasi build software siap diverifikasi!",
        skills: ["tech_stack_auditor", "check_code_architecture", "git_repo_master"],
        status: "idle",
        xRel: 0.62,
        homeXRel: 0.62,
        currentXRel: 0.62,
        targetXRel: 0.62,
        state: "desk",
        facing: 1,
        walkCycle: 0,
        routineTimer: 0,
        nextRoutineDelay: 16 + Math.random() * 14,
        yFloor: 3
      },
      {
        id: "docu",
        name: "📄 Docu (Document Architect)",
        role: "employee",
        title: "DOCUMENT ARCHITECT",
        floor: 3,
        color: "#6366f1",
        glowColor: "rgba(99, 102, 241, 0.4)",
        dialogue: "Rangkuman laporan resmi siap saya tata ke file PDF dan Word (DOCX) tanpa watermark!",
        skills: ["document_architect", "create_pdf_document", "create_docx_document"],
        status: "idle",
        xRel: 0.85,
        homeXRel: 0.85,
        currentXRel: 0.85,
        targetXRel: 0.85,
        state: "desk",
        facing: 1,
        walkCycle: 0,
        routineTimer: 0,
        nextRoutineDelay: 15 + Math.random() * 14,
        yFloor: 3
      },
      {
        id: "krea",
        name: "🎨 Krea (UI/UX & Web Designer)",
        role: "employee",
        title: "UI/UX & FOTO STUDIO ARTIST",
        floor: 2,
        color: "#f43f5e",
        glowColor: "rgba(244, 63, 94, 0.4)",
        dialogue: "Tampilan visual, live web preview & olah grafis tanpa watermark siap dirancang!",
        skills: ["media_studio_pro", "open_in_browser", "create_chart_visualization", "edit_photo_media"],
        status: "idle",
        xRel: 0.28,
        homeXRel: 0.28,
        currentXRel: 0.28,
        targetXRel: 0.28,
        state: "desk",
        facing: 1,
        walkCycle: 0,
        routineTimer: 0,
        nextRoutineDelay: 11 + Math.random() * 14,
        yFloor: 2
      },
      {
        id: "vidi",
        name: "🎬 Vidi (Video Clipper & Foto)",
        role: "employee",
        title: "LEAD VIDEO CLIPPER & PHOTO RETOUCHER",
        floor: 2,
        color: "#ec4899",
        glowColor: "rgba(236, 72, 153, 0.4)",
        dialogue: "Potong klip video podcast, konversi rasio 9:16 Shorts/Reels/TikTok, dan retouching foto siap tanpa watermark!",
        skills: ["media_studio_pro", "clip_video_media", "edit_photo_media", "generate_thumbnail"],
        status: "idle",
        xRel: 0.72,
        homeXRel: 0.72,
        currentXRel: 0.72,
        targetXRel: 0.72,
        state: "desk",
        facing: 1,
        walkCycle: 0,
        routineTimer: 0,
        nextRoutineDelay: 13 + Math.random() * 14,
        yFloor: 2
      },
      {
        id: "aria",
        name: "🔍 Aria (Lead Data Researcher)",
        role: "employee",
        title: "LEAD DATA RESEARCHER",
        floor: 1,
        color: "#38bdf8",
        glowColor: "rgba(56, 189, 248, 0.4)",
        dialogue: "Pusat pencarian data aktif! Informasi web dan dokumen online siap saya kumpulkan!",
        skills: ["deep_web_research", "search_web", "fetch_web_page", "call_rest_api"],
        status: "idle",
        xRel: 0.20,
        homeXRel: 0.20,
        currentXRel: 0.20,
        targetXRel: 0.20,
        state: "desk",
        facing: 1,
        walkCycle: 0,
        routineTimer: 0,
        nextRoutineDelay: 13 + Math.random() * 14,
        yFloor: 1
      },
      {
        id: "vera",
        name: "🛡️ Vera (Security Officer)",
        role: "employee",
        title: "CHIEF SECURITY OFFICER",
        floor: 1,
        color: "#f97316",
        glowColor: "rgba(249, 115, 22, 0.4)",
        dialogue: "Penyaring data aktif! Validitas keaslian, sumber resmi, dan bebas hoax/watermark saya verifikasi!",
        skills: ["market_intelligence", "authoritative_fact_finder", "validate_data_security"],
        status: "idle",
        xRel: 0.48,
        homeXRel: 0.48,
        currentXRel: 0.48,
        targetXRel: 0.48,
        state: "desk",
        facing: 1,
        walkCycle: 0,
        routineTimer: 0,
        nextRoutineDelay: 12 + Math.random() * 14,
        yFloor: 1
      },
      {
        id: "ledger",
        name: "⚙️ Ledger (Hardware & Telemetry)",
        role: "employee",
        title: "HARDWARE & SYSTEM AUDITOR",
        floor: 1,
        color: "#10b981",
        glowColor: "rgba(168, 85, 247, 0.4)",
        dialogue: "Telemetry laptop, monitoring CPU/RAM & kontrol IoT siap diverifikasi!",
        skills: ["local_tools", "get_system_metrics", "serial_scan_ports", "virtual_iot_lab"],
        status: "idle",
        xRel: 0.78,
        homeXRel: 0.78,
        currentXRel: 0.78,
        targetXRel: 0.78,
        state: "desk",
        facing: 1,
        walkCycle: 0,
        routineTimer: 0,
        nextRoutineDelay: 15 + Math.random() * 14,
        yFloor: 1
      },
      {
        id: "karis",
        name: "📨 Karis (Omni Dispatcher)",
        role: "employee",
        title: "OMNI DISPATCHER (WA/TELE/EMAIL)",
        floor: 0,
        color: "#3b82f6",
        glowColor: "rgba(59, 130, 246, 0.4)",
        dialogue: "Pesan & berkas di stasiun logistik siap saya sortir & kirimkan ke WhatsApp, Telegram, atau Email tujuan!",
        skills: ["automated_job_applicant", "send_whatsapp_message", "send_telegram_message", "send_email"],
        status: "idle",
        xRel: 0.82,
        homeXRel: 0.82,
        currentXRel: 0.82,
        targetXRel: 0.82,
        state: "desk",
        facing: 1,
        walkCycle: 0,
        routineTimer: 0,
        nextRoutineDelay: 9 + Math.random() * 12,
        yFloor: 0
      }
    ];

    this.initAudio();
    this.initCanvas();
    this.setupSpeechBubblesHTML();
    this.setupOverlayUI();
    this.setupEventListeners();
    this.startRenderLoop();
  }

  // --- AUDIO SYNTHESIZER (ZERO ASSET OVERHEAD) ---
  initAudio() {
    try {
      this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      this.audioCtx = null;
    }
  }

  playSound(type = 'dialogue') {
    if (!this.audioCtx) return;
    try {
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      if (type === 'boss') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(440, now + 0.18);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === 'phone_ring') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(480, now + 0.08);
        osc.frequency.setValueAtTime(440, now + 0.16);
        osc.frequency.setValueAtTime(480, now + 0.24);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
        osc.start(now);
        osc.stop(now + 0.32);
      } else if (type === 'typing') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(600 + Math.random() * 400, now);
        gain.gain.setValueAtTime(0.02, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        osc.start(now);
        osc.stop(now + 0.04);
      } else if (type === 'elevator') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.setValueAtTime(650, now + 0.12);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === 'success') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.1);
        osc.frequency.setValueAtTime(783.99, now + 0.2);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc.start(now);
        osc.stop(now + 0.38);
      } else if (type === 'water') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(620, now);
        osc.frequency.exponentialRampToValueAtTime(320, now + 0.18);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.22);
      } else if (type === 'chill') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(329.63, now); // E4
        osc.frequency.setValueAtTime(440, now + 0.1); // A4
        osc.frequency.setValueAtTime(554.37, now + 0.2); // C#5
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc.start(now);
        osc.stop(now + 0.38);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(480, now + 0.08);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
      }
    } catch (e) {
      // Audio autoplay policy fallback
    }
  }

  // --- CANVAS INITIALIZATION ---
  initCanvas() {
    this.container.innerHTML = "";
    this.canvas = document.createElement("canvas");
    this.canvas.id = "office2DCanvas";
    this.canvas.style.display = "block";
    this.canvas.style.width = "100%";
    this.canvas.style.height = "100%";
    this.container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext("2d");

    this.onResize();
    window.addEventListener("resize", () => this.onResize());
  }

  onResize() {
    if (!this.canvas) return;
    const rect = this.container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = rect.width || window.innerWidth;
    this.height = rect.height || window.innerHeight;

    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.resetTransform?.();
    this.ctx.scale(dpr, dpr);
    this.dpr = dpr;

    this.updateBuildingDimensions();
    this.updateSpeechBubblesPosition();
  }

  toggleFullscreenBuilding() {
    const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
    if (!isFs) {
      const elem = document.documentElement;
      if (elem.requestFullscreen) {
        elem.requestFullscreen().catch(() => {});
      } else if (elem.webkitRequestFullscreen) {
        elem.webkitRequestFullscreen();
      }
      if (typeof setLayoutMode === "function") {
        setLayoutMode("office");
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    }
    setTimeout(() => this.onResize(), 150);
  }

  updateBuildingDimensions() {
    // 5 floors total: 4 (Executive), 3 (Dev/Security), 2 (Video/Photo Studio), 1 (Intelligence/IoT), 0 (Rest Lounge)
    const isMobile = this.width < 768;
    const isOfficeMode = typeof currentLayoutMode !== "undefined" && currentLayoutMode === "office";
    const isFullscreen = !!(document.fullscreenElement || document.webkitFullscreenElement);

    // Usable height below tactical command header and above bottom spotlight prompt bar
    const topMargin = isFullscreen ? 50 : 68;
    const bottomMargin = isFullscreen ? 75 : 85;
    const availH = Math.max(380, this.height - topMargin - bottomMargin - 36);

    // Dynamic floor height calculation so all 5 floors fit the screen proportionally
    const dynamicFloorH = Math.floor(availH / 5);

    if (isMobile) {
      this.floorHeight = Math.max(75, Math.min(125, dynamicFloorH));
      this.buildingWidth = Math.min(this.width * 0.96, 520);
      this.buildingX = (this.width - this.buildingWidth) / 2;
    } else if (isOfficeMode || isFullscreen) {
      this.floorHeight = Math.max(82, Math.min(160, dynamicFloorH));
      const targetAspectW = this.floorHeight * 5.4;
      this.buildingWidth = Math.min(this.width * 0.96, Math.max(820, targetAspectW));
      this.buildingWidth = Math.min(this.buildingWidth, 1420);
      this.buildingX = Math.round((this.width - this.buildingWidth) / 2);
    } else {
      // Split layout mode: chat HUD is on the left (~400px)
      this.floorHeight = Math.max(80, Math.min(150, dynamicFloorH));
      const chatReserve = 420;
      const availW = Math.max(460, this.width - chatReserve - 30);
      this.buildingWidth = Math.min(availW, 1080);
      this.buildingX = this.width - this.buildingWidth - 18;
    }

    this.buildingHeight = this.floorHeight * 5;
    // Position building top safely so Roof Banner (by - 32) and Floor 4 are 100% visible
    this.buildingY = topMargin + 34;
  }

  // --- MAIN RENDER LOOP (60 FPS, ULTRA LOW CPU) ---
  startRenderLoop() {
    let lastTime = performance.now();
    const loop = (now) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      this.update(dt, now);
      this.render(now);
      this.animFrameId = requestAnimationFrame(loop);
    };
    this.animFrameId = requestAnimationFrame(loop);
  }

  update(dt, now) {
    // Camera smooth transition
    this.cameraY += (this.targetCameraY - this.cameraY) * Math.min(dt * 6, 1);

    // Dewa apparition fade
    if (this.dewaVisible && this.dewaAlpha < 1) {
      this.dewaAlpha = Math.min(1, this.dewaAlpha + dt * 2.5);
    } else if (!this.dewaVisible && this.dewaAlpha > 0) {
      this.dewaAlpha = Math.max(0, this.dewaAlpha - dt * 2.5);
    }

    // Autonomous Vertical Elevator & Door State Machine
    const floorH = this.floorHeight;
    if (this.elevatorState === "waiting") {
      this.elevatorDoorState = Math.min(1.0, this.elevatorDoorState + dt * 2.2);
      this.elevatorWaitTimer -= dt;

      if (this.elevatorWaitTimer <= 0) {
        this.elevatorDoorState = Math.max(0.0, this.elevatorDoorState - dt * 2.8);
        if (this.elevatorDoorState <= 0) {
          let nextFl = this.elevatorCurrentFloor;
          if (this.state === "working" && this.activeBotId) {
            const activeChar = this.characters.find(c => c.id === this.activeBotId);
            nextFl = (activeChar && activeChar.yFloor !== undefined) ? activeChar.yFloor : Math.floor(Math.random() * 5);
          } else {
            const pool = [4, 3, 2, 1, 0].filter(f => f !== this.elevatorCurrentFloor);
            nextFl = pool[Math.floor(Math.random() * pool.length)];
          }
          this.elevatorTargetFloor = nextFl;
          this.elevatorState = "moving";
          this.elevatorMoving = true;
          this.playSound('elevator');
        }
      }
    } else if (this.elevatorState === "moving") {
      this.elevatorDoorState = 0;
      const targetY = (4 - this.elevatorTargetFloor) * floorH;
      const dy = targetY - this.elevatorY;
      const speed = floorH * 1.5;

      if (Math.abs(dy) < 3) {
        this.elevatorY = targetY;
        this.elevatorCurrentFloor = this.elevatorTargetFloor;
        this.elevatorState = "waiting";
        this.elevatorMoving = false;
        this.elevatorWaitTimer = 3.8 + Math.random() * 2.5;
        this.playSound('elevator');
      } else {
        this.elevatorY += Math.sign(dy) * Math.min(Math.abs(dy), speed * dt);
      }
    }

    // Update autonomous agent movement & routines
    this.updateAgentBehaviors(dt, now);
  }

  updateAgentBehaviors(dt, now) {
    const isGlobalWorking = this.state === "working";

    this.characters.forEach((char) => {
      if (char.id === "dewa") return; // Dewa stays at celestial platform

      const isCharWorking = (isGlobalWorking && this.activeBotId === char.id) || char.status === "working";

      // If agent is working on a task, they MUST be at their desk!
      if (isCharWorking) {
        if (Math.abs(char.currentXRel - char.homeXRel) > 0.005) {
          const dx = char.homeXRel - char.currentXRel;
          char.facing = dx > 0 ? 1 : -1;
          const step = Math.sign(dx) * Math.min(Math.abs(dx), dt * 0.35);
          char.currentXRel += step;
          char.xRel = char.currentXRel;
          char.walkCycle += dt * 16;
          char.state = "walking";
          if (Math.abs(char.currentXRel - char.homeXRel) < 0.005) {
            char.currentXRel = char.homeXRel;
            char.xRel = char.homeXRel;
            char.state = "desk";
          }
        } else {
          char.currentXRel = char.homeXRel;
          char.xRel = char.homeXRel;
          char.state = "desk";
        }
        return;
      }

      // If agent is walking towards a routine target
      if (char.state === "walking") {
        const dx = char.targetXRel - char.currentXRel;
        if (Math.abs(dx) < 0.006) {
          char.currentXRel = char.targetXRel;
          char.xRel = char.targetXRel;
          char.state = char.destState || "desk";
          char.routineTimer = 6 + Math.random() * 6; // Stay at routine for 6-12s

          const routineDialogues = {
            nexus: {
              galon: "Minum air galon dingin 2 gelas, biar otak nggak overheat pas compile kernel!",
              discuss: "Membahas sprint matrix arsitektur code god dengan tim."
            },
            hunter: {
              galon: "Cek TDS & sensor kemurnian air galon, aman bebas injeksi payload zero-day!",
              patrol: "Menyisir perimeter mencari celah bug, memory leak, dan celah keamanan."
            },
            arka: {
              discuss: "Review diagram arsitektur modular & verifikasi uji build kompilasi.",
              galon: "Rehidrasi dulu sembari mikir rancangan modular microservices."
            },
            krea: {
              coffee: "Bikin espresso hangat biar ide warna & UI estetis terus bermunculan!",
              discuss: "Koordinasi palet warna & tipografi desain web dengan Arka."
            },
            vidi: {
              galon: "Tenggorokan kering abis render klip 4K, sedot air galon segar dulu!",
              discuss: "Diskusi konsep thumbnail viral & transisi video 9:16 Shorts dengan Krea."
            },
            docu: {
              printer: "Mengambil bundel dokumen PDF & Word DOCX resmi dari baki printer.",
              galon: "Minum air putih sebelum menata layout dokumen berikutnya."
            },
            aria: {
              server: "Monitoring latency server data web & antrean scraping real-time.",
              galon: "Isi ulang tumbler dulu sembari nunggu download dataset selesai."
            },
            vera: {
              patrol: "Patroli keamanan: pastikan tidak ada kebocoran rahasia atau hoax!",
              galon: "Inspeksi area galon: lantai kering, bebas licin & stopkontak aman."
            },
            ledger: {
              iot: "Uji kalibrasi sensor mikrokontroler ESP32 & telemetri serial.",
              galon: "Cek flowmeter IoT galon: debit air 68%, suhu dingin 16°C optimal!"
            },
            karis: {
              lounge: "Rehat sejenak di sofa empuk lounge, rebahan 5 menit biar stamina pulih!",
              galon: "Teguk air dingin segar sebelum angkat tumpukan kardus paket ekspedisi.",
              crates: "Menata paket logistik dan menyiapkan pengiriman via WA/Telegram/Email."
            },
            bejo: {
              balcony: "Memandang panorama kota Bejo Corp Tower, mematangkan strategi kepemimpinan.",
              coffee: "Menikmati espresso eksekutif sebelum menelepon instruksi divisi teknis via interkom."
            }
          };

          if (char.state === "galon") {
            this.playSound('water');
          } else if (char.state === "lounge") {
            this.playSound('chill');
          }

          const dialogue = routineDialogues[char.id]?.[char.state];
          if (dialogue) {
            const charIdx = this.characters.indexOf(char);
            this.showSpeech(charIdx, dialogue);
          }
        } else {
          char.facing = dx > 0 ? 1 : -1;
          const step = Math.sign(dx) * Math.min(Math.abs(dx), dt * 0.12);
          char.currentXRel += step;
          char.xRel = char.currentXRel;
          char.walkCycle += dt * 10;
        }
        return;
      }

      // If agent is at routine destination (galon, lounge, coffee, discuss)
      if (char.state !== "desk") {
        char.routineTimer -= dt;
        if (char.routineTimer <= 0) {
          // Finished routine, walk back to desk
          char.targetXRel = char.homeXRel;
          char.destState = "desk";
          char.state = "walking";
        }
        return;
      }

      // If agent is at desk, countdown to next spontaneous routine
      char.routineTimer -= dt;
      if (char.routineTimer <= -char.nextRoutineDelay) {
        this.triggerSpontaneousRoutine(char);
        char.routineTimer = 0;
        char.nextRoutineDelay = 8 + Math.random() * 14;
      }
    });
  }

  triggerSpontaneousRoutine(char) {
    if (this.state === "working" && this.activeBotId === char.id) return;

    // Floor 4: Bos Bejo
    if (char.id === "bejo") {
      const rand = Math.random();
      if (rand < 0.5) {
        char.targetXRel = 0.82; // Executive stroll
        char.destState = "balcony";
      } else {
        char.targetXRel = 0.91; // Executive espresso
        char.destState = "coffee";
      }
      char.state = "walking";
      return;
    }

    // Floor 3: Nexus, Hunter, Arka, Docu
    if (char.yFloor === 3) {
      const rand = Math.random();
      if (char.id === "nexus") {
        if (rand < 0.6) {
          char.targetXRel = 0.95; // Galon air Lantai 3
          char.destState = "galon";
        } else {
          char.targetXRel = 0.40; // Whiteboard Scrum
          char.destState = "discuss";
        }
      } else if (char.id === "hunter") {
        if (rand < 0.5) {
          char.targetXRel = 0.95; // Galon air
          char.destState = "galon";
        } else {
          char.targetXRel = 0.60; // Security inspection
          char.destState = "patrol";
        }
      } else if (char.id === "arka") {
        if (rand < 0.5) {
          char.targetXRel = 0.40; // Whiteboard
          char.destState = "discuss";
        } else {
          char.targetXRel = 0.95; // Galon air
          char.destState = "galon";
        }
      } else if (char.id === "docu") {
        if (rand < 0.6) {
          char.targetXRel = 0.95; // Galon air
          char.destState = "galon";
        } else {
          char.targetXRel = 0.85; // Printer
          char.destState = "printer";
        }
      }
      char.state = "walking";
      return;
    }

    // Floor 2 [KHUSUS]: Studio Video Clipper & Foto Editing (Vidi & Krea)
    if (char.yFloor === 2) {
      const rand = Math.random();
      if (char.id === "krea") {
        if (rand < 0.5) {
          char.targetXRel = 0.50; // Green Screen studio stage
          char.destState = "stage";
        } else {
          char.targetXRel = 0.95; // Studio espresso
          char.destState = "coffee";
        }
      } else if (char.id === "vidi") {
        if (rand < 0.5) {
          char.targetXRel = 0.50; // Camera tripod rig
          char.destState = "camera";
        } else {
          char.targetXRel = 0.95; // Studio water gallon
          char.destState = "galon";
        }
      }
      char.state = "walking";
      return;
    }

    // Floor 1: Aria, Vera, Ledger
    if (char.yFloor === 1) {
      const rand = Math.random();
      if (char.id === "vera") {
        if (rand < 0.4) {
          char.targetXRel = 0.12; // Galon air L1
          char.destState = "galon";
        } else {
          char.targetXRel = char.currentXRel < 0.5 ? 0.82 : 0.30; // Security patrol
          char.destState = "patrol";
        }
      } else if (char.id === "aria") {
        if (rand < 0.5) {
          char.targetXRel = 0.12; // Galon air L1
          char.destState = "galon";
        } else {
          char.targetXRel = 0.88; // Server rack check
          char.destState = "server";
        }
      } else if (char.id === "ledger") {
        if (rand < 0.4) {
          char.targetXRel = 0.12; // Galon air L1 flowmeter
          char.destState = "galon";
        } else {
          char.targetXRel = 0.32; // IoT test workbench
          char.destState = "iot";
        }
      }
      char.state = "walking";
      return;
    }

    // Floor 0 [KHUSUS]: Karis & Grand Rest Lounge
    if (char.yFloor === 0) {
      const rand = Math.random();
      if (rand < 0.55) {
        char.targetXRel = 0.35; // Grand Rest Lounge Sofa & Bean Bag!
        char.destState = "lounge";
      } else if (rand < 0.8) {
        char.targetXRel = 0.12; // Double Aqua Galon Air
        char.destState = "galon";
      } else {
        char.targetXRel = 0.86; // Stasiun Logistik
        char.destState = "crates";
      }
      char.state = "walking";
      return;
    }
  }

  sendAgentsToRestLounge() {
    const loungeSpots = [
      { id: "karis", xRel: 0.22, name: "Sofa L" },
      { id: "nexus", xRel: 0.43, name: "Bean Bag Coral" },
      { id: "vidi", xRel: 0.49, name: "Bean Bag Violet" },
      { id: "krea", xRel: 0.35, name: "Meja Kopi" },
      { id: "hunter", xRel: 0.58, name: "Nap Pod" },
      { id: "aria", xRel: 0.68, name: "Ambient TV" },
      { id: "arka", xRel: 0.12, name: "Galon Air Aqua" }
    ];

    loungeSpots.forEach(ls => {
      const char = this.characters.find(c => c.id === ls.id);
      if (char && char.status !== "working") {
        if (char.savedYFloor === undefined) {
          char.savedYFloor = char.yFloor;
          char.savedHomeXRel = char.homeXRel;
        }
        char.yFloor = 0;
        char.targetXRel = ls.xRel;
        char.destState = "lounge";
        char.state = "walking";
        char.routineTimer = 25;
      }
    });

    this.goToFloor(0);
    this.playSound('chill');
    const karisIdx = this.characters.findIndex(c => c.id === "karis");
    if (karisIdx !== -1) {
      this.showSpeech(karisIdx, "Selamat datang di Grand Rest Lounge! Silakan rebahan santai, ngopi, dan rehidrasi!");
    }

    // Elevator moves down to Floor B
    this.elevatorMoving = true;
    this.elevatorTargetY = (4 - 0) * this.floorHeight;
    this.playSound('elevator');

    // Return to desks automatically after 25 seconds
    if (this.loungeTimeout) clearTimeout(this.loungeTimeout);
    this.loungeTimeout = setTimeout(() => {
      this.recallAllBotsToDesk();
    }, 25000);
  }

  recallAllBotsToDesk() {
    this.characters.forEach((char) => {
      if (char.id === "dewa") return;
      if (char.savedYFloor !== undefined) {
        char.yFloor = char.savedYFloor;
        delete char.savedYFloor;
      }
      char.targetXRel = char.homeXRel;
      char.destState = "desk";
      char.state = "walking";
    });
    this.overviewBuildingView(600);
  }

  render(now) {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.save();
    ctx.clearRect(0, 0, this.width, this.height);

    // Dynamic Cyber City Backdrop
    this.drawCityBackdrop(ctx, now);

    // Apply Camera Y-Offset for floor focus
    ctx.translate(0, -this.cameraY);

    // Draw 4-Story Office Building
    this.drawBuildingStructure(ctx, now);

    // Draw Floor Interiors, Furniture & Characters
    this.drawFloorsAndCharacters(ctx, now);

    // Draw Dynamic Intercom Delegation Beam from Bos Bejo to Active Bot
    this.drawDelegationBeam(ctx, now);

    // Draw Elevator Shaft & Capsule
    this.drawElevator(ctx, now);

    // Draw Pixel-Art Animated Workflow Pipeline
    this.drawPixelWorkflow(ctx, now);

    ctx.restore();
  }

  // --- INTERCOM DELEGATION ENERGY BEAM ---
  drawDelegationBeam(ctx, now) {
    if (!this.activeBeam) return;
    const elapsed = (now - this.activeBeam.startTime) / 1000;
    if (elapsed > 3.5) {
      this.activeBeam = null;
      return;
    }

    const { x1, y1, x2, y2, color } = this.activeBeam;
    const alpha = Math.max(0, 1 - elapsed / 3.5);

    ctx.save();
    // Glowing Laser Line
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha * 0.75;
    ctx.lineWidth = 2;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    // Smooth bezier curve through shaft
    const midX = (x1 + x2) / 2 - 25;
    const midY = (y1 + y2) / 2;
    ctx.quadraticCurveTo(midX, midY, x2, y2);
    ctx.stroke();

    // Traveling Energy Pulse Particle
    const t = (elapsed * 2) % 1;
    const qx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * midX + t * t * x2;
    const qy = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * midY + t * t * y2;

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(qx, qy, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // --- CITY BACKDROP & STARS ---
  drawCityBackdrop(ctx, now) {
    // Deep Space Night Gradient
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, "#030712");
    grad.addColorStop(0.5, "#0b1222");
    grad.addColorStop(1, "#020617");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle Digital Grid on Floor
    ctx.strokeStyle = "rgba(0, 242, 254, 0.04)";
    ctx.lineWidth = 1;
    const gridStep = 40;
    for (let x = 0; x < this.width; x += gridStep) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }
    for (let y = 0; y < this.height; y += gridStep) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }
  }

  // --- BUILDING ARCHITECTURE (2D ISOMETRIC / CUTAWAY) ---
  drawBuildingStructure(ctx, now) {
    const bx = this.buildingX;
    const by = this.buildingY;
    const bw = this.buildingWidth;
    const bh = this.buildingHeight;

    // Building Main Outer Shadow & Glow
    ctx.save();
    ctx.shadowColor = "rgba(0, 242, 254, 0.15)";
    ctx.shadowBlur = 30;
    ctx.fillStyle = "rgba(10, 18, 36, 0.85)";
    ctx.strokeStyle = "rgba(0, 242, 254, 0.35)";
    ctx.lineWidth = 2;

    // Rounded Architectural Frame
    this.roundRect(ctx, bx, by, bw, bh, 18, true, true);
    ctx.restore();

    // Top Roof Banner: BEJO CORP TOWER
    ctx.save();
    const roofGrad = ctx.createLinearGradient(bx, by - 32, bx + bw, by);
    roofGrad.addColorStop(0, "#0f172a");
    roofGrad.addColorStop(0.5, "#1e293b");
    roofGrad.addColorStop(1, "#0f172a");
    ctx.fillStyle = roofGrad;
    ctx.strokeStyle = "rgba(0, 242, 254, 0.5)";
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, bx + 20, by - 32, bw - 40, 32, 10, true, true);

    // Neon Logo Sign
    ctx.fillStyle = "#00f2fe";
    ctx.font = "bold 11px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText("🏢 BEJO CORP TOWER • HEADQUARTERS", bx + bw / 2, by - 12);
    ctx.restore();
  }

  // --- FLOORS INTERIOR & CHARACTERS ---
  drawFloorsAndCharacters(ctx, now) {
    const floorList = [4, 3, 2, 1, 0];
    const bx = this.buildingX;
    const bw = this.buildingWidth;
    const fh = this.floorHeight;

    floorList.forEach((floorNum, idx) => {
      const fy = this.buildingY + idx * fh;
      const fData = this.floors[floorNum];
      const usableW = bw - 74; // Space excluding elevator

      // Floor Divider Beam & Background
      ctx.save();
      ctx.fillStyle = "rgba(10, 16, 32, 0.95)";
      ctx.strokeStyle = fData.color + "44";
      ctx.lineWidth = 1;
      ctx.fillRect(bx + 10, fy, bw - 20, fh);
      ctx.strokeRect(bx + 10, fy, bw - 20, fh);

      // Floor Header Pill with Glow
      ctx.fillStyle = fData.color;
      ctx.font = "bold 9.5px 'JetBrains Mono', monospace";
      ctx.textAlign = "left";
      ctx.fillText(`Lantai ${floorNum === 0 ? 'B' : floorNum}: ${fData.badge}`, bx + 22, fy + 16);

      // Windows with City Glow in Background
      this.drawFloorWindows(ctx, bx + 16, fy + 22, usableW - 12, fh - 28, floorNum);

      // Draw Detailed Custom Floor Interior
      if (floorNum === 4) {
        this.drawFloor4Interior(ctx, bx + 16, fy + 22, usableW - 12, fh - 28, now);
      } else if (floorNum === 3) {
        this.drawFloor3Interior(ctx, bx + 16, fy + 22, usableW - 12, fh - 28, now);
      } else if (floorNum === 2) {
        this.drawFloor2Interior(ctx, bx + 16, fy + 22, usableW - 12, fh - 28, now);
      } else if (floorNum === 1) {
        this.drawFloor1Interior(ctx, bx + 16, fy + 22, usableW - 12, fh - 28, now);
      } else if (floorNum === 0) {
        this.drawFloorBInterior(ctx, bx + 16, fy + 22, usableW - 12, fh - 28, now);
      }

      ctx.restore();
    });

    // Draw Characters on their Respective Floors
    this.characters.forEach((char) => {
      this.drawCharacter(ctx, char, now);
    });
  }

  // --- LANTAI 4: EXECUTIVE COMMAND CENTER INTERIOR (BOS BEJO & DEWA) ---
  drawFloor4Interior(ctx, x, y, w, h, now) {
    const floorBase = y + h;

    // 1. Royal Executive Crimson Rug with Gold Trim under Bos Bejo & Dewa
    ctx.save();
    const rugX = x + w * 0.18;
    const rugW = w * 0.68;
    ctx.fillStyle = "rgba(136, 19, 55, 0.75)";
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, rugX, floorBase - 18, rugW, 16, 6, true, true);
    // Gold Inner Border
    ctx.strokeStyle = "rgba(253, 224, 71, 0.4)";
    ctx.lineWidth = 1;
    this.roundRect(ctx, rugX + 4, floorBase - 16, rugW - 8, 12, 4, false, true);
    ctx.restore();

    // 2. Dewa Celestial Summoning Rune Platform (Golden Circular Floor Portal)
    const dewaX = x + w * 0.28;
    ctx.save();
    const runeRadius = 24 + Math.sin(now * 0.003) * 2;
    ctx.strokeStyle = this.dewaVisible ? "rgba(245, 158, 11, 0.85)" : "rgba(245, 158, 11, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(dewaX, floorBase - 10, runeRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = this.dewaVisible ? "rgba(251, 191, 36, 0.3)" : "rgba(251, 191, 36, 0.05)";
    ctx.beginPath();
    ctx.arc(dewaX, floorBase - 10, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Executive Gold Trophy on Pedestal
    const trophyX = x + w * 0.82;
    ctx.save();
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 1;
    ctx.fillRect(trophyX - 8, floorBase - 24, 16, 22);
    ctx.strokeRect(trophyX - 8, floorBase - 24, 16, 22);
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.moveTo(trophyX - 6, floorBase - 34);
    ctx.lineTo(trophyX + 6, floorBase - 34);
    ctx.lineTo(trophyX + 3, floorBase - 26);
    ctx.lineTo(trophyX - 3, floorBase - 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(trophyX - 2, floorBase - 26, 4, 3);
    ctx.fillRect(trophyX - 5, floorBase - 24, 10, 2);
    ctx.restore();

    // 4. Cyber Bonsai Plant in Glass Pot
    const plantX = x + w * 0.06;
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.strokeStyle = "rgba(0, 242, 254, 0.5)";
    ctx.lineWidth = 1;
    ctx.fillRect(plantX - 6, floorBase - 14, 12, 12);
    ctx.strokeRect(plantX - 6, floorBase - 14, 12, 12);
    ctx.fillStyle = "#78350f";
    ctx.fillRect(plantX - 1.5, floorBase - 22, 3, 9);
    ctx.fillStyle = "#10b981";
    ctx.beginPath();
    ctx.arc(plantX - 3, floorBase - 24, 7, 0, Math.PI * 2);
    ctx.arc(plantX + 4, floorBase - 26, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 5. Executive Wall Plaque
    ctx.save();
    const plaqueX = x + w * 0.55;
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 1;
    this.roundRect(ctx, plaqueX - 38, y + 2, 76, 12, 3, true, true);
    ctx.fillStyle = "#fcd34d";
    ctx.font = "bold 7px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText("BEJO EXECUTIVE SUITE", plaqueX, y + 10);
    ctx.restore();

    // 6. Bos Bejo's Private Espresso Bar & VIP Armchair
    const vipX = x + w * 0.91;
    ctx.save();
    ctx.fillStyle = "#450a0a";
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 1;
    this.roundRect(ctx, vipX - 8, floorBase - 24, 16, 18, 3, true, true);
    ctx.fillStyle = "#78350f";
    ctx.fillRect(vipX - 6, floorBase - 15, 12, 5);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(vipX + 9, floorBase - 18, 10, 12);
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(vipX + 11, floorBase - 25, 6, 7);
    ctx.restore();
  }

  // --- LANTAI 3: PROGRAMMING, DEV, SECURITY & ARCHITECTURE (NEXUS, HUNTER, ARKA, DOCU) ---
  drawFloor3Interior(ctx, x, y, w, h, now) {
    const floorBase = y + h;

    // 1. Dev Wood/Slate Parquet Floor
    ctx.save();
    ctx.fillStyle = "rgba(30, 41, 59, 0.55)";
    ctx.fillRect(x, floorBase - 6, w, 6);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.15)";
    ctx.lineWidth = 1;
    for (let px = x; px < x + w; px += 28) {
      ctx.beginPath();
      ctx.moveTo(px, floorBase - 6);
      ctx.lineTo(px, floorBase);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Large Agile Scrum Whiteboard Matrix
    const boardX = x + w * 0.40;
    const boardW = 76;
    ctx.save();
    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, boardX, y + 3, boardW, 24, 3, true, true);
    // Board Header & Columns
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 6px 'JetBrains Mono', monospace";
    ctx.textAlign = "left";
    ctx.fillText("SPRINT MATRIX", boardX + 4, y + 9);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(boardX + 26, y + 4);
    ctx.lineTo(boardX + 26, y + 25);
    ctx.moveTo(boardX + 52, y + 4);
    ctx.lineTo(boardX + 52, y + 25);
    ctx.stroke();
    // Sticky Notes
    const stickies = [
      { x: boardX + 6, y: y + 12, color: "#00f2fe" },
      { x: boardX + 14, y: y + 16, color: "#facc15" },
      { x: boardX + 32, y: y + 12, color: "#f43f5e" },
      { x: boardX + 38, y: y + 17, color: "#10b981" },
      { x: boardX + 58, y: y + 13, color: "#a855f7" }
    ];
    stickies.forEach(st => {
      ctx.fillStyle = st.color;
      ctx.fillRect(st.x, st.y, 5, 5);
    });
    ctx.restore();

    // 3. Hanging Ceiling Spotlights
    ctx.save();
    [0.16, 0.38, 0.62, 0.84].forEach(p => {
      const lx = x + w * p;
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lx, y - 4);
      ctx.lineTo(lx, y + 5);
      ctx.stroke();
      ctx.fillStyle = "#00f2fe";
      ctx.fillRect(lx - 4, y + 5, 8, 2.5);
    });
    ctx.restore();

    // 4. Secondary Water Cooler at x + w * 0.96
    const kitchX = x + w * 0.96;
    ctx.save();
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 1;
    this.roundRect(ctx, kitchX - 6, floorBase - 24, 12, 18, 2, true, true);
    ctx.fillStyle = "rgba(14, 165, 233, 0.85)";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(kitchX, floorBase - 29, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // --- LANTAI 2 [KHUSUS]: STUDIO MULTIMEDIA, VIDEO CLIPPER & FOTO EDITING (VIDI & KREA) ---
  drawFloor2Interior(ctx, x, y, w, h, now) {
    const floorBase = y + h;

    // 1. Dark Soundproof Acoustic Wood/Slate Floor with Pink & Cyan Neon Strips
    ctx.save();
    ctx.fillStyle = "rgba(24, 15, 34, 0.8)";
    ctx.fillRect(x, floorBase - 6, w, 6);
    ctx.strokeStyle = "rgba(236, 72, 153, 0.3)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, floorBase - 6);
    ctx.lineTo(x + w, floorBase - 6);
    ctx.stroke();
    ctx.restore();

    // 2. Studio Acoustic Wall Foam Panels
    ctx.save();
    for (let px = x + 10; px < x + w - 20; px += 32) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.4)";
      ctx.strokeStyle = "rgba(236, 72, 153, 0.15)";
      ctx.lineWidth = 0.8;
      this.roundRect(ctx, px, y + 4, 24, h - 14, 2, true, true);
    }
    ctx.restore();

    // 3. Center Professional Studio Stage: Green Screen Backdrop & Lighting Rigs
    const stageX = x + w * 0.42;
    const stageW = w * 0.16;
    ctx.save();
    // Green Screen Cloth
    ctx.fillStyle = "#10b981";
    ctx.strokeStyle = "#34d399";
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, stageX, y + 6, stageW, h - 16, 4, true, true);
    // Green Screen Grid
    ctx.strokeStyle = "rgba(5, 150, 105, 0.4)";
    ctx.lineWidth = 0.5;
    ctx.strokeRect(stageX + 4, y + 10, stageW - 8, h - 24);

    // Studio Ring Light on Tripod (Left of Green Screen)
    const ringX = stageX - 12;
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(ringX, floorBase - 8);
    ctx.lineTo(ringX - 4, floorBase);
    ctx.moveTo(ringX, floorBase - 8);
    ctx.lineTo(ringX + 4, floorBase);
    ctx.moveTo(ringX, floorBase - 8);
    ctx.lineTo(ringX, y + 16);
    ctx.stroke();
    // Glowing Ring
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "#ffffff";
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(ringX, y + 14, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();
    ctx.restore();

    // Studio Softbox Light on Tripod (Right of Green Screen)
    const softX = stageX + stageW + 12;
    ctx.save();
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(softX, floorBase - 8);
    ctx.lineTo(softX - 4, floorBase);
    ctx.moveTo(softX, floorBase - 8);
    ctx.lineTo(softX + 4, floorBase);
    ctx.moveTo(softX, floorBase - 8);
    ctx.lineTo(softX, y + 18);
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.shadowColor = "rgba(236, 72, 153, 0.5)";
    ctx.shadowBlur = 10;
    this.roundRect(ctx, softX - 6, y + 10, 12, 10, 2, true, true);
    ctx.restore();

    // 4. Studio Camera Rig on Professional Fluid Tripod (Facing Green Screen)
    const camX = stageX + stageW / 2;
    ctx.save();
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(camX, floorBase - 8);
    ctx.lineTo(camX - 6, floorBase);
    ctx.moveTo(camX, floorBase - 8);
    ctx.lineTo(camX + 6, floorBase);
    ctx.moveTo(camX, floorBase - 8);
    ctx.lineTo(camX, floorBase - 22);
    ctx.stroke();
    // 4K Cinema Camera Body & Lens
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = "#ec4899";
    ctx.fillRect(camX - 6, floorBase - 28, 12, 7);
    ctx.strokeRect(camX - 6, floorBase - 28, 12, 7);
    ctx.fillStyle = "#0284c7";
    ctx.fillRect(camX - 2, floorBase - 32, 4, 4);
    // Red Tally Recording LED
    const isRec = (now * 0.004) % 2 > 1;
    ctx.fillStyle = isRec ? "#ef4444" : "#7f1d1d";
    ctx.fillRect(camX + 3, floorBase - 27, 2, 2);
    ctx.restore();

    // 5. Studio Wall Neon Sign: "🎬 BEJO MULTIMEDIA & VIDEO STUDIO"
    ctx.save();
    const signX = x + w * 0.50;
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.strokeStyle = "rgba(236, 72, 153, 0.6)";
    ctx.lineWidth = 1;
    this.roundRect(ctx, signX - 62, y + 2, 124, 12, 3, true, true);
    ctx.fillStyle = "#f472b6";
    ctx.font = "bold 6.5px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText("🎬 BEJO MULTIMEDIA & VIDEO STUDIO", signX, y + 10.5);
    ctx.restore();

    // 6. Creator Espresso Brewer & Hydration Counter on Corner (x + w * 0.95)
    const kitchX = x + w * 0.95;
    ctx.save();
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#ec4899";
    ctx.lineWidth = 1;
    this.roundRect(ctx, kitchX - 10, floorBase - 22, 20, 16, 2, true, true);
    // Water Gallon
    ctx.fillStyle = "rgba(14, 165, 233, 0.85)";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(kitchX - 4, floorBase - 29, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Espresso brewer
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = "#f59e0b";
    ctx.fillRect(kitchX + 2, floorBase - 30, 6, 8);
    ctx.strokeRect(kitchX + 2, floorBase - 30, 6, 8);
    ctx.restore();
  }

  // --- LANTAI 1: PUSAT DATA, SECURITY & LAB IOT INTERIOR ---
  drawFloor1Interior(ctx, x, y, w, h, now) {
    const floorBase = y + h;

    // 1. Anti-Static Raised Floor Tiles (Dark Cyan Tech Grid)
    ctx.save();
    ctx.fillStyle = "rgba(12, 74, 110, 0.25)";
    ctx.fillRect(x, floorBase - 6, w, 6);
    ctx.strokeStyle = "rgba(14, 165, 233, 0.35)";
    ctx.lineWidth = 1;
    for (let px = x; px < x + w; px += 24) {
      ctx.beginPath();
      ctx.moveTo(px, floorBase - 6);
      ctx.lineTo(px, floorBase);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Real Data Center Server Rack (Far Right Corner)
    const rackX = x + w * 0.92;
    const rackW = 28;
    const rackH = h - 6;
    ctx.save();
    ctx.fillStyle = "#020617";
    ctx.strokeStyle = "rgba(56, 189, 248, 0.6)";
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, rackX - rackW / 2, y + 4, rackW, rackH, 4, true, true);

    // Server Units & Blinking LED Diodes
    const unitH = 6;
    const units = Math.floor((rackH - 10) / unitH);
    for (let u = 0; u < units; u++) {
      const uy = y + 8 + u * unitH;
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(rackX - rackW / 2 + 3, uy, rackW - 6, unitH - 1.5);

      // Blinking LEDs
      const isBlink1 = ((now * 0.005 + u * 1.5) % 2) > 1;
      const isBlink2 = ((now * 0.008 + u * 2.1) % 2) > 1;
      ctx.fillStyle = isBlink1 ? "#10b981" : "#065f46"; // Green
      ctx.fillRect(rackX - rackW / 2 + 5, uy + 1.5, 2, 2);
      ctx.fillStyle = isBlink2 ? "#00f2fe" : "#0369a1"; // Cyan
      ctx.fillRect(rackX - rackW / 2 + 9, uy + 1.5, 2, 2);
      ctx.fillStyle = (u % 3 === 0 && isBlink1) ? "#f43f5e" : "#881337"; // Red
      ctx.fillRect(rackX - rackW / 2 + 13, uy + 1.5, 2, 2);
    }
    ctx.restore();

    // 3. Wall Security Cyber Shield Decal
    const shieldX = x + w * 0.46;
    ctx.save();
    ctx.strokeStyle = "rgba(249, 115, 22, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(shieldX - 12, y + 6);
    ctx.lineTo(shieldX + 12, y + 6);
    ctx.lineTo(shieldX + 10, y + 20);
    ctx.lineTo(shieldX, y + 26);
    ctx.lineTo(shieldX - 10, y + 20);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // 4. Floor 1 Data Center Water Cooler & Green Tea Station at x + w * 0.12
    const cool1X = x + w * 0.12;
    ctx.save();
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1;
    this.roundRect(ctx, cool1X - 6, floorBase - 26, 12, 20, 2, true, true);
    // Dispenser Basin & Taps
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(cool1X - 4, floorBase - 18, 8, 7);
    ctx.fillStyle = "#ef4444"; ctx.fillRect(cool1X - 3, floorBase - 17, 2, 2.5);
    ctx.fillStyle = "#00f2fe"; ctx.fillRect(cool1X + 1, floorBase - 17, 2, 2.5);
    // Blue Gallon Jug
    ctx.fillStyle = "rgba(14, 165, 233, 0.85)";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cool1X, floorBase - 32, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Gallon Bubble
    const f1BubY = floorBase - 31 - ((now * 0.015) % 6);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(cool1X - 1, f1BubY, 1, 0, Math.PI * 2); ctx.fill();
    // Green Tea Box on Side
    ctx.fillStyle = "#10b981";
    ctx.fillRect(cool1X + 8, floorBase - 18, 5, 8);
    ctx.restore();
  }

  // --- LANTAI B [KHUSUS]: GRAND CYBER REST LOUNGE & GUDANG LOGISTIK ---
  drawFloorBInterior(ctx, x, y, w, h, now) {
    const floorBase = y + h;

    // 1. Luxury Warm Parquet Floor on Lounge (x to x + w * 0.74)
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.95)";
    ctx.fillRect(x, floorBase - 8, w, 8);
    // Warm Carpet Rug on Lounge Zone
    const loungeW = w * 0.72;
    ctx.fillStyle = "rgba(14, 116, 144, 0.2)";
    ctx.strokeStyle = "rgba(0, 242, 254, 0.35)";
    ctx.lineWidth = 1;
    this.roundRect(ctx, x + 6, floorBase - 8, loungeW, 8, 3, true, true);
    ctx.restore();

    // 2. Neon Wall Sign: "💤 GRAND CYBER REST & WELLNESS LOUNGE"
    ctx.save();
    const signX = x + loungeW * 0.44;
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.strokeStyle = "rgba(16, 185, 129, 0.6)";
    ctx.lineWidth = 1;
    this.roundRect(ctx, signX - 70, y + 2, 140, 12, 3, true, true);
    ctx.fillStyle = "#34d399";
    ctx.font = "bold 6.5px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText("💤 GRAND CYBER REST & WELLNESS LOUNGE", signX, y + 10.5);
    ctx.restore();

    // 3. Futuristic Cold Drink Vending Machine at x + w * 0.05
    const vendX = x + w * 0.05;
    const vendW = 22;
    const vendH = h - 14;
    ctx.save();
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = "#a855f7";
    ctx.lineWidth = 1.2;
    this.roundRect(ctx, vendX - vendW / 2, y + 10, vendW, vendH, 4, true, true);
    ctx.fillStyle = "rgba(168, 85, 247, 0.25)";
    ctx.fillRect(vendX - vendW / 2 + 3, y + 15, vendW - 6, vendH * 0.45);
    const canColors = ["#ef4444", "#3b82f6", "#10b981", "#f59e0b"];
    canColors.forEach((col, ci) => {
      ctx.fillStyle = col;
      ctx.fillRect(vendX - vendW / 2 + 4 + (ci % 2) * 7, y + 18 + Math.floor(ci / 2) * 7, 5, 5);
    });
    ctx.fillStyle = "#f43f5e";
    ctx.font = "bold 4.5px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText("DRINKS", vendX, y + 14);
    ctx.restore();

    // 4. Double Office Water Gallon Coolers (Aqua Dingin & Panas) at x + w * 0.12
    const coolX = x + w * 0.12;
    ctx.save();
    ctx.fillStyle = "#cbd5e1";
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1;
    this.roundRect(ctx, coolX - 8, floorBase - 28, 16, 20, 2, true, true);
    // Dispenser Basin
    ctx.fillStyle = "#334155";
    ctx.fillRect(coolX - 6, floorBase - 20, 12, 7);
    // Taps
    ctx.fillStyle = "#ef4444"; ctx.fillRect(coolX - 5, floorBase - 19, 2.5, 3);
    ctx.fillStyle = "#10b981"; ctx.fillRect(coolX - 1, floorBase - 19, 2.5, 3);
    ctx.fillStyle = "#38bdf8"; ctx.fillRect(coolX + 3, floorBase - 19, 2.5, 3);
    // Dual Translucent Blue Gallon Jugs
    ctx.fillStyle = "rgba(14, 165, 233, 0.85)";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(coolX - 3, floorBase - 34, 5.5, 0, Math.PI * 2);
    ctx.arc(coolX + 4, floorBase - 34, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Bubbles
    const bub1Y = floorBase - 32 - ((now * 0.015) % 6);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(coolX, bub1Y, 1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 5px sans-serif";
    ctx.fillText("AQUA", coolX, floorBase - 41);
    ctx.restore();

    // 5. Luxury Extra-Wide L-Sofa at x + w * 0.22
    const sofaX = x + w * 0.22;
    ctx.save();
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = "#00f2fe";
    ctx.lineWidth = 1.2;
    this.roundRect(ctx, sofaX - 26, floorBase - 26, 52, 13, 3, true, true);
    ctx.fillStyle = "#1e293b";
    this.roundRect(ctx, sofaX - 26, floorBase - 15, 52, 8, 3, true, false);
    // Cushions & Pillows
    ctx.fillStyle = "#00f2fe";
    ctx.fillRect(sofaX - 23, floorBase - 22, 7, 7);
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(sofaX + 16, floorBase - 22, 7, 7);
    ctx.restore();

    // 6. Low Glass Coffee Table with Steaming Mugs at x + w * 0.35
    const tableX = x + w * 0.35;
    ctx.save();
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(tableX - 11, floorBase - 10, 2, 6);
    ctx.fillRect(tableX + 9, floorBase - 10, 2, 6);
    ctx.fillStyle = "rgba(56, 189, 248, 0.4)";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1;
    this.roundRect(ctx, tableX - 15, floorBase - 13, 30, 4, 1.5, true, true);
    // Steaming Mug
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(tableX - 8, floorBase - 17, 4, 4);
    const steamY = floorBase - 19 - ((now * 0.01) % 4);
    ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
    ctx.fillRect(tableX - 7, steamY, 1, 1.5);
    // Donut plate
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(tableX + 2, floorBase - 15, 7, 2);
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath(); ctx.arc(tableX + 5.5, floorBase - 16, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 7. Dual Ergonomic Bean Bags (Coral & Violet) at x + w * 0.43 & 0.49
    [
      { x: x + w * 0.43, col1: "#ea580c", col2: "#fb923c" },
      { x: x + w * 0.49, col1: "#7c3aed", col2: "#a78bfa" }
    ].forEach(b => {
      ctx.save();
      ctx.fillStyle = b.col1;
      ctx.strokeStyle = b.col2;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(b.x, floorBase - 12, 11, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // 8. Futuristic Sleeping Pod Capsule at x + w * 0.58
    const podX = x + w * 0.58;
    ctx.save();
    ctx.fillStyle = "#090d16";
    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 1.2;
    this.roundRect(ctx, podX - 16, floorBase - 28, 32, 22, 6, true, true);
    // Sleeping Capsule Soft Cyan Breathing Light
    const podGlow = 0.25 + Math.sin(now * 0.002) * 0.15;
    ctx.fillStyle = `rgba(0, 242, 254, ${podGlow})`;
    this.roundRect(ctx, podX - 13, floorBase - 25, 26, 16, 4, true, false);
    ctx.fillStyle = "#10b981";
    ctx.font = "bold 5px 'JetBrains Mono', monospace";
    ctx.fillText("NAP POD", podX, floorBase - 15);
    ctx.restore();

    // 9. 4K Smart Ambient TV Screen at x + w * 0.68
    const tvX = x + w * 0.68;
    ctx.save();
    ctx.fillStyle = "#020617";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1.2;
    this.roundRect(ctx, tvX - 16, y + 8, 32, 19, 2, true, true);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(tvX - 14, y + 10, 28, 15);
    for (let bar = 0; bar < 6; bar++) {
      const bh = 3 + Math.sin(now * 0.005 + bar) * 4;
      ctx.fillStyle = bar % 2 === 0 ? "#00f2fe" : "#a855f7";
      ctx.fillRect(tvX - 12 + bar * 4.5, y + 23 - bh, 3, bh);
    }
    ctx.restore();

    // ==========================================
    // 10. KARIS LOGISTICS & DISPATCH STATION (x + w * 0.77 to x + w * 0.98)
    // ==========================================
    const logX = x + w * 0.77;
    const logW = w * 0.21;
    ctx.save();
    ctx.save();
    ctx.beginPath();
    ctx.rect(logX, floorBase - 8, logW, 8);
    ctx.clip();
    for (let sx = logX - 20; sx < logX + logW + 20; sx += 14) {
      ctx.fillStyle = "#eab308";
      ctx.beginPath();
      ctx.moveTo(sx, floorBase);
      ctx.lineTo(sx + 7, floorBase - 8);
      ctx.lineTo(sx + 14, floorBase - 8);
      ctx.lineTo(sx + 7, floorBase);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Stacks of Delivery Packages (WhatsApp, Telegram, Email Logistics)
    const crateX = logX + 18;
    ctx.fillStyle = "#78350f";
    ctx.fillRect(crateX - 16, floorBase - 12, 32, 4);
    // Box 1: WhatsApp
    ctx.fillStyle = "#b45309";
    ctx.fillRect(crateX - 14, floorBase - 26, 14, 14);
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(crateX - 14, floorBase - 20, 14, 2.5);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 5px sans-serif";
    ctx.fillText("WA", crateX - 7, floorBase - 21);

    // Box 2: Telegram
    ctx.fillStyle = "#d97706";
    ctx.fillRect(crateX + 1, floorBase - 28, 15, 16);
    ctx.fillStyle = "#0284c7";
    ctx.fillRect(crateX + 1, floorBase - 21, 15, 2.5);
    ctx.fillStyle = "#ffffff";
    ctx.fillText("TG", crateX + 8, floorBase - 22);

    // Logistics Parcel Chute
    ctx.fillStyle = "#334155";
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 1;
    this.roundRect(ctx, x + w * 0.93, y + 8, 18, h - 16, 3, true, true);
    ctx.fillStyle = "#0284c7";
    ctx.font = "bold 5px sans-serif";
    ctx.fillText("CHUTE", x + w * 0.93 + 9, y + 16);
    ctx.restore();
  }

  drawFloorWindows(ctx, x, y, w, h, floorNum) {
    const cols = 5;
    const pad = 6;
    const winW = (w - (cols - 1) * pad) / cols;
    ctx.save();
    for (let c = 0; c < cols; c++) {
      const wx = x + c * (winW + pad);
      ctx.fillStyle = "rgba(2, 6, 23, 0.65)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.12)";
      ctx.lineWidth = 1;
      ctx.fillRect(wx, y, winW, h);
      ctx.strokeRect(wx, y, winW, h);

      // Distant city silhouette in window
      ctx.fillStyle = "rgba(14, 165, 233, 0.08)";
      ctx.fillRect(wx + 2, y + h * 0.45, winW - 4, h * 0.55);
    }
    ctx.restore();
  }

  drawEmptyChair(ctx, cx, cy, botColor) {
    ctx.save();
    // Swivel chair backrest & seat
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = botColor || "#475569";
    ctx.lineWidth = 1;
    this.roundRect(ctx, cx - 8, cy - 26, 16, 13, 3, true, true);
    ctx.fillStyle = "#0f172a";
    this.roundRect(ctx, cx - 9, cy - 14, 18, 5, 2, true, false);
    // Stand & wheels
    ctx.fillStyle = "#64748b";
    ctx.fillRect(cx - 1.5, cy - 9, 3, 5);
    ctx.fillRect(cx - 6, cy - 4, 12, 2);
    ctx.restore();
  }

  // --- DRAW CHARACTER SPRITE / 2D AVATAR ---
  drawCharacter(ctx, char, now) {
    if (char.id === "dewa" && this.dewaAlpha <= 0) return;

    const floorIdx = 4 - char.yFloor;
    const fy = this.buildingY + floorIdx * this.floorHeight;
    const usableW = this.buildingWidth - 90; // leave space for elevator

    // Actual moving coordinate
    const currentX = (char.currentXRel !== undefined) ? char.currentXRel : char.xRel;
    char.xRel = currentX;

    const deskX = this.buildingX + 20 + usableW * (char.savedHomeXRel !== undefined ? char.savedHomeXRel : char.homeXRel);
    const charX = this.buildingX + 20 + usableW * currentX;
    const cy = fy + this.floorHeight - 24; // floor base

    ctx.save();

    // Dewa Celestial Fade & Aura
    if (char.id === "dewa") {
      ctx.globalAlpha = this.dewaAlpha;
      // Golden Halo
      const haloPulse = 18 + Math.sin(now * 0.005) * 4;
      ctx.shadowColor = "#f59e0b";
      ctx.shadowBlur = haloPulse;
      ctx.strokeStyle = "#fcd34d";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(charX, cy - 54, 16, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Interactive Pulse / Ring if active
    const isWorking = char.status === "working" || (this.state === "working" && this.activeBotId === char.id);
    const isAway = Math.abs(charX - deskX) > 12;

    if (isWorking) {
      const pulse = 10 + Math.sin(now * 0.008) * 5;
      ctx.shadowColor = char.color;
      ctx.shadowBlur = pulse;
    }

    // Desk & Computer Setup: Fixed at home workstation
    const homeFloor = (char.savedYFloor !== undefined ? char.savedYFloor : (char.homeFloor || char.floor));
    if (char.yFloor === homeFloor) {
      this.drawDeskAndSetup(ctx, deskX, cy, char, isWorking && !isAway, now);
      if (isAway && char.id !== "dewa") {
        this.drawEmptyChair(ctx, deskX, cy, char.color);
      }
    }

    // Character Body / Avatar - Walks across the floor to charX
    this.drawAvatarBody(ctx, charX, cy, char, isWorking && !isAway, now);

    // Floating Name Pill Above Avatar
    this.drawNamePill(ctx, charX, cy - 64, char, isWorking);

    // Celebratory Floating Checkmark & Particle on Task Done
    const isDone = this.state === "done" && (this.activeBotId === char.id || char.id === "bejo");
    if (isDone) {
      const checkY = cy - 74 + Math.sin(now * 0.005) * 3;
      ctx.fillStyle = "#10b981";
      ctx.beginPath();
      ctx.arc(charX + 14, checkY, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(charX + 11, checkY);
      ctx.lineTo(charX + 13.5, checkY + 2.5);
      ctx.lineTo(charX + 17, checkY - 2.5);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawDeskAndSetup(ctx, cx, cy, char, isWorking, now) {
    if (char.id === "dewa") return; // Dewa floats on celestial portal

    ctx.save();

    // 1. BOS BEJO: EXECUTIVE MAHOGANY DESK & RED INTERCOM TELEPHONE
    if (char.id === "bejo") {
      // Mahogany Desk Body
      ctx.fillStyle = "#450a0a"; // Rich mahogany
      ctx.strokeStyle = "#f59e0b"; // Gold Trim
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, cx - 28, cy - 22, 56, 14, 3, true, true);
      // Desk Legs
      ctx.fillStyle = "#78350f";
      ctx.fillRect(cx - 25, cy - 8, 4, 8);
      ctx.fillRect(cx + 21, cy - 8, 4, 8);

      // Large Executive Monitor
      ctx.fillStyle = "#020617";
      ctx.strokeStyle = "#00f2fe";
      ctx.lineWidth = 1;
      this.roundRect(ctx, cx - 12, cy - 40, 24, 16, 2, true, true);
      // Monitor Screen: Command Dashboard
      ctx.fillStyle = isWorking ? "#00f2fe" : "rgba(0, 242, 254, 0.4)";
      ctx.fillRect(cx - 10, cy - 38, 20, 12);
      ctx.fillStyle = "#020617";
      ctx.font = "bold 5px 'JetBrains Mono', monospace";
      ctx.fillText("HQ GM", cx, cy - 30);
      // Monitor Stand
      ctx.fillStyle = "#64748b";
      ctx.fillRect(cx - 2, cy - 24, 4, 3);

      // RED & GOLD INTERCOM TELEPHONE
      const isCalling = this.activePrompt && this.state !== "idle";
      const phoneShake = isCalling ? Math.sin(now * 0.05) * 1.5 : 0;
      const phoneX = cx - 20 + phoneShake;
      // Phone Base
      ctx.fillStyle = "#dc2626"; // Crimson Red
      ctx.strokeStyle = "#fcd34d"; // Gold
      ctx.lineWidth = 1;
      ctx.fillRect(phoneX - 5, cy - 28, 10, 6);
      ctx.strokeRect(phoneX - 5, cy - 28, 10, 6);
      // Handset
      ctx.fillStyle = "#991b1b";
      ctx.fillRect(phoneX - 6, cy - 31, 12, 3);
      // Coiled Cord to Desk
      ctx.strokeStyle = "rgba(220, 38, 38, 0.6)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(phoneX - 4, cy - 25);
      ctx.lineTo(phoneX - 8, cy - 22);
      ctx.stroke();

      // Executive Coffee Mug
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(cx + 17, cy - 27, 5, 5);
      ctx.fillStyle = "#ffffff";
      // Steam animation
      const steamY = cy - 29 - ((now * 0.01) % 5);
      ctx.fillRect(cx + 18, steamY, 1, 1.5);
      ctx.restore();
      return;
    }

    // 2. NEXUS: TRIPLE-MONITOR DEV GOD STATION
    if (char.id === "nexus") {
      // Desk
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = "#a855f7";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, cx - 26, cy - 20, 52, 12, 3, true, true);
      ctx.fillStyle = "#334155";
      ctx.fillRect(cx - 23, cy - 8, 3, 8);
      ctx.fillRect(cx + 20, cy - 8, 3, 8);

      // Center Monitor: Matrix Terminal Code
      ctx.fillStyle = "#020617";
      ctx.strokeStyle = "#a855f7";
      ctx.lineWidth = 1;
      ctx.fillRect(cx - 9, cy - 36, 18, 14);
      ctx.strokeRect(cx - 9, cy - 36, 18, 14);
      // Matrix code lines
      ctx.fillStyle = isWorking ? "#10b981" : "#a855f7";
      for (let l = 0; l < 4; l++) {
        const lineOffset = (now * 0.02 + l * 4) % 10;
        ctx.fillRect(cx - 7, cy - 34 + lineOffset, 14, 1.2);
      }

      // Left Angled Monitor: VS Code
      ctx.save();
      ctx.translate(cx - 16, cy - 33);
      ctx.rotate(-0.15);
      ctx.fillStyle = "#020617";
      ctx.strokeStyle = "#38bdf8";
      ctx.fillRect(-6, -6, 12, 12);
      ctx.strokeRect(-6, -6, 12, 12);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();

      // Right Angled Monitor: PowerShell Terminal
      ctx.save();
      ctx.translate(cx + 16, cy - 33);
      ctx.rotate(0.15);
      ctx.fillStyle = "#020617";
      ctx.strokeStyle = "#eab308";
      ctx.fillRect(-6, -6, 12, 12);
      ctx.strokeRect(-6, -6, 12, 12);
      ctx.fillStyle = "#eab308";
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();

      // Purple Under-Desk RGB Glow
      ctx.shadowColor = "#a855f7";
      ctx.shadowBlur = 8;
      ctx.fillStyle = "rgba(168, 85, 247, 0.4)";
      ctx.fillRect(cx - 20, cy - 7, 40, 2);
      ctx.restore();
      return;
    }

    // 3. HUNTER: SECURITY BUG AUDITOR STATION (RADAR)
    if (char.id === "hunter") {
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, cx - 22, cy - 20, 44, 12, 3, true, true);
      ctx.fillStyle = "#334155";
      ctx.fillRect(cx - 20, cy - 8, 3, 8);
      ctx.fillRect(cx + 17, cy - 8, 3, 8);

      // Radar Monitor Screen
      ctx.fillStyle = "#020617";
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 1;
      ctx.fillRect(cx - 10, cy - 36, 20, 14);
      ctx.strokeRect(cx - 10, cy - 36, 20, 14);

      // Rotating Radar Sweep
      ctx.save();
      ctx.translate(cx, cy - 29);
      ctx.strokeStyle = "rgba(239, 68, 68, 0.4)";
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.stroke();
      // Sweep arm
      const sweepAngle = (now * 0.005) % (Math.PI * 2);
      ctx.strokeStyle = "#ef4444";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(sweepAngle) * 5.5, Math.sin(sweepAngle) * 5.5);
      ctx.stroke();
      // Bug blip
      ctx.fillStyle = isWorking ? "#f87171" : "#dc2626";
      ctx.fillRect(1, -2, 2, 2);
      ctx.restore();
      ctx.restore();
      return;
    }

    // 4. ARKA: BLUEPRINT & ARCHITECTURE DRAFTING TABLE
    if (char.id === "arka") {
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#eab308";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, cx - 22, cy - 20, 44, 12, 3, true, true);
      ctx.fillStyle = "#475569";
      ctx.fillRect(cx - 20, cy - 8, 3, 8);
      ctx.fillRect(cx + 17, cy - 8, 3, 8);

      // Blueprint Monitor (Modular Architecture Diagram)
      ctx.fillStyle = "#020617";
      ctx.strokeStyle = "#eab308";
      ctx.lineWidth = 1;
      ctx.fillRect(cx - 10, cy - 36, 20, 14);
      ctx.strokeRect(cx - 10, cy - 36, 20, 14);
      // Yellow Blueprint Blocks
      ctx.fillStyle = "#facc15";
      ctx.fillRect(cx - 7, cy - 33, 4, 4);
      ctx.fillRect(cx + 3, cy - 33, 4, 4);
      ctx.fillRect(cx - 2, cy - 27, 4, 4);
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(cx - 5, cy - 29);
      ctx.lineTo(cx, cy - 27);
      ctx.lineTo(cx + 5, cy - 29);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // 5. KREA: UI/UX & GRAPHIC TABLET STUDIO
    if (char.id === "krea") {
      ctx.fillStyle = "#1e1b4b";
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, cx - 22, cy - 20, 44, 12, 3, true, true);
      ctx.fillStyle = "#475569";
      ctx.fillRect(cx - 20, cy - 8, 3, 8);
      ctx.fillRect(cx + 17, cy - 8, 3, 8);

      // Creative Wide Monitor with Color Spectrum
      ctx.fillStyle = "#020617";
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 1;
      ctx.fillRect(cx - 11, cy - 36, 22, 14);
      ctx.strokeRect(cx - 11, cy - 36, 22, 14);
      // Canvas artwork preview
      const artGrad = ctx.createLinearGradient(cx - 9, cy - 34, cx + 9, cy - 24);
      artGrad.addColorStop(0, "#f43f5e");
      artGrad.addColorStop(0.5, "#a855f7");
      artGrad.addColorStop(1, "#00f2fe");
      ctx.fillStyle = artGrad;
      ctx.fillRect(cx - 9, cy - 34, 18, 10);

      // Angled Drawing Tablet on Desk
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = "#fb7185";
      ctx.lineWidth = 1;
      ctx.fillRect(cx - 16, cy - 18, 9, 7);
      ctx.strokeRect(cx - 16, cy - 18, 9, 7);
      ctx.restore();
      return;
    }

    // VIDI: VIDEO CLIPPER & MEDIA RETOUCHING STUDIO
    if (char.id === "vidi") {
      ctx.fillStyle = "#2d061c";
      ctx.strokeStyle = "#ec4899";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, cx - 22, cy - 20, 44, 12, 3, true, true);
      ctx.fillStyle = "#475569";
      ctx.fillRect(cx - 20, cy - 8, 3, 8);
      ctx.fillRect(cx + 17, cy - 8, 3, 8);

      // Main Ultrawide Video Editing Monitor (Timeline & Preview)
      ctx.fillStyle = "#020617";
      ctx.strokeStyle = "#ec4899";
      ctx.lineWidth = 1;
      ctx.fillRect(cx - 12, cy - 38, 24, 16);
      ctx.strokeRect(cx - 12, cy - 38, 24, 16);

      // Video Preview Window (Vertical 9:16 Frame inside Monitor)
      ctx.fillStyle = "#1e1b4b";
      ctx.fillRect(cx - 10, cy - 36, 9, 12);
      ctx.fillStyle = "#ec4899";
      ctx.fillRect(cx - 8, cy - 33, 5, 4);

      // Video Timeline & Multi-track Audio Waveform on Right
      ctx.fillStyle = "#09090b";
      ctx.fillRect(cx + 1, cy - 36, 9, 12);
      ctx.fillStyle = "#00f2fe"; // Video Track
      ctx.fillRect(cx + 2, cy - 34, 7, 2);
      ctx.fillStyle = "#f59e0b"; // Audio Track
      ctx.fillRect(cx + 2, cy - 30, 7, 2);
      ctx.fillStyle = "#a855f7"; // Subtitle Track
      ctx.fillRect(cx + 2, cy - 26, 7, 1.5);
      // Sweeping Timeline Playhead Line (Pink / Cyan)
      const playheadX = cx + 2 + ((now * 0.01) % 6);
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(playheadX, cy - 35);
      ctx.lineTo(playheadX, cy - 25);
      ctx.stroke();

      // Mini Clapperboard on Desk
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.8;
      ctx.fillRect(cx - 18, cy - 25, 7, 5);
      ctx.strokeRect(cx - 18, cy - 25, 7, 5);
      ctx.fillStyle = "#ec4899";
      ctx.fillRect(cx - 18, cy - 27, 7, 2);
      ctx.restore();
      return;
    }

    // 6. DOCU: DOCUMENT ARCHITECT (PDF/DOCX PRINTER & STAMP)
    if (char.id === "docu") {
      ctx.fillStyle = "#1e1b4b";
      ctx.strokeStyle = "#6366f1";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, cx - 22, cy - 20, 44, 12, 3, true, true);
      ctx.fillStyle = "#475569";
      ctx.fillRect(cx - 20, cy - 8, 3, 8);
      ctx.fillRect(cx + 17, cy - 8, 3, 8);

      // Document Monitor
      ctx.fillStyle = "#020617";
      ctx.strokeStyle = "#6366f1";
      ctx.lineWidth = 1;
      ctx.fillRect(cx - 10, cy - 36, 20, 14);
      ctx.strokeRect(cx - 10, cy - 36, 20, 14);
      // White Document Layout on Screen
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - 6, cy - 33, 12, 9);
      ctx.fillStyle = "#ef4444"; // PDF Red Header
      ctx.fillRect(cx - 6, cy - 33, 12, 2.5);

      // Mini PDF Printer on Desk Corner
      ctx.fillStyle = "#312e81";
      ctx.strokeStyle = "#818cf8";
      ctx.fillRect(cx + 12, cy - 24, 8, 6);
      ctx.strokeRect(cx + 12, cy - 24, 8, 6);
      // Paper Sheet Ejecting
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx + 13.5, cy - 27, 5, 4);
      ctx.restore();
      return;
    }

    // 7. ARIA: SPINNING WIREFRAME HOLOGRAM GLOBE
    if (char.id === "aria") {
      ctx.fillStyle = "#0c4a6e";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, cx - 22, cy - 20, 44, 12, 3, true, true);
      ctx.fillStyle = "#334155";
      ctx.fillRect(cx - 20, cy - 8, 3, 8);
      ctx.fillRect(cx + 17, cy - 8, 3, 8);

      // Search Terminal
      ctx.fillStyle = "#020617";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1;
      ctx.fillRect(cx - 10, cy - 36, 20, 14);
      ctx.strokeRect(cx - 10, cy - 36, 20, 14);
      // Web search feed
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(cx - 8, cy - 33, 16, 3);
      ctx.fillRect(cx - 8, cy - 28, 12, 2);

      // Floating Hologram Globe above desk
      const globeX = cx + 14;
      const globeY = cy - 32;
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.8)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(globeX, globeY, 6, 0, Math.PI * 2);
      ctx.stroke();
      // Spinning axis ellipse
      const globePhase = Math.sin(now * 0.004) * 5;
      ctx.beginPath();
      ctx.ellipse(globeX, globeY, Math.abs(globePhase) + 1, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.restore();
      return;
    }

    // 8. VERA: FIREWALL SECURITY SHIELD BARRIER
    if (char.id === "vera") {
      ctx.fillStyle = "#431407";
      ctx.strokeStyle = "#f97316";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, cx - 22, cy - 20, 44, 12, 3, true, true);
      ctx.fillStyle = "#334155";
      ctx.fillRect(cx - 20, cy - 8, 3, 8);
      ctx.fillRect(cx + 17, cy - 8, 3, 8);

      // Security Monitor
      ctx.fillStyle = "#020617";
      ctx.strokeStyle = "#f97316";
      ctx.lineWidth = 1;
      ctx.fillRect(cx - 10, cy - 36, 20, 14);
      ctx.strokeRect(cx - 10, cy - 36, 20, 14);
      // Shield Emblem on Screen
      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy - 32);
      ctx.lineTo(cx + 4, cy - 32);
      ctx.lineTo(cx + 3, cy - 27);
      ctx.lineTo(cx, cy - 25);
      ctx.lineTo(cx - 3, cy - 27);
      ctx.closePath();
      ctx.fill();

      // Glowing Orange Firewall Barrier Dome around workstation
      if (isWorking) {
        ctx.strokeStyle = "rgba(249, 115, 22, 0.65)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 2]);
        ctx.beginPath();
        ctx.arc(cx, cy - 24, 22, Math.PI, 0);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
      return;
    }

    // 9. LEDGER: HARDWARE WORKBENCH (BREADBOARD & OSCILLOSCOPE)
    if (char.id === "ledger") {
      ctx.fillStyle = "#064e3b";
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, cx - 22, cy - 20, 44, 12, 3, true, true);
      ctx.fillStyle = "#334155";
      ctx.fillRect(cx - 20, cy - 8, 3, 8);
      ctx.fillRect(cx + 17, cy - 8, 3, 8);

      // Mini Oscilloscope Monitor (Live Green Sine Wave)
      ctx.fillStyle = "#020617";
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 1;
      ctx.fillRect(cx - 10, cy - 36, 20, 14);
      ctx.strokeRect(cx - 10, cy - 36, 20, 14);
      // Oscilloscope Sine Wave
      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let ox = 0; ox < 16; ox++) {
        const oy = Math.sin((ox + now * 0.01) * 0.8) * 3;
        if (ox === 0) ctx.moveTo(cx - 8 + ox, cy - 29 + oy);
        else ctx.lineTo(cx - 8 + ox, cy - 29 + oy);
      }
      ctx.stroke();

      // Mini Breadboard with ESP32 & Jumper Wires
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - 18, cy - 18, 7, 5);
      // Flashing LEDs on breadboard
      const ledBlink = Math.sin(now * 0.01) > 0;
      ctx.fillStyle = ledBlink ? "#22c55e" : "#ef4444";
      ctx.fillRect(cx - 17, cy - 17, 2, 2);
      ctx.restore();
      return;
    }

    // 10. KARIS: LOGISTICS DISPATCH & SCANNER STATION
    if (char.id === "karis") {
      ctx.fillStyle = "#1e3a8a";
      ctx.strokeStyle = "#3b82f6";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, cx - 22, cy - 20, 44, 12, 3, true, true);
      ctx.fillStyle = "#334155";
      ctx.fillRect(cx - 20, cy - 8, 3, 8);
      ctx.fillRect(cx + 17, cy - 8, 3, 8);

      // Logistics Dispatch Screen
      ctx.fillStyle = "#020617";
      ctx.strokeStyle = "#3b82f6";
      ctx.lineWidth = 1;
      ctx.fillRect(cx - 10, cy - 36, 20, 14);
      ctx.strokeRect(cx - 10, cy - 36, 20, 14);
      // Barcode lines on screen
      ctx.fillStyle = "#ffffff";
      for (let b = 0; b < 6; b++) {
        ctx.fillRect(cx - 7 + b * 2.5, cy - 33, 1.2, 8);
      }

      // Handheld Barcode Laser Scanner with Red Aiming Beam
      ctx.fillStyle = "#374151";
      ctx.fillRect(cx + 13, cy - 24, 6, 4);
      if (isWorking) {
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx + 19, cy - 22);
        ctx.lineTo(cx + 26, cy - 18);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // Default Fallback Workstation
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = char.color + "88";
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, cx - 20, cy - 20, 40, 12, 3, true, true);
    ctx.fillStyle = "#334155";
    ctx.fillRect(cx - 18, cy - 8, 3, 8);
    ctx.fillRect(cx + 15, cy - 8, 3, 8);
    ctx.restore();
  }

  // --- DETAILED CHARACTER SPRITES & ANIMATED ACTIONS ---
  drawAvatarBody(ctx, cx, cy, char, isWorking, now) {
    ctx.save();

    // 1. HUMAN-LIKE LIFELIKE ANIMATIONS (BREATHING, BLINKING, WALKING STRIDE)
    const isWalking = char.state === "walking";
    const isLounge = char.state === "lounge";
    const isGalon = char.state === "galon";

    // A. Natural sinusoidal breathing (chest & shoulder micro-movements)
    const breathSpeed = isLounge ? 0.0018 : 0.0028;
    const breathCycle = Math.sin(now * breathSpeed + char.xRel * 9);
    const chestRise = breathCycle * (isLounge ? 2.0 : 1.4);

    // B. Natural typing cadence with burst pauses
    const burstPhase = (now * 0.0015 + char.xRel * 4) % 3;
    const isBurst = isWorking && burstPhase < 2.0;
    const workTypingBob = isBurst ? Math.sin(now * 0.038) * 1.5 : (isWorking ? Math.sin(now * 0.01) * 0.4 : 0);

    // C. Natural footstep vertical bounce when walking
    const walkStepBob = isWalking ? Math.abs(Math.sin(char.walkCycle)) * 2.6 : 0;

    // D. Reclining posture shift when at lounge
    const loungeDrop = isLounge ? 3.5 : 0;

    const bodyY = cy - 28 + (isWalking ? -walkStepBob : (isWorking ? workTypingBob : chestRise)) + loungeDrop;

    // E. Natural Asynchronous Double-Blinking (Single & Double Blinks)
    const blinkClock = (now * 0.0009 + char.xRel * 13) % 4.2;
    const isBlinking = !isLounge && ((blinkClock > 4.05) || (blinkClock > 3.75 && blinkClock < 3.84));

    // F. Micro gaze shift while working/thinking
    const gazeX = isWorking ? (Math.sin(now * 0.004 + char.xRel * 3) > 0.2 ? 0.8 : -0.8) : 0;

    // Skin & Hair Tones
    const skinTone = char.id === "dewa" ? "#fef08a" : "#fed7aa";
    const darkSuit = "#0f172a";

    // G. Realistic Human Walking Legs & Articulated Footwear
    if (isWalking && char.id !== "dewa") {
      const legStride = Math.sin(char.walkCycle) * 6.5;
      const legLift1 = Math.max(0, -Math.cos(char.walkCycle) * 4.2);
      const legLift2 = Math.max(0, Math.cos(char.walkCycle) * 4.2);

      // Pants legs with knee bend
      ctx.fillStyle = char.id === "karis" ? "#1e3a8a" : "#0f172a";
      ctx.fillRect(cx - 5 + (char.facing > 0 ? legStride : -legStride), cy - 14 - legLift1, 3.5, 9);
      ctx.fillRect(cx + 2 - (char.facing > 0 ? legStride : -legStride), cy - 14 - legLift2, 3.5, 9);

      // Articulated shoes with white sneaker sole
      ctx.fillStyle = "#020617";
      ctx.fillRect(cx - 6 + (char.facing > 0 ? legStride : -legStride), cy - 5 - legLift1, 5, 3.5);
      ctx.fillRect(cx + 1 - (char.facing > 0 ? legStride : -legStride), cy - 5 - legLift2, 5, 3.5);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - 6 + (char.facing > 0 ? legStride : -legStride), cy - 3 - legLift1, 5, 1);
      ctx.fillRect(cx + 1 - (char.facing > 0 ? legStride : -legStride), cy - 3 - legLift2, 5, 1);
    }

    // H. Realistic Human Drinking Animation at Water Gallon Dispenser
    if (isGalon && char.id !== "dewa") {
      const drinkCycle = (now * 0.001) % 4.2;
      const isFilling = drinkCycle < 1.3;
      const isDrinking = drinkCycle >= 1.3 && drinkCycle < 3.2;

      const cupX = cx + (char.facing > 0 ? 8 : -11);

      if (isFilling) {
        // Hand pressing dispenser tap
        const cupY = cy - 20;
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 0.8;
        this.roundRect(ctx, cupX, cupY, 4.5, 6, 1, true, true);
        // Water filling level
        const fillH = Math.min(4, (drinkCycle / 1.3) * 4);
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(cupX + 0.5, cupY + 6 - fillH, 3.5, fillH);

        // Water Stream pouring from dispenser tap into cup
        ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cupX + 2, cupY - 7);
        ctx.lineTo(cupX + 2, cupY + 1);
        ctx.stroke();

        // Water splash droplet
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(cupX + 1.5, cupY, 1, 1);
      } else if (isDrinking) {
        // Cup raised to mouth & head tilted back
        const swallowPulse = Math.sin(now * 0.016) * 1.5;
        const cupY = bodyY - 11;
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 0.8;
        this.roundRect(ctx, cupX, cupY, 4.5, 6, 1, true, true);
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(cupX + 0.5, cupY + 1.5, 3.5, 3.5);

        // Throat swallowing motion indicator on neck
        ctx.fillStyle = skinTone;
        ctx.beginPath();
        ctx.arc(cx, bodyY - 6 + swallowPulse * 0.4, 2, 0, Math.PI * 2);
        ctx.fill();

        // Hydration sparkle
        const spark = Math.sin(now * 0.008) > 0.4;
        if (spark) {
          ctx.fillStyle = "#38bdf8";
          ctx.fillRect(cupX + 5, cupY - 2, 1.5, 1.5);
        }
      } else {
        // Cup lowered, relaxed hand
        const cupY = bodyY + 1;
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 0.8;
        this.roundRect(ctx, cupX, cupY, 4.5, 6, 1, true, true);
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(cupX + 0.5, cupY + 4, 3.5, 1.5);

        // Fresh hydration droplet floating up
        const dropPhase = (drinkCycle - 3.2);
        ctx.fillStyle = `rgba(56, 189, 248, ${1 - dropPhase})`;
        ctx.beginPath();
        ctx.arc(cx + 6, bodyY - 18 - dropPhase * 10, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // I. Lounge Relaxation: Floating zZz bubbles & Peaceful Resting Aura
    if (isLounge && char.id !== "dewa") {
      const zPhase1 = (now * 0.0012) % 1;
      const zPhase2 = (now * 0.0012 + 0.35) % 1;
      const zPhase3 = (now * 0.0012 + 0.70) % 1;

      // Multi-colored floating zZz bubbles
      ctx.fillStyle = `rgba(56, 189, 248, ${1 - zPhase1})`;
      ctx.font = "bold 7px 'JetBrains Mono', monospace";
      ctx.fillText("z", cx + 7 + Math.sin(now * 0.003) * 3, bodyY - 14 - zPhase1 * 20);

      ctx.fillStyle = `rgba(168, 85, 247, ${1 - zPhase2})`;
      ctx.font = "bold 8.5px 'JetBrains Mono', monospace";
      ctx.fillText("Z", cx + 13 + Math.cos(now * 0.003) * 3, bodyY - 18 - zPhase2 * 20);

      ctx.fillStyle = `rgba(245, 158, 11, ${1 - zPhase3})`;
      ctx.font = "bold 10px 'JetBrains Mono', monospace";
      ctx.fillText("Z", cx + 19 + Math.sin(now * 0.003 + 1) * 3, bodyY - 22 - zPhase3 * 20);

      // Relaxed sleeping aura ring around character
      ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, bodyY - 8, 14 + Math.sin(now * 0.002) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. CELESTIAL GOD: ABAH KIKI (DEWA)
    if (char.id === "dewa") {
      ctx.globalAlpha = this.dewaAlpha;

      // Flowing Celestial Golden Robes
      const robeGrad = ctx.createLinearGradient(cx - 14, bodyY - 6, cx + 14, bodyY + 16);
      robeGrad.addColorStop(0, "#f59e0b");
      robeGrad.addColorStop(0.5, "#fbbf24");
      robeGrad.addColorStop(1, "#d97706");
      ctx.fillStyle = robeGrad;
      ctx.beginPath();
      ctx.moveTo(cx - 10, bodyY - 4);
      ctx.lineTo(cx + 10, bodyY - 4);
      ctx.lineTo(cx + 14, bodyY + 14);
      ctx.lineTo(cx - 14, bodyY + 14);
      ctx.closePath();
      ctx.fill();

      // Golden Sash & Medallion
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - 1.5, bodyY - 2, 3, 14);
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(cx, bodyY + 5, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Head
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.arc(cx, bodyY - 14, 8.5, 0, Math.PI * 2);
      ctx.fill();

      // Venerable Divine Beard
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(cx - 5, bodyY - 10);
      ctx.lineTo(cx + 5, bodyY - 10);
      ctx.lineTo(cx, bodyY - 2);
      ctx.closePath();
      ctx.fill();

      // Eyes (Golden Glow)
      ctx.fillStyle = isBlinking ? "#b45309" : "#ffffff";
      ctx.fillRect(cx - 4, bodyY - 15, 2.5, isBlinking ? 1 : 2.5);
      ctx.fillRect(cx + 1.5, bodyY - 15, 2.5, isBlinking ? 1 : 2.5);

      // Resplendent 5-Spike Celestial Golden Crown
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.moveTo(cx - 9, bodyY - 20);
      ctx.lineTo(cx - 6, bodyY - 29);
      ctx.lineTo(cx - 2, bodyY - 23);
      ctx.lineTo(cx, bodyY - 31); // Center highest spire
      ctx.lineTo(cx + 2, bodyY - 23);
      ctx.lineTo(cx + 6, bodyY - 29);
      ctx.lineTo(cx + 9, bodyY - 20);
      ctx.closePath();
      ctx.fill();
      // Center Gem
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(cx, bodyY - 24, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Floating Celestial Sparkles
      for (let s = 0; s < 3; s++) {
        const sparkPhase = (now * 0.002 + s * 2) % 1;
        const sx = cx + Math.sin(now * 0.004 + s) * 18;
        const sy = bodyY - 10 - sparkPhase * 24;
        ctx.fillStyle = `rgba(254, 240, 138, ${1 - sparkPhase})`;
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.restore();
      return;
    }

    // 3. BOS BEJO (GENERAL MANAGER)
    if (char.id === "bejo") {
      const isCalling = this.activePrompt && this.state !== "idle";

      // Dark Executive Suit Body
      ctx.fillStyle = darkSuit;
      this.roundRect(ctx, cx - 11, bodyY - 5, 22, 17, 3, true, false);

      // Crisp White Shirt Collar
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(cx - 4, bodyY - 5);
      ctx.lineTo(cx, bodyY - 1);
      ctx.lineTo(cx + 4, bodyY - 5);
      ctx.closePath();
      ctx.fill();

      // Luminous Cyan Executive Tie
      ctx.fillStyle = "#00f2fe";
      ctx.fillRect(cx - 1.5, bodyY - 2, 3, 11);

      // Head
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.arc(cx, bodyY - 14, 8, 0, Math.PI * 2);
      ctx.fill();

      // Executive Slick Side-Parted Hair
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.arc(cx, bodyY - 16, 8.2, Math.PI * 0.8, Math.PI * 2.1);
      ctx.fill();
      // Hair wave
      ctx.fillRect(cx - 8, bodyY - 18, 5, 4);

      // Smart AR Cyber Glasses
      ctx.fillStyle = "rgba(0, 242, 254, 0.75)";
      ctx.fillRect(cx - 6, bodyY - 16, 5, 3);
      ctx.fillRect(cx + 1, bodyY - 16, 5, 3);
      ctx.strokeStyle = "#00f2fe";
      ctx.lineWidth = 0.5;
      ctx.strokeRect(cx - 6, bodyY - 16, 5, 3);
      ctx.strokeRect(cx + 1, bodyY - 16, 5, 3);
      ctx.beginPath();
      ctx.moveTo(cx - 1, bodyY - 15);
      ctx.lineTo(cx + 1, bodyY - 15);
      ctx.stroke();

      // PHONE ACTION OR TYPING ACTION
      if (isCalling) {
        // Arm holding red phone handset to ear!
        ctx.fillStyle = darkSuit;
        ctx.beginPath();
        ctx.moveTo(cx - 9, bodyY - 1);
        ctx.lineTo(cx - 14, bodyY - 11);
        ctx.lineTo(cx - 10, bodyY - 13);
        ctx.closePath();
        ctx.fill();
        // Red Handset at Ear
        ctx.fillStyle = "#dc2626";
        ctx.fillRect(cx - 14, bodyY - 17, 4, 8);
        ctx.fillStyle = "#991b1b";
        ctx.fillRect(cx - 16, bodyY - 19, 7, 3);
        ctx.fillRect(cx - 16, bodyY - 11, 7, 3);

        // Speaking mouth animation when calling
        const mouthOpen = Math.abs(Math.sin(now * 0.016)) * 2;
        ctx.fillStyle = "#7f1d1d";
        ctx.fillRect(cx - 1.5, bodyY - 9, 3, Math.max(1, mouthOpen));

        // Authoritative hand gesturing
        const handBob = Math.sin(now * 0.005) * 3;
        ctx.fillStyle = skinTone;
        ctx.fillRect(cx + 6, bodyY + 1 + handBob, 4, 3.5);
      } else {
        // Hands on executive desk with subtle breath pulse
        ctx.fillStyle = skinTone;
        ctx.fillRect(cx - 10, bodyY + 3, 4, 4);
        ctx.fillRect(cx + 6, bodyY + 3, 4, 4);
      }

      ctx.restore();
      return;
    }

    // 4. NEXUS (CODING GOD)
    if (char.id === "nexus") {
      // Techwear Purple Hoodie
      ctx.fillStyle = "#2e1065";
      this.roundRect(ctx, cx - 11, bodyY - 5, 22, 17, 3, true, false);

      // Neon Violet Hoodie Seams
      ctx.strokeStyle = "#a855f7";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - 6, bodyY - 5);
      ctx.lineTo(cx - 6, bodyY + 8);
      ctx.moveTo(cx + 6, bodyY - 5);
      ctx.lineTo(cx + 6, bodyY + 8);
      ctx.stroke();

      // Head
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.arc(cx, bodyY - 14, 8, 0, Math.PI * 2);
      ctx.fill();

      // Spiky Cyber Hair with Violet Tips
      ctx.fillStyle = "#1e1b4b";
      ctx.beginPath();
      ctx.moveTo(cx - 9, bodyY - 15);
      ctx.lineTo(cx - 11, bodyY - 24);
      ctx.lineTo(cx - 6, bodyY - 20);
      ctx.lineTo(cx - 3, bodyY - 26);
      ctx.lineTo(cx + 1, bodyY - 21);
      ctx.lineTo(cx + 6, bodyY - 25);
      ctx.lineTo(cx + 9, bodyY - 15);
      ctx.closePath();
      ctx.fill();

      // Glowing Cyber Headphones around neck
      ctx.fillStyle = "#a855f7";
      ctx.fillRect(cx - 9, bodyY - 8, 3, 5);
      ctx.fillRect(cx + 6, bodyY - 8, 3, 5);
      ctx.strokeStyle = "#c084fc";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, bodyY - 8, 8, 0, Math.PI);
      ctx.stroke();

      // Eyes
      if (isLounge) {
        ctx.strokeStyle = "#581c87";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx - 3, bodyY - 14, 2, Math.PI, 0);
        ctx.arc(cx + 3, bodyY - 14, 2, Math.PI, 0);
        ctx.stroke();
      } else {
        ctx.fillStyle = isBlinking ? "#581c87" : "#0f172a";
        ctx.fillRect(cx - 4 + gazeX, bodyY - 15, 2, isBlinking ? 1 : 2.5);
        ctx.fillRect(cx + 2 + gazeX, bodyY - 15, 2, isBlinking ? 1 : 2.5);
      }

      // Rapid Burst Typing Hands & Mouse Flick
      if (isWorking) {
        const burst = (now * 0.002) % 3 < 2.2 ? 1 : 0.2;
        const typeOffset1 = Math.sin(now * 0.045) * 2 * burst;
        const typeOffset2 = Math.cos(now * 0.045) * 2 * burst;
        const mouseFlick = (now * 0.001) % 2.5 > 1.8 ? 3 : 0;
        ctx.fillStyle = skinTone;
        ctx.fillRect(cx - 8, bodyY + 2 + typeOffset1, 4, 3);
        ctx.fillRect(cx + 4 + mouseFlick, bodyY + 2 + typeOffset2, 4, 3);

        // Floating Code Brackets Particles `{ ; }`
        const cPhase = (now * 0.003) % 1;
        ctx.fillStyle = `rgba(168, 85, 247, ${1 - cPhase})`;
        ctx.font = "bold 8px monospace";
        ctx.fillText("{;}", cx - 12, bodyY - 14 - cPhase * 16);
      } else {
        ctx.fillStyle = skinTone;
        ctx.fillRect(cx - 8, bodyY + 4, 4, 3);
        ctx.fillRect(cx + 4, bodyY + 4, 4, 3);
      }

      ctx.restore();
      return;
    }

    // 5. HUNTER (BUG HUNTER & SECURITY AUDITOR)
    if (char.id === "hunter") {
      // Crimson Trench Coat
      ctx.fillStyle = "#7f1d1d";
      this.roundRect(ctx, cx - 11, bodyY - 5, 22, 17, 3, true, false);

      // Black Lapel
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.moveTo(cx - 4, bodyY - 5);
      ctx.lineTo(cx, bodyY + 1);
      ctx.lineTo(cx + 4, bodyY - 5);
      ctx.closePath();
      ctx.fill();

      // Head
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.arc(cx, bodyY - 14, 8, 0, Math.PI * 2);
      ctx.fill();

      // Cyber Detective Fedora/Cap
      ctx.fillStyle = "#450a0a";
      ctx.fillRect(cx - 10, bodyY - 21, 20, 3);
      this.roundRect(ctx, cx - 7, bodyY - 26, 14, 7, 2, true, false);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(cx - 7, bodyY - 22, 14, 2);

      // Red Monocle Scanner on Right Eye
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx + 3, bodyY - 14, 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(239, 68, 68, 0.4)";
      ctx.fill();

      // Left Normal Eye
      if (isLounge) {
        ctx.strokeStyle = "#450a0a";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx - 4, bodyY - 14, 2, Math.PI, 0);
        ctx.stroke();
      } else {
        ctx.fillStyle = isBlinking ? "#450a0a" : "#0f172a";
        ctx.fillRect(cx - 5 + gazeX, bodyY - 15, 2, isBlinking ? 1 : 2.5);
      }

      // Digital Magnifying Glass & Code Scanning
      if (isWorking) {
        const lensBob = Math.sin(now * 0.006) * 4;
        ctx.fillStyle = skinTone;
        ctx.fillRect(cx - 8, bodyY + 3, 4, 3);
        ctx.fillRect(cx + 4, bodyY + 1 + lensBob * 0.5, 4, 3);
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx + 9, bodyY - 3 + lensBob, 3.5, 0, Math.PI * 2);
        ctx.moveTo(cx + 7, bodyY - 1 + lensBob);
        ctx.lineTo(cx + 5, bodyY + 3 + lensBob * 0.5);
        ctx.stroke();

        // Laser scan line onto monitor
        ctx.strokeStyle = "rgba(239, 68, 68, 0.6)";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(cx + 9, bodyY - 3 + lensBob);
        ctx.lineTo(cx + 1, cy - 28 + lensBob);
        ctx.stroke();
      } else {
        ctx.fillStyle = skinTone;
        ctx.fillRect(cx - 8, bodyY + 3, 4, 3);
        ctx.fillRect(cx + 4, bodyY + 2, 4, 3);
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx + 10, bodyY - 2, 3, 0, Math.PI * 2);
        ctx.moveTo(cx + 8, bodyY);
        ctx.lineTo(cx + 6, bodyY + 3);
        ctx.stroke();
      }

      ctx.restore();
      return;
    }

    // 6. ARKA (SOFTWARE ARCHITECT & QA BUILD)
    if (char.id === "arka") {
      // Tech Vest over Dark Shirt
      ctx.fillStyle = "#1e293b";
      this.roundRect(ctx, cx - 11, bodyY - 5, 22, 17, 3, true, false);
      // Gold Hi-Vis Vest Panels
      ctx.fillStyle = "#eab308";
      ctx.fillRect(cx - 11, bodyY - 4, 5, 14);
      ctx.fillRect(cx + 6, bodyY - 4, 5, 14);

      // Head
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.arc(cx, bodyY - 14, 8, 0, Math.PI * 2);
      ctx.fill();

      // Yellow Hard Hat with Silver Reflective Stripe
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(cx, bodyY - 18, 9, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(cx - 11, bodyY - 18, 22, 3);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - 8, bodyY - 21, 16, 2);

      // Eyes
      if (isLounge) {
        ctx.strokeStyle = "#713f12";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx - 3, bodyY - 13.5, 2, Math.PI, 0);
        ctx.arc(cx + 3, bodyY - 13.5, 2, Math.PI, 0);
        ctx.stroke();
      } else {
        ctx.fillStyle = isBlinking ? "#713f12" : "#0f172a";
        ctx.fillRect(cx - 4 + gazeX, bodyY - 14, 2, isBlinking ? 1 : 2.5);
        ctx.fillRect(cx + 2 + gazeX, bodyY - 14, 2, isBlinking ? 1 : 2.5);
      }

      // Hands holding Blueprint Stylus & Drafting
      if (isWorking) {
        const draftStroke = Math.sin(now * 0.02) * 2;
        ctx.fillStyle = skinTone;
        ctx.fillRect(cx - 8, bodyY + 3, 4, 3);
        ctx.fillRect(cx + 4 + draftStroke * 0.5, bodyY + 1, 4, 3);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(cx + 7 + draftStroke * 0.5, bodyY - 2, 1.5, 6);
      } else {
        ctx.fillStyle = skinTone;
        ctx.fillRect(cx - 8, bodyY + 3, 4, 3);
        ctx.fillRect(cx + 5, bodyY + 2, 4, 3);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(cx + 8, bodyY - 1, 1.5, 6);
      }

      ctx.restore();
      return;
    }

    // 7. KREA (UI/UX & WEB DESIGNER)
    if (char.id === "krea") {
      // Magenta/Pink Creative Hoodie
      ctx.fillStyle = "#9f1239";
      this.roundRect(ctx, cx - 11, bodyY - 5, 22, 17, 3, true, false);

      // Head
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.arc(cx, bodyY - 14, 8, 0, Math.PI * 2);
      ctx.fill();

      // Stylish Rose-Pink Bob Haircut with Bangs
      ctx.fillStyle = "#f43f5e";
      ctx.beginPath();
      ctx.arc(cx, bodyY - 17, 9, Math.PI * 0.8, Math.PI * 2.2);
      ctx.fill();
      ctx.fillRect(cx - 9, bodyY - 17, 4, 10);
      ctx.fillRect(cx + 5, bodyY - 17, 4, 10);
      ctx.fillRect(cx - 6, bodyY - 19, 12, 3); // Bangs

      // Artist Round Glasses
      ctx.strokeStyle = "#fda4af";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx - 3.5, bodyY - 14, 3, 0, Math.PI * 2);
      ctx.arc(cx + 3.5, bodyY - 14, 3, 0, Math.PI * 2);
      ctx.stroke();

      // Eyes
      if (isLounge) {
        ctx.strokeStyle = "#881337";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx - 3.5, bodyY - 14.5, 2, Math.PI, 0);
        ctx.arc(cx + 3.5, bodyY - 14.5, 2, Math.PI, 0);
        ctx.stroke();
      } else {
        ctx.fillStyle = isBlinking ? "#881337" : "#0f172a";
        ctx.fillRect(cx - 4 + gazeX, bodyY - 15, 2, isBlinking ? 1 : 2);
        ctx.fillRect(cx + 2 + gazeX, bodyY - 15, 2, isBlinking ? 1 : 2);
      }

      // Stylus Pen in Hand with Fluid Artistic Motion
      if (isWorking) {
        const artX = Math.cos(now * 0.008) * 3;
        const artY = Math.sin(now * 0.008) * 2;
        ctx.fillStyle = skinTone;
        ctx.fillRect(cx - 8, bodyY + 3, 4, 3);
        ctx.fillRect(cx + 3 + artX, bodyY + 1 + artY, 4, 3);
        ctx.fillStyle = "#fb7185";
        ctx.fillRect(cx + 6 + artX, bodyY - 2 + artY, 2, 7);

        // Glowing spark trail at pen tip
        ctx.fillStyle = "rgba(244, 63, 94, 0.9)";
        ctx.beginPath();
        ctx.arc(cx + 7 + artX, bodyY + 5 + artY, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = skinTone;
        ctx.fillRect(cx - 8, bodyY + 3, 4, 3);
        ctx.fillRect(cx + 4, bodyY + 2, 4, 3);
        ctx.fillStyle = "#fb7185";
        ctx.fillRect(cx + 7, bodyY - 1, 2, 7);
      }

      ctx.restore();
      return;
    }

    // VIDI (LEAD VIDEO CLIPPER & PHOTO RETOUCHER)
    if (char.id === "vidi") {
      // Cyber Neon Magenta & Dark Violet Hoodie
      ctx.fillStyle = "#831843";
      this.roundRect(ctx, cx - 11, bodyY - 5, 22, 17, 3, true, false);

      // Cyber Studio Headset around neck
      ctx.strokeStyle = "#00f2fe";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, bodyY - 6, 8, 0, Math.PI);
      ctx.stroke();
      ctx.fillStyle = "#ec4899";
      ctx.fillRect(cx - 9, bodyY - 8, 3, 4);
      ctx.fillRect(cx + 6, bodyY - 8, 3, 4);

      // Head
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.arc(cx, bodyY - 14, 8, 0, Math.PI * 2);
      ctx.fill();

      // Backward Cyber Snapback Cap (Neon Pink with Cyan Peak)
      ctx.fillStyle = "#ec4899";
      ctx.beginPath();
      ctx.arc(cx, bodyY - 16, 8.5, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(cx - 10, bodyY - 17, 20, 2.5);
      // Cap Peak backwards
      ctx.fillStyle = "#00f2fe";
      ctx.fillRect(cx + (char.facing > 0 ? -12 : 7), bodyY - 17, 5, 2);

      // Eyes
      if (isLounge) {
        ctx.strokeStyle = "#ec4899";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx - 3, bodyY - 14, 2, Math.PI, 0);
        ctx.arc(cx + 3, bodyY - 14, 2, Math.PI, 0);
        ctx.stroke();
      } else {
        ctx.fillStyle = isBlinking ? "#500724" : "#0f172a";
        ctx.fillRect(cx - 4 + gazeX, bodyY - 15, 2, isBlinking ? 1 : 2.5);
        ctx.fillRect(cx + 2 + gazeX, bodyY - 15, 2, isBlinking ? 1 : 2.5);
      }

      // Video Scissor Cutter & Timeline Playhead Scrubbing
      if (isWorking) {
        const scrubOffset = Math.sin(now * 0.007) * 4;
        ctx.fillStyle = skinTone;
        ctx.fillRect(cx - 8, bodyY + 3 + (Math.sin(now * 0.03) > 0 ? -1 : 0), 4, 3);
        ctx.fillRect(cx + 4 + scrubOffset, bodyY + 1, 4, 3);

        // Video Scissor Tool
        ctx.strokeStyle = "#ec4899";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx + 6 + scrubOffset, bodyY - 1);
        ctx.lineTo(cx + 9 + scrubOffset, bodyY + 4);
        ctx.moveTo(cx + 9 + scrubOffset, bodyY - 1);
        ctx.lineTo(cx + 6 + scrubOffset, bodyY + 4);
        ctx.stroke();

        // Glowing Audio Waveform Aura
        ctx.strokeStyle = "rgba(236, 72, 153, 0.75)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let w = -12; w <= 12; w += 4) {
          const waveH = Math.sin(now * 0.02 + w) * 3.5;
          ctx.moveTo(cx + w, bodyY - 22);
          ctx.lineTo(cx + w, bodyY - 22 - waveH);
        }
        ctx.stroke();
      } else {
        ctx.fillStyle = skinTone;
        ctx.fillRect(cx - 8, bodyY + 3, 4, 3);
        ctx.fillRect(cx + 4, bodyY + 2, 4, 3);
        ctx.strokeStyle = "#ec4899";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx + 6, bodyY);
        ctx.lineTo(cx + 9, bodyY + 5);
        ctx.moveTo(cx + 9, bodyY);
        ctx.lineTo(cx + 6, bodyY + 5);
        ctx.stroke();
      }

      ctx.restore();
      return;
    }

    // 8. DOCU (DOCUMENT ARCHITECT: PDF/DOCX)
    if (char.id === "docu") {
      // Formal Indigo Suit
      ctx.fillStyle = "#312e81";
      this.roundRect(ctx, cx - 11, bodyY - 5, 22, 17, 3, true, false);

      // White Shirt & Silver Tie
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(cx - 4, bodyY - 5);
      ctx.lineTo(cx, bodyY);
      ctx.lineTo(cx + 4, bodyY - 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(cx - 1, bodyY - 1, 2, 9);

      // Gold Quill in Breast Pocket
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(cx - 8, bodyY - 2, 1.5, 4);

      // Head
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.arc(cx, bodyY - 14, 8, 0, Math.PI * 2);
      ctx.fill();

      // Neat Rapi Dark Indigo Hair
      ctx.fillStyle = "#1e1b4b";
      ctx.beginPath();
      ctx.arc(cx, bodyY - 16, 8.5, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();

      // Thin Wireframe Glasses
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 0.8;
      ctx.strokeRect(cx - 6, bodyY - 16, 4.5, 3);
      ctx.strokeRect(cx + 1.5, bodyY - 16, 4.5, 3);

      // Eyes
      if (isLounge) {
        ctx.strokeStyle = "#1e1b4b";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx - 3.5, bodyY - 14.5, 2, Math.PI, 0);
        ctx.arc(cx + 3.5, bodyY - 14.5, 2, Math.PI, 0);
        ctx.stroke();
      } else {
        ctx.fillStyle = isBlinking ? "#1e1b4b" : "#0f172a";
        ctx.fillRect(cx - 5 + gazeX, bodyY - 15, 2, isBlinking ? 1 : 2);
        ctx.fillRect(cx + 2.5 + gazeX, bodyY - 15, 2, isBlinking ? 1 : 2);
      }

      // Hands holding Paper Document & Official Stamp
      if (isWorking) {
        const stampDrop = Math.max(0, Math.sin(now * 0.018) * 3.5);
        ctx.fillStyle = skinTone;
        ctx.fillRect(cx - 7, bodyY + 3, 4, 3);
        ctx.fillRect(cx + 3, bodyY + 2 - stampDrop, 4, 3);
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(cx + 4.5, bodyY - 2 - stampDrop, 2, 4);
      } else {
        ctx.fillStyle = skinTone;
        ctx.fillRect(cx - 7, bodyY + 3, 4, 3);
        ctx.fillRect(cx + 3, bodyY + 3, 4, 3);
      }

      ctx.restore();
      return;
    }

    // 9. ARIA (LEAD DATA RESEARCHER)
    if (char.id === "aria") {
      // Navy & Sky Blue Lab Coat
      ctx.fillStyle = "#075985";
      this.roundRect(ctx, cx - 11, bodyY - 5, 22, 17, 3, true, false);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(cx - 1.5, bodyY - 5, 3, 14);

      // Head
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.arc(cx, bodyY - 14, 8, 0, Math.PI * 2);
      ctx.fill();

      // High Ponytail Hairstyle
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(cx, bodyY - 16, 8.5, Math.PI * 0.8, Math.PI * 2.2);
      ctx.fill();
      // Ponytail bun
      ctx.beginPath();
      ctx.arc(cx + 7, bodyY - 21, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Sky Blue Data Visor over Forehead
      ctx.fillStyle = "rgba(56, 189, 248, 0.75)";
      ctx.fillRect(cx - 7, bodyY - 17, 14, 3.5);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 0.8;
      ctx.strokeRect(cx - 7, bodyY - 17, 14, 3.5);

      // Eyes
      if (isLounge) {
        ctx.strokeStyle = "#0369a1";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx - 3, bodyY - 13.5, 2, Math.PI, 0);
        ctx.arc(cx + 3, bodyY - 13.5, 2, Math.PI, 0);
        ctx.stroke();
      } else {
        ctx.fillStyle = isBlinking ? "#0369a1" : "#0f172a";
        ctx.fillRect(cx - 4 + gazeX, bodyY - 14, 2, isBlinking ? 1 : 2.5);
        ctx.fillRect(cx + 2 + gazeX, bodyY - 14, 2, isBlinking ? 1 : 2.5);
      }

      // Hands navigating hologram globe
      if (isWorking) {
        const holoWave = Math.sin(now * 0.008) * 2.5;
        ctx.fillStyle = skinTone;
        ctx.fillRect(cx - 8, bodyY + 2 + holoWave, 4, 3);
        ctx.fillRect(cx + 4, bodyY + 2 - holoWave, 4, 3);
      } else {
        ctx.fillStyle = skinTone;
        ctx.fillRect(cx - 8, bodyY + 3, 4, 3);
        ctx.fillRect(cx + 4, bodyY + 2, 4, 3);
      }

      ctx.restore();
      return;
    }

    // 10. VERA (CHIEF SECURITY OFFICER)
    if (char.id === "vera") {
      // Tactical Security Vest
      ctx.fillStyle = "#c2410c";
      this.roundRect(ctx, cx - 11, bodyY - 5, 22, 17, 3, true, false);

      // Silver Shield Badge
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.moveTo(cx - 3, bodyY - 1);
      ctx.lineTo(cx + 3, bodyY - 1);
      ctx.lineTo(cx + 2.5, bodyY + 3);
      ctx.lineTo(cx, bodyY + 5);
      ctx.lineTo(cx - 2.5, bodyY + 3);
      ctx.closePath();
      ctx.fill();

      // Head
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.arc(cx, bodyY - 14, 8, 0, Math.PI * 2);
      ctx.fill();

      // Short Sharp Tactical Haircut
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.arc(cx, bodyY - 16, 8.5, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();

      // Alert Tactical Eyes
      if (isLounge) {
        ctx.strokeStyle = "#7c2d12";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx - 3, bodyY - 14.5, 2, Math.PI, 0);
        ctx.arc(cx + 3, bodyY - 14.5, 2, Math.PI, 0);
        ctx.stroke();
      } else {
        ctx.fillStyle = isBlinking ? "#7c2d12" : "#0f172a";
        ctx.fillRect(cx - 4 + gazeX, bodyY - 15, 2, isBlinking ? 1 : 2);
        ctx.fillRect(cx + 2 + gazeX, bodyY - 15, 2, isBlinking ? 1 : 2);
      }

      // Hands in Ready Posture & Security Console Typing
      if (isWorking) {
        const tapV = Math.sin(now * 0.03) * 1.5;
        ctx.fillStyle = skinTone;
        ctx.fillRect(cx - 9, bodyY + 2 + tapV, 4, 3.5);
        ctx.fillRect(cx + 5, bodyY + 2 - tapV, 4, 3.5);
      } else {
        ctx.fillStyle = skinTone;
        ctx.fillRect(cx - 9, bodyY + 3, 4, 4);
        ctx.fillRect(cx + 5, bodyY + 3, 4, 4);
      }

      ctx.restore();
      return;
    }

    // 11. LEDGER (HARDWARE & IOT LAB)
    if (char.id === "ledger") {
      // Emerald Green Technician Shirt
      ctx.fillStyle = "#047857";
      this.roundRect(ctx, cx - 11, bodyY - 5, 22, 17, 3, true, false);

      // Screwdriver in Chest Pocket
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(cx + 4, bodyY - 3, 1.5, 4);

      // Head
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.arc(cx, bodyY - 14, 8, 0, Math.PI * 2);
      ctx.fill();

      // Messy Engineer Hair
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.arc(cx, bodyY - 16, 8.5, Math.PI * 0.8, Math.PI * 2.2);
      ctx.fill();
      ctx.fillRect(cx - 7, bodyY - 20, 4, 3);
      ctx.fillRect(cx + 3, bodyY - 21, 4, 3);

      // Eyes
      if (isLounge) {
        ctx.strokeStyle = "#064e3b";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx - 3, bodyY - 14, 2, Math.PI, 0);
        ctx.arc(cx + 3, bodyY - 14, 2, Math.PI, 0);
        ctx.stroke();
      } else {
        ctx.fillStyle = isBlinking ? "#064e3b" : "#0f172a";
        ctx.fillRect(cx - 4 + gazeX, bodyY - 15, 2, isBlinking ? 1 : 2.5);
        ctx.fillRect(cx + 2 + gazeX, bodyY - 15, 2, isBlinking ? 1 : 2.5);
      }

      // Hardware test probe & multimeter probe
      if (isWorking) {
        const probeV = Math.sin(now * 0.02) * 1.5;
        ctx.fillStyle = skinTone;
        ctx.fillRect(cx - 9, bodyY + 3, 4, 3);
        ctx.fillRect(cx + 4, bodyY + 1 + probeV, 4, 3);
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(cx + 6, bodyY + 4 + probeV, 1.5, 5);
        const isSpark = Math.sin(now * 0.01) > 0.6;
        if (isSpark) {
          ctx.fillStyle = "#fef08a";
          ctx.fillRect(cx + 6, bodyY + 9 + probeV, 2, 2);
        }
      } else {
        ctx.fillStyle = skinTone;
        ctx.fillRect(cx - 9, bodyY + 3, 4, 3);
        ctx.fillRect(cx + 4, bodyY + 2, 4, 3);
        ctx.fillStyle = "#10b981";
        ctx.fillRect(cx - 10, bodyY + 2, 2.5, 3.5);
      }

      ctx.restore();
      return;
    }

    // 12. KARIS (OMNI DISPATCHER)
    if (char.id === "karis") {
      // Orange Cargo Logistics Vest
      ctx.fillStyle = "#ea580c";
      this.roundRect(ctx, cx - 11, bodyY - 5, 22, 17, 3, true, false);

      // Two Silver Reflective Safety Stripes
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(cx - 11, bodyY - 1, 22, 2.5);
      ctx.fillRect(cx - 11, bodyY + 6, 22, 2.5);

      // Dark Cross-Body Bag Strap
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - 8, bodyY - 5);
      ctx.lineTo(cx + 8, bodyY + 12);
      ctx.stroke();

      // Head
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.arc(cx, bodyY - 14, 8, 0, Math.PI * 2);
      ctx.fill();

      // Sapphire Blue Dispatch Cap Worn Tilted
      ctx.fillStyle = "#1d4ed8";
      ctx.fillRect(cx - 10, bodyY - 21, 20, 5);
      ctx.fillStyle = "#1e3a8a"; // Visor
      ctx.fillRect(cx + 2, bodyY - 18, 9, 2.5);

      // Cheerful Eyes
      if (isLounge) {
        ctx.strokeStyle = "#9a3412";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx - 3, bodyY - 13.5, 2, Math.PI, 0);
        ctx.arc(cx + 3, bodyY - 13.5, 2, Math.PI, 0);
        ctx.stroke();
      } else {
        ctx.fillStyle = isBlinking ? "#9a3412" : "#0f172a";
        ctx.fillRect(cx - 4 + gazeX, bodyY - 14, 2, isBlinking ? 1 : 2.5);
        ctx.fillRect(cx + 2 + gazeX, bodyY - 14, 2, isBlinking ? 1 : 2.5);
      }

      // Handheld Scanner & Logistics Dispatch
      if (isWorking) {
        const scanTilt = Math.sin(now * 0.005) * 3;
        ctx.fillStyle = skinTone;
        ctx.fillRect(cx - 8, bodyY + 3, 4, 3);
        ctx.fillRect(cx + 4, bodyY + 1, 4, 3);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(cx + 7, bodyY - 1, 4, 5);
        ctx.strokeStyle = "rgba(239, 68, 68, 0.85)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx + 9, bodyY + 3);
        ctx.lineTo(cx + 18, bodyY + 10 + scanTilt);
        ctx.stroke();
      } else {
        ctx.fillStyle = skinTone;
        ctx.fillRect(cx - 8, bodyY + 3, 4, 4);
        ctx.fillRect(cx + 4, bodyY + 3, 4, 4);
      }

      ctx.restore();
      return;
    }

    // Fallback Generic Body
    ctx.fillStyle = char.color;
    this.roundRect(ctx, cx - 10, bodyY - 4, 20, 16, 4, true, false);
    ctx.fillStyle = skinTone;
    ctx.beginPath();
    ctx.arc(cx, bodyY - 14, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawNamePill(ctx, cx, y, char, isWorking) {
    const text = char.name.split(" ")[1] || char.name;
    ctx.font = "bold 9px 'JetBrains Mono', monospace";
    const tw = ctx.measureText(text).width;

    ctx.fillStyle = isWorking ? char.color : "rgba(15, 23, 42, 0.85)";
    ctx.strokeStyle = char.color;
    ctx.lineWidth = 1;
    this.roundRect(ctx, cx - tw / 2 - 5, y, tw + 10, 14, 4, true, true);

    ctx.fillStyle = isWorking ? "#0f172a" : "#f1f5f9";
    ctx.textAlign = "center";
    ctx.fillText(text, cx, y + 10);
  }

  // --- AUTOMATED TRANSPARENT ELEVATOR ---
  drawElevator(ctx, now) {
    const bx = this.buildingX + this.buildingWidth - 54;
    const by = this.buildingY + 8;
    const ew = 36;
    const eh = this.buildingHeight - 16;
    const floorH = this.floorHeight;

    ctx.save();

    // 1. Elevator Shaft Glass Structure
    ctx.fillStyle = "rgba(2, 6, 23, 0.88)";
    ctx.strokeStyle = "rgba(0, 242, 254, 0.35)";
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, bx, by, ew, eh, 6, true, true);

    // Mechanical Pulley Gear at the Top
    const gearX = bx + ew / 2;
    const gearY = by + 10;
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(gearX, gearY, 7, 0, Math.PI * 2);
    ctx.stroke();
    // Gear teeth rotation when moving
    const isMoving = this.elevatorState === "moving";
    const gearRot = (now * (isMoving ? 0.008 : 0.001)) % (Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(gearX + Math.cos(gearRot) * 7, gearY + Math.sin(gearRot) * 7);
    ctx.lineTo(gearX - Math.cos(gearRot) * 7, gearY - Math.sin(gearRot) * 7);
    ctx.stroke();

    // Steel Tension Cables
    ctx.strokeStyle = "rgba(148, 163, 184, 0.5)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(gearX - 3, by + 14);
    ctx.lineTo(gearX - 3, by + eh);
    ctx.moveTo(gearX + 3, by + 14);
    ctx.lineTo(gearX + 3, by + eh);
    ctx.stroke();

    // Floor Markers along Shaft (4, 3, 2, 1, B)
    [4, 3, 2, 1, 0].forEach((f, fi) => {
      const my = by + 14 + fi * floorH;
      ctx.fillStyle = (f === this.elevatorCurrentFloor) ? "#00f2fe" : "rgba(0, 242, 254, 0.3)";
      ctx.font = "bold 6px 'JetBrains Mono', monospace";
      ctx.fillText(f === 0 ? "B" : f, bx + 5, my);
    });

    // Elevator Capsule Position (Smooth Vertical Transit)
    const capY = by + 14 + this.elevatorY;

    // Capsule Glass Body
    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.strokeStyle = isMoving ? "#38bdf8" : "#00f2fe";
    ctx.lineWidth = 2;
    this.roundRect(ctx, bx + 3, capY, ew - 6, 42, 5, true, true);

    // Warm Interior Light
    ctx.fillStyle = isMoving ? "rgba(0, 242, 254, 0.28)" : "rgba(251, 191, 36, 0.22)";
    ctx.fillRect(bx + 6, capY + 8, ew - 12, 26);

    // Passenger / Logistics Cargo Silhouette inside
    ctx.fillStyle = "rgba(56, 189, 248, 0.45)";
    ctx.fillRect(bx + ew / 2 - 4, capY + 18, 8, 14);
    ctx.beginPath();
    ctx.arc(bx + ew / 2, capY + 14, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Animated Sliding Doors
    const doorSlide = (this.elevatorDoorState || 0) * ((ew - 10) / 2);
    ctx.fillStyle = "rgba(30, 41, 59, 0.92)";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1;
    // Left Door Leaf
    ctx.fillRect(bx + 5 - doorSlide, capY + 8, (ew - 10) / 2, 26);
    ctx.strokeRect(bx + 5 - doorSlide, capY + 8, (ew - 10) / 2, 26);
    // Right Door Leaf
    ctx.fillRect(bx + ew / 2 + doorSlide, capY + 8, (ew - 10) / 2, 26);
    ctx.strokeRect(bx + ew / 2 + doorSlide, capY + 8, (ew - 10) / 2, 26);

    // Digital Floor Indicator Header inside Capsule
    const currentFlNum = 4 - Math.round(this.elevatorY / Math.max(1, floorH));
    const flLabel = currentFlNum === 0 ? "B" : `${currentFlNum}`;
    ctx.fillStyle = "#00f2fe";
    ctx.font = "bold 6.5px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(`FL ${flLabel}`, bx + ew / 2, capY + 6);

    // Directional Arrow LED
    const targetY = (4 - this.elevatorTargetFloor) * floorH;
    const isMovingDown = isMoving && (targetY > this.elevatorY);
    const isMovingUp = isMoving && (targetY < this.elevatorY);
    if (isMovingDown) {
      ctx.fillStyle = "#f59e0b";
      ctx.fillText("▼", bx + ew / 2, capY + 39);
    } else if (isMovingUp) {
      ctx.fillStyle = "#10b981";
      ctx.fillText("▲", bx + ew / 2, capY + 39);
    } else {
      ctx.fillStyle = "#10b981";
      ctx.fillRect(bx + ew / 2 - 3, capY + 37, 6, 1.5); // Open / Ready bar
    }

    ctx.restore();
  }

  // --- PIXEL-ART ANIMATED WORKFLOW PIPELINE ---
  drawPixelWorkflow(ctx, now) {
    const isWorking = this.state === "working";
    const isDone = this.state === "done";
    if (!isWorking && !isDone) return;

    ctx.save();
    const bx = this.buildingX;
    const usableW = this.buildingWidth - 90;
    const tubeX = bx + usableW + 12;
    const tubeY = this.buildingY + 12;
    const tubeH = this.buildingHeight - 24;

    // 1. Vertical Pneumatic Glass Tube Conduit
    ctx.strokeStyle = "rgba(0, 242, 254, 0.4)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(tubeX, tubeY, 8, tubeH);
    ctx.fillStyle = "rgba(2, 6, 23, 0.6)";
    ctx.fillRect(tubeX, tubeY, 8, tubeH);

    // Metallic tube joint collars at each floor
    for (let f = 0; f < 5; f++) {
      const jy = tubeY + f * this.floorHeight;
      ctx.fillStyle = "#00f2fe";
      ctx.fillRect(tubeX - 2, jy, 12, 3);
    }

    // 2. Animated Workflow Data Canister Zipping Vertically
    const activeChar = this.characters.find(c => c.id === this.activeBotId) || this.characters[1];
    const targetFloor = activeChar ? activeChar.yFloor : 3;
    const startY = tubeY + 16;
    const endY = tubeY + (4 - targetFloor) * this.floorHeight + 20;

    if (isWorking) {
      const cycle = (now * 0.002) % 1;
      const canisterY = startY + (endY - startY) * cycle;

      // Glowing Data Canister
      ctx.fillStyle = "#f59e0b";
      ctx.shadowColor = "#f59e0b";
      ctx.shadowBlur = 8;
      this.roundRect(ctx, tubeX + 1, canisterY, 6, 10, 2, true, false);

      // Trailing Glow Particles
      for (let p = 1; p <= 3; p++) {
        ctx.fillStyle = `rgba(245, 158, 11, ${0.8 - p * 0.25})`;
        ctx.fillRect(tubeX + 2, canisterY - p * 3, 4, 2);
      }
      ctx.shadowBlur = 0;

      // Active Bot Pixel Status HUD Badge
      const botFloorIdx = 4 - activeChar.yFloor;
      const botFy = this.buildingY + botFloorIdx * this.floorHeight;
      const botX = bx + 20 + usableW * (activeChar.currentXRel !== undefined ? activeChar.currentXRel : activeChar.xRel);
      const botY = botFy + this.floorHeight - 24;

      const badgeLabels = {
        nexus: "💻 [NEXUS: WRITING CODE]",
        hunter: "🐞 [HUNTER: AUDITING VULN]",
        arka: "🏗️ [ARKA: BUILD ARCHITECTURE]",
        docu: "📄 [DOCU: RENDERING PDF]",
        aria: "🔍 [ARIA: SCRAPING WEB]",
        vera: "🛡️ [VERA: VALIDATING DATA]",
        ledger: "⚙️ [LEDGER: SYSTEM TELEMETRY]",
        karis: "📨 [KARIS: DISPATCHING PACKAGE]",
        vidi: "🎬 [VIDI: EDITING VIDEO]",
        krea: "🎨 [KREA: DESIGNING UI]",
        bejo: "👔 [BEJO: COORDINATING SQUAD]"
      };

      const label = badgeLabels[activeChar.id] || "⚡ [EXECUTING WORKFLOW]";
      const hudY = botY - 78;

      ctx.font = "bold 7px 'JetBrains Mono', monospace";
      const textW = ctx.measureText(label).width;

      // Retro Pixel HUD Box
      ctx.fillStyle = "rgba(2, 6, 23, 0.95)";
      ctx.strokeStyle = activeChar.color || "#00f2fe";
      ctx.lineWidth = 1.2;
      this.roundRect(ctx, botX - textW / 2 - 8, hudY - 9, textW + 16, 15, 3, true, true);

      // Corner Pixel Accents
      ctx.fillStyle = activeChar.color || "#00f2fe";
      ctx.fillRect(botX - textW / 2 - 9, hudY - 10, 2, 2);
      ctx.fillRect(botX + textW / 2 + 7, hudY - 10, 2, 2);
      ctx.fillRect(botX - textW / 2 - 9, hudY + 5, 2, 2);
      ctx.fillRect(botX + textW / 2 + 7, hudY + 5, 2, 2);

      // Text with Pulsing Color
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.fillText(label, botX, hudY + 2);

      // Pixel Typing Sparks Floating Upwards
      for (let sp = 0; sp < 4; sp++) {
        const sparkPhase = (now * 0.003 + sp * 0.25) % 1;
        const spX = botX + Math.sin(now * 0.008 + sp * 2) * 14;
        const spY = botY - 32 - sparkPhase * 20;
        const colors = ["#00f2fe", "#facc15", "#a855f7", "#10b981"];
        ctx.fillStyle = colors[sp % colors.length];
        ctx.fillRect(spX, spY, 2, 2);
      }
    } else if (isDone) {
      // Confetti & Celebration Sparkles over active floor
      for (let c = 0; c < 8; c++) {
        const phase = (now * 0.0015 + c * 0.15) % 1;
        const confettiX = bx + 40 + (c * 60) % usableW;
        const confettiY = this.buildingY + (4 - targetFloor) * this.floorHeight + phase * this.floorHeight;
        const colors = ["#facc15", "#10b981", "#00f2fe", "#ec4899", "#a855f7"];
        ctx.fillStyle = colors[c % colors.length];
        ctx.fillRect(confettiX, confettiY, 2.5, 2.5);
      }
    }

    ctx.restore();
  }

  // --- UTILITY: ROUNDED RECTANGLE ---
  roundRect(ctx, x, y, w, h, r, fill, stroke) {
    if (w < 2 * r) r = w / 2;
    if (h < 2 * r) r = h / 2;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  }

  // --- HTML SPEECH BUBBLES ---
  setupSpeechBubblesHTML() {
    this.bubbleContainer = document.getElementById("officeSpeechBubbles");
    if (!this.bubbleContainer) {
      this.bubbleContainer = document.createElement("div");
      this.bubbleContainer.id = "officeSpeechBubbles";
      this.bubbleContainer.className = "absolute inset-0 pointer-events-none z-20 overflow-hidden";
      this.container.appendChild(this.bubbleContainer);
    }

    this.speechBubbles = this.characters.map((char, idx) => {
      const bubble = document.createElement("div");
      bubble.id = `speech_bubble_${char.id}`;
      bubble.className = "speech-bubble absolute pointer-events-auto max-w-[280px] bg-slate-950/95 backdrop-blur-xl border border-cyan-500/50 rounded-2xl p-3 shadow-2xl text-xs transition-all duration-300 transform scale-90 opacity-0 -translate-x-1/2 -translate-y-full";
      bubble.style.display = "none";

      bubble.innerHTML = `
        <div class="relative">
          <div class="flex items-center justify-between border-b border-slate-800 pb-1.5 mb-1.5">
            <span class="font-extrabold text-[11px]" style="color: ${char.color}">${char.name}</span>
            <span class="text-[9px] font-mono text-slate-400">Lantai ${char.floor === 0 ? 'B' : char.floor}</span>
          </div>
          <div class="speech-text text-slate-200 text-[11px] leading-relaxed">${char.dialogue}</div>
          <div class="absolute left-1/2 -bottom-3 -translate-x-1/2 w-3 h-3 bg-slate-950 border-r border-b border-cyan-500/50 transform rotate-45"></div>
        </div>
      `;
      this.bubbleContainer.appendChild(bubble);
      return { element: bubble, charIndex: idx };
    });
  }

  updateSpeechBubblesPosition() {
    if (!this.speechBubbles) return;
    const usableW = this.buildingWidth - 90;

    this.speechBubbles.forEach((bObj) => {
      if (!bObj || bObj.element.style.display === "none") return;
      const char = this.characters[bObj.charIndex];
      const floorIdx = 4 - char.yFloor;
      const fy = this.buildingY + floorIdx * this.floorHeight;
      const curX = (char.currentXRel !== undefined) ? char.currentXRel : char.xRel;
      const cx = this.buildingX + 20 + usableW * curX;
      const cy = fy + this.floorHeight - 65 - this.cameraY;

      bObj.element.style.left = `${Math.max(140, Math.min(this.width - 140, cx))}px`;
      bObj.element.style.top = `${Math.max(60, Math.min(this.height - 40, cy))}px`;
    });
  }

  showSpeech(charIndex, text) {
    if (!this.speechBubbles) return;
    this.speechBubbles.forEach(b => {
      b.element.style.display = "none";
      b.element.classList.remove("opacity-100", "scale-100");
      b.element.classList.add("opacity-0", "scale-90");
    });

    if (charIndex >= 0 && charIndex < this.speechBubbles.length) {
      const target = this.speechBubbles[charIndex];
      const textElem = target.element.querySelector(".speech-text");
      if (textElem && text) textElem.innerText = text;

      this.updateSpeechBubblesPosition();
      target.element.style.display = "block";
      requestAnimationFrame(() => {
        target.element.classList.remove("opacity-0", "scale-90");
        target.element.classList.add("opacity-100", "scale-100");
      });
      this.playSound(this.characters[charIndex].role === "owner" ? "boss" : "dialogue");
    }
  }

  // --- OVERLAY UI (PROFILE CARDS & BOTTOM STATUS) ---
  setupOverlayUI() {
    let ui = document.getElementById("office2DUIOverlay");
    if (!ui) {
      ui = document.createElement("div");
      ui.id = "office2DUIOverlay";
      ui.className = "absolute inset-0 pointer-events-none z-10 flex flex-col justify-end p-3 pb-16 overflow-hidden";
      ui.innerHTML = `
        <!-- KARTU PROFIL INTERAKTIF REKAN KERJA -->
        <div id="colleagueProfileCard" class="hidden pointer-events-auto absolute top-20 right-6 max-w-sm bg-slate-950/95 backdrop-blur-2xl border border-cyan-500/40 rounded-3xl p-4 shadow-2xl text-xs space-y-3 z-30 transition">
          <div class="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <div class="flex items-center gap-2.5">
              <div id="colleagueCardAvatar" class="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-600 to-indigo-600 flex items-center justify-center text-xl text-white shadow-lg"></div>
              <div>
                <div id="colleagueCardName" class="font-extrabold text-white text-xs"></div>
                <div id="colleagueCardRole" class="text-[9px] font-mono text-cyan-300"></div>
              </div>
            </div>
            <button onclick="window.hologramCore?.hideColleagueCard()" class="text-slate-400 hover:text-white p-1">
              <i class="fa-solid fa-xmark text-sm"></i>
            </button>
          </div>
          <p id="colleagueCardDialogue" class="text-[11px] text-slate-200 italic leading-relaxed"></p>
          <div class="space-y-1">
            <div class="text-[9px] font-mono text-slate-400 font-bold uppercase tracking-wider">Keahlian & Protokol Aktif:</div>
            <div id="colleagueCardSkills" class="flex flex-wrap gap-1"></div>
          </div>
          <div class="flex items-center gap-2 pt-1 border-t border-slate-800/80">
            <button id="colleagueCardActionBtn" class="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-bold text-[10px] shadow-lg shadow-cyan-500/20 transition flex items-center justify-center gap-1.5">
              <i class="fa-solid fa-bolt text-amber-300"></i>
              <span>Beri Tugas Langsung</span>
            </button>
            <button onclick="window.hologramCore?.overviewBuildingView(500); window.hologramCore?.hideColleagueCard();" class="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[10px] font-semibold" title="Overview Seluruh Gedung">
              <i class="fa-solid fa-building text-amber-400"></i>
            </button>
          </div>
        </div>

        <!-- BOTTOM COMPACT STATUS CHIP -->
        <div class="pointer-events-auto flex justify-center w-full">
          <div id="holoAgentCard" class="bg-slate-950/85 backdrop-blur-md border border-cyan-500/30 rounded-full px-4 py-1.5 shadow-xl text-[11px] font-mono text-cyan-300 flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
            <span id="holoCardTask">Bejo Corp Tower 2D • Klik karakter/lantai untuk berinteraksi langsung</span>
          </div>
        </div>
      `;
      this.container.appendChild(ui);
    }
  }

  // --- INTERACTION & CLICK HANDLER ---
  setupEventListeners() {
    if (!this.canvas) return;
    this.canvas.addEventListener("click", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top + this.cameraY;

      // Check which character was clicked
      const usableW = this.buildingWidth - 90;
      for (const char of this.characters) {
        if (char.id === "dewa" && this.dewaAlpha <= 0) continue;
        const floorIdx = 4 - char.yFloor;
        const fy = this.buildingY + floorIdx * this.floorHeight;
        const cx = this.buildingX + 20 + usableW * char.xRel;
        const cy = fy + this.floorHeight - 24;

        const dist = Math.hypot(clickX - cx, clickY - cy);
        if (dist < 32) {
          this.showColleagueCard(char.id);
          this.showSpeech(this.characters.indexOf(char), char.dialogue);
          return;
        }
      }

      // Check if user clicked directly on any water gallon cooler dispenser
      const gallonPositions = [
        { floor: 3, xRel: 0.96 }, // L3 Dev Gallon
        { floor: 2, xRel: 0.95 }, // L2 Studio Gallon
        { floor: 1, xRel: 0.12 }, // L1 Intelligence Gallon
        { floor: 0, xRel: 0.12 }  // LB Grand Lounge Gallon
      ];
      for (const gp of gallonPositions) {
        const floorIdx = 4 - gp.floor;
        const fy = this.buildingY + floorIdx * this.floorHeight;
        const gx = this.buildingX + 20 + usableW * gp.xRel;
        const gy = fy + this.floorHeight - 26;
        if (Math.hypot(clickX - gx, clickY - gy) < 22) {
          const drinker = this.characters.find(c => c.yFloor === gp.floor && c.id !== "dewa" && c.id !== "bejo");
          if (drinker) {
            drinker.targetXRel = gp.xRel;
            drinker.destState = "galon";
            drinker.state = "walking";
            this.playSound('water');
            return;
          }
        }
      }

      // Check if user clicked on Sofa, Beanbag, or Nap Pod in Grand Rest Lounge (Floor B)
      const restSpots = [
        { xRel: 0.22, name: "Sofa L Empuk" },
        { xRel: 0.35, name: "Meja Kopi Santai" },
        { xRel: 0.43, name: "Bean Bag Coral" },
        { xRel: 0.49, name: "Bean Bag Violet" },
        { xRel: 0.58, name: "Sleeping Nap Pod" }
      ];
      const fyB = this.buildingY + 4 * this.floorHeight;
      for (const rs of restSpots) {
        const sx = this.buildingX + 20 + usableW * rs.xRel;
        const sy = fyB + this.floorHeight - 24;
        if (Math.hypot(clickX - sx, clickY - sy) < 22) {
          const relaxer = this.characters.find(c => c.yFloor === 0 && c.id !== "dewa" && c.id !== "bejo");
          if (relaxer) {
            relaxer.targetXRel = rs.xRel;
            relaxer.destState = "lounge";
            relaxer.state = "walking";
            relaxer.routineTimer = 22;
            this.playSound('chill');
            this.showSpeech(this.characters.indexOf(relaxer), `Rehat santai di ${rs.name}, rebahan sejenak biar stamina pulih!`);
            return;
          }
        }
      }

      // Check if a floor was clicked (Floors 4, 3, 2, 1, 0)
      for (let f = 0; f <= 4; f++) {
        const floorIdx = 4 - f;
        const fy = this.buildingY + floorIdx * this.floorHeight;
        if (clickX >= this.buildingX && clickX <= this.buildingX + this.buildingWidth &&
            clickY >= fy && clickY <= fy + this.floorHeight) {
          this.goToFloor(f);
          return;
        }
      }
    });

    // Fullscreen state listeners
    document.addEventListener("fullscreenchange", () => setTimeout(() => this.onResize(), 120));
    document.addEventListener("webkitfullscreenchange", () => setTimeout(() => this.onResize(), 120));

    // Shortcut: Tekan 'F' untuk toggle Fullscreen Gedung
    window.addEventListener("keydown", (e) => {
      const tag = document.activeElement ? document.activeElement.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || document.activeElement?.isContentEditable) {
        return;
      }
      if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        this.toggleFullscreenBuilding();
      }
    });
  }

  showColleagueCard(charId) {
    const char = this.characters.find(c => c.id === charId);
    if (!char) return;

    const card = document.getElementById("colleagueProfileCard");
    const avatar = document.getElementById("colleagueCardAvatar");
    const name = document.getElementById("colleagueCardName");
    const role = document.getElementById("colleagueCardRole");
    const dialogue = document.getElementById("colleagueCardDialogue");
    const skills = document.getElementById("colleagueCardSkills");
    const actionBtn = document.getElementById("colleagueCardActionBtn");

    if (!card) return;
    avatar.textContent = char.name.split(" ")[0];
    name.textContent = char.name;
    role.textContent = `${char.title} (Lantai ${char.floor === 0 ? 'B' : char.floor})`;
    dialogue.textContent = `"${char.dialogue}"`;

    skills.innerHTML = (char.skills || []).map(s => `
      <span class="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-cyan-300 text-[10px] font-mono">
        ${s}
      </span>
    `).join("");

    if (actionBtn) {
      actionBtn.onclick = () => {
        const input = document.getElementById("chatInput");
        if (input) {
          input.value = `@${char.id} `;
          input.focus();
        }
        this.hideColleagueCard();
      };
    }

    card.classList.remove("hidden");
    this.playSound('dialogue');
  }

  hideColleagueCard() {
    const card = document.getElementById("colleagueProfileCard");
    if (card) card.classList.add("hidden");
  }

  // --- API COMPATIBILITY METHODS WITH APP.JS ---
  setState(state) {
    this.state = state;
    const taskEl = document.getElementById("holoCardTask");
    const pill = document.getElementById("hologramStatePill");

    if (pill) {
      pill.innerHTML = `
        <span class="w-2 h-2 rounded-full ${state === 'working' ? 'bg-amber-400' : 'bg-cyan-400'} animate-pulse"></span>
        <span>${state.toUpperCase()}</span>
      `;
    }

    if (state === "thinking") {
      if (taskEl) taskEl.textContent = "9Router & Bos Bejo sedang merencanakan eksekusi...";
    } else if (state === "working") {
      if (taskEl) taskEl.textContent = `Tim Bejo Corp (${this.activeBotId.toUpperCase()}) sedang bergerak...`;
    } else if (state === "done") {
      if (taskEl) taskEl.textContent = "Tugas selesai dikerjakan dengan sukses!";
      this.playSound('success');
    } else {
      if (taskEl) taskEl.textContent = "Bejo Corp Tower 2D • Menunggu titah Yang Mulia Abah Kiki...";
    }
  }

  onUserPromptReceived(prompt) {
    this.activePrompt = prompt;
    this.dewaVisible = true;
    this.goToFloor(3);
    this.playSound('phone_ring');

    // Show Abah Kiki speech
    const dewaIdx = this.characters.findIndex(c => c.id === "dewa");
    if (dewaIdx !== -1) {
      this.showSpeech(dewaIdx, `Titah Abah Kiki: "${prompt.slice(0, 75)}${prompt.length > 75 ? '...' : ''}"`);
    }

    // Bos Bejo responds
    setTimeout(() => {
      const bejoIdx = this.characters.findIndex(c => c.id === "bejo");
      if (bejoIdx !== -1) {
        this.showSpeech(bejoIdx, "Siap sendika dhawuh Abah Kiki! Tim kantor saya kerahkan sekarang!");
        this.playSound('boss');
      }
    }, 1600);
  }

  handoverToToolAgent(tool_name, args) {
    let targetBotId = "bejo";

    if (tool_name.includes("search") || tool_name.includes("fetch") || tool_name.includes("rest_api") || tool_name.includes("download")) {
      targetBotId = "aria";
    } else if (tool_name.includes("validate") || tool_name.includes("security") || tool_name.includes("safety") || tool_name.includes("audit_data")) {
      targetBotId = "vera";
    } else if (tool_name.includes("write_file") || tool_name.includes("edit_file") || tool_name.includes("terminal") || tool_name.includes("vscode") || tool_name.includes("python") || tool_name.includes("code")) {
      targetBotId = "nexus";
    } else if (tool_name.includes("bounty") || tool_name.includes("scan_code") || tool_name.includes("bug") || tool_name.includes("cve") || tool_name.includes("threat")) {
      targetBotId = "hunter";
    } else if (tool_name.includes("architecture") || tool_name.includes("build") || tool_name.includes("check_code")) {
      targetBotId = "arka";
    } else if (tool_name.includes("video") || tool_name.includes("clip")) {
      targetBotId = "vidi";
    } else if (tool_name.includes("pdf") || tool_name.includes("docx") || tool_name.includes("document") || tool_name.includes("bundle")) {
      targetBotId = "docu";
    } else if (tool_name.includes("browser") || tool_name.includes("chart") || tool_name.includes("photo") || tool_name.includes("preview")) {
      targetBotId = "krea";
    } else if (tool_name.includes("whatsapp") || tool_name.includes("telegram") || tool_name.includes("email") || tool_name.includes("job") || tool_name.includes("lamaran") || tool_name.includes("dispatch")) {
      targetBotId = "karis";
    } else if (tool_name.includes("telemetry") || tool_name.includes("metrics") || tool_name.includes("serial") || tool_name.includes("mqtt") || tool_name.includes("simulator") || tool_name.includes("esp32")) {
      targetBotId = "ledger";
    }

    this.activeBotId = targetBotId;
    const bot = this.characters.find(c => c.id === targetBotId);
    if (bot) {
      // Set active beam from Bos Bejo (Floor 3) to Target Bot
      const usableW = this.buildingWidth - 90;
      const bejoX = this.buildingX + 20 + usableW * 0.60;
      const bejoY = this.buildingY + this.floorHeight - 24;
      const botFloorIdx = 4 - bot.yFloor;
      const botFy = this.buildingY + botFloorIdx * this.floorHeight;
      const botX = this.buildingX + 20 + usableW * bot.xRel;
      const botY = botFy + this.floorHeight - 24;

      this.activeBeam = {
        x1: bejoX,
        y1: bejoY,
        x2: botX,
        y2: botY,
        color: bot.color,
        startTime: performance.now()
      };

      this.goToFloor(bot.floor);
      const bIdx = this.characters.indexOf(bot);
      this.showSpeech(bIdx, `Eksekusi: ${tool_name.replace(/_/g, ' ')}...`);
      this.playSound('typing');

      // If document or courier task, activate elevator descent to Karis (Floor B)
      if (tool_name.includes("pdf") || tool_name.includes("docx") || tool_name.includes("job") || tool_name.includes("email") || tool_name.includes("whatsapp")) {
        setTimeout(() => {
          this.elevatorMoving = true;
          this.elevatorTargetY = (4 - 0) * this.floorHeight; // Move to Floor B
          this.playSound('elevator');
        }, 1200);
      }
    }
  }

  onToolCompleted(tool_name) {
    this.playSound('dialogue');
  }

  onError(errorMessage) {
    this.setState("idle");
    this.goToFloor(4);
    const bejoIdx = this.characters.findIndex(c => c.id === "bejo");
    if (bejoIdx !== -1) {
      const isQuota = (errorMessage || "").toLowerCase().includes("quota") || (errorMessage || "").includes("503") || (errorMessage || "").includes("429");
      const noticeText = isQuota
        ? "Lapor Yang Mulia Abah Kiki! Kuota model AI Gateway saat ini sedang penuh/terbatas. Kami sarankan beralih ke model cadangan via dropdown di atas!"
        : `Lapor Abah Kiki: Terdapat kendala teknis pada sistem: ${errorMessage?.slice(0, 90) || ''}.`;
      this.showSpeech(bejoIdx, noticeText);
    }
  }

  onPipelineFinished() {
    this.setState("done");
    this.activeBotId = "bejo";
    this.goToFloor(4);
    const bejoIdx = this.characters.findIndex(c => c.id === "bejo");
    if (bejoIdx !== -1) {
      this.showSpeech(bejoIdx, "Laporan selesai disusun untuk Yang Mulia Abah Kiki!");
    }
    setTimeout(() => {
      this.overviewBuildingView(700);
      this.dewaVisible = false;
    }, 4500);
  }

  goToFloor(floorNum) {
    this.currentFocusedFloor = floorNum;
    if (floorNum === "all") {
      this.targetCameraY = 0;
    } else {
      const floorIdx = 4 - floorNum;
      this.targetCameraY = Math.max(0, (floorIdx - 0.5) * this.floorHeight * 0.5);
    }
    this.updateSpeechBubblesPosition();
  }

  overviewBuildingView(duration = 500) {
    this.currentFocusedFloor = "all";
    this.targetCameraY = 0;
    this.updateSpeechBubblesPosition();
  }
}

// Global initialization & alias for 100% backward compatibility
window.Office2DCore = Office2DCore;
window.NeuralHologramCore = Office2DCore;
