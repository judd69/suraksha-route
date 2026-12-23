/* dispatch-desk.js — Manifest state, departure gate, alerts, import, report and hero animation.
   Shared-scope module: scripts/build.mjs concatenates src/js/*.js in manifest
   order inside one IIFE, after src/core/*.js. Top-level `var`/`function`
   declarations are therefore visible to later modules. Do not add top-level
   `let`/`const`/`class` here without updating the bundler contract. */
/* ================= dispatch desk ================= */
var DEMO=[
 ["Aarav Sharma","Powai Plaza","Mrs Sharma"],["Meera Nair","Powai Plaza","Mr Nair"],
 ["Kabir Singh","Powai Plaza","Mrs Singh"],["Ananya Iyer","Powai Plaza","Dr Iyer"],
 ["Vihaan Patil","Sakinaka Junction","Mr Patil"],["Sara Khan","Sakinaka Junction","Mrs Khan"],
 ["Arjun Menon","Sakinaka Junction","Mr Menon"],["Diya Reddy","Sakinaka Junction","Mrs Reddy"],
 ["Rohan Gupta","Marol Naka","Mr Gupta"],["Isha Verma","Marol Naka","Mrs Verma"],
 ["Aditya Rao","Marol Naka","Mr Rao"],["Myra Joshi","Marol Naka","Mrs Joshi"]
];
var children=[],logEntries=[],lang="en",heldSince=null,heldStop=null,nextId=1;
var routes=[],activeRoute=0,isDemo=true,stopCoords={};
var syncQueue=[],suppressQueue=false,packetExported=false,telemetryDone=false,qrDone=false,lastTelemetry=null;
var gpsFix=null,gpsWatch=null,gpsDist=0,gpsLast=null,arrivedStops={},speedAlertOn=false;
var DEMO_COORDS={"Powai Plaza":{lat:19.1176,lon:72.9060},"Sakinaka Junction":{lat:19.1042,lon:72.8887},"Marol Naka":{lat:19.1185,lon:72.8798}};
function uid(){return "ev-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8);}

function addLog(kind,title,detail){
 logEntries.unshift({time:nowTime(),kind:kind,title:title,detail:detail||""});
 if(!suppressQueue){
  syncQueue.push({id:uid(),ts:new Date().toISOString(),route:(routes[activeRoute]?routes[activeRoute].name:""),title:title,detail:detail||""});
  if(window.__srQueue)window.__srQueue();
 }
 if(logEntries.length>40)logEntries.pop();
 $("log").innerHTML=logEntries.map(function(e){
  return "<div><time>"+esc(e.time)+"</time><b>"+esc(e.title)+"</b>"+(e.detail?" — "+esc(e.detail):"")+"</div>";
 }).join("");
}
function loadDemo(){
 routes=[
  {name:"Route B · Powai → School gate",children:DEMO.map(function(r){return{id:nextId++,name:r[0],stop:r[1],guardian:r[2],phone:"",status:"pending"};})},
  {name:"Route A · Andheri West → School gate",children:[]},
  {name:"Route C · Bandra → Khar → School gate",children:[]},
  {name:"Route D · Malad → Goregaon → School gate",children:[]}
 ];
 activeRoute=0;children=routes[0].children;isDemo=true;
 stopCoords={};Object.keys(DEMO_COORDS).forEach(function(k){stopCoords[k]={lat:DEMO_COORDS[k].lat,lon:DEMO_COORDS[k].lon};});
 heldSince=null;heldStop=null;$("heldBox").classList.remove("show");
 $("routeInput").value=routes[0].name;
 $("alerts").innerHTML='<p style="color:var(--dim);font-size:.94rem">No alerts. When a stop closes with an unaccounted child, ready-to-send messages appear here — copy, or open WhatsApp / SMS / call if a guardian number is on the manifest.</p>';
 addLog("ok","Demo route loaded","12 fictional children · 3 stops · gate armed · Routes A/C/D awaiting manifests");
 render();
}
function switchRoute(i,scroll){
 if(!routes[i])return;
 activeRoute=i;children=routes[i].children||[];
 heldSince=null;heldStop=null;$("heldBox").classList.remove("show");$("clearedBox").classList.remove("show");
 $("routeInput").value=routes[i].name;
 addLog("ok","Switched to "+routes[i].name,children.length?children.length+" children on manifest":"awaiting manifest — import CSV to activate this route");
 render();
 if(scroll)document.getElementById("desk").scrollIntoView({behavior:reduced?"auto":"smooth"});
}
function stopsInOrder(){
 var seen=[],map={};
 children.forEach(function(c){if(!map[c.stop]){map[c.stop]=[];seen.push(c.stop);}map[c.stop].push(c);});
 return seen.map(function(s){return{name:s,kids:map[s]};});
}
function counts(){return countStatuses(children);}
function render(){
 if(routes[activeRoute]){
  routes[activeRoute].children=children;
  var rn=$("routeInput").value.trim();if(rn)routes[activeRoute].name=rn;
 }
 var c=counts();
 $("sumBoarded").textContent=c.boarded;
 $("sumLeave").textContent=c.accounted;
 $("sumPending").textContent=c.pending;
 var pct=c.total?Math.round((c.total-c.pending)/c.total*100):0;
 $("sumPct").textContent=pct+"%";
 $("progressBar").style.width=pct+"%";
 $("heroCount").textContent=c.total-c.pending;
 $("heroTotal").textContent=c.total;
 var hs=$("heroState");
 if(c.total&&c.pending===0){hs.textContent="● CLEARED";hs.style.color="var(--teal)";$("heroLine").textContent="Manifest fully reconciled. This bus may depart — and the report proves it.";}
 else if(heldSince){hs.textContent="⛔ BUS HELD";hs.style.color="var(--coral)";$("heroLine").textContent="Mismatch at "+heldStop+". Departure blocked until every child is accounted for.";}
 else{hs.textContent="● BOARDING";hs.style.color="var(--marigold)";$("heroLine").textContent="Every tap below updates this counter. Unaccounted children hold the bus — automatically.";}
 if(window.__srSync)window.__srSync();
 if(window.__srOps)window.__srOps();

 var m=$("manifest");
 if(!children.length){
  m.innerHTML='<div class="empty"><b>Awaiting school data</b>This route is built and gate-armed — it only needs a manifest. Paste a CSV, upload one, or add children one by one above.</div>';
  return;
 }
 m.innerHTML=stopsInOrder().map(function(st){
  var pend=st.kids.filter(function(k){return k.status==="pending";}).length;
  var done=st.kids.length-pend;
  return '<div class="stop-card"><div class="stop-head"><div><h3>'+esc(st.name)+'</h3><span class="meta">'+done+" / "+st.kids.length+" accounted"+(pend?" · "+pend+" pending":" · reconciled ✓")+'</span></div>'
   +'<button class="chip close-stop" type="button" data-stop="'+esc(st.name)+'">Close stop &amp; check gate</button></div>'
   +st.kids.map(function(k){
     return '<div class="child is-'+k.status+'"><div><div class="name">'+esc(k.name)+'</div><div class="sub">'
      +(k.guardian?esc(k.guardian):"Guardian not listed")+(k.phone?" · "+esc(k.phone):"")+'</div></div>'
      +'<div class="seg" role="group" aria-label="Status for '+esc(k.name)+'">'
      +["boarded","absent","leave"].map(function(s){
        var label=s==="boarded"?"✓ Boarded":s==="absent"?"Absent":"On leave";
        return '<button type="button" data-id="'+k.id+'" data-status="'+s+'" aria-pressed="'+(k.status===s?"true":"false")+'">'+label+"</button>";
       }).join("")+"</div></div>";
    }).join("")+"</div>";
 }).join("");

 m.querySelectorAll(".seg button").forEach(function(btn){
  btn.addEventListener("click",function(){
   var id=+btn.getAttribute("data-id"),st=btn.getAttribute("data-status");
   var kid=children.filter(function(x){return x.id===id;})[0];
   if(!kid)return;
   kid.status=(kid.status===st)?"pending":st;
   addLog("ok",kid.name,kid.status==="pending"?"reset to unaccounted":kid.status+" at "+kid.stop);
   if(heldSince&&!children.some(function(x){return x.stop===heldStop&&x.status==="pending";})){
    addLog("ok","Hold released at "+heldStop,"all children at this stop now accounted for");
    heldSince=null;heldStop=null;$("heldBox").classList.remove("show");
    showCleared("✓ Hold released — "+kid.stop+" reconciled. Bus may depart this stop.");
   }
   render();
  });
 });
 m.querySelectorAll(".close-stop").forEach(function(btn){
  btn.addEventListener("click",function(){closeStop(btn.getAttribute("data-stop"));});
 });
}
function showCleared(text){
 var box=$("clearedBox");box.textContent=text;box.classList.add("show");
}
function alertMessage(kid){
 var school=$("schoolInput").value||"School",route=$("routeInput").value||"School bus",att=$("attendantInput").value||"Attendant";
 if(lang==="hi"){
  return "Namaste "+(kid.guardian||"parent")+" ji, "+school+" ("+route+") se message hai. Aaj "+nowTime()+" par "+kid.stop+" stop par "+kid.name+" bus mein board nahi hue/hui hain, aur manifest mein unaccounted hain. Bus stop par roki gayi hai. Kripya turant confirm karein — kya "+kid.name+" aaj leave par hain? — "+att;
 }
 return "Hello "+(kid.guardian||"parent")+", this is "+school+" ("+route+"). At "+nowTime()+" today, "+kid.name+" has not boarded at "+kid.stop+" and is unaccounted for on the manifest. The bus is being held at the stop. Please confirm immediately — is "+kid.name+" on leave today? — "+att;
}
function renderAlerts(kids){
 if(!kids.length)return;
 $("alerts").innerHTML=kids.map(function(k,i){
  var digits=(k.phone||"").replace(/\D/g,"");
  var intl=digits.length===10?"91"+digits:digits;
  var wa=digits.length>=10?'<a class="chip" target="_blank" rel="noopener" href="https://wa.me/'+intl+"?text="+encodeURIComponent(alertMessage(k))+'">WhatsApp →</a>'
   +'<a class="chip" href="sms:+'+intl+'?&body='+encodeURIComponent(alertMessage(k))+'">SMS →</a>'
   +'<a class="chip" href="tel:+'+intl+'">Call guardian</a>':"";
  return '<div class="msg"><p>'+esc(alertMessage(k))+'</p><div class="row"><button class="chip copy-msg" type="button" data-i="'+i+'">Copy message</button>'+wa+"</div></div>";
 }).join("");
 $("alerts").querySelectorAll(".copy-msg").forEach(function(btn){
  btn.addEventListener("click",function(){
   copyText(alertMessage(kids[+btn.getAttribute("data-i")]),btn);
  });
 });
}
function closeStop(stop){
 var kids=children.filter(function(c){return c.stop===stop;});
 var pend=kids.filter(function(c){return c.status==="pending";});
 $("clearedBox").classList.remove("show");
 if(pend.length){
  heldSince=Date.now();heldStop=stop;
  $("heldNames").textContent=pend.map(function(k){return k.name;}).join(", ");
  $("heldDetail").textContent="Expected "+kids.length+" at "+stop+", accounted "+(kids.length-pend.length)+". Departure clearance is blocked. Parent and school alerts are ready in the panel — send them now, recount by name at the door, and mark each child boarded / absent / on leave to release the hold.";
  $("heldBox").classList.add("show");
  addLog("bad","⛔ BUS HELD at "+stop,pend.length+" unaccounted: "+pend.map(function(k){return k.name;}).join(", "));
  renderAlerts(pend);
  $("heldBox").scrollIntoView({behavior:reduced?"auto":"smooth",block:"center"});
 }else{
  if(heldStop===stop){heldSince=null;heldStop=null;$("heldBox").classList.remove("show");}
  addLog("ok","✓ "+stop+" reconciled",kids.length+"/"+kids.length+" accounted · departure cleared");
  showCleared("✓ "+stop+" reconciled — "+kids.length+"/"+kids.length+" accounted. Bus cleared to depart this stop at "+nowTime()+".");
 }
 render();
}
/* escalation timer */
setInterval(function(){
 if(!heldSince)return;
 var s=Math.floor((Date.now()-heldSince)/1000);
 $("heldTimer").textContent=String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
 $("heldStep").textContent=s<120?"Step 1: attendant recount by name at the door."
  :s<300?"Step 2: call guardian directly — alert message is ready to send."
  :"Step 3: escalate to school transport in-charge; bus stays held, next stops notified of delay.";
},500);

$("demoBtn").addEventListener("click",loadDemo);
$("gateBtn").addEventListener("click",function(){
 var pend=children.filter(function(c){return c.status==="pending";});
 $("clearedBox").classList.remove("show");
 if(!children.length){showCleared("Load a manifest first — the gate has nothing to check.");return;}
 if(pend.length){
  var firstStop=pend[0].stop;
  addLog("bad","Final gate check failed",pend.length+" unaccounted across the route");
  closeStop(firstStop);
 }else{
  var c=counts();
  addLog("ok","✓ FINAL GATE CLEARED",c.boarded+" boarded · "+c.accounted+" absent/leave · 0 unaccounted");
  showCleared("✓ FINAL GATE CLEARED at "+nowTime()+" — "+c.boarded+" boarded, "+c.accounted+" absent/on leave, 0 unaccounted. Download the morning report as proof.");
  render();
 }
});
document.querySelectorAll(".lang").forEach(function(btn){
 btn.addEventListener("click",function(){
  document.querySelectorAll(".lang").forEach(function(b){b.setAttribute("aria-pressed","false");});
  btn.setAttribute("aria-pressed","true");lang=btn.getAttribute("data-lang");
  var pend=children.filter(function(c){return c.status==="pending"&&(!heldStop||c.stop===heldStop);});
  if(heldSince)renderAlerts(pend);
 });
});
$("drillBtn").addEventListener("click",function(){
 loadDemo();
 children.forEach(function(c,i){if(c.stop==="Powai Plaza"&&i<3)c.status="boarded";});
 render();
 document.getElementById("desk").scrollIntoView({behavior:reduced?"auto":"smooth"});
 setTimeout(function(){closeStop("Powai Plaza");},reduced?50:650);
});

/* import */
$("importToggle").addEventListener("click",function(){
 var box=$("importBox"),open=box.classList.toggle("show");
 this.setAttribute("aria-pressed",open?"true":"false");
});
function parseCSV(text){return parseManifestCsv(text,function(){return nextId++;},stopCoords);}
$("csvLoad").addEventListener("click",function(){
 var parsed=parseCSV($("csvText").value);
 if(!parsed.length){$("csvMsg").textContent="No valid rows found. Each line needs at least: name, stop";return;}
 children=parsed;isDemo=false;heldSince=null;heldStop=null;$("heldBox").classList.remove("show");
 $("csvMsg").textContent="Loaded "+parsed.length+" children across "+stopsInOrder().length+" stops. Gate armed.";
 addLog("ok","Manifest imported",parsed.length+" children · "+stopsInOrder().length+" stops");
 render();
});
$("csvFile").addEventListener("change",function(){
 var f=this.files&&this.files[0];if(!f)return;
 var reader=new FileReader();
 reader.onload=function(){$("csvText").value=String(reader.result||"");$("csvLoad").click();};
 reader.readAsText(f);
});
$("addBtn").addEventListener("click",function(){
 var name=$("addName").value.trim(),stop=$("addStop").value.trim();
 if(!name||!stop){$("csvMsg").textContent="Add needs both a child's name and a stop.";return;}
 children.push({id:nextId++,name:name,stop:stop,guardian:$("addGuardian").value.trim(),phone:$("addPhone").value.trim(),status:"pending"});
 isDemo=false;
 $("addName").value="";$("addGuardian").value="";$("addPhone").value="";
 addLog("ok","Added to manifest",name+" · "+stop);
 render();
});
$("clearBtn").addEventListener("click",function(){
 children=[];isDemo=false;heldSince=null;heldStop=null;$("heldBox").classList.remove("show");
 addLog("warn","Manifest cleared","route awaiting school data");render();
});

/* report */
function copyText(text,btn){
 function done(){if(btn){var old=btn.textContent;btn.textContent="Copied ✓";setTimeout(function(){btn.textContent=old;},1800);}}
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(done).catch(function(){fallback();});}
 else fallback();
 function fallback(){
  var ta=document.createElement("textarea");ta.value=text;ta.style.position="fixed";ta.style.opacity="0";
  document.body.appendChild(ta);ta.select();
  try{document.execCommand("copy");done();}catch(e){}
  document.body.removeChild(ta);
 }
}
function summaryText(){
 var c=counts();
 return ($("schoolInput").value||"School")+" · "+($("routeInput").value||"Route")+" · "+new Date().toLocaleDateString("en-IN")+" "+nowTime()
  +"\nManifest: "+c.total+" children · Boarded: "+c.boarded+" · Absent/on leave: "+c.accounted+" · Unaccounted: "+c.pending
  +"\nGate: "+(c.pending===0&&c.total?"CLEARED — every child accounted for":"NOT CLEARED — "+children.filter(function(x){return x.status==="pending";}).map(function(x){return x.name+" ("+x.stop+")";}).join(", "))
  +"\n— SurakshaRoute reconciliation report";
}
$("copySummaryBtn").addEventListener("click",function(){copyText(summaryText(),this);$("reportMsg").textContent="Summary copied — paste it into WhatsApp or email.";});
$("exportBtn").addEventListener("click",function(){
 if(!children.length){$("reportMsg").textContent="Load a manifest first.";return;}
 var lines=["school,route,date,time,child,stop,guardian,phone,status"];
 children.forEach(function(c){
  lines.push([$("schoolInput").value,$("routeInput").value,new Date().toISOString().slice(0,10),nowTime(),c.name,c.stop,c.guardian,c.phone,c.status]
   .map(function(v){return '"'+String(v||"").replace(/"/g,'""')+'"';}).join(","));
 });
 lines.push("");lines.push('"EVENT LOG"');
 logEntries.slice().reverse().forEach(function(e){lines.push('"'+e.time+'","'+(e.title+" — "+e.detail).replace(/"/g,'""')+'"');});
 var blob=new Blob([lines.join("\n")],{type:"text/csv"});
 var a=document.createElement("a");a.href=URL.createObjectURL(blob);
 a.download="suraksharoute-morning-report-"+new Date().toISOString().slice(0,10)+".csv";
 document.body.appendChild(a);a.click();document.body.removeChild(a);
 setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
 $("reportMsg").textContent="Report downloaded — manifest statuses + full event log.";
 addLog("ok","Morning report exported","CSV downloaded");
});

/* hero bus animation (single rAF) */
var heroPath=$("heroPath"),heroDone=$("heroPathDone"),heroBus=$("heroBus");
var hLen=heroPath.getTotalLength();
heroDone.style.strokeDasharray=hLen;
function heroFrame(ts){
 var c=counts(),target=c.total?(c.total-c.pending)/c.total:0;
 var t=reduced?Math.max(target,.08):(0.06+0.5*(0.5+0.5*Math.sin(ts/4200)))*(0.35+0.65*Math.max(target,.15));
 t=Math.min(Math.max(t,0.02),0.98);
 var p=heroPath.getPointAtLength(t*hLen);
 heroBus.setAttribute("transform","translate("+p.x+","+p.y+")");
 heroDone.style.strokeDashoffset=hLen*(1-t);
 if(!reduced)requestAnimationFrame(heroFrame);
}
requestAnimationFrame(heroFrame);

loadDemo();
