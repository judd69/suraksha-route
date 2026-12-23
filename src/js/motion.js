/* motion.js — Ticker, GSAP motion system (progressive enhancement) and the live clock.
   Shared-scope module: scripts/build.mjs concatenates src/js/*.js in manifest
   order inside one IIFE, after src/core/*.js. Top-level `var`/`function`
   declarations are therefore visible to later modules. Do not add top-level
   `let`/`const`/`class` here without updating the bundler contract. */
var reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function $(id){return document.getElementById(id);}
function nowTime(){return new Date().toLocaleTimeString("en-IN",{hour12:false});}

/* ticker */
var phrase="Every child accounted for ✦ Every morning ✦ Bus held on mismatch ✦ Three screens, one truth ✦ Inspection gate ✦ No face recognition ✦ Honest ETAs ✦ Published pricing ✦ Built in India 🇮🇳 ✦ ";
$("ticker").textContent=phrase.repeat(4);

/* ============ GSAP motion system (Awwwards skill) ============
   Signature: masked hero line-rise. One scroll system (ScrollTrigger
   reveals + parallax), one ambient system (velocity ticker), magnetic
   micro-interactions. No Lenis — the dispatch desk is a working form,
   so native scroll stays. Everything degrades: no GSAP or reduced
   motion => content simply visible, IO reveal fallback. */
var finePointer=window.matchMedia("(hover:hover) and (pointer:fine)").matches;
var smallScreen=window.matchMedia("(max-width:640px)").matches;
if(window.gsap&&window.ScrollTrigger&&!reduced){
 document.body.classList.add("gsap-on");
 gsap.registerPlugin(ScrollTrigger);
 gsap.defaults({ease:"power3.out"});

 /* split hero headline into masked lines (aria-safe) */
 var h1=document.querySelector("h1");
 h1.setAttribute("aria-label",h1.textContent.replace(/\s+/g," ").trim());
 var lines=[[]];
 Array.prototype.slice.call(h1.childNodes).forEach(function(n){
  if(n.nodeName==="BR")lines.push([]);else lines[lines.length-1].push(n);
 });
 h1.innerHTML="";
 lines.forEach(function(nodes){
  var line=document.createElement("span");line.className="h-line";line.setAttribute("aria-hidden","true");
  var inner=document.createElement("span");inner.className="h-line-inner";
  nodes.forEach(function(n){inner.appendChild(n);});
  line.appendChild(inner);h1.appendChild(line);
 });

 /* hero entrance timeline */
 gsap.timeline({defaults:{ease:"expo.out"}})
  .from(".ticker",{yPercent:-100,duration:.7},0)
  .from("nav",{y:-24,opacity:0,duration:.8},.1)
  .from(".eyebrow",{y:18,opacity:0,duration:.7},.15)
  .from(".h-line-inner",{yPercent:112,rotate:2.5,transformOrigin:"0 100%",duration:1.15,stagger:.1},.25)
  .from(".hero-grid .tagline,.hero-grid .lede,.hero-grid .cta-row,.hero-grid .note",{y:26,opacity:0,duration:.9,stagger:.09},.7)
  .from(".hero-card",{x:smallScreen?0:44,y:smallScreen?26:0,opacity:0,duration:1},.75)
  .from(".hero-img",{clipPath:"inset(12% 4% 12% 4% round 26px)",opacity:.4,duration:1.2,ease:"power3.inOut"},.85)
  .from(".hero-img img",{scale:1.14,duration:1.4},.85)
  .from(".stats .stat",{y:22,opacity:0,duration:.7,stagger:.07},1.05);

 /* hero image parallax on scroll (scaled so no edge gap opens) */
 gsap.fromTo(".hero-img img",{yPercent:-3,scale:1.1},{yPercent:3,scale:1.1,ease:"none",
  scrollTrigger:{trigger:".hero-img",start:"top bottom",end:"bottom top",scrub:1}});

 /* scroll progress bar */
 gsap.to("#scrollProgress",{scaleX:1,ease:"none",
  scrollTrigger:{start:0,end:"max",scrub:.3}});

 /* ambient ticker: constant drift, speeds up with scroll velocity */
 var tickTween=gsap.to("#ticker",{xPercent:-50,ease:"none",duration:26,repeat:-1});
 ScrollTrigger.create({start:0,end:"max",onUpdate:function(self){
  var v=Math.min(4,1+Math.abs(self.getVelocity())/900);
  gsap.to(tickTween,{timeScale:v,duration:.25,overwrite:true,
   onComplete:function(){gsap.to(tickTween,{timeScale:1,duration:1.1});}});
 }});

 /* section reveals — varied by role, once, staggered */
 gsap.utils.toArray(".reveal").forEach(function(el){
  var isHead=el.classList.contains("sec-head");
  var isDesk=el.classList.contains("desk");
  var targets=isHead?el.children:[el];
  gsap.from(targets,{
   y:isDesk?54:38,opacity:0,
   scale:isDesk?.985:1,
   filter:"blur(6px)",
   duration:isDesk?1.05:.9,
   stagger:isHead?.1:0,
   clearProps:"filter,scale",
   scrollTrigger:{trigger:el,start:"top 87%",once:true}
  });
 });

 /* timeline verdicts + layer rows get a slight x-drift for rhythm */
 gsap.utils.toArray(".tl li").forEach(function(li,i){
  gsap.from(li,{x:smallScreen?0:(i%2?18:-18),y:smallScreen?14:0,opacity:0,duration:.65,
   scrollTrigger:{trigger:li,start:"top 92%",once:true}});
 });

 /* magnetic buttons via quickTo (single rAF owner: GSAP ticker) */
 if(finePointer){
  document.querySelectorAll(".magnetic").forEach(function(el){
   var xTo=gsap.quickTo(el,"x",{duration:.45,ease:"power3.out"});
   var yTo=gsap.quickTo(el,"y",{duration:.45,ease:"power3.out"});
   el.addEventListener("pointermove",function(ev){
    var r=el.getBoundingClientRect();
    xTo((ev.clientX-r.left-r.width/2)*.16);
    yTo((ev.clientY-r.top-r.height/2)*.26);
   });
   el.addEventListener("pointerleave",function(){xTo(0);yTo(0);});
  });
 }

 /* desk height changes as manifest/alerts render — keep triggers honest */
 var refreshTimer;
 new ResizeObserver(function(){
  clearTimeout(refreshTimer);
  refreshTimer=setTimeout(function(){ScrollTrigger.refresh();},250);
 }).observe(document.body);
 window.addEventListener("load",function(){ScrollTrigger.refresh();});
}else{
 /* fallback: IO reveal + plain magnetic, content never hidden */
 var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target);}});},{threshold:.1});
 document.querySelectorAll(".reveal").forEach(function(el){io.observe(el);});
 if(finePointer&&!reduced){
  document.querySelectorAll(".magnetic").forEach(function(el){
   el.addEventListener("pointermove",function(ev){var r=el.getBoundingClientRect();el.style.transform="translate("+((ev.clientX-r.left-r.width/2)*.14)+"px,"+((ev.clientY-r.top-r.height/2)*.22)+"px)";});
   el.addEventListener("pointerleave",function(){el.style.transform="";});
  });
 }
}

/* clock */
function tickClock(){$("clock").textContent=nowTime()+" IST";}
tickClock();setInterval(tickClock,1000);
