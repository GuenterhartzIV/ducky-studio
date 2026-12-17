/* Desktop only. No USB operations until explicit confirmation. */
if(window.studioDesktop){
  const api=window.studioDesktop, F=window.DuckyFlash;
  const dialog=byId("fwDialog"), progress=byId("fwProgress"), log=byId("fwLog");
  let image=null, ticket=0;
  const say=s=>{log.textContent+=s+"\n";log.scrollTop=log.scrollHeight};
  const save=async data=>{
    const path=await api.backup(JSON.stringify(data));
    say("Sicherung geprüft und abgelegt unter "+path);
    return path;
  };
  byId("desktopTools").hidden=false;byId("updates").hidden=false;
  byId("backupFolder").onclick=()=>api.folder();
  byId("fwOpen").onclick=()=>dialog.showModal();
  byId("fwClose").onclick=()=>dialog.close();
  dialog.oncancel=e=>{if(updating)e.preventDefault()};
  window.addEventListener("beforeunload",e=>{if(updating){e.preventDefault();e.returnValue=false}});
  byId("fwFile").onchange=async e=>{
    const id=++ticket, file=e.target.files[0];
    byId("fwGo").disabled=true;
    image=null;
    try{
      if(!file||file.size>0x33000)throw Error("Keine passende BIN.");
      const bytes=new Uint8Array(await file.arrayBuffer());
      const hash=await F.trusted(bytes);
      if(ticket!==id)return;
      byId("fwMeta").textContent=F.versionOf(bytes)+" · "+bytes.length+" Bytes · SHA-256 "+hash;
      image=bytes;
      byId("fwGo").disabled=false;
    }catch(err){if(ticket===id)byId("fwMeta").textContent=err.message}
  };
  async function run(kind,data){
    if(updating)return;
    log.textContent="";progress.value=0;
    const d=dev;
    if(!d||connecting||![7,8,9,10].includes(fwLevel))return say("Zuerst DK-C0.07 oder neuer verbinden.");
    if(kind==="flash"&&(!image||!confirm("Firmware "+F.versionOf(image)+" installieren? Die Tastatur startet neu. Bei einem Abbruch kann eine Wiederherstellung nötig sein.")))return;
    if(kind!=="flash"&&kind!=="copy"&&!confirm(kind==="restore"?"Alle Profile und gemeinsamen Makros ersetzen? Nur eigene Sicherungen laden.":"Profile umschalten und Einstellungen sichern?"))return;
    updating=true;
    byId("fwControls").disabled=byId("fwClose").disabled=true;
    try{
      await api.lock(true);
      await lightJobs;
      if(saveTimer){clearTimeout(saveTimer);await checked([SAVE,0]);saveTimer=null}
      await busy;
      if(d!==dev||(await navigator.hid.getDevices()).filter(F.isVia).length!==1)throw Error("Geräteauswahl uneindeutig.");
      if(kind==="flash"){
        const result=await F.flash(image,{hid:navigator.hid,viaDevice:d,saveBackup:save,status:say,
          progress:(n,total)=>progress.value=90*n/total});
        if(!result.restored)throw Error("Keine vollständige Bestätigung. Sicherung aufbewahren. Nicht automatisch erneut flashen.");
        say("Neustart bestätigt. Kein vollständiger Flash-Rücklesetest verfügbar.");
      }else{
        const {via,ch}=F.viaOver(d);
        try{
          const before=await via.snapshot();
          if(!await save(before))throw Error("Fehlende Sicherung. Vorgang abgebrochen.");
          if(kind==="copy"){
            await via.duplicate(before,data.from,data.to);
            say("Profil "+(data.to+1)+" ersetzt und alle drei Profile geprüft.");
            progress.value=100;
          }else if(data){await via.restoreAll(data);say("Wiederherstellung zurückgelesen und geprüft.")}
        }finally{ch.close()}
      }
      progress.value=100;
    }catch(e){say("Vorgang nicht bestätigt · "+e.message)}
    finally{
      await api.lock(false).catch(()=>{});
      updating=false;
      byId("fwControls").disabled=byId("fwClose").disabled=false;
      if(dev===d&&d.opened){
        try{await readAll();await detectStudio();baseline=lightSnapshot()}catch(e){say(e.message)}
      }else {dev=null;autoConnect()}
    }
  }
  byId("fwGo").onclick=()=>run("flash");
  byId("snapshot").onclick=()=>run("save");
  byId("recover").onclick=()=>byId("recoveryFile").click();
  byId("recoveryFile").onchange=async e=>{
    const file=e.target.files[0];e.target.value="";
    if(!file)return;
    try{
      if(file.size>65536)throw Error("Sicherung zu groß.");
      const {payload,sha256}=JSON.parse(await file.text());
      if(typeof payload!=="string"||await F.digest(new TextEncoder().encode(payload))!==sha256)
        throw Error("Prüfsumme der Sicherung falsch.");
      const data=JSON.parse(payload);
      F.validateSnapshot(data);
      await run("restore",data);
    }catch(err){say(err.message)}
  };
}
