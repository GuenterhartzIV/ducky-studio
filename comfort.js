// The preview has no HID channel. It renders a private copy of the key colours.
(()=>{
  const $=byId;
  const hints=[
    "Die LEDs sind ausgeschaltet.","Alle Tasten leuchten in der Grundfarbe.","Sondertasten werden farblich abgesetzt.",
    "Vertikaler Farbverlauf.","Horizontaler Farbverlauf.","Die ganze Tastatur atmet in der Grundfarbe.",
    "Ein Farbband wandert über die Tasten.","Ein helles Band wandert über die Tasten.",
    "Farben drehen sich um die Mitte.","Rotierende Helligkeit.","Eine Spirale verändert die Farbe.","Eine Spirale verändert die Helligkeit.",
    "Alle Tasten wechseln gemeinsam die Farbe.","Ein Regenbogen zieht horizontal über die Tasten.",
    "Ein Regenbogen zieht vertikal über die Tasten.","Die Welle folgt einer Pfeilform.",
    "Farben breiten sich von innen aus.","Zwei Farbwellen gehen von der Mitte aus.",
    "Ein Windrad dreht sich um die Mitte.","Farbige Spirale um die Mitte.","Rotierender Lichtkegel.",
    "Rotierender Regenbogen.","Zwei gegenüberliegende Windradarme.","Zufällige Farbtropfen.",
    "Bunte Tropfen mit wechselnder Sättigung.","Farbwechsel mit pulsierender Helligkeit.",
    "Die Farbe schwingt hin und her.","Eine weiche Farbwelle läuft über die Tasten.",
    "Einzelne Pixel leuchten zufällig auf.","Farbige Pixel verschieben sich.","Ein gespiegeltes Pixelmuster entsteht.",
    "Klicke mehrmals auf eine Taste, um sie und ihre Nachbarn aufzuheizen.","Grüne Lichtspuren fallen nach unten.",
    "Die gedrückte Taste leuchtet kurz auf.","Die gedrückte Taste wechselt kurz die Farbe.",
    "Eine Welle breitet sich vom letzten Tastendruck aus.","Mehrere Tastendrücke erzeugen überlagerte Wellen.",
    "Der letzte Tastendruck beleuchtet ein Kreuz.","Jeder Tastendruck erzeugt ein eigenes Kreuz.",
    "Licht läuft entlang beider Achsen.","Mehrere Lichtimpulse laufen entlang beider Achsen.",
    "Ein farbiger Impuls spritzt nach außen.","Mehrere farbige Impulse überlagern sich.",
    "Ein Impuls in der Grundfarbe breitet sich aus.","Mehrere Impulse in der Grundfarbe überlagern sich.",
    "Deine gespeicherten Tastenfarben.","Deine Tastenfarben pulsieren.","Jede Taste leuchtet beim Klicken in ihrer eigenen Farbe auf."
  ];
  for(const opt of $("effect").options)opt.title=hints[opt.value];
  /* Live-Vorschau direkt auf der großen Tastatur. Rechnet mit dem Effektcode der Firmware,
     sendet nichts an die Tastatur und nimmt Effekt, Tempo, Grundfarbe und Helligkeit aus den Reglern. */
  const btn=$("animate");
  let engine,elapsed=0,last=0,frameId=0,lastEffect=-1;
  const fx={active:false,
    hit(k){if(engine){engine.Rgb_KeyEvent(k.r,k.c,1,elapsed);k.el.classList.add("fxhit");setTimeout(()=>k.el.classList.remove("fxhit"),120)}}};
  window.fxPreview=fx;
  function showHint(){$("fxHint").textContent=fx.active?hints[+$("effect").value]||"":""}
  function paint(){
    const e=+$("effect").value;
    if(e!==lastEffect){lastEffect=e;showHint();if(e===31||e>=33&&e<=44||e===47)engine.Rgb_KeyEvent(2,6,1,elapsed)}
    new Uint8Array(engine.memory.buffer,engine.colors(),225).set(colors.flatMap(row=>row.slice(0,15).flat()));
    const [h,s]=hexToHs($("fxColor").value);
    const ptr=engine.render(elapsed,e,h,s,+$("bright").value,+$("speed").value);
    const frame=new Uint8Array(engine.memory.buffer,ptr,225);
    for(const k of keys){
      const i=(k.r*15+k.c)*3,r=frame[i],g=frame[i+1],b=frame[i+2];
      k.cap.setAttribute("fill","rgb("+r+","+g+","+b+")");k.base.setAttribute("fill","rgb("+r+","+g+","+b+")");
      k.txt.setAttribute("class",r*.299+g*.587+b*.114<160?"light":"");
    }
  }
  function tick(t){
    if(!fx.active)return;
    if(screen!=="rgb"){stop();return}
    if(t-last>=15){elapsed+=Math.min(50,t-last);last=t;paint()}
    frameId=requestAnimationFrame(tick);
  }
  function stop(){
    fx.active=false;cancelAnimationFrame(frameId);
    btn.textContent="▶ Vorschau auf der Tastatur";btn.setAttribute("aria-pressed","false");
    showHint();redraw();
  }
  async function start(){
    try{
      if(!engine){
        const wasm=await WebAssembly.instantiate(Uint8Array.from(atob(rgbWasm),c=>c.charCodeAt(0)),{});
        engine=wasm.instance.exports;engine.Rgb_Init();
      }
      fx.active=true;lastEffect=-1;last=performance.now();
      btn.textContent="■ Vorschau stoppen";btn.setAttribute("aria-pressed","true");
      paint();frameId=requestAnimationFrame(tick);
    }catch(e){fx.active=false;$("saveState").textContent="Vorschau nicht verfügbar · "+e.message}
  }
  btn.title="Zeigt den gewählten Effekt live auf der Tastatur oben. Klicks auf Tasten lösen Tipp-Effekte aus. An die echte Tastatur geht dabei nichts.";
  btn.onclick=()=>fx.active?stop():start();
})();

