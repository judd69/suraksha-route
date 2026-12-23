/* command-centre.js — Three role screens, SOS drill, trip replay, inspection gate, scan simulator, sweep and handover.
   Shared-scope module: scripts/build.mjs concatenates src/js/*.js in manifest
   order inside one IIFE, after src/core/*.js. Top-level `var`/`function`
   declarations are therefore visible to later modules. Do not add top-level
   `let`/`const`/`class` here without updating the bundler contract. */
/* ================= command centre ================= */
document.querySelectorAll(".role-tab").forEach(function(tab){
 tab.addEventListener("click",function(){
  document.querySelectorAll(".role-tab").forEach(function(t){t.setAttribute("aria-selected","false");});
  tab.setAttribute("aria-selected","true");
  document.querySelectorAll(".role-pane").forEach(function(p){
   p.classList.toggle("show",p.getAttribute("data-pane")===tab.getAttribute("data-role"));
  });
 });
});
function routeCounts(r){
 var b=0,a=0,p=0;(r.children||[]).forEach(function(k){if(k.status==="boarded")b++;else if(k.status==="pending")p++;else a++;});
 return{boarded:b,accounted:a,pending:p,total:(r.children||[]).length};
}
function syncCommand(){
 var c=counts(),stops=stopsInOrder();
 var fr=$("fleetRows");if(!fr)return;
 $("fleetClock").textContent=nowTime()+" IST";
 fr.innerHTML=routes.map(function(r,i){
  var rc=routeCounts(r),pill,summary;
  if(!rc.total){pill='<span class="pill dim">Awaiting manifest</span>';summary="Import a manifest to activate this route";}
  else if(i===activeRoute&&heldSince){pill='<span class="pill bad">⛔ Held</span>';summary="Mismatch at "+esc(heldStop||"")+" — departure blocked";}
  else if(rc.pending===0){pill='<span class="pill ok">Cleared</span>';summary=rc.boarded+" aboard · "+rc.accounted+" absent/leave";}
  else{pill='<span class="pill warn">Boarding</span>';summary=rc.pending+" unaccounted · gate armed";}
  var stopsTxt=rc.total?(function(){var seen=[];r.children.forEach(function(k){if(seen.indexOf(k.stop)<0)seen.push(k.stop);});return seen.map(function(x){return x.split(" ")[0];}).join(" → ")+" → School";})():summary;
  return '<button type="button" class="fleet-row'+(i===activeRoute?" active":"")+'" data-route="'+i+'" aria-label="Open '+esc(r.name)+' in the dispatch desk">'
   +'<span class="bus">'+esc(r.name.split("·")[0].trim())+'</span><span class="route">'+esc(stopsTxt)+(rc.total?" · "+esc(summary):"")+'</span>'+pill
   +'<span class="frac">'+(rc.total?(rc.total-rc.pending)+"/"+rc.total:"—")+"</span></button>";
 }).join("");
 fr.querySelectorAll(".fleet-row").forEach(function(row){
  row.addEventListener("click",function(){switchRoute(+row.getAttribute("data-route"),true);});
 });
 var first=children[0];
 if(first){
  $("parentChild").textContent=first.name;
  $("parentSub").textContent=($("routeInput").value||"Route B")+" · "+first.stop+" stop";
  if(first.status==="boarded"){$("parentBoarding").textContent="✓ Boarded — on the bus";$("parentBoardingSub").textContent="Confirmed by the attendant at "+first.stop+". Next update: school gate arrival.";$("parentEta").textContent="En route to school";}
  else if(first.status==="absent"||first.status==="leave"){$("parentBoarding").textContent=first.status==="leave"?"Marked on leave today":"Marked absent at the stop";$("parentBoardingSub").textContent="If this is wrong, reply on WhatsApp — the bus is held until it's resolved.";$("parentEta").textContent="Bus held for confirmation";}
  else{$("parentBoarding").textContent="Waiting to board";$("parentBoardingSub").textContent="You'll get this the second the attendant confirms boarding at the door.";$("parentEta").textContent="Bus in about 8–12 min";}
 }
 var nextStop=stops.filter(function(s){return s.kids.some(function(k){return k.status==="pending";});})[0];
 if(nextStop){
  var pend=nextStop.kids.filter(function(k){return k.status==="pending";}).length;
  $("attNext").textContent=nextStop.name;
  $("attNextSub").textContent=pend+" of "+nextStop.kids.length+" still to account for here";
  $("attGate").textContent="Gate armed — "+pend+" unaccounted at this stop";
 }else if(c.total){
  $("attNext").textContent="School gate";
  $("attNextSub").textContent=c.boarded+" children aboard · manifest reconciled";
  $("attGate").textContent="✓ All stops reconciled — cleared to school";
 }
}
window.__srSync=syncCommand;
syncCommand();

