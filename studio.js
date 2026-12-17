
/* ---------- Layout (aus via/ducky_one3_sf_custom.json) ---------- */
const KLE = [["0,0","0,1","0,2","0,3","0,4","0,5","0,6","0,7","0,8","0,9","0,10","0,11","0,12",{"w":2},"0,13","0,14"],[{"w":1.5},"1,0","1,1","1,2","1,3","1,4","1,5","1,6","1,7","1,8","1,9","1,10","1,11","1,12",{"x":0.25,"w":1.25,"h":2,"w2":1.5,"h2":1,"x2":-0.25},"2,13","1,14"],[{"w":1.75},"2,0","2,1","2,2","2,3","2,4","2,5","2,6","2,7","2,8","2,9","2,10","2,11","2,12",{"x":1.25},"2,14"],[{"w":1.25},"3,0","3,1","3,2","3,3","3,4","3,5","3,6","3,7","3,8","3,9","3,10","3,11",{"w":1.75},"3,13","3,14"],[{"w":1.25},"4,0",{"w":1.25},"4,1",{"w":1.25},"4,2",{"w":6.25},"4,5","4,9","4,10","4,11","4,12","4,13","4,14"]];

/* Beschriftung nach HID-Code, deutsches Layout */
const LBL = {0x04:"A",0x05:"B",0x06:"C",0x07:"D",0x08:"E",0x09:"F",0x0A:"G",0x0B:"H",0x0C:"I",0x0D:"J",0x0E:"K",0x0F:"L",0x10:"M",0x11:"N",0x12:"O",0x13:"P",0x14:"Q",0x15:"R",0x16:"S",0x17:"T",0x18:"U",0x19:"V",0x1A:"W",0x1B:"X",0x1C:"Z",0x1D:"Y",
 0x1E:"1",0x1F:"2",0x20:"3",0x21:"4",0x22:"5",0x23:"6",0x24:"7",0x25:"8",0x26:"9",0x27:"0",0x28:"Enter",0x29:"Esc",0x2A:"⌫",0x2B:"Tab",0x2C:"",0x2D:"ß",0x2E:"´",0x2F:"Ü",0x30:"+",0x31:"#",0x32:"#",0x33:"Ö",0x34:"Ä",0x35:"^",0x36:",",0x37:".",0x38:"-",0x39:"Caps",
 0x3A:"F1",0x3B:"F2",0x3C:"F3",0x3D:"F4",0x3E:"F5",0x3F:"F6",0x40:"F7",0x41:"F8",0x42:"F9",0x43:"F10",0x44:"F11",0x45:"F12",0x46:"Druck",0x47:"Rollen",0x48:"Pause",0x49:"Einfg",0x4A:"Pos1",0x4B:"Bild↑",0x4C:"Entf",0x4D:"Ende",0x4E:"Bild↓",0x4F:"→",0x50:"←",0x51:"↓",0x52:"↑",0x64:"<",
 0xA8:"Mute",0xA9:"Vol+",0xAA:"Vol−",0xAB:"⏭",0xAC:"⏮",0xAE:"⏯",0xB2:"Rechner",
 0xE0:"Strg",0xE1:"Shift",0xE2:"Alt",0xE3:"Win",0xE4:"Strg",0xE5:"Shift",0xE6:"AltGr",0xE7:"Win",
 0xCD:"Maus↑",0xCE:"Maus↓",0xCF:"Maus←",0xD0:"Maus→",0xD1:"Klick L",0xD2:"Klick R",0xD3:"Klick M",0xD4:"Zurück",0xD5:"Vor",
 0xD9:"Rad↑",0xDA:"Rad↓",0xDB:"Rad←",0xDC:"Rad→",0xDD:"Langsam",0xDE:"Mittel",0xDF:"Schnell"};
const LBL_DE={...LBL};
const LBL_US={0x1C:"Y",0x1D:"Z",0x2D:"-",0x2E:"=",0x2F:"[",0x30:"]",0x31:"\\",0x32:"\\",0x33:";",0x34:"'",0x35:"`",0x36:",",0x37:".",0x38:"/",0x64:"\\",
  0x46:"PrtSc",0x47:"ScrLk",0x49:"Ins",0x4A:"Home",0x4B:"PgUp",0x4C:"Del",0x4D:"End",0x4E:"PgDn",0x39:"Caps",
  0xE0:"Ctrl",0xE4:"Ctrl",0xE6:"RAlt",0xB2:"Calc"};
let kbLayout="de";
function setLayout(l,fromDevice){
  kbLayout=l==="us"?"us":"de";
  Object.assign(LBL,LBL_DE,kbLayout==="us"?LBL_US:{});
  document.getElementById("layout").value=kbLayout;
  document.getElementById("layoutTag").textContent=kbLayout==="us"?"ANSI · US":"ISO · DE";
  document.getElementById("macroHint").textContent=(kbLayout==="us"?"US layout: no umlauts.":"Für deutsches Tastaturlayout.")+" Ein Zeilenumbruch drückt Enter. Esc stoppt die Wiedergabe. Ein Speicherplatz kann mehreren Tasten zugewiesen sein.";
  try{localStorage.setItem("ducky-layout",kbLayout)}catch{}
  if(typeof updateMap==="function"&&typeof titles!=="undefined")updateMap();
  if(!fromDevice&&dev&&fwLevel>=7)checked([SET,0,8,kbLayout==="us"?1:0]).catch(e=>notifyChange(e.message,true));
}
function label(kc) {
  if (kc === 0x5221) return "Fn";
  if (kc >= 0x5220 && kc < 0x5240) return "Fn" + (kc & 31);
  if (kc >= 0x7700 && kc < 0x7780) return "M" + (kc - 0x76FF);
  if (kc >= 0x7E00 && kc <= 0x7E02) return "P" + (kc - 0x7DFF);
  if (kc === 0x7E03) return "P→";
  if (kc === 0x7E04) return "P←";
  if (kc >= 0x7E05 && kc <= 0x7E09) return "P" + (kc - 0x7E01);
  if (kc in LBL) return LBL[kc];
  return kc ? "·" : "";
}

/* ---------- Zustand ---------- */
const ROWS = 5, COLS = 15;
const colors = Array.from({length: ROWS}, () => Array.from({length: COLS}, () => [255, 255, 255]));
const keymap = Array.from({length: ROWS}, () => Array(COLS).fill(0));
const keys = [];            /* {r, c, x, y, w, h, el, cap, txt, iso} */
const selected = new Set();
const layers=[keymap,...Array.from({length:3},()=>Array.from({length:ROWS},()=>Array(COLS).fill(1)))];
layers[1][0]=[53,58,59,60,61,62,63,64,65,66,67,68,69,76,1];
layers[1][1]=[57,172,174,171,1,1,1,1,73,72,75,74,70,1,1];
layers[1][2]=[1,168,170,169,1,1,1,1,71,82,78,77,1,1,1];
layers[1][3].splice(7,5,178,1,80,81,79);
let screen="map", level=0, focusKey=null, historyStack=[], pollId=0;
const seen=new Set(), down=new Set();
let tool = "paint", painting = false;

