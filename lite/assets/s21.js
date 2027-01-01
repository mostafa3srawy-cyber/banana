
(function(){
  if(window.__bnNy2027) return; window.__bnNy2027=1;
  var BANNER='/assets/festive/ny2027-app-hero-banner.webp?v=ny29c';
  var DECOR27='/assets/festive/ny2027-header-2027.webp?v=ny29c';
  var PINE='/assets/festive/ny2027-header-pine-garland.webp?v=ny29c';
  var path=location.pathname;
  var isNew=/^\/new(\/|$)/.test(path);
  var isCompany=/^\/company(\/|$)/.test(path);
  var isAdmin=/admin\.html$/.test(path);
  var isCustomer=!isCompany&&!isAdmin&&!/merchant\.html$|captain\.html$/.test(path);
  var isPhone=isNew&&!isAdmin;
  var active=false, observer=null, rafPending=false;

  function addCss(){
    if(document.getElementById('bn-ny-style')) return;
    var st=document.createElement('style'); st.id='bn-ny-style';
    st.textContent=
      'html.bn-ny2027{--bn-ny-h:clamp(62px,21vw,104px)}'+
      /* real garland replaces the generic festive gradient strip; pill drops below decor */

      '.bn-ny-decor{position:relative;width:min(100%,560px);height:var(--bn-ny-h);margin:0 auto;overflow:hidden;pointer-events:none;flex:none}'+
      '.bn-ny-decor img{position:absolute;left:0;width:100%;height:auto;display:block;user-select:none}'+
      '.bn-ny-decor .bn-ny-pine{top:-34%}'+
      '.bn-ny-decor .bn-ny-27{top:-3%}'+
      /* non-phone surfaces: fixed strip, page pushed down, sticky/fixed headers below it */
      '.bn-ny-decor.bn-ny-fixed{position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:2147482997}'+
      'body.bn-ny-push{padding-top:var(--bn-ny-h)}'+
      'body.bn-ny-push .appbar,body.bn-ny-push header.topbar,body.bn-ny-push .topbar{top:var(--bn-ny-h)}'+
      'html.bn-ny-company body.bn-ny-push #nav{top:var(--bn-ny-h)}'+
      'html.bn-ny-admin .sidebar{top:var(--bn-ny-h)!important}'+
      'html.bn-ny-admin.bn-ny-old .sidebar{height:calc(100dvh - var(--bn-ny-h))}'+
      /* /new/ phone apps: decor inside the phone frame, screens reserve its height;
         the old status-bar top padding of headers shrinks so nothing doubles up */
      '.bn-ny-phone{container-type:inline-size}'+
      '.bn-ny-phone .bn-ny-decor{position:absolute;top:0;left:0;right:0;width:100%;height:clamp(62px,21cqw,104px);z-index:45}'+
      '.bn-ny-phone .screen{padding-top:clamp(62px,21cqw,104px)}'+
      '.bn-ny-phone .topbar,.bn-ny-phone .home-head{padding-top:12px!important}'+
      /* home hero banner: natural 1200x480 ratio, never stretched */
      '.bn-ny-banner{display:block;width:min(calc(100% - 32px),528px);height:auto!important;aspect-ratio:1200/480;object-fit:cover;'+
      'margin:14px auto 2px;border-radius:18px;border:1px solid rgba(200,150,60,.55);background:#3A2110;'+
      'box-shadow:0 14px 34px -14px rgba(60,32,4,.55)}'+
      '.bn-ny-phone .bn-ny-banner{width:calc(100% - 40px)}'+
      ':root[data-theme="dark"] .bn-ny-banner,body.dark .bn-ny-banner,.phone.dark .bn-ny-banner{'+
      'border-color:rgba(248,203,91,.65);box-shadow:0 14px 34px -12px rgba(0,0,0,.75)}'+
      '@media (prefers-reduced-motion:reduce){.bn-ny-decor,.bn-ny-banner{animation:none!important;transition:none!important}}';
    document.head.appendChild(st);
  }

  function makeDecor(){
    var d=document.createElement('div');
    d.className='bn-ny-decor'; d.setAttribute('aria-hidden','true');
    d.innerHTML='<img class="bn-ny-pine" src="'+PINE+'" alt="" decoding="async">'+
                '<img class="bn-ny-27" src="'+DECOR27+'" alt="" decoding="async">';
    return d;
  }
  function makeBanner(){
    var img=document.createElement('img');
    img.className='bn-ny-banner'; img.src=BANNER; img.width=1200; img.height=480;
    img.alt='2027 بتبدأ مع بنانا — مطاعم وسوبر ماركت وصيدليات وأكتر في مكان واحد، انتظروا انطلاقنا قريبًا جدًا';
    img.decoding='async'; img.setAttribute('fetchpriority','high');
    return img;
  }
  function placeBanner(){
    if(!active) return;
    var anchor=null, before=false, prepend=false;
    var scene=document.querySelector('#view .scene');
    var head=document.querySelector('#scr-home .home-head');
    if(isCustomer&&scene){ anchor=scene; before=true; }
    else if(head){ anchor=head; before=false; }
    else if(isCompany){ anchor=document.querySelector('.hero-grid')||document.querySelector('header.hero'); prepend=!!anchor; }
    else{
      anchor=document.querySelector('#scr-home')||document.querySelector('main .content')||
             document.querySelector('main.main')||document.querySelector('main#main')||
             document.querySelector('main#view')||document.querySelector('main');
      prepend=!!anchor;
    }
    var existing=document.querySelector('.bn-ny-banner');
    if(!anchor){ if(existing) existing.remove(); return; }
    if(existing){
      var ok=prepend?existing.parentNode===anchor&&anchor.firstChild===existing:
        existing.parentNode===anchor.parentNode&&(before?existing.nextSibling===anchor:anchor.nextSibling===existing);
      if(ok) return;
    }
    var img=existing||makeBanner();
    if(prepend) anchor.insertBefore(img,anchor.firstChild);
    else if(before) anchor.parentNode.insertBefore(img,anchor);
    else anchor.parentNode.insertBefore(img,anchor.nextSibling);
  }
  function schedulePlace(){
    if(rafPending) return; rafPending=true;
    requestAnimationFrame(function(){ rafPending=false; placeBanner(); });
  }

  function mount(){
    if(active) return; active=true;
    addCss();
    var de=document.documentElement;
    de.classList.add('bn-ny2027');
    de.classList.add(isNew?'bn-ny-new':'bn-ny-old');
    if(isCompany) de.classList.add('bn-ny-company');
    if(isAdmin) de.classList.add('bn-ny-admin');
    var phone=isPhone?document.querySelector('.phone'):null;
    var d=makeDecor();
    if(phone){ phone.classList.add('bn-ny-phone'); phone.appendChild(d); }
    else{ d.classList.add('bn-ny-fixed'); document.body.appendChild(d); document.body.classList.add('bn-ny-push'); }
    placeBanner();
    if(true){
      observer=new MutationObserver(schedulePlace);
      observer.observe(document.body,{childList:true,subtree:true});
    }
  }
  function unmount(){
    if(!active) return; active=false;
    if(observer){ observer.disconnect(); observer=null; }
    document.querySelectorAll('.bn-ny-decor,.bn-ny-banner').forEach(function(el){ el.remove(); });
    document.body.classList.remove('bn-ny-push');
    var phone=document.querySelector('.phone.bn-ny-phone');
    if(phone) phone.classList.remove('bn-ny-phone');
    document.documentElement.classList.remove('bn-ny2027','bn-ny-new','bn-ny-old','bn-ny-company','bn-ny-admin');
  }
  function check(){
    fetch('https://banana-luxor-v4-uu0s.onrender.com/api/festive').then(function(r){return r.json()}).then(function(d){
      if(d&&d.active&&d.active.id==='newyear') mount(); else unmount();
    }).catch(function(){});
  }
  check();
  setInterval(check,300000);
  document.addEventListener('visibilitychange',function(){ if(!document.hidden) check(); });
})();
