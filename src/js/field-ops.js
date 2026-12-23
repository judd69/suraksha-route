/* field-ops.js — Route switcher, live GPS/geofence, AIS-140 telemetry, offline sync, QR cards and go-live checklist.
   Shared-scope module: scripts/build.mjs concatenates src/js/*.js in manifest
   order inside one IIFE, after src/core/*.js. Top-level `var`/`function`
   declarations are therefore visible to later modules. Do not add top-level
   `let`/`const`/`class` here without updating the bundler contract. */
/* ================= field operations ================= */
function download(name,text,type){
 var blob=new Blob([text],{type:type||"text/plain"});
 var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;
 document.body.appendChild(a);a.click();document.body.removeChild(a);
 setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
}

/* route switcher */
var routeSig="";
function renderRouteBar(){
 var sig=routes.map(function(r){return r.name+"|"+(r.children||[]).length;}).join("~")+"#"+activeRoute;
 if(sig===routeSig)return;routeSig=sig;
 var sel=$("routeSelect");if(!sel)return;
 sel.innerHTML=routes.map(function(r,i){
  return '<option value="'+i+'"'+(i===activeRoute?" selected":"")+">"+esc(r.name)+((r.children||[]).length?" ("+r.children.length+" children)":" (awaiting manifest)")+"</option>";
 }).join("");
 var cs=$("coordStop");
 if(cs){
  var stops=stopsInOrder();
  cs.innerHTML=stops.length?stops.map(function(st){
   return '<option value="'+esc(st.name)+'">'+esc(st.name)+(stopCoords[st.name]?" · pinned ✓":" · no coordinates yet")+"</option>";
  }).join(""):'<option value="">No stops — import a manifest first</option>';
 }
}
$("routeSelect").addEventListener("change",function(){switchRoute(+this.value,false);});
$("addRouteBtn").addEventListener("click",function(){
 var letter=String.fromCharCode(65+routes.length);
 routes.push({name:"Route "+letter+" · new route",children:[]});
 switchRoute(routes.length-1,false);
 $("routeInput").focus();$("routeInput").select();
});
$("routeInput").addEventListener("input",function(){routeSig="";render();});