/* ---------- Tastatur zeichnen ---------- */
const svg = document.getElementById("kb");
const NS = "http://www.w3.org/2000/svg";
(function buildKeys() {
  let y = 0;
  for (const row of KLE) {
    let x = 0, w = 1, h = 1, iso = false;
    for (const e of row) {
      if (typeof e === "object") { x += e.x || 0; w = e.w || 1; h = e.h || 1; iso = !!e.w2; continue; }
      const [r, c] = e.split(",").map(Number);
      keys.push({r, c, x, y, w, h, iso});
      x += w; w = 1; h = 1; iso = false;
    }
    y += 1;
  }
  const pad = 0.05;
  /* 3D-Kappe: dunkler Sockel (base), darauf die eingerückte Oberseite (cap) mit Glanz (gloss) */
  const defs=document.createElementNS(NS,"defs");
  defs.innerHTML='<linearGradient id="gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-color="#000" stop-opacity=".08"/></linearGradient>';
  svg.append(defs);
  const shape=(k,l,t,r,b,rx)=>{
    let el;
    if (k.iso) {
      el = document.createElementNS(NS, "path");
      const x0 = k.x - 0.25 + l, x1 = k.x + l, x2 = k.x + k.w - r, y0 = k.y + t, y1 = k.y + 1 - (b - pad), y2 = k.y + 2 - b;
      el.setAttribute("d", `M${x0},${y0} H${x2} V${y2} H${x1} V${y1} H${x0} Z`);
    } else {
      el = document.createElementNS(NS, "rect");
      el.setAttribute("x", k.x + l); el.setAttribute("y", k.y + t);
      el.setAttribute("width", k.w - l - r); el.setAttribute("height", k.h - t - b);
      el.setAttribute("rx", rx);
    }
    return el;
  };
  const FL=.115, FT=.075, FB=.17;   /* Einzug der Oberseite: Seiten, oben, unten */
  for (const k of keys) {
    const g = document.createElementNS(NS, "g");
    g.setAttribute("class", "key");
    const base = shape(k, pad, pad, pad, pad, .1); base.setAttribute("class", "base");
    const cap = shape(k, FL, FT, FL, FB, .07); cap.setAttribute("class", "cap");
    const gloss = shape(k, FL, FT, FL, FB, .07); gloss.setAttribute("class", "gloss"); gloss.setAttribute("fill", "url(#gloss)");
    const mid = k.y + (FT + (k.iso ? 1 : k.h) - FB) / 2;
    const txt = document.createElementNS(NS, "text");
    txt.setAttribute("x", k.x + k.w/2); txt.setAttribute("y", mid);
    const pos=document.createElementNS(NS,"text");
    pos.setAttribute("class","pos");
    pos.setAttribute("x",k.x+k.w/2); pos.setAttribute("y",mid+.24);
    pos.textContent=k.r+","+k.c;
    k.pos=pos;
    g.setAttribute("tabindex","0");g.setAttribute("role","button");
    g.addEventListener("keydown",ev=>{
      if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();act(k,ev)}
    });
    g.append(base, cap, gloss, txt, pos);
    svg.append(g);
    Object.assign(k, {el: g, cap, base, txt});
    g.addEventListener("pointerdown", ev => { if (ev.button === 2) return; ev.preventDefault(); painting = screen==="rgb"; if(painting&&tool==="paint"&&!ev.ctrlKey)pushLight(); act(k, ev); });
    g.addEventListener("pointerenter", ev => { if (painting) act(k, ev); });
  }
  window.addEventListener("pointerup", () => { if (painting) { painting = false; flush(); } });
  /* Werks-Beschriftung, bis die echte Belegung gelesen ist */
  const def = [[0x29,0x1E,0x1F,0x20,0x21,0x22,0x23,0x24,0x25,0x26,0x27,0x2D,0x2E,0x2A,0x4C],[0x2B,0x14,0x1A,0x08,0x15,0x17,0x1C,0x18,0x0C,0x12,0x13,0x2F,0x30,0,0x4B],[0x39,0x04,0x16,0x07,0x09,0x0A,0x0B,0x0D,0x0E,0x0F,0x33,0x34,0x31,0x28,0x4E],[0xE1,0x64,0x1D,0x1B,0x06,0x19,0x05,0x11,0x10,0x36,0x37,0x38,0,0xE5,0x52],[0xE0,0xE3,0xE2,0,0,0x2C,0,0,0,0xE6,0x5221,0xE4,0x50,0x51,0x4F]];
  for (let r = 0; r < ROWS; r++) keymap[r] = def[r].slice();
})();

function hex(rgb) { return "#" + rgb.map(v => v.toString(16).padStart(2, "0")).join(""); }
function unhex(h) { return [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)); }
function redraw(k) {
  for (const key of (k ? [k] : keys)) {
    const {r,c}=key;
    const code=layers[screen==="map"?level:0][r][c];
    const rgb=colors[r][c];
    const text=code===1?"▽":code===0?"–":code===44?"Space":code===0x5221?"Fn":codeName(code);
    const special=(r===0&&c===0)||key.iso;
    const shade=special?"#459f92":(r===4||key.w>1||c===14||c===13)?"#454b56":"#30353d";
    const fill=screen==="rgb"?hex(rgb):screen==="test"&&down.has(key)?"#5ce1c3":screen==="test"&&seen.has(key)?"#4d658c":shade;
    key.cap.setAttribute("fill",fill);key.base.setAttribute("fill",fill);
    const [red,green,blue]=unhex(fill);
    const light=red*.299+green*.587+blue*.114<160;
    key.txt.setAttribute("class",light?"light":"");
    key.pos.style.color=light?"white":"black";
    key.pos.style.display=byId("showPos").checked?"":"none";
    const display=text.replace("Umschalten ","TG ").replace("Halten ","MO ").replace("Einmal ","1× ");
    key.txt.textContent=display;
    key.txt.style.fontSize=(display.length>4?Math.min(.2,1.35*key.w/display.length):.22)+"px";
    key.el.setAttribute("aria-label",text+" ("+r+","+c+")");
    key.el.classList.toggle("sel",screen==="rgb"&&selected.has(key));
    key.el.classList.toggle("target",screen==="map"?focusKey===key:screen==="mac"&&target===key);
  }
  const n = selected.size;
  document.getElementById("fillSel").disabled = !n;
  document.getElementById("clearSel").disabled = !n;
}