(()=>{
  const $=byId, api=window.studioDesktop;
  const get=(k,fallback)=>{try{return JSON.parse(localStorage.getItem("studio."+k))??fallback}catch{return fallback}};
  const put=(k,v)=>{try{localStorage.setItem("studio."+k,JSON.stringify(v))}catch{}};
  if(!api)return;
  if(!api.preferences)return;
  $("appPrefs").hidden=false;$("updates").hidden=false;
  const status=$("updateState"),day=86400000;
  async function history(){
    const rows=await api.history();
    const date=r=>new Date(r.time).toLocaleString("de-DE");
    const good=rows.find(r=>r.ok);
    $("historySummary").textContent=good?"Letzte geprüfte Sicherung · "+date(good):"Keine geprüfte Sicherung";
    $("historyList").textContent=rows.map(r=>date(r)+(r.ok?" · Prüfsumme stimmt":" · Prüfungsfehler")).join("\n")||"Hier erscheinen die letzten 20 Gerätesicherungen.";
  }
  $("settings").addEventListener("click",history);
  $("fwDialog").addEventListener("close",history);
  history();
  let config,release,pending=false,downloaded=false;
  async function prefs(key,value){
    config=await api.preferences(key,value);
    $("startup").disabled=!config.canStart;
    $("startup").checked=config.startup;
    $("tray").checked=config.tray;
    $("startHint").textContent=config.canStart?"":"Autostart ist in der installierten Windows-Version verfügbar.";
    if(!config.ready){
      status.textContent="GitHub-Quelle und Prüfschlüssel noch nicht eingerichtet.";
      for(const id of ["checkApp","autoCheck","autoDownload"])$(id).disabled=true;
    }
  }
  for(const k of ["startup","tray"])$(k).onchange=()=>prefs(k,$(k).checked).catch(e=>$("startHint").textContent=e.message);
  for(const k of ["autoCheck","autoDownload"]){
    $(k).checked=get(k,k==="autoCheck");
    $(k).onchange=()=>put(k,$(k).checked);
  }
  function date(){const t=get("last",0);$("lastCheck").textContent=t?"Zuletzt geprüft · "+new Date(t).toLocaleString("de-DE"):""}
  function hide(){ $("newRelease").hidden=$("updateBanner").hidden=true }
  function show(){
    $("newRelease").hidden=$("updateBanner").hidden=false;
    $("updateBanner").textContent="Studio "+release.version+" verfügbar · Details anzeigen";
    $("releaseNotes").textContent=release.notes;
    $("downloadApp").textContent=downloaded?(config.installer?"Installieren":"Im Ordner anzeigen"):"Herunterladen";
  }
  $("updateBanner").onclick=()=>{$("settings").click();$("updates").scrollIntoView()};
  $("later").onclick=()=>{put("later",Date.now()+day);hide();status.textContent="Erinnerung morgen"};
  $("skipRelease").onclick=()=>{put("skip",release.version);hide();status.textContent="Version übersprungen"};
  api.onProgress(p=>$("downloadProgress").value=p);
  async function run(action,manual=true){
    if(pending||updating||!config?.ready)return;
    pending=true;
    for(const id of ["checkApp","downloadApp","later","skipRelease"])$(id).disabled=true;
    try{
      if(action==="check"){
        status.textContent="Suche nach stabilen Versionen …";
        const found=await api.updates("check");
        put("last",Date.now());date();hide();
        if(found?.version!==release?.version){downloaded=false;$("downloadProgress").value=0}
        release=found;
        if(!release){status.textContent="Studio ist aktuell.";return}
        status.textContent="Studio "+release.version+" verfügbar";
        if(!manual&&(get("skip","")===release.version||get("later",0)>Date.now()))return;
        show();
        if(!$("autoDownload").checked||downloaded)return;
        action="download";
      }
      if(action==="download"){
        status.textContent="Paket wird geladen …";
        await api.updates(action);
        downloaded=true;$("downloadProgress").value=100;
        status.textContent="Signatur bestätigt.";show();
      }else if(action==="install")await api.updates(action);
    }catch(e){status.textContent=e.message}
    finally{pending=false;for(const id of ["checkApp","downloadApp","later","skipRelease"])$(id).disabled=false}
  }
  $("checkApp").onclick=()=>run("check");
  $("downloadApp").onclick=()=>run(downloaded?"install":"download");
  function schedule(){if($("autoCheck").checked&&Date.now()-get("last",0)>=day)run("check",false)}
  prefs().then(()=>{date();schedule();setInterval(schedule,3600000)}).catch(e=>status.textContent=e.message);
})();