/* manifest template + export (round-trip: school data lives in the school's file) */
$("templateBtn").addEventListener("click",function(){
 download("suraksharoute-manifest-template.csv",
  "name,stop,guardian,phone,stop_lat,stop_lon\n"+
  "Child Name,Stop Name,Guardian Name,98XXXXXXXX,19.1176,72.9060\n"+
  "Second Child,Stop Name,Guardian Name,98XXXXXXXX,19.1176,72.9060\n","text/csv");
 $("csvMsg").textContent="Template downloaded — fill one row per child, then paste or upload it back here.";
});
$("manifestExportBtn").addEventListener("click",function(){
 if(!children.length){$("reportMsg").textContent="Nothing to export — this route is awaiting its manifest.";return;}
 var lines=["name,stop,guardian,phone,stop_lat,stop_lon"];
 children.forEach(function(c){
  var co=stopCoords[c.stop]||{};
  lines.push([c.name,c.stop,c.guardian,c.phone,co.lat||"",co.lon||""]
   .map(function(v){return '"'+String(v==null?"":v).replace(/"/g,'""')+'"';}).join(","));
 });
 download("suraksharoute-manifest-"+new Date().toISOString().slice(0,10)+".csv",lines.join("\n"),"text/csv");
 $("reportMsg").textContent="Manifest exported — re-import it any morning to reload this route exactly.";
 addLog("ok","Manifest exported",children.length+" children · re-importable CSV");
});

/* ---- live GPS ---- */
function gpsRender(){
 if(!gpsFix)return;
 $("gpsSpeed").textContent=Math.round(gpsFix.speedKmh)+" km/h";
 $("gpsDist").textContent=(gpsDist/1000).toFixed(1)+" km";
 $("gpsAcc").textContent="±"+Math.round(gpsFix.acc)+" m";
 var best=null,bestD=1e12;
 Object.keys(stopCoords).forEach(function(name){
  var d=haversine(gpsFix.lat,gpsFix.lon,stopCoords[name].lat,stopCoords[name].lon);
  if(d<bestD){bestD=d;best=name;}
 });
 $("gpsNear").textContent=best?best.split(" ")[0]+" · "+(bestD<1000?Math.round(bestD)+" m":(bestD/1000).toFixed(1)+" km"):"—";
 $("gpsOut").innerHTML="<b>"+gpsFix.lat.toFixed(5)+", "+gpsFix.lon.toFixed(5)+"</b> · updated "+nowTime()
  +(best?" · nearest stop <b>"+esc(best)+"</b> ("+Math.round(bestD)+" m)":" · no stop coordinates loaded yet")
  +(gpsFix.speedKmh>40?' · <b style="color:#ff8a6b">over the 40 km/h cap</b>':"");
 if(best&&bestD<=150&&gpsFix.speedKmh<6&&!arrivedStops[best]){
  arrivedStops[best]=true;
  addLog("ok","Geofence arrival: "+best,"bus physically at the stop · reconcile before departure");
  showCleared("📍 Arrived at "+best+" (GPS geofence). Reconcile this stop before departing.");
 }
 if(best&&bestD>300)arrivedStops[best]=false;
 if(gpsFix.speedKmh>40&&!speedAlertOn){
  speedAlertOn=true;
  addLog("bad","Speed cap breached",Math.round(gpsFix.speedKmh)+" km/h against the 40 km/h school-bus cap");
 }
 if(gpsFix.speedKmh<=38)speedAlertOn=false;
}
$("gpsBtn").addEventListener("click",function(){
 var btn=this;
 if(gpsWatch!==null){
  navigator.geolocation.clearWatch(gpsWatch);gpsWatch=null;
  btn.textContent="▶ Start live GPS";btn.setAttribute("aria-pressed","false");
  $("gpsState").textContent="GPS stopped · "+(gpsDist/1000).toFixed(1)+" km tracked";
  addLog("warn","Live GPS stopped",(gpsDist/1000).toFixed(1)+" km tracked this session");
  return;
 }
 if(!navigator.geolocation){
  $("gpsOut").innerHTML="<b>This device/browser has no geolocation.</b> Use the AIS-140 analyser instead — same checks, from the vendor feed.";
  return;
 }
 btn.textContent="⏸ Stop live GPS";btn.setAttribute("aria-pressed","true");
 $("gpsState").textContent="acquiring fix…";
 gpsWatch=navigator.geolocation.watchPosition(function(pos){
  var c=pos.coords,now=Date.now(),speedKmh=0;
  if(c.speed!=null&&isFinite(c.speed))speedKmh=c.speed*3.6;
  else if(gpsLast){
   var dt=(now-gpsLast.t)/1000;
   if(dt>0)speedKmh=haversine(gpsLast.lat,gpsLast.lon,c.latitude,c.longitude)/dt*3.6;
  }
  if(gpsLast&&c.accuracy<60){
   var moved=haversine(gpsLast.lat,gpsLast.lon,c.latitude,c.longitude);
   if(moved>5&&moved<500)gpsDist+=moved;
  }
  gpsLast={lat:c.latitude,lon:c.longitude,t:now};
  gpsFix={lat:c.latitude,lon:c.longitude,acc:c.accuracy||0,speedKmh:Math.max(0,speedKmh)};
  $("gpsState").textContent="● tracking · fix "+nowTime();
  gpsRender();
  if(window.__srOps)window.__srOps();
 },function(err){
  $("gpsState").textContent="GPS unavailable";
  $("gpsOut").innerHTML="<b>Location permission denied or unavailable</b> ("+esc(err.message||"error")+"). Allow location for this page, or use the AIS-140 analyser — the gate itself never depends on GPS.";
  navigator.geolocation.clearWatch(gpsWatch);gpsWatch=null;
  btn.textContent="▶ Start live GPS";btn.setAttribute("aria-pressed","false");
 },{enableHighAccuracy:true,maximumAge:3000,timeout:20000});
 addLog("ok","Live GPS started","attendant phone tracking · 40 km/h cap + geofence arrivals armed");
});
$("coordSetBtn").addEventListener("click",function(){
 var stop=$("coordStop").value;
 if(!stop){$("gpsOut").innerHTML="<b>No stop selected.</b> Import a manifest first.";return;}
 if(!gpsFix){$("gpsOut").innerHTML="<b>No GPS fix yet.</b> Start live GPS, stand at "+esc(stop)+", then pin it.";return;}
 stopCoords[stop]={lat:gpsFix.lat,lon:gpsFix.lon};
 routeSig="";render();
 addLog("ok","Stop pinned: "+stop,gpsFix.lat.toFixed(5)+", "+gpsFix.lon.toFixed(5));
 $("gpsOut").innerHTML="<b>"+esc(stop)+" pinned</b> at "+gpsFix.lat.toFixed(5)+", "+gpsFix.lon.toFixed(5)+". Geofence arrival checks are live for this stop; export the manifest to keep the coordinates.";
});

/* ---- AIS-140 telemetry analysis ---- */
function parseTelemetry(text){
 text=(text||"").trim();if(!text)return[];
 var rows=[];
 if(text[0]==="["||text[0]==="{"){
  var data;try{data=JSON.parse(text);}catch(e){return[];}
  var arr=Array.isArray(data)?data:(data.data||data.records||data.points||[]);
  arr.forEach(function(r){
   var o={};Object.keys(r||{}).forEach(function(k){o[k.toLowerCase()]=r[k];});
   rows.push({t:o.timestamp||o.time||o.datetime||o.date,lat:parseFloat(o.lat!=null?o.lat:o.latitude),
    lon:parseFloat(o.lon!=null?o.lon:(o.lng!=null?o.lng:o.longitude)),
    speed:parseFloat(o.speed!=null?o.speed:(o.speed_kmh!=null?o.speed_kmh:o.velocity))});
  });
 }else{
  var lines=text.split(/\r?\n/).map(function(l){return l.trim();}).filter(Boolean);
  if(!lines.length)return[];
  var head=lines[0].toLowerCase().split(/[,\t;]/).map(function(h){return h.trim();});
  var hasHead=head.some(function(h){return /lat|lon|lng|time|speed/.test(h);});
  var idx={t:0,lat:1,lon:2,speed:3};
  if(hasHead){
   head.forEach(function(h,i){
    if(/time|date/.test(h))idx.t=i;
    else if(h==="lat"||h==="latitude")idx.lat=i;
    else if(h==="lon"||h==="lng"||h==="longitude")idx.lon=i;
    else if(/speed|velocity/.test(h))idx.speed=i;
   });
   lines=lines.slice(1);
  }
  lines.forEach(function(l){
   var p=l.split(/[,\t;]/).map(function(x){return x.trim();});
   rows.push({t:p[idx.t],lat:parseFloat(p[idx.lat]),lon:parseFloat(p[idx.lon]),speed:parseFloat(p[idx.speed])});
  });
 }
 var base=Date.now();
 return rows.filter(function(r){return isFinite(r.lat)&&isFinite(r.lon)&&Math.abs(r.lat)<=90&&Math.abs(r.lon)<=180;})
  .map(function(r,i){
   var t=Date.parse(r.t);
   return{t:isFinite(t)?t:base+i*30000,lat:r.lat,lon:r.lon,speed:isFinite(r.speed)?r.speed:null};
  }).sort(function(a,b){return a.t-b.t;});
}
function analyseTelemetry(pts){
 var dist=0,maxSpeed=0,speeding=0,harsh=0,stationary=[],arrivals=[],runStart=null;
 for(var i=0;i<pts.length;i++){
  var p=pts[i];
  if(p.speed==null&&i>0){
   var dt0=(p.t-pts[i-1].t)/1000;
   p.speed=dt0>0?haversine(pts[i-1].lat,pts[i-1].lon,p.lat,p.lon)/dt0*3.6:0;
  }
  if(p.speed==null)p.speed=0;
  maxSpeed=Math.max(maxSpeed,p.speed);
  if(i>0){
   var prev=pts[i-1],dt=(p.t-prev.t)/1000;
   dist+=haversine(prev.lat,prev.lon,p.lat,p.lon);
   if(p.speed>40&&prev.speed<=40)speeding++;
   if(dt>0&&dt<=15&&(prev.speed-p.speed)>=12)harsh++;
  }
  if(p.speed<2){if(runStart===null)runStart=p.t;}
  else{if(runStart!==null&&(p.t-runStart)>=180000)stationary.push(Math.round((p.t-runStart)/60000));runStart=null;}
  Object.keys(stopCoords).forEach(function(name){
   if(arrivals.indexOf(name)<0&&p.speed<6&&haversine(p.lat,p.lon,stopCoords[name].lat,stopCoords[name].lon)<=200)arrivals.push(name);
  });
 }
 if(runStart!==null&&(pts[pts.length-1].t-runStart)>=180000)stationary.push(Math.round((pts[pts.length-1].t-runStart)/60000));
 return{points:pts.length,km:dist/1000,maxSpeed:Math.round(maxSpeed),speeding:speeding,harsh:harsh,
  stationary:stationary,arrivals:arrivals,
  mins:pts.length>1?Math.round((pts[pts.length-1].t-pts[0].t)/60000):0};
}
function teleRender(r){
 lastTelemetry=r;telemetryDone=true;
 var stopsTotal=Object.keys(stopCoords).length;
 $("teleOut").innerHTML='<div class="sim-readout">'
  +'<div><div class="v">'+r.km.toFixed(1)+' km</div><div class="k">Distance · '+r.mins+' min · '+r.points+' points</div></div>'
  +'<div><div class="v" style="color:'+(r.maxSpeed>40?"#ff8a6b":"#8fe6c4")+'">'+r.maxSpeed+' km/h</div><div class="k">Max speed (cap 40)</div></div>'
  +'<div><div class="v">'+r.speeding+' / '+r.harsh+'</div><div class="k">Speeding episodes / harsh braking</div></div>'
  +'<div><div class="v">'+r.arrivals.length+(stopsTotal?" / "+stopsTotal:"")+'</div><div class="k">Manifest stops physically visited</div></div></div>'
  +'<p class="ops-out">'
  +(r.arrivals.length?"Stops confirmed: <b>"+r.arrivals.map(esc).join(", ")+"</b>. ":"No manifest-stop arrivals detected — check stop coordinates. ")
  +(r.stationary.length?"Long stationary episodes: <b>"+r.stationary.join(", ")+" min</b> — verify each was a manifest stop, not an unauthorised halt. ":"No long stationary episodes. ")
  +(r.speeding?"<b style='color:#ff8a6b'>"+r.speeding+" speeding episode(s) over 40 km/h.</b>":"Speed cap respected all run.")
  +'</p><div class="cta-row"><button class="btn btn-solid" id="teleToDriver" type="button">Send events to driver score ↓</button></div>';
 $("teleToDriver").addEventListener("click",function(){
  $("dTrips").value=Math.max(1,(+$("dTrips").value||0)+1);
  $("dSpeed").value=(+$("dSpeed").value||0)+r.speeding;
  $("dBrake").value=(+$("dBrake").value||0)+r.harsh;
  $("dStops").value=(+$("dStops").value||0)+Math.max(0,r.stationary.length-r.arrivals.length);
  computeDriver();
  document.getElementById("driver").scrollIntoView({behavior:reduced?"auto":"smooth"});
 });
 addLog(r.speeding?"bad":"ok","AIS-140 telemetry analysed",
  r.km.toFixed(1)+" km · max "+r.maxSpeed+" km/h · "+r.speeding+" speeding · "+r.harsh+" harsh braking · "+r.arrivals.length+" stops confirmed");
 if(window.__srOps)window.__srOps();
}
$("teleRun").addEventListener("click",function(){
 var pts=parseTelemetry($("teleText").value);
 if(pts.length<2){
  $("teleOut").innerHTML='<p class="ops-out"><b>Could not read that export.</b> Expected CSV/JSON rows with timestamp, lat, lon and speed — or load the sample run to see the format.</p>';
  return;
 }
 teleRender(analyseTelemetry(pts));
});
$("teleFile").addEventListener("change",function(){
 var f=this.files&&this.files[0];if(!f)return;
 var reader=new FileReader();
 reader.onload=function(){$("teleText").value=String(reader.result||"");$("teleRun").click();};
 reader.readAsText(f);
});
$("teleSample").addEventListener("click",function(){
 var t0=new Date();t0.setHours(6,42,0,0);
 var path=[[19.1176,72.9060,0],[19.1170,72.9040,18],[19.1155,72.9005,34],[19.1130,72.8960,47],[19.1100,72.8920,41],
  [19.1060,72.8895,22],[19.1042,72.8887,0],[19.1042,72.8887,0],[19.1080,72.8860,28],[19.1120,72.8820,36],
  [19.1160,72.8805,24],[19.1185,72.8798,0],[19.1185,72.8798,0],[19.1210,72.8760,30],[19.1240,72.8720,26],[19.1260,72.8680,0]];
 var lines=["timestamp,lat,lon,speed"];
 path.forEach(function(p,i){
  lines.push(new Date(t0.getTime()+i*150000).toISOString()+","+p[0]+","+p[1]+","+p[2]);
 });
 $("teleText").value=lines.join("\n");
 $("teleRun").click();
});

/* ---- offline queue + sync packets ---- */
function queueRender(){
 var qc=$("queueCount");if(!qc)return;
 qc.textContent=syncQueue.length+" event"+(syncQueue.length===1?"":"s")+" queued";
 $("netState").textContent=navigator.onLine?"online":"offline — queueing safely";
 $("syncStatus").textContent=(navigator.onLine?"● online":"● offline")+" · queue "+syncQueue.length;
 $("queueList").innerHTML=syncQueue.slice(-8).reverse().map(function(e){
  return "<div><b style='color:var(--paper)'>"+esc(e.title)+"</b>"+(e.detail?" — "+esc(e.detail):"")+"</div>";
 }).join("")||'<div>Queue empty — every event has been synced or cleared.</div>';
}
window.__srQueue=queueRender;
window.addEventListener("online",queueRender);
window.addEventListener("offline",queueRender);
$("packetExportBtn").addEventListener("click",function(){
 var packet={
  schema:"suraksharoute-sync/v1",
  exported_at:new Date().toISOString(),
  school:$("schoolInput").value,route:$("routeInput").value,attendant:$("attendantInput").value,
  children:children.map(function(c,i){return{code:childCode(i),name:c.name,stop:c.stop,guardian:c.guardian,phone:c.phone,status:c.status};}),
  stop_coordinates:stopCoords,
  events:syncQueue
 };
 download("suraksharoute-sync-packet-"+new Date().toISOString().slice(0,10)+".json",JSON.stringify(packet,null,2),"application/json");
 packetExported=true;
 $("packetMsg").innerHTML="<b>Sync packet exported</b> — "+packet.children.length+" children, "+packet.events.length+" queued events. Import it on the office device to merge.";
 addLog("ok","Sync packet exported",packet.events.length+" events · import on another device to merge");
 if(window.__srOps)window.__srOps();
});
$("packetFile").addEventListener("change",function(){
 var f=this.files&&this.files[0];if(!f)return;
 var reader=new FileReader();
 reader.onload=function(){
  var packet;try{packet=JSON.parse(String(reader.result||""));}catch(e){packet=null;}
  if(!packet||packet.schema!=="suraksharoute-sync/v1"){
   $("packetMsg").innerHTML="<b>Not a SurakshaRoute sync packet.</b> Export one from the attendant device first.";
   return;
  }
  suppressQueue=true;
  var merged=0,added=0;
  (packet.children||[]).forEach(function(pc){
   var mine=children.filter(function(c){return c.name===pc.name&&c.stop===pc.stop;})[0];
   if(mine){if(mine.status!==pc.status){mine.status=pc.status;merged++;}}
   else{children.push({id:nextId++,name:pc.name,stop:pc.stop,guardian:pc.guardian||"",phone:pc.phone||"",status:pc.status||"pending"});added++;}
  });
  Object.keys(packet.stop_coordinates||{}).forEach(function(k){stopCoords[k]=packet.stop_coordinates[k];});
  var known={};syncQueue.forEach(function(e){known[e.id]=true;});
  var newEvents=0;
  (packet.events||[]).forEach(function(e){if(e.id&&!known[e.id]){syncQueue.push(e);newEvents++;}});
  if(added||merged)isDemo=false;
  suppressQueue=false;
  $("packetMsg").innerHTML="<b>Packet merged:</b> "+merged+" status update(s), "+added+" child(ren) added, "+newEvents+" new event(s). Duplicates dropped automatically.";
  addLog("ok","Sync packet imported",merged+" updates · "+added+" added · "+newEvents+" events");
  routeSig="";render();
 };
 reader.readAsText(f);
});
$("queueClearBtn").addEventListener("click",function(){
 var n=syncQueue.length;syncQueue=[];
 $("packetMsg").innerHTML="<b>"+n+" event(s) marked synced and cleared.</b> The event log and morning report still hold the record.";
 queueRender();
});

/* ---- QR cards + camera scan ---- */
function qrGenerate(){
 var out=$("qrOut");
 if(!children.length){out.innerHTML='<p class="ops-out"><b>No manifest on this route yet.</b> Import one, then generate its QR cards.</p>';return false;}
 out.innerHTML='<div class="qr-grid">'+children.map(function(c,i){
  return '<div class="qr-card"><div class="qr-img" id="qr-'+i+'"></div><b>'+esc(c.name)+'</b><span>'+childCode(i)+" · "+esc(c.stop)+"</span></div>";
 }).join("")+"</div>";
 children.forEach(function(c,i){
  var el=$("qr-"+i);
  if(window.QRCode){try{new QRCode(el,{text:childCode(i),width:120,height:120,correctLevel:QRCode.CorrectLevel.M});return;}catch(e){}}
  el.innerHTML='<span style="font-family:var(--mono);font-size:1.4rem;font-weight:700">'+childCode(i)+"</span>";
 });
 qrDone=true;
 addLog("ok","QR cards generated",children.length+" cards for "+($("routeInput").value||"this route"));
 if(window.__srOps)window.__srOps();
 return true;
}
$("qrBtn").addEventListener("click",qrGenerate);
$("qrDownloadBtn").addEventListener("click",function(){
 if(!qrDone&&!qrGenerate())return;
 setTimeout(function(){
  var cards=children.map(function(c,i){
   var el=$("qr-"+i),img=el?el.querySelector("img"):null,canvas=el?el.querySelector("canvas"):null,src="";
   if(img&&img.src)src=img.src;else if(canvas)try{src=canvas.toDataURL("image/png");}catch(e){}
   return '<div style="border:2px solid #141914;border-radius:16px;padding:18px;text-align:center;font-family:sans-serif">'
    +(src?'<img src="'+src+'" width="140" height="140" alt="">':'<div style="font-size:28px;font-weight:700">'+childCode(i)+"</div>")
    +'<div style="font-weight:800;margin-top:10px">'+esc(c.name)+'</div><div style="color:#47524a;font-size:13px">'
    +childCode(i)+" · "+esc(c.stop)+"<br>"+esc($("schoolInput").value||"")+"</div></div>";
  }).join("");
  download("suraksharoute-qr-cards.html",
   "<!doctype html><html><head><meta charset='utf-8'><title>SurakshaRoute QR cards</title></head><body>"
   +"<h1 style='font-family:sans-serif'>"+esc($("routeInput").value||"Route")+" — QR boarding cards</h1>"
   +"<p style='font-family:sans-serif'>Print, cut, laminate. Attendant scans at the bus door; wrong-bus cards are blocked automatically.</p>"
   +"<div style='display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:14px'>"+cards+"</div></body></html>","text/html");
 },350);
});
var camStream=null,camLoop=null;
function camStop(){
 if(camLoop)cancelAnimationFrame(camLoop);camLoop=null;
 if(camStream)camStream.getTracks().forEach(function(t){t.stop();});
 camStream=null;
 var v=$("scanVideo");v.style.display="none";v.srcObject=null;
 $("cameraBtn").textContent="📷 Scan with camera";$("cameraBtn").setAttribute("aria-pressed","false");
}
$("cameraBtn").addEventListener("click",function(){
 var out=$("scanOut"),btn=this;
 if(camStream){camStop();out.textContent="Camera stopped. Type a code or scan again.";return;}
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){
  out.innerHTML="<b>No camera access in this browser.</b> Type the card code instead — same validation, same wrong-bus block.";
  return;
 }
 navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}}).then(function(stream){
  camStream=stream;
  var v=$("scanVideo");v.srcObject=stream;v.style.display="block";
  v.play();
  btn.textContent="⏸ Stop camera";btn.setAttribute("aria-pressed","true");
  if(!("BarcodeDetector" in window)){
   out.innerHTML="<b>Camera is on, but this browser has no built-in QR decoder.</b> Read the code printed under the QR and type it — validation is identical.";
   return;
  }
  var detector=new BarcodeDetector({formats:["qr_code"]});
  out.textContent="Point the camera at a child's QR card…";
  var last=0;
  var tick=function(ts){
   if(!camStream)return;
   if(ts-last>350){
    last=ts;
    detector.detect(v).then(function(codes){
     if(codes&&codes.length){
      var raw=(codes[0].rawValue||"").trim().toUpperCase();
      camStop();
      $("scanInput").value=raw;
      $("scanBtn").click();
     }
    }).catch(function(){});
   }
   camLoop=requestAnimationFrame(tick);
  };
  camLoop=requestAnimationFrame(tick);
 }).catch(function(err){
  out.innerHTML="<b>Camera permission denied</b> ("+esc(err.message||"error")+"). Allow camera access, or type the card code — validation is identical.";
 });
});

