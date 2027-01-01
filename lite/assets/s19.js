
/* Customer tracking: replace the illustrative SVG route with the real 3D map.
   Data comes from the existing /tracking poll (store/delivery points, live
   captain GPS, real road route) -- hooked below, no extra polling. */
(function(){
"use strict";
var prev = renderers.tracking, map = null;
window.__bnTrackMap = function(d){
  if(!map || !d) return;
  var store = d.store && isFinite(d.store.lat) ? {lat:+d.store.lat, lng:+d.store.lng, label:d.store.name || "المتجر"} : null;
  var dest = d.delivery && isFinite(d.delivery.lat) ? {lat:+d.delivery.lat, lng:+d.delivery.lng, home:true,
    label: d.delivery.precise ? "بيتك" : "منطقتك (تقريبي)"} : null;
  var cap = (d.live && d.position && isFinite(d.position.lat))
    ? {lat:+d.position.lat, lng:+d.position.lng, heading:d.position.heading} : null;
  var st = String(d.status || "").toUpperCase(), note;
  if(st === "DELIVERED") note = "وصل طلبك بالسلامة — بالهنا والشفا";
  else if(cap) note = "الكابتن بيتحرك وموقعه حي على الخريطة"
    + (typeof d.distanceKm === "number" ? " — فاضل " + d.distanceKm + " كم" : "")
    + (typeof d.etaMinutes === "number" ? "، حوالي " + d.etaMinutes + " دقيقة" : "");
  else if(d.lastKnown && typeof d.positionAgeSeconds === "number")
    note = "آخر موقع معروف للكابتن من " + Math.max(1, Math.round(d.positionAgeSeconds / 60))
      + " دقيقة — علامته هترجع أول ما يوصل موقع جديد";
  else if(st === "ON_THE_WAY" || st === "OUT_FOR_DELIVERY")
    note = "الكابتن في الطريق — موقعه هيظهر على الخريطة أول ما يتحرك";
  else note = "موقع الكابتن هيظهر على الخريطة لما يستلم الطلب ويتحرك";
  map.update({store:store, dest:dest, captain:cap,
    route: d.roadRoute && d.roadRoute.coordinates ? d.roadRoute.coordinates : null, note:note});
};
renderers.tracking = function(el, opts){
  prev(el, opts);
  var box = el.querySelector(".track-map");
  if(!box) return;
  box.style.height = "auto"; box.style.background = "transparent"; box.style.boxShadow = "none";
  box.style.overflow = "visible";
  map = window.bn3dMap(box, {});
  map.update({store:null, dest:null, captain:null, route:null, note:"بنجهّز الخريطة الحقيقية…"});
};
})();
