'use strict';
/* ===== Icones pròpies de Ferro =====
   Els emojis que escriu la interfície es canvien, en pintar-se, per icones de línia dibuixades per a Ferro
   (mateix estil que la resta d'icones, i del color del dia). Les imatges per compartir no es toquen.
   Un element amb data-noemo (o un input, textarea, select) es deixa tal qual. */
const EMO_SVG=(()=>{
  const c=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}"/>`,p=d=>`<path d="${d}"/>`;
  const medal=c(12,15,5)+p('M8 3l3 7M16 3l-3 7');
  const cyc=c(6,17,3.5)+c(18,17,3.5)+p('M6 17l4-7h5l3 7M10 10l2 7M13 6h2')+c(15,4,1.5);
  const globe=c(12,12,9)+p('M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18');
  const cal='<rect x="4" y="5" width="16" height="16" rx="2"/>'+p('M4 10h16M9 3v4M15 3v4');
  const timer=c(12,13,8)+p('M12 9v4l2 2M9 2h6');
  const row=p('M3 16c4 2 14 2 18 0M5 20l14-14M15 4l4 4')+c(10,9,1.6);
  const ski=c(16,4,2)+p('M4 18l16 3M8 16l3-6 4 2 2-3M11 10l-2-2');
  const sparkle=p('M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z');
  const heart=p('M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z');
  const M={
    '👊':p('M7 11V8.5a1.5 1.5 0 0 1 3 0V10M10 9.5V7.5a1.5 1.5 0 0 1 3 0V10M13 9.5V8a1.5 1.5 0 0 1 3 0v2M16 10v-.5a1.5 1.5 0 0 1 3 0V14c0 3.5-2.5 6-6 6h-1.5C8 20 5.5 17.5 5.5 14.5V13a2 2 0 0 1 2-2H10a1.5 1.5 0 0 1 0 3H8.5'),
    '💪':p('M5 16c0-5 2-9 5-11l2.5 2.5-2 2 1 2.5c2-2 6-2 8 1 1.5 3-.5 6-5 6H8.5C6.5 19 5 18 5 16z'),
    '❤':heart,'🏋':p('M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11'),
    '▶':'<path d="M8 5v14l11-7z" fill="currentColor"/>','⏸':p('M9 5v14M15 5v14'),
    '📝':p('M5 4h14v16H5zM9 9h6M9 13h6M9 17h3'),'📋':'<rect x="5" y="4" width="14" height="17" rx="2"/>'+p('M9 3h6v3H9zM9 11h6M9 15h4'),
    '🏆':p('M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3'),
    '⏱':timer,'🕒':c(12,12,9)+p('M12 7v5l3 2'),
    '🔥':p('M12 22a7 7 0 0 0 7-7c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8a7 7 0 0 0 7 7z'),
    '⚡':p('M13 2L4 14h7l-1 8 9-12h-7z'),
    '🏃':c(14,4.5,2)+p('M8 21l3-6 3 2v5M11 15l1-6 4 3h3M12 9l-4 1-2 3'),
    '🚶':c(13,4,2)+p('M11 21l2-6 2 2v4M13 15l-1-6-3 2v3M12 9l3 3h2'),
    '🧘':c(12,5,2)+p('M12 8v6M5 12l7-2 7 2M6 19h12M9 14l-3 5M15 14l3 5'),
    '📡':p('M4 18a12 12 0 0 1 12-12M8 18a8 8 0 0 1 8-8M12 18a4 4 0 0 1 4-4')+c(17,18,1),
    '🏠':p('M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z'),
    '🤝':p('M3 11l4-4 4 2 3-2 4 1 3 3M6 13l4 4a1.5 1.5 0 0 0 2-2M9 15l3 3a1.5 1.5 0 0 0 2-2l-2-2M13 15l1 1a1.5 1.5 0 0 0 2-2l-3-3'),
    '🔔':p('M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0'),
    '📥':p('M12 3v10M8 9l4 4 4-4M4 14v5h16v-5'),
    '🏊':c(16,7,2)+p('M4 12l5-3 3 2-3 2M2 17c2 0 2-1 4-1s2 1 4 1 2-1 4-1 2 1 4 1 2-1 4-1'),
    '🎉':p('M4 20l4-11 7 7zM14 4v2M19 5l-1.5 1.5M20 10h-2M12 8c1-2 3-2 4-1M16 12c2-1 3 0 3 1'),
    '🎁':'<rect x="4" y="9" width="16" height="11" rx="1"/>'+p('M3 9h18M12 9v11M12 9c-1-3-5-5-6-3s3 3 6 3c3 0 7-1 6-3s-5 0-6 3'),
    '🌱':p('M12 21v-9M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 14c0-4 3-7 7-7 0 4-3 7-7 7z'),
    '🥇':medal+p('M12 13v4'),'🥈':medal,'🥉':medal,'🏅':medal,
    '🚴':cyc,'🚵':cyc,
    '🚀':p('M12 3c4 2 6 6 5 11l-3 3h-4l-3-3c-1-5 1-9 5-11zM9 17l-2 4M15 17l2 4')+c(12,10,2),
    '🗺':p('M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14'),
    '🔒':'<rect x="5" y="11" width="14" height="10" rx="2"/>'+p('M8 11V7a4 4 0 0 1 8 0v4'),
    '📷':p('M4 8h3l2-3h6l2 3h3v11H4z')+c(12,13,3.5),
    '📲':'<rect x="7" y="3" width="10" height="18" rx="2"/>'+p('M11 18h2'),
    '📍':p('M12 21s-6-6-6-11a6 6 0 0 1 12 0c0 5-6 11-6 11z')+c(12,10,2),
    '📈':p('M3 17l6-6 4 4 8-8M15 7h6v6'),'📅':cal,'🗓':cal,
    '👋':p('M8 13V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v7c0 4-3 7-6 7s-5-2-6-4l-2-4a1.5 1.5 0 0 1 2.5-1.5L8 13'),
    '🎾':c(12,12,9)+p('M5 6c3 3 3 9 0 12M19 6c-3 3-3 9 0 12'),
    '⚽':c(12,12,9)+p('M12 7l4 3-1.5 5h-5L8 10z'),
    '🏀':c(12,12,9)+p('M3 12h18M12 3v18M5.5 5.5c3 3 3 10 0 13M18.5 5.5c-3 3-3 10 0 13'),
    '🏐':c(12,12,9)+p('M12 3c0 5 3 8 8 9M12 12c-4 2-7 2-9 0M12 12c0 4 2 7 5 8'),
    '🎤':'<rect x="9" y="3" width="6" height="11" rx="3"/>'+p('M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6'),
    '🌅':p('M3 18h18M6 18a6 6 0 0 1 12 0M12 4v3M5 9l2 2M19 9l-2 2M8 21h8'),
    '🌇':p('M3 20h18M5 20v-6h4v6M15 20v-9h4v9M9 15a3 3 0 0 1 6 0'),
    '🌄':p('M2 20l7-10 4 6 3-4 6 8z')+c(17,6,2),'⛰':p('M2 20l7-12 4 6 3-4 6 10z'),
    '🧠':p('M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1V5a2 2 0 0 1 3-1z'),
    '🧗':c(15,5,2)+p('M8 3l2 4 4 1 2 5-3 3v5M16 13l3 2M10 7l-3 5 3 3'),
    '🦵':p('M10 3v8l-2 6 1 4h6l-2-3 2-7V3'),
    '🦉':p('M6 5l3 2h6l3-2v9a6 6 0 0 1-12 0z')+c(9.5,11,1.5)+c(14.5,11,1.5)+p('M11 15l1 1 1-1'),
    '🥾':p('M6 3h6v8l6 3c2 1 2 3 2 5v2H4V3zM4 17h16'),'👟':p('M3 15l2-8 4 3 3-1 9 5v3H3zM3 18h18'),
    '🥊':p('M7 20h8v-3c3-1 4-4 4-7a6 6 0 0 0-6-6H9a4 4 0 0 0-4 4v5c0 2 1 3 2 4zM7 17h8'),
    '🥋':p('M8 4l4 3 4-3 3 4-3 2v11H8V10L5 8zM8 13h8'),
    '🤾':c(18,5,2.5)+c(10,5,1.8)+p('M10 8l-1 6 3 3v4M9 14l-3 6M10 9l5-2'),
    '🤸':c(6,6,2)+p('M4 21l5-7 4 2 6-11M9 14l-3-3M13 16l3 5'),
    '💃':c(13,4,2)+p('M12 7l-2 6h6l-2-6M13 7l5-2M12 8L7 6M11 13l-2 8M15 13l2 8'),
    '🐎':p('M5 20v-6c0-4 3-6 7-6l3-4 2 2 3 4-2 2-2-1v9M9 20v-5'),
    '🛶':row,'🚣':row,'🏄':p('M4 20c6-2 12-8 16-16-8 2-14 8-16 16zM7 17l10-10'),
    '🎿':ski,'⛷':ski,'⛸':p('M6 4h5v7l7 3v3H6zM4 20h16M9 17v3M15 17v3'),
    '🙆':c(12,8,4)+p('M4 21a8 8 0 0 1 16 0'),'👤':c(12,8,4)+p('M4 21a8 8 0 0 1 16 0'),
    '🎯':c(12,12,9)+c(12,12,5)+c(12,12,1),
    '🎨':p('M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-1-2 0-3 2-1 3-1c2 0 4-1 4-4 0-5-4-8-9-8z')+c(7.5,11,1)+c(10,7,1)+c(15,7.5,1),
    '🌟':sparkle,'✨':sparkle,'💡':p('M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c1 1 1 2 1 3h6c0-1 0-2 1-3A6 6 0 0 0 12 3z'),
    '🌙':p('M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z'),'🌗':c(12,12,9)+p('M12 3v18'),
    '🌐':globe,'🌍':globe,'⬆':p('M12 19V5M5 12l7-7 7 7'),
    '✅':'<rect x="3" y="3" width="18" height="18" rx="4"/>'+p('M7.5 12.5l3 3L17 9'),
    '👑':p('M3 8l4 4 5-7 5 7 4-4-2 11H5z'),
    '👍':p('M7 11v9H4v-9zM7 11l4-8c2 0 3 1 2 4l-1 3h6c1 0 2 1 2 2l-2 7a2 2 0 0 1-2 1H7'),
    '🏰':p('M4 21V9h3v3h3V9h4v3h3V9h3v12zM10 21v-4h4v4'),'🏗':p('M6 21V4h2v17M8 4l12 3H8M18 7v5M4 21h6'),
    '🔟':'<rect x="3" y="5" width="18" height="14" rx="3"/>'+p('M8 9v6M12 9h3v6h-3z'),
    '🔁':p('M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 0 1-4 4H4'),
    '🔀':p('M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5'),
    '📶':p('M4 20v-3M9 20v-7M14 20V9M19 20V4'),'💨':p('M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h8'),
    '🛠':p('M14.5 6.5a4 4 0 0 1 5-3.5l-2.5 2.5.5 2 2 .5L22 5.5a4 4 0 0 1-5.5 4.5L8 18.5 5.5 16zM3 3l5 5M3 6l3-3'),
    '🚢':p('M3 15h18l-3 5H6zM6 15V9h12v6M12 4v5'),'🚛':p('M2 6h12v10H2zM14 9h4l3 4v3h-7')+c(6,18,2)+c(17,18,2),
    '🗼':p('M12 2v3M9 21l3-16 3 16M7 21h10M10 13h4'),
    '😄':c(12,12,9)+p('M9 10h.01M15 10h.01M8 14a5 5 0 0 0 8 0'),'😮':c(12,12,9)+p('M9 10h.01M15 10h.01')+c(12,15,1.6),
    '🏁':p('M5 21V4M5 4h13l-2 4 2 4H5'),'⏳':p('M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9'),
    '🍎':p('M12 7c-3-2-7 0-7 5 0 4 3 9 5 9 1 0 1.5-.5 2-.5s1 .5 2 .5c2 0 5-5 5-9 0-5-4-7-7-5zM12 7c0-2 1-4 3-4'),
    '⭐':p('M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z'),
    '🩹':'<rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-40 12 12)"/>'+p('M10.5 10.5l.01.01M13.5 13.5l.01.01M13.5 10.5l.01.01M10.5 13.5l.01.01'),
    '📏':'<rect x="2.5" y="8.5" width="19" height="7" rx="1" transform="rotate(-40 12 12)"/>'+p('M7.6 13.4l1.6 1.9M10.2 11.2l1 1.2M12.8 9l1.6 1.9M15.4 6.8l1 1.2'),
    '🧰':'<rect x="3" y="8" width="18" height="12" rx="2"/>'+p('M9 8V5h6v3M3 13h18M10 13v2h4v-2'),
    '⬇':p('M12 4v13M6 11l6 6 6-6M5 21h14'),
    '❄':p('M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9.5 4L12 6.5 14.5 4M9.5 20l2.5-2.5 2.5 2.5'),
    '🧭':c(12,12,9)+p('M15.5 8.5l-2 5-5 2 2-5z'),
    '↗':p('M7 17L17 7M8 7h9v9'),'↔':p('M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4'),
    '💤':p('M4 8h6l-6 7h6M14 4h6l-6 7h6'),
    '🧊':p('M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9'),
    '⚙':c(12,12,3)+p('M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1')+c(12,12,7),
    '👥':c(9,8,3.5)+p('M2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6')+p('M15.5 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c2 .8 3.5 2.6 3.5 5.7'),
    '☁':p('M7 19h10.5a4.5 4.5 0 0 0 .5-9A6 6 0 0 0 6.3 11.5 3.8 3.8 0 0 0 7 19z'),
    '📱':'<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/>'+p('M11 18.5h2'),
    '⚖':p('M12 3v18M7 21h10M4 7h16M4 7l-2.5 6a2.5 2.5 0 0 0 5 0zM20 7l-2.5 6a2.5 2.5 0 0 0 5 0z'),
    '♻':p('M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4'),
    '🪑':p('M7 3v18M7 12h10v9M7 12V3M17 12V9M5 12h14'),
    '💬':p('M4 5h16v11H10l-5 4v-4H4z'),
    '🔄':p('M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4'),
    '🔎':c(10,10,6)+p('M14.5 14.5L20 20'),
    '🚫':c(12,12,9)+p('M5.6 5.6l12.8 12.8'),
    '🔗':p('M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'),
    '📦':p('M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9M8 5.3l8 4.4'),
    '⚠':p('M12 3L2 20h20zM12 10v4M12 17v.01'),
    '🎂':'<rect x="4" y="12" width="16" height="8" rx="1.5"/>'+p('M4 15.5c2 1.5 4 1.5 5.3 0 1.4 1.5 4 1.5 5.4 0 1.3 1.5 3.3 1.5 5.3 0M12 12V8M12 4.5c-.8 1-.8 2 0 2.5.8-.5.8-1.5 0-2.5M3 20h18'),
    '⏹':'<rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor"/>',
    '🐢':p('M5 15a7 5 0 0 1 14 0zM4 15h17l1.5-3M7 15v3M17 15v3M9 10.5l2 4.5M15 10.5l-2 4.5'),
    '😫':c(12,12,9)+p('M8 9l2 1-2 1M16 9l-2 1 2 1M9 17c1-2 5-2 6 0'),
    '😕':c(12,12,9)+p('M9 9.5v.01M15 9.5v.01M9 16.5c2-1.5 4-1.8 6-1'),
    '😐':c(12,12,9)+p('M9 9.5v.01M15 9.5v.01M9 15.5h6'),
    '🙂':c(12,12,9)+p('M9 9.5v.01M15 9.5v.01M8.5 14.5c2 2.5 5 2.5 7 0'),
    '🤩':c(12,12,9)+p('M9 8l.6 1.3 1.4.2-1 1 .2 1.4-1.2-.7-1.2.7.2-1.4-1-1 1.4-.2zM15 8l.6 1.3 1.4.2-1 1 .2 1.4-1.2-.7-1.2.7.2-1.4-1-1 1.4-.2zM8 14.5c2 3 6 3 8 0z'),
    '☀':c(12,12,4)+p('M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'),
  };
  return M})();
