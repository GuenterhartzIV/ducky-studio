/* Ducky Studio · Automatik
 * 1. Profil je Programm: wechselt das Profil, sobald ein Programm (z. B. ein Spiel) im Vordergrund ist.
 * 2. Live-Licht ab DK-C0.10 (One 3 SF): Bildschirm (Ambilight), Musik, Systemlast, Fokus-Timer.
 *    Die Farben landen nur im Arbeitsspeicher der Tastatur, nichts wird in den Flash geschrieben.
 *    Ohne neue Farben kehrt die Tastatur nach einer Sekunde selbst zum Profil-Licht zurück. */
(() => {
const D = window.studioDesktop;
const $ = id => document.getElementById(id);
const LIVE_SET = 11, LIVE_STOP = 12;
const SELF = /^(ducky studio|electron)$/i;          /* Studio selbst löst keinen Wechsel aus */
const SETTLE_MS = 1500;                              /* erst nach 1,5 s im Vordergrund wechseln */

/* ---------- gespeicherte Einstellungen ---------- */
const load = (k, f) => { try { return JSON.parse(localStorage.getItem("studio.auto." + k)) ?? f; } catch { return f; } };
const save = (k, v) => { try { localStorage.setItem("studio.auto." + k, JSON.stringify(v)); } catch {} };
let rules = load("rules", []);                       /* [{app, profile, live}] */
let recent = load("recent", []);
const cfg = Object.assign({ on: false, fallback: -1, ambi: "map", sat: 130, smooth: 50, fps: 25, audio: "spectrum", minutes: 25, display: 0 }, load("cfg", {}));
const keep = () => { save("rules", rules); save("cfg", cfg); };

/* ---------- Zeichenfläche: welche Taste liegt wo ---------- */
const W = 16, H = 5;
const pos = keys.map(k => ({ r: k.r, c: k.c, x: (k.x + k.w / 2) / W, y: (k.y + (k.iso ? 1 : k.h) / 2) / H, k }));
const frame = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => [0, 0, 0]));
const clear = () => frame.forEach(r => r.forEach(p => p.fill(0)));
const put = (r, c, rgb) => { if (frame[r]?.[c]) frame[r][c] = rgb.map(v => Math.max(0, Math.min(255, Math.round(v)))); };
const hsv2 = (h, s, v) => hsv(((h % 360) + 360) % 360, s, v);    /* hsv() aus studio.js: 0..360, 0..1, 0..1 */
const ramp = t => t < .5 ? [510 * t, 255, 40] : [255, 255 * (2 - 2 * t), 40];   /* grün → gelb → rot */

/* ---------- Live-Versand ---------- */
let source = "off", loopId = 0, sending = false, lastSent = 0, prevFrame = null;
const canLive = () => !!dev && fwLevel >= 10;
async function sendFrame() {
  if (!canLive() || sending || document.querySelector("main").inert) return;
  sending = true;
  try {
    for (let r = 0; r < ROWS; r++)
      for (let c0 = 0; c0 < COLS; c0 += 8) {
        const n = Math.min(8, COLS - c0), p = [SET, 0, LIVE_SET, r, c0, n];
        for (let i = 0; i < n; i++) p.push(...frame[r][c0 + i]);
        await request(p);
      }
    lastSent = performance.now();
  } catch (e) { setLiveState("Senden unterbrochen · " + e.message, true); }
  finally { sending = false; }
}
function preview() {
  if (screen !== "auto") return;
  for (const p of pos) {
    const f = source === "off" ? null : hex(frame[p.r][p.c]);
    if (f) { p.k.cap.setAttribute("fill", f); p.k.base.setAttribute("fill", f); }
  }
}
async function stopLive(silent) {
  loopId++;
  stopCapture();
  source = "off";
  if (canLive()) { try { await request([SET, 0, LIVE_STOP]); } catch {} }
  if (screen === "auto") redraw();
  if (!silent) setLiveState("Aus · Die Tastatur zeigt wieder das Licht des Profils.");
  syncLiveButtons();
}
async function startLive(kind) {
  if (kind === source) return;
  await stopLive(true);
  if (kind === "off") { setLiveState("Aus · Die Tastatur zeigt wieder das Licht des Profils."); return; }
  if (!canLive()) { setLiveState(dev ? "Live-Licht braucht DK-C0.10 (One 3 SF) auf der Tastatur." : "Erst die Tastatur verbinden.", true); syncLiveButtons(); return; }
  try {
    if (kind === "screen") await startScreen();
    if (kind === "audio") await startAudio();
  } catch (e) {
    stopCapture();
    setLiveState((kind === "audio" ? "Kein Systemton · " : "Keine Bildschirmaufnahme · ") + (e.name === "NotAllowedError" ? "abgelehnt" : e.message), true);
    syncLiveButtons(); return;
  }
  source = kind;
  timerStart = performance.now();
  const id = ++loopId;
  setLiveState({ screen: "Bildschirm-Sync läuft", audio: "Musik-Licht läuft", system: "Systemlast läuft", timer: "Fokus-Timer läuft" }[kind]);
  syncLiveButtons();
  (async function loop() {
    while (id === loopId) {
      const t0 = performance.now();
      try { await draw(kind); } catch {}
      smoothFrame(kind);
      preview();
      await sendFrame();
      const wait = Math.max(5, 1000 / cfg.fps - (performance.now() - t0));
      await new Promise(r => setTimeout(r, wait));
    }
  })();
}
function smoothFrame(kind) {
  const a = kind === "screen" ? cfg.smooth / 100 * .85 : kind === "audio" ? .35 : 0;
  if (prevFrame && a > 0)
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++)
      for (let i = 0; i < 3; i++) frame[r][c][i] = Math.round(prevFrame[r][c][i] * a + frame[r][c][i] * (1 - a));
  prevFrame = frame.map(r => r.map(p => p.slice()));
}

