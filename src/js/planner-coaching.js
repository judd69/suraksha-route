/* planner-coaching.js — Pre-departure risk planner and route-adjusted driver coaching.
   Shared-scope module: scripts/build.mjs concatenates src/js/*.js in manifest
   order inside one IIFE, after src/core/*.js. Top-level `var`/`function`
   declarations are therefore visible to later modules. Do not add top-level
   `let`/`const`/`class` here without updating the bundler contract. */
/* ================= departure planner ================= */
var S={rain:$("sRain"),traffic:$("sTraffic"),driver:$("sDriver"),age:$("sAge"),stops:$("sStops")};
var mitigations={};
function computeRisk(){
 var rain=+S.rain.value,traffic=+S.traffic.value,driver=+S.driver.value,age=+S.age.value,stops=+S.stops.value;
 $("oRain").textContent=bandLabel(rain,["Dry","Light","Moderate","Heavy","Cloudburst"]);
 $("oTraffic").textContent=bandLabel(traffic,["Free-flowing","Light","Moderate","Heavy","Gridlock"]);
 $("oDriver").textContent=driver+(driver===1?" event":" events");
 $("oAge").textContent=age+(age===1?" year":" years");
 $("oStops").textContent=stops+" stops";
 var parts=[
  {name:"Driver history",v:Math.min(driver/20,1)*100,w:.30},
  {name:"Traffic congestion",v:traffic,w:.26},
  {name:"Rainfall",v:rain,w:.22},
  {name:"Vehicle age",v:age/15*100,w:.12},
  {name:"Stop density",v:(stops-2)/18*100,w:.10}
 ];
 var raw=parts.reduce(function(a,p){return a+p.v*p.w;},0);
 var cut=0;
 if(mitigations.early)cut+=8;
 if(mitigations.speedcap)cut+=rain>=40?11:5;
 if(mitigations.swapdriver)cut+=Math.min(driver*1.4,16);
 if(mitigations.split)cut+=stops>=10?10:5;
 if(mitigations.inspect)cut+=age>=8?8:3;
 var score=Math.max(2,Math.round(raw-cut));
 var color=score<30?"var(--teal)":score<55?"var(--marigold)":score<75?"var(--orange)":"var(--coral)";
 var band=score<30?"GO — standard protocol":score<55?"GO — watch closely":score<75?"MITIGATE before departure":"HOLD — do not roll as planned";
 var num=$("riskNum");num.textContent=score;num.style.color=color;
 $("riskBand").textContent=band+" · risk / 100"+(cut?" (was "+Math.round(raw)+" before mitigations)":"");
 var meter=$("riskMeter");meter.style.width=score+"%";meter.style.background=color;

 var base=Math.max(5,+$("baseTravel").value||48);
 var mid=Math.round(base*(1+traffic/100*.55+rain/100*.3)+(stops-9)*1.5);
 if(mitigations.speedcap)mid+=4;
 if(mitigations.split)mid=Math.round(mid*.82);
 var spread=Math.max(2,Math.round(mid*(0.06+score/100*0.22)));
 $("etaRange").textContent=(mid-spread)+"–"+(mid+spread)+" min";
 var bell=($("bellTime").value||"08:00").split(":");
 var bellMins=(+bell[0])*60+(+bell[1]||0);
 var buffer=spread+5+(mitigations.early?12:0);
 $("departBy").textContent=fmtMins(bellMins-mid-buffer);

 var top=parts.slice().sort(function(a,b){return b.v*b.w-a.v*a.w;})[0];
 var acts=[];
 if(score>=75)acts.push("<b>Hold departure</b> until mitigations bring this under 75 — the score is a gate, not a decoration.");
 if(driver>=8&&!mitigations.swapdriver)acts.push("<b>Swap or accompany the driver</b> — "+driver+" risk events in 30 days is a pattern, not bad luck.");
 if(rain>=60&&!mitigations.speedcap)acts.push("<b>Monsoon protocol:</b> apply the speed cap and pre-check underpass stops for waterlogging.");
 if(traffic>=65&&!mitigations.early)acts.push("<b>Depart 12 minutes early</b> and publish the widened ETA range to parents now, not mid-route.");
 if(age>=10&&!mitigations.inspect)acts.push("<b>Fitness check flagged</b> — a "+age+"-year-old bus on this route needs inspection before it rolls.");
 if(stops>=14&&!mitigations.split)acts.push("<b>Split the route</b> — "+stops+" stops means long exposure and more reconciliation points to fail.");
 acts.push("<b>Top factor today: "+top.name.toLowerCase()+"</b> ("+Math.round(top.v*top.w)+" of "+Math.round(raw)+" raw points). Fix that first.");
 if(acts.length<3)acts.push("<b>Standard protocol</b> — reconciliation at every stop, ETA range shared with parents before departure.");
 $("actionList").innerHTML=acts.slice(0,4).map(function(a){return "<li>"+a+"</li>";}).join("");
}
Object.keys(S).forEach(function(k){S[k].addEventListener("input",computeRisk);});
$("bellTime").addEventListener("input",computeRisk);
$("baseTravel").addEventListener("input",computeRisk);
document.querySelectorAll("#mitigations .chip").forEach(function(btn){
 btn.addEventListener("click",function(){
  var on=btn.getAttribute("aria-pressed")!=="true";
  btn.setAttribute("aria-pressed",on?"true":"false");
  mitigations[btn.getAttribute("data-mit")]=on;
  computeRisk();
 });
});
computeRisk();