/* ---------- Werkzeuge ---------- */
const colorIn = document.getElementById("color");
/* Farbe: Farbfeld (öffnet die Farbauswahl des Systems) und Hex-Eingabe */
const hexIn = document.getElementById("pickHex");
function fromRgb(rgb){ colorIn.value = hex(rgb.map(v => Math.max(0, Math.min(255, Math.round(v))))); hexIn.value = colorIn.value; }
hexIn.onchange = ev => { let v = ev.target.value.trim(); if (!v.startsWith("#")) v = "#" + v; if (/^#[0-9a-f]{6}$/i.test(v)) { fromRgb(unhex(v)); setTool("paint"); } else hexIn.value = colorIn.value; };
colorIn.addEventListener("input", () => { hexIn.value = colorIn.value; setTool("paint"); });
function act(k, ev) {
  if(screen==="map"){focusKey=k; updateMap(); return}
  if(screen==="test"){if(!dev){seen.add(k);showTest()}return}
  if(screen==="mac"){chooseKey(k); return}
  if(screen!=="rgb")return;
  if(window.fxPreview&&fxPreview.active)fxPreview.hit(k);
  if (ev.ctrlKey) { selected.has(k) ? selected.delete(k) : selected.add(k); redraw(k); redraw(); return; }
  if (tool === "pick") { fromRgb(colors[k.r][k.c]); setTool("paint"); return; }
  setColor(k, unhex(colorIn.value));
}
function setColor(k, rgb) {
  colors[k.r][k.c] = rgb.slice();
  redraw(k);
  dirtyRows.add(k.r);
  if (!painting) flush();
}
function setTool(t) {
  tool = t;
  document.getElementById("toolPaint").classList.toggle("active", t === "paint");
  document.getElementById("toolPick").classList.toggle("active", t === "pick");
}
document.getElementById("toolPaint").onclick = () => setTool("paint");
document.getElementById("toolPick").onclick = () => setTool("pick");
document.getElementById("fillAll").onclick = () => { for (const k of keys) colors[k.r][k.c] = unhex(colorIn.value); allDirty(); };
document.getElementById("fillSel").onclick = () => { for (const k of selected) colors[k.r][k.c] = unhex(colorIn.value); for (const k of selected) dirtyRows.add(k.r); redraw(); flush(); };
document.getElementById("clearSel").onclick = () => { selected.clear(); redraw(); };
const SW = ["#ff2a2a","#ff8a00","#ffd400","#3ddc5a","#00d5ff","#2a5bff","#9b4dff","#ff3fb4","#ffffff","#000000"];
for (const s of SW) {
  const d = document.createElement("div");
  d.className = "swatch"; d.style.background = s; d.title = s;
  d.onclick = () => { fromRgb(unhex(s)); setTool("paint"); };
  document.getElementById("swatches").append(d);
}
function allDirty() { for (let r = 0; r < ROWS; r++) dirtyRows.add(r); redraw(); flush(); }

function hsv(h, s, v) {
  const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return [f(5), f(3), f(1)].map(x => Math.round(x * 255));
}
document.querySelectorAll("[data-preset]").forEach(b => b.onclick = () => {
  const p = b.dataset.preset;
  for (const k of keys) {
    const kc = keymap[k.r][k.c];
    let c;
    if (p === "off") c = [0, 0, 0];
    else if (p === "rainbow") c = hsv((k.x + k.w / 2) / 16 * 360, 1, 1);
    else if (p === "wasd") c = [0x1A, 0x04, 0x16, 0x07].includes(kc) ? [255, 30, 30] : (kc >= 0x1E && kc <= 0x21 ? [255, 140, 0] : [20, 60, 255]);
    else {  /* Gruppen: Buchstaben, Zahlen, Rest */
      if (kc >= 0x04 && kc <= 0x1D) c = [255, 255, 255];
      else if (kc >= 0x1E && kc <= 0x27) c = [0, 200, 255];
      else if (kc >= 0x4F && kc <= 0x52) c = [255, 60, 180];
      else c = [255, 140, 0];
    }
    colors[k.r][k.c] = c;
  }
  allDirty();

});

/* ---------- USB (VIA Raw HID, 32 Byte) ---------- */
let dev = null, busy = Promise.resolve();
const dirtyRows = new Set();
const statusEl = document.getElementById("status");
function status(t, cls = "") { statusEl.textContent = t; statusEl.className = "status " + cls; }

function request(bytes) {
  const device=dev;
  const job = busy.then(() => new Promise((resolve, reject) => {
    if (!device || device!==dev) return reject(new Error("Getrennt"));
    const out = new Uint8Array(32); out.set(bytes);
    const timer = setTimeout(() => { device.removeEventListener("inputreport", on); reject(new Error("Zeitüberschreitung")); }, 1000);
    function on(e) {
      const d = new Uint8Array(e.data.buffer,e.data.byteOffset,e.data.byteLength);
      if (d[0] !== out[0] && d[0] !== 0xFF) return;
      clearTimeout(timer); device.removeEventListener("inputreport", on); resolve(d);
    }
    device.addEventListener("inputreport", on);
    device.sendReport(0, out).catch(err => { clearTimeout(timer); device.removeEventListener("inputreport", on); reject(err); });
  }));
  busy = job.catch(() => {});
  return job;
}

const SET = 0x07, GET = 0x08, SAVE = 0x09;
let baseline=null, saveTimer=null, lightJobs=Promise.resolve(), revision=0;
function lightSnapshot(){
  return JSON.stringify([colors,+byId("bright").value,byId("effect").value,byId("speed").value,byId("fxColor").value]);
}
function queueLight(task){
  const device=dev;
  if(!device)return;
  clearTimeout(saveTimer);
  const version=++revision;
  byId("saveState").textContent="Live-Vorschau · Wird automatisch gespeichert …";
  lightJobs=lightJobs.then(async()=>{
    if(device!==dev)return;
    try{
      await task();
      if(version!==revision||device!==dev)return;
      if(lightSnapshot()===baseline){
        byId("saveState").textContent="Keine Änderungen.";
        return;
      }
      saveTimer=setTimeout(()=>saveLight(device,version),800);
    }catch(e){
      if(device===dev)byId("saveState").textContent="Übertragung fehlgeschlagen · "+e.message;
    }
  });
}
async function saveLight(device,version){
  if(device!==dev||version!==revision)return;
  const snapshot=lightSnapshot();
  try{
    await checked([SAVE,0]);
    if(device!==dev)return;
    baseline=snapshot;
    const msg=await savedMessage();
    if(version===revision)byId("saveState").textContent=msg;
  }catch(e){
    if(device===dev)byId("saveState").textContent="Speichern fehlgeschlagen · "+e.message;
  }
}
function flush(){
  const rows=[...dirtyRows];dirtyRows.clear();
  if(!rows.length)return;
  const activate=!byId("perkey").checked;
  byId("perkey").checked=true;
  const device=dev;
  queueLight(async()=>{
    for(const r of rows){
      for(let c0=0;c0<COLS;c0+=8){
        if(device!==dev)return;
        const n=Math.min(8,COLS-c0),msg=[SET,0,2,r,c0,n];
        for(let c=c0;c<c0+n;c++)msg.push(...colors[r][c]);
        await checked(msg);
      }
    }
    if(activate&&device===dev)await checked([SET,3,2,45]);
  });
}

async function readAll() {
  const ver = await request([0x01]);
  if (ver[0] !== 0x01) throw new Error("Tastatur antwortet nicht wie erwartet");
  for (let r = 0; r < ROWS; r++)
    for (let c0 = 0; c0 < COLS; c0 += 8) {
      const d = await request([GET, 0, 2, r, c0, 8]);
      if (d[0] === 0xFF) throw new Error("Firmware kennt keine Tastenfarben – bitte DK-C0.04 flashen");
      for (let i = 0; i < d[5]; i++) colors[r][c0 + i] = [d[6 + 3 * i], d[7 + 3 * i], d[8 + 3 * i]];
    }
  const buf=[];
  for(let off=0;off<600;off+=28){
    const n=Math.min(28,600-off);
    const reply=await checked([0x12,off>>8,off&255,n]);
    buf.push(...reply.slice(4,4+n));
  }
  let i=0;
  for(const rows of layers) for(const row of rows)
    for(let c=0;c<COLS;c++) row[c]=(buf[i++]<<8)|buf[i++];
  historyStack=[];
  updateMap();
  const b = await request([GET, 3, 1]);
  const e = await request([GET, 3, 2]);
  document.getElementById("bright").value = b[3];
  document.getElementById("brightVal").textContent = b[3];
  const sp = await request([GET, 3, 3]);
  const co = await request([GET, 3, 4]);
  lastEffect = e[3] === 45 ? 1 : e[3];
  showEffect(e[3]);
  document.getElementById("speed").value = sp[3];
  document.getElementById("fxColor").value = hsToHex(co[3], co[4]);
  lightHistory.length=0; byId("lightUndo").disabled=true;
  redraw();
}

/* ---------- Rückgängig für Farben und Licht ---------- */
const lightHistory=[];
function lightState(){return {colors:colors.map(r=>r.map(c=>c.slice())),bright:+byId("bright").value,effect:+byId("effect").value,speed:+byId("speed").value,fx:byId("fxColor").value}}
function pushLight(){
  const st=lightState(), top=lightHistory.at(-1);
  if(top&&JSON.stringify(top)===JSON.stringify(st))return;
  lightHistory.push(st);
  if(lightHistory.length>50)lightHistory.shift();
  byId("lightUndo").disabled=false;
}
function undoLight(){
  const now=JSON.stringify(lightState());
  let st;
  while((st=lightHistory.pop())&&JSON.stringify(st)===now){}
  byId("lightUndo").disabled=!lightHistory.length;
  if(!st)return;
  st.colors.forEach((row,r)=>row.forEach((c,i)=>colors[r][i]=c.slice()));
  byId("bright").value=st.bright;byId("brightVal").textContent=st.bright;
  showEffect(st.effect);byId("speed").value=st.speed;byId("fxColor").value=st.fx;
  redraw();
  const device=dev;
  queueLight(async()=>{
    for(let r=0;r<ROWS;r++)
      for(let c0=0;c0<COLS;c0+=8){
        if(device!==dev)return;
        const n=Math.min(8,COLS-c0),msg=[SET,0,2,r,c0,n];
        for(let c=c0;c<c0+n;c++)msg.push(...colors[r][c]);
        await checked(msg);
      }
    await checked([SET,3,1,st.bright]);
    await checked([SET,3,2,st.effect]);
    await checked([SET,3,3,st.speed]);
    await checked([SET,3,4,...hexToHs(st.fx)]);
  });
}
document.getElementById("lightUndo").onclick=undoLight;
addEventListener("keydown",e=>{
  if(screen!=="rgb"||!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!=="z"||e.target?.matches?.("input,textarea"))return;
  e.preventDefault();undoLight();
});
/* Zustand vor jeder Änderung merken */
for(const id of ["fillAll","fillSel"])document.getElementById(id).addEventListener("pointerdown",pushLight,true);
document.querySelectorAll("[data-preset]").forEach(b=>b.addEventListener("pointerdown",pushLight,true));
document.getElementById("bright").addEventListener("pointerdown",pushLight);
document.getElementById("bright").addEventListener("keydown",pushLight);
document.getElementById("perkey").addEventListener("click",pushLight,true);
for(const id of ["effect","speed","fxColor"]){const el=document.getElementById(id);el.addEventListener("pointerdown",pushLight);el.addEventListener("keydown",pushLight)}

let lastEffect = 1;
const EFFECTS=[["Ruhig",[[1,"Einfarbig"],[2,"Sondertasten andersfarbig"],[3,"Verlauf oben–unten"],[4,"Verlauf links–rechts"],[5,"Atmen"],[25,"Farbatmen"],[0,"Aus"]]],
 ["Regenbogen",[[12,"Farbwechsel (alle)"],[13,"Regenbogen links–rechts"],[14,"Regenbogen oben–unten"],[15,"Regenbogen-Pfeil"],[16,"Regenbogen von innen"],[17,"Regenbogen von innen, doppelt"],[18,"Regenbogen-Windrad"],[19,"Regenbogen-Spirale"],[20,"Leuchtfeuer"],[21,"Regenbogen-Leuchtfeuer"],[22,"Doppel-Windrad"],[26,"Farbpendel"],[27,"Farbwelle"]]],
 ["Bänder und Spiralen",[[6,"Lichtband (Farbe)"],[7,"Lichtband (Helligkeit)"],[8,"Windrad (Farbe)"],[9,"Windrad (Helligkeit)"],[10,"Spirale (Farbe)"],[11,"Spirale (Helligkeit)"]]],
 ["Tropfen und Pixel",[[23,"Regentropfen"],[24,"Bunte Regentropfen"],[28,"Pixelregen"],[29,"Pixelfluss"],[30,"Pixel-Fraktal"],[32,"Digitaler Regen"]]],
 ["Beim Tippen",[[31,"Tipp-Heatmap"],[33,"Aufleuchten"],[34,"Farbwechsel"],[35,"Welle"],[36,"Welle mehrfach"],[37,"Kreuz"],[38,"Kreuz mehrfach"],[39,"Nexus"],[40,"Nexus mehrfach"],[41,"Spritzer"],[42,"Spritzer mehrfach"],[43,"Spritzer einfarbig"],[44,"Spritzer einfarbig, mehrfach"]]],
 ["Eigene",[[45,"Eigene Farben je Taste"],[46,"Eigene Farben atmen"],[47,"Eigene Farben beim Tippen"]]]];
for(const [g,list] of EFFECTS){const og=document.createElement("optgroup");og.label=g;for(const [v,n] of list)og.append(new Option(n,v));document.getElementById("effect").append(og)}
function hexToHs(hex){
  const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;
  let h=0;if(d){h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h/=6;if(h<0)h+=1}
  return [Math.round(h*255)&255,mx?Math.round(d/mx*255):0];
}
function hsToHex(h,s){return "#"+hsv(h/255*360,s/255,1).map(x=>x.toString(16).padStart(2,"0")).join("")}
function showEffect(e){
  document.getElementById("effect").value=e;
  document.getElementById("perkey").checked=e===45;
  document.getElementById("fxOpts").style.opacity=e===45||e===0?.45:1;
  document.getElementById("effect").querySelector('optgroup[label="Eigene"]').querySelectorAll("option").forEach(o=>{if(+o.value>45)o.disabled=fwLevel>0&&fwLevel<7});
}
document.getElementById("effect").onchange=ev=>{
  const e=+ev.target.value; if(e!==45)lastEffect=e; showEffect(e);
  queueLight(()=>checked([SET,3,2,e]));
};
document.getElementById("speed").oninput=ev=>{const v=+ev.target.value;queueLight(()=>checked([SET,3,3,v]))};
document.getElementById("fxColor").oninput=ev=>{const [h,s]=hexToHs(ev.target.value);queueLight(()=>checked([SET,3,4,h,s]))};
document.getElementById("perkey").onchange=ev=>{
  const effect=ev.target.checked?45:lastEffect;
  showEffect(effect);
  queueLight(()=>checked([SET,3,2,effect]));
};
document.getElementById("bright").oninput=ev=>{
  const v=+ev.target.value;
  byId("brightVal").textContent=v;
  queueLight(()=>checked([SET,3,1,v]));
};

const isStudioDev=d=>d.vendorId===0x3233&&d.productId===0x5311&&d.collections.some(c=>c.usagePage===0xFF60&&c.usage===0x61);
let updating=false, connecting=false;
async function connect(given) {
  if(updating||connecting||dev)return;
  connecting=true;
  try {
    const list = given?[given]:await navigator.hid.requestDevice({filters: [{vendorId: 0x3233, productId: 0x5311, usagePage: 0xFF60, usage: 0x61}]});
    if (!list.length) return;
    document.querySelector("main").inert=true;
    byId("connect").disabled=true;
    dev = list[0];
    if (!dev.opened) await dev.open();
    status("Lese Farben …");
    seen.clear();dirtyRows.clear();
    await readAll();
    baseline=lightSnapshot();byId("saveState").textContent="Änderungen werden automatisch gespeichert.";
    await detectStudio();
    status("Verbunden · " + dev.productName, "ok");
    view(screen);
    document.getElementById("connect").textContent = "Verbunden";
    document.getElementById("connect").disabled = true;
  } catch (e) { dev = null; byId("connect").disabled=false; enableStudio(false); status("Fehler: " + e.message, "err"); }
  finally { connecting=false; document.querySelector("main").inert=false; }
}
/* Genau eine bekannte Tastatur: ohne Klick verbinden. Bei mehreren entscheidet der Nutzer. */
async function autoConnect(){
  if(window.studioDesktop?.offline||updating||dev||connecting||!("hid" in navigator))return;
  const found=(await navigator.hid.getDevices()).filter(isStudioDev);
  if(found.length===1)connect(found[0]);
  else if(found.length>1)status("Mehrere Tastaturen gefunden · Bitte „Tastatur verbinden“ wählen");
}
if (!("hid" in navigator)) {
  document.getElementById("nohid").style.display = "block";
  document.getElementById("connect").disabled = true;
} else {
  document.getElementById("connect").onclick = () => connect();
  navigator.hid.addEventListener("connect", e => { if (isStudioDev(e.device)) setTimeout(autoConnect, 400); });
  navigator.hid.addEventListener("disconnect", e => {
    if (e.device === dev) {
      clearTimeout(saveTimer);revision++;baseline=null;enableStudio(false);
      dev = null; byId("saveState").textContent="Offline-Vorschau";historyStack=[]; down.clear(); view(screen); status("Getrennt", "err");
      const b = document.getElementById("connect"); b.disabled = false; b.textContent = "Tastatur verbinden";
    }
  });
}

const byId=id=>document.getElementById(id);
const modes=[...document.querySelectorAll(".modes button")];
const hints=["Ein Tastendruck spielt den Text einmal ab.","Der Text wiederholt sich, bis du loslässt.","Ein Druck startet die Wiederholung, der nächste stoppt sie.","Starttext einmal, mittlerer Text solange du hältst, Abschlusstext beim Loslassen."];
const fields=["pressText","holdText","upText"].map(byId);
let target=null, mode=1, ready=false, bank=null;
const tell=t=>byId("feedback").textContent=t;
function view(name){
  if(typeof stopRecording==="function")stopRecording();
  screen=name;
  pollId++;
  painting=false;
  const config=["map","mac","rgb"].includes(name);
  byId("mac").hidden=name!=="mac";
  byId("mapping").hidden=name!=="map";
  byId("levels").hidden=name!=="map";
  byId("tester").hidden=name!=="test";
  byId("preferences").hidden=name!=="settings";
  byId("automation").hidden=name!=="auto";
  document.querySelector("aside").hidden=!config;
  document.querySelector(".tools").hidden=name!=="rgb";
  for(const [id,active] of Object.entries({configure:config,testTab:name==="test",autoTab:name==="auto",settings:name==="settings",mapTab:name==="map",macTab:name==="mac",rgbTab:name==="rgb"}))
    byId(id).classList.toggle("active",active);
  byId("guide").textContent={
    map:"Oben eine Taste wählen, unten die neue Funktion anklicken.",
    rgb:"Eine Farbe wählen und einzelne Tasten anklicken.",
    mac:"Oben die Auslösetaste für das Makro wählen.",
    test:"Tasten drücken und die Markierungen prüfen.",
    settings:"Vorschau der Darstellung.",
    auto:"Läuft Live-Licht, zeigt die Tastatur hier die gesendeten Farben."
  }[name];
  notifyChange("");
  if(name==="map")palette(byId("palette").dataset.group||"Basis");
  if(name==="test"){down.clear();showTest(); if(dev)pollMatrix(pollId)}
  updateMap();
}
for(const [id,name] of Object.entries({configure:"map",mapTab:"map",testTab:"test",autoTab:"auto",settings:"settings",macTab:"mac",rgbTab:"rgb"}))
  byId(id).onclick=()=>view(name);
function chooseKey(k){
  if(target) target.el.classList.remove("target");
  target=k;
  k.el.classList.add("target");
  byId("choice").textContent="Taste "+(label(keymap[k.r][k.c]) || (keymap[k.r][k.c]===44?"Leertaste":k.r+","+k.c));
}
function setMode(m){
  mode=m;
  modes.forEach((b,i)=>{b.classList.toggle("active",i+1===m);b.setAttribute("aria-pressed",i+1===m)});
  byId("explain").textContent=hints[m-1];
  byId("phases").hidden=m!==4;
  byId("pace").hidden=m===1;
  tell("");
}
modes.forEach((b,i)=>b.onclick=()=>setMode(i+1));
setMode(1);
for(let i=0;i<16;i++) byId("slot").add(new Option("Makro "+(i+1),i));
function enableStudio(ok){
  ready=ok;
  for(const id of ["apply","stop","resetKey"])byId(id).disabled=!ok;
  byId("compat").textContent=ok?(fwLevel>=10?"DK-C0.10 (One 3 SF) · bis zu 8 Profile und Live-Licht":fwLevel>=9?"DK-C0.09 (One 3 SF) · bis zu 8 Profile":fwLevel>=8?"DK-C0.08 (One 3 SF) · Profile und Speicherbestätigung":fwLevel>=7?"DK-C0.07 (One 3 SF) · Text, Tasten, Maus, Profile":fwLevel>=6?"DK-C0.06 (One 3 SF) · Text, Tasten und Maus":"DK-C0.05 (One 3 SF) · nur Text, für Maus DK-C0.06 flashen")+" · 16 gemeinsame Speicherplätze":"Vorschau · Zum Zuweisen DK-C0.05 oder neuer verbinden.";
  byId("profiles").hidden=!(ok&&fwLevel>=7);
  byId("fwNow").textContent=ok?(fwLevel>=10?"DK-C0.10 (One 3 SF)":"DK-C0.0"+fwLevel+" (One 3 SF)"):"nicht verbunden";
  if(!ok){profileCount=3;profileMax=3}
  buildProfiles();
  if(!ok){bank=null;showMemory()}

}
async function checked(data){
  const reply=await request(data);
  if(reply.length!==32 || reply[0]!==data[0] || data.slice(1).some((b,i)=>reply[i+1]!==b))
    throw Error("Unerwartete Antwort der Tastatur");
  return reply;
}
async function readBank(){
  const data=[];
  for(let off=0;off<1024;off+=28){
    const n=Math.min(28,1024-off);
    const d=await checked([14,off>>8,off&255,n]);
    data.push(...d.slice(4,4+n));
  }
  return parseBank(data);
}
function parseBank(data){
  const slots=[];
  let start=0;
  for(let i=0;i<16;i++){
    const end=data.indexOf(0,start);
    if(end<0)throw Error("Makrospeicher unvollständig");
    slots.push(data.slice(start,end));
    start=end+1;
  }
  if(data.slice(start).some(Boolean))throw Error("Unbekannte Daten im Makrospeicher");
  return slots;
}
async function detectStudio(){
  enableStudio(false);
  const d=await request([GET,0,3]);
  if(d[0]!==GET || d[3]<5)return;
  fwLevel=d[3];
  if(fwLevel>=7){
    const pr=await checked([GET,0,7]); profile=pr[3];
    if(fwLevel>=9){profileCount=pr[4];profileMax=pr[5]}else{profileCount=3;profileMax=3}
    const tl=await checked([GET,0,8]); setLayout(tl[3]===1?"us":"de",true);
  }
  bank=await readBank();
  enableStudio(true);
  nameSlots();
  loadSlot();
}
function showMemory(){
  const used=bank?bank.reduce((sum,slot)=>sum+slot.length+1,0):0;
  byId("memory").value=used;
  byId("memoryText").textContent=bank?used+" / 1.024 Bytes · "+(1024-used)+" frei · Makro "+(+byId("slot").value+1)+" belegt "+(bank[+byId("slot").value].length+1)+" Bytes":"Makrospeicher · 1.024 Bytes";
}
/* Makroliste: Nummer und Anfang des Inhalts statt „M0 · belegt“ */
function nameSlots(){
  for(let i=0;i<16;i++){
    const a=bank?.[i]||[];let t="leer";
    if(a.length){try{t=a[0]===1&&a[1]===5?decodeParts(a.slice(4)).filter(Boolean).join(" … ").replace(/\s+/g," ").trim():"VIA-Makro"}catch{t="belegt"}
      if(!t)t="belegt"; if(t.length>24)t=t.slice(0,23)+"…"}
    byId("slot").options[i].text="Makro "+(i+1)+" · "+t;
  }
}
function loadSlot(){
  showMemory();
  const a=bank?.[+byId("slot").value]||[];
  fields.forEach(f=>f.value="");
  setMode(1);
  if(!a.length)return;
  if(a[0]!==1||a[1]!==5||a[2]<1||a[2]>4){tell("VIA-Makro vorhanden. Zum Bearbeiten in VIA öffnen.");return}
  setMode(a[2]);
  showGap(a[3]);
  const parts=decodeParts(a.slice(4)).slice(0,3), rep=a[2]===4?1:0;
  const tail=a[3]===1&&a[2]>1&&parts[rep]?.match(/\[(\d+(?:,\d+)?) (ms|s)\]$/);
  if(tail){
    const ms=Math.round(+tail[1].replace(",",".")*(tail[2]==="s"?1000:1));
    if(ms>250){parts[rep]=parts[rep].slice(0,-tail[0].length);showGap(ms)}
  }
  parts.forEach((v,i)=>fields[i].value=v);
}
byId("slot").onchange=loadSlot;
/* ---------- Pausen: ms oder s ---------- */
const MAX_DELAY=999999;
function fmtDelay(ms){
  if(ms<1000)return ms+" ms";
  return (ms/1000).toLocaleString("de-DE",{maximumFractionDigits:3,useGrouping:false})+" s";
}
function gapMs(){
  const v=+String(byId("gap").value).replace(",","."), ms=Math.round(v*+byId("gapUnit").value);
  if(!Number.isFinite(ms)||ms<1||ms>MAX_DELAY)throw Error("Pause von 1 ms bis "+fmtDelay(MAX_DELAY)+" wählen.");
  return ms;
}
function showGap(ms){
  const s=ms>=1000&&ms%100===0;
  byId("gapUnit").value=s?"1000":"1";
  byId("gap").value=String(s?ms/1000:ms).replace(".",",");
}

/* ---------- Aktionen im Makrotext ---------- */
const MOUSE_CODES=[0xD1,0xD2,0xD3,0xD4,0xD5,0xD9,0xDA,0xDB,0xDC,0xCD,0xCE,0xCF,0xD0,0xDD,0xDE,0xDF];
let fwLevel=0;
const nameOf=c=>c===44?"Leertaste":codeName(c);
let codeMap=null;
const CODE_BY_NAME=()=>codeMap??=(()=>{const m={};for(const c of [...range(4,161),...range(0xE0,8),...MOUSE_CODES]){const n=nameOf(c);if(n&&n!=="·"&&!n.startsWith("0x")&&!(n in m))m[n.toLowerCase()]=c}return m})();
function encodePart(text){
  const out=[];let i=0;
  while(i<text.length){
    if(text.startsWith("[[",i)){out.push(91);i+=2;continue}
    if(text[i]==="["){
      const j=text.indexOf("]",i);
      if(j<0)throw Error("Fehlende ] nach Position "+(i+1)+".");
      const tok=text.slice(i+1,j).trim();i=j+1;
      let m=tok.match(/^(\d+(?:[.,]\d+)?)\s*(ms|s)$/i);
      if(m){
        const ms=Math.round(+m[1].replace(",",".")*(m[2].toLowerCase()==="s"?1000:1));
        if(ms<1||ms>MAX_DELAY)throw Error("Pause ["+tok+"] muss zwischen 1 ms und "+fmtDelay(MAX_DELAY)+" liegen.");
        out.push(1,4,...new TextEncoder().encode(String(ms)),124);continue;
      }
      const whole=CODE_BY_NAME()[tok.toLowerCase()];
      if(whole!==undefined){out.push(1,1,whole);continue}
      m=tok.match(/^(.+)\s+([↓↑])$/);
      const code=m?CODE_BY_NAME()[m[1].trim().toLowerCase()]:undefined;
      if(code===undefined)throw Error("Unbekannte Aktion ["+tok+"].");
      out.push(1,m[2]==="↓"?2:3,code);continue;
    }
    const ch=text[i];i++;
    if(/[^\x20-\x7e\n\täöüÄÖÜß€]/u.test(ch))throw Error("Der Text enthält nicht unterstützte Zeichen ("+ch+").");
    out.push(...new TextEncoder().encode(ch));
  }
  return out;
}
function decodeParts(a){
  const parts=[""];let txt=[];
  const flush=()=>{if(txt.length){parts[parts.length-1]+=new TextDecoder().decode(Uint8Array.from(txt)).replaceAll("[","[[");txt=[]}};
  for(let i=0;i<a.length;){
    const b=a[i];
    if(b===2){flush();parts.push("");i++;continue}
    if(b===1){
      flush();const op=a[i+1];
      if(op===4){let j=i+2,d="";while(j<a.length&&a[j]!==124)d+=String.fromCharCode(a[j++]);parts[parts.length-1]+="["+fmtDelay(+d)+"]";i=j+1;continue}
      const n=nameOf(a[i+2]);parts[parts.length-1]+="["+n+(op===2?" ↓":op===3?" ↑":"")+"]";i+=3;continue;
    }
    txt.push(b);i++;
  }
  flush();return parts;
}

/* ---------- Aufnahme ---------- */
const KEY_HID=(()=>{const m={};const az="ABCDEFGHIJKLMNOPQRSTUVWXYZ";for(let i=0;i<26;i++)m["Key"+az[i]]=4+i;
  for(let i=1;i<=9;i++)m["Digit"+i]=29+i;m.Digit0=39;
  Object.assign(m,{Enter:40,Escape:41,Backspace:42,Tab:43,Space:44,Minus:45,Equal:46,BracketLeft:47,BracketRight:48,Backslash:49,
   Semicolon:51,Quote:52,Backquote:53,Comma:54,Period:55,Slash:56,CapsLock:57,PrintScreen:70,ScrollLock:71,Pause:72,Insert:73,
   Home:74,PageUp:75,Delete:76,End:77,PageDown:78,ArrowRight:79,ArrowLeft:80,ArrowDown:81,ArrowUp:82,IntlBackslash:100,
   ControlLeft:224,ShiftLeft:225,AltLeft:226,MetaLeft:227,ControlRight:228,ShiftRight:229,AltRight:230,MetaRight:231});
  for(let i=1;i<=12;i++)m["F"+i]=57+i;return m})();
let lastField=null, rec=null;
for(const f of ["pressText","holdText","upText"])byId(f).addEventListener("focus",e=>lastField=e.target);
function recPush(token){
  const now=performance.now();
  if(rec.last!==null&&byId("realDelay").checked){const ms=Math.round(now-rec.last);if(ms>=1)rec.out.push("["+fmtDelay(Math.min(ms,MAX_DELAY))+"]")}
  rec.last=now;rec.out.push(token);
  rec.field.value=rec.before+rec.out.join("");
}
const recKey=e=>{
  if(e.repeat){e.preventDefault();return}
  const code=KEY_HID[e.code];
  e.preventDefault();e.stopPropagation();
  if(code===undefined){tell("Taste "+e.code+" wird nicht unterstützt.");return}
  recPush("["+nameOf(code)+(e.type==="keydown"?" ↓":" ↑")+"]");
};
const BTN=[0xD1,0xD3,0xD2,0xD4,0xD5];
const recMouse=e=>{
  e.preventDefault();
  if(e.button>4)return;
  recPush("["+nameOf(BTN[e.button])+(e.type==="mousedown"?" ↓":" ↑")+"]");
};
const recWheel=e=>{
  e.preventDefault();
  if(e.deltaY)recPush("["+nameOf(e.deltaY<0?0xD9:0xDA)+"]");
  else if(e.deltaX)recPush("["+nameOf(e.deltaX<0?0xDB:0xDC)+"]");
};
const block=e=>e.preventDefault();
function stopRecording(){
  if(!rec)return;
  removeEventListener("keydown",recKey,true);removeEventListener("keyup",recKey,true);
  const box=byId("recBox");
  box.removeEventListener("mousedown",recMouse);box.removeEventListener("mouseup",recMouse);
  box.removeEventListener("wheel",recWheel);box.removeEventListener("contextmenu",block);box.removeEventListener("auxclick",block);
  box.hidden=true;byId("record").classList.remove("on");byId("record").textContent="● Aufnehmen";
  tell(rec.out.length?"Aufnahme übernommen: "+rec.out.filter(t=>!/ m?s\]$/.test(t)).length+" Aktionen.":"Nichts aufgenommen.");
  rec=null;
}
byId("record").onclick=()=>{
  if(rec)return stopRecording();
  const field=lastField&&!lastField.closest("[hidden]")?lastField:byId("pressText");
  rec={field,before:field.value,out:[],last:null};
  const box=byId("recBox");box.hidden=false;box.focus();
  addEventListener("keydown",recKey,true);addEventListener("keyup",recKey,true);
  box.addEventListener("mousedown",recMouse);box.addEventListener("mouseup",recMouse);
  box.addEventListener("wheel",recWheel,{passive:false});box.addEventListener("contextmenu",block);box.addEventListener("auxclick",block);
  byId("record").classList.add("on");byId("record").textContent="■ Fertig";
  tell("Aufnahme in „"+field.closest("label").firstChild.textContent.trim()+"“.");
};

function draft(){
  const parts=fields.slice(0,mode===4?3:1).map(f=>f.value);
  if(!parts.some(Boolean))throw Error("Bitte Text eingeben.");
  let gap=mode===1?100:gapMs();
  const enc=parts.map(encodePart);
  /* Die Firmware speichert bis 250 ms im Kopf; längere Pausen hängen als Pause-Aktion
   * an den wiederholten Teil (Halten/Schalter: ganzer Text, Sequenz: Mittelteil). */
  if(gap>250){enc[mode===4?1:0].push(1,4,...new TextEncoder().encode(String(gap)),124);gap=1}
  if(fwLevel<6&&enc.some(p=>p.includes(1)))throw Error("Aktionen, Maus und Pausen über 250 ms brauchen DK-C0.06 (One 3 SF).");
  if(kbLayout==="us"&&parts.some(t=>/[^\x00-\x7f]/.test(t.replace(/\[[^\]]*\]/g,""))))throw Error("Im US-Layout gehen nur Zeichen ohne Umlaute.");
  const a=[1,5,mode,gap,...enc.flatMap((p,i)=>i?[2,...p]:p)];
  const slots=bank?bank.slice():Array.from({length:16},()=>[]);
  slots[+byId("slot").value]=a;
  const bytes=slots.flatMap(s=>s.concat(0));
  if(bytes.length>1024)throw Error("Makrospeicher um "+(bytes.length-1024)+" Bytes überschritten.");
  return {bytes,parts};
}
byId("preview").onclick=()=>{
  try{
    const {parts,bytes}=draft();
    tell(parts.map((s,i)=>["Drücken","Halten","Loslassen"][i]+" → "+(s||"–")).join("\n")+"\n"+bytes.length+" / 1024 Bytes");
  }catch(e){tell(e.message)}
};
async function assign(reset){
  if(!ready||!target)return tell("Zuerst eine Taste auswählen.");
  const {r,c}=target, layer=+byId("layer").value, id=+byId("slot").value;
  const pos=[layer,r,c], lname=byId("layer").selectedOptions[0].text;
  const panel=byId("mac");
  panel.inert=true; svg.inert=true;
  try{
    const data=reset?null:draft().bytes;
    const prev=await checked([4,...pos]);
    const old=(prev[4]<<8)|prev[5];
    const prevKey="ducky-prev-"+profile+"-"+pos.join(",");
    let saved=null;try{saved=JSON.parse(localStorage.getItem(prevKey))}catch{}
    if(reset){
      if(old<0x7700||old>=0x7710)throw Error("Hier ist kein Makro zugewiesen ("+lname+"). Ist oben bei „Auslösen mit“ das Richtige gewählt?");
      if(Number.isInteger(saved)){
        if(!confirm(lname+": die vorherige Belegung „"+codeName(saved)+"“ wiederherstellen?"))return;
        await checked([5,...pos,saved>>8,saved&255]);
        await checked([SET,0,5]);
      }else{
        if(!confirm("Die vorherige Belegung ist auf diesem Gerät nicht bekannt. Auf die Werksbelegung zurücksetzen ("+lname+")?"))return;
        await checked([SET,0,6,...pos]);
      }
      try{localStorage.removeItem(prevKey)}catch{}
    }else{
      if(old===41 || (old>=0x5220 && old<0x5240))throw Error("Esc und Ebenenwechsel bleiben frei.");
      if(!confirm(lname+" · "+byId("choice").textContent+" ersetzen ("+(label(old)||"Code "+old)+") und Makro "+(id+1)+" zuweisen?"+(bank[id].length?" Der bisherige Inhalt von Makro "+(id+1)+" wird für alle Belegungen ersetzt.":"")))return;
      if(JSON.stringify(await readBank())!==JSON.stringify(bank))throw Error("Makros wurden extern geändert. Bitte neu verbinden.");
      while(data.length<1024)data.push(0);
      for(let off=0;off<1024;off+=26){
        const part=data.slice(off,off+26);
        await checked([SET,0,3,off>>8,off&255,part.length,...part]);
      }
      await checked([SET,0,4,...pos,id,prev[4],prev[5]]);
      if(old<0x7700||old>=0x7710)try{localStorage.setItem(prevKey,JSON.stringify(old))}catch{}
    }
    const result=await checked([4,...pos]);
    const value=(result[4]<<8)|result[5];
    layers[layer][r][c]=value;historyStack=[];redraw();
    await detectStudio();
    if(!reset){
      const actual=bank.flatMap(slot=>slot.concat(0));
      if(value!==0x7700+id || data.some((b,i)=>b!==(actual[i]??0)))
        throw Error("Bitte Belegung prüfen.");
    }
    tell("Übertragen und zurückgelesen. Bitte noch 2 Sekunden verbunden lassen.");
  }catch(e){tell(e.message)}finally{panel.inert=false;svg.inert=false}
}
byId("apply").onclick=()=>assign(false);
byId("resetKey").onclick=()=>assign(true);
byId("stop").onclick=()=>checked([SET,0,5]).then(()=>tell("Wiedergabe gestoppt."),e=>tell(e.message));

