const defaultDevices = [
  { id: 1, name: "Smart Bulb RGB (Living Room)", type: "Wi-Fi 2.4GHz", icon: "fa-lightbulb", status: true, ip: "192.168.1.105" },
  { id: 2, name: "ESP32 Relay Controller", type: "Bluetooth LE", icon: "fa-microchip", status: true, mac: "24:6F:28:AB:12:34" },
  { id: 3, name: "Smart CCTV Security Camera", type: "Wi-Fi 5GHz", icon: "fa-video", status: true, ip: "192.168.1.112" },
  { id: 4, name: "Smart Door Lock Pro", type: "Zigbee / BLE", icon: "fa-lock", status: true, mac: "A4:C1:38:7F:99:01" },
  { id: 5, name: "Power Meter Socket", type: "Wi-Fi 2.4GHz", icon: "fa-plug", status: false, ip: "192.168.1.140" }
];

let devices = [...defaultDevices];
let isInterfering = false;

function renderDevices() {
  const container = document.getElementById("deviceList");
  if (!container) return;

  container.innerHTML = devices.map(d => `
    <div class="device-item">
      <div class="device-info">
        <i class="fa-solid ${d.icon} text-cyan"></i>
        <div>
          <div class="device-name">${d.name}</div>
          <div class="device-meta">${d.type} • ${d.ip || d.mac}</div>
        </div>
      </div>
      <label class="switch">
        <input type="checkbox" ${d.status ? 'checked' : ''} onchange="toggleDevice(${d.id}, this.checked)">
        <span class="slider"></span>
      </label>
    </div>
  `).join('');
}

function logAction(msg) {
  const terminal = document.getElementById("logTerminal");
  if (!terminal) return;
  const time = new Date().toLocaleTimeString();
  const entry = document.createElement("p");
  entry.className = "log-entry";
  entry.innerHTML = `<span class="text-cyan">[${time}]</span> ${msg}`;
  terminal.appendChild(entry);
  terminal.scrollTop = terminal.scrollHeight;
}

function toggleDevice(id, state) {
  const dev = devices.find(d => d.id === id);
  if (dev) {
    dev.status = state;
    logAction(`Perangkat <b>${dev.name}</b> diubah ke status: <b>${state ? 'ONLINE' : 'ISOLATED'}</b>.`);
  }
}

function scanFrequencies() {
  logAction("Memulai pemindaian spektrum frekuensi 2.4GHz & 5GHz...");
  const bars = document.querySelectorAll(".spectrum-bar");
  bars.forEach(b => {
    const randomHeight = Math.floor(Math.random() * 85) + 15;
    b.style.height = `${randomHeight}%`;
  });
  setTimeout(() => {
    logAction("Pemindaian selesai: Terdeteksi 5 perangkat nirkabel aktif dan 12 channel Wi-Fi stabil.");
  }, 600);
}

function toggleInterference() {
  isInterfering = !isInterfering;
  const guard = document.getElementById("guardStatus");
  if (isInterfering) {
    guard.textContent = "INTERFERENCE ACTIVE";
    guard.className = "stat-value text-rose";
    logAction("⚠️ Mode Noise Generator aktif: Memancarkan sinyal radio acak untuk pengujian interferensi pelindung sinyal.");
  } else {
    guard.textContent = "PROTECTED";
    guard.className = "stat-value text-emerald";
    logAction("✓ Mode Normal aktif: Sinyal dikembalikan ke status terlindungi (Protected).");
  }
}

function connectAllDevices() {
  devices.forEach(d => d.status = true);
  renderDevices();
  logAction("✓ Seluruh perangkat pintar terhubung kembali ke jaringan kontrol.");
}

function isolateAllDevices() {
  devices.forEach(d => d.status = false);
  renderDevices();
  logAction("⚠️ Faraday Mode: Seluruh perangkat pintar diputus dari sinyal nirkabel untuk perlindungan privasi.");
}

// Visualizer animation
setInterval(() => {
  const bars = document.querySelectorAll(".spectrum-bar");
  bars.forEach(b => {
    const randomDelta = (Math.random() - 0.5) * 15;
    const current = parseFloat(b.style.height) || 50;
    const next = Math.max(15, Math.min(95, current + randomDelta));
    b.style.height = `${next}%`;
  });
}, 1000);

document.addEventListener("DOMContentLoaded", () => {
  renderDevices();
});
