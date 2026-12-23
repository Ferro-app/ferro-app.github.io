'use strict';
/* ===== Idiomes: català (original), castellà i anglès =====
   La interfície s'escriu en català; aquí es tradueix el text que es pinta (nodes de text i atributs)
   amb els diccionaris I18N.es i I18N.en. Els números es conserven: "Et falten 3 entrenaments" → clau "Et falten # entrenaments". */
const LANGS={ca:'Català',es:'Castellano',en:'English'};
let LANG=(()=>{let l=null;try{l=localStorage.getItem('ferro-lang')}catch(e){}
  if(!l){const n=(navigator.languages&&navigator.languages[0]||navigator.language||'ca').toLowerCase();l=n.startsWith('ca')?'ca':n.startsWith('es')||n.startsWith('gl')||n.startsWith('eu')?'es':n.startsWith('en')?'en':'en'}
  return LANGS[l]?l:'ca'})();
const LOC={ca:'ca-ES',es:'es-ES',en:'en-GB'}[LANG];
document.documentElement.lang=LANG;
const I18N={es:{},en:{}};
const _NUM=/\d+(?:[.,:]\d+)*/g;
const _miss=new Set();
function tKey(s){return s.replace(/\s+/g,' ').trim().replace(_NUM,'#')}
/* paraules planeres en lloc de tecnicismes (Arnau, 23/12): [català, castellà, anglès] */
const PLAIN={'1RM estimat':['Màxim estimat (1RM)','Máximo estimado (1RM)','Estimated max (1RM)'],'Calculadora de 1RM':['Calculadora del màxim (1RM)','Calculadora del máximo (1RM)','Max calculator (1RM)'],
  'Volum':['Pes total','Peso total','Total weight'],'Volum total':['Pes total','Peso total','Total weight'],'Volum:':['Pes total:','Peso total:','Total weight:'],
  'Volum sessió':['Pes total de la sessió','Peso total de la sesión','Session total weight'],'Volum setmanal':['Pes total per setmana','Peso total por semana','Weekly total weight'],
  'Millor sèrie (vol.)':['Millor sèrie (pes × reps)','Mejor serie (peso × reps)','Best set (weight × reps)']};
const _PL={ca:0,es:1,en:2}[LANG];
function t(s){if(s==null)return s;const str=String(s);
  if(LANG==='ca'){const p=PLAIN[str.trim()];return p?str.replace(str.trim(),p[0]):str}
  const m=str.match(/^(\s*)([\s\S]*?)(\s*)$/);const core=m[2];if(!core)return str;
  if(PLAIN[core])return m[1]+PLAIN[core][_PL]+m[3];
  const D=I18N[LANG];let v=D[core];if(v==null&&/\s\s/.test(core))v=D[core.replace(/\s+/g,' ')];if(v!=null)return m[1]+v+m[3];
  const nums=core.match(_NUM);if(nums){const k=tKey(core);v=D[k];if(v!=null){let i=0;return m[1]+v.replace(/#/g,()=>nums[i++]??'#')+m[3]}}
  const pre=core.match(/^([^\p{L}\d]+\s)(\p{L}[\s\S]*)$/u);if(pre){const r=t(pre[2]);if(r!==pre[2])return m[1]+pre[1]+r+m[3]}
  if(core.includes(' · ')){const parts=core.split(' · ');const tp=parts.map(x=>t(x));if(tp.some((x,i)=>x!==parts[i]))return m[1]+tp.join(' · ')+m[3]}
  if(core.includes(', ')&&!/[.!?]$/.test(core)){const parts=core.split(', ');const tp=parts.map(x=>t(x));if(parts.every(x=>x.split(' ').length<=3)&&tp.some((x,i)=>x!==parts[i]))return m[1]+tp.join(', ')+m[3]}
  if(window.FERRO_I18N_DEBUG&&/[a-zàèéíòóú]{3}/i.test(core))_miss.add(tKey(core));
  return str}
function setLang(l){if(!LANGS[l])return;try{localStorage.setItem('ferro-lang',l)}catch(e){}S.settings.lang=l;saveSettings().finally(()=>location.reload())}
/* tradueix el DOM a mesura que es pinta */
const _TATTR=['placeholder','title','aria-label'];
function trNode(root){
  if(root.nodeType===3){trText(root);return}
  if(root.nodeType!==1||root.closest&&root.closest('[data-notr],script,style,textarea'))return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT,{acceptNode:n=>n.nodeType===1?(n.hasAttribute('data-notr')||/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.tagName)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_SKIP):NodeFilter.FILTER_ACCEPT});
  let n;while(n=w.nextNode())trText(n);
  const els=root.querySelectorAll?[root,...root.querySelectorAll('[placeholder],[title],[aria-label]')]:[];
  els.forEach(e=>{if(!e.getAttribute)return;_TATTR.forEach(a=>{const v=e.getAttribute(a);if(v){const tv=t(v);if(tv!==v)e.setAttribute(a,tv)}})})}
function trText(n){const v=n.nodeValue;if(!v||!/[A-Za-zÀ-ÿ]/.test(v)||n._tr===v)return;const tv=t(v);n._tr=tv;if(tv!==v)n.nodeValue=tv}
{
  const mo=new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')trText(m.target);else if(m.type==='attributes')trNode(m.target);else m.addedNodes.forEach(trNode)}});
  const go=()=>{trNode(document.body);mo.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:_TATTR})};
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',go):go();
}
