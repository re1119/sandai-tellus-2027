(async () => {
const $ = s => document.querySelector(s), app = $('#app'), over = $('#over'), card = $('#card');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const I = {
  cal:'<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  down:'<path d="m6 9.5 6 6 6-6"/>', plus:'<path d="M12 5v14M5 12h14"/>', bag:'<path d="M5 8.5h14l-1 11.500H6zM9 8.500V7a3 3 0 0 1 6 0v1.500"/>', list:'<path d="M9.500 6.500H19M9.500 12H19M9.500 17.500H19M4.500 6.500l1 1 1.800-2M4.500 12l1 1 1.800-2M4.500 17.500l1 1 1.800-2"/>', yen:'<path d="m6 4 6 8 6-8M12 12v8M7.5 12.5h9M7.5 16h9"/>', x:'<path d="M6 6l12 12M18 6 6 18"/>',
  pin:'<path d="M12 21s6.5-6.1 6.5-11.3A6.5 6.5 0 0 0 5.500 9.700C5.500 14.900 12 21 12 21Z"/><circle cx="12" cy="9.700" r="2.300"/>',
  walk:'<circle cx="13" cy="4.500" r="1.700"/><path d="m9 21 2.500-6.500L9.500 12l1-4.500 3 1 1.500 2.500 2.500 1M11.500 14.500 15 17l1 4M10.500 7.500 7.500 9 7 12"/>',
  train:'<rect x="5.500" y="3.500" width="13" height="13.500" rx="3"/><path d="M5.500 11h13M8 20.500l1.800-3.500M16 20.500 14.200 17"/><circle cx="9" cy="14" r=".6"/><circle cx="15" cy="14" r=".6"/>',
  bus:'<rect x="4.500" y="4.500" width="15" height="13" rx="2"/><path d="M4.500 11.500h15M7.500 17.500V20M16.500 17.500V20M12 4.500v7"/>',
  ropeway:'<path d="M3 6.500 21 3.500M12 5v4"/><rect x="5.500" y="9" width="13" height="10.500" rx="2.500"/><path d="M5.500 14h13M12 9v5"/>',
  car:'<path d="M4 16.500v-4l2-5a1.500 1.500 0 0 1 1.400-1h9.200a1.500 1.500 0 0 1 1.400 1l2 5v4ZM4.500 12h15M6.500 16.500V19M17.500 16.500V19"/>',
  man:'<circle cx="12" cy="5" r="2.300"/><path d="M8.700 9.500h6.600l-.900 4.700h-1.100l-.400 4h-1.800l-.400-4H9.600zM6 16.300c-1.600.5-2.700 1.200-2.700 2 0 1.500 3.900 2.700 8.700 2.700s8.700-1.200 8.700-2.700c0-.8-1.100-1.500-2.700-2"/>',
  plane:'<path d="M3 13.500 21 6l-4.500 12.500-4-4.500-4.500 4v-5Z"/>' };
const ic = n => `<i><svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg></i>`;
document.querySelectorAll('i[data-i]').forEach(e => e.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${I[e.dataset.i]}</svg>`);
const LS = { get(k){ try { return localStorage.getItem(k) } catch { return null } }, set(k,v){ try { localStorage.setItem(k,v) } catch {} } };

const T = await (await fetch('data/trip.json?v=112')).json();
let BK = null, MINE = null;
async function unlock(){
  const k = (location.hash.match(/k=([\w-]{40,})/) || [])[1] || LS.get('stm-k'); if (!k) return;
  try {
    const b = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')), c => c.charCodeAt(0));
    const e = await (await fetch('data/bookings.enc.json?v=11')).json();
    const key = await crypto.subtle.importKey('raw', b(k + '='), 'AES-GCM', false, ['decrypt']);
    BK = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM', iv:b(e.iv)}, key, b(e.ct))));
    const x = BK.find(b => b._); if (x) { BK._sync = x.sync; BK._seed = x.seed } LS.set('stm-k', k);
  } catch { BK = null }
}
/* 圓圓自己的連結多帶一把鑰匙：保險、eSIM、預算、購物清單只有她看得到 */
async function unlockMine(){ const p = (location.hash.match(/[#&]p=([\w-]{40,})/) || [])[1] || LS.get('stm-p'); if (!p) return; const b = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')), c => c.charCodeAt(0));
  try { const key = await crypto.subtle.importKey('raw',b(p+'='),'AES-GCM',false,['decrypt']), get = async n => { const e = await (await fetch('data/'+n+'.enc.json?v=119')).json(); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b(e.iv)},key,b(e.ct)))) }; MINE = await get('mine'); MINE.pics = () => get('pics'); LS.set('stm-p',p) } catch { MINE = null } }
await unlock(); await unlockMine();
/* ---------- 可拖動的雪地圖（MapLibre + OpenStreetMap） ---------- */
const CAT = {air:['機場','#2A6E7C'],st:['車站','#1F5F8B'],eat:['吃','#C2502A'],see:['看','#3B7A4E'],spa:['泡湯','#A03E74'],stay:['住','#5B4A9C'],buy:['買','#A87400']};
const MODE = {train:'#1F5F8B',bus:'#85502F',car:'#85502F',ropeway:'#6B4C8A',plane:'#1F5F8B',walk:'#85502F'};
let st = {d:-1,p:0,s:-1};
const day = () => T.days[st.d], part = () => day().parts[st.p], stop = () => part().stops[st.s];
const flat = T.days.flatMap((d,di) => d.parts.flatMap((p,pi) => p.stops.map((_,si) => ({d:di,p:pi,s:si}))));
const R2 = Math.PI/180, dist = (a,b) => { const x = (b[0]-a[0])*Math.cos((a[1]+b[1])/2*R2)*111320, y = (b[1]-a[1])*110950; return Math.hypot(x,y) };
const brg = (a,b) => (Math.atan2((b[0]-a[0])*Math.cos(a[1]*R2), b[1]-a[1])/R2+360)%360, angd = (a,b) => ((b-a+540)%360)-180;
/* 三選一的餐：點哪家、選哪家，那一站的位置和前後走的路就跟著換 */
const EAT = (() => { try { return JSON.parse(LS.get('stm-eat')) || {} } catch { return {} } })();
const altOf = (o,i) => i===st.s && st.a != null ? st.a : EAT[o.id] ?? 0;
function settle(){ if (st.d < 0) return; const s = part().stops; s.forEach((o,i) => { if (!o.alts) return; const a = o.alts[altOf(o,i)], n = s[i+1]; o.ll = a.ll; o.w = a.w; o.q = a.q; if (n && o.alts.some(x => x.out)) n.w = a.out }) }
const altC = a => a.w && T.walk[a.w] ? {m:'walk',c:T.walk[a.w].c,k:a.w} : a.g && T.geo[a.g] ? {m:a.m,c:[...T.geo[a.g]].reverse(),k:a.g} : null;
let map, mapReady, marks = [], amk = [], bmk = [], chips = [], me = null, meMk = null, nav = null, curKey = '';

function pic(w,h,f){ const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c.getContext('2d').getImageData(0,0,w,h) }
function style(){
  const om = 'om', L = [];
  const Z = (...a) => ['interpolate',['exponential',1.5],['zoom'],...a];
  L.push({id:'bg',type:'background',paint:{'background-color':'#F7F8F6'}});
  L.push({id:'hill',type:'hillshade',source:'dem',maxzoom:16,paint:{'hillshade-exaggeration':['interpolate',['linear'],['zoom'],8,.55,14,.4],'hillshade-shadow-color':'#7F877D','hillshade-highlight-color':'#FFFFFF','hillshade-accent-color':'#B9BEB5','hillshade-illumination-direction':315}});
  L.push({id:'wood',type:'fill',source:om,'source-layer':'landcover',minzoom:11,filter:['==',['get','class'],'wood'],paint:{'fill-pattern':'trees','fill-opacity':['interpolate',['linear'],['zoom'],11,.35,14,.8]}});
  L.push({id:'park',type:'fill',source:om,'source-layer':'park',minzoom:13,paint:{'fill-color':'#EEF1EB','fill-opacity':.5}});
  L.push({id:'water',type:'fill',source:om,'source-layer':'water',paint:{'fill-color':'#DCE6EA'}});
  L.push({id:'wave',type:'fill',source:om,'source-layer':'water',minzoom:12,paint:{'fill-pattern':'wave'}});
  L.push({id:'shore',type:'line',source:om,'source-layer':'water',minzoom:11,paint:{'line-color':'#8F9A9B','line-width':1}});
  L.push({id:'stream',type:'line',source:om,'source-layer':'waterway',minzoom:12,paint:{'line-color':'#C3D2D8','line-width':Z(12,.6,17,4)}});
  const veh = ['in',['get','class'],['literal',['motorway','trunk','primary','secondary','tertiary','minor','service','track']]];
  const w = k => Z(10,['match',['get','class'],['motorway','trunk','primary'],1.2*k,.4*k],14,['match',['get','class'],['motorway','trunk','primary'],5*k,['secondary','tertiary'],4*k,2*k],18,['match',['get','class'],['motorway','trunk','primary'],34*k,['secondary','tertiary'],26*k,['service','track'],9*k,16*k]);
  L.push({id:'path',type:'line',source:om,'source-layer':'transportation',minzoom:15,filter:['==',['get','class'],'path'],paint:{'line-color':'#B4B8AF','line-width':Z(15,.8,19,3),'line-dasharray':[3,2]}});
  L.push({id:'rdc',type:'line',source:om,'source-layer':'transportation',minzoom:9,filter:veh,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#AEB2A9','line-width':w(1.18)}});
  L.push({id:'rd',type:'line',source:om,'source-layer':'transportation',minzoom:11,filter:veh,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#F1F2EF','line-width':w(1)}});
  L.push({id:'rail',type:'line',source:om,'source-layer':'transportation',minzoom:9,filter:['==',['get','class'],'rail'],paint:{'line-color':'#8D9189','line-width':Z(9,.7,14,1.6,18,4)}});
  L.push({id:'rail2',type:'line',source:om,'source-layer':'transportation',minzoom:13,filter:['==',['get','class'],'rail'],paint:{'line-color':'#fff','line-width':Z(13,.6,18,2.4),'line-dasharray':[4,4]}});
  L.push({id:'bsh',type:'fill',source:om,'source-layer':'building',minzoom:14,paint:{'fill-color':'#C6CAC1','fill-translate':[2.5,3.5],'fill-opacity':.8}});
  L.push({id:'bld',type:'fill',source:om,'source-layer':'building',minzoom:14,paint:{'fill-color':'#FEFEFD','fill-outline-color':'#8A8E85'}});
  L.push({id:'b3d',type:'fill-extrusion',source:om,'source-layer':'building',minzoom:15,layout:{visibility:'none'},paint:{'fill-extrusion-color':['interpolate',['linear'],['coalesce',['get','render_height'],6],4,'#FFFFFF',30,'#F1F2EF'],'fill-extrusion-height':['min',['coalesce',['get','render_height'],6],24],'fill-extrusion-opacity':.93,'fill-extrusion-vertical-gradient':true}});
  L.push({id:'b3o',type:'line',source:om,'source-layer':'building',minzoom:15,layout:{visibility:'none'},paint:{'line-color':'#7E837A','line-width':1.1}});
  return {version:8,glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',light:{anchor:'map',position:[1.4,215,42],color:'#fff',intensity:.26},
    sources:{om:{type:'vector',url:'https://tiles.openfreemap.org/planet'},dem:{type:'raster-dem',tiles:['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],encoding:'terrarium',tileSize:256,maxzoom:13},
      rt:{type:'geojson',data:fc([])},acc:{type:'geojson',data:fc([])},nv:{type:'geojson',data:fc([])}},layers:L};
}
const fc = f => ({type:'FeatureCollection',features:f}), ln = (c,p={}) => ({type:'Feature',properties:p,geometry:{type:'LineString',coordinates:c}});
function initMap(){
  if (mapReady) return mapReady;
  map = new maplibregl.Map({container:'map',style:style(),center:[140.88,38.262],zoom:14,maxPitch:75,minZoom:6,maxZoom:20,attributionControl:false,localIdeographFontFamily:'"Noto Serif TC","Noto Serif JP",serif',fadeDuration:150,pitchWithRotate:false});
  map.addControl(new maplibregl.AttributionControl({compact:true,customAttribution:'<a href="https://openfreemap.org">OpenFreeMap</a> © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}),'bottom-left');
  map.once('load', () => document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'));
  map.touchZoomRotate.disableRotation(); map.dragRotate.disable();
  map.on('styleimagemissing', e => { if (map.hasImage(e.id)) return;
    if (e.id==='trees') { let s = 7; const rnd = () => (s = s*16807%2147483647)/2147483647; map.addImage('trees', pic(192,192,g => { g.strokeStyle = '#8F958A'; g.lineWidth = 1.3; for (let i=0;i<26;i++){ const x = 8+rnd()*176, y = 16+rnd()*170, h = 9+rnd()*8; g.beginPath(); g.moveTo(x,y-h); g.lineTo(x-h*.34,y); g.lineTo(x+h*.34,y); g.closePath(); g.fillStyle = '#FBFCFA'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(x+h*.1,y-h*.7); g.lineTo(x+h*.26,y-1); g.stroke() } }),{pixelRatio:2}) }
    if (e.id==='wave') { let s = 11; const rnd = () => (s = s*16807%2147483647)/2147483647; map.addImage('wave', pic(256,256,g => { g.strokeStyle = 'rgba(143,170,180,.55)'; g.lineWidth = 1.4; for (let i=0;i<22;i++){ const x = 6+rnd()*210, y = 6+rnd()*244, w = 12+rnd()*22; g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+w/2,y-2,x+w,y); g.stroke() } }),{pixelRatio:2}) }
    if (e.id==='chev') map.addImage('chev', pic(48,48,g => { g.strokeStyle = '#7A4A00'; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(17,11); g.lineTo(31,24); g.lineTo(17,37); g.stroke() }),{pixelRatio:2});
  });
  return mapReady = new Promise(ok => map.once('style.load', () => {
    const P = (...a) => ['interpolate',['linear'],['zoom'],...a], on = ['boolean',['get','on'],false], op = ['case',['get','dim'],.45,1];
    const m = (...k) => ['in',['get','m'],['literal',k]], add = (id,f,paint,cap='round') => map.addLayer({id,type:'line',source:'rt',filter:f,layout:{'line-cap':cap,'line-join':'round'},paint});
    add('r-glow',['==',['get','on'],true],{'line-color':'#F6C98A','line-width':20,'line-blur':10,'line-opacity':.75});
    add('r-case',['has','m'],{'line-color':'#fff','line-width':P(8,5,14,9.5),'line-opacity':.94});
    add('r-bus',m('bus','car'),{'line-color':MODE.bus,'line-width':P(8,2.6,14,4.4),'line-opacity':op});
    add('r-train',m('train'),{'line-color':MODE.train,'line-width':P(8,3,14,5.6),'line-opacity':op},'butt');
    add('r-train2',m('train'),{'line-color':'#fff','line-width':P(8,1.1,14,2.3),'line-dasharray':[3,3]},'butt');
    add('r-rope',m('ropeway'),{'line-color':MODE.ropeway,'line-width':4,'line-dasharray':[3,1.8],'line-opacity':op},'butt');
    add('r-walk',m('walk'),{'line-color':MODE.walk,'line-width':P(12,3,16,5.2),'line-dasharray':[.01,1.7],'line-opacity':op});
    map.addLayer({id:'acc',type:'fill',source:'acc',paint:{'fill-color':'#2F7BE5','fill-opacity':.13}});
    map.addLayer({id:'nv-c',type:'line',source:'nv',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#fff','line-width':P(15,13,19,48)}});
    map.addLayer({id:'nv',type:'line',source:'nv',filter:['!',['get','done']],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#F7B92E','line-width':P(15,8.5,19,36)}});
    map.addLayer({id:'nv-d',type:'line',source:'nv',filter:['get','done'],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#D9DBD5','line-width':P(15,8.5,19,36)}});
    map.addLayer({id:'nv-a',type:'symbol',source:'nv',filter:['!',['get','done']],layout:{'symbol-placement':'line','symbol-spacing':62,'icon-image':'chev','icon-size':P(15,.4,19,1.3),'icon-allow-overlap':true,'icon-rotation-alignment':'map','icon-pitch-alignment':'map'}});
    const tx = {'text-color':'#4B5048','text-halo-color':'#F8F9F7','text-halo-width':2.2};
    map.addLayer({id:'t-road',type:'symbol',source:'om','source-layer':'transportation_name',minzoom:13.5,layout:{'symbol-placement':'line','text-field':['coalesce',['get','name:ja'],['get','name']],'text-font':['Noto Sans Regular'],'text-size':P(14,11,18,15),'text-letter-spacing':.08,'symbol-spacing':320},paint:tx});
    map.addLayer({id:'t-poi',type:'symbol',source:'om','source-layer':'poi',minzoom:16.2,filter:['all',['has','name'],['in',['get','class'],['literal',['restaurant','cafe','fast_food','bar','beer','shop','grocery','bakery','ice_cream','lodging','railway','attraction','museum','place_of_worship','convenience','clothing_store','library','post','toilets']]]],layout:{'text-field':['coalesce',['get','name:ja'],['get','name']],'text-font':['Noto Sans Regular'],'text-size':11.5,'text-max-width':8,'symbol-sort-key':['coalesce',['get','rank'],99],'text-padding':8},paint:{...tx,'text-color':'#5E635A'}});
    map.addLayer({id:'t-place',type:'symbol',source:'om','source-layer':'place',maxzoom:14,filter:['in',['get','class'],['literal',['city','town','village']]],layout:{'text-field':['coalesce',['get','name:ja'],['get','name']],'text-font':['Noto Sans Regular'],'text-size':['match',['get','class'],'city',16,'town',13.5,11.5],'text-padding':10},paint:tx});
    map.on('moveend', chipsPlace); map.on('idle', chipsPlace); map.on('zoom', zoomCls); map.on('click', e => { if (!$('#days').hidden) return menu(false); if (nav) return; const q = e.point, h = map.queryRenderedFeatures([[q.x-13,q.y-13],[q.x+13,q.y+13]],{layers:['r-bus','r-train','r-rope']})[0]; if (h && h.properties.j >= 0) return go({d:st.d,p:st.p,s:h.properties.s,f:h.properties.j}); if (st.s >= 0) go({...st,s:-1}) });
    map.on('dragstart', () => { if (nav) { nav.follow = false; $('#nrec').hidden = false } if (me) me.follow = false, $('#loc').setAttribute('aria-pressed','false') });
    ok();
  }));
}
function zoomCls(){ const z = map.getZoom(), z0 = map._z0||14; $('#map').classList.toggle('far', z < z0-1.6); $('#map').classList.toggle('mini', z < z0-3.4) }
function sketch(p){ const id = 'sk', key = p && p.img || ''; if (map._sk === key) return; map._sk = key; if (map.getLayer(id)) { map.removeLayer(id); map.removeSource(id) } if (!key) return;
  map.addSource(id,{type:'image',url:`maps/${key}.webp`,coordinates:p.cn}); map.addLayer({id,type:'raster',source:id,paint:{'raster-opacity':['interpolate',['linear'],['zoom'],11.5,0,13,1],'raster-fade-duration':0,'raster-resampling':'linear'}},'b3d') }
function pad(){ const H = app.clientHeight, W = app.clientWidth; const b = card.hidden ? 142 : Math.min(H*.72, H-card.offsetTop+14); return card.hidden ? {top:Math.min(126,H*.17),bottom:b,left:34,right:34} : {top:Math.min(120,H*.16),bottom:b,left:46,right:W>360?62:40} }
const segs = () => { const s = part().stops, o = []; s.forEach((x,i) => { if (x.alts && i===st.s) x.alts.forEach((a,q) => { const g = altC(a); if (g) o.push({...g,s:i,alt:q}) }); else if (x.w && T.walk[x.w]) o.push({m:'walk',c:T.walk[x.w].c,s:i,k:x.w}); (x.ri||[]).forEach((r,j) => { if (r.g && T.geo[r.g]) o.push({m:r.i,c:r.rv ? [...T.geo[r.g]].reverse() : T.geo[r.g],s:i,r,k:r.g,j}) }) }); return o };
async function showDay(fly){
  await initMap(); if (st.d < 0) return; const p = part(), sel = st.s, F = sel >= 0 && st.f != null ? st.f : -1, sk = sel >= 0 && F < 0 && p.stops[sel].sk, k = st.d+'/'+st.p+(sk ? '/x' : ''), fresh = curKey !== k; curKey = k;
  sketch(sk || p); const seen = new Set(), sg = segs();
  const AL = sel >= 0 && F < 0 && p.stops[sel].alts; const isOn = g => g.s===sel && (F < 0 || g.j===F) && (g.alt==null || st.a==null || g.alt===st.a); const sorted = [...sg].sort((a,b) => isOn(a)-isOn(b));
  map.getSource('rt').setData(fc(sorted.filter(g => { const a = isOn(g), id = g.k+a; if (seen.has(id)) return false; seen.add(id); return true }).map(g => ln(g.c,{m:g.m,on:isOn(g),dim:sel>=0&&!isOn(g),s:g.s,j:g.j ?? -1}))));
  marks.forEach(m => m.remove()); marks = p.stops.map((o,i) => { const e = document.createElement('div'); const up = o.lab[1] < 0; e.className = `mk ${up?'up':'dn'} ${o.lab[2]||'c'} ${i===sel?'sel':''}`; e.style.setProperty('--c', CAT[o.cat][1]); const ph = Snap.has(o.id); if (ph) e.classList.add('ph'); if (ph && Snap.last(o.id)) e.classList.add('got'); e.innerHTML = `<button aria-label="${esc(o.name)}"><i class="dot">${ph ? `<img src="${Snap.face(o.id)}" alt=""><u>${i+1}</u>` : i+1}</i><span class="nm"><b>${esc(o.alts && EAT[o.id] != null ? o.alts[EAT[o.id]].sh : o.sh||o.name)}</b><small>${esc(o.t)}${o.alts && EAT[o.id] == null ? '・選一家' : ''}</small></span></button>`; if (i===sel && AL) e.style.display = 'none'; if (AL && i!==sel-1) e.classList.add('dm'); e.firstChild.onclick = ev => { ev.stopPropagation(); if (nav) return; go({...st,s:i}) }; return new maplibregl.Marker({element:e,anchor:'center',opacityWhenCovered:'1'}).setLngLat(o.ll).addTo(map) });
  amk.forEach(m => m.remove()); amk = AL ? AL.map((a,k) => { const e = document.createElement('div'), near = AL.slice(0,k).filter(b => dist(b.ll,a.ll) < 16).length; e.className = `mk al up c ${k===st.a?'sel':''}`; e.style.setProperty('--c',CAT.eat[1]); e.innerHTML = `<button aria-label="${esc(a.name)}"><i class="dot">${'ABC'[k]}</i><span class="nm"><b>${esc(a.sh)}</b></span></button>`; e.firstChild.onclick = ev => { ev.stopPropagation(); if (!nav) go({d:st.d,p:st.p,s:sel,a:k}) }; return new maplibregl.Marker({element:e,anchor:'center',opacityWhenCovered:'1',offset:[near*30,0]}).setLngLat(a.ll).addTo(map) }) : [];
  bmk.forEach(m => m.remove()); bmk = shopPins(p).map(a => { const e = document.createElement('div'); e.className = 'bpin'; e.innerHTML = `<button aria-label="${esc(a.n)}">${ic('bag')}<b>${esc(a.n)}</b></button>`; e.firstChild.onclick = ev => { ev.stopPropagation(); if (!nav) go({d:st.d,p:st.p,s:p.stops.findIndex(o => o.id===a.s)}) }; return new maplibregl.Marker({element:e,anchor:'bottom',opacityWhenCovered:'1'}).setLngLat(a.ll).addTo(map) });
  chips.forEach(c => c.mk.remove()); const list = sg.filter(g => g.r && (sel < 0 || isOn(g))); const byk = new Set();
  chips = list.filter(g => { const id = g.k+g.r.dep; if (byk.has(id)) return false; byk.add(id); return true }).map(g => { const e = document.createElement('div'); e.className = 'chip2'; e.tabIndex = 0; e.onclick = ev => { ev.stopPropagation(); if (!nav) go({d:st.d,p:st.p,s:g.s,f:g.j}) }; e.onkeydown = ev => { if (ev.key==='Enter') e.onclick(ev) }; e.style.setProperty('--c', MODE[g.m]); const tt = /^\d/.test(g.r.dep) ? `${g.r.dep}${/^\d/.test(g.r.arr)?'→'+g.r.arr:''}` : g.r.arr; e.innerHTML = `${ic(g.m)}<b>${esc(g.r.no.replace(/（.*?）/,''))}</b><em>${esc(tt.replace(' 起',''))}</em>`; return {e,c:g.c,mk:new maplibregl.Marker({element:e,anchor:'center',opacityWhenCovered:'1'}).setLngLat(g.c[0]).addTo(map)} }); chips.forEach(c => { c.e.setAttribute('role','button'); c.e.setAttribute('aria-label',c.e.textContent+'，看路線') });
  document.querySelectorAll('.mk.sel').forEach(e => e.style.zIndex = 5);
  const cam = {bearing:(sk ? sk.b : p.b)||0,pitch:p.ter&&!sk?50:0,duration:fly&&!fresh?700:0,essential:true};
  map.setTerrain(p.ter && sel < 0 ? {source:'dem',exaggeration:1.25} : null);
  const fg = F >= 0 && sg.find(isOn);
  if (fg) { const b = new maplibregl.LngLatBounds(); fg.c.forEach(c => b.extend(c)); const P = pad(), c = map.cameraForBounds(b,{padding:{top:P.top+14,bottom:P.bottom+22,left:44,right:78},bearing:0,maxZoom:16}); map.easeTo({...c,bearing:0,pitch:0,duration:fly&&!fresh?700:0,essential:true}); map._z0 = c.zoom }
  else if (AL) { const b = new maplibregl.LngLatBounds(), P = pad(); (st.a==null ? AL.filter(a => !a.how) : [AL[st.a]]).forEach(a => { b.extend(a.ll); const g = altC(a); if (g) g.c.forEach(c => b.extend(c)) }); const c = map.cameraForBounds(b,{padding:{top:P.top+34,bottom:P.bottom+18,left:52,right:78},bearing:cam.bearing,maxZoom:17.2}); map.easeTo({...c,...cam,pitch:0}); map._z0 = c.zoom }
  else if (sel >= 0) { const o = p.stops[sel], P = pad(), g = sg.find(x => x.s===sel && x.m==='walk'); let z = p.ter ? 13.6 : 16.6; if (g && !p.ter) { const L = T.walk[g.k].m; z = L > 1200 ? 15.3 : L > 600 ? 15.9 : 16.6 } else if (!p.ter) z = 16;
    map.easeTo({center:o.ll,zoom:z,offset:[0,(P.top-P.bottom)/2+18],...cam});  }
  else { const b = new maplibregl.LngLatBounds(); const near = p.stops.filter(o => !o.far); near.forEach(o => b.extend(o.ll)); sg.filter(g => (g.m==='walk'&&g.s>0)||g.m==='ropeway').forEach(g => g.c.forEach(c => dist(c,near[0].ll) < 9000 && b.extend(c)));
    const c = map.cameraForBounds(b,{padding:pad(),bearing:cam.bearing,maxZoom:16.6}); map.easeTo({...c,...cam,zoom:Math.min(c.zoom,16.6)-(p.ter?.45:sg.some(g => g.r)?.22:0)}); map._z0 = c.zoom }
  zoomCls(); setTimeout(chipsPlace, cam.duration+60);
}
/* 把班次標籤放在畫面看得到的那一段路線中間，避開地點名稱 */
/* 地點名稱自己找空位：先照原本的方向，撞到別的圓點、名稱或按鈕就換邊 */
function labelsFit(){ const W = app.clientWidth, B = btnBox(), sel = st.s, hit = (a,b) => Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
  const IT = marks.map((m,i) => ({m,o:part().stops[i],on:i===sel,ph:Snap.has(part().stops[i].id)})).filter(q => q.m.getElement().style.display !== 'none').concat(amk.map((m,k) => ({m,o:{lab:[0,-50,'c']},on:k===st.a,al:1})));
  const P = IT.map(q => { const v = map.project(q.m.getLngLat()), f = q.m.getOffset(); return {x:v.x+f.x,y:v.y+f.y} }), dots = P.map((q,i) => { const r = IT[i].on ? 24 : IT[i].ph ? 21 : 15; return [q.x-r,q.y-r,q.x+r,q.y+r] }), done = [];
  IT.map((m,i) => i).sort((a,b) => IT[b].on-IT[a].on || !!IT[b].al-!!IT[a].al || a-b).forEach(i => { const e = IT[i].m.getElement(), n = e.querySelector('.nm'), o = IT[i].o, u0 = o.lab[1] < 0 ? 'up' : 'dn', s0 = o.lab[2] || 'c', w = n.offsetWidth, h = n.offsetHeight, q = P[i], g = IT[i].on ? 29 : IT[i].ph ? 25 : 19; if (!w) return; let best = null;
    for (const u of ['up','dn']) for (const s of ['c','l','r']) { let x = s==='c' ? q.x-w/2 : s==='l' ? q.x-15 : q.x+15-w, d = 0; const y = u==='up' ? q.y-g-h : q.y+g; const on = q.x > 4 && q.x < W-4; if (on && x < 8) d = 8-x; if (on && x+w > W-8) d = W-8-x-w; if (Math.abs(d) > w-24) d = 0; x += d; const R = [x,y,x+w,y+h];
      let c = (u!==u0)*60+(s!==s0)*30+Math.abs(d); dots.forEach((b,k) => { if (k!==i) c += hit(R,b)*3 }); done.forEach(b => c += hit(R,b)*2); B.forEach(b => c += hit(R,b)*3); if (y < 66) c += 400; if (!best || c < best.c) best = {c,u,s,d,R} }
    e.classList.remove('up','dn','c','l','r'); e.classList.add(best.u,best.s); n.style.marginLeft = best.d && best.s!=='r' ? best.d+'px' : ''; n.style.marginRight = best.d && best.s==='r' ? -best.d+'px' : ''; const area = w*h, cov = done.reduce((t,b) => t+hit(best.R,b),0)+(dots.some((b,k) => k!==i && hit(best.R,b) > 170) ? 1e6 : 0); const hid = !IT[i].on && cov > area*(IT[i].al ? .5 : .22); n.style.visibility = hid ? 'hidden' : ''; if (!hid) done.push(best.R) }) }
const btnBox = () => { const A = app.getBoundingClientRect(); return ['#loc','#nb','#pick','#parts','#snapb','#from'].map(s => $(s).getBoundingClientRect()).filter(r => r.width).map(r => [r.left-A.left-6,r.top-A.top-6,r.right-A.left+6,r.bottom-A.top+6]) };
function chipsPlace(){ if (nav || st.d < 0) return; labelsFit(); const W = app.clientWidth, H = card.hidden ? app.clientHeight-92 : card.offsetTop, box = btnBox().concat(marks.concat(amk).filter(m => m.getElement().style.display !== 'none').flatMap(m => { const r = m.getElement().querySelector('.nm').getBoundingClientRect(), d = m.getElement().querySelector('.dot').getBoundingClientRect(), a = app.getBoundingClientRect(); return [r,d].map(q => [q.left-a.left-3,q.top-a.top-3,q.right-a.left+3,q.bottom-a.top+3]) }));
  chips.forEach(o => { const P = o.c.map(q => map.project(q)), S = []; for (let i=1;i<P.length;i++){ const a = P[i-1], b = P[i], L = Math.hypot(b.x-a.x,b.y-a.y), n = Math.min(60,Math.max(1,Math.ceil(L/14))); for (let k=0;k<n;k++){ const t = (k+.5)/n, x = a.x+(b.x-a.x)*t, y = a.y+(b.y-a.y)*t; if (x > 8 && x < W-8 && y > 72 && y < H-14) S.push([x,y]) } }
    const w = (o.e.offsetWidth||150)/2+3, h = 17; let best = null, bd = 1e9; const mid = S.length/2;
    S.forEach((q,i) => { for (const [dx,dy] of [[0,0],[0,-26],[0,26],[w+8,0],[-w-8,0]]) { const x = Math.min(W-w-6,Math.max(w+6,q[0]+dx)), y = q[1]+dy; if (y < 80 || y > H-20 || box.some(b => x-w < b[2] && x+w > b[0] && y-h < b[3] && y+h > b[1])) continue; const c = Math.abs(i-mid)/S.length*60+Math.abs(dy)*.5+Math.abs(dx)*.25+Math.abs(x-q[0]-dx)*.4; if (c < bd) { bd = c; best = [x,y] } } });
    o.e.style.visibility = best ? 'visible' : 'hidden'; if (best) { box.push([best[0]-w,best[1]-h,best[0]+w,best[1]+h]); o.mk.setLngLat(map.unproject(best)) } }) }

/* ---------- 定位 ---------- */
const LOC = {watch:null,head:null};
function circle(c,r){ const o = []; for (let i=0;i<=48;i++){ const a = i/48*2*Math.PI; o.push([c[0]+Math.cos(a)*r/111320/Math.cos(c[1]*R2),c[1]+Math.sin(a)*r/110950]) } return {type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[o]}} }
function puck(){ if (!meMk) { const e = document.createElement('div'); e.className = 'me'; e.innerHTML = '<u></u><s></s>'; meMk = new maplibregl.Marker({element:e,rotationAlignment:'map',pitchAlignment:'map',opacityWhenCovered:'1'}) } return meMk }
async function compass(){ try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { if (await DeviceOrientationEvent.requestPermission() !== 'granted') return } } catch { return }
  if (LOC.cmp) return; LOC.cmp = 1; const f = e => { const h = e.webkitCompassHeading ?? (e.absolute && e.alpha != null ? 360-e.alpha : null); if (h == null) return; LOC.head = h; if (meMk && me) { meMk.setRotation(h); meMk.getElement().classList.add('hd') } };
  addEventListener('deviceorientationabsolute', f); addEventListener('deviceorientation', f) }
function watch(){ return new Promise((ok,no) => { if (!navigator.geolocation) return no({code:0}); if (LOC.watch != null && me) return ok(me);
  if (LOC.watch != null) navigator.geolocation.clearWatch(LOC.watch); let first = true;
  LOC.watch = navigator.geolocation.watchPosition(p => { const c = p.coords; me = {...(me||{}),ll:[c.longitude,c.latitude],acc:c.accuracy,spd:c.speed,hd:c.heading,t:Date.now()}; onFix(); if (first) { first = false; ok(me) } }, e => { if (first) { first = false; navigator.geolocation.clearWatch(LOC.watch); LOC.watch = null; no(e) } }, {enableHighAccuracy:true,maximumAge:2000,timeout:15000}) }) }
const why = e => e.code === 1 ? '手機沒有允許定位。到「設定 → 隱私權 → 定位服務 → Safari」打開，再試一次' : e.code === 3 ? '找不到訊號，走到比較空曠的地方再試一次' : '現在抓不到位置，等一下再試';
function onFix(){ if (!map || !me) return; if (nav && nav.sim) return; puck().setLngLat(me.ll).addTo(map); if (me.hd != null && !isNaN(me.hd) && me.spd > .6 && LOC.head == null) { puck().setRotation(me.hd); meMk.getElement().classList.add('hd') }
  map.getSource('acc')?.setData(fc(me.acc > 12 && !nav ? [circle(me.ll,me.acc)] : [])); if (nav && nav.live) return nav.fix(me.ll,me.acc); if (me.follow) map.easeTo({center:me.ll,duration:600}) }
$('#loc').onclick = async () => { const b = $('#loc'); if (st.d < 0) go({d:todayIdx(),p:0,s:-1,...(T.days[todayIdx()].opt ? {c:1} : {})}); b.classList.add('busy'); compass(); try { await watch() } catch (e) { b.classList.remove('busy'); return toast(why(e)) } b.classList.remove('busy'); await initMap(); onFix();
  const near = Math.min(...part().stops.map(o => dist(o.ll,me.ll))); if (near > 60000) return toast(`你現在離這裡 ${Math.round(near/1000).toLocaleString()} 公里，到了當地就會標出你們的位置`);
  me.follow = true; b.setAttribute('aria-pressed','true'); map.easeTo({center:me.ll,zoom:Math.max(15.5,map.getZoom()),duration:700}) };
function todayIdx(){ const d = new Date(), k = `${d.getMonth()+1}/${d.getDate()}`, i = T.days.findIndex(x => x.d === k); return i < 0 ? 0 : i }

/* ---------- 導航 ---------- */
const TURN = {left:'左轉',right:'右轉',sl:'靠左走',sr:'靠右走',ul:'往左後方轉',ur:'往右後方轉',u:'迴轉',s:'直走',end:'到了'};
const ARW = {s:'M12 20V5M6 11l6-6 6 6',left:'M18 20v-7a3 3 0 0 0-3-3H5M10 5 5 10l5 5',right:'M6 20v-7a3 3 0 0 1 3-3h10M14 5l5 5-5 5',sl:'M14 20v-7L7 6M7 12V6h6',sr:'M10 20v-7l7-7M11 6h6v6',ul:'M17 20V8a3 3 0 0 0-3-3h-1a3 3 0 0 0-3 3v8M6 12l4 4 4-4',ur:'M7 20V8a3 3 0 0 1 3-3h1a3 3 0 0 1 3 3v8M10 12l4 4 4-4',u:'M17 20V8a4 4 0 0 0-8 0v8M5 12l4 4 4-4',end:'M6 21V4h11l-2.500 4L17 12H6'};
/* 沿著路線量長度，用實際轉折角度判斷左右轉，再借用路名 */
function plan(c,steps){ const cum = [0]; for (let i=1;i<c.length;i++) cum.push(cum[i-1]+dist(c[i-1],c[i])); const L = cum[cum.length-1];
  const at = d => { d = Math.max(0,Math.min(L,d)); let i = 1; while (i < cum.length-1 && cum[i] < d) i++; const f = cum[i]-cum[i-1] ? (d-cum[i-1])/(cum[i]-cum[i-1]) : 0; return [c[i-1][0]+(c[i][0]-c[i-1][0])*f,c[i-1][1]+(c[i][1]-c[i-1][1])*f] };
  const raw = (steps||[]).slice(1,-1).map(s => { let b = 0, bd = 1e9; c.forEach((q,i) => { const d = dist(q,[s[4],s[5]]); if (d < bd) { bd = d; b = i } }); return {d:cum[b],n:s[3]} });
  for (let i=1;i<c.length-1;i++) { const a = Math.abs(angd(brg(at(cum[i]-10),c[i]),brg(c[i],at(cum[i]+10)))); if (a > 48 && !raw.some(r => Math.abs(r.d-cum[i]) < 14)) raw.push({d:cum[i],n:''}) }
  raw.sort((a,b) => a.d-b.d); const T2 = []; for (const r of raw) { const p = T2[T2.length-1]; if (p && r.d-p.e < 16) { p.e = r.d; if (r.n) p.n = r.n } else T2.push({d:r.d,e:r.d,n:r.n}) }
  const M = T2.map(t => { const a = angd(brg(at(t.d-16),at(t.d-1)),brg(at(t.e+1),at(t.e+16))), b = Math.abs(a); return {...t,k:b < 28 ? 's' : b < 52 ? (a<0?'sl':'sr') : b < 135 ? (a<0?'left':'right') : b < 165 ? (a<0?'ul':'ur') : 'u'} }).filter(t => t.k !== 's' && t.d > 4 && t.d < L-6);
  M.push({d:L,e:L,k:'end',n:''}); return {c,cum,L,at,M} }
function snap(R,p){ let bd = 1e9, bs = 0; const kx = Math.cos(p[1]*R2)*111320, ky = 110950; for (let i=1;i<R.c.length;i++){ const ax = (R.c[i-1][0]-p[0])*kx, ay = (R.c[i-1][1]-p[1])*ky, bx = (R.c[i][0]-p[0])*kx, by = (R.c[i][1]-p[1])*ky, dx = bx-ax, dy = by-ay, l2 = dx*dx+dy*dy, t = l2 ? Math.max(0,Math.min(1,-(ax*dx+ay*dy)/l2)) : 0, d = Math.hypot(ax+dx*t,ay+dy*t); if (d < bd-.01) { bd = d; bs = R.cum[i-1]+Math.sqrt(l2)*t } } return {off:bd,s:bs} }
async function route(a,b){ const j = await (await fetch(`https://routing.openstreetmap.de/routed-foot/route/v1/driving/${a[0].toFixed(6)},${a[1].toFixed(6)};${b[0]},${b[1]}?steps=true&geometries=geojson&overview=full`)).json(); const r = j.routes[0]; return plan(r.geometry.coordinates,r.legs[0].steps.map(s => [s.maneuver.type,s.maneuver.modifier||'',s.distance,s.name||'',...s.maneuver.location])) }
const mt = d => d >= 1000 ? (d/1000).toFixed(1)+' 公里' : d >= 100 ? Math.round(d/10)*10+' 公尺' : d >= 20 ? Math.round(d/5)*5+' 公尺' : Math.max(1,Math.round(d))+' 公尺';
function layersNav(on){ map.setLayoutProperty('t-road','symbol-spacing',on?900:320); for (const i of ['b3d','b3o']) map.setLayoutProperty(i,'visibility',on?'visible':'none'); for (const i of ['bsh','bld']) map.setLayoutProperty(i,'visibility',on?'none':'visible'); if (map.getLayer('sk')) map.setLayoutProperty('sk','visibility',on?'none':'visible'); for (const i of ['r-glow','r-case','r-bus','r-train','r-train2','r-rope','r-walk']) map.setLayoutProperty(i,'visibility',on?'none':'visible') }
async function startNav(){
  const o = stop(), w = T.walk[o.w]; if (!w) return; await initMap(); map.setTerrain(null); app.classList.add('nav'); card.hidden = true; layersNav(true); chips.forEach(c => c.e.style.visibility = 'hidden'); marks.forEach((m,i) => m.getElement().style.display = i===st.s && !o.wt ? '' : 'none');
  nav = {to:o.alts ? {...o,name:o.alts[altOf(o,st.s)].name} : o,R:plan(w.c,w.s),s:0,live:false,sim:false,follow:true,bad:0,said:'',fix(p,acc){ if (nav.busy) return; const q = snap(nav.R,p); const lim = Math.max(35,Math.min(70,acc||0)); if (q.off > lim) { if (++nav.bad >= 3) reroute(p); $('#nmsg').textContent = '好像偏離路線了'; $('#nmsg').hidden = false; return tick(q.s,p) } nav.bad = 0; $('#nmsg').hidden = true; tick(q.s,p) }};
  $('#nav').hidden = false; nav.name = o.wt || nav.to.name; $('#nto').textContent = nav.name; $('#ngo').hidden = false; $('#nsim').hidden = false; $('#nrec').hidden = true; $('#nmsg').hidden = true; try { history.pushState({...st,nav:1},'') } catch {}
  drawNav(); tick(0); }
function drawNav(){ const R = nav.R, i = R.cum.findIndex(d => d > nav.s), p = R.at(nav.s); const A = [...R.c.slice(0,Math.max(1,i)),p], B = [p,...R.c.slice(Math.max(1,i))]; map.getSource('nv').setData(fc([...(A.length > 1 && nav.s > 1 ? [ln(A,{done:true})] : []),...(B.length > 1 ? [ln(B,{done:false})] : [])])) }
function tick(s,real){ const R = nav.R; nav.s = s; const n = R.M.find(m => m.d > s+3) || R.M[R.M.length-1], d = n.d-s, left = R.L-s; const end = left < 12;
  $('#narw').innerHTML = `<svg viewBox="0 0 24 24"><path d="${ARW[end?'end':d > 60 && n.k!=='end' ? 's' : n.k]}"/></svg>`;
  $('#nbig').textContent = end ? `${nav.name}到了` : n.k==='end' ? `再走 ${mt(d)}就到` : d < 10 ? `現在${TURN[n.k]}` : `${mt(d)}後${TURN[n.k]}`;
  const i = R.M.indexOf(n), nx = R.M[i+1]; $('#nsub').textContent = end ? '' : n.k==='end' ? '一直往前走' : (n.n ? `進 ${n.n}` : '')+(nx && nx.k!=='end' && nx.d-n.e < 40 ? `${n.n?'，':''}接著馬上${TURN[nx.k]}` : ''); $('#nsub').hidden = !$('#nsub').textContent;
  $('#nleft').textContent = `剩 ${mt(left)}　約 ${Math.max(1,Math.round(left/70))} 分鐘`;
  const say = end ? 'end' : d < 12 ? i+'n' : d < 45 ? i+'s' : ''; if (nav.voice && say && nav.said !== say) { nav.said = say; try { const u = new SpeechSynthesisUtterance($('#nbig').textContent); u.lang = 'zh-TW'; speechSynthesis.speak(u) } catch {} }
  const at = R.at(s), b = brg(R.at(s-2),R.at(Math.min(R.L,s+14))); nav.b = b; puck().setLngLat(real||at).addTo(map); if (nav.sim || LOC.head == null) { meMk.setRotation(b); meMk.getElement().classList.add('hd') } drawNav();
  if (nav.follow) cam(at,b, nav.sim ? 260 : 900); if (end) { nav.arr = true; $('#ngo').hidden = $('#nsim').hidden = true; if (nav.sim) stopSim() } }
function cam(c,b,ms){ const H = app.clientHeight; map.easeTo({center:c,bearing:b,pitch:67,zoom:18.9,offset:[0,H*.2],duration:ms,easing:t => t,essential:true}) }
async function reroute(p){ nav.busy = true; nav.bad = 0; $('#nmsg').hidden = false; $('#nmsg').textContent = '重新找路中'; try { nav.R = await route(p,nav.R.c[nav.R.c.length-1]); $('#nmsg').hidden = true; tick(0,p) } catch { $('#nmsg').textContent = '現在找不到新路線，先照黃線走回去' } nav && (nav.busy = false) }
$('#ngo').onclick = async () => { compass(); stopSim(); const b = $('#ngo'); b.disabled = true; b.textContent = '定位中'; try { await watch() } catch (e) { b.disabled = false; b.textContent = '開始導航'; return toast(why(e)) } b.disabled = false; b.textContent = '開始導航'; if (!nav) return;
  const q = snap(nav.R,me.ll), far = dist(me.ll,nav.to.ll); if (q.off > 60) { if (far > 15000) return toast(`你現在離這裡 ${Math.round(far/1000).toLocaleString()} 公里，先按「先看一遍」看路怎麼走`); await reroute(me.ll) }
  nav.live = true; nav.follow = true; $('#ngo').hidden = $('#nsim').hidden = true; try { nav.wl = await navigator.wakeLock?.request('screen') } catch {} nav.fix(me.ll,me.acc) };
$('#nsim').onclick = () => { if (nav.sim) return stopSim(); nav.sim = true; nav.follow = true; $('#nrec').hidden = true; $('#nsim').textContent = '暫停'; if (nav.s > nav.R.L-14) nav.s = 0; let t = performance.now(); nav.iv = setInterval(() => { const n = performance.now(), k = (n-t)/1000; t = n; tick(Math.min(nav.R.L,nav.s+k*Math.max(7,nav.R.L/45))) }, 250) };
function stopSim(){ if (!nav || !nav.sim) return; clearInterval(nav.iv); nav.sim = false; $('#nsim').textContent = '先看一遍'; if (nav.arr) { $('#nsim').hidden = $('#ngo').hidden = false; nav.arr = false } }
$('#nrec').onclick = () => { nav.follow = true; $('#nrec').hidden = true; tick(nav.s, nav.live ? me.ll : null) };
$('#nvoice').onclick = e => { nav.voice = !nav.voice; e.currentTarget.setAttribute('aria-pressed',nav.voice); if (nav.voice) { nav.said = ''; try { const u = new SpeechSynthesisUtterance('語音打開了'); u.lang = 'zh-TW'; speechSynthesis.speak(u) } catch {} } };
$('#nsv').onclick = () => { const p = nav.R.at(nav.s); open(`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${p[1].toFixed(6)},${p[0].toFixed(6)}&heading=${Math.round(nav.b)}`,'_blank','noopener') };
function endNav(){ if (!nav) return; stopSim(); try { nav.wl?.release() } catch {} nav = null; $('#nav').hidden = true; app.classList.remove('nav'); layersNav(false); map.getSource('nv').setData(fc([])); if (me) onFix(); else if (meMk) meMk.remove(); curKey = ''; render() }
$('#nx').onclick = () => history.back();

/* ---------- 全部（手繪總覽） ---------- */
/* 全部頁：手指直接拖，上下左右都能看。第一次進來對齊原本的構圖 */
let ovW = 0;
function overview(){ const W = app.clientWidth, H = app.clientHeight, sc = Math.max(W/587, H/882, Math.min(W/390,(H-($('#nb').offsetHeight+106))/609)), X0 = 124*sc, f = ([x,y]) => [x*sc+X0,y*sc], S = $('#stage'); const b = $('#base'); if (!b.src) b.src = 'maps/tohoku.webp'; b.style.cssText = `width:${587*sc}px;height:${882*sc}px;opacity:1;object-fit:cover`;
  over.style.width = 587*sc+'px'; over.style.height = 882*sc+'px';
  const pt = Object.fromEntries(T.ov.map(o => [o[0],[o[2],o[3]]])); let svg = '', hit = '', ico = '';
  T.ovr.forEach(([a,c],i) => { const p = f(pt[a]), q = f(pt[c]), last = T.ovl[i][0]==='tazawako-st2', nx = -(q[1]-p[1])*.045*(last?-1:1), ny = (q[0]-p[0])*.045, cx = (p[0]+q[0])/2+nx, cy = (p[1]+q[1])/2+ny, d = `M${p}Q${cx} ${cy} ${q}`, [id,k] = T.ovl[i], r = rideOf(id,k), col = MODE[r.i], tr = r.i==='train';
    svg += `<path d="${d}" stroke="#fff" stroke-width="8" opacity=".92"/><path d="${d}" stroke="${col}" stroke-width="${tr?5:3.6}"/>${tr ? `<path d="${d}" stroke="#fff" stroke-width="2" stroke-dasharray="6 6" stroke-linecap="butt"/>` : ''}`; hit += `<path data-l="${i}" d="${d}" stroke="#000" stroke-opacity="0" stroke-width="30"/>`;
    const t = last ? .62 : T.ovl[i][0]==='aomori-st' ? .3 : .5, u = 1-t, x = u*u*p[0]+2*u*t*cx+t*t*q[0], y = u*u*p[1]+2*u*t*cy+t*t*q[1]; if (Math.hypot(q[0]-p[0],q[1]-p[1]) > 74*sc) ico += `<button class="lg" data-l="${i}" style="left:${x}px;top:${y}px;--c:${col}" aria-label="${esc(a)}到${esc(c)}，${esc(r.no)}">${ic(r.i)}</button>` });
  over.innerHTML = `<svg class="rt" fill="none" stroke-linecap="round">${svg}<g class="hit">${hit}</g></svg>${ico}` + T.ov.map(([n,d,x,y,p=0,tag]) => { const q = f([x,y]); return `<button class="pin" data-day="${d}" data-p="${p}" style="left:${q[0]}px;top:${q[1]}px">${n}${tag ? `<em>${tag}</em>` : ''}</button>` }).join('');
  over.querySelectorAll('.pin').forEach(b => { const o = b.offsetLeft+b.offsetWidth-(X0+W)+8; if (o > 0) b.style.left = (parseFloat(b.style.left)-o)+'px' });
  if (ovW !== W+'/'+H) { ovW = W+'/'+H; S.scrollLeft = X0-(W-390*sc)/2; S.scrollTop = Math.max(0,109*sc-84) } }
const find = id => { for (let d=0;d<T.days.length;d++) for (let p=0;p<T.days[d].parts.length;p++) { const s = T.days[d].parts[p].stops.findIndex(o => o.id===id); if (s >= 0) return {d,p,s} } };
const rideOf = (id,k) => { const f = find(id); return T.days[f.d].parts[f.p].stops[f.s].ri[k] };
over.onclick = e => { if (!$('#days').hidden) return menu(false); const l = e.target.closest('[data-l]'); if (l) { const [id,k] = T.ovl[+l.dataset.l]; return go({...find(id),f:k}) } const p = e.target.closest('.pin'); if (p) go({d:T.days.findIndex(d => d.id===p.dataset.day),p:+p.dataset.p,s:-1}) };

/* ---------- 卡片 ---------- */
const hl = t => esc(t).replace(/(はやぶさ ?\d+|こまち ?\d+|あすなろ號)/g,'<b class="tn">$1</b>').replace(/(¥[\d,]+)/g,'<b class="pr">$1</b>').replace(/(\d{1,2}:\d{2})/g,'<b class="tm">$1</b>').replace(/(只收現金|帶現金)/g,'<b class="cash">$1</b>');
const rows = n => n.map(([k,x]) => `<dt>${esc(k)}</dt><dd>${hl(x)}</dd>`).join('');
const bkRows = ids => ids.map(i => { const b = BK[i]; return `<div class="t">${esc(b.title === stop().name ? '訂房' : b.title)}</div>` + b.rows.map(([k,x]) => `<dt>${esc(k)}</dt><dd>${esc(x)}</dd>`).join('') }).join('');
const sv = (p,h) => `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${p[0]},${p[1]}${h != null ? '&heading='+h : ''}`;
const isT = t => /^\d{1,2}:\d\d$/.test(t), mins = t => { const [h,m] = t.split(':').map(Number); return h*60+m };
const shortNo = r => r.no.replace('台灣虎航 ','').replace(/（.*?）/,'').replace(/^弘南鐵道 大鰐線 /,'').replace(/^津輕鐵道 /,'');
/* 卡片最下面的方塊：幾點、搭哪一班。點開是前後班次 */
const ticket = (r,i) => { const T1 = isT(r.dep) ? r.dep : r.dep || r.arr; return `<${r.url ? 'button' : 'div'} class="tk" data-r="${i}" style="--c:${MODE[r.i]}">${ic(r.i)}<span class="a"><b class="${isT(T1)?'':'w'}">${esc(T1)}</b>${r.f ? `<em class="${r.f==='已買票'?'ok':''}">${esc(r.f)}</em>` : /[¥$]/.test(r.yen) ? `<u>${esc(r.yen)}</u>` : ''}</span><span class="n">${esc(shortNo(r))}</span><span class="g">往 ${esc(r.b)}</span></${r.url ? 'button' : 'div'}>` };
const host = u => /maps\/dir/.test(u) ? '用 Google 地圖導航' : /jreast/.test(u) ? 'JR 東日本時刻表' : /jrbus/.test(u) ? 'JR 巴士時刻表' : /yamagatakotsu/.test(u) ? '山交巴士時刻表' : /ugokotsu/.test(u) ? '羽後交通時刻表' : /tsutetsu/.test(u) ? '津輕鐵道時刻表' : /konantetsudo/.test(u) ? '弘南鐵道時刻表' : /kenpokubus/.test(u) ? '岩手縣北巴士時刻表' : '官網';
let popFrom = null;
function pop(r, el){ popFrom = el; const P = $('#pop'), dur = (a,b) => `${(mins(b)-mins(a)+1440)%1440} 分`; const nm = r.tt?.some(q => q[2]);
  P.className = ''; P.style.setProperty('--c',MODE[r.i]);
  P.innerHTML = `<div class="sq" role="dialog" aria-modal="true" aria-label="${esc(r.no)}"><button class="x" aria-label="關閉">${ic('x')}</button><h3>${ic(r.i)}${esc(shortNo(r))}</h3><div class="ft">${esc(r.a)} → ${esc(r.b)}${r.yen ? `<b class="${/[¥$]/.test(r.yen)?'pr':''}">${esc(r.yen)}</b>` : ''}</div>${r.tt?.length ? `<table><thead><tr><th>出發</th><th>時長</th><th>到達</th>${nm?'<th></th>':''}</tr></thead><tbody>${r.tt.map(q => `<tr class="${q[0]===r.dep?'on':''}"${q[0]===r.dep?' aria-current="true"':''}><td>${q[0]}</td><td>${dur(q[0],q[1])}</td><td>${q[1]}</td>${nm?`<td>${esc(q[2]||'')}</td>`:''}</tr>`).join('')}</tbody></table>` : `<div class="one">${[isT(r.dep)||/^\d/.test(r.dep) ? r.dep : '', r.arr].filter(Boolean).map(esc).join('　')}</div>`}${r.more ? `<p>${hl(r.more)}</p>` : ''}${T.geo[r.g] ? '<button class="see">看這條路線</button>' : ''}${r.sv ? `<a class="sv" href="${sv(r.sv)}" target="_blank" rel="noopener">${ic('man')}上車的地方長這樣</a>` : ''}<a href="${esc(r.url)}" target="_blank" rel="noopener">${host(r.url)}<i><svg viewBox="0 0 24 24"><path d="M8 16 17 7M9.500 7H17v7.500"/></svg></i></a></div>`;
  P.hidden = false; const q = P.firstChild, A = app.getBoundingClientRect(), b = el.getBoundingClientRect(); const top = Math.max(76,Math.min(b.top-A.top-q.offsetHeight-10, app.clientHeight-q.offsetHeight-20)); q.style.top = top+'px'; q.style.transformOrigin = `${b.left+b.width/2-A.left-q.offsetLeft}px 100%`; q.classList.add('in'); const sb = P.querySelector('.see'); if (sb) sb.onclick = () => { const f = stop().ri.indexOf(r); unpop(); go({d:st.d,p:st.p,s:st.s,f}) }; P.querySelector('.x').focus({preventScroll:true}) }
function unpop(){ const P = $('#pop'); if (P.hidden) return false; P.hidden = true; popFrom?.focus?.({preventScroll:true}); popFrom = null; return true }
$('#pop').addEventListener('click', e => { if (e.target.id === 'pop' || e.target.closest('.x')) unpop() });
/* 還沒決定的那天：先看三個方案，選一個才看地圖 */
const picking = () => st.d >= 0 && day().opt && st.c;
function choose(){ const C = $('#choose'), on = !!picking(); C.hidden = !on; app.classList.toggle('choosing',on); if (!on) return;
  C.innerHTML = `<p>${esc(day().d)}　還沒決定去哪</p>${day().parts.map((p,i) => `<button data-c="${i}"><b>${esc(p.ch[0])}</b>${p.ch.slice(1).map(x => `<span class="${/¥/.test(x) ? 'pr' : ''}">${esc(x)}</span>`).join('')}</button>`).join('')}`; C.scrollTop = 0 }
$('#choose').onclick = e => { const b = e.target.closest('[data-c]'); if (b) go({d:st.d,p:+b.dataset.c,s:-1}) };
function renderCard(){
  if (st.s < 0 || st.d < 0) { card.hidden = true; return }
  if (stop().alts) return altCard();
  const o = stop(), c = CAT[o.cat], w = T.walk[o.w], nv = 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(o.q);
  card.innerHTML = `<div class="in" style="--c:${c[1]}"><div class="when"><span class="ct">${c[0]}</span>${day().d}　${esc(o.t)}</div><div class="hd"><h2>${esc(o.name)}</h2><div class="gm">${o.sv ? `<a href="${sv(o.sv)}" target="_blank" rel="noopener" aria-label="看${esc(o.name)}的街景">${ic('man')}<span>街景</span></a>` : ''}<a href="${nv}" target="_blank" rel="noopener" aria-label="在 Google 地圖開啟${esc(o.name)}">${ic('pin')}<span>地圖</span></a></div></div>${o.p ? `<p>${esc(o.p)}</p>` : ''}${o.n.length ? `<dl>${rows(o.n)}</dl>` : ''}${(o.ri||[]).some(r => /已買票|改票/.test(r.f) && /はやぶさ|こまち/.test(r.no)) ? tipBtn('用西瓜卡進站，先綁車票') : ''}${BK && o.bk ? `<dl class="bk">${bkRows(o.bk)}</dl>` : ''}${shopBox(o)}${dayBox(o)}</div>${(o.ri||[]).length ? `<div class="tks n${Math.min(3,o.ri.length)}">${o.ri.map(ticket).join('')}</div>` : ''}${w || Snap.has(o.id) ? `<div class="acts">${Snap.has(o.id) ? `<button class="snapgo"><img src="art/girls.webp" alt=""><b>${Snap.last(o.id) ? '再拍一張' : '快拍'}</b></button>` : ''}${w ? `<button class="walkgo">${ic('walk')}<div class="wt"><b>${o.wt ? `走到${esc(o.wt)}` : '走路帶路'}</b><span>${mt(w.m)}・約 ${Math.max(1,Math.round(w.m/70))} 分鐘</span></div></button>` : ''}</div>` : ''}`;
  card.hidden = false; card.style.transform = ''; card.style.opacity = ''; bindShop(); card.querySelectorAll('[data-tip]').forEach(b => b.onclick = () => { if (!moved) tip(b) }); const g = card.querySelector('.walkgo'); if (g) g.onclick = startNav; const sn = card.querySelector('.snapgo'); if (sn) sn.onclick = () => { if (!moved) Snap.open('cam',o.id) }; card.querySelectorAll('.tk').forEach(b => { const i = +b.dataset.r; if (i===st.f) b.classList.add('on'); b.onclick = () => { if (moved) return; if (o.ri[i].url) pop(o.ri[i], b); else if (T.geo[o.ri[i].g]) go({d:st.d,p:st.p,s:st.s,f:i}) } }); const cs = card.querySelector('.tk.on'); if (cs) cs.scrollIntoView({block:'nearest',inline:'center'});
}
/* 三選一的卡片：先看三家，點一家展開，地圖就畫走過去的路 */
const minOf = w => Math.max(1,Math.round(w.m/70));
function altCard(){
  const o = stop(), pick = EAT[o.id], prev = part().stops[st.s-1], lr = (o.ri||[]).filter(r => r.i!=='car').at(-1), fr = o.from || (lr ? lr.b+(/站|駅/.test(lr.b) ? '' : '站') : prev ? (prev.cat==='stay' ? '飯店' : prev.alts ? '上一站' : prev.sh||prev.name) : ''), w = T.walk[o.w], open = st.a ?? null;
  const how = a => { const g = T.walk[a.w]; return a.how || (g ? `從${fr}　走 ${minOf(g)} 分・${mt(g.m)}` : '') };
  const one = (a,k) => { const on = k===open, nv = 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(a.q); return `<section class="opt${on?' on':''}"><button class="ah" data-a="${k}" aria-expanded="${on}"><i>${'ABC'[k]}</i><span><b><q class="kd">${esc(a.k)}</q>${esc(a.name)}</b><small>${how(a).split('　').map(x => `<q>${esc(x)}</q>`).join(' ')}</small></span><em><u>${esc(a.yen)}</u>${pick===k ? '<s class="ok">選好了</s>' : a.flag ? `<s>${/^年末/.test(a.flag) ? '時間未確認' : '先看說明'}</s>` : ''}</em></button>${on ? `<dl>${rows([['點什麼',a.rec],['推',a.yes],['不推',a.no],['開放',a.open],...(a.flag ? [['先確認',a.flag]] : []),...(a.pay ? [['付款',a.pay]] : []),...(a.bag ? [['行李',a.bag]] : [])])}</dl><div class="ab"><a href="${nv}" target="_blank" rel="noopener">${ic('pin')}地圖</a>${a.book ? `<a href="${esc(a.book)}" target="_blank" rel="noopener">線上訂位</a>` : ''}<button class="ch" data-pick="${k}">${pick===k ? '取消選擇' : '選這家'}</button></div>` : ''}</section>` };
  const go1 = open != null || pick != null;
  card.innerHTML = `<div class="in" style="--c:${CAT.eat[1]}"><div class="when"><span class="ct">吃</span>${day().d}　${esc(open != null && o.alts[open].t || o.t)}</div><div class="hd"><h2>${esc(o.name)}${pick != null ? `：${esc(o.alts[pick].sh)}` : ''}</h2></div>${o.p ? `<p>${esc(o.p)}</p>` : ''}${o.n.length ? `<dl>${rows(o.n)}</dl>` : ''}<div class="alts">${o.alts.map(one).join('')}</div>${shopBox(o)}</div>${(o.ri||[]).length ? `<div class="tks n${Math.min(3,o.ri.length)}">${o.ri.map(ticket).join('')}</div>` : ''}${w && go1 && !(open != null && !o.alts[open].w) ? `<div class="acts"><button class="walkgo">${ic('walk')}<div class="wt"><b>走路帶路</b><span>${mt(w.m)}・約 ${minOf(w)} 分鐘</span></div></button></div>` : ''}`;
  const keep = card.dataset.id===o.id && !card.hidden ? altCard.y : 0; card.dataset.id = o.id; card.hidden = false; card.style.transform = ''; card.style.opacity = ''; bindShop(); const box = card.querySelector('.in'); box.scrollTop = keep||0; box.onscroll = () => altCard.y = box.scrollTop;
  const s1 = card.querySelector('.opt.on'); if (s1) { const y = s1.offsetTop-box.offsetTop-6, end = s1.offsetTop+s1.offsetHeight-box.offsetTop-box.clientHeight+6; if (box.scrollTop > y || box.scrollTop < end) box.scrollTop = Math.min(y,Math.max(box.scrollTop,end)) }
  const g = card.querySelector('.walkgo'); if (g) g.onclick = () => { if (!moved) startNav() };
  card.querySelectorAll('.ah').forEach(b => b.onclick = () => { if (moved) return; const k = +b.dataset.a; go(k===open ? {d:st.d,p:st.p,s:st.s} : {d:st.d,p:st.p,s:st.s,a:k}) });
  const ch = card.querySelector('.ch'); if (ch) ch.onclick = () => { if (moved) return; const k = +ch.dataset.pick; if (pick===k) delete EAT[o.id]; else EAT[o.id] = k; LS.set('stm-eat',JSON.stringify(EAT)); render(); toast(pick===k ? '取消了' : '選好了，這支手機會記得') };
  card.querySelectorAll('.tk').forEach(b => { const i = +b.dataset.r; if (i===st.f) b.classList.add('on'); b.onclick = () => { if (moved) return; if (o.ri[i].url) pop(o.ri[i],b); else if (T.geo[o.ri[i].g]) go({d:st.d,p:st.p,s:st.s,f:i}) } });
}
function chrome(){
  const all = st.d < 0; app.classList.toggle('all',all); $('#title').hidden = !all; $('#snapb').hidden = st.s >= 0; $('#pickLabel').textContent = all ? '全部' : day().d; $('#loc').hidden = all; const o0 = !all && st.s < 0 && part().stops[0], G = $('#from'); G.hidden = !(o0 && o0.far) || !!st.c; if (!G.hidden) { G.innerHTML = `<i>1</i><b>${esc(o0.name)}</b><em>${esc(o0.t)}${o0.cat==='stay' ? ' 出發' : ''}</em>`; G.onclick = () => go({d:st.d,p:st.p,s:0}) }
  const ps = all || day().parts.length < 2 || day().opt ? [] : day().parts; $('#parts').innerHTML = !all && day().opt && !st.c ? `<button data-back><span>‹ 換一個</span></button><b>${esc(part().name)}</b>` : ps.map((p,i) => `<button data-p="${i}" aria-current="${i===st.p}"><span>${esc(p.name)}</span></button>`).join('');
  $('#days').innerHTML = `<h2>行程</h2><button class="all" data-d="-1" aria-current="${all}">全部</button>` + T.days.map((d,i) => `<button data-d="${i}" aria-current="${i===st.d}"><em>${d.d}</em><u>${d.w}</u>${esc(d.name)}</button>`).join('');
}
function render(fly = true){ if (nav) return; settle(); $('#pop').hidden = true; renderCard(); chrome(); choose(); $('#stage').hidden = st.d >= 0; if (st.d < 0) overview(); else showDay(fly).catch(e => { console.error(e); toast('地圖載不出來，檢查一下網路') }); $('#loc').style.bottom = card.hidden ? '' : (app.clientHeight-card.offsetTop+12)+'px' }
function go(n, push = true){ const was = st.s >= 0; st = {...n}; if (push) { try { was && st.s >= 0 ? history.replaceState(st,'') : history.pushState(st,'') } catch {} } menu(false); render() }
function step(k){ if (st.d < 0) return; let i = flat.findIndex(f => f.d===st.d && f.p===st.p && f.s===st.s); i = i < 0 ? flat.findIndex(f => f.d===st.d && f.p===st.p) + (k > 0 ? 0 : -1) : i+k;
  if (T.days[st.d].opt && flat[i] && flat[i].d===st.d && flat[i].p!==st.p) { if (k < 0) return go({d:st.d,p:0,s:-1,c:1}); i = flat.findIndex(f => f.d===st.d+1) } else if (T.days[st.d].opt && k < 0 && flat[i] && flat[i].d!==st.d) return go({d:st.d,p:0,s:-1,c:1});
  if (flat[i] && flat[i].d!==st.d && T.days[flat[i].d].opt) return go({d:flat[i].d,p:0,s:-1,c:1});
  if (!flat[i]) return bounce(k);
  if (card.hidden) return go(flat[i]); card.style.transition = ''; card.style.transform = `translateX(${-k*110}%)`; card.style.opacity = 0; setTimeout(() => { go(flat[i]); card.style.transition = 'none'; card.style.transform = `translateX(${k*50}%)`; card.style.opacity = 0; card.offsetWidth; card.style.transition = ''; card.style.transform = ''; card.style.opacity = '' }, 170) }
function bounce(k){ card.style.transition = ''; card.style.transform = `translateX(${-k*14}px)`; setTimeout(() => card.style.transform = '', 160) }
function menu(o){ $('#days').hidden = !o; $('#pick').setAttribute('aria-expanded', o) }
$('#pick').onclick = () => menu($('#days').hidden);
$('#days').onclick = e => { const b = e.target.closest('[data-d]'); if (b) { const d = +b.dataset.d; go(d >= 0 && T.days[d].opt ? {d,p:0,s:-1,c:1} : {d,p:0,s:-1}) } };
$('#parts').onclick = e => { if (e.target.closest('[data-back]')) return go({d:st.d,p:0,s:-1,c:1}); const b = e.target.closest('[data-p]'); if (b) go({d:st.d,p:+b.dataset.p,s:-1}) };
/* 卡片：手指往左撥＝下一站，往右撥＝上一站（子芸錄影確認，不要再改）。地圖上的手勢留給拖動 */
let t0 = null, moved = false;
card.addEventListener('touchstart', e => { const x = e.touches[0].clientX; if (e.cancelable && !e.target.closest('button,a') && (x < 30 || x > innerWidth-30)) e.preventDefault() }, {passive:false});
card.addEventListener('pointerdown', e => { t0 = {x:e.clientX,y:e.clientY}; moved = false });
addEventListener('pointermove', e => { if (!t0) return; const dx = e.clientX-t0.x; if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(e.clientY-t0.y)*1.2) return; moved = true; card.style.transition = 'none'; card.style.transform = `translateX(${dx*.7}px)` });
addEventListener('pointerup', e => { if (!t0) return; const dx = e.clientX-t0.x, dy = e.clientY-t0.y; t0 = null; card.style.transition = ''; if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)*1.4) step(dx < 0 ? 1 : -1); else card.style.transform = '' });
addEventListener('pointercancel', () => { t0 = null; card.style.transition = ''; card.style.transform = '' });
addEventListener('keydown', e => { if (Snap.isOpen) { if (e.key==='Escape') history.back(); return } if (!$('#intro').hidden) return; if (e.key==='Escape' && unpop()) return; if (!$('#pop').hidden) return; if (!$('#ledger').hidden) { if (e.key==='Escape') ledger(false); return } if (nav) { if (e.key==='Escape') history.back(); return } if (e.key==='ArrowRight') step(1); if (e.key==='ArrowLeft') step(-1); if (e.key==='Escape') { if (!$('#days').hidden) menu(false); else if (st.s >= 0) go({...st,s:-1}); else if (st.d >= 0) go({d:-1,p:0,s:-1}) } });
addEventListener('popstate', e => { if (Snap.pop()) return; if ($('#pop').className==='up' && unpop()) { try { history.pushState(st,'') } catch {} return } if (!$('#ledger').hidden) { const ed = $('#ledger .ed'); if (ed) { ed.remove(); try { history.pushState(st,'') } catch {} return } $('#ledger').hidden = true; return } const n = e.state ? {d:e.state.d,p:e.state.p,s:e.state.s,f:e.state.f,a:e.state.a,c:e.state.c} : {d:-1,p:0,s:-1}; if (nav) { st = n; return endNav() } st = n; menu(false); render() });
addEventListener('hashchange', async () => { await unlock(); render() });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { map?.resize(); if (!nav) render(false) }, 150) });
document.addEventListener('visibilitychange', async () => { if (document.visibilityState==='visible' && nav?.live) try { nav.wl = await navigator.wakeLock?.request('screen') } catch {} });

