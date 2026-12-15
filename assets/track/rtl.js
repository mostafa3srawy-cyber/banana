/* MapLibre workers need the ICU RTL plugin; HTML labels use the browser's bidi engine. */
window.installBananaMapRTL = function () {
  if (maplibregl.getRTLTextPluginStatus() !== 'unavailable') return;
  return maplibregl.setRTLTextPlugin(new URL('assets/vendor/mapbox-gl-rtl-text-0.2.3.js', location.origin).href, false);
};
