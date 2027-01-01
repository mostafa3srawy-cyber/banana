
/* ===== boot watchdog v2: NEVER blank, NEVER false-alarm =====
   Plain ES5, runs before the app scripts.
   v1 bug: it judged failure 3.4s after IT parsed — on a slow network the
   800KB HTML was still streaming, go() did not exist yet, so it showed the
   error screen, and never removed it even after the app booted behind it.
   v2: no verdict while the document is still loading; periodic re-checks;
   the fallback auto-removes the moment a real screen has content; and if
   boot truly fails it prints the captured error so a screenshot diagnoses it. */
(function(){
  window.__bnBootErrors=[];
  window.addEventListener("error",function(e){try{
    var m=String(e.message||e.type||"error");
    if(e.filename)m+=" @"+String(e.filename).split("/").pop()+":"+(e.lineno||"?");
    window.__bnBootErrors.push(m)}catch(_){}});
  var started=Date.now(), domReadyAt=0, tries=0, done=false;
  if(document.readyState!=="loading")domReadyAt=started;
  else document.addEventListener("DOMContentLoaded",function(){domReadyAt=Date.now()});
  function phone(){return document.getElementById("phone")}
  function fixSize(){var p=phone();if(!p)return;
    if(p.offsetHeight<100){p.style.height=(window.innerHeight||document.documentElement.clientHeight||640)+"px";p.style.width="100%";}}
  function activeScreen(){return document.querySelector(".screen.active")}
  function hasContent(a){return !!(a&&a.id!=="scr-splash"&&(a.children.length>0||(a.textContent||"").replace(/\s/g,"").length>0))}
  function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;")}
  function fallback(){
    var p=phone();if(!p)return;
    var old=document.getElementById("bnBootFallback");if(old)old.parentNode.removeChild(old);
    var errs=window.__bnBootErrors.slice(0,3).map(esc).join("<br>");
    var d=document.createElement("div");d.id="bnBootFallback";
    d.setAttribute("style","position:absolute;inset:0;z-index:500;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:#FFF6DE;color:#5C2E0E;font-family:sans-serif;text-align:center;padding:24px");
    d.innerHTML='<div style="font-size:30px;font-weight:900">بنانا</div>'
      +'<p style="margin:0;font-size:15px;line-height:1.9">حصلت مشكلة في التحميل.<br>اتأكد من الاتصال وجرّب تاني.</p>'
      +(errs?'<p dir="ltr" style="margin:0;font-size:11px;line-height:1.6;color:#8A5A2B;max-width:100%;word-break:break-word">'+errs+'</p>':"")
      +'<button onclick="location.reload()" style="background:#FFC400;color:#5C2E0E;border:0;border-radius:14px;padding:14px 34px;font-size:16px;font-weight:800;cursor:pointer">إعادة التحميل</button>';
    p.appendChild(d);
  }
  function recovered(){
    var fb=document.getElementById("bnBootFallback");
    if(fb&&fb.parentNode)fb.parentNode.removeChild(fb);
    done=true;
  }
  function check(){
    if(done)return;
    fixSize();
    var a=activeScreen();
    if(hasContent(a)){recovered();return}
    var dest=window.__bnBootDest||"home";
    var loading=document.readyState==="loading";
    /* splash overstayed but app code exists: force-dismiss */
    if(a&&a.id==="scr-splash"&&typeof window.go==="function"&&domReadyAt&&Date.now()-domReadyAt>3000){
      try{window.go(dest)}catch(e){window.__bnBootErrors.push("go: "+(e&&e.message||e))}
      if(hasContent(activeScreen())){recovered();return}
    }
    /* still streaming/parsing: NOT a failure, keep waiting */
    if(loading||!domReadyAt){schedule();return}
    /* grace period after DOM ready for splash timer + first render */
    if(Date.now()-domReadyAt<3000){schedule();return}
    /* DOM ready, grace over, still nothing: try to navigate once per check */
    if(typeof window.go==="function"){
      try{window.go(dest)}catch(e){window.__bnBootErrors.push("go: "+(e&&e.message||e))}
      if(hasContent(activeScreen())){recovered();return}
    }else if(!window.__bnBootErrors.length){
      window.__bnBootErrors.push("app scripts did not load (go undefined, readyState="+document.readyState+")");
    }
    tries++;
    if(tries>=3){fallback()}
    schedule(); /* keep checking: fallback auto-removes if app recovers */
  }
  function schedule(){if(!done&&Date.now()-started<60000)setTimeout(check,1500)}
  window.__bnBootCheck=check;
  setTimeout(fixSize,60);
  setTimeout(check,1500);
  /* make sure a fixed service worker reaches this device promptly */
  try{if("serviceWorker" in navigator&&navigator.serviceWorker.getRegistration){
    navigator.serviceWorker.getRegistration("./").then(function(r){if(r&&r.update)r.update()}).catch(function(){});
  }}catch(_){}
})();