/* 花費表：全部換算成台幣，日圓放後面 */
const M = T.members, L = $('#ledger'), TR = '轉帳', PAYS = ['信用卡','現金'], CATS = [['交通','#1F5F8B'],['住宿','#5B4A9C'],['吃','#C2502A'],['門票','#3B7A4E'],['伴手禮','#A87400'],['機票','#2A6E7C'],['藥妝','#A03E74'],['購物','#6B4C8A'],['保險網路','#5E625B']], OLD = {'票券':'門票','買東西':'伴手禮'};
const J = (k,d) => { try { return JSON.parse(LS.get(k)) ?? d } catch { return d } }; let E = J('stm-ledger',[]), RT = J('stm-rate',{v:.205,u:0}), MY = J('stm-cats',[]), SH = J('stm-shop',[]), VW = 'money';
E.forEach(e => { e.cat = OLD[e.cat] || e.cat || '吃'; e.note ??= ''; e.pay ??= ''; if (e.est) { e.st = 'est'; delete e.est } if (!e.s) e.d = 1 });
/* 出發前已經付的、收到的轉帳：從加密資料帶進來，每一版只帶一次，之後照大家改的為準 */
(() => { const S = BK?._seed; if (!S || J('stm-seed',0) >= S.v) return; S.rows.forEach(r => { const o = E.find(e => e.id===r.id), n = {note:'',pay:'',...r,d:1}; if (!o) E.push(n); else if (!o.x && o.u < r.u) Object.assign(o,n) }); LS.set('stm-seed',S.v); LS.set('stm-ledger',JSON.stringify(E)) })();
const cats = () => [...CATS.map(c => c[0]), ...new Set([...MY,...E.filter(e => !e.x).map(e => e.cat)].filter(c => c !== TR && c !== '其他' && !CATS.some(q => q[0]===c)))], catc = n => CATS.find(c => c[0]===n)?.[1] || '#5E625B';
const save = () => LS.set('stm-ledger', JSON.stringify(E)), pre = e => e.id.startsWith('p-'), own = e => e.st==='own', mine = i => E.filter(e => !e.x && own(e) && e.by===i).sort((a,b) => b.date.localeCompare(a.date) || b.u-a.u), live = () => E.filter(e => !e.x && !own(e)).sort((a,b) => pre(a)-pre(b) || (pre(a) ? b.id.localeCompare(a.id) : b.date.localeCompare(a.date) || b.u-a.u));
const nt = n => 'NT$'+Math.round(n).toLocaleString('en-US'), yen = n => '¥'+Math.round(n).toLocaleString('en-US'), n0 = n => Math.round(n).toLocaleString('en-US').replace('-','−'), tw = e => e.cur==='TWD' ? e.amt : e.twd > 0 ? e.twd : Math.round(e.amt*RT.v);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` };
let ME = J('stm-me',-1); const TOP = 10, XP = {}; if (!M[ME]) ME = -1;
const keep = {cur:'JPY',by:Math.max(ME,0),cat:'吃',pay:'信用卡'};
function setRate(v){ if (!(v > .01 && v < 1) || v === RT.v) return false; RT = {v,u:Date.now(),d:1}; LS.set('stm-rate',JSON.stringify(RT)); again(); return true }
const okd = (e,i) => i===e.by || e.st==='done' || (e.ok||[]).includes(i);
function calc(){ const z = () => M.map(() => 0), paid = z(), owe = z(), tr = z(), D = M.map(z); let sum = 0; live().forEach(e => { const a = tw(e), q = a/e.for.length; if (e.cat===TR) { if (e.st==='done') return; tr[e.by] += a; e.for.forEach(i => { tr[i] -= q; D[e.by][i] -= q }); return } sum += a; paid[e.by] += a; e.for.forEach(i => { owe[i] += q; if (i === e.by) return; if (okd(e,i)) { paid[i] += q; paid[e.by] -= q } else D[i][e.by] += q }) });
  const net = paid.map((p,i) => p+tr[i]-owe[i]), out = []; for (let i = 0; i < M.length; i++) for (let j = 0; j < i; j++) { const x = D[i][j]-D[j][i]; if (Math.abs(x) >= 1.5) out.push(x > 0 ? [i,j,x] : [j,i,-x]) } return {paid,owe,tr,net,out:out.sort((p,q) => q[2]-p[2]),sum,left:out.reduce((t,o) => t+o[2],0)} }
const stampE = e => { e.u = Date.now(); e.d = 1 };
function tick1(e,i){ const k = new Set(e.ok||[]); k.has(i) ? k.delete(i) : k.add(i); e.ok = [...k].sort(); stampE(e) }
function clear2(a,b){ live().forEach(e => { if (e.cat===TR) { if (e.st!=='done' && e.for.length===1 && ((e.by===a && e.for[0]===b) || (e.by===b && e.for[0]===a))) { e.st = 'done'; stampE(e) } return } [[a,b],[b,a]].forEach(([x,y]) => { if (e.by===y && e.for.includes(x) && !okd(e,x)) tick1(e,x) }) }) }
/* 和共用帳本同步：每一筆自己帶時間，後改的算。圓圓自己的帳和清單走私人那一格，其他人的個人帳只留在自己手機 */
const G = () => BK?._sync || {}, SY = {t:0,err:false,busy:false,same:0}, PK = MINE?.pk || '';
let BU = J('stm-bud',{}), IM = J('stm-img',{}), PICS = {};
const colE = e => own(e) ? PK && e.by===0 ? 'pe' : '' : 'e', colS = e => e.pv ? PK ? 'pb' : '' : 's', idS = (e,c) => c==='pb' ? 's-'+e.id : e.id;
const lean = ({id,d,s,u,x,c0,...v}) => v, saveS = () => LS.set('stm-shop',JSON.stringify(SH)), saveI = () => LS.set('stm-img',JSON.stringify(IM)), saveB = () => LS.set('stm-bud',JSON.stringify(BU));
const waits = () => E.filter(e => e.d && colE(e)).length + SH.filter(e => e.d && colS(e)).length;
/* 私人資料：每一版只帶一次 */
(() => { if (!MINE || J('stm-seedp',0) >= MINE.v) return; const put = (A,l) => l.forEach(r => { const o = A.find(e => e.id===r.id), n = {...r,d:1}; if (!o) A.push(n); else if (!o.x && o.u < r.u) Object.assign(o,n) }); put(E,MINE.rows); put(SH,MINE.shop); if (!BU[0]) BU[0] = {...MINE.bud,u:1,d:1}; saveB(); LS.set('stm-ledger',JSON.stringify(E)); saveS(); LS.set('stm-seedp',MINE.v) })();
const okE = v => v && typeof v.what==='string' && v.amt > 0 && ['JPY','TWD'].includes(v.cur) && M[v.by] && Array.isArray(v.for) && v.for.length && v.for.every(i => M[i]) && /^\d{4}-\d\d-\d\d$/.test(v.date);
const mkE = (id,u,v,c) => ({id,what:v.what,cat:String(v.cat||'吃'),pay:PAYS.includes(v.pay)?v.pay:'',amt:+v.amt,cur:v.cur,twd:v.twd > 0 ? +v.twd : undefined,st:['est','done','own'].includes(v.st) ? v.st : undefined,by:v.by,for:v.for,date:v.date,note:String(v.note||''),ok:Array.isArray(v.ok) ? v.ok.filter(i => M[i]) : [],u,s:1,c0:c});
const mkS = (id,u,v,c) => ({id,what:v.what,who:(Array.isArray(v.who) ? v.who : []).filter(i => M[i]),at:(Array.isArray(v.at) ? v.at : []).filter(okAt),note:String(v.note||''),ok:v.ok ? 1 : 0,...(v.pr > 0 ? {pr:+v.pr} : {}),...(v.pn > 0 ? {pn:+v.pn} : {}),...(v.q > 1 ? {q:+v.q} : {}),...(v.g ? {g:String(v.g)} : {}),...(v.im ? {im:String(v.im)} : {}),...(c==='pb' ? {pv:1} : {}),u,s:1,c0:c});
function take(A,id,r,c,mk){ const i = A.findIndex(e => e.id===id), o = A[i]; if (o && o.u > r.u) return 0; if (r.x) { if (!o || o.x || (o.c0 && o.c0!==c)) return 0; o.x = 1; o.u = r.u; o.d = 0; return 1 } const n = mk(id,r.u,r.v,c); if (!n) return 0; if (!o) A.push(n); else { if (JSON.stringify(lean(o))===JSON.stringify(lean(n)) && !o.x) { o.u = r.u; o.s = 1; o.c0 = c; return 0 } A[i] = n } return 1 }
async function sync(){ const g = G(); if (!g.u || SY.busy) return; SY.busy = true; let hit = 0; const N = J('stm-since',{}), since = N.g===g.u && N.p===!!PK ? N.t : 0, put = [], back = [];
  const add = (e,c,id) => { if (e.c0 && e.c0!==c) put.push({c:e.c0,id:e.c0==='pb' ? 's-'+e.id : e.id,u:e.u,x:1}); if (c) put.push({c,id,u:e.u,...(e.x ? {x:1} : {v:lean(e)})}); back.push([e,e.u,c]) };
  E.forEach(e => { if (e.d && (colE(e) || e.c0)) add(e,colE(e),e.id) }); SH.forEach(e => { if (e.d && (colS(e) || e.c0)) add(e,colS(e),idS(e,colS(e))) });
  if (RT.d) put.push({c:'r',id:'rate',u:RT.u,v:RT.v}); if (PK && BU[0]?.d) { const {u,d,...v} = BU[0]; put.push({c:'pb',id:'bud',u,v}) } const ru = RT.u, bu = BU[0]?.u, iu = [];
  Object.entries(IM).forEach(([k,p]) => { const e = SH.find(q => q.id===k); if (!p.d || !e) return; const c = e.pv ? PK ? 'pb' : '' : 'i'; if (!c) return; const n = Math.ceil(p.s.length/8000); for (let i = 0; i < n; i++) put.push({c,id:`${c==='pb' ? 'i-' : ''}${k}.${i}`,u:p.u,v:{n,s:p.s.slice(i*8000,i*8000+8000)}}); iu.push([p,p.u]) });
  try { const ac = new AbortController(), to = setTimeout(() => ac.abort(),25000), r = await (await fetch(g.u,{method:'POST',body:JSON.stringify({k:g.k,...(PK ? {pk:PK} : {}),since,put}),signal:ac.signal})).json(); clearTimeout(to); if (!r.ok || !Array.isArray(r.recs)) throw 0;
    back.forEach(([e,u,c]) => { if (e.u===u) { e.d = 0; e.s = 1; e.c0 = c } }); if (RT.u===ru) delete RT.d; if (BU[0] && BU[0].u===bu) delete BU[0].d; iu.forEach(([p,u]) => { if (p.u===u) delete p.d });
    const ch = {}; r.recs.forEach(q => { const pb = q.c==='pb'; if (q.c==='e' || q.c==='pe') hit += take(E,q.id,q,q.c,(id,u,v,c) => okE(v) && mkE(id,u,v,c)); else if (q.c==='s' || pb && q.id.startsWith('s-')) hit += take(SH,pb ? q.id.slice(2) : q.id,q,q.c,(id,u,v,c) => v && typeof v.what==='string' && mkS(id,u,v,c)); else if (q.c==='r') { if (q.v > 0 && q.u > RT.u) { RT = {v:+q.v,u:q.u}; hit++ } } else if (pb && q.id==='bud') { if (q.v?.v && q.u > (BU[0]?.u||0)) { BU[0] = {...q.v,u:q.u}; hit++ } } else if ((q.c==='i' || pb) && q.v) { const [,k,n] = q.id.match(/^(?:i-)?(.+)\.(\d+)$/)||[]; if (k) (ch[k+'|'+q.u] ||= {n:q.v.n,u:q.u,k,p:[]}).p[+n] = q.v.s } });
    Object.values(ch).forEach(c => { if (c.u <= (IM[c.k]?.u||0) || c.p.filter(Boolean).length!==c.n) return; const s = c.p.join(''); if (/^data:image\/(jpeg|webp|png);base64,[\w+/=]+$/.test(s)) { IM[c.k] = {u:c.u,s}; hit++ } });
    save(); saveS(); saveB(); saveI(); LS.set('stm-rate',JSON.stringify(RT)); LS.set('stm-since',JSON.stringify({g:g.u,p:!!PK,t:r.now})); SY.t = Date.now(); SY.err = false } catch { SY.err = true }
  SY.busy = false; if (hit) shopSeen(); SY.same = hit ? 0 : SY.same+1; if (!L.hidden) { if (hit) drawLedger(true); else drawSync() } }
let poll = 0; const tickSync = () => { clearTimeout(poll); if (L.hidden || document.hidden || !G().u) return; sync().finally(() => { poll = setTimeout(tickSync, SY.same > 18 ? 30000 : 10000) }) };
const again = () => { SY.same = 0; if (G().u) sync().finally(() => { if (!SY.err && waits()) sync() }) }, touch = () => { save(); again() }, touchS = () => { saveS(); shopSeen(); again() };
function syncText(){ const n = waits(), h = new Date(SY.t); if (SY.err) return n ? `現在連不上，${n} 筆先存在這支手機` : '現在連不上，等一下會再試'; if (!SY.t) return '連線中'; return `${h.getHours()}:${String(h.getMinutes()).padStart(2,'0')} 更新過` }
const drawSync = () => { const e = L.querySelector('.lk small'); if (e) { e.textContent = syncText(); e.parentNode.parentNode.classList.toggle('off', SY.err) } };
const who = f => f.length===M.length ? '三個人' : f.map(i => M[i]).join('、');
const rateBox = id => `<label class="rate">1 日圓＝<input id="${id}" name="rate" inputmode="decimal" autocomplete="off" value="${RT.v}" aria-label="1 日圓等於多少台幣">台幣</label>`;
const tabs = () => `<header><h2>${{shop:'購物清單',prep:'天氣穿搭隨身',todo:'待辦事項'}[VW] || '花費記帳'}</h2></header>`;
function drawLedger(stay){ navSync(); if (VW==='shop') return drawShop(stay); if (VW==='prep') return drawPrep(stay); if (VW==='todo') return drawTodo(stay); const y = L.querySelector('.lb2')?.scrollTop || 0, g = G(), A = live(), r = calc();
  const row = e => { const t = e.cat===TR, a = tw(e), cl = !t && e.for.some(i => i!==e.by) && e.for.every(i => okd(e,i)), fr = t ? `給 ${who(e.for).split('、').join('<br>')}` : e.for.map(i => i===e.by || e.st==='done' ? `<span class="pm">${M[i]}</span>` : `<button class="pk" data-pk="${i}" aria-pressed="${okd(e,i)}" aria-label="${M[i]}${okd(e,i) ? '繳了' : '還沒繳'}"><i class="bx"></i>${M[i]}</button>`).join(''); return `<tr class="${cl ? 'cl' : ''}" data-id="${esc(e.id)}" tabindex="0" role="button" aria-label="修改 ${esc(e.what)}">${pre(e) ? '<td class="wd" colspan="2">' : `<td>${e.date.slice(5).split('-').map(Number).join('/')}</td><td>`}<b>${esc(e.what)}</b><span><i style="--c:${catc(e.cat)}">${esc(e.cat)}</i>${e.st==='est' ? '<i class="es">估計、多退少補</i>' : e.st==='done' ? '<u>已結清</u>' : ''}${cl && e.st!=='done' ? '<u class="kq">繳清了</u>' : ''}${e.pay ? `<u>${e.pay}</u>` : ''}${e.note ? `<small>${esc(e.note)}</small>` : ''}</span></td><td>${nt(a)}${e.cur==='JPY' ? `<small>${yen(e.amt)}</small>` : ''}</td><td>${M[e.by]}</td><td class="fw">${fr}</td><td>${t ? '' : n0(a/e.for.length)}</td></tr>` };
  const grp = (h,B) => B.length ? `<tr class="gh"><th colspan="6">${h}</th></tr>${B.map(row).join('')}` : '', pr = cut('m',A).filter(pre), tp = cut('m',A).filter(e => !pre(e));
  const head = `<svg viewBox="0 0 24 24"><rect x="4" y="3.500" width="16" height="17" rx="2"/><path d="M4 9h16M4 14.500h16M10 9v11.500"/></svg><span><b>共用花費表</b><small>${syncText()}</small></span>`;
  const f0 = L.querySelector('.ed'); const panel = f0 && stay ? f0 : null;
  L.innerHTML = `<div class="lb2">${tabs()}
  ${g.u && g.sheet ? `<a class="lk ${SY.err?'off':''}" href="${esc(g.sheet)}" target="_blank" rel="noopener">${head}<em>打開</em></a>` : ''}
  <div class="rt">${rateBox('r-main')}</div>
  ${A.length ? `<section class="su"><h3>SUM UP<b>${nt(r.sum)}</b></h3><table><thead><tr><th></th><th>該出</th><th>先付了</th><th>轉帳</th><th>差額</th></tr></thead><tbody>${M.map((m,i) => `<tr><td>${m}</td><td>${n0(r.owe[i])}</td><td>${n0(r.paid[i])}</td><td>${Math.abs(r.tr[i]) < 1 ? '' : (r.tr[i] > 0 ? '+' : '')+n0(r.tr[i])}</td><td>${Math.abs(r.net[i]) < 1.5 ? '0' : (r.net[i] > 0 ? '+' : '')+n0(r.net[i])}</td></tr>`).join('')}</tbody></table><div class="settle">${r.out.length ? `<div class="lf"><span>還沒繳清</span><b>${nt(r.left)}</b></div>`+r.out.map(([a,b,x]) => `<div class="ow"><span>${M[a]} 給 ${M[b]}</span><b>${nt(x)}</b><button data-cl="${a},${b}">收到了</button></div>`).join('') : '都繳清了'}</div></section>
  <div class="tw"><table class="led"><thead><tr><th>日期</th><th>項目</th><th>台幣</th><th>誰付</th><th>誰繳了</th><th>每人</th></tr></thead><tbody>${grp('旅途中',tp)}${grp('出發前',pr)}</tbody></table>${moreB('m',A.length)}</div>` : ''}${books()}</div><button class="big" data-add><b>記一筆</b></button>`;
  L.querySelector('.lb2').scrollTop = y; if (panel) L.append(panel) }
const moreB = (k,n) => n > TOP ? `<button class="ad" type="button" data-xp="${k}">${XP[k] ? '只看最新 10 筆' : `看全部 ${n} 筆`}</button>` : '', cut = (k,l) => XP[k] ? l : l.slice(0,TOP);
/* 預算：每個人自己訂，圓餅是分配，下面的線是花了多少 */
const BC = ['吃','交通','門票','伴手禮','購物'], BDEF = {'吃':10400,'交通':4600,'門票':1800}, bmap = c => c==='藥妝' ? '購物' : BC.includes(c) ? c : '';
const spent = (i,c) => E.filter(e => !e.x && !pre(e) && e.cat!==TR && e.date >= '2026-12-29' && bmap(e.cat)===c && (own(e) ? e.by===i : e.for.includes(i))).reduce((t,e) => t+(own(e) ? tw(e) : tw(e)/e.for.length),0);
function budBox(i){ const B = BU[i]; if (!B) return `<button class="ad" type="button" data-bu>設定預算</button>`; const C = BC.filter(c => B.v[c] > 0 || spent(i,c) > 0), S = C.reduce((t,c) => t+(B.v[c]||0),0), sp = C.reduce((t,c) => t+spent(i,c),0), F = (B.fut||[]).filter(f => f[1] > 0); let a = 0;
  const R = 52, Q = 2*Math.PI*R, arc = C.map(c => { const v = (B.v[c]||0)/S*Q, h = `<circle cx="70" cy="70" r="${R}" stroke="${catc(c)}" stroke-dasharray="${Math.max(0,v-2.5)} ${Q}" stroke-dashoffset="${-a}"/>`; a += v; return h }).join('');
  return `<div class="bd"><div class="pie"><svg viewBox="0 0 140 140" role="img" aria-label="${C.map(c => `${c} ${nt(B.v[c]||0)}`).join('、')}"><g transform="rotate(-90 70 70)" fill="none" stroke-width="21">${arc}</g></svg><div><small>日本花費</small><b>${n0(S)}</b></div></div><ul>${C.map(c => { const s = spent(i,c), v = B.v[c]||0; return `<li style="--c:${catc(c)}"><span>${c}</span><b>${n0(v)}</b><i><u style="width:${v ? Math.min(100,s/v*100) : 100}%"></u></i>${s > 0 ? `<small class="${s > v ? 'ov' : ''}">花了 ${n0(s)}</small>` : ''}</li>` }).join('')}</ul></div>
  <dl class="fu"><div><dt>${sp > S ? '超過' : '還能花'}</dt><dd>${nt(Math.abs(S-sp))}</dd></div>${B.hi ? `<div><dt>全部選最貴的</dt><dd>${nt(B.hi)}</dd></div>` : ''}${F.map(f => `<div><dt>${esc(f[0])}</dt><dd>${nt(f[1])}</dd></div>`).join('')}${F.length ? `<div class="al"><dt>加起來</dt><dd>${nt(S+F.reduce((t,f) => t+f[1],0))}${B.hi ? `<small>最多 ${nt(B.hi+F.reduce((t,f) => t+f[1],0))}</small>` : ''}</dd></div>` : ''}</dl><button class="ad" type="button" data-bu>改預算</button>` }
function budForm(i){ L.querySelector('.ed')?.remove(); const B = BU[i] || {v:BDEF,fut:[]}, f = B.fut?.[0] || ['','']; const d = document.createElement('div'); d.className = 'ed'; d.innerHTML = `<form class="add bf" novalidate data-i="${i}"><header class="w"><h2>${M[i]}的預算</h2><button type="button" class="x" data-close aria-label="關閉">${ic('x')}</button></header>${BC.map((c,k) => `<label${k===4 ? ' class="w"' : ''}>${c} NT$<input class="amt" id="b-${k}" inputmode="numeric" autocomplete="off" value="${B.v[c]||''}"></label>`).join('')}<label>之後的花費<input type="text" id="b-fn" maxlength="14" autocomplete="off" value="${esc(f[0])}"></label><label>NT$<input class="amt" id="b-fa" inputmode="numeric" autocomplete="off" value="${f[1]||''}"></label><div class="err" role="alert"></div><button class="go">存起來</button></form>`; L.append(d) }
function saveBud(){ const i = +L.querySelector('.bf').dataset.i, v = {}; BC.forEach((c,k) => { const n = num($('#b-'+k).value); if (n > 0) v[c] = Math.round(n) }); if (!Object.keys(v).length) return L.querySelector('.bf .err').textContent = '至少填一格'; const a = num($('#b-fa').value); BU[i] = {...BU[i],v,fut:a > 0 ? [[$('#b-fn').value.trim() || '之後的花費',Math.round(a)]] : [],u:Date.now(),d:1}; saveB(); L.querySelector('.ed').remove(); again(); drawLedger(); toast('存好了') }
function books(){ const i = ME, B = i < 0 ? [] : mine(i), S = i < 0 ? [] : shLive().filter(e => e.who.includes(i) && !e.ok);
  const li = e => `<button class="or" type="button" data-oe="${esc(e.id)}"><time>${e.date.slice(5).split('-').map(Number).join('/')}</time><span><b>${esc(e.what)}</b><small><i style="--c:${catc(e.cat)}">${esc(e.cat)}</i>${esc([e.pay,e.note].filter(Boolean).join('・'))}</small></span><em>${nt(tw(e))}${e.cur==='JPY' ? `<small>${yen(e.amt)}</small>` : ''}</em></button>`;
  return `<section class="me3"><h3>自己的帳本</h3><div class="mt">${M.map((m,k) => `<button type="button" data-me="${k}" aria-expanded="${k===i}"><b>${m}</b></button>`).join('')}</div>${i < 0 ? '' : `<div class="mp" style="--k:${i}">${budBox(i)}<h4>花費${B.length ? `<span>${nt(B.reduce((t,e) => t+tw(e),0))}</span>` : ''}</h4>${cut('o'+i,B).map(li).join('')}${moreB('o'+i,B.length)}<button class="ad go2" type="button" data-oa>記${M[i]}的帳</button>${S.length ? `<button class="slk" type="button" data-ob="${i}"><b>${M[i]}要買的 ${S.length} 樣東西</b><span>${costOf(S) ? nt(costOf(S)) : ''}</span>${ic('down')}</button>` : ''}</div>`}</section>` }
const seg = (n,t,l,on) => `<div class="seg">${l.map(([v,s]) => `<label><input type="${t}" name="${n}" value="${esc(v)}" ${on(v)?'checked':''}><span>${esc(s)}</span></label>`).join('')}</div>`;
function editor(e,p){ const o = e || {what:'',amt:'',cur:keep.cur,cat:keep.cat,pay:keep.pay,by:keep.by,for:M.map((_,i) => i),date:today(),note:'',...p}; L.querySelector('.ed')?.remove(); const d = document.createElement('div'); d.className = 'ed'; d.dataset.id = e?.id || '';
  d.innerHTML = `<form class="add" novalidate><header class="w"><h2>${e?'修改':'記一筆'}</h2>${e?`<button type="button" class="dl" data-del>刪除</button>`:''}<button type="button" class="x" data-close aria-label="關閉">${ic('x')}</button></header>
  <fieldset class="w"><legend>記在哪本帳</legend>${seg('bk','radio',[['','共用'],...M.map((m,i) => [i,m])],v => v===(own(o) ? o.by : ''))}</fieldset>
  <label class="w">項目<input type="text" name="what" id="f-what" maxlength="40" autocomplete="off" value="${esc(o.what)}"></label>
  <label>金額<input class="amt" name="amt" id="f-amt" inputmode="decimal" autocomplete="off" value="${o.amt}"></label>
  <fieldset><legend>幣別</legend>${seg('cur','radio',[['JPY','日圓'],['TWD','台幣']],v => v===o.cur)}</fieldset>
  <div class="w jp">${rateBox('f-rate')}<output id="f-tw"></output><label class="ac">刷卡後實際扣的台幣<input name="twd" id="f-twd" inputmode="decimal" autocomplete="off" placeholder="知道再填" value="${o.twd||''}"></label></div>
  <fieldset class="w cs"><legend>類別</legend>${seg('cat','radio',[...cats(),TR].map(c => [c,c]),v => v===o.cat)}<div class="nc"><input type="text" id="f-nc" maxlength="8" autocomplete="off" placeholder="自己新增類別"><button type="button" data-nc>加入</button></div></fieldset>
  <fieldset class="w"><legend>付款方式</legend>${seg('pay','radio',PAYS.map(p => [p,p]),v => v===o.pay)}</fieldset>
  <fieldset class="w sh"><legend id="l-by">誰付</legend>${seg('by','radio',M.map((m,i) => [i,m]),v => v===o.by)}</fieldset>
  <fieldset class="w sh"><legend><span id="l-for">誰要分</span><output id="f-each"></output></legend>${seg('for','checkbox',M.map((m,i) => [i,m]),v => own(o) || o.for.includes(v))}</fieldset>
  <label>日期<input type="date" name="date" id="f-date" value="${o.date}"></label>
  <label>備註<input type="text" name="note" id="f-note" maxlength="80" autocomplete="off" value="${esc(o.note)}"></label>
  <fieldset class="w sh"><legend>狀態</legend>${seg('st','radio',[['','一般'],['est','估計'],['done','已結清']],v => v===(o.st||''))}</fieldset>
  <div class="err" role="alert"></div><button class="go">${e?'改好了':'記下來'}</button></form>`; L.append(d); each(); if (!e) $('#f-what').focus({preventScroll:true}) }
const num = v => +String(v||'').normalize('NFKC').replace(/[,，\s¥$]/g,'').replace(/^NT/i,'');
function each(){ const q = L.querySelector('form'); if (!q) return; const f = new FormData(q), a = num(f.get('amt')), n = f.getAll('for').length, jp = f.get('cur')==='JPY', rv = num(f.get('rate')) || RT.v, act = num(f.get('twd')), t = jp ? act > 0 ? act : Math.round(a*rv) : a, tr = f.get('cat')===TR; q.querySelector('.jp').hidden = !jp; const ob = f.get('bk')!=='', tl = q.querySelector(`input[name=cat][value="${TR}"]`); q.querySelectorAll('.sh').forEach(x => x.hidden = ob); tl.parentNode.hidden = ob; if (ob && tl.checked) q.querySelector('input[name=cat][value="吃"]').checked = true; $('#f-tw').textContent = jp && a > 0 ? `約 ${nt(a*rv)}` : ''; $('#l-by').textContent = tr ? '誰轉的' : '誰付'; $('#l-for').textContent = tr ? '轉給誰' : '誰要分'; $('#f-each').textContent = !tr && t > 0 && n ? `每人 ${nt(t/n)}` : '' }
function ledger(o,vw){ L.hidden = !o; if (o) { VW = vw || 'money'; L.innerHTML = ''; SY.same = 0; drawLedger(); try { history.pushState(st,'') } catch {} tickSync() } else history.back() }

/* 購物清單：打東西的名字就帶出路線上買得到的地方；店名用 OpenStreetMap 查分店和位置 */
const DAYN = d => T.days.find(q => q.id===d), stopsOf = d => DAYN(d).parts.flatMap(p => p.stops), sid = (d,s) => stopsOf(d).find(o => o.id===s), nearOf = (d,ll) => stopsOf(d).map(o => [dist(o.ll,ll),o]).sort((a,b) => a[0]-b[0])[0];
const norm = v => String(v||'').normalize('NFKC').toLowerCase().replace(/\s/g,''), okAt = a => a && typeof a.n==='string' && DAYN(a.d) && (a.s ? !!sid(a.d,a.s) : Array.isArray(a.ll) && a.ll.length===2), atS = a => a.s || nearOf(a.d,a.ll)[1].id;
SH.forEach(e => e.at = e.at.filter(okAt));
const ALIAS = [[/uniqlo|優衣庫|优衣库/,'ユニクロ'],[/無印|muji/,'無印良品'],[/大創|daiso/,'ダイソー'],[/松本清/,'マツモトキヨシ'],[/寶可夢|pokemon|神奇寶貝/,'ポケモンセンター'],[/tutu/,'チュチュアンナ'],[/唐吉|驚安|donki/,'ドン・キホーテ'],[/loft/,'ロフト'],[/^gu$/,'ジーユー'],[/友都八喜|yodobashi/,'ヨドバシカメラ'],[/bic/,'ビックカメラ'],[/hands|台隆/,'ハンズ'],[/3coins|三枚/,'3COINS'],[/7-?11/,'セブン-イレブン'],[/全家/,'ファミリーマート'],[/lawson|羅森/,'ローソン'],[/永旺|aeon/,'イオン'],[/^abc/,'ABC-MART']];
const jp1 = q => { const n = norm(q), h = ALIAS.find(a => a[0].test(n)); return h ? h[1] : q };
const whoS = w => !w.length || w.length===M.length ? '大家' : w.map(i => M[i]).join('、');
const shLive = () => SH.filter(e => !e.x), shAt = (d,s) => shLive().filter(e => e.at.some(a => a.d===d && atS(a)===s));
function shopPins(p){ const d = day().id, seen = new Set(), o = []; shLive().forEach(e => !e.ok && e.at.forEach(a => { if (a.d!==d || !a.ll || seen.has(a.n)) return; const s = atS(a), h = p.stops.find(x => x.id===s); if (!h || dist(h.ll,a.ll) < 45) return; seen.add(a.n); o.push({...a,s}) })); return o }
function shopSeen(){ navSync(); if (nav || st.d < 0 || curKey === undefined) return; if (st.s >= 0 && !card.hidden) renderCard(); if (map && mapReady && !st.c) showDay(false) }
/* 圖：先看自己加的，再看幫圓圓找好的 */
const picOf = e => IM[e.id]?.s || PICS[e.im] || '', costOf = l => l.reduce((t,e) => t+(e.pr||0)*(e.q||1),0)*RT.v;
const priceOf = e => e.pr ? `<span class="pc"><b>${yen(e.pr)}</b> 含稅${e.pn && e.pn!==e.pr ? `<i>${yen(e.pn)} 未稅</i>` : ''}${e.q > 1 ? `<i>× ${e.q}</i>` : ''}</span>` : '';
const shopRow = (e,sub) => { const p = picOf(e); return `<div class="sr si${e.ok ? ' ok' : ''}"><button class="ck" type="button" data-ck="${esc(e.id)}" aria-pressed="${!!e.ok}" aria-label="${esc(e.what)}${e.ok ? '買到了' : '還沒買'}"><i class="bx"></i></button><button class="th${p ? '' : ' no'}" type="button" data-${p ? 'pv' : 'pa'}="${esc(e.id)}" aria-label="${p ? '看' : '加'}${esc(e.what)}的圖">${p ? `<img src="${p}" alt="">` : ic('plus')}</button><button class="stx" type="button" data-se="${esc(e.id)}"><b>${esc(e.what)}${e.q > 1 && !e.pr ? ` × ${e.q}` : ''}</b>${priceOf(e)}<small>${e.g ? `<q>${esc(e.g)}</q>` : ''}${esc([e.g || SW==='g' || (e.who.length===1 && SW===e.who[0]) ? '' : whoS(e.who),sub,e.note].filter(Boolean).join('・'))}</small></button></div>` };
/* 挑圖或拍照：縮到 280 px 再存 */
function pickPic(done){ const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.hidden = true; document.body.append(i); i.onchange = async () => { const f = i.files[0]; i.remove(); if (!f) return; try { const u = URL.createObjectURL(f), m = new Image(); m.src = u; await m.decode(); const k = Math.min(1,280/Math.max(m.width,m.height)), c = document.createElement('canvas'); c.width = Math.max(1,Math.round(m.width*k)); c.height = Math.max(1,Math.round(m.height*k)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(m,0,0,c.width,c.height); URL.revokeObjectURL(u); done(c.toDataURL('image/jpeg',.7)) } catch { toast('這張圖打不開，換一張試試') } }; i.click() }
function setPic(id,s){ IM[id] = {u:Date.now(),s,d:1}; saveI() }
function bigPic(e,el){ popFrom = el; const P = $('#pop'); P.className = 'up'; P.innerHTML = `<div class="sq bp in" role="dialog" aria-modal="true" aria-label="${esc(e.what)}"><button class="x" aria-label="關閉">${ic('x')}</button><img src="${picOf(e)}" alt=""><b>${esc(e.what)}</b>${priceOf(e)}<button class="ad" type="button">換圖</button></div>`; P.hidden = false; P.querySelector('.ad').onclick = () => pickPic(s => { setPic(e.id,s); unpop(); touchS(); if (!L.hidden) drawLedger() }); P.querySelector('.x').focus({preventScroll:true}) }
let SW = J('stm-sw',MINE ? 0 : -1); if (SW!=='g' && !M[SW]) SW = -1;
function shopBox(o){ const d = day().id, l = shAt(d,o.id); if (!l.length && o.cat!=='buy') return ''; const sub = e => { const a = e.at.find(a => a.d===d && atS(a)===o.id); return a.ll && dist(a.ll,o.ll) > 45 ? `${a.n}，離這裡 ${mt(dist(a.ll,o.ll))}` : a.n!==(o.sh||o.name) && a.s && o.id==='clis' ? a.n : '' }; return `<div class="sb"><h4>要買的東西</h4>${l.map(e => shopRow(e,sub(e))).join('')}<button class="ad" type="button" data-sa="${d}/${esc(o.id)}">加要買的東西</button></div>` }
function bindShop(){ card.querySelectorAll('.sb button').forEach(b => b.onclick = () => { if (moved) return; if (b.dataset.ck || b.dataset.pv || b.dataset.pa) return shopClick(b); ledger(true,'shop'); if (b.dataset.se) return shopForm(SH.find(e => e.id===b.dataset.se)); const [d,s] = b.dataset.sa.split('/'), o = sid(d,s); shopForm(null,[{d,s,n:o.sh||o.name}]) }) }
function drawShop(stay){ const y = L.querySelector('.lb2')?.scrollTop || 0, g = G(), all = shLive(), gs = all.filter(e => e.g), f0 = stay && L.querySelector('.ed'); if (SW==='g' && !gs.length) SW = -1; const A = SW==='g' ? gs : SW < 0 ? all : all.filter(e => e.who.includes(SW)), lf = A.filter(e => !e.ok);
  const DS = T.days.map(d => { const m = new Map(); lf.forEach(e => e.at.forEach(a => { if (a.d!==d.id || e.at[0]!==a) return; if (!m.has(a.n)) m.set(a.n,{a,l:[]}); m.get(a.n).l.push(e) })); return [d,[...m.values()]] }).filter(q => q[1].length), no = lf.filter(e => !e.at.length), dn = A.filter(e => e.ok);
  const also = (e,a) => { const o = e.at.filter(q => q.d!==a.d || q.n!==a.n); return o.length ? `也可以 ${o.map(q => q.n===a.n ? DAYN(q.d).d : q.d===a.d ? q.n : `${DAYN(q.d).d} ${q.n}`).join('、')}` : '' };
  const plc = ({a,l},d) => `<div class="sp"><div class="sn"><b>${esc(a.n)}</b><button type="button" data-go="${d.id}/${esc(atS(a))}">看地圖</button></div>${l.map(e => shopRow(e,also(e,a))).join('')}</div>`, sec = (h,l,f) => l.length ? `<section class="sd"><h3>${h}</h3><div class="sp">${l.map(e => shopRow(e,f ? f(e) : '')).join('')}</div></section>` : '';
  const wh = e => e.at[0] ? `${DAYN(e.at[0].d).d} ${e.at[0].n}` : '', gm = new Map(); if (SW==='g') A.forEach(e => { if (!gm.has(e.g)) gm.set(e.g,[]); gm.get(e.g).push(e) });
  const cap = BU[0]?.v?.['伴手禮'], tot = SW==='g' ? `<div class="stt"><span>伴手禮</span><b>${nt(costOf(A))}</b>${cap ? `<small>上限 ${n0(cap)}，還能買 ${n0(Math.max(0,cap-costOf(A)))}</small>` : ''}</div>` : costOf(lf) ? `<div class="stt"><span>還沒買的</span><b>${nt(costOf(lf))}</b><small>${lf.length} 樣</small></div>` : '';
  L.innerHTML = `<div class="lb2 shp">${tabs()}<div class="seg swb">${[[-1,'全部'],...M.map((m,i) => [i,m]),...(gs.length ? [['g','伴手禮']] : [])].map(([v,l]) => `<button type="button" data-sw="${v}" aria-pressed="${SW===v}">${l}</button>`).join('')}</div>${tot}${!A.length ? '<p class="empty">還沒有東西</p>' : SW==='g' ? [...gm].map(([k,l]) => `<section class="sd"><h3>${esc(k)}<span>${nt(costOf(l))}</span></h3><div class="sp">${l.map(e => shopRow({...e,g:''},wh(e))).join('')}</div></section>`).join('') : `${DS.map(([d,l]) => `<section class="sd"><h3>${d.d}<span>${esc(d.name)}</span></h3>${l.map(q => plc(q,d)).join('')}</section>`).join('')}${sec('路線上沒有',no)}${sec('買到了',dn)}`}${g.u ? `<p class="hint lk"><span><small>${syncText()}</small></span></p>` : ''}</div><button class="big" type="button" data-shop><b>＋ 加要買的東西</b></button>`;
  L.querySelector('.lb2').scrollTop = y; if (f0) L.append(f0) }
let SF = null;
function shopForm(e,at,w){ L.querySelector('.ed')?.remove(); SF = {id:e?.id,at:(e?.at || at || []).map(a => ({...a})),hits:[],o:[],t:0,pre:!e && !!at}; const d = document.createElement('div'); d.className = 'ed'; d.dataset.id = e?.id || '';
  SF.pic = e ? picOf(e) : ''; d.innerHTML = `<form class="add sf" novalidate><header class="w"><h2>${e ? '修改' : '加要買的東西'}</h2>${e ? '<button type="button" class="dl" data-sx>刪除</button>' : ''}<button type="button" class="x" data-close aria-label="關閉">${ic('x')}</button></header>
  <label class="w">要買什麼<input type="text" id="s-what" maxlength="40" autocomplete="off" placeholder="" value="${esc(e?.what||'')}"></label>
  <div class="w pcs"><button type="button" class="th${SF.pic ? '' : ' no'}" data-pf aria-label="加圖片">${SF.pic ? `<img src="${SF.pic}" alt="">` : ic('plus')}</button><label>含稅 ¥<input class="amt" id="s-pr" inputmode="numeric" autocomplete="off" value="${e?.pr||''}"></label><label>未稅 ¥<input class="amt" id="s-pn" inputmode="numeric" autocomplete="off" value="${e?.pn||''}"></label><label>幾個<input class="amt" id="s-q" inputmode="numeric" autocomplete="off" value="${e?.q||1}"></label></div>
  <label class="w">在哪裡買<input type="text" id="s-where" maxlength="40" autocomplete="off" placeholder="店名"></label>
  <div class="w" id="s-hit" aria-live="polite"></div>
  <div class="w" id="s-at"></div>
  <fieldset class="w"><legend>誰要買</legend>${seg('sw','checkbox',M.map((m,i) => [i,m]),v => (e?.who || w || M.map((_,i) => i)).includes(v))}</fieldset>
  <fieldset class="w"><legend>誰看得到</legend>${seg('pv','radio',[['','大家'],['1','只有我']],v => (v==='1')===!!e?.pv)}</fieldset>
  <label class="w">送給誰<input type="text" id="s-g" maxlength="12" autocomplete="off" value="${esc(e?.g||'')}"></label>
  <label class="w">備註<input type="text" id="s-note" maxlength="80" autocomplete="off" value="${esc(e?.note||'')}"></label>
  <div class="err" role="alert"></div><button class="go">${e ? '改好了' : '加進清單'}</button></form>`; L.append(d); shopAt(); shopHits(); if (!e) $('#s-what').focus({preventScroll:true}) }
/* 同一個地方可以排很多天 */
function shopAt(){ const g = new Map(); SF.at.forEach(a => { if (!g.has(a.n)) g.set(a.n,{...a,ds:new Set()}); g.get(a.n).ds.add(a.d) }); SF.g = [...g.values()];
  const can = a => T.days.filter(d => a.s ? stopsOf(d.id).some(o => o.id===a.s) || a.ds.has(d.id) : nearOf(d.id,a.ll)[0] < 2500 || a.ds.has(d.id));
  $('#s-at').innerHTML = SF.g.length ? `<span class="lbl">哪天去</span>${SF.g.map((a,i) => `<div class="sa"><div><b>${esc(a.n)}</b><button type="button" data-rm="${i}" aria-label="拿掉${esc(a.n)}">${ic('x')}</button></div><div class="dy">${can(a).map(d => `<button type="button" data-dy="${i}/${d.id}" aria-pressed="${a.ds.has(d.id)}">${d.d}</button>`).join('')}</div></div>`).join('')}` : '' }
function shopHits(){ const w = norm($('#s-what').value), q = norm($('#s-where').value), out = [], has = o => SF.at.some(a => a.n===o.n && a.d===o.d), add = (n,d,s,ll,x) => { if (!out.some(o => o.n===n && o.d===d)) out.push({n,d,s,ll,x}) };
  if (w && !q) T.buy.filter(b => b.k.some(k => { const m = norm(k); return m.includes(w) || w.includes(m) })).forEach(b => b.at.forEach(([d,s,n]) => add(n,d,s)));
  if (q) T.days.forEach(d => stopsOf(d.id).forEach(o => { if (['buy','eat','st'].includes(o.cat) && !o.alts && norm(o.name+(o.sh||'')).includes(q)) add(o.sh||o.name,d.id,o.id) }));
  SF.hits.forEach(h => T.days.map(d => [nearOf(d.id,h.ll),d.id]).filter(x => x[0][0] < 2500).sort((a,b) => a[0][0]-b[0][0]).slice(0,3).forEach(([[m,o],d]) => add(h.n,d,'',h.ll,`離${o.cat==='stay' ? '飯店' : o.alts ? '吃飯的地方' : o.sh||o.name} ${mt(m)}`))); SF.o = out;
  const gq = $('#s-where').value.trim() || $('#s-what').value.trim(), base = SF.at[0]?.d || day()?.id, near = {'0102':'青森駅','0103':'青森駅','0104':'青森駅','0105':'盛岡駅','0106':'角館駅'}[base] || '仙台駅';
  $('#s-hit').innerHTML = `${out.length ? `<span class="lbl">路線上買得到的地方</span><div class="hs">${out.slice(0,12).map((o,i) => `<button type="button" data-h="${i}" aria-pressed="${has(o)}"><i class="bx"></i><span><b>${esc(o.n)}</b><small>${DAYN(o.d).d}${o.x ? '・'+esc(o.x) : ''}</small></span></button>`).join('')}</div>` : ''}${SF.busy ? '<p class="hint">找店中</p>' : gq && !out.length && !SF.pre ? '<p class="hint">路線附近沒找到</p>' : ''}${gq ? `<a class="gg" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(gq+' '+near)}" target="_blank" rel="noopener">${ic('pin')}在 Google 地圖找「${esc(gq)}」</a>` : ''}` }
async function shopFind(q){ const f = SF, n = ++f.t; if (q.trim().length < 2) { f.hits = []; f.busy = false; return shopHits() } f.busy = true; shopHits(); let r = [];
  try { const l = (await (await fetch('https://photon.komoot.io/api/?limit=25&bbox=139.6,37.9,142.2,41.6&lat=38.26&lon=140.88&q='+encodeURIComponent(jp1(q)))).json()).features, seen = [];
    r = l.filter(x => x.properties.name && !['garden','vacant','bus_stop','residential'].includes(x.properties.osm_value)).map(x => { const ll = x.geometry.coordinates.map(v => +v.toFixed(6)); return {n:x.properties.name,ll,r:Math.min(...T.days.map(d => nearOf(d.id,ll)[0]))} }).filter(h => h.r < 2500 && !seen.some(s => s.n===h.n && dist(s.ll,h.ll) < 60) && seen.push(h)).sort((a,b) => a.r-b.r).slice(0,4);
    const c = {}; r.forEach(h => { c[h.n] = (c[h.n]||0)+1 }); r.forEach(h => { if (c[h.n] < 2) return; const o = T.days.flatMap(d => stopsOf(d.id)).filter(o => !o.alts && o.cat!=='stay').sort((a,b) => dist(a.ll,h.ll)-dist(b.ll,h.ll))[0]; h.n += `（${o.sh||o.name}附近 ${mt(dist(o.ll,h.ll))}）` }) } catch {}
  if (f!==SF || n!==f.t || !L.querySelector('.sf')) return; f.hits = r; f.busy = false; shopHits() }
let sfT = 0; function shopInput(e){ const id = e.target.id; if (id!=='s-what' && id!=='s-where') return; clearTimeout(sfT); SF.t++; SF.hits = []; SF.busy = false; SF.pre = false; shopHits(); const w = $('#s-where').value, q = w || $('#s-what').value; if (!w && SF.o.length) return; if (q.trim().length > 1) { SF.busy = true; shopHits(); sfT = setTimeout(() => SF && L.querySelector('.sf') && shopFind(q),450) } }
function saveShop(){ const what = $('#s-what').value.trim(), er = L.querySelector('.sf .err'); if (!what) { er.textContent = '寫一下要買什麼。'; return $('#s-what').focus() } const who = [...L.querySelectorAll('input[name=sw]:checked')].map(i => +i.value), v = {what,who:who.length ? who : M.map((_,i) => i),at:SF.at,note:$('#s-note').value.trim(),u:Date.now(),d:1}, pr = num($('#s-pr').value), pn = num($('#s-pn').value), q = Math.round(num($('#s-q').value)), o = SF.id && SH.find(e => e.id===SF.id); v.pr = pr > 0 ? pr : pn > 0 ? Math.floor(pn*1.1) : undefined; v.pn = pn > 0 ? pn : pr > 0 ? Math.ceil(pr/1.1) : undefined; v.q = q > 1 ? Math.min(q,99) : undefined; v.g = $('#s-g').value.trim() || undefined; v.pv = L.querySelector('input[name=pv]:checked')?.value ? 1 : undefined; if (o && !!o.pv!==!!v.pv && IM[o.id]) { IM[o.id].u = Date.now(); IM[o.id].d = 1 } const nid = o?.id || Date.now().toString(36)+Math.random().toString(36).slice(2,6); if (o) Object.assign(o,v); else SH.push({id:nid,ok:0,...v}); if (SF.np) setPic(nid,SF.np); L.querySelector('.ed').remove(); touchS(); drawLedger(); toast(o ? '改好了' : '加進清單了') }
function shopClick(b){ const D = b.dataset;
  if (D.sw) { SW = D.sw==='g' ? 'g' : +D.sw; LS.set('stm-sw',JSON.stringify(SW)); drawShop(); L.querySelector('.lb2').scrollTop = 0; return true }
  if (D.pv) { bigPic(SH.find(e => e.id===D.pv),b); return true } if (D.pa) { pickPic(s => { setPic(D.pa,s); touchS(); if (!L.hidden) drawLedger() }); return true }
  if ('pf' in D) { pickPic(s => { SF.np = s; const t = L.querySelector('[data-pf]'); if (t) { t.classList.remove('no'); t.innerHTML = `<img src="${s}" alt="">` } }); return true }
  if (D.ck) { const o = SH.find(e => e.id===D.ck); o.ok = o.ok ? 0 : 1; o.u = Date.now(); o.d = 1; touchS(); if (!L.hidden) drawLedger(); if (o.ok) toast('買到了',() => { if (L.hidden) ledger(true,'money'); editor(null,{what:o.what,cat:o.g ? '伴手禮' : '購物',...(o.pr ? {amt:o.pr*(o.q||1),cur:'JPY'} : {}),...(o.who.length===1 ? {st:'own',by:o.who[0]} : {for:o.who.length ? o.who : M.map((_,i) => i)})}) },'記一筆'); return true }
  if (D.se) { shopForm(SH.find(e => e.id===D.se)); return true } if ('shop' in D) { shopForm(); return true }
  if (D.go) { const [d,s] = D.go.split('/'), i = T.days.findIndex(q => q.id===d), p = T.days[i].parts.findIndex(q => q.stops.some(o => o.id===s)); L.hidden = true; go({d:i,p,s:T.days[i].parts[p].stops.findIndex(o => o.id===s)}); return true }
  if (D.h) { const o = SF.o[+D.h], i = SF.at.findIndex(a => a.n===o.n && a.d===o.d); if (i >= 0) SF.at.splice(i,1); else SF.at.push({d:o.d,n:o.n,...(o.s ? {s:o.s} : {ll:o.ll})}); shopAt(); shopHits(); return true }
  if (D.rm) { const a = SF.g[+D.rm]; SF.at = SF.at.filter(q => q.n!==a.n); shopAt(); shopHits(); return true }
  if (D.dy) { const [i,d] = D.dy.split('/'), a = SF.g[+i], k = SF.at.findIndex(q => q.n===a.n && q.d===d); if (k >= 0) SF.at.splice(k,1); else SF.at.push({d,n:a.n,...(a.s ? {s:a.s} : {ll:a.ll})}); shopAt(); shopHits(); return true }
  if ('sx' in D) { const o = SH.find(e => e.id===SF.id), c = {...o}; L.querySelector('.ed').remove(); o.x = 1; o.u = Date.now(); o.d = 1; touchS(); drawLedger(); toast('刪掉了', () => { const k = SH.findIndex(e => e.id===c.id), n = {...c,u:Date.now(),d:1}; if (k < 0) SH.push(n); else SH[k] = n; touchS(); if (!L.hidden) drawLedger() }, '復原'); return true }
  return false }
/* 天氣穿搭隨身：天氣連網會自己更新，連不上就用出發前查的 */
const WP = {sendai:['仙台',38.264,140.88],matsu:['松島',38.37,141.06],zao:['藏王溫泉',38.17,140.396],fox:['狐狸村',38.04,140.53],ao:['青森',40.829,140.734],hiro:['弘前',40.6,140.47],hakko:['八甲田山上',40.68,140.86],gosho:['五所川原',40.81,140.45],mori:['盛岡',39.7,141.14],mizu:['水沢溫泉',39.79,140.76],kaku:['角館',39.59,140.56]};
/* 高、低、天氣代碼、降水機率、風 */
let WF = J('stm-wx',null) || {t:0,d:{'1229':{sendai:[3,-1,51,74,2]},'1230':{sendai:[4,-2,1,84,3],matsu:[4,0,1,84,8]},'1231':{sendai:[9,-3,3,43,2],zao:[5,-5,3,47,3]},'0101':{sendai:[8,-1,73,100,8],fox:[4,-8,80,100,9]},'0102':{sendai:[2,-1,85,90,5],ao:[-4,-5,85,100,8]},'0103':{ao:[-2,-5,85,99,8],hiro:[-3,-8,85,75,4]},'0104':{ao:[-2,-5,85,95,6],hakko:[-11,-14,73,95,5],gosho:[-2,-4,85,86,7]},'0105':{ao:[-2,-4,85,77,6],mori:[0,-7,73,60,3],mizu:[-6,-10,73,82,3]},'0106':{mizu:[-5,-14,71,61,5],kaku:[-1,-12,71,78,2]},'0107':{mizu:[-5,-15,71,49,3],sendai:[2,-17,45,14,3]}}};
const SKY = c => c===0 ? '晴' : c < 3 ? '多雲時晴' : c===3 ? '陰' : c < 50 ? '有霧' : c < 58 ? '毛毛雨' : c < 66 ? '下雨' : c < 68 ? '凍雨' : c < 78 ? '下雪' : c < 83 ? '陣雨' : c < 87 ? '陣雪' : '雷雨';
/* [地點, 穿, 帶]；要選的那兩天，一個選項一份 */
const ALLB = ['羽絨外套、雪靴'], WEAR = {
  '1229':[[['sendai'],['薄內搭＋帽T','長裙＋中厚光腿神器','羽絨外套、雪靴直接穿上飛機'],['護照、訂位代碼、西瓜卡','日幣現金、信用卡、提款卡','行動電源放隨身，不能託運','圍巾、手套，落地就 −1 度']]],
  '1230':[[['matsu','sendai'],['發熱衣＋帽T','短裙＋最厚的光腿神器','羽絨外套、圍巾、雪靴','暖暖包 1 片，海邊風大'],['護照正本，免稅用','現金 ¥1,950：瑞巌寺、福浦橋、可頌、鯛魚燒','西瓜卡、折疊傘','大購物袋']]],
  '1231':[[['zao','sendai'],['薄內搭＋發熱衣＋帽T','防風暖褲，裡面穿中厚光腿神器；沒買到就最厚光腿神器＋長裙','羽絨外套、圍巾、毛帽、防水手套、雪靴','暖暖包 3 片：肚子、背、手'],['現金 ¥5,500：午餐、上湯、回程巴士','毛巾、¥100 硬幣 3 個、髮圈、塑膠袋','乾的襪子一雙','巴士票、西瓜卡、行動電源','泡完湯頭髮要全乾才上山']]],
  '0101':[[['fox'],['發熱衣＋帽T，帽繩塞進去','防風暖褲，裡面穿最厚的光腿神器','羽絨外套、毛帽、手套、雪靴','不要穿絲襪、不要圍長圍巾，狐狸會咬','暖暖包 2 片'],['現金 ¥1,500 門票','折疊傘、西瓜卡','食物收進包包拉好']],
          [['sendai'],['發熱衣＋帽T','長裙＋中厚光腿神器','羽絨外套、雪靴'],['折疊傘','護照正本，唐吉滿 ¥5,500 免稅']]],
  '0102':[[['sendai','ao'],['發熱衣＋帽T','長裙＋最厚的光腿神器','羽絨外套、圍巾、毛帽、雪靴','暖暖包 1 片'],['行李全部帶走，11:00 前退房','西瓜卡，車票先綁好','護照正本，初売り免稅','寄行李的錢，一件 ¥800 起']]],
  '0103':[[['ao','hiro'],['發熱衣＋帽T','另一件長裙＋最厚的光腿神器','羽絨外套、圍巾、手套、雪靴','暖暖包 1 片'],['學生證，兩間美術館都便宜','現金 ¥3,350：午餐、燈籠列車、回程','御守 ¥2,000','折疊傘']]],
  '0104':[[['hakko','ao'],['薄內搭＋發熱衣＋帽T','防風暖褲，裡面穿最厚的光腿神器','羽絨外套、圍巾、毛帽、防水手套、雪靴','暖暖包 3 片'],['巴士預約畫面','現金、西瓜卡','護唇膏、行動電源，太冷手機掉電很快']],
          [['gosho','ao'],['發熱衣＋帽T','短裙＋最厚的光腿神器','羽絨外套、圍巾、手套、雪靴','暖暖包 1 片'],['現金 ¥6,660','西瓜卡、衛生紙，烤魷魚會沾手']],
          [['ao'],['發熱衣＋帽T','短裙＋最厚的光腿神器','羽絨外套、毛帽、防水手套、雪靴','暖暖包 1 片'],['折疊傘','現金、西瓜卡']]],
  '0105':[[['ao','mori','mizu'],['發熱衣＋帽T','防風暖褲，拉行李比較好走','羽絨外套、圍巾、毛帽、手套、雪靴'],['行李全部帶走，10:00 前退房','西瓜卡，車票先綁好','現金 ¥5,580，用到 1/7','晚餐在盛岡買好帶上山']]],
  '0106':[[['mizu','kaku'],['發熱衣＋帽T','長裙＋最厚的光腿神器','羽絨外套、圍巾、毛帽、手套、雪靴','暖暖包 1 片，湖邊風大'],['零錢，羽後交通巴士付現','西瓜卡，こまち 車票','泡湯毛巾']]],
  '0107':[[['mizu','sendai'],['薄內搭＋帽T','防風暖褲','羽絨外套、雪靴穿上飛機'],['護照、行動電源放隨身','液體、果醬、酒放託運','免稅品不要拆，過完海關再開','西瓜卡、最後的零錢']]]};
const wDay = d => d < 0 ? T.days.findIndex(q => q.id===today().slice(5).replace('-','')) : d, dT = id => `${id > '1200' ? 2026 : 2027}-${id.slice(0,2)}-${id.slice(2)}`;
const deg = n => `${String(n).replace('-','−')}°`;
function wxRows(id,x){ return x[0].map(k => { const w = WF.d[id]?.[k]; return w ? `<div class="wr"><b>${WP[k][0]}</b><span class="hi">${deg(w[0])}</span><span class="lo">${deg(w[1])}</span><em>${SKY(w[2])}${w[3] >= 20 ? ` ${w[3]}%` : ''}${w[4] >= 7 ? '，風大' : ''}</em></div>` : '' }).join('') }
const wList = (h,l) => `<h4>${h}</h4><ul>${l.map(t => `<li>${hl(t)}</li>`).join('')}</ul>`;
const wBox = (id,x) => `${wxRows(id,x)}${wList('穿',x[1])}${wList('帶',x[2])}`;
/* 每天第一站下面的那張 */
function dayBox(o){ const d = day(), i = d.opt ? st.p : 0; return d.parts[i]?.stops[0]===o && (d.opt || st.p===0) && WEAR[d.id] ? `<section class="dw">${wBox(d.id,WEAR[d.id][i] || WEAR[d.id][0])}</section>` : '' }
async function wxGet(){ if (Date.now()-WF.t < 36e5) return; const K = Object.keys(WP); try { const j = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${K.map(k => WP[k][1])}&longitude=${K.map(k => WP[k][2])}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max&timezone=Asia%2FTokyo&forecast_days=11&wind_speed_unit=ms`)).json(), d = JSON.parse(JSON.stringify(WF.d)); T.days.forEach(q => { const n = j[0].daily.time.indexOf(dT(q.id)); if (n < 0) return; const ks = new Set(WEAR[q.id].flatMap(x => x[0])); d[q.id] = Object.fromEntries([...ks].map(k => { const D = j[K.indexOf(k)].daily; return [k,[Math.round(D.temperature_2m_max[n]),Math.round(D.temperature_2m_min[n]),D.weather_code[n],D.precipitation_probability_max[n] ?? 0,Math.round(D.wind_speed_10m_max[n])]] })) });
  WF = {t:Date.now(),d}; LS.set('stm-wx',JSON.stringify(WF)); if (!L.hidden && VW==='prep') drawPrep(); else if (L.hidden && !nav && st.s===0 && !card.hidden) renderCard() } catch {} }