/* ---------- Quellen ---------- */
let stream = null, video = null, canvas = null, ctx = null, audioCtx = null, analyser = null, bins = null, timerStart = 0;
function stopCapture() {
  if (stream) stream.getTracks().forEach(t => t.stop());
  stream = null; video = null; prevFrame = null;
  if (audioCtx) { audioCtx.close().catch(() => {}); audioCtx = null; analyser = null; }
}
async function startScreen() {
  if (D) await D.displays(cfg.display);
  stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30, width: { ideal: 480 }, height: { ideal: 270 } }, audio: false });
  video = document.createElement("video");
  video.muted = true; video.srcObject = stream; await video.play();
  canvas = canvas || document.createElement("canvas");
  canvas.width = 48; canvas.height = 27;
  ctx = canvas.getContext("2d", { willReadFrequently: true });
  stream.getVideoTracks()[0].addEventListener("ended", () => { if (source === "screen") stopLive(); });
}
async function startAudio() {
  stream = await navigator.mediaDevices.getDisplayMedia({ video: { width: 2, height: 2, frameRate: 1 }, audio: true });
  if (!stream.getAudioTracks().length) throw Error(D ? "Systemton gibt es nur unter Windows." : "Beim Teilen „Systemaudio teilen“ anhaken.");
  stream.getVideoTracks().forEach(t => t.stop());
  audioCtx = new AudioContext();
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 2048; analyser.smoothingTimeConstant = .6;
  analyser.minDecibels = -80; analyser.maxDecibels = -18;
  audioCtx.createMediaStreamSource(new MediaStream(stream.getAudioTracks())).connect(analyser);
  bins = new Uint8Array(analyser.frequencyBinCount);
}
function boost([r, g, b]) {
  const s = cfg.sat / 100, m = (r + g + b) / 3;
  return [m + (r - m) * s, m + (g - m) * s, m + (b - m) * s];
}
let sysLoad = { cpu: 0, mem: 0 }, sysAt = 0;
async function draw(kind) {
  clear();
  if (kind === "screen" && ctx && video?.readyState >= 2) {
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data, CW = canvas.width, CH = canvas.height;
    const avg = (x0, y0, x1, y1) => {
      let s = [0, 0, 0], n = 0;
      x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(CW, Math.ceil(x1)); y1 = Math.min(CH, Math.ceil(y1));
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * CW + x) * 4; s[0] += img[i]; s[1] += img[i + 1]; s[2] += img[i + 2]; n++; }
      return n ? s.map(v => v / n) : s;
    };
    if (cfg.ambi === "average") {
      const c = boost(avg(0, 0, CW, CH));
      for (const p of pos) put(p.r, p.c, c);
    } else if (cfg.ambi === "edges") {
      /* wie Ambilight: obere Reihen vom oberen Rand, untere vom unteren, Mitte von links/rechts */
      const band = 4;
      for (const p of pos) {
        const x = p.x * CW, y = p.y;
        let c;
        if (y < .4) c = avg(x - 3, 0, x + 3, band);
        else if (y > .6) c = avg(x - 3, CH - band, x + 3, CH);
        else c = p.x < .5 ? avg(0, CH * .3, band, CH * .7) : avg(CW - band, CH * .3, CW, CH * .7);
        put(p.r, p.c, boost(c));
      }
    } else {
      for (const p of pos) put(p.r, p.c, boost(avg(p.x * CW - 2, p.y * CH - 3, p.x * CW + 2, p.y * CH + 3)));
    }
  }
  if (kind === "audio" && analyser) {
    analyser.getByteFrequencyData(bins);
    const band = i => {                               /* 15 logarithmische Bänder 40 Hz .. 16 kHz */
      const nyq = audioCtx.sampleRate / 2, f0 = 40 * Math.pow(400, i / 15), f1 = 40 * Math.pow(400, (i + 1) / 15);
      const a = Math.floor(f0 / nyq * bins.length), b = Math.max(a + 1, Math.ceil(f1 / nyq * bins.length));
      let m = 0; for (let k = a; k < b && k < bins.length; k++) m = Math.max(m, bins[k]);
      return Math.max(0, (m / 255 - .18) / .82);       /* Grundrauschen ausblenden */
    };
    const lv = Array.from({ length: COLS }, (_, i) => band(i));
    const now = performance.now() / 1000;
    if (cfg.audio === "pulse") {
      const level = lv.slice(0, 4).reduce((a, b) => a + b, 0) / 4;
      for (const p of pos) put(p.r, p.c, hsv2(now * 20 + p.x * 120, 1, Math.min(1, level * 1.3)));
    } else {
      for (const p of pos) {
        const col = Math.min(COLS - 1, Math.floor(p.x * COLS)), h = lv[col] * 5.4, row = 4 - p.r;
        const on = Math.max(0, Math.min(1, h - row));
        put(p.r, p.c, ramp(row / 4).map(v => v * on));
      }
    }
  }
  if (kind === "system") {
    if (performance.now() - sysAt > 500 && D) { sysAt = performance.now(); sysLoad = await D.systemLoad(); }
    const bar = (row, pct) => { for (const p of pos) if (p.r === row) { const t = p.x; put(p.r, p.c, t <= pct / 100 ? ramp(t) : [12, 12, 16]); } };
    bar(0, sysLoad.cpu); bar(1, sysLoad.mem);
    for (const p of pos) if (p.r > 1) put(p.r, p.c, [6, 18, 22]);
    $("liveDetail").textContent = "Prozessor " + Math.round(sysLoad.cpu) + " % · Arbeitsspeicher " + Math.round(sysLoad.mem) + " %";
  }
  if (kind === "timer") {
    const total = cfg.minutes * 60000, done = Math.min(1, (performance.now() - timerStart) / total);
    const order = pos.slice().sort((a, b) => a.y - b.y || a.x - b.x), lit = done * order.length;
    if (done >= 1) {
      const blink = Math.floor(performance.now() / 400) % 2 ? 255 : 30;
      for (const p of pos) put(p.r, p.c, [blink, 20, 20]);
      if (performance.now() - timerStart > total + 8000) { stopLive(); setLiveState("Fokus-Timer abgelaufen."); return; }
    } else order.forEach((p, i) => put(p.r, p.c, i < lit ? [0, 200, 160] : i < lit + 1 ? [0, 200 * (lit - i), 160 * (lit - i)] : [10, 10, 14]));
    const left = Math.max(0, total - (performance.now() - timerStart));
    $("liveDetail").textContent = done >= 1 ? "Zeit um!" : "Noch " + Math.floor(left / 60000) + ":" + String(Math.floor(left / 1000) % 60).padStart(2, "0");
  }
}

