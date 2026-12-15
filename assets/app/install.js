/* Install-to-home-screen: turns the browser page into a standalone app.
   Works with beforeinstallprompt (Chrome/Android) and shows the share → add to home
   screen hint on iOS, where no prompt event exists. */
(function () {
  'use strict';
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let deferred = null;

  if ('serviceWorker' in navigator) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js', { scope: '/' }).catch(() => {}));
  }

  function chip() {
    let el = document.getElementById('bananaInstall');
    if (el) return el;
    el = document.createElement('button');
    el.id = 'bananaInstall';
    el.type = 'button';
    el.innerHTML = '<span>ثبّت التطبيق</span>';
    el.style.cssText = 'position:fixed;inset-inline:auto;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom, 0px) + 74px);z-index:8000;font:900 12.5px/1 Tahoma,Arial,sans-serif;color:#4A1C00;background:#FFD21F;border:0;border-radius:999px;padding:11px 18px;box-shadow:0 8px 22px rgba(74,28,0,.25)';
    el.addEventListener('click', promptInstall);
    document.body.appendChild(el);
    return el;
  }
  function hide() { const el = document.getElementById('bananaInstall'); if (el) el.remove(); }

  async function promptInstall() {
    if (deferred) {
      deferred.prompt();
      try { await deferred.userChoice; } catch (_) {}
      deferred = null; hide(); return;
    }
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const msg = ios
      ? 'من زرار المشاركة في سفاري اختار «إضافة إلى الشاشة الرئيسية»، وبعدها بنانا هيفتح كتطبيق لوحده.'
      : 'من قائمة المتصفح (⋮) اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».';
    if (typeof showToast === 'function') showToast(msg); else alert(msg);
  }
  window.bananaInstall = promptInstall;

  addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferred = e;
    if (!standalone()) chip();
  });
  addEventListener('appinstalled', hide);

  // iOS has no prompt event: offer the hint after a few seconds of real use.
  addEventListener('load', () => {
    if (standalone() || deferred) return;
    if (!/iphone|ipad|ipod/i.test(navigator.userAgent)) return;
    setTimeout(() => { if (!standalone() && !document.getElementById('bananaInstall')) chip(); }, 6000);
  });
  if (standalone()) document.documentElement.classList.add('banana-standalone');
})();
