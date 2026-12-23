/* calibration-privacy.js — ETA calibration checker, privacy-exposure audit and benchmark export.
   Shared-scope module: scripts/build.mjs concatenates src/js/*.js in manifest
   order inside one IIFE, after src/core/*.js. Top-level `var`/`function`
   declarations are therefore visible to later modules. Do not add top-level
   `let`/`const`/`class` here without updating the bundler contract. */
/* ================= ETA calibration ================= */
$("calSample").addEventListener("click",function(){
 $("calText").value="52,58\n50,47\n55,63\n48,51\n54,49\n51,60\n49,52\n56,55\n53,66\n50,48\n52,57\n47,50";
 $("calRun").click();
});
$("calRun").addEventListener("click",function(){
 var band=Math.max(1,+$("calBand").value||6),pairs=[];
 $("calText").value.split(/\r?\n/).forEach(function(l){
  var p=l.split(/[ ,;\t]+/).filter(Boolean).map(Number);
  if(p.length>=2&&isFinite(p[0])&&isFinite(p[1])&&p[0]>0&&p[1]>0)pairs.push(p);
 });
 var out=$("calOut");
 if(pairs.length<3){out.innerHTML='<p style="color:var(--coral);font-weight:700">Add at least 3 runs (predicted, actual) to judge calibration.</p>';return;}
 var errs=pairs.map(function(p){return p[1]-p[0];});
 var mae=errs.reduce(function(a,e){return a+Math.abs(e);},0)/errs.length;
 var bias=errs.reduce(function(a,e){return a+e;},0)/errs.length;
 var inside=errs.filter(function(e){return Math.abs(e)<=band;}).length;
 var cov=Math.round(inside/pairs.length*100);
 var verdict=cov>=75?"<b style='color:var(--teal)'>Honest band.</b> At least 3 of 4 runs land inside the promised range."
  :cov>=55?"<b style='color:var(--amber)'>Overconfident.</b> The band is too narrow for real traffic — widen it or improve the model."
  :"<b style='color:var(--coral)'>Fiction.</b> Most runs miss the promised band. Parents are planning around a number that is usually wrong.";
 var biasLine=Math.abs(bias)<1.5?"Predictions are roughly unbiased."
  :bias>0?"Systematically <b>optimistic by "+bias.toFixed(1)+" min</b> — buses arrive later than promised. Shift predictions later."
  :"Systematically <b>pessimistic by "+Math.abs(bias).toFixed(1)+" min</b> — children wait at stops longer than needed.";
 out.innerHTML='<div class="kv"><div><div class="v">'+cov+'%</div><div class="k">Runs inside ±'+band+' min band ('+inside+'/'+pairs.length+')</div></div>'
  +'<div><div class="v">'+mae.toFixed(1)+' min</div><div class="k">Mean absolute error</div></div></div>'
  +'<p style="color:var(--dim)">'+verdict+' '+biasLine+'</p>';
});

/* ================= privacy audit ================= */
function renderPrivacy(){
 var on=Array.prototype.slice.call(document.querySelectorAll("#privacyAudit .chip[aria-pressed='true']"));
 var out=$("privacyOut");
 if(!on.length){out.innerHTML='<p style="color:var(--teal);font-weight:750">Minimal-data posture: manifest state only. That is the SurakshaRoute default.</p>';return;}
 out.innerHTML='<p style="color:var(--dim)"><b style="color:var(--ink)">'+on.length+' data exposure'+(on.length>1?"s":"")+' selected:</b></p><ul class="actions">'
  +on.map(function(b){return "<li>"+esc(b.getAttribute("data-risk"))+" — ask: who can access it, how long is it kept, and what safety decision actually needs it?</li>";}).join("")+"</ul>";
}
document.querySelectorAll("#privacyAudit .chip").forEach(function(btn){
 btn.addEventListener("click",function(){
  btn.setAttribute("aria-pressed",btn.getAttribute("aria-pressed")==="true"?"false":"true");
  renderPrivacy();
 });
});
renderPrivacy();

/* ================= benchmark export ================= */
$("benchBtn").addEventListener("click",function(){
 var c=counts(),stops=stopsInOrder();
 var rec={
  schema:"suraksharoute-benchmark/v1",
  generated_at:new Date().toISOString(),
  contains_personal_data:false,
  route:{stops:stops.length,manifest_children:c.total},
  reconciliation:{boarded:c.boarded,absent_or_leave:c.accounted,unaccounted:c.pending,
   reconciled_rate:c.total?Math.round((c.total-c.pending)/c.total*100)/100:null},
  events:{log_entries:logEntries.length,
   holds:logEntries.filter(function(e){return /HELD/.test(e.title);}).length,
   gate_cleared:logEntries.some(function(e){return /GATE CLEARED/.test(e.title);})},
  note:"Aggregate counts only. No names, guardian details, phone numbers or locations are included by design."
 };
 var blob=new Blob([JSON.stringify(rec,null,2)],{type:"application/json"});
 var a=document.createElement("a");a.href=URL.createObjectURL(blob);
 a.download="suraksharoute-benchmark-record.json";
 document.body.appendChild(a);a.click();document.body.removeChild(a);
 setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
 $("benchMsg").textContent="Benchmark record downloaded — open it and verify: counts only, zero personal data.";
});
