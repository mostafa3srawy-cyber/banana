
/* ===== BANANA real 3D map (OpenStreetMap tiles, tilted plane, 3D courier) =====
   No library: mercator projection + tile grid, loaded only where used.
   The courier marker exists ONLY for a real live GPS fix -- never invented. */
(function(){
"use strict";
var CSS = ""
+ ".bn3d{position:relative;height:338px;border-radius:28px;overflow:hidden;background:#EFE3C2;direction:ltr}"
+ ".phone.dark .bn3d,body.dark .bn3d{background:#241708}"
+ ".bn3d-scene{position:absolute;inset:0;perspective:760px;perspective-origin:50% 30%}"
+ ".bn3d-plane{position:absolute;left:50%;top:54%;transform-style:preserve-3d;will-change:transform}"
+ ".bn3d-tiles{position:absolute;inset:0}"
+ ".bn3d-tiles img{position:absolute;width:256px;height:256px;user-select:none;-webkit-user-drag:none}"
+ ".phone.dark .bn3d-tiles img,body.dark .bn3d-tiles img{filter:brightness(.72) saturate(.75) sepia(.25)}"
+ ".bn3d-route{position:absolute;inset:0;overflow:visible;pointer-events:none}"
+ ".bn3d-shadow{position:absolute;width:74px;height:20px;border-radius:50%;background:radial-gradient(ellipse at center,rgba(62,29,7,.42),rgba(62,29,7,0) 70%);transform:translate(-50%,-50%);pointer-events:none}"
+ ".bn3d-pin{position:absolute;transform:translate(-50%,-100%) rotateX(-52deg);transform-origin:50% 100%;text-align:center;pointer-events:none;z-index:3}"
+ ".bn3d-pin .dot{width:42px;height:42px;border-radius:50% 50% 50% 7px;transform:rotate(-45deg);display:grid;place-items:center;color:#FFF8E7;margin:0 auto;box-shadow:0 16px 24px -10px rgba(62,29,7,.6);border:2.5px solid #FFF8E7}"
+ ".bn3d-pin .dot svg{width:20px;height:20px;transform:rotate(45deg)}"
+ ".bn3d-pin small{display:block;font-family:Cairo,sans-serif;font-weight:900;font-size:11px;color:#3E1D07;background:#FFF8E7;border-radius:9px;padding:2px 9px;margin-top:6px;box-shadow:0 8px 16px -8px rgba(62,29,7,.5);white-space:nowrap;max-width:150px;overflow:hidden;text-overflow:ellipsis}"
+ ".bn3d-courier{position:absolute;width:104px;transform:translate(-50%,-96%) rotateX(-52deg);transform-origin:50% 100%;pointer-events:none;z-index:5;filter:drop-shadow(0 18px 16px rgba(62,29,7,.38))}"
+ ".bn3d-courier img{width:100%;height:auto;display:block;animation:bn3dBob 1.15s ease-in-out infinite}"
+ "@keyframes bn3dBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}"
+ ".bn3d-pulse{position:absolute;width:56px;height:56px;border-radius:50%;border:3px solid rgba(255,122,0,.75);transform:translate(-50%,-50%);animation:bn3dPulse 1.8s ease-out infinite;pointer-events:none}"
+ "@keyframes bn3dPulse{0%{transform:translate(-50%,-50%) scale(.35);opacity:.9}100%{transform:translate(-50%,-50%) scale(1.5);opacity:0}}"
+ ".bn3d-note{position:absolute;left:12px;right:12px;bottom:12px;z-index:8;background:rgba(92,46,14,.94);color:#FFF8E7;font-family:Cairo,sans-serif;font-weight:800;font-size:12.5px;line-height:1.65;border-radius:15px;padding:8px 13px;text-align:center;direction:rtl;box-shadow:0 14px 26px -12px rgba(62,29,7,.65)}"
+ ".bn3d-attr{position:absolute;top:9px;left:11px;z-index:8;background:rgba(255,248,231,.88);color:#5C2E0E;font-size:9.5px;font-weight:700;border-radius:7px;padding:2px 7px;font-family:Cairo,sans-serif}"
+ ".bn3d-live{position:absolute;top:9px;right:11px;z-index:8;background:#1F9D55;color:#FFF8E7;font-family:Cairo,sans-serif;font-weight:900;font-size:11px;border-radius:99px;padding:4px 11px;display:none;align-items:center;gap:6px}"
+ ".bn3d-live i{width:8px;height:8px;border-radius:50%;background:#FFF8E7;animation:bn3dBlink 1.2s ease-in-out infinite}"
+ "@keyframes bn3dBlink{0%,100%{opacity:1}50%{opacity:.25}}"
+ "@media (prefers-reduced-motion:reduce){.bn3d-courier img,.bn3d-pulse,.bn3d-live i{animation:none}}";
var cssDone = false;
function injectCss(){ if(cssDone) return; cssDone = true;
  var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); }
function merc(lat, lng, z){ var s = 256 * Math.pow(2, z);
  var x = (lng + 180) / 360 * s;
  var sin = Math.sin(Math.max(-85, Math.min(85, lat)) * Math.PI / 180);
  var y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * s;
  return {x:x, y:y}; }
function fitZoom(pts, w, h){ for(var z = 17; z >= 12; z--){
    var xs = pts.map(function(p){ return merc(p.lat, p.lng, z); });
    var minX = Math.min.apply(null, xs.map(function(p){return p.x;})),
        maxX = Math.max.apply(null, xs.map(function(p){return p.x;})),
        minY = Math.min.apply(null, xs.map(function(p){return p.y;})),
        maxY = Math.max.apply(null, xs.map(function(p){return p.y;}));
    if(maxX - minX <= w && maxY - minY <= h) return z; }
  return 12; }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){
  return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
var PIN_STORE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v10h16V10"/><path d="M3 6l1.5-3h15L21 6c0 2-1.6 3.4-3.5 3.4S14 8 14 6c0 2-1.6 3.4-3.5 3.4S7 8 7 6c0 2-1.6 3.4-3.5 3.4S3 8 3 6z"/></svg>';
var PIN_HOME = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-8 9 8"/><path d="M5 9.5V21h14V9.5"/></svg>';
var PIN_DEST = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-5.6-7-11a7 7 0 0 1 14 0c0 5.4-7 11-7 11z"/><circle cx="12" cy="10" r="2.8"/></svg>';

window.bn3dMap = function(box, opts){
  injectCss();
  opts = opts || {};
  box.innerHTML = '<div class="bn3d" role="img" aria-label="خريطة حقيقية لتتبع الطلب">'
    + '<div class="bn3d-scene"><div class="bn3d-plane">'
    + '<div class="bn3d-tiles"></div>'
    + '<svg class="bn3d-route" aria-hidden="true"></svg>'
    + '<div class="bn3d-layer"></div>'
    + '</div></div>'
    + '<span class="bn3d-attr">© OpenStreetMap</span>'
    + '<span class="bn3d-live"><i></i>موقع حي</span>'
    + '<div class="bn3d-note"></div></div>';
  var root = box.querySelector(".bn3d"), plane = box.querySelector(".bn3d-plane"),
      tilesEl = box.querySelector(".bn3d-tiles"), routeEl = box.querySelector(".bn3d-route"),
      layer = box.querySelector(".bn3d-layer"), noteEl = box.querySelector(".bn3d-note"),
      liveEl = box.querySelector(".bn3d-live");
  var PW = 0, PH = 680, view = null, capShown = null, anim = 0, lastData = null;
  function sizePlane(){ var w = root.clientWidth || 360; PW = Math.round(w * 2.05);
    plane.style.width = PW + "px"; plane.style.height = PH + "px";
    plane.style.marginLeft = (-PW / 2) + "px"; plane.style.marginTop = (-PH / 2) + "px";
    plane.style.transform = "rotateX(52deg)"; }
  sizePlane();
  function project(lat, lng){ var p = merc(lat, lng, view.z);
    return {x: p.x - view.cx + PW / 2, y: p.y - view.cy + PH / 2}; }
  function buildTiles(){ var z = view.z, n = Math.pow(2, z);
    var x0 = Math.floor((view.cx - PW / 2) / 256), x1 = Math.floor((view.cx + PW / 2) / 256);
    var y0 = Math.floor((view.cy - PH / 2) / 256), y1 = Math.floor((view.cy + PH / 2) / 256);
    var html = "";
    for(var tx = x0; tx <= x1; tx++) for(var ty = y0; ty <= y1; ty++){
      if(ty < 0 || ty >= n) continue;
      var wx = ((tx % n) + n) % n;
      html += '<img alt="" loading="lazy" referrerpolicy="no-referrer" src="https://tile.openstreetmap.org/'
        + z + "/" + wx + "/" + ty + '.png" style="left:' + (tx * 256 - view.cx + PW / 2)
        + 'px;top:' + (ty * 256 - view.cy + PH / 2) + 'px" onerror="this.style.display=\'none\'">';
    }
    tilesEl.innerHTML = html; }
  function pinHtml(p, kind, label, color){
    var pt = project(p.lat, p.lng);
    return '<div class="bn3d-shadow" style="left:' + pt.x + 'px;top:' + pt.y + 'px;width:52px;height:15px"></div>'
      + '<div class="bn3d-pin" style="left:' + pt.x + 'px;top:' + pt.y + 'px">'
      + '<span class="dot" style="background:' + color + '">' + kind + '</span>'
      + (label ? '<small>' + esc(label) + '</small>' : '') + '</div>'; }
  function render(d){
    lastData = d;
    var pts = [];
    if(d.store) pts.push(d.store);
    if(d.dest) pts.push(d.dest);
    if(d.captain) pts.push(d.captain);
    if(!pts.length) pts.push({lat:25.6872, lng:32.6396});
    var z = fitZoom(pts, PW * 0.62, PH * 0.72);
    var cs = pts.map(function(p){ return merc(p.lat, p.lng, z); });
    var cx = (Math.min.apply(null, cs.map(function(p){return p.x;})) + Math.max.apply(null, cs.map(function(p){return p.x;}))) / 2;
    var cy = (Math.min.apply(null, cs.map(function(p){return p.y;})) + Math.max.apply(null, cs.map(function(p){return p.y;}))) / 2;
    var moved = !view || view.z !== z || Math.abs(view.cx - cx) > 90 || Math.abs(view.cy - cy) > 90;
    if(moved){ view = {z:z, cx:cx, cy:cy}; buildTiles(); }
    /* route: real road polyline when the server sent one, else a faint
       straight connector store->dest (never presented as a road route) */
    var routePts = null, road = false;
    if(d.route && d.route.length > 1){ road = true;
      routePts = d.route.map(function(c){ return project(c[1], c[0]); }); }
    else if(d.store && d.dest){ routePts = [project(d.store.lat, d.store.lng), project(d.dest.lat, d.dest.lng)]; }
    if(routePts){
      var line = routePts.map(function(p){ return p.x.toFixed(1) + "," + p.y.toFixed(1); }).join(" ");
      routeEl.setAttribute("viewBox", "0 0 " + PW + " " + PH);
      routeEl.innerHTML = '<polyline points="' + line + '" fill="none" stroke="rgba(92,46,14,.55)" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>'
        + '<polyline points="' + line + '" fill="none" stroke="#FF7A00" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"'
        + (road ? '' : ' stroke-dasharray="3 12"') + '/>';
    } else routeEl.innerHTML = "";
    var html = "";
    if(d.store) html += pinHtml(d.store, PIN_STORE, d.store.label, "#5C2E0E");
    if(d.dest) html += pinHtml(d.dest, d.dest.home ? PIN_HOME : PIN_DEST, d.dest.label, "#E85D00");
    layer.innerHTML = html;
    liveEl.style.display = d.captain ? "inline-flex" : "none";
    noteEl.textContent = d.note || "";
    noteEl.style.display = d.note ? "" : "none";
    if(d.captain) animateCaptain(d.captain); else { capShown = null; cancelAnimationFrame(anim); }
  }
  function drawCaptain(lat, lng, heading){
    var old = layer.querySelector(".bn3d-capwrap"); if(old) old.remove();
    var pt = project(lat, lng);
    var flip = (typeof heading === "number" && Math.sin(heading * Math.PI / 180) < -0.15) ? -1 : 1;
    var tilt = (typeof heading === "number") ? Math.max(-14, Math.min(14, -Math.cos(heading * Math.PI / 180) * 12)) : 0;
    var wrap = document.createElement("div"); wrap.className = "bn3d-capwrap";
    wrap.innerHTML = '<div class="bn3d-pulse" style="left:' + pt.x + 'px;top:' + pt.y + 'px"></div>'
      + '<div class="bn3d-shadow" style="left:' + pt.x + 'px;top:' + pt.y + 'px"></div>'
      + '<div class="bn3d-courier" style="left:' + pt.x + 'px;top:' + pt.y + 'px">'
      + '<img src="assets/proto-99a63459.png" alt="كابتن بنانا على الفيسبا" style="transform:scaleX(' + flip + ') rotate(' + tilt + 'deg)"></div>';
    layer.appendChild(wrap);
  }
  function animateCaptain(target){
    cancelAnimationFrame(anim);
    if(!capShown){ capShown = {lat:target.lat, lng:target.lng};
      drawCaptain(target.lat, target.lng, target.heading); return; }
    var from = {lat:capShown.lat, lng:capShown.lng}, t0 = performance.now(), dur = 2400;
    var dLat = target.lat - from.lat, dLng = target.lng - from.lng;
    if(Math.abs(dLat) > 0.02 || Math.abs(dLng) > 0.02){
      capShown = {lat:target.lat, lng:target.lng};
      drawCaptain(target.lat, target.lng, target.heading); return; }
    function step(now){ if(!root.isConnected) return;
      var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      capShown = {lat:from.lat + dLat * e, lng:from.lng + dLng * e};
      drawCaptain(capShown.lat, capShown.lng, target.heading);
      if(k < 1) anim = requestAnimationFrame(step); }
    anim = requestAnimationFrame(step);
  }
  return { update: render,
           destroy: function(){ cancelAnimationFrame(anim); },
           _test: {merc:merc, fitZoom:fitZoom} };
};
})();