/* ---- go-live checklist ---- */
function goLiveRender(){
 var list=$("goLiveList");if(!list)return;
 var stops=stopsInOrder();
 var withPhone=children.filter(function(c){return (c.phone||"").replace(/\D/g,"").length>=10;}).length;
 var pinned=stops.filter(function(st){return stopCoords[st.name];}).length;
 var crit=document.querySelectorAll(".inspect-item[data-crit]");
 var critDone=Array.prototype.slice.call(crit).filter(function(i){return i.getAttribute("aria-pressed")==="true";}).length;
 function row(done,what,why,awaiting){
  var pill=done?'<span class="pill ok">Done</span>':awaiting?'<span class="pill warn">Awaiting school data</span>':'<span class="pill dim">Ready</span>';
  return "<li><span>"+(done?"✅":awaiting?"⏳":"▶️")+'</span><span><span class="what">'+what+'</span><br><span class="why">'+why+"</span></span>"+pill+"</li>";
 }
 list.innerHTML=
  row(true,"Safety system","Gate, holds, alerts, planner, driver coaching, inspection, sweep, SOS, pricing, benchmark — built and live on this page.")
  +row(!isDemo&&children.length>0,"Route manifest",isDemo?"Fictional demo manifest loaded — import the school's CSV to go live.":children.length?children.length+" children on "+($("routeInput").value||"this route")+".":"Import a CSV manifest for this route.",isDemo||!children.length)
  +row(children.length>0&&withPhone===children.length&&!isDemo,"Guardian phone numbers",children.length?withPhone+" of "+children.length+" guardians reachable on WhatsApp / SMS / call.":"Needed for one-tap parent alerts.",true)
  +row(stops.length>0&&pinned===stops.length,"Stop coordinates",stops.length?pinned+" of "+stops.length+" stops pinned for GPS geofence arrivals.":"Add stop_lat/stop_lon to the CSV, or pin stops from a live GPS fix.",stops.length>0&&pinned<stops.length)
  +row(qrDone,"QR boarding cards",qrDone?"Generated for this route — print, cut, laminate.":"Generate from the scan card above; camera scanning is live.")
  +row(telemetryDone||!!gpsFix,"GPS / AIS-140 feed",telemetryDone?"Telemetry analysed — distance, speeding, harsh braking and stop arrivals computed.":gpsFix?"Live phone GPS tracking with geofence arrivals.":"Start live GPS, or analyse the school's AIS-140 vendor export above.")
  +row(critDone===crit.length&&crit.length>0,"Pre-trip inspection gate",critDone+" of "+crit.length+" critical checks confirmed for today's bus.")
  +row(packetExported,"Offline sync",packetExported?"Sync packet exported — import it on the office device to merge.":syncQueue.length+" event(s) queued on this device, ready to export as a sync packet.");
}
window.__srOps=function(){renderRouteBar();queueRender();goLiveRender();};
renderRouteBar();queueRender();goLiveRender();
