
(function(){
  var phrases=["أهلًا بيك في بنانا!","جعان؟ أنا جاهز",
    (typeof advActive==="function"&&advActive("BANANA20"))?"خصم BANANA20 مستنيك":"الأقصر كلها في جيبك",
    "الأقصر كلها في جيبك"];
  var pi=0;
  function sparkles(host,n){
    for(var i=0;i<n;i++){var s=document.createElement("span");s.className="sparkle";
      s.style.left=(18+Math.random()*64)+"%";s.style.top=(24+Math.random()*44)+"%";
      s.style.animationDelay=(Math.random()*0.5)+"s";host.appendChild(s);
      (function(el){setTimeout(function(){el.remove()},1900)})(s);}
  }
  function enhance(){
    var greet=document.querySelector("#scr-home.active .greet");
    if(greet&&!greet.dataset.motion){
      greet.dataset.motion=1;
      var old=greet.querySelector("img"); if(old) old.remove();
      var wrap=document.createElement("div");wrap.className="mascot-wrap";
      var charSrc=(new Date().getHours()<12)?"assets/proto-2f1667d0.png":"assets/proto-28fff5c2.png";
      wrap.innerHTML='<button class="mascot-btn" aria-label="ماسكوت بنانا"><img src="'+charSrc+'" alt=""></button>';
      greet.appendChild(wrap);
      wrap.querySelector(".mascot-btn").onclick=function(){
        var btn=this;btn.classList.remove("jump");void btn.offsetWidth;btn.classList.add("jump");
        var b=wrap.querySelector(".mascot-bubble");if(b)b.remove();
        b=document.createElement("div");b.className="mascot-bubble";b.textContent=phrases[pi++%phrases.length];
        wrap.appendChild(b);sparkles(wrap,5);
        setTimeout(function(){if(b.parentNode)b.remove()},2400);
      };
      var scene=document.createElement("div");scene.className="scene-motion rise";
      scene.innerHTML='<span class="sun"></span><span class="scene-cap">كابتن بنانا في الطريق</span>'+
        '<span class="palm" style="inset-inline-start:12%"></span><span class="palm" style="inset-inline-start:82%;height:42px;animation-delay:.7s"></span>'+
        '<img class="float-banana" src="assets/proto-631eff9f.png" alt="" style="top:16px;inset-inline-start:34%">'+
        '<img class="float-banana" src="assets/proto-631eff9f.png" alt="" style="top:34px;inset-inline-start:58%;width:22px;animation-delay:1s">'+
        '<span class="road-band scene-road" aria-hidden="true"></span>'+
        '<img class="rider" src="assets/proto-99a63459.png" alt="كابتن بنانا">'+
        '<span class="nile"></span>';
      greet.after(scene);
    }
    document.querySelectorAll(".promo-banner:not([data-motion])").forEach(function(p){
      p.dataset.motion=1;
      var badge=document.createElement("span");badge.className="pct-badge";
      var offers={BANANA20:"توصيل 0 ج",LUXOR15:"-" + ((typeof advValue==="function")?advValue("LUXOR15",15):15) + " ج"};
      if(!offers[p.dataset.promo]||(typeof advActive==="function"&&!advActive(p.dataset.promo)))return;
      badge.textContent=offers[p.dataset.promo];
      p.appendChild(badge);
    });
    var confirm=document.querySelector("#scr-confirm.active");
    if(confirm&&!confirm.querySelector(".confirm-mascot")){
      var wrap=document.createElement("span");wrap.className="confirm-road-wrap";
      var img=document.createElement("img");img.className="confirm-mascot";
      img.src="assets/proto-c1b5a8dc.png";img.alt="";
      var road=document.createElement("span");road.className="road-band";road.setAttribute("aria-hidden","true");
      wrap.appendChild(img);wrap.appendChild(road);
      var h=confirm.querySelector("h1"); if(h) h.after(wrap);
      sparkles(confirm,12);
    }
  }
  new MutationObserver(enhance).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});
  enhance();
})();
