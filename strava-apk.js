'use strict';
// Pàgina de tornada de Strava per a l'APK. Si s'ha obert dins l'app (enllaç verificat), torna a l'inici de Ferro amb el codi;
// si s'ha obert al navegador, passa el codi a l'app amb l'esquema ferro://
(function(){var q=location.search||'';var C=window.Capacitor;var inApp=!!(C&&C.isNativePlatform&&C.isNativePlatform());
  if(inApp){location.replace('/'+q);return}
  var u='ferro://strava'+q;var a=document.getElementById('go');a.href=u;setTimeout(function(){location.href=u},300)})();