let WD = -1, WO = 0;
/* 行前準備：現金照行程一天一天算；打勾只存在自己的手機 */
const CASH = [['12/30','瑞巌寺、福浦橋、可頌、鯛魚燒',1950],['12/31','焼肉 八幡、共同浴場、回程巴士',5500],['1/1','狐狸村門票',1500],['1/3','アンジュ、燈籠列車、回程車票',3350],['1/4','暖爐列車',6660],['1/5–1/7','田沢湖巴士、角館午餐、青柳家',5580]], CASHT = 30000;
const PREP = [
  ['穿的',[['coat','羽絨外套，防潑水的'],['heat','發熱衣褲 3–4 套'],['knit','毛衣或刷毛 2–3 件'],['pants','擋風的長褲 2 件'],['boots','防滑雪靴'],['socks','厚襪子 5 雙'],['hat','毛帽、圍巾、手套'],['warm','暖暖包']]],
  ['泡湯',[['towel','毛巾'],['coin','¥100 硬幣'],['tie','髮圈、塑膠袋']]],
  ['隨身包',[['pass','護照'],['ins','保險單截圖'],['card','信用卡兩張，一張 JCB'],['stu','學生證'],['power','行動電源、充電線','不能託運'],['med','常用的藥'],['skin','護唇膏、乳液'],['umb','折疊傘']]]];
