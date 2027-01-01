
(function(){
  "use strict";
  var KEY="banana-install-dismissed-customer", SNOOZE=14*24*3600*1000;
  var ua=navigator.userAgent||"";
  var standalone=(window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone===true;
  var inApp=/BANANA(Customer|Merchant|Captain|Admin)\//.test(ua)||/; wv\)/.test(ua);
  var dismissed=0; try{dismissed=+localStorage.getItem(KEY)||0}catch(e){}
  var bar=null, deferred=null;
  function build(html){
    bar=document.createElement("div");bar.className="banana-install";bar.setAttribute("role","region");bar.setAttribute("aria-label","تثبيت تطبيق بنانا");
    bar.innerHTML=html;document.body.appendChild(bar);
    bar.querySelector(".bi-x").addEventListener("click",function(){hide();try{localStorage.setItem(KEY,String(Date.now()))}catch(e){}});
    return bar;
  }
  function hide(){if(bar)bar.classList.remove("show")}
  function show(){if(bar&&!standalone)setTimeout(function(){bar.classList.add("show")},600)}
  var head='<img src="assets/icon-192.png?v=master28" alt=""><div class="bi-tx"><b>ثبّت تطبيق بنانا</b><span>';
  var tail='</span></div>';
  var x='<button class="bi-x" aria-label="إغلاق">&times;</button>';
  if(!standalone&&!inApp&&Date.now()-dismissed>SNOOZE){
    window.addEventListener("beforeinstallprompt",function(e){
      e.preventDefault();deferred=e;
      if(!bar){build(head+"ثبّته على جهازك وافتحه من أيقونته على طول — من غير متجر تطبيقات."+tail+'<button class="bi-go">تثبيت</button>'+x);
        bar.querySelector(".bi-go").addEventListener("click",function(){
          if(!deferred)return;var p=deferred;deferred=null;p.prompt();
          if(p.userChoice)p.userChoice.then(function(c){hide();try{localStorage.setItem(KEY,String(Date.now()))}catch(e){}});
        });}
      show();
    });
    var iOS=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
    var safari=iOS&&/Safari/.test(ua)&&!/CriOS|FxiOS|EdgiOS/.test(ua);
    if(safari){build(head+"عشان يبقى أيقونة على جهازك: دوس زر المشاركة تحت، واختار «إضافة إلى الشاشة الرئيسية»."+tail+x);show();}
  }
  window.addEventListener("appinstalled",function(){hide();standalone=true;try{localStorage.setItem(KEY,String(Date.now()))}catch(e){}});
  // A deploy swaps the SW under a long-open session (skipWaiting+claim); the
  // shell on screen is then stale with no signal. Offer a one-tap refresh —
  // only when this page was already controlled, never on first install.
  if(navigator.serviceWorker&&navigator.serviceWorker.controller){
    var offered=false;
    navigator.serviceWorker.addEventListener("controllerchange",function(){
      if(offered)return;offered=true;
      var b=build(head.replace("ثبّت تطبيق بنانا","في تحديث جديد لبنانا")+"حدّث الصفحة عشان توصلك آخر نسخة."+tail+'<button class="bi-go">حدّث</button>'+x);
      b.querySelector(".bi-go").addEventListener("click",function(){location.reload()});
      b.classList.add("show");
    });
  }
})();