/* ---------- Profil je Programm ---------- */
let current = "", settle = null, applied = null;
const norm = s => String(s || "").trim().toLowerCase().replace(/\.exe$/, "");
function ruleFor(app) {
  const a = norm(app);
  return rules.find(r => r.app && (a === norm(r.app) || (r.app.includes("*") && new RegExp("^" + norm(r.app).replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$").test(a))));
}
async function onForeground(v) {
  if (v.error) { $("autoNow").textContent = "Nicht verfügbar · " + v.error; return; }
  const app = v.name || "";
  $("autoNow").textContent = app || "—";
  if (app && !SELF.test(app)) {
    recent = [app, ...recent.filter(x => x !== app)].slice(0, 10);
    save("recent", recent);
    if (screen === "auto") showRecent();
  }
  if (SELF.test(app)) return;
  current = app;
  if (!cfg.on) return;
  clearTimeout(settle);
  settle = setTimeout(() => applyFor(current), SETTLE_MS);
}
async function applyFor(app) {
  const r = ruleFor(app);
  const want = r ? r.profile : cfg.fallback;
  const live = r ? r.live || "" : "";
  const key = app + "|" + want + "|" + live;
  if (key === applied) return;
  applied = key;
  if (want >= 0 && want < profileCount && want !== profile && dev && fwLevel >= 7) {
    await switchProfile(want);
    status("Verbunden · Profil " + (want + 1) + " für " + (r ? r.app : "alle anderen Programme"), "ok");
  }
  if (live && live !== source) startLive(live);
  else if (!live && autoStarted && source !== "off") stopLive();
  autoStarted = !!live;
}
let autoStarted = false;
async function setWatching(on) {
  if (!D?.watchApps) return;
  const r = await D.watchApps(on).catch(() => ({ running: false, supported: false }));
  if (on && !r.supported) $("autoNow").textContent = "Auf diesem System nicht verfügbar";
  if (!on) { clearTimeout(settle); applied = null; }
}

/* ---------- Oberfläche ---------- */
function profileOptions(sel, value, withNone) {
  sel.replaceChildren(...(withNone ? [new Option("Profil nicht ändern", -1)] : []),
    ...Array.from({ length: Math.max(profileCount, 1) }, (_, i) => new Option(profileName(i), i)));
  sel.value = value;
}
const LIVE_NAMES = { "": "Licht vom Profil", screen: "Bildschirm", audio: "Musik", system: "Systemlast" };
function showRules() {
  const list = $("autoRules");
  list.replaceChildren();
  rules.forEach((r, i) => {
    const row = document.createElement("div"); row.className = "rule";
    const app = Object.assign(document.createElement("input"), { type: "text", value: r.app, placeholder: "Programm, z. B. PathOfExile*", maxLength: 80 });
    app.setAttribute("aria-label", "Programmname");
    const prof = document.createElement("select"); profileOptions(prof, r.profile, false);
    prof.setAttribute("aria-label", "Profil");
    const live = document.createElement("select");
    live.append(...Object.entries(LIVE_NAMES).map(([v, t]) => new Option(t, v))); live.value = r.live || "";
    live.setAttribute("aria-label", "Licht");
    const rm = Object.assign(document.createElement("button"), { type: "button", textContent: "✕", title: "Regel entfernen", className: "rm" });
    app.oninput = () => { r.app = app.value.trim(); keep(); applied = null; };
    prof.onchange = () => { r.profile = +prof.value; keep(); applied = null; };
    live.onchange = () => { r.live = live.value; keep(); applied = null; };
    rm.onclick = () => { rules.splice(i, 1); keep(); applied = null; showRules(); };
    const arrow = document.createElement("span"); arrow.textContent = "→"; arrow.className = "hint";
    row.append(app, arrow, prof, live, rm);
    list.append(row);
  });
  $("autoEmpty").hidden = rules.length > 0;
  profileOptions($("autoFallback"), cfg.fallback, true);
}
function showRecent() {
  const box = $("autoRecent");
  box.replaceChildren(...recent.filter(a => !ruleFor(a)).slice(0, 8).map(a => {
    const b = Object.assign(document.createElement("button"), { type: "button", className: "chip", textContent: "+ " + a, title: "Regel für " + a + " anlegen" });
    b.onclick = () => addRule(a);
    return b;
  }));
  $("autoRecentRow").hidden = !box.children.length;
}
function addRule(app = "") {
  rules.push({ app, profile: Math.min(profile, profileCount - 1), live: "" });
  keep(); showRules(); showRecent();
  if (!app) $("autoRules").lastElementChild?.querySelector("input")?.focus();
}
function setLiveState(t, err) { const s = $("liveState"); s.textContent = t; s.classList.toggle("err", !!err); if (!err) $("liveDetail").textContent = ""; }
function syncLiveButtons() {
  for (const b of document.querySelectorAll("#liveModes button")) b.classList.toggle("active", b.dataset.live === source);
  for (const k of ["screen", "audio", "timer"]) $("opt_" + k).hidden = (source === "off" ? lastPick : source) !== k;
  $("liveNeed").textContent = !dev ? "Nicht verbunden · Live-Licht braucht die Tastatur mit DK-C0.10 (One 3 SF)."
    : fwLevel < 10 ? "Auf der Tastatur ist " + $("fwNow").textContent + ". Live-Licht braucht DK-C0.10 (One 3 SF)." : "";
}
let lastPick = "screen";
function bind(id, key, conv = Number, after) {
  const el = $(id); el.value = cfg[key];
  el.oninput = () => { cfg[key] = conv(el.value); keep(); after?.(); };
}

/* ---------- Spielmodus: Windows-Taste im aktiven Profil sperren ---------- */
const WIN = [0xE3, 0xE7];
function showWinLock() {
  const saved = load("winlock" + profile, null), box = $("winLock");
  box.checked = !!saved; box.disabled = !dev || fwLevel < 5;
  $("winLockState").textContent = !dev ? "Erst die Tastatur verbinden." : saved ? "Gesperrt in Profil " + profileName(profile) + "." : "";
}
async function setWinLock(on) {
  const k = "winlock" + profile;
  let saved = load(k, null);
  const main = document.querySelector("main");
  if (!dev || main.inert) return showWinLock();
  main.inert = true;
  try {
    await lightJobs;
    if (on && !saved) {
      const spots = [];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (WIN.includes(layers[0][r][c])) spots.push([r, c, layers[0][r][c]]);
      if (!spots.length) throw Error("In diesem Profil liegt keine Windows-Taste auf der Grundebene.");
      for (const [r, c] of spots) { await checked([5, 0, r, c, 0, 0]); layers[0][r][c] = 0; }
      save(k, spots);
    } else if (!on && saved) {
      for (const [r, c, code] of saved) if (layers[0][r][c] === 0) { await checked([5, 0, r, c, code >> 8, code & 255]); layers[0][r][c] = code; }
      save(k, null);
    }
    updateMap();
  } catch (e) { $("winLockState").textContent = e.message; main.inert = false; $("winLock").checked = !!load(k, null); return; }
  main.inert = false;
  showWinLock();
}
$("winLock").onchange = e => setWinLock(e.target.checked);

/* Markup steht in ducky_farben.html (#automation). */
$("autoOn").checked = cfg.on;
$("autoOn").onchange = () => { cfg.on = $("autoOn").checked; keep(); applied = null; if (cfg.on && current) applyFor(current); };
$("autoAdd").onclick = () => addRule();
$("autoFallback").onchange = e => { cfg.fallback = +e.target.value; keep(); applied = null; };
for (const b of document.querySelectorAll("#liveModes button"))
  b.onclick = () => { const k = b.dataset.live; if (k !== "off") lastPick = k; autoStarted = false; startLive(k === source ? "off" : k); };
bind("ambiStyle", "ambi", String); bind("ambiSat", "sat"); bind("ambiSmooth", "smooth"); bind("liveFps", "fps");
bind("audioStyle", "audio", String); bind("timerMin", "minutes", v => Math.max(1, Math.min(180, Number(v) || 25)), () => { if (source === "timer") timerStart = performance.now(); });
if (D?.displays) D.displays().then(d => {
  const sel = $("ambiDisplay");
  sel.replaceChildren(...d.list.map(x => new Option(x.label, x.i)));
  sel.value = Math.min(cfg.display, d.list.length - 1); sel.closest(".row").hidden = d.list.length < 2;
  sel.onchange = () => { cfg.display = +sel.value; keep(); if (source === "screen") { const s = source; stopLive(true).then(() => startLive(s)); } };
}).catch(() => {});
$("autoDesktopOnly").hidden = !!D?.watchApps;
$("autoBody").hidden = !D?.watchApps;
$("sysBtn").hidden = !D?.systemLoad;
if (D?.onForeground) D.onForeground(onForeground);
if (D?.watchApps && !D.offline) setWatching(true);   /* Anzeige „Gerade aktiv“ und zuletzt benutzte Programme */

/* Profile oder Verbindung haben sich geändert: Auswahl und Hinweise auffrischen */
const refresh = () => { showRules(); showRecent(); syncLiveButtons(); showWinLock(); };
$("autoTab").addEventListener("click", refresh);
new MutationObserver(() => { if (screen === "auto") refresh(); }).observe($("profiles"), { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
if (navigator.hid) navigator.hid.addEventListener("disconnect", () => { if (source !== "off") { loopId++; stopCapture(); source = "off"; setLiveState("Getrennt · Live-Licht gestoppt.", true); syncLiveButtons(); } });
addEventListener("beforeunload", () => { if (source !== "off" && canLive()) { loopId++; stopCapture(); request([SET, 0, LIVE_STOP]).catch(() => {}); } });
refresh();
window.duckyAuto = { rules: () => rules, ruleFor, start: startLive, stop: stopLive, source: () => source, frame: () => frame, onForeground };
})();