let PC = J('stm-prep',{}), PX = J('stm-prep-x',[]); const saveP = () => { LS.set('stm-prep',JSON.stringify(PC)); LS.set('stm-prep-x',JSON.stringify(PX)) };
const tipBtn = t => `<button class="tipb" type="button" data-tip><i>!</i>${t}</button>`;
function drawPrep(stay){ if (WD < 0) WD = Math.max(0,wDay(-1)); wxGet(); const wd = T.days[WD], wo = WEAR[wd.id]; WO = Math.min(WO,wo.length-1); const y = L.querySelector('.lb2')?.scrollTop || 0, all = PREP.flatMap(g => g[1]).concat(PX), dn = all.filter(x => PC[x[0]]).length, sum = CASH.reduce((t,c) => t+c[2],0);
  const row = (x,own) => `<div class="sr${PC[x[0]] ? ' ok' : ''}"><button class="ck" type="button" data-pc="${esc(x[0])}" aria-pressed="${!!PC[x[0]]}" aria-label="${esc(x[1])}${PC[x[0]] ? '好了' : '還沒'}"><i class="bx"></i></button><div class="stx"><b>${esc(x[1])}</b>${x[2] ? `<small>${esc(x[2])}</small>` : ''}</div>${x[3] ? tipBtn('怎麼綁') : ''}${own ? `<button class="px" type="button" data-px="${esc(x[0])}" aria-label="刪掉${esc(x[1])}">${ic('x')}</button>` : ''}</div>`;
  L.innerHTML = `<div class="lb2 prep">${tabs()}<div class="dyb">${T.days.map((d,i) => `<button type="button" data-wd="${i}" aria-pressed="${i===WD}">${d.d}</button>`).join('')}</div>
  ${wo.length > 1 ? `<div class="seg wop">${wo.map((x,i) => `<button type="button" data-wo="${i}" aria-pressed="${i===WO}">${esc(wd.parts[i].name)}</button>`).join('')}</div>` : `<h3 class="wdn">${esc(wd.name)}</h3>`}
  <section class="dw">${wBox(wd.id,wo[WO])}</section>
  <p class="pn">行李 <b>${dn}</b> / ${all.length} 樣好了</p>
  <section class="sd"><h3>現金</h3><div class="sp csh"><div class="big1"><span>每人帶</span><b>¥${CASHT.toLocaleString()}</b><small>約 ${nt(CASHT*RT.v)}</small></div><table><tbody>${CASH.map(c => `<tr><th>${c[0]}</th><td>${c[1]}</td><td>¥${c[2].toLocaleString()}</td></tr>`).join('')}<tr><th></th><td>計程車、不能刷卡的店</td><td>¥${(CASHT-sum).toLocaleString()}</td></tr></tbody></table></div></section>
  ${PREP.map(([h,l]) => `<section class="sd"><h3>${h}</h3><div class="sp">${l.map(x => row(x)).join('')}</div></section>`).join('')}
  <section class="sd"><h3>自己加的</h3><div class="sp">${PX.map(x => row(x,1)).join('')}<form class="pf"><input type="text" id="p-new" maxlength="30" autocomplete="off" placeholder="要帶的東西" aria-label="要帶的東西"><button>加</button></form></div></section></div>`;
  L.querySelector('.lb2').scrollTop = y; const c = L.querySelector('.dyb [aria-pressed=true]'); if (c) c.parentNode.scrollLeft = c.offsetLeft-c.parentNode.clientWidth/2+c.offsetWidth/2 }
