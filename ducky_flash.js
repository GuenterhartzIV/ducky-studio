/* Ducky One 3 SF RGB – Flasher für die Desktop-App (WebHID), nachgebaut nach ducky_flash.py.
 *
 * Sicherheitsprinzip wie im Python-Flasher: Es gehen nur die Befehle an den Bootloader, die auch
 * der Original-Updater sendet. UPDATE_CONFIG (A1), ERASE_ALL (A3) und UPDATE_DATAFLASH (C3) sind
 * gesperrt; LDROM und CONFIG werden nie beschrieben. Geschrieben wird nur APROM ab Adresse 0,
 * höchstens bis 0x33000 und nie über den Data-Flash-Beginn (DFBA) hinaus.
 *
 * Läuft im Browser (window.DuckyFlash) und in Node (require) für die Tests ohne Hardware. */
(function (root) {
"use strict";

const VID = 0x3233, PID_APROM = 0x5311, PID_LDROM = 0x5310;
const CHIP_ID = 0x01205212;                       /* NUC1261SG4AE der One 3 SF */

const CMD_UPDATE_APROM = 0xA0, CMD_UPDATE_CONFIG = 0xA1, CMD_READ_CONFIG = 0xA2, CMD_ERASE_ALL = 0xA3,
      CMD_SYNC_PACKNO = 0xA4, CMD_GET_FWVER = 0xA6, CMD_RUN_APROM = 0xAB, CMD_CONNECT = 0xAE,
      CMD_GET_DEVICEID = 0xB1, CMD_UPDATE_DATAFLASH = 0xC3, CMD_CONTINUE = 0x00;
const ALLOWED = new Set([CMD_CONNECT, CMD_SYNC_PACKNO, CMD_GET_FWVER, CMD_GET_DEVICEID,
                         CMD_READ_CONFIG, CMD_UPDATE_APROM, CMD_CONTINUE, CMD_RUN_APROM]);
const FORBIDDEN = new Set([CMD_UPDATE_CONFIG, CMD_ERASE_ALL, CMD_UPDATE_DATAFLASH]);

const PKT = 64, FIRST_CHUNK = 48, NEXT_CHUNK = 56;
const SRAM_START = 0x20000000, SRAM_END = 0x20005000;
const APROM_MAX = 0x11000, APROM_HARD_MAX = 0x80000, APROM_ONE3_MAX = 0x33000;

const VIA_PKT = 32, LAYERS = 4, ROWS = 5, COLS = 15, KEYMAP_BYTES = LAYERS * ROWS * COLS * 2, CHUNK = 28;

class FlashError extends Error {}

const u32 = (b, o) => (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0;
const put32 = (b, o, v) => { b[o] = v & 255; b[o + 1] = v >>> 8 & 255; b[o + 2] = v >>> 16 & 255; b[o + 3] = v >>> 24 & 255; };
const hex = b => Array.from(b, x => x.toString(16).padStart(2, "0")).join("");
const unhex = s => {
  if (typeof s !== "string" || s.length % 2 || /[^0-9a-f]/i.test(s)) throw new FlashError("Sicherung beschädigt (Hex).");
  const out = new Uint8Array(s.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(s.substr(2 * i, 2), 16);
  return out;
};
const h8 = v => "0x" + (v >>> 0).toString(16).toUpperCase().padStart(8, "0");

/* ---- Image-Prüfung --------------------------------------------------------------------- */
function validateImage(img, limit = APROM_MAX) {
  if (img.length < 0xC0) throw new FlashError(`Image zu klein (${img.length} Bytes) – keine Vektortabelle.`);
  if (img.length > limit) throw new FlashError(`Image (${img.length} B) größer als verfügbares APROM (${limit} B).`);
  const sp = u32(img, 0), reset = u32(img, 4);
  if (!(sp > SRAM_START && sp <= SRAM_END)) throw new FlashError(`Ungültiger Stack-Pointer ${h8(sp)} (erwartet RAM 0x2000xxxx).`);
  if (!(reset & 1)) throw new FlashError(`Reset-Vektor ${h8(reset)} ist kein Thumb-Code (Bit 0 nicht gesetzt).`);
  if ((reset & ~1) >>> 0 >= img.length) throw new FlashError(`Reset-Vektor ${h8(reset)} zeigt hinter das Image-Ende.`);
  return [sp, reset];
}

function contains(img, pat) {
  outer: for (let i = 0; i + pat.length <= img.length; i++) {
    for (let j = 0; j < pat.length; j++) if (img[i + j] !== pat[j]) continue outer;
    return true;
  }
  return false;
}

/* Modellabgrenzung über den One-3-SF-Gerätedeskriptor, kein Echtheitsnachweis. */
function validateOne3(img) {
  const [sp, rv] = validateImage(img, APROM_ONE3_MAX);
  if (sp % 4 || ((rv & ~1) >>> 0) < 0xC0) throw new FlashError("Ungültige Vektortabelle.");
  const ok = ["1201100100000008", "1201100107140608"].some(p => contains(img, unhex(p + "33321153")));
  if (!ok) throw new FlashError("Kein bekannter One-3-SF-USB-Deskriptor. Diese Datei ist nicht für die One 3 SF.");
  return [sp, rv];
}

/* Versionskennung aus dem Seriennummern-Deskriptor (UTF-16), z. B. „DK-C0.07-261216“. */
function versionOf(img) {
  let s = "";
  for (let i = 0; i + 1 < img.length; i += 2) s += img[i + 1] === 0 && img[i] >= 32 && img[i] < 127 ? String.fromCharCode(img[i]) : "\n";
  let m = s.match(/DK-[A-Z]\d\.\d\d-\d{6}/);
  if (!m) {                                    /* ungerade Ausrichtung */
    s = "";
    for (let i = 1; i + 1 < img.length; i += 2) s += img[i + 1] === 0 && img[i] >= 32 && img[i] < 127 ? String.fromCharCode(img[i]) : "\n";
    m = s.match(/DK-[A-Z]\d\.\d\d-\d{6}/);
  }
  return m ? m[0] : null;
}

/* Data-Flash aktiv (CONFIG0.DFEN = 0) → APROM endet an DFBA (CONFIG1). */
function apromLimit(cfg0, cfg1) {
  if ((cfg0 & 1) === 0 && cfg1 >= 0x1000 && cfg1 <= APROM_HARD_MAX) return cfg1;
  return APROM_MAX;
}

/* ---- Bootloader (LDROM) ---------------------------------------------------------------- *
 * io = { write(Uint8Array(64)) → Promise, read(timeoutMs) → Promise<Uint8Array|null> }      */
class LdMode {
  constructor(io, log = () => {}) { this.io = io; this.packetNo = 1; this.checkSum = null; this.log = log; }

  static cmd(c) { const b = new Uint8Array(PKT); b[0] = c; return b; }

  async send(data) {
    const cmd = data[0];
    if (data.length !== PKT) throw new FlashError("Interner Fehler: Paketlänge.");
    if (FORBIDDEN.has(cmd) || !ALLOWED.has(cmd)) throw new FlashError(`Befehl 0x${cmd.toString(16).toUpperCase().padStart(2, "0")} ist gesperrt.`);
    await this.io.write(data);
    let expected = 0;
    for (const v of data) expected += v;
    expected &= 0xFFFF;
    /* UPDATE_APROM löscht vor der Antwort das ganze APROM (mehrere Sekunden) */
    const timeout = cmd === CMD_UPDATE_APROM ? 60000 : 5000;
    for (let i = 0; i < 20; i++) {
      const r = await this.io.read(timeout);
      if (!r || !r.length) throw new FlashError(`Keine Antwort vom Bootloader (Befehl 0x${cmd.toString(16).toUpperCase()}).`);
      if (r.length !== PKT) throw new FlashError("Unvollständige Bootloader-Antwort.");
      const replyNo = u32(r, 4);
      if (((replyNo - 1) >>> 0) !== this.packetNo) continue;   /* verspätetes Paket ignorieren */
      this.packetNo = (replyNo + 1) >>> 0;
      const got = r[0] | r[1] << 8;
      if (this.checkSum === null) {
        if (got && got !== expected) throw new FlashError("Ungültige erste Bootloader-Prüfsumme.");
        this.checkSum = got === expected;
        if (!this.checkSum) this.log("Bootloader liefert keine Nuvoton-Prüfsumme – prüfe wie der Original-Updater die Paketnummer.");
      } else if (!this.checkSum && got) {
        throw new FlashError("Prüfsummenmodus des Bootloaders hat sich geändert.");
      } else if (this.checkSum && got !== expected) {
        throw new FlashError(`Prüfsummenfehler (gesendet 0x${expected.toString(16)}, Bootloader 0x${got.toString(16)}). Übertragung beschädigt – Flash erneut starten.`);
      }
      return r;
    }
    throw new FlashError("Bootloader antwortet mit falscher Paketnummer.");
  }

  async connect() { this.packetNo = 1; return this.send(LdMode.cmd(CMD_CONNECT)); }
  async sync() { const b = LdMode.cmd(CMD_SYNC_PACKNO); this.packetNo = 1; put32(b, 8, 1); return this.send(b); }

  async info() {
    await this.connect(); await this.sync();
    const ver = (await this.send(LdMode.cmd(CMD_GET_FWVER)))[8];
    const devId = u32(await this.send(LdMode.cmd(CMD_GET_DEVICEID)), 8);
    const c = await this.send(LdMode.cmd(CMD_READ_CONFIG));
    return { ver, devId, cfg0: u32(c, 8), cfg1: u32(c, 12) };
  }

  async program(img, progress) {
    await this.sync();
    let b = LdMode.cmd(CMD_UPDATE_APROM);
    put32(b, 8, 0); put32(b, 12, img.length);                    /* Adresse 0, Länge */
    let chunk = img.subarray(0, FIRST_CHUNK);
    b.set(chunk, 16);
    await this.send(b);
    let idx = chunk.length;
    while (idx < img.length) {
      b = LdMode.cmd(CMD_CONTINUE);
      chunk = img.subarray(idx, idx + NEXT_CHUNK);
      b.set(chunk, 8);
      await this.send(b);
      idx += chunk.length;
      if (progress) progress(idx, img.length);
    }
  }

  async runAprom() { await this.io.write(LdMode.cmd(CMD_RUN_APROM)); }   /* keine Antwort, Neustart */
}

/* ---- Einstellungen über VIA (eigene Firmware), gleiches Format wie ducky_flash.py ------ *
 * xfer(Uint8Array) → Promise<Uint8Array(32)>                                               */
class Via {
  constructor(xfer) { this.xfer = xfer; }

  async cmd(...body) {
    const d = new Uint8Array(VIA_PKT); d.set(body.slice(0, VIA_PKT));
    const r = await this.xfer(d);
    if (!r || r.length < VIA_PKT) throw new FlashError("Tastatur antwortet nicht (VIA).");
    if (r[0] !== body[0]) throw new FlashError(`VIA-Befehl 0x${body[0].toString(16)} nicht unterstützt.`);
    if(([14,15,18,19].includes(body[0]) && body.slice(1,4).some((v,i)=>r[i+1]!==v)) ||
       ([7,8].includes(body[0]) && (r[1]!==body[1]||r[2]!==body[2])))
      throw new FlashError("Falscher Antwortblock.");
    return r;
  }

  async getBuf(cmd, total) {
    const out = new Uint8Array(total);
    for (let off = 0; off < total; off += CHUNK) {
      const n = Math.min(CHUNK, total - off);
      const r = await this.cmd(cmd, off >> 8, off & 255, n);
      out.set(r.subarray(4, 4 + n), off);
    }
    return out;
  }

  async setBuf(cmd, data) {
    for (let off = 0; off < data.length; off += CHUNK) {
      const part = data.subarray(off, off + CHUNK);
      await this.cmd(cmd, off >> 8, off & 255, part.length, ...part);
    }
  }

  async macroSize() { const r = await this.cmd(0x0D); return r[1] << 8 | r[2]; }

  async backup() {
    const proto = await this.cmd(0x01);
    const layers = (await this.cmd(0x11))[1];
    if (layers !== LAYERS) throw new FlashError(`Unerwartete Ebenenzahl ${layers}.`);
    const msize = await this.macroSize();
    if(msize!==1024)throw new FlashError("Unerwartete Makrogröße.");
    const light = {};
    for (const [name, id, n] of [["brightness", 1, 1], ["effect", 2, 1], ["speed", 3, 1], ["color", 4, 2]])
      light[name] = Array.from((await this.cmd(0x08, 3, id)).subarray(3, 3 + n));
    const colors = [];
    {
      for (let r = 0; r < ROWS; r++) for (let c0 = 0; c0 < COLS; c0 += 8) {
        const rep = await this.cmd(0x08, 0, 2, r, c0, 8);
        if(rep[3]!==r||rep[4]!==c0||rep[5]!==Math.min(8,15-c0)) throw new FlashError("Farbblock unvollständig.");
        colors.push(...rep.subarray(6, 6 + 3 * rep[5]));
      }
    }
    return {
      format: 1,
      via_protocol: proto[1] << 8 | proto[2],
      keymap: hex(await this.getBuf(0x12, KEYMAP_BYTES)),
      macros: hex(await this.getBuf(0x0E, msize)),
      light,
      keycolors: colors ? hex(colors) : null,
    };
  }

  async restore(b, profileOnly=false) {
    validateBackup(b);
    if (await this.macroSize() !== 1024) throw new FlashError("Makrospeicher inkompatibel.");
    await this.setBuf(0x13, unhex(b.keymap));
    if(!profileOnly)await this.setBuf(15, unhex(b.macros));
    for (const [i,k] of fields.entries()) await this.cmd(7,3,i+1,...b.light[k]);
    const kc=unhex(b.keycolors);
    for(let r=0;r<5;r++) for(let c=0;c<15;c+=8){
      const n=Math.min(8,15-c), i=(15*r+c)*3;
      await this.cmd(7,0,2,r,c,n,...kc.slice(i,i+3*n));
    }
    await this.cmd(9,0);
  }
  async active(){return (await this.cmd(8,0,7))[3]}
  async select(n){
    if(await this.active()!==n) await this.cmd(7,0,7,n);
    if(await this.active()!==n) throw new FlashError("Profilwechsel fehlgeschlagen.");
  }
  async count(level){return level>=9?(await this.cmd(8,0,7))[4]:3}
  async snapshot(){
    const level=(await this.cmd(8,0,3))[3];
    if(![7,8,9,10].includes(level)) throw new FlashError("Gerätesicherung benötigt DK-C0.07 oder neuer.");
    const active=await this.active(), layout=(await this.cmd(8,0,8))[3], count=await this.count(level), profiles=[];
    if(count<1||count>8||active>=count||layout>1) throw new FlashError("Ungültiger Gerätestatus.");
    try {
      for(let n=0;n<count;n++){
        await this.select(n);
        const b=await this.backup();
        validateBackup(b);
        if(level>=8) b.state=Array.from((await this.cmd(8,0,9)).slice(4,7));
        if(await this.active()!==n) throw new FlashError("Profil während Sicherung gewechselt.");
        profiles.push(b);
      }
    } finally { await this.select(active); }
    const data={format:2,board:"One3SF",level,active,layout,profiles};
    validateSnapshot(data);
    await this.saved(level);
    return data;
  }
  async saved(level){
    if(level===7) return delay(2500);
    for(let i=0;i<30;i++){
      const state=(await this.cmd(8,0,9))[3];
      if(state===0)return;
      if(state!==1)break;
      await delay(120);
    }
    throw new FlashError("Dauerhafte Speicherung nicht bestätigt.");
  }
  async duplicate(before,from,to){
    validateSnapshot(before);
    const k=before.profiles.length;
    if(!(from>=0&&from<k&&to>=0&&to<k)||from===to)
      throw new FlashError("Bitte zwei verschiedene Profile auswählen.");
    const src=before.profiles[from];
    if(await this.active()!==before.active)throw new FlashError("Aktives Profil hat gewechselt.");
    try{
      await this.select(to);
      const old=await this.backup();
      if(!sameSettings(old,before.profiles[to])||await this.active()!==to)
        throw new FlashError("Ziel hat sich geändert. Kopie abgebrochen.");
      await this.restore(src,true);
      if(src.state)await this.cmd(7,0,9,...src.state,to);
      if(await this.active()!==to)throw new FlashError("Profil unerwartet gewechselt.");
      await this.saved(before.level);
    }finally{await this.select(before.active)}
    const expected={...before,profiles:before.profiles.slice()};
    expected.profiles[to]=src;
    if(!sameSnapshot(expected,await this.snapshot()))
      throw new FlashError("Kopie nicht bestätigt. Sicherung aufbewahren.");
  }
  async restoreAll(data){
    validateSnapshot(data);
    const level=(await this.cmd(8,0,3))[3];
    if(![7,8,9,10].includes(level)||level<data.level||await this.macroSize()!==1024||(level<9&&data.profiles.length!==3))
      throw new FlashError("Zielversion inkompatibel.");
    if(level>=9&&await this.count(level)!==data.profiles.length){
      await this.select(0);
      await this.cmd(7,0,10,data.profiles.length);
      if(await this.count(level)!==data.profiles.length)throw new FlashError("Profilanzahl nicht gesetzt.");
    }
    for(const [n,b] of data.profiles.entries()){
      await this.select(n);
      await this.restore(b);
      if(b.state)await this.cmd(7,0,9,...b.state,n);
      if(await this.active()!==n)throw new FlashError("Profil unerwartet gewechselt.");
    }
    await this.select(data.active);
    await this.cmd(7,0,8,data.layout);
    await this.saved(level);
    if(!sameSnapshot(data,await this.snapshot()))throw new FlashError("Rückleseprüfung fehlgeschlagen.");
  }
}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const fields=["brightness","effect","speed","color"];
const byte=n=>Number.isInteger(n)&&n>=0&&n<=255;
function validateBackup(b){
  if(!b||b.format!==1||b.via_protocol!==12||unhex(b.keymap).length!==600||unhex(b.macros).length!==1024||
     unhex(b.keycolors).length!==225||!fields.every((k,i)=>Array.isArray(b.light?.[k])&&
       b.light[k].length===(i===3?2:1)&&b.light[k].every(byte))||b.light.effect[0]>47)
    throw new FlashError("Unvollständige Profilsicherung.");
}
function validateSnapshot(d){
  if(d.format!==2||d.board!=="One3SF"||![7,8,9,10].includes(d.level)||!Array.isArray(d.profiles)||
    !(d.level>=9?d.profiles.length>=1&&d.profiles.length<=8:d.profiles.length===3)||
    !Number.isInteger(d.active)||d.active<0||d.active>=d.profiles.length||![0,1].includes(d.layout))
    throw new FlashError("Ungültige Gerätesicherung.");
  for(const p of d.profiles){
    validateBackup(p);
    if(p.macros!==d.profiles[0].macros||(d.level===7?p.state!==undefined:
       !Array.isArray(p.state)||p.state.length!==3||!p.state.every(byte)||p.state[0]>3||p.state[1]>1||p.state[2]>47))
      throw new FlashError("Inkonsistente Profildaten.");
  }
}
function sameSnapshot(a,b){
  return a.active===b.active&&a.layout===b.layout&&a.profiles.every((p,i)=>sameSettings(p,b.profiles[i])&&
    (!p.state||JSON.stringify(p.state)===JSON.stringify(b.profiles[i].state)));
}
/* „DK-C0.09-261216“ → 9, „DK-C0.10-261217“ → 10 */
function levelOf(v){const m=/^DK-C0\.(\d\d)-/.exec(v||"");return m?+m[1]:0}
async function digest(bytes){return hex(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)))}
async function trusted(img){
  validateOne3(img);
  const hash=await digest(img);
  if(!["c7fffdf8ad76842d86f785ad49a24f240f3a679b0795e977b79f3109a688bed0","1c1ae079edaf68c82bfbb3ddb9a638f55b89549299d5ec64875af56233aa76f6","0905cdce1b044ecb548b061c903922cb362a5071521ca016294e92b84489d9df","1b774f8d2c429b8bbab79a7600b9ed0022dc3187433a9f2545cc5d260b9ac69a"].includes(hash))
    throw new FlashError("Unbekannter Build. SHA-256 stimmt mit keiner lokal geprüften BIN überein.");
  return hash;
}

function sameSettings(a, b) {
  if (a.keymap !== b.keymap || a.macros !== b.macros || JSON.stringify(a.light) !== JSON.stringify(b.light)) return false;
  return a.keycolors === b.keycolors;
}

/* ---- WebHID ------------------------------------------------------------------------------ */
const isVia = d => d.vendorId === VID && d.productId === PID_APROM && d.collections.some(c => c.usagePage === 0xFF60 && c.usage === 0x61);
const isLdrom = d => d.vendorId === VID && d.productId === PID_LDROM && d.collections.some(c => c.usagePage === 1 && c.usage === 0);

/* Ein offenes HID-Gerät als Lese/Schreib-Kanal mit Warteschlange. */
function channel(dev, size) {
  const queue = [], waiting = [];
  const onReport = e => {
    const r = new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength).slice();
    const w = waiting.shift();
    if (w) { clearTimeout(w.t); w.resolve(r); } else queue.push(r);
  };
  dev.addEventListener("inputreport", onReport);
  return {
    async write(data) {
      const out = new Uint8Array(size); out.set(data.subarray(0, size));
      await dev.sendReport(0, out);
    },
    read(timeoutMs) {
      if (queue.length) return Promise.resolve(queue.shift());
      return new Promise(resolve => {
        const w = { resolve, t: setTimeout(() => { waiting.splice(waiting.indexOf(w), 1); resolve(null); }, timeoutMs) };
        waiting.push(w);
      });
    },
    drain() { queue.length = 0; },
    close() { dev.removeEventListener("inputreport", onReport); },
  };
}

function viaOver(dev) {
  const ch = channel(dev, VIA_PKT);
  const xfer = async data => { ch.drain(); await ch.write(data); return ch.read(1000); };
  return { via: new Via(xfer), ch };
}

const BOOT_HINT = "Bootloader nicht erschienen. Die Firmware springt nach einem Flash erst nach dem nächsten Kaltstart wieder in den Bootloader. Tastatur einmal aus- und wieder einstecken und erneut versuchen. Keine Firmware übertragen.";

/* Kompletter Ablauf wie „ducky_flash.py flash“.
 * env: { hid, sleep(ms), saveBackup(obj) → Promise<pfad>, viaDevice?, status(text), progress(done,total) } */
async function flash(img, env) {
  const say = env.status || (() => {}), sleep = env.sleep || (ms => new Promise(r => setTimeout(r, ms)));
  const find = async pred => (await env.hid.getDevices()).filter(pred);
  const waitFor = async (pred, seconds) => {
    for (let t = 0; t < seconds * 4; t++) {
      const f = await find(pred);
      if (f.length) return f;
      await sleep(250);
    }
    return [];
  };
  const result = { backupPath: null, restored: null, skipped: [], version: versionOf(img) };

  img = Uint8Array.from(img);
  await trusted(img);
  say("Datei geprüft (" + img.length + " Bytes" + (result.version ? ", " + result.version : "") + ").");

  let ld = await find(isLdrom), backup = null;
  if (ld.length) throw new FlashError("Bereits aktiver Bootloader. Normalbetrieb erforderlich. Keine Firmware übertragen.");
  if (!ld.length) {
    const vias = await find(isVia);
    if(vias[0]!==env.viaDevice) throw new FlashError("Gerät hat gewechselt.");
    if (vias.length !== 1) throw new FlashError(vias.length ? "Mehrere Tastaturen gefunden. Bitte nur eine One 3 SF anschließen." : "Keine One 3 SF mit eigener Firmware gefunden.");
    const d = vias[0];
    if (!d.opened) await d.open();
    const { via, ch } = viaOver(d);
    try {
      say("Sichere Einstellungen …");
      const now=(await via.cmd(8,0,3))[3];
      if(levelOf(result.version)<now)
        throw new FlashError("Ältere Firmware als die laufende. Ein Downgrade würde Profile oder Speicherbestätigung verlieren.");
      backup = await via.snapshot();
      result.backupPath = await env.saveBackup(backup);
      if(!result.backupPath) throw new FlashError("Sicherung nicht gespeichert.");
      if((await find(isLdrom)).length || (await find(isVia)).length!==1) throw new FlashError("Gerätewechsel.");
      say("Einstellungen gesichert.");
      say("Schicke die Tastatur in den Bootloader …");
      await ch.write(Uint8Array.of(0x0B));                         /* VIA id_bootloader_jump */
    } catch (e) {
      ch.close();
      if (e instanceof FlashError) throw new FlashError("Sicherung fehlgeschlagen (" + e.message + "). Keine Firmware übertragen.");
      throw e;
    }
    ch.close();
    try { await d.close(); } catch { /* Gerät ist schon weg */ }
    say("Warte auf den Bootloader …");
    ld = await waitFor(isLdrom, 15);
    if (!ld.length) throw new FlashError(BOOT_HINT);
    if (ld.length > 1) throw new FlashError("Mehrere Bootloader gefunden. Keine Firmware übertragen.");
  }

  const bd = ld[0];
  if (!bd.opened) await bd.open();
  const ch = channel(bd, PKT);
  try {
    const lm = new LdMode(ch, say);
    const info = await lm.info();
    say(`Bootloader: Version 0x${info.ver.toString(16)}, Chip ${h8(info.devId)}`);
    if (info.devId !== CHIP_ID) throw new FlashError(`Unbekannter Chip ${h8(info.devId)}. Kein Schreibzugriff, es wurde nichts geschrieben.`);
    validateImage(img, Math.min(APROM_ONE3_MAX, apromLimit(info.cfg0, info.cfg1)));
    if (!lm.checkSum) throw new FlashError("Keine Paketprüfsumme. Schreiben gesperrt.");
    const remaining=await find(isLdrom);
    if((await find(isVia)).length || remaining.length!==1 || remaining[0]!==bd)throw new FlashError("Uneindeutiges Gerät.");
    say("Schreibe Firmware … Tastatur nicht abziehen!");
    await lm.program(img, env.progress);
    say("Fertig geschrieben. Starte Firmware …");
    await lm.runAprom();
  } finally {
    ch.close();
    try { await bd.close(); } catch { /* Neustart */ }
  }

  if (backup) {
    say("Warte auf die Tastatur …");
    const back = await waitFor(isVia, 15);
    if (back.length !== 1) { result.restored = false; say("Neue Firmware ohne VIA gefunden – Einstellungen nicht eingespielt."); return result; }
    await sleep(500);
    const d = back[0];
    if (!d.opened) await d.open();
    const { via, ch: vc } = viaOver(d);
    try {
      say("Prüfe erhaltene Einstellungen …");
      const expected=levelOf(result.version);
      if((await via.cmd(8,0,3))[3]!==expected)throw new FlashError("Zielversion nicht erkannt.");
      await sleep(3000);                       /* Firmware speichert 1,5 s nach der letzten Änderung */
      result.restored = sameSnapshot(backup, await via.snapshot());
    } finally { vc.close(); await d.close(); }
    say(result.restored ? "Einstellungen zurückgelesen und geprüft." : "WARNUNG: Einstellungen weichen ab – die Sicherung bleibt erhalten.");
  }
  return result;
}

const api = { levelOf, trusted, digest, validateSnapshot, viaOver, sameSnapshot, FlashError, LdMode, Via, validateImage, validateOne3, versionOf, apromLimit, sameSettings,
  flash, isVia, isLdrom, hex, unhex, channel,
  consts: { VID, PID_APROM, PID_LDROM, CHIP_ID, PKT, APROM_MAX, APROM_ONE3_MAX, KEYMAP_BYTES, ALLOWED, FORBIDDEN } };
if (typeof module !== "undefined" && module.exports) module.exports = api;
else root.DuckyFlash = api;
})(typeof window !== "undefined" ? window : globalThis);