/* ================= driver coaching ================= */
var D={trips:$("dTrips"),speed:$("dSpeed"),brake:$("dBrake"),stops:$("dStops"),late:$("dLate"),route:$("dRoute")};
function computeDriver(){
 var trips=Math.max(1,+$("dTrips").value||1),diff=+$("dRoute").value||1;
 var per=function(n){return (Math.max(0,+n||0)/trips*100)/diff;};
 var speed=per($("dSpeed").value),brake=per($("dBrake").value),stops=per($("dStops").value),late=per($("dLate").value);
 var penalty=speed*1.5+brake*1.1+stops*2.4+late*.7;
 var score=Math.max(5,Math.min(99,Math.round(100-penalty)));
 var color=score>=85?"var(--teal)":score>=68?"var(--marigold)":"var(--coral)";
 var band=score>=85?"EXEMPLARY — recognise publicly":score>=68?"COACH — accompanied run + re-score in 14 days":"INTERVENE NOW — route audit + driver review";
 var num=$("driverScore");num.textContent=score;num.style.color=color;
 $("driverBand").textContent=band;
 var meter=$("driverMeter");meter.style.width=score+"%";meter.style.background=color;
 var plan=[];
 if(stops>4)plan.push("<b>Unauthorised stops are the red flag</b> ("+stops.toFixed(1)+" per 100 trips, route-adjusted). Audit where and why before next week — this is a safeguarding issue, not a punctuality one.");
 if(speed>10)plan.push("<b>Speeding pattern</b> ("+speed.toFixed(1)+" per 100 trips). Fit/verify the speed governor, share the event map with the driver, re-score in 14 days.");
 if(brake>14)plan.push("<b>Harsh braking</b> ("+brake.toFixed(1)+" per 100 trips). Check whether events cluster at one junction — that may be road design, not the driver.");
 if(late>12)plan.push("<b>Chronic lateness</b> ("+late.toFixed(1)+" per 100 trips) usually means the schedule is fiction. Fix the departure time before blaming the driver.");
 if(score>=85)plan.push("<b>Keep this driver.</b> Public recognition, first pick of routes, and pair them as buddy on accompanied runs for drivers being coached.");
 if(!plan.length)plan.push("<b>No dominant pattern.</b> Continue monthly scoring; coach on the single highest event type at the next review.");
 plan.push("<b>Fairness note:</b> score is normalised per 100 trips and adjusted for route difficulty, so hard routes don't manufacture bad drivers.");
 $("driverPlan").innerHTML=plan.slice(0,4).map(function(a){return "<li>"+a+"</li>";}).join("");
}
Object.keys(D).forEach(function(k){D[k].addEventListener("input",computeDriver);D[k].addEventListener("change",computeDriver);});
var PRESETS={exemplary:[44,1,3,0,2],coach:[44,6,9,1,4],intervene:[40,14,16,5,7]};
document.querySelectorAll(".preset").forEach(function(btn){
 btn.addEventListener("click",function(){
  var p=PRESETS[btn.getAttribute("data-preset")];if(!p)return;
  $("dTrips").value=p[0];$("dSpeed").value=p[1];$("dBrake").value=p[2];$("dStops").value=p[3];$("dLate").value=p[4];
  computeDriver();
 });
});
computeDriver();