/* SOS drill */
$("sosBtn").addEventListener("click",function(){
 var c=counts(),stops=stopsInOrder();
 var here=stops.filter(function(s){return s.kids.some(function(k){return k.status==="pending";});})[0];
 var packet="SOS INCIDENT PACKET — DRILL\n"+($("schoolInput").value||"School")+" · "+($("routeInput").value||"Route B")+"\nTime: "+nowTime()+" IST · Attendant: "+($("attendantInput").value||"Attendant")
  +"\nLocation: "+(here?here.name:"en route to school gate")+(gpsFix?" · GPS "+gpsFix.lat.toFixed(5)+", "+gpsFix.lon.toFixed(5)+" (±"+Math.round(gpsFix.acc)+" m)":" · no GPS fix yet — start Live GPS in Field Operations")
  +"\nChildren aboard: "+c.boarded+" · Absent/leave: "+c.accounted+" · Unaccounted: "+c.pending
  +"\nEscalation: 1) School transport in-charge  2) Principal's office  3) Guardians on this route (WhatsApp broadcast)"
  +"\nInstruction: bus stays stopped, doors closed, attendant stays with children until office confirms.";
 $("sosOut").innerHTML='<div class="packet">'+esc(packet)+'</div><div class="cta-row"><button class="btn btn-coral" id="sosCopy" type="button">Copy incident packet</button></div>';
 addLog("bad","SOS drill triggered","incident packet generated · "+c.boarded+" children aboard");
 $("sosCopy").addEventListener("click",function(){copyText(packet,this);});
 $("sosOut").scrollIntoView({behavior:reduced?"auto":"smooth",block:"nearest"});
});

/* trip replay */
var simPath=$("simPath"),simDone=$("simDone"),simBus=$("simBus"),simLen=simPath.getTotalLength(),simDelayOn=false,simPlaying=false,simRaf=null,simLast=0;
simDone.style.strokeDasharray=simLen;
var SIM_STOPS=[{at:0,name:"Powai Plaza",clock:"06:42",ev:"Departed Powai Plaza · 4/4 accounted · gate cleared"},
 {at:.38,name:"Sakinaka Junction",clock:"06:55",ev:"Geofence entered Sakinaka · approaching alerts sent to 4 guardians"},
 {at:.72,name:"Marol Naka",clock:"07:08",ev:"Marol Naka reconciled · speed cap 40 km/h respected all trip"},
 {at:1,name:"School gate",clock:"07:23",ev:"Arrived school gate · final gate check · back-seat sweep due"}];
