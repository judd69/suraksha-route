/* pricing-pitch.js — Published-pricing calculator and the copyable pitch.
   Shared-scope module: scripts/build.mjs concatenates src/js/*.js in manifest
   order inside one IIFE, after src/core/*.js. Top-level `var`/`function`
   declarations are therefore visible to later modules. Do not add top-level
   `let`/`const`/`class` here without updating the bundler contract. */
/* pricing calculator */
function calcRender(){
 var buses=+$("sBuses").value,price=pricingFor(buses),rate=price.rate;
 $("oBuses").textContent=buses+(buses===1?" bus":" buses");
 $("calcMonthly").textContent=inr(buses*rate);
 $("calcYearly").textContent=inr(buses*rate*12);
 $("calcNote").textContent=buses+" buses × "+inr(rate)+"/bus/month"+(buses>=40?" (district tier applied)":" · tier drops to ₹199/bus at 40+ buses")+". Parents pay ₹0 at every tier.";
}
$("sBuses").addEventListener("input",calcRender);
calcRender();

/* pitch */
$("copyPitchBtn").addEventListener("click",function(){
 copyText("SurakshaRoute — Every child accounted for. Every morning. India's school buses already have GPS; what they don't have is verification. We reconcile expected-vs-boarded at every stop and hold the bus on mismatch, alert parents on WhatsApp in one tap, score route risk before departure and coach drivers from GPS events. Zero new hardware, no child face recognition. 🇮🇳",this);
 $("copyMsg").textContent="Pitch copied ✓";
});
