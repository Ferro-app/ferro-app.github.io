'use strict';
// Pàgina de tornada de Strava per a l'APK: passa el codi a l'app amb l'esquema ferro://
(function(){var q=location.search||'';var u='ferro://strava'+q;var a=document.getElementById('go');a.href=u;setTimeout(function(){location.href=u},300)})();