var simShown={};
function simRender(pct){
 var t=Math.max(0,Math.min(100,pct))/100;
 var p=simPath.getPointAtLength(t*simLen);
 simBus.setAttribute("transform","translate("+p.x+","+p.y+")");
 simDone.style.strokeDashoffset=simLen*(1-t);
 var mins=402+t*41+(simDelayOn?9*t:0);
 var hh=Math.floor(mins/60),mm=Math.floor(mins%60);
 $("simClock").textContent=(hh<10?"0":"")+hh+":"+(mm<10?"0":"")+mm;
 var moving=t>0.01&&t<0.99;
 var nearStop=SIM_STOPS.some(function(s){return Math.abs(t-s.at)<0.035;});
 $("simSpeed").textContent=!moving||nearStop?"0 km/h":(simDelayOn?24+Math.round(8*Math.sin(t*22)):31+Math.round(6*Math.sin(t*22)))+" km/h";
 var next=SIM_STOPS.filter(function(s){return s.at>t+0.001;})[0]||SIM_STOPS[3];
 $("simNext").textContent=t>=0.999?"Arrived":next.name;
 $("simEta").textContent=simDelayOn?"07:29–07:37":"07:20–07:26";
 SIM_STOPS.forEach(function(s,i){
  if(t>=s.at-0.001&&!simShown[i]){
   simShown[i]=true;
   var d=document.createElement("div");
   d.innerHTML="<time>"+s.clock+(simDelayOn&&i>0?" +9 min delay":"")+"</time>"+esc(s.ev);
   $("simEvents").prepend(d);
  }
  if(t<s.at-0.05&&simShown[i]){simShown[i]=false;$("simEvents").innerHTML="";SIM_STOPS.forEach(function(s2,j){if(t>=s2.at-0.001){simShown[j]=true;var d2=document.createElement("div");d2.innerHTML="<time>"+s2.clock+"</time>"+esc(s2.ev);$("simEvents").prepend(d2);}else simShown[j]=false;});}
 });
}
$("simScrub").addEventListener("input",function(){simRender(+this.value);});
$("simDelay").addEventListener("click",function(){
 simDelayOn=!simDelayOn;this.setAttribute("aria-pressed",simDelayOn?"true":"false");
 this.textContent=simDelayOn?"Delay injected: +9 min (tap to clear)":"Inject 9-min delay";
 if(simDelayOn){var d=document.createElement("div");d.innerHTML="<time>DELAY</time>Traffic incident ahead · ETA range widened · guardians on remaining stops notified before they ask";$("simEvents").prepend(d);}
 simRender(+$("simScrub").value);
});
function simStep(ts){
 if(!simPlaying)return;
 if(!simLast)simLast=ts;
 var v=+$("simScrub").value+(ts-simLast)/90;simLast=ts;
 if(v>=100){v=100;simPlaying=false;$("simPlay").textContent="↺ Replay again";$("simPlay").setAttribute("aria-pressed","false");}
 $("simScrub").value=v;simRender(v);
 if(simPlaying)simRaf=requestAnimationFrame(simStep);
}
$("simPlay").addEventListener("click",function(){
 if(simPlaying){simPlaying=false;cancelAnimationFrame(simRaf);this.textContent="▶ Play replay";this.setAttribute("aria-pressed","false");return;}
 if(+$("simScrub").value>=100){$("simScrub").value=0;simShown={};$("simEvents").innerHTML="";}
 simPlaying=true;simLast=0;this.textContent="⏸ Pause";this.setAttribute("aria-pressed","true");
 simRaf=requestAnimationFrame(simStep);
});
simRender(0);

/* inspection gate */
function inspectRender(){
 var items=Array.prototype.slice.call(document.querySelectorAll(".inspect-item"));
 var critOpen=items.filter(function(i){return i.getAttribute("data-crit")&&i.getAttribute("aria-pressed")!=="true";}).length;
 var done=items.filter(function(i){return i.getAttribute("aria-pressed")==="true";}).length;
 var v=$("inspectVerdict");
 if(critOpen>0){v.className="gate-verdict";v.textContent="⛔ Not roadworthy yet — "+critOpen+" critical check"+(critOpen>1?"s":"")+" open ("+done+"/8 done). This bus does not roll.";}
 else if(done<8){v.className="gate-verdict go";v.textContent="✓ Critical checks clear — bus may roll. "+(8-done)+" non-critical item"+(8-done>1?"s":"")+" still open; log them for tonight's maintenance.";}
 else{v.className="gate-verdict go";v.textContent="✓ 8/8 — roadworthy, attendant aboard, GPS + SOS tested. Cleared to depart.";}
}
document.querySelectorAll(".inspect-item").forEach(function(btn){
 btn.addEventListener("click",function(){
  btn.setAttribute("aria-pressed",btn.getAttribute("aria-pressed")==="true"?"false":"true");
  inspectRender();
 });
});
inspectRender();

