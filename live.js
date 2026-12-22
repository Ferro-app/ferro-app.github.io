'use strict';
/* Pàgina pública per seguir algú en directe: llegeix live/{clau} de Firestore (API REST, sense compte). */
(function(){
  const K=location.hash.slice(1).replace(/[^A-Za-z0-9_-]/g,'');
  const lang=(navigator.language||'ca').slice(0,2);
  const TX={ca:{none:'Aquest enllaç no existeix o ja no es comparteix.',end:'L\'activitat ha acabat.',upd:'actualitzat fa',min:'min',now:'ara mateix',live:'en directe',km:'km'},
    es:{none:'Este enlace no existe o ya no se comparte.',end:'La actividad ha terminado.',upd:'actualizado hace',min:'min',now:'ahora mismo',live:'en directo',km:'km'},
    en:{none:'This link doesn\'t exist or is no longer shared.',end:'The activity has finished.',upd:'updated',min:'min ago',now:'just now',live:'live',km:'km'}};
  const T=TX[lang]||TX.ca;if(lang!=='ca')document.documentElement.lang=lang;
  const $=id=>document.getElementById(id);
  const URL_=`https://firestore.googleapis.com/v1/projects/ferro-app-1/databases/(default)/documents/live/${K}?key=AIzaSyBH3LFuMOTsYqRx2w3L2F06Tfm8uQrmawo`;
  const val=v=>{if(!v)return null;if('stringValue' in v)return v.stringValue;if('integerValue' in v)return +v.integerValue;if('doubleValue' in v)return +v.doubleValue;if('booleanValue' in v)return v.booleanValue;
    if('arrayValue' in v)return (v.arrayValue.values||[]).map(val);if('nullValue' in v)return null;return null};
  const m=L.map('m',{zoomControl:false});L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(m);m.setView([41.56,2.01],12);
  const line=L.polyline([],{color:'#ff6b2c',weight:5}).addTo(m);const me=L.marker([0,0],{icon:L.divIcon({className:'',html:'<div class="dot"></div>',iconSize:[22,22],iconAnchor:[11,11]})});
  let first=true;
  async function load(){if(!K){$('s').textContent=T.none;return}
    try{const r=await fetch(URL_);if(!r.ok){$('s').textContent=T.none;return}const j=await r.json();const f={};for(const k in j.fields||{})f[k]=val(j.fields[k]);
      $('t').textContent=(f.name?f.name+' · ':'')+'Ferro';
      if(f.end){$('s').textContent=T.end;line.setLatLngs([]);me.remove();return}
      const fl=f.pts||[];const pts=[];for(let i=0;i+1<fl.length;i+=2)if(isFinite(fl[i])&&isFinite(fl[i+1]))pts.push([fl[i],fl[i+1]]);
      line.setLatLngs(pts);if(pts.length){const lp=pts[pts.length-1];me.setLatLng(lp).addTo(m);if(first){m.fitBounds(line.getBounds(),{padding:[30,30],maxZoom:16});first=false}else m.panTo(lp)}
      const ago=Math.max(0,Math.round((Date.now()-(+f.at||0))/60000));
      $('s').textContent=`🔴 ${T.live} · ${((+f.dist||0)/1000).toFixed(2).replace('.',lang==='en'?'.':',')} ${T.km} · ${ago<1?T.now:(lang==='en'?ago+' '+T.min:T.upd+' '+ago+' '+T.min)}`}
    catch(e){$('s').textContent='…'}}
  load();setInterval(load,30000);
})();