function prepClick(b){ const D = b.dataset; if (D.wd) { WD = +D.wd; WO = 0; drawPrep(); return true } if (D.wo) { WO = +D.wo; drawPrep(); return true } if ('tip' in D) { tip(b); return true } if (D.td) { TD[D.td] ? delete TD[D.td] : TD[D.td] = 1; LS.set('stm-todo',JSON.stringify(TD)); drawTodo(); navSync(); return true } if (D.tgo) { L.hidden = true; go({d:T.days.findIndex(d => d.id===D.tgo),p:0,s:-1,c:1}); return true } if (D.pc) { PC[D.pc] ? delete PC[D.pc] : PC[D.pc] = 1; saveP(); drawPrep(); return true } if (D.px) { PX = PX.filter(x => x[0]!==D.px); delete PC[D.px]; saveP(); drawPrep(); return true } return false }
function savePrep(){ const v = $('#p-new').value.trim(); if (!v) return; PX.push(['x'+Date.now().toString(36),v]); saveP(); drawPrep(); $('#p-new').focus({preventScroll:true}) }
/* 西瓜卡怎麼綁車票 */
function tip(el){ popFrom = el; const P = $('#pop'); P.className = 'up'; P.innerHTML = `<div class="sq tipc in" role="dialog" aria-modal="true" aria-label="把車票綁到西瓜卡"><button class="x" aria-label="關閉">${ic('x')}</button><h3>把車票綁到西瓜卡</h3>
  <div class="two"><div><small>iPhone 錢包</small><b>•••• 1234</b><em class="no">只有後四碼</em></div><div><small>Suica App</small><b>JE80 1234 5678<br>9012 3</b><em>完整 17 位，要這個</em></div></div>
  <h4>粉圓、小石</h4><ol><li><a href="https://apps.apple.com/tw/app/suica/id1156875272" target="_blank" rel="noopener">下載 Suica App</a>，台灣帳號就能裝。</li><li>打開後點自己那張西瓜卡。</li><li>把 JE 開頭的 17 位號碼傳給圓圓。</li></ol>
  <h4>圓圓</h4><ol start="4"><li>登入<a href="https://www.eki-net.com/" target="_blank" rel="noopener">えきねっと</a>，進「マイページ」。</li><li>在那班車按「ICカードを設定してください」。</li><li>選「手入力」，填三個人的號碼和名字，勾「ICカード情報を保存」。後面三班直接選，不用再打。</li><li>按「紐づけを自動で行う」。想自己排座位就選另一個。</li><li>四班車都要綁一次。</li></ol>
  <h4>搭車</h4><p>每個人用自己的手機過閘門。</p></div>`; P.hidden = false; P.querySelector('.x').focus({preventScroll:true}) }