/* scan simulator */
$("scanBtn").addEventListener("click",function(){
 var code=$("scanInput").value.trim().toUpperCase(),out=$("scanOut");
 var m=code.match(/^SR-0*(\d+)$/);
 if(!m){out.innerHTML="<b>Unreadable code.</b> Expected format SR-001 — or scan the child's QR card with the camera.";return;}
 var idx=+m[1]-1,kid=children[idx];
 if(!kid){
  out.innerHTML="<b style='color:#ff8a6b'>⛔ WRONG-BUS ALERT — "+esc(code)+" is not on this manifest.</b> Child does not board until the office confirms which route they belong to. Alert generated for both schools' desks.";
  addLog("bad","Wrong-bus scan blocked",code+" not on manifest");
  return;
 }
 if(kid.status==="boarded"){out.innerHTML="<b>Duplicate scan — "+esc(kid.name)+" is already boarded.</b> Counted once. Double-taps never double-count a child.";return;}
 kid.status="boarded";
 out.innerHTML="<b>✓ "+esc(kid.name)+" boarded</b> at "+esc(kid.stop)+" · "+nowTime()+" · guardian confirmation queued on WhatsApp.";
 addLog("ok","Scan boarding confirmed",kid.name+" · "+kid.stop+" · "+code);
 if(heldSince&&!children.some(function(x){return x.stop===heldStop&&x.status==="pending";})){
  heldSince=null;heldStop=null;$("heldBox").classList.remove("show");
  showCleared("✓ Hold released by scan — "+kid.stop+" reconciled. Bus may depart this stop.");
 }
 render();
});
$("scanInput").addEventListener("keydown",function(e){if(e.key==="Enter")$("scanBtn").click();});

/* back-seat sweep + handover */
var sweepStep=0;
document.querySelectorAll(".sweep-btn").forEach(function(btn){
 btn.addEventListener("click",function(){
  var zone=+btn.getAttribute("data-zone"),out=$("sweepOut");
  if(zone!==sweepStep){
   out.innerHTML="<b style='color:#ff8a6b'>Out of order.</b> The sweep walks front → middle → last row, so no zone is skipped. Next: "+["Front rows","Middle rows","Last row"][sweepStep]+".";
   return;
  }
  btn.classList.add("done");btn.textContent="✓ "+btn.textContent.replace("✓ ","");
  sweepStep++;
  if(sweepStep>=3){
   out.innerHTML="<b style='color:#8fe6c4'>✓ Sweep complete — bus empty, trip closed.</b> Logged with time and attendant name. No child left behind, proven not assumed.";
   addLog("ok","Back-seat sweep complete","trip closed · bus verified empty");
  }else out.textContent="Zone clear. Continue to "+["Front rows","Middle rows","Last row"][sweepStep]+".";
 });
});
$("sweepReset").addEventListener("click",function(){
 sweepStep=0;
 document.querySelectorAll(".sweep-btn").forEach(function(b,i){b.classList.remove("done");b.textContent=["Front rows","Middle rows","Last row"][i];});
 $("sweepOut").textContent="Trip cannot close until the sweep is complete.";
});
$("handoverBtn").addEventListener("click",function(){
 var stops=stopsInOrder(),c=counts();
 var pack="SUBSTITUTE-DRIVER HANDOVER PACK\n"+($("schoolInput").value||"School")+" · "+($("routeInput").value||"Route B")+" · "+new Date().toLocaleDateString("en-IN")
  +"\nManifest: "+c.total+" children · speed cap 40 km/h · attendant: "+($("attendantInput").value||"Attendant")
  +"\nStops in order:\n"+stops.map(function(s,i){return " "+(i+1)+". "+s.name+" — "+s.kids.length+" expected ("+s.kids.map(function(k){return k.name.split(" ")[0];}).join(", ")+")";}).join("\n")
  +"\nGate rules: never depart a stop with an unaccounted child · recount by name at the door · SOS = stop, doors closed, call office"
  +"\nHazards: "+(isDemo?"Sakinaka junction congestion 06:50–07:10 · Marol underpass waterlogging in heavy rain (demo route notes)":"confirm with the transport in-charge before departure and note them here")
  +"\nEnd of trip: front→middle→last-row sweep before closing.";
 $("handoverOut").innerHTML='<div class="packet">'+esc(pack)+'</div><div class="cta-row"><button class="btn btn-solid" id="handoverCopy" type="button">Copy handover pack</button></div>';
 $("handoverCopy").addEventListener("click",function(){copyText(pack,this);});
});
