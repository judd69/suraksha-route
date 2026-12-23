/* pricing-pitch.js — Published-pricing calculator.
   (Filename kept from the original module split; the copyable-pitch control
   was removed from the page — internal pitch copy does not belong in the
   public webapp.)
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
