
(function(){
  if(window.__bnSwitch) return; window.__bnSwitch=1;
  var isAdmin=/admin\.html/.test(location.pathname);
  function esc(t){return String(t||'').replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  fetch('https://banana-luxor-v4-uu0s.onrender.com/api/switches').then(function(r){return r.json()}).then(function(d){
    if(isAdmin) panel(d); else applyClient(d);
  }).catch(function(){});
  function applyClient(d){
    var off=Object.keys(d.effective.categories||{}).filter(function(c){return !d.effective.categories[c]});
    if(off.length){
      var hide=function(){document.querySelectorAll('button,a,[role=button]').forEach(function(el){
        var t=(el.textContent||'').trim();
        if(off.some(function(c){return t===c||t.indexOf(c)===0&&t.length<c.length+8})) el.style.display='none';
      })};
      hide(); new MutationObserver(hide).observe(document.body,{childList:true,subtree:true});
    }
    if(d.effective.teaser && !document.getElementById('bn-teaser')){
      var b=document.createElement('div'); b.id='bn-teaser'; b.setAttribute('dir','rtl');
      b.textContent='بنانا — انتظرونا قريبًا';
      b.style.cssText='position:fixed;bottom:76px;left:50%;transform:translateX(-50%);z-index:2147483001;background:#5C2E0E;color:#FFD21F;border:2px solid #FFD21F;border-radius:999px;padding:9px 20px;font:700 14px system-ui;box-shadow:0 6px 20px rgba(0,0,0,.3);pointer-events:none';
      document.body.appendChild(b);
    }
  }
  function panel(d){
    var btn=document.createElement('button');
    btn.textContent='طبقة السويتش';
    btn.style.cssText='position:fixed;bottom:64px;left:16px;z-index:2147483002;background:#5C2E0E;color:#FFF3CF;border:2px solid #FFD21F;border-radius:999px;padding:9px 16px;font:700 13px system-ui;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.3)';
    btn.onclick=function(){
      var old=document.getElementById('bn-sw-panel'); if(old){old.remove();return;}
      var tk=''; try{tk=localStorage.getItem('banana_admin_token')||''}catch(e){}
      fetch('https://banana-luxor-v4-uu0s.onrender.com/api/admin/settings',{headers:{Authorization:'Bearer '+tk}}).then(function(r){
        if(!r.ok) throw 0; return r.json();
      }).then(function(st){ render(st); }).catch(function(){
        alert('لازم تسجل دخول الأدمن الأول عشان تغيّر السويتشات');
      });
    };
    document.body.appendChild(btn);
    function render(st){
      var sw=st.switches, status=st.switchState.status, prov=st.switchState.providers;
      var p=document.createElement('div'); p.id='bn-sw-panel'; p.setAttribute('dir','rtl');
      p.style.cssText='position:fixed;bottom:112px;left:16px;z-index:2147483002;background:#fff;color:#222;border-radius:16px;padding:16px;width:min(340px,92vw);max-height:76vh;overflow:auto;box-shadow:0 12px 40px rgba(0,0,0,.35);font:14px system-ui';
      var badge=function(k){var v=status[k];return v==='on'?'<span style="color:#146B4A;font-weight:700">مفعّل</span>':v==='needs-key'?'<span style="color:#C0392B;font-weight:700">ينقصه مفتاح</span>':'<span style="color:#888">مقفل</span>'};
      var row=function(k,label){return '<label style="display:flex;justify-content:space-between;align-items:center;padding:7px 0;border-bottom:1px solid #eee"><span>'+label+' '+badge(k)+'</span><input type="checkbox" data-sw="'+k+'" '+(sw[k]?'checked':'')+' style="width:20px;height:20px"></label>'};
      var cats=Object.keys(sw.categories).map(function(c){
        return '<label style="display:flex;justify-content:space-between;padding:5px 0"><span>'+esc(c)+'</span><input type="checkbox" data-cat="'+esc(c)+'" '+(sw.categories[c]?'checked':'')+' style="width:18px;height:18px"></label>';
      }).join('');
      p.innerHTML='<b>طبقة السويتش — مجاني ⇄ مدفوع</b>'+
        '<div style="color:#555;margin:6px 0">الافتراضي صفر تكلفة. أي سويتش «ينقصه مفتاح» يشتغل أول ما المفتاح يتحط على الاستضافة وتقلبه.</div>'+
        '<b>الدفع</b>'+row('payCod','كاش عند الاستلام')+row('payCard','كارت Paymob')+row('payWallet','محفظة')+row('payApple','Apple Pay')+row('payGoogle','Google Pay')+
        '<div style="padding:10px 0;border-bottom:1px solid #eee"><b>طريقة الدخول</b> '+badge('authMode')+
        '<select id="bn-sw-auth" style="width:100%;margin-top:6px;padding:9px;border-radius:10px;border:1px solid #ccc">'+
        '<option value="demo">كود تجريبي (مجاني)</option><option value="whatsapp">واتساب يدوي (مجاني)</option><option value="otp">OTP مدفوع (يحتاج مفاتيح)</option></select></div>'+
        '<b>خدمات</b>'+row('notifications','الإشعارات')+row('maps','الخرائط')+row('teaser','وضع التشويق «انتظرونا» (يوقف الطلبات)')+
        '<div style="padding-top:10px"><b>الأقسام</b>'+cats+'</div>'+
        '<div style="color:#555;margin-top:10px;font-size:12px">المزودون (من متغيرات البيئة): دفع '+esc(prov.payment)+' · OTP '+esc(prov.otp)+' · صور '+esc(prov.images)+' · تخزين '+esc(prov.storage)+' · إشعارات '+esc(prov.push)+'</div>'+
        '<button id="bn-sw-save" style="margin-top:12px;width:100%;padding:11px;border:0;border-radius:10px;background:#FF7A00;color:#3E1D07;font-weight:700;cursor:pointer">حفظ وتطبيق فورًا</button>'+
        '<div id="bn-sw-msg" style="margin-top:8px;color:#146B4A"></div>';
      document.body.appendChild(p);
      p.querySelector('#bn-sw-auth').value=sw.authMode;
      p.querySelector('#bn-sw-save').onclick=function(){
        var next={authMode:p.querySelector('#bn-sw-auth').value,categories:{}};
        p.querySelectorAll('[data-sw]').forEach(function(i){next[i.getAttribute('data-sw')]=i.checked});
        p.querySelectorAll('[data-cat]').forEach(function(i){next.categories[i.getAttribute('data-cat')]=i.checked});
        var tk=''; try{tk=localStorage.getItem('banana_admin_token')||''}catch(e){}
        fetch('https://banana-luxor-v4-uu0s.onrender.com/api/admin/settings',{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tk},
          body:JSON.stringify({switches:next})}).then(function(r){return r.json().then(function(j){return{ok:r.ok,j:j}})})
          .then(function(x){
            p.querySelector('#bn-sw-msg').textContent=x.ok?'اتحفظ واتطبق فورًا من غير إعادة نشر':(x.j.error||'حصل خطأ');
            if(x.ok) setTimeout(function(){location.reload()},900);
          }).catch(function(){p.querySelector('#bn-sw-msg').textContent='حصل خطأ، جرب تاني';});
      };
    }
  }
})();