/* 待辦事項：照期限排，做完打勾；上面三列自己算 */
const TODO = [['gem','12/31 前','申請 Gemini 學生方案','每月 NT$160，用學校信箱驗證，圓圓的',['打開','https://gemini.google.com/students']],
  ...(MINE?.todo || []),
  ['checkin','12/29 13:35 前','虎航線上報到','IT254，14:35 起飛',['打開','https://www.tigerairtw.com/']],
  ['ins','離開台灣前','買旅平險'],
  ['esim','離開台灣前','買 eSIM','',['KKday','https://www.kkday.com/zh-tw/product/154783']],
  ['swap','越早越好','1/2 新幹線改成 13:32','はやぶさ17 → はやぶさ21，不用手續費',['えきねっと','https://www.eki-net.com/']],
  ['vjw','出發前','填 Visit Japan Web','',['打開','https://www.vjw.digital.go.jp/']],
  ['atm','出發前','提款卡開通海外提款'],
  ['topup','出發前','西瓜卡儲值 ¥5,000'],
  ['zao','12/31 早上','看藏王有沒有點燈','',['官網','https://zaoropeway.co.jp/winter/juhyo.php']],
  ['d0101','12/31 前','決定 1/1 要去哪','',['看兩個選項','0101']],
  ['zen','1/1 前','請 Dormy 櫃台訂 1/7 善治郎'],
  ['suica','1/2 上車前','把車票綁到西瓜卡','','tip'],
  ['uosen','1/2 前','訂 1/2 晚餐','魚鮮水産',['線上訂位','https://www.hotpepper.jp/strJ000692841/']],
  ['koro','1/3 前','訂 1/3 晚餐','呼炉凪来',['線上訂位','https://www.hotpepper.jp/strJ004613087/']],
  ['kogin','1/3 早上','請櫃台問燈籠列車有沒有開','0172-32-6449'],
  ['d0104','1/3 前','決定 1/4 要去哪','八甲田的巴士要先預約',['看三個選項','0104']],
  ['jop','1/4 前','訂 1/4 晚餐','じょっぱり',['線上訂位','https://autoreserve.com/ja/restaurants/ZajafR7ArmgDqRSN8J8j']],
  ['komachi','1/5','買 1/6 的兩段こまち','田沢湖到角館來回，每人約 ¥3,640',['えきねっと','https://www.eki-net.com/']]];