function notifyChange(msg,error=false){
  byId("notice").textContent=msg;
  byId("notice").classList.toggle("err",error);
}
function range(start,n){return Array.from({length:n},(_,i)=>start+i)}
const MOUSE_GROUP=[0xD1,0xD2,0xD3,0xD4,0xD5,0xD9,0xDA,0xDB,0xDC,0xCD,0xCE,0xCF,0xD0,0xDD,0xDE,0xDF];
const groups={
  "Basis":[41,...range(58,12),42,53,...range(30,10),45,46,43,20,26,8,21,23,28,24,12,18,19,47,48,57,4,22,7,9,10,11,13,14,15,51,52,49,40,225,100,29,27,6,25,5,17,16,54,55,56,229,224,227,226,44,230,228,80,81,82,79],
  "Navigation":range(70,13),
  "Medien":[168,169,170,171,172,173,174,178],
  "Maus":MOUSE_GROUP,
  "Ebenen":[1,0,...range(0x5221,3),...range(0x5261,3),...range(0x5281,3),...range(0x52c1,3)],
  "Makros":range(0x7700,16),
  "Profile":[0x7E00,0x7E01,0x7E02,...range(0x7E05,5),0x7E03,0x7E04],
  "Erweitert":[0x2129,0x222c,0x412c,0x52a1,0x52a2,0x52a4,0x52a8]
};
const titles={0:"Deaktiviert",1:"Transparent",44:"Leertaste",173:"Stopp",224:"Strg L",228:"Strg R",225:"Shift L",229:"Shift R",
  0x7E00:"Profil 1",0x7E01:"Profil 2",0x7E02:"Profil 3",0x7E03:"Profil weiter",0x7E04:"Profil zurück",
  0x7E05:"Profil 4",0x7E06:"Profil 5",0x7E07:"Profil 6",0x7E08:"Profil 7",0x7E09:"Profil 8",
  0x2129:"Esc / Strg",0x222c:"Space / Shift",0x412c:"Space / Fn",0x52a1:"Einmal Strg",0x52a2:"Einmal Shift",0x52a4:"Einmal Alt",0x52a8:"Einmal Win"};
