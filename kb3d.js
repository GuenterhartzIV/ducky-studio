/* ---------- 3D-Ansicht der Tastatur ----------
 * Echte 3D-Tastenblöcke (Oberseite + vier Wände) auf einer Gehäuseplatte, per CSS-3D.
 * Die flache SVG-Tastatur (#kb) bleibt die Quelle: Farben, Beschriftung und Markierungen werden
 * von dort gespiegelt, Klicks auf einen 3D-Block gehen an die SVG-Taste weiter. So bleibt die
 * ganze Logik in studio.js unverändert.
 * Bedienung: am Gehäuse ziehen (oder rechte Maustaste) = um die Tastatur kreisen,
 * Doppelklick aufs Gehäuse oder ⟲ = Standardblick.
 */
(function(){
  const view=document.getElementById("view3d"), board=document.querySelector(".board"), svg=document.getElementById("kb");
  if(!view||!board||typeof keys==="undefined")return;
  const COLS=16, ROWS=5, PAD=.4;             /* Tastaturfeld in Einheiten, Rand des Gehäuses */
  const HOME={rx:34,rz:0};
  let rx=HOME.rx, rz=HOME.rz, drag=null;
  const store=(k,v)=>{try{localStorage.setItem("studio.view3d."+k,JSON.stringify(v))}catch{}};
  const load=(k,f)=>{try{return JSON.parse(localStorage.getItem("studio.view3d."+k))??f}catch{return f}};

  /* Aufbau: scene (Perspektive) > rig (Drehung) > case (Gehäuse) + Blöcke */
  view.innerHTML='<div class="scene"><div class="rig"><div class="case"><i class="cw f"></i><i class="cw b"></i><i class="cw l"></i><i class="cw r"></i></div></div></div>';
  const scene=view.firstChild, rig=scene.firstChild;
  const blocks=[];
  function box(x,y,w,h,cls){
    const b=document.createElement("div");
    b.className="blk "+(cls||"");
    b.style.cssText=`left:calc(var(--u)*${x+PAD});top:calc(var(--u)*${y+PAD});width:calc(var(--u)*${w});height:calc(var(--u)*${h})`;
    b.innerHTML='<i class="w f"></i><i class="w b"></i><i class="w l"></i><i class="w r"></i><div class="top"><span></span></div>';
    rig.append(b);
    return b;
  }
  const G=.045;                               /* Fuge zwischen Tasten */
  for(const k of keys){
    const parts=k.iso
      ?[box(k.x-.25+G,k.y+G,k.w+.25-2*G,1-G,"iso a"),box(k.x+G,k.y+.5,k.w-2*G,1.5-G,"iso b")]
      :[box(k.x+G,k.y+G,k.w-2*G,k.h-2*G)];
    const label=parts[0].querySelector(".top span");
    for(const p of parts){
      p.addEventListener("pointerdown",ev=>{
        if(ev.button===2)return;
        ev.stopPropagation();
        k.el.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,cancelable:true,button:ev.button,buttons:ev.buttons,ctrlKey:ev.ctrlKey,shiftKey:ev.shiftKey,metaKey:ev.metaKey,altKey:ev.altKey,pointerId:ev.pointerId}));
      });
      p.addEventListener("pointerenter",()=>k.el.dispatchEvent(new PointerEvent("pointerenter")));
    }
    blocks.push({k,parts,label});
  }

  /* Spiegeln: Farbe, Text, Markierung aus der SVG übernehmen */
  let pending=0;
  function sync(){
    pending=0;
    for(const {k,parts,label} of blocks){
      const fill=k.cap.getAttribute("fill")||"#30353d";
      const cls=k.el.classList;
      for(const p of parts){
        if(p._fill!==fill){p.style.setProperty("--c",fill);p._fill=fill}
        p.classList.toggle("sel",cls.contains("sel")||cls.contains("target"));
        p.classList.toggle("hit",cls.contains("fxhit"));
      }
      const t=k.txt.textContent;
      if(label.textContent!==t)label.textContent=t;
      label.classList.toggle("light",k.txt.getAttribute("class")==="light");
    }
  }
  const queue=()=>{if(!pending&&!view.hidden)pending=requestAnimationFrame(sync)};
  new MutationObserver(queue).observe(svg,{subtree:true,attributes:true,attributeFilter:["fill","class"],characterData:true,childList:true});

  /* Größe: eine Einheit = Breite / (16 + Rand) */
  function size(){
    const w=Math.min(view.clientWidth||900,880);
    const u=Math.max(18,w/(COLS+2*PAD+1.2));
    view.style.setProperty("--u",u+"px");
    view.style.height=Math.round(u*(ROWS+2*PAD)+u*3)+"px";
  }
  function pose(){
    /* je schräger, desto kleiner, damit nichts aus dem Feld ragt */
    const sc=1-.2*Math.abs(rz)/30-.12*Math.max(0,rx-HOME.rx)/28;
    rig.style.transform=`scale(${sc.toFixed(3)}) rotateX(${rx}deg) rotateZ(${rz}deg)`;
    document.getElementById("flat3d").hidden=view.hidden||(Math.abs(rx-HOME.rx)<.5&&Math.abs(rz-HOME.rz)<.5);
    size();
  }

  /* Kreisen: wie eine Tastatur auf dem Tisch. Neigung 8–62°, Drehung um die Hochachse ±30° */
  view.addEventListener("pointerdown",e=>{
    if(e.button!==0&&e.button!==2)return;
    if(e.button===0&&e.target.closest(".blk"))return;
    e.preventDefault();
    drag={x:e.clientX,y:e.clientY,rx,rz,id:e.pointerId};
    view.setPointerCapture(e.pointerId);
    view.classList.add("dragging");
  });
  view.addEventListener("pointermove",e=>{
    if(!drag||e.pointerId!==drag.id)return;
    rz=Math.max(-30,Math.min(30,drag.rz-(e.clientX-drag.x)*.2));
    rx=Math.max(8,Math.min(62,drag.rx-(e.clientY-drag.y)*.2));
    pose();
  });
  const end=e=>{if(!drag||e.pointerId!==drag.id)return;drag=null;view.classList.remove("dragging");store("pose",{rx,rz})};
  view.addEventListener("pointerup",end);
  view.addEventListener("pointercancel",end);
  view.addEventListener("contextmenu",e=>e.preventDefault());
  const home=()=>{rx=HOME.rx;rz=HOME.rz;view.classList.add("settle");pose();store("pose",{rx,rz});setTimeout(()=>view.classList.remove("settle"),500)};
  view.addEventListener("dblclick",e=>{if(!e.target.closest(".blk"))home()});
  document.getElementById("flat3d").onclick=home;

  /* 2D/3D umschalten (automatisierte Tests starten flach) */
  function mode(on){
    view.hidden=!on;board.hidden=on;
    const b=document.getElementById("viewMode");
    b.textContent=on?"2D":"3D";b.title=on?"Flache Ansicht":"3D-Ansicht";
    store("on",on);
    if(on){pose();sync()}
    document.getElementById("flat3d").hidden=!on||(rx===HOME.rx&&rz===HOME.rz);
  }
  document.getElementById("viewMode").onclick=()=>mode(view.hidden);
  const p=load("pose",HOME);rx=p.rx;rz=p.rz;
  new ResizeObserver(()=>{if(!view.hidden)size()}).observe(view.parentElement);
  mode(load("on",!navigator.webdriver));
  window.kb3d={mode,home,get:()=>({rx,rz})};
})();