let TD = J('stm-todo',{});
function drawTodo(stay){ const y = L.querySelector('.lb2')?.scrollTop || 0, lf = TODO.filter(x => !TD[x[0]]), ok = TODO.filter(x => TD[x[0]]), sh = shLive().filter(e => !e.ok).length, mo = calc().left, ml = T.days.flatMap(d => d.opt ? [] : stopsOf(d.id).filter(o => o.alts && EAT[o.id]==null).map(o => [d,o]));
  const row = x => `<div class="sr${TD[x[0]] ? ' ok' : ''}${x[0]==='gem' ? ' hot' : ''}"><button class="ck" type="button" data-td="${x[0]}" aria-pressed="${!!TD[x[0]]}" aria-label="${esc(x[2])}${TD[x[0]] ? '做完了' : '還沒做'}"><i class="bx"></i></button><div class="stx"><em>${x[1]}</em><b>${esc(x[2])}</b>${x[3] ? `<small>${esc(x[3])}</small>` : ''}${x[4]==='tip' ? tipBtn('怎麼綁') : x[4] ? /^h/.test(x[4][1]) ? `<a class="tl" href="${x[4][1]}" target="_blank" rel="noopener">${x[4][0]}</a>` : `<button class="tl" type="button" data-tgo="${x[4][1]}">${x[4][0]}</button>` : ''}</div></div>`;
  const au = [ml.length && [`${ml.length} 餐還沒選要吃哪家`,`data-go="${ml[0][0].id}/${ml[0][1].id}"`],sh && [`${sh} 樣東西還沒買`,'data-vw="shop"'],mo >= 1 && BK && [`${nt(mo)} 還沒繳清`,'data-vw="money"']].filter(Boolean);
  L.innerHTML = `<div class="lb2 prep todo">${tabs()}<section class="sd"><div class="sp">${lf.map(row).join('') || '<p class="empty">都做完了。</p>'}</div></section>${au.length ? `<div class="sp au">${au.map(a => `<button type="button" ${a[1]}><b>${a[0]}</b>${ic('down')}</button>`).join('')}</div>` : ''}${ok.length ? `<section class="sd"><h3>做完了</h3><div class="sp">${ok.map(row).join('')}</div></section>` : ''}</div>`; L.querySelector('.lb2').scrollTop = y }