for(const [base,title] of [[0x5220,"Halten"],[0x5260,"Umschalten"],[0x5280,"Einmal"],[0x52c0,"TT"]])
  for(let i=1;i<4;i++) titles[base+i]=title+" "+i;
function codeName(code){return titles[code]??(label(code)==="·"?"0x"+code.toString(16):label(code))}
function makeButton(text,parent,fn){
  const button=document.createElement("button");
  button.textContent=text;button.onclick=fn;parent.append(button);return button;
}
function updateMap(){
  const k=focusKey;
  byId("chosen").textContent=k?"Ebene "+level+"  /  "+codeName(layers[level][k.r][k.c])+"  →  Neue Funktion wählen":"Taste auswählen";
  byId("undo").disabled=!historyStack.length;
  [...byId("levels").querySelectorAll("button")].forEach((el,i)=>el.classList.toggle("active",level===i));
  redraw();
}
function palette(name){
  byId("palette").dataset.group=name;
  byId("palette").replaceChildren();
  for(const el of byId("groups").children) el.classList.toggle("active",el.textContent===name);
  for(const code of groups[name]){
    const txt=codeName(code);
    const btn=makeButton(txt,byId("palette"),()=>remap(code));
    if(txt.length>5)btn.className="wide";
    if(name==="Basis"){
      const units={42:2,46:3,43:3,40:2,225:2,229:2,44:6};
      btn.style.setProperty("--units",units[code]||1);
    }
    btn.title=txt+" · 0x"+code.toString(16).toUpperCase();
  }
  byId("guide").textContent=({
    Erweitert:"Bei Doppelfunktionen gilt links Antippen und rechts Halten. „Einmal“ wirkt auf die nächste Taste.",
    Ebenen:"Transparent übernimmt die untere Ebene. TT schaltet nach fünf schnellen Tipps um.",
    Profile:"Profile brauchen DK-C0.07 (One 3 SF), Profil 4 bis 8 und „zurück“ DK-C0.09. Jedes Profil hat eigene Belegung, Farben und Licht; Makros sind gemeinsam. Am besten auf die Fn-Ebene legen.",
    Makros:"M1 bis M16 weisen vorhandene Makros zu. Inhalte im Bereich Makros bearbeiten.",
    Maus:"Mausfunktionen brauchen DK-C0.06 (One 3 SF). Maus↑↓←→ bewegt den Zeiger, Langsam/Mittel/Schnell gelten beim Halten."
  })[name]||"Oben eine Taste wählen, unten die neue Funktion anklicken.";
}
for(const name of Object.keys(groups))makeButton(name,byId("groups"),()=>palette(name));
for(let i=0;i<4;i++)makeButton(i,byId("levels"),()=>{level=i;notifyChange("");updateMap()});
let profile=0, profileCount=3, profileMax=3;
/* gleiche Reihenfolge wie die Blinkfarben der Firmware */
const PROFILE_TAGS=["#ff3b30","#34c759","#2f6bff","#ffc800","#00dcff","#ff2fc8","#ff5a00","#ffffff"];
const pget=(k,f)=>{try{return JSON.parse(localStorage.getItem("studio."+k))??f}catch{return f}};
const pput=(k,v)=>{try{localStorage.setItem("studio."+k,JSON.stringify(v))}catch{}};
const profileName=i=>(i+1)+((pget("name"+i,"")||"").trim()?" · "+pget("name"+i,"").trim():"");
function showProfile(n){profile=n;byId("macProfile").value=n;[...byId("profiles").querySelectorAll("button[data-p]")].forEach(b=>b.classList.toggle("active",+b.dataset.p===n))}
function buildProfiles(){
  const bar=byId("profiles"), list=byId("profileNames"), can=dev&&fwLevel>=9;
  bar.querySelectorAll("button").forEach(b=>b.remove());
  list.replaceChildren();
  for(let i=0;i<profileCount;i++){
    const b=makeButton(profileName(i),bar,()=>switchProfile(i));
    b.dataset.p=i;b.title=b.textContent;b.style.setProperty("--tag",pget("tag"+i,PROFILE_TAGS[i]));
    const row=document.createElement("label"),color=document.createElement("input"),name=document.createElement("input");
    color.type="color";color.value=pget("tag"+i,PROFILE_TAGS[i]);color.title="Markierung von Profil "+(i+1);
    name.type="text";name.maxLength=18;name.placeholder="Profil "+(i+1);name.value=pget("name"+i,"");
    name.setAttribute("aria-label","Name von Profil "+(i+1));
    const sync=()=>{pput("name"+i,name.value);pput("tag"+i,color.value);b.textContent=profileName(i);b.title=b.textContent;b.style.setProperty("--tag",color.value)};
    name.oninput=color.oninput=sync;
    row.append(String(i+1),color,name);
    if(can&&i===profileCount-1&&i>0){
      const rm=document.createElement("button");rm.type="button";rm.className="rm";rm.textContent="✕";
      rm.title="Profil "+(i+1)+" entfernen";rm.onclick=e=>{e.preventDefault();removeProfile()};row.append(rm);
    }
    list.append(row);
  }
  const mp=byId("macProfile");mp.replaceChildren(...Array.from({length:profileCount},(_,i)=>new Option(profileName(i),i)));
  mp.disabled=!(dev&&fwLevel>=7);
  if(can&&profileCount<profileMax){const add=makeButton("+",bar,addProfile);add.title="Neues Profil anlegen (Kopie des aktiven)"}
  const addB=byId("addProfile");
  addB.hidden=!can;addB.disabled=!can||profileCount>=profileMax;
  byId("profileState").textContent=dev&&fwLevel>=7&&fwLevel<9?"Mehr als 3 Profile brauchen DK-C0.09 (One 3 SF).":can?profileCount+" von "+profileMax+" Profilen":"";
  showProfile(profile);
}
async function addProfile(){
  if(!dev||fwLevel<9||profileCount>=profileMax)return;
  try{
    await lightJobs;
    await checked([SET,0,10,profileCount+1]);
    profileCount++;buildProfiles();
    await switchProfile(profileCount-1);
    notifyChange("Profil "+profileCount+" angelegt · Es startet als Kopie des bisherigen Profils");
  }catch(e){notifyChange("Profil nicht angelegt · "+e.message,true)}
}
async function removeProfile(){
  const last=profileCount-1;
  if(!dev||fwLevel<9||last<1)return;
  if(!confirm("Profil "+profileName(last)+" entfernen? Belegung, Farben und Licht dieses Profils werden auf der Tastatur gelöscht. Makros bleiben."))return;
  try{
    if(profile===last){await switchProfile(0);if(profile!==0)throw Error("Wechsel auf Profil 1 fehlgeschlagen")}
    await checked([SET,0,10,last]);
    profileCount=last;pput("name"+last,"");pput("tag"+last,PROFILE_TAGS[last]);
    buildProfiles();
    notifyChange("Profil "+(last+1)+" entfernt");
  }catch(e){notifyChange("Profil nicht entfernt · "+e.message,true)}
}
byId("addProfile").onclick=addProfile;
byId("macProfile").onchange=async e=>{await switchProfile(+e.target.value);e.target.value=profile};
buildProfiles();
async function switchProfile(n){
  if(!dev||n===profile)return;
  const main=document.querySelector("main");
  main.inert=true;
  try{
    await lightJobs;
    await checked([SET,0,7,n]);
    showProfile(n);
    status("Lese Profil "+(n+1)+" …");
    await readAll();
    baseline=lightSnapshot();
    status("Verbunden · Profil "+(n+1),"ok");
    notifyChange("Profil "+(n+1)+" aktiv · Die Tastatur blinkt kurz in der Profilfarbe");
  }catch(e){notifyChange("Profilwechsel fehlgeschlagen · "+e.message,true)}
  finally{main.inert=false}
}
/* Profil per Fn-Taste gewechselt, während Studio offen war: beim Zurückkommen nachladen */
async function refreshProfile(){
  if(updating||!dev||fwLevel<7||connecting||document.querySelector("main").inert)return;
  try{const pr=await checked([GET,0,7]);if(fwLevel>=9&&pr[4]!==profileCount){profileCount=pr[4];buildProfiles()}if(pr[3]!==profile){showProfile(pr[3]);await readAll();baseline=lightSnapshot();notifyChange("Profil "+(pr[3]+1)+" ist aktiv")}}catch{}
}
addEventListener("focus",refreshProfile);
setInterval(()=>{if(!document.hidden&&screen!=="test")refreshProfile()},1500);
byId("layout").onchange=e=>setLayout(e.target.value);
try{setLayout(localStorage.getItem("ducky-layout")||"de",true)}catch{setLayout("de",true)}

