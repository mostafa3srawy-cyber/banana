
(function(){
  if(window.__bnFestive) return; window.__bnFestive=1;
  var isAdmin=/admin\.html/.test(location.pathname);
  function esc(t){return String(t||'').replace(/[&<>\"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  fetch('https://banana-luxor-v4-uu0s.onrender.com/api/festive').then(function(r){return r.json()}).then(function(d){
    if(isAdmin) adminPanel(d);
  }).catch(function(){});
  function adminPanel(d){
    var btn=document.createElement('button');
    btn.textContent='المودات الاحتفالية';
    btn.style.cssText='position:fixed;bottom:16px;left:16px;z-index:2147483002;background:#5C2E0E;color:#FFD21F;border:2px solid #FFD21F;border-radius:999px;padding:9px 16px;font:700 13px system-ui;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.3)';
    btn.onclick=function(){
      var old=document.getElementById('bn-fest-panel'); if(old){old.remove();return;}
      var panel=document.createElement('div'); panel.id='bn-fest-panel'; panel.setAttribute('dir','rtl');
      panel.style.cssText='position:fixed;bottom:64px;left:16px;z-index:2147483002;background:#fff;color:#222;border-radius:16px;padding:16px;width:min(320px,90vw);box-shadow:0 12px 40px rgba(0,0,0,.35);font:14px system-ui';
      var opts='<option value="auto">تلقائي حسب الموعد</option><option value="off">إيقاف الكل</option>'+
        (d.festivals||[]).map(function(x){return '<option value="'+x.id+'">تشغيل: '+esc(x.name)+'</option>'}).join('');
      panel.innerHTML='<b>المود الاحتفالي</b><div style="margin:6px 0 10px;color:#555">الشغال دلوقتي: '+
        esc(d.active?d.active.name:'لا شيء')+'</div><select id="bn-fest-sel" style="width:100%;padding:9px;border-radius:10px;border:1px solid #ccc">'+opts+
        '</select><button id="bn-fest-save" style="margin-top:10px;width:100%;padding:10px;border:0;border-radius:10px;background:#FF7A00;color:#3E1D07;font-weight:700;cursor:pointer">حفظ</button>'+
        '<div id="bn-fest-msg" style="margin-top:8px;color:#146B4A"></div>';
      document.body.appendChild(panel);
      panel.querySelector('#bn-fest-sel').value=d.setting||'auto';
      panel.querySelector('#bn-fest-save').onclick=function(){
        var v=panel.querySelector('#bn-fest-sel').value;
        var tk=''; try{tk=localStorage.getItem('banana_admin_token')||''}catch(e){}
        fetch('https://banana-luxor-v4-uu0s.onrender.com/api/admin/settings',{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tk},
          body:JSON.stringify({festive:v})}).then(function(r){
            panel.querySelector('#bn-fest-msg').textContent=r.ok?'اتحفظ، هيتطبق فورًا':'لازم تسجل دخول الأدمن الأول';
            if(r.ok) setTimeout(function(){location.reload()},800);
          }).catch(function(){panel.querySelector('#bn-fest-msg').textContent='حصل خطأ، جرب تاني';});
      };
    };
    document.body.appendChild(btn);
  }
})();
