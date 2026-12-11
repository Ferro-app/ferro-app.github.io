// APK d'Android: mira (com a molt un cop al dia) si a GitHub hi ha una APK més nova i ho avisa a l'inici
const APK_REL='https://api.github.com/repos/Ferro-app/ferro-app.github.io/releases/latest';
const APK_DL='https://github.com/Ferro-app/ferro-app.github.io/releases/latest/download/Ferro.apk';
function apkVer(v){const m=String(v||'').match(/v(\d+)/);return m?+m[1]:0}
async function apkCheck(force){
  if(!IS_APK||!navigator.onLine)return;
  const last=+localStorage.getItem('ferro-apk-chk')||0;if(!force&&Date.now()-last<20*3600e3)return;
  try{const r=await fetch(APK_REL,{headers:{Accept:'application/vnd.github+json'}});if(!r.ok)return;
    const j=await r.json();localStorage.setItem('ferro-apk-chk',String(Date.now()));
    const v=apkVer(j.name||j.tag_name);const had=localStorage.getItem('ferro-apk-new');
    if(v>apkVer(APP_VERSION))localStorage.setItem('ferro-apk-new','v'+v);else localStorage.removeItem('ferro-apk-new');
    if(had!==localStorage.getItem('ferro-apk-new')&&S.ui.tab==='home'&&!S.ui.stack.length&&!S.active)render(true)}catch(e){}
}
function apkBanner(){
  if(!IS_APK)return '';const v=localStorage.getItem('ferro-apk-new');
  if(!v||apkVer(v)<=apkVer(APP_VERSION))return '';
  return `<a class="card banner" href="${APK_DL}" target="_blank" rel="noopener" style="display:flex;gap:10px;align-items:center;text-decoration:none;color:inherit">
    <span style="font-size:24px">⬇️</span><span class="grow"><b>${t('Nova versió de Ferro')} (${esc(v)})</b><br><span class="dim">${t("Toca per descarregar l'APK i instal·la-la a sobre: no perdràs res.")}</span></span></a>`;
}