byId("exportCfg").onclick=async()=>{
  try{
    const data={app:"Ducky Studio",format:1,board:"One 3 SF RGB",firmwareLevel:fwLevel,profile:profile+1,layout:kbLayout,
      keymap:layers,colors,light:{brightness:+byId("bright").value,effect:+byId("effect").value,speed:+byId("speed").value,color:byId("fxColor").value},
      macros:dev?await (async()=>{const out=[];for(let off=0;off<1024;off+=28){const n=Math.min(28,1024-off);const d=await checked([14,off>>8,off&255,n]);out.push(...d.slice(4,4+n))}return out})():null};
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:"application/json"}));
    a.download="ducky-studio-profil"+(profile+1)+"-"+new Date().toISOString().slice(0,10)+".json";
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
    byId("fileState").textContent="Gesichert"+(dev?"":" (nur Vorschau, ohne Makros)")+".";
  }catch(e){byId("fileState").textContent="Sichern fehlgeschlagen · "+e.message}
};
byId("importCfg").onclick=()=>byId("importFile").click();
byId("importFile").onchange=async ev=>{
  const f=ev.target.files[0];ev.target.value="";
  if(!f)return;
  const st=byId("fileState");
  try{
    if(f.size>65536)throw Error("Datei zu groß");
    const d=JSON.parse(await f.text());
    const okKeys=Array.isArray(d.keymap)&&d.keymap.length===4&&d.keymap.every(l=>l.length===ROWS&&l.every(r=>r.length===COLS&&r.every(v=>Number.isInteger(v)&&v>=0&&v<=0xFFFF)));
    const okCol=Array.isArray(d.colors)&&d.colors.length===ROWS&&d.colors.every(r=>r.length>=COLS&&r.slice(0,COLS).every(c=>c.length===3&&c.every(v=>Number.isInteger(v)&&v>=0&&v<=255)));
    const okMac=d.macros==null||(Array.isArray(d.macros)&&d.macros.length===1024&&d.macros.every(v=>Number.isInteger(v)&&v>=0&&v<=255));
    if(d.format!==1||d.board!=="One 3 SF RGB"||!["us","de"].includes(d.layout)||
      !Number.isInteger(d.light?.effect)||d.light.effect<0||d.light.effect>47||
      ![d.light?.brightness,d.light?.speed].every(v=>Number.isInteger(v)&&v>=0&&v<=255)||
      !/^#[0-9a-f]{6}$/i.test(d.light?.color)||d.app!=="Ducky Studio"||!okKeys||!okCol||!okMac)throw Error("Keine gültige Ducky-Studio-Datei.");
    if(d.macros)parseBank(d.macros);
    if(!dev)throw Error("Zum Laden bitte die Tastatur verbinden.");
    if(!confirm("Belegung, Farben, Licht"+(d.macros?" und gemeinsame Makros aller Profile":"")+" des aktiven Profils "+(profile+1)+" durch die Datei ersetzen?"))return;
    document.querySelector("main").inert=true;
    st.textContent="Lade … bitte verbunden lassen.";
    await lightJobs;
    if(fwLevel>=7){
      if((await checked([GET,0,7]))[3]!==profile)throw Error("Profil geändert. Bitte erneut laden.");
      await checked([SET,0,8,d.layout==="us"?1:0]);
      setLayout(d.layout,true);
    }
    const flat=d.keymap.flat(2).flatMap(v=>[v>>8,v&255]);
    for(let off=0;off<flat.length;off+=28){const n=Math.min(28,flat.length-off);await checked([0x13,off>>8,off&255,n,...flat.slice(off,off+n)])}
    if(d.macros){await checked([SET,0,5]);for(let off=0;off<1024;off+=28){const n=Math.min(28,1024-off);await checked([15,off>>8,off&255,n,...d.macros.slice(off,off+n)])}}
    d.colors.forEach((row,r)=>row.slice(0,COLS).forEach((c,i)=>colors[r][i]=c.slice()));
    for(let r=0;r<ROWS;r++)for(let c0=0;c0<COLS;c0+=8){const n=Math.min(8,COLS-c0),msg=[SET,0,2,r,c0,n];for(let c=c0;c<c0+n;c++)msg.push(...colors[r][c]);await checked(msg)}
    const L=d.light||{};
    if(Number.isInteger(L.brightness))await checked([SET,3,1,L.brightness&255]);
    if(Number.isInteger(L.speed))await checked([SET,3,3,L.speed&255]);
    if(/^#[0-9a-f]{6}$/i.test(L.color||""))await checked([SET,3,4,...hexToHs(L.color)]);
    if(Number.isInteger(L.effect))await checked([SET,3,2,L.effect&255]);
    await checked([SAVE,0]);
    await readAll();
    baseline=lightSnapshot();
    if(fwLevel>=5){bank=await readBank();loadSlot()}
    st.textContent=await savedMessage();
  }catch(e){st.textContent="Laden fehlgeschlagen · "+e.message}
  finally{document.querySelector("main").inert=false}
};
let remapping=false;
async function remap(code,undo=false){
  if(remapping)return;
  const previous=historyStack.at(-1);
  if(undo&&!previous)return;
  const k=undo?previous.key:focusKey, l=undo?previous.layer:level;
  if(!k)return notifyChange("Zuerst eine Taste auf der Tastatur auswählen.",true);
  const {r,c}=k;
  const old=layers[l][r][c];
  if(undo)code=previous.old;
  if(code===old)return;
  if(!undo&&l===0&&(old===41||old===0x5221))
    return notifyChange("Esc und Fn auf der Grundebene bleiben erreichbar.",true);
  const device=dev;
  remapping=true;
  document.querySelector("main").inert=true;
  try{
    if(device){
      const read=async()=>{const d=await checked([4,l,r,c]);return (d[4]<<8)|d[5]};
      if(await read()!==old)throw Error("Belegung extern geändert. Bitte neu verbinden.");
      if(device!==dev)throw Error("Verbindung unterbrochen.");
      await checked([5,l,r,c,code>>8,code&255]);
      if(await read()!==code)throw Error("Belegung nicht bestätigt. Bitte neu verbinden.");
    }
    layers[l][r][c]=code;
    if(undo){historyStack.pop();focusKey=k;level=l}
    else historyStack.push({key:k,layer:l,old});
    notifyChange(codeName(old)+" → "+codeName(code)+(device?" · Übertragen, noch 2 s verbunden lassen":" · Nur Vorschau"));
    updateMap();
  }catch(e){notifyChange(e.message,true)}
  finally{remapping=false;document.querySelector("main").inert=false}
}
byId("undo").onclick=()=>remap(0,true);
function showTest(){
  byId("count").textContent=seen.size+" von "+keys.length+" Tasten getestet";
  redraw();
}
byId("clearTest").onclick=()=>{seen.clear();down.clear();showTest()};
async function pollMatrix(id){
  if(!dev||pollId!==id)return;
  if(document.hidden){setTimeout(()=>pollMatrix(id),250);return}
  try{
    const d=await checked([2,3,0]);
    if(pollId!==id)return;
    down.clear();
    for(const k of keys){
      const offset=3+k.r*2;
      if(((d[offset]<<8)|d[offset+1])&(1<<k.c)){seen.add(k);down.add(k)}
    }
    showTest();
    setTimeout(()=>pollMatrix(id),32);
  }catch(e){if(id===pollId)notifyChange(e.message,true)}
}
function appearance(){
  document.documentElement.style.setProperty("--accent",byId("accent").value);
  redraw();
  try{localStorage.setItem("ducky-ui",JSON.stringify([byId("accent").value,byId("showPos").checked]))}catch{}
}
try{
  const prefs=JSON.parse(localStorage.getItem("ducky-ui"));
  if(prefs){byId("accent").value=prefs[0];byId("showPos").checked=prefs[1]}
}catch{}
byId("accent").oninput=byId("showPos").onchange=appearance;
appearance();
fromRgb(unhex(colorIn.value));
view("map");
autoConnect();

async function savedMessage(){
  if(fwLevel<8)return "Übertragen. Bitte noch 2 Sekunden verbunden lassen.";
  for(let i=0;i<30;i++){
    await new Promise(resolve=>setTimeout(resolve,120));
    if(updating||!dev)throw Error("Speicherung nicht bestätigt");
    const s=await checked([GET,0,9]);
    if(s[3]===0)return "Auf der Tastatur gespeichert.";
    if(s[3]!==1)break;
  }
  throw Error("Tastatur bestätigt Speicherung nicht");
}