const EMO_RE=/(\p{Extended_Pictographic})️?/gu;
const EMO_TEST=/\p{Extended_Pictographic}/u;
function emoEl(ch){const d=EMO_SVG[ch];if(!d)return null;const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','ie');s.setAttribute('aria-hidden','true');s.innerHTML=d;return s}
function emoText(n){if(document.documentElement.classList.contains('ico-emoji'))return;const v=n.nodeValue;if(!v||!EMO_TEST.test(v))return;const par=n.parentNode;if(!par||par.nodeType!==1)return;
  if(par.closest('[data-noemo],textarea,select,option,svg,canvas,title'))return;
  let last=0,any=false;const f=document.createDocumentFragment();v.replace(EMO_RE,(m,ch,i)=>{const el=emoEl(ch);if(!el)return m;any=true;if(i>last)f.appendChild(document.createTextNode(v.slice(last,i)));f.appendChild(el);last=i+m.length;return m});
  if(!any)return;if(last<v.length)f.appendChild(document.createTextNode(v.slice(last)));par.replaceChild(f,n)}
function emoNode(root){if(root.nodeType===3){emoText(root);return}if(root.nodeType!==1)return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const L=[];let n;while(n=w.nextNode())if(EMO_TEST.test(n.nodeValue))L.push(n);L.forEach(emoText)}
(()=>{const mo=new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')emoText(m.target);else m.addedNodes.forEach(emoNode)}});
  const go=()=>{emoNode(document.body);mo.observe(document.body,{childList:true,subtree:true,characterData:true})};
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',go):go()})();
