'use strict';
/* ===== Programes per començar: força a casa, gimnàs, córrer i nedar =====
   Cada programa crea una carpeta amb les seves rutines. Els valors: [nom anglès, sèries, reps|"8-12"|segons|metres, descans en s] */
const PROGRAMS=[
 {id:'home3',emo:'🏠',n:'Força a casa · principiant',d:'3 dies per setmana, sense material. Alterna A i B (A-B-A una setmana, B-A-B la següent). Quan facis totes les reps amb bona tècnica, puja-les o passa a la variant més difícil.',
  r:[{n:'Casa A',x:[['Squat (Bodyweight)',3,12,60],['Knee Push Ups',3,8,60],['Glute Bridge',3,12,45],['Superman',3,10,45],['Plank',3,30,45],['Lunge',2,8,60]]},
     {n:'Casa B',x:[['Lunge',3,10,60],['Incline Push Ups',3,10,60],['Single Leg Glute Bridge',3,8,45],['Bird Dog',3,8,45],['Side Plank',2,20,30],['Dead Bug',3,10,45],['Wall Sit',2,30,45]]}]},
 {id:'gym3',emo:'🏋️',n:'Gimnàs · cos sencer (3 dies)',d:'El clàssic per començar al gimnàs: cos sencer 3 dies per setmana alternant A i B. Comença lleuger per aprendre la tècnica i puja una mica el pes quan facis el màxim de reps a totes les sèries.',
  r:[{n:'Cos sencer A',x:[['Goblet Squat',3,'8-12',90],['Chest Press (Machine)',3,'8-12',90],['Seated Cable Row - V Grip (Cable)',3,'8-12',90],['Romanian Deadlift (Dumbbell)',3,'8-12',90],['Plank',3,30,45]]},
     {n:'Cos sencer B',x:[['Leg Press (Machine)',3,'10-12',90],['Lat Pulldown (Cable)',3,'8-12',90],['Overhead Press (Dumbbell)',3,'8-12',90],['Hip Thrust (Barbell)',3,'8-12',90],['Bicep Curl (Dumbbell)',2,'10-15',60],['Triceps Rope Pushdown',2,'10-15',60]]}]},
 {id:'gym4',emo:'💪',n:'Gimnàs · tors i cames (4 dies)',d:'Quan ja portes uns mesos: tors i cames dues vegades per setmana (dl tors A, dt cames A, dj tors B, dv cames B).',
  r:[{n:'Tors A',x:[['Bench Press (Barbell)',3,'6-8',120],['Dumbbell Row',3,'8-10',90],['Overhead Press (Dumbbell)',3,'8-10',90],['Lat Pulldown (Cable)',3,'10-12',90],['Lateral Raise (Dumbbell)',2,'12-15',60],['Triceps Rope Pushdown',2,'10-15',60]]},
     {n:'Cames A',x:[['Squat (Barbell)',3,'6-8',150],['Romanian Deadlift (Barbell)',3,'8-10',120],['Leg Extension (Machine)',2,'10-15',60],['Lying Leg Curl (Machine)',2,'10-15',60],['Standing Calf Raise (Machine)',3,'10-15',60],['Hanging Knee Raise',3,'10-12',60]]},
     {n:'Tors B',x:[['Incline Bench Press (Dumbbell)',3,'8-10',90],['Seated Cable Row - V Grip (Cable)',3,'8-12',90],['Pull Up (Band)',3,'6-10',90],['Chest Press (Machine)',2,'10-12',90],['Face Pull',2,'12-15',60],['Bicep Curl (Dumbbell)',2,'10-12',60]]},
     {n:'Cames B',x:[['Deadlift (Barbell)',3,'5',180],['Leg Press (Machine)',3,'10-12',120],['Bulgarian Split Squat',2,'8-10',90],['Hip Thrust (Barbell)',3,'8-12',90],['Standing Calf Raise (Machine)',3,'10-15',60],['Cable Crunch',3,'10-15',60]]}]},
 {id:'run5k',emo:'🏃',n:'Córrer: de 0 a 5 km (9 setmanes)',d:'3 sortides per setmana amb un dia de descans entre elles. Comença amb 5 min caminant ràpid i acaba igual. Els descansos són caminant. Usa el ▶ Mode guiat i t\'avisa de tot. Si una setmana costa, repeteix-la.',
  r:[[1,8,60,90],[2,6,90,120],[3,5,120,120],[4,4,240,120],[5,3,300,180],[6,2,600,180],[7,1,1500,0],[8,1,1680,0],[9,1,1800,0]].map(([w,n,run,walk])=>({n:`5 km · setmana ${w}`,
    x:[['Brisk Walk',1,300,0],['Run Interval',n,run,walk],['Brisk Walk',1,300,0]]}))},
 {id:'swim',emo:'🏊',n:'Nedar · principiant (6 setmanes)',d:'2-3 sessions per setmana a la piscina. Comença amb 100 m molt suaus (pots alternar estils) i descansa a la paret entre sèries. A la setmana 6 nedaràs 600 m seguits en sèries de 200.',
  r:[[1,8,25,45],[2,10,25,40],[3,6,50,45],[4,8,50,40],[5,4,100,60],[6,3,200,60]].map(([w,n,m,rest])=>({n:`Natació · setmana ${w}`,x:[['Swimming',n,m,rest]]}))},
 {id:'lin4',emo:'📈',n:'Periodització lineal · 4 setmanes',d:'Per a qui ja porta mesos al gimnàs. Dos dies per setmana (A i B). Cada setmana puja la intensitat i baixen les reps, i la 4a és de descàrrega. Els pesos surten del teu 1RM estimat; quan acabis, torna a començar amb el 1RM nou.',
  r:[[1,3,8,70,120],[2,4,6,75,150],[3,4,4,82.5,180],[4,3,5,65,120]].flatMap(([w,n,r,p,rs])=>[
     {n:`Setmana ${w} · A`,x:[['Squat (Barbell)',n,r,rs,p],['Bench Press (Barbell)',n,r,rs,p],['Bent Over Row (Barbell)',3,'8-10',90]]},
     {n:`Setmana ${w} · B`,x:[['Deadlift (Barbell)',w===3?3:n,r,rs,p],['Overhead Press (Barbell)',n,r,rs,p],['Lat Pulldown (Cable)',3,'8-12',90]]}])},
 {id:'dup3',emo:'🔀',n:'Periodització ondulant · 3 dies',d:'Cada dia de la setmana treballa una qualitat diferent amb els mateixos exercicis: força (poques reps, molt pes), hipertròfia (més reps) i potència (pes mitjà, molt ràpid). Va bé per no estancar-se. Els pesos surten del teu 1RM estimat.',
  r:[{n:'Dia de força',x:[['Squat (Barbell)',5,4,180,82.5],['Bench Press (Barbell)',5,4,180,82.5],['Bent Over Row (Barbell)',4,6,120]]},
     {n:'Dia d\'hipertròfia',x:[['Squat (Barbell)',4,10,120,67.5],['Bench Press (Barbell)',4,10,120,67.5],['Romanian Deadlift (Barbell)',3,'8-10',120],['Lat Pulldown (Cable)',3,'10-12',90]]},
     {n:'Dia de potència',x:[['Squat (Barbell)',6,3,120,70],['Bench Press (Barbell)',6,3,120,70],['Deadlift (Barbell)',3,3,150,75]]}]},
 {id:'seat',emo:'🪑',n:'Força asseguda (mobilitat reduïda)',d:'Tot es fa assegut, en una cadira estable o la cadira de rodes (frens posats), o a les màquines del gimnàs. 2-3 dies per setmana. Comença amb pesos molt lleugers o una ampolla d\'aigua i puja quan facis totes les reps sense dolor. Si tens una lesió o una condició mèdica, consulta abans un professional.',
  r:[{n:'Assegut A (manuelles)',x:[['Seated Overhead Press (Dumbbell)',3,'8-12',75],['Seated Lateral Raise (Dumbbell)',3,'10-15',60],['Hammer Curl (Dumbbell)',3,'10-12',60],['Seated Triceps Press',3,'10-12',60],['Seated Chair Spinal Twist',2,30,30],['Seated Calf Stretch',2,30,30]]},
     {n:'Assegut B (màquines)',x:[['Chest Press (Machine)',3,'8-12',90],['Lat Pulldown (Cable)',3,'8-12',90],['Seated Row (Machine)',3,'8-12',90],['Seated Shoulder Press (Machine)',2,'10-12',75],['Seated Chest Flys (Cable)',2,'12-15',60],['Seated Incline Curl (Dumbbell)',2,'10-12',60]]}]},
];
/* noms de les rutines dels programes en l'idioma de l'app ("Setmana 2 · A", "5 km · setmana 3") */
function progName(n){const T=window.t;return String(n).replace(/Natació/g,()=>T('Natació')).replace(/([Ss])etmana/g,(m,c)=>{const w=T('Setmana');return c==='s'?w.toLowerCase():w})}
function progRoutine(p,t,folderId,i){
  return {id:'r_'+uid(),name:progName(t.n),folderId,order:S.routines.length+i,notes:t.d||'',exercises:t.x.map(([en,n,v,rest,pct])=>{const id=tplExId(en);if(!id)return null;const e=S.ex.get(id);
    const set=()=>{const s={type:'n',w:null,r:null,t:null,d:null};if(e.type==='dur')s.t=v;else if(e.type==='dist')s.d=v;else if(typeof v==='string'&&v.includes('-')){const [a,b]=v.split('-');s.r=+a;s.r2=+b}else s.r=+v;if(pct)s.pct=pct;return s};
    return {exId:id,notes:pct?`${pct}% ${window.t('del teu 1RM. Si encara no en tens, tria un pes que et deixi 2-3 reps a la reserva.')}`:'',rest:rest??60,ss:null,timer:null,sets:Array.from({length:n},set)}}).filter(Boolean)};
}
async function addProgram(i){
  const p=PROGRAMS[i];let f=S.folders.find(x=>x.name===p.n);
  if(!f){f={id:'f_'+uid(),name:p.n,order:S.folders.length};S.folders.push(f);await DB.put('folders',f)}
  const have=new Set(S.routines.filter(r=>r.folderId===f.id).map(r=>r.name));let k=0;
  for(const t of p.r){if(have.has(t.n)||have.has(progName(t.n)))continue;const r=progRoutine(p,t,f.id,k++);if(t===p.r[0]&&!r.notes)r.notes=p.d;S.routines.push(r);await DB.put('routines',r)}
  return k;
}
function programsHTML(){const has=p=>S.folders.some(f=>f.name===p.n);
  return PROGRAMS.map((p,i)=>{const ex=p.r[0].x.map(([en])=>{const id=tplExId(en);return id?exOf(id).name:''}).filter(Boolean);
    return `<div class="card" style="margin-bottom:10px"><div class="row"><span style="font-size:26px">${p.emo}</span><b class="grow">${esc(p.n)}</b><button class="btn sm ${has(p)?'':'pri'}" data-prog="${i}">${has(p)?'Afegit ✓':'Afegeix'}</button></div>
    <p class="small muted" style="margin:6px 0">${esc(p.d)}</p><div class="small dim"><span data-notr>${p.r.length} ${window.t(p.r.length===1?'rutina':'rutines')} · ${esc(p.r.map(r=>progName(r.n)).slice(0,4).join(' · '))}</span>${p.r.length>4?' …':''}</div></div>`}).join('')}
function bindPrograms(L){L.body.addEventListener('click',async e=>{const b=e.target.closest('[data-prog]');if(!b)return;const n=await addProgram(+b.dataset.prog);b.textContent='Afegit ✓';b.classList.remove('pri');toast(n?'Programa afegit ✓ El tens a Rutines':'Ja el tenies');render(true)})}