/* 下面五顆雪地石頭：選到的會凸起來，點下去雪會抖落 */
const NAV = {money:'money',shop:'shop',prep:'prep',todo:'todo'};
function navSync(){ const on = L.hidden ? 'map' : NAV[VW]; document.querySelectorAll('#nb button').forEach(b => b.setAttribute('aria-current',b.dataset.n===on ? 'page' : 'false')); const sh = shLive().filter(e => !e.ok).length, td = TODO.filter(x => !TD[x[0]]).length, set = (n,v) => { const u = $(`#nb [data-n=${n}] u`); u.textContent = v || ''; u.hidden = !v }; set('shop',sh); set('todo',td); const c = $(`#nb [data-n=${on}]`), i = [...$('#nb').children].indexOf(c), B = $('#bny'); if (B.dataset.i !== String(i)) { const was = B.dataset.i; B.dataset.i = i; B.style.left = `${i*20+10}%`; if (was !== undefined && !calm()) B.animate([{transform:'translate(-50%,0) rotate(0)'},{transform:`translate(-50%,-17px) rotate(${i > +was ? 9 : -9}deg)`,offset:.45},{transform:'translate(-50%,2px) scale(1.12,.86)',offset:.82},{transform:'translate(-50%,0)'}],{duration:430,easing:'ease-out'}) } }
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function shakeSnow(b){ if (calm()) return; const s = b.querySelector('.stn'), c = s.querySelector('.cap'), W = s.offsetWidth; c.getAnimations().forEach(a => a.cancel());
  c.animate([{transform:'none'},{transform:'translate(-2.500px,1px) rotate(-3deg) scale(1.03,.93)'},{transform:'translate(2.500px,-2.500px) rotate(3deg) scale(.98,1.07)'},{transform:'translate(-1.800px,.5px) rotate(-2deg) scale(1.02,.96)'},{transform:'translate(1.200px,0) rotate(1.200deg)'},{transform:'none'}],{duration:560,easing:'ease-out'});
  for (let k = 0; k < 15; k++) { const f = document.createElement('b'), z = k < 4 ? 6+Math.random()*3 : 2.500+Math.random()*3, x = W*(.12+.76*Math.random()), dx = (x/W-.5)*46+(Math.random()-.5)*16, up = 6+Math.random()*15, dn = 30+Math.random()*30, t = 620+Math.random()*420; f.className = 'fl'; f.style.cssText = `width:${z}px;height:${z}px;left:${x}px;top:${8+Math.random()*9}px`; s.append(f);
    f.animate([{transform:'translate(0,0)',opacity:1},{transform:`translate(${dx*.4}px,${-up}px)`,opacity:1,offset:.28,easing:'cubic-bezier(.5,0,.9,.6)'},{transform:`translate(${dx}px,${dn}px) scale(.7)`,opacity:0}],{duration:t,delay:Math.random()*90,easing:'cubic-bezier(.1,.7,.4,1)',fill:'both'}).onfinish = () => f.remove() } }
new MutationObserver(navSync).observe(L,{attributes:true,attributeFilter:['hidden']});
$('#nb').onclick = e => { const n = e.target.closest('button')?.dataset.n; if (!n || nav) return; shakeSnow(e.target.closest('button')); if (!$('#pop').hidden) unpop(); menu(false); L.querySelector('.ed')?.remove(); if (n==='map') { if (!L.hidden) return ledger(false); if (st.d >= 0) go({d:-1,p:0,s:-1}); return } const v = n; if (L.hidden) return ledger(true,v); const same = NAV[VW]===n; VW = v; drawLedger(); L.querySelector('.lb2').scrollTo({top:0,behavior:same ? 'smooth' : 'auto'}) };
function toast(t, fn, lbl){ document.querySelector('.toast')?.remove(); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role','status'); d.textContent = t; if (fn) { const b = document.createElement('button'); b.textContent = lbl; b.style.cssText = 'margin-left:14px;color:#F6C98A;padding:4px'; b.onclick = () => { fn(); d.remove() }; d.append(b) } app.append(d); setTimeout(() => d.remove(), fn ? 6000 : 2600) }
L.addEventListener('input', e => e.target.closest('.sf') ? shopInput(e) : e.target.id==='p-new' || e.target.closest('.bf') ? 0 : each());
L.addEventListener('change', e => { if (e.target.id !== 'r-main') return; const v = num(e.target.value); if (!(v > .01 && v < 1)) { e.target.value = RT.v; return toast('匯率要像 0.205 這樣') } if (setRate(v)) { drawLedger(); toast('全部重算好了') } });
L.addEventListener('submit', e => { e.preventDefault(); if (e.target.classList.contains('sf')) return saveShop(); if (e.target.classList.contains('pf')) return savePrep(); if (e.target.classList.contains('bf')) return saveBud(); const f = new FormData(e.target), er = L.querySelector('.err'), id = L.querySelector('.ed').dataset.id, what = f.get('what').trim(), amt = num(f.get('amt')), wh = f.getAll('for').map(Number), jp = f.get('cur')==='JPY', rv = num(f.get('rate')), act = num(f.get('twd'));
  if (!what) return er.textContent = '寫一下買了什麼。', $('#f-what').focus(); if (!(amt > 0)) return er.textContent = '金額要填數字。', $('#f-amt').focus(); if (jp && !(rv > .01 && rv < 1)) return er.textContent = '匯率要像 0.205 這樣。', $('#f-rate').focus(); const bk = f.get('bk'); if (bk) wh.splice(0,9,+bk); if (!wh.length) return er.textContent = f.get('cat')===TR ? '選一下轉給誰。' : '至少選一個人分。';
  const v = {what,amt,cur:f.get('cur'),twd:jp && act > 0 ? act : undefined,st:bk ? 'own' : f.get('st') || undefined,cat:f.get('cat')||'吃',pay:f.get('pay')||'',by:bk ? +bk : +f.get('by'),for:wh,date:f.get('date')||today(),note:f.get('note').trim(),u:Date.now(),d:1}; if (jp) setRate(rv); Object.assign(keep,{cur:v.cur,...(bk ? {} : {by:v.by}),...(v.cat===TR ? {} : {cat:v.cat}),pay:v.pay||keep.pay}); const old = id && E.find(q => q.id===id); if (old) Object.assign(old,v); else E.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),...v}); L.querySelector('.ed').remove(); touch(); drawLedger(); toast(old ? '改好了' : '記好了') });
L.addEventListener('click', e => { const b = e.target.closest('button'), r = e.target.closest('tr[data-id]'); if (b && (prepClick(b) || shopClick(b))) return;
  if (b?.dataset.vw) { VW = b.dataset.vw; L.querySelector('.ed')?.remove(); drawLedger(); L.querySelector('.lb2').scrollTop = 0; return }
  if (b?.dataset.cl) { const [x,y] = b.dataset.cl.split(',').map(Number), old = JSON.parse(JSON.stringify(E)); clear2(x,y); touch(); drawLedger(); return toast(`${M[x]}和${M[y]}之間都打勾了`, () => { E.forEach(q => { const p = old.find(w => w.id===q.id); if (p && (JSON.stringify(p.ok||[])!==JSON.stringify(q.ok||[]) || p.st!==q.st)) { q.ok = p.ok||[]; q.st = p.st; stampE(q) } }); touch(); drawLedger() }, '復原') }
  if (b?.dataset.xp) { XP[b.dataset.xp] = !XP[b.dataset.xp]; return drawLedger() }
  if (b?.dataset.me) { const k = +b.dataset.me; ME = ME===k ? -1 : k; LS.set('stm-me',ME); if (ME >= 0) keep.by = ME; drawLedger(); if (ME >= 0) L.querySelector('.me3').scrollIntoView({block:'start',behavior:calm() ? 'auto' : 'smooth'}); return }
  if (b?.dataset.oe) return editor(E.find(q => q.id===b.dataset.oe));
  if (b && 'oa' in b.dataset) return editor(null,{st:'own',by:ME}); if (b && 'ob' in b.dataset) { VW = 'shop'; SW = +b.dataset.ob; drawLedger(); L.querySelector('.lb2').scrollTop = 0; return } if (b && 'bu' in b.dataset) return budForm(ME);
  if (b?.dataset.pk) { tick1(E.find(q => q.id===r.dataset.id),+b.dataset.pk); touch(); return drawLedger() }
  if (r) { const o = E.find(q => q.id===r.dataset.id); if (o) editor(o); return } if (e.target.classList.contains('ed')) return e.target.remove(); if (!b) return;
  if ('x' in b.dataset) return ledger(false); if ('add' in b.dataset) return editor(); if ('close' in b.dataset) return L.querySelector('.ed').remove();
  if ('nc' in b.dataset) { const i = $('#f-nc'), c = i.value.trim(); if (!c || c===TR) return i.focus(); if (!cats().includes(c)) { MY.push(c); LS.set('stm-cats',JSON.stringify(MY)) } const S = L.querySelector('.cs .seg'); let q = [...S.querySelectorAll('input')].find(x => x.value===c); if (!q) { S.lastElementChild.insertAdjacentHTML('beforebegin',`<label><input type="radio" name="cat" value="${esc(c)}"><span>${esc(c)}</span></label>`); q = [...S.querySelectorAll('input')].find(x => x.value===c) } q.checked = true; i.value = ''; return each() }
  if ('del' in b.dataset) { const o = E.find(q => q.id===L.querySelector('.ed').dataset.id); L.querySelector('.ed').remove(); if (!o) return; const c = {...o}; o.x = 1; o.d = 1; o.u = Date.now(); touch(); drawLedger(); toast('刪掉了', () => { const i = E.findIndex(q => q.id===c.id); const n = {...c,u:Date.now(),d:1}; delete n.x; if (i < 0) E.push(n); else E[i] = n; touch(); drawLedger() }, '復原') } });
L.addEventListener('keydown', e => { if (e.key==='Enter' && e.target.matches('tr[data-id]')) e.target.click(); if (e.key==='Enter' && e.target.matches('.sf input[type=text]')) { e.preventDefault(); e.target.blur() } if (e.key==='Enter' && e.target.id==='f-nc') { e.preventDefault(); L.querySelector('[data-nc]').click() } if (e.key==='Enter' && e.target.id==='r-main') e.target.blur() });
document.addEventListener('visibilitychange', () => { if (!document.hidden) tickSync() }); addEventListener('online', () => sync());
await Snap.init({T,esc,dist,toast,me:() => me,st:() => st,refresh:() => { if (nav) return; renderCard(); curKey = ''; if (st.d >= 0) showDay(false) }});
if (G().u) sync(); wxGet(); MINE?.pics().then(p => { PICS = p; if (!L.hidden) { if (VW==='shop') drawLedger(true) } else if (st.s >= 0 && !card.hidden && !nav) renderCard() }).catch(() => {});
window.__t = {get E(){return E},get SH(){return SH},get RT(){return RT},calc,sync,go:(d,p,s) => go({d,p,s},false),get map(){return map},get nav(){return nav},startNav,plan,snap,tick,T,fix(ll,acc=8){ me = {...(me||{}),ll,acc,spd:1}; onFix() }};
try { history.replaceState(st,'') } catch {}
render(); shopSeen(); document.fonts?.ready.then(() => st.d < 0 && overview()); setTimeout(initMap, 900);
/* 手機存著舊版時，自動換成最新版 */
try { const cur = (document.querySelector('script[src*="app.js"]').src.match(/v=(\d+)/)||[])[1], t = await (await fetch('index.html', {cache:'no-store'})).text(), nw = (t.match(/app\.js\?v=(\d+)/)||[])[1];
  if (nw && +nw > +cur && !location.search.includes('v='+nw)) location.replace(location.pathname + '?v=' + nw + location.hash) } catch {}
})();
