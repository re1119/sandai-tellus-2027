(async () => {
const $ = s => document.querySelector(s), app = $('#app'), over = $('#over'), card = $('#card');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const I = {
  cal:'<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  down:'<path d="m6 9.5 6 6 6-6"/>', yen:'<path d="m6 4 6 8 6-8M12 12v8M7.5 12.5h9M7.5 16h9"/>', x:'<path d="M6 6l12 12M18 6 6 18"/>',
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

const T = await (await fetch('data/trip.json?v=111')).json();
let BK = null;
async function unlock(){
  const k = (location.hash.match(/k=([\w-]{40,})/) || [])[1] || LS.get('stm-k'); if (!k) return;
  try {
    const b = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')), c => c.charCodeAt(0));
    const e = await (await fetch('../data/bookings.enc.json?v=10')).json();
    const key = await crypto.subtle.importKey('raw', b(k + '='), 'AES-GCM', false, ['decrypt']);
    BK = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM', iv:b(e.iv)}, key, b(e.ct))));
    const x = BK.find(b => b._); if (x) { BK._sync = x.sync; BK._seed = x.seed } LS.set('stm-k', k);
  } catch { BK = null }
}
await unlock();
/* ---------- 可拖動的雪地圖（MapLibre + OpenStreetMap） ---------- */
const CAT = {st:['車站','#1F5F8B'],eat:['吃','#C2502A'],see:['看','#3B7A4E'],spa:['泡湯','#A03E74'],stay:['住','#5B4A9C'],buy:['買','#A87400']};
const MODE = {train:'#1F5F8B',bus:'#85502F',car:'#85502F',ropeway:'#6B4C8A',plane:'#1F5F8B',walk:'#85502F'};
let st = {d:-1,p:0,s:-1};
const day = () => T.days[st.d], part = () => day().parts[st.p], stop = () => part().stops[st.s];
const flat = T.days.flatMap((d,di) => d.parts.flatMap((p,pi) => p.stops.map((_,si) => ({d:di,p:pi,s:si}))));
const R2 = Math.PI/180, dist = (a,b) => { const x = (b[0]-a[0])*Math.cos((a[1]+b[1])/2*R2)*111320, y = (b[1]-a[1])*110950; return Math.hypot(x,y) };
const brg = (a,b) => (Math.atan2((b[0]-a[0])*Math.cos(a[1]*R2), b[1]-a[1])/R2+360)%360, angd = (a,b) => ((b-a+540)%360)-180;
let map, mapReady, marks = [], chips = [], me = null, meMk = null, nav = null, curKey = '';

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
function pad(){ const H = app.clientHeight, W = app.clientWidth; const b = card.hidden ? 80 : Math.min(H*.6, H-card.offsetTop+14); return card.hidden ? {top:Math.min(126,H*.17),bottom:b,left:34,right:34} : {top:Math.min(120,H*.16),bottom:b,left:46,right:W>360?62:40} }
const segs = () => { const s = part().stops, o = []; s.forEach((x,i) => { if (x.w && T.walk[x.w]) o.push({m:'walk',c:T.walk[x.w].c,s:i,k:x.w}); (x.ri||[]).forEach((r,j) => { if (r.g && T.geo[r.g]) o.push({m:r.i,c:r.rv ? [...T.geo[r.g]].reverse() : T.geo[r.g],s:i,r,k:r.g,j}) }) }); return o };
async function showDay(fly){
  await initMap(); if (st.d < 0) return; const p = part(), sel = st.s, F = sel >= 0 && st.f != null ? st.f : -1, sk = sel >= 0 && F < 0 && p.stops[sel].sk, k = st.d+'/'+st.p+(sk ? '/x' : ''), fresh = curKey !== k; curKey = k;
  sketch(sk || p); const seen = new Set(), sg = segs();
  const isOn = g => g.s===sel && (F < 0 || g.j===F); const sorted = [...sg].sort((a,b) => isOn(a)-isOn(b));
  map.getSource('rt').setData(fc(sorted.filter(g => { const a = isOn(g), id = g.k+a; if (seen.has(id)) return false; seen.add(id); return true }).map(g => ln(g.c,{m:g.m,on:isOn(g),dim:sel>=0&&!isOn(g),s:g.s,j:g.j ?? -1}))));
  marks.forEach(m => m.remove()); marks = p.stops.map((o,i) => { const e = document.createElement('div'); const up = o.lab[1] < 0; e.className = `mk ${up?'up':'dn'} ${o.lab[2]||'c'} ${i===sel?'sel':''}`; e.style.setProperty('--c', CAT[o.cat][1]); const ph = Snap.has(o.id); if (ph) e.classList.add('ph'); if (ph && Snap.last(o.id)) e.classList.add('got'); e.innerHTML = `<button aria-label="${esc(o.name)}"><i class="dot">${ph ? `<img src="${Snap.face(o.id)}" alt=""><u>${i+1}</u>` : i+1}</i><span class="nm"><b>${esc(o.sh||o.name)}</b><small>${esc(o.t)}</small></span></button>`; e.firstChild.onclick = ev => { ev.stopPropagation(); if (nav) return; go({...st,s:i}) }; return new maplibregl.Marker({element:e,anchor:'center',opacityWhenCovered:'1'}).setLngLat(o.ll).addTo(map) });
  chips.forEach(c => c.mk.remove()); const list = sg.filter(g => g.r && (sel < 0 || isOn(g))); const byk = new Set();
  chips = list.filter(g => { const id = g.k+g.r.dep; if (byk.has(id)) return false; byk.add(id); return true }).map(g => { const e = document.createElement('div'); e.className = 'chip2'; e.tabIndex = 0; e.onclick = ev => { ev.stopPropagation(); if (!nav) go({d:st.d,p:st.p,s:g.s,f:g.j}) }; e.onkeydown = ev => { if (ev.key==='Enter') e.onclick(ev) }; e.style.setProperty('--c', MODE[g.m]); const tt = /^\d/.test(g.r.dep) ? `${g.r.dep}${/^\d/.test(g.r.arr)?'→'+g.r.arr:''}` : g.r.arr; e.innerHTML = `${ic(g.m)}<b>${esc(g.r.no.replace(/（.*?）/,''))}</b><em>${esc(tt.replace(' 起',''))}</em>`; return {e,c:g.c,mk:new maplibregl.Marker({element:e,anchor:'center',opacityWhenCovered:'1'}).setLngLat(g.c[0]).addTo(map)} }); chips.forEach(c => { c.e.setAttribute('role','button'); c.e.setAttribute('aria-label',c.e.textContent+'，看路線') });
  document.querySelectorAll('.mk.sel').forEach(e => e.style.zIndex = 5);
  const cam = {bearing:(sk ? sk.b : p.b)||0,pitch:p.ter?50:0,duration:fly&&!fresh?700:0,essential:true};
  map.setTerrain(p.ter && sel < 0 ? {source:'dem',exaggeration:1.25} : null);
  const fg = F >= 0 && sg.find(isOn);
  if (fg) { const b = new maplibregl.LngLatBounds(); fg.c.forEach(c => b.extend(c)); const P = pad(), c = map.cameraForBounds(b,{padding:{top:P.top+14,bottom:P.bottom+22,left:44,right:78},bearing:0,maxZoom:16}); map.easeTo({...c,bearing:0,pitch:0,duration:fly&&!fresh?700:0,essential:true}); map._z0 = c.zoom }
  else if (sel >= 0) { const o = p.stops[sel], P = pad(), g = sg.find(x => x.s===sel && x.m==='walk'); let z = p.ter ? 13.6 : 16.6; if (g && !p.ter) { const L = T.walk[g.k].m; z = L > 1200 ? 15.3 : L > 600 ? 15.9 : 16.6 } else if (!p.ter) z = 16;
    map.easeTo({center:o.ll,zoom:z,offset:[0,(P.top-P.bottom)/2+18],...cam});  }
  else { const b = new maplibregl.LngLatBounds(); const near = p.stops.filter(o => !o.far); near.forEach(o => b.extend(o.ll)); sg.filter(g => (g.m==='walk'&&g.s>0)||g.m==='ropeway').forEach(g => g.c.forEach(c => dist(c,near[0].ll) < 9000 && b.extend(c)));
    const c = map.cameraForBounds(b,{padding:pad(),bearing:cam.bearing,maxZoom:16.6}); map.easeTo({...c,...cam,zoom:Math.min(c.zoom,16.6)-(p.ter?.45:sg.some(g => g.r)?.22:0)}); map._z0 = c.zoom }
  zoomCls(); setTimeout(chipsPlace, cam.duration+60);
}
/* 把班次標籤放在畫面看得到的那一段路線中間，避開地點名稱 */
/* 地點名稱自己找空位：先照原本的方向，撞到別的圓點、名稱或按鈕就換邊 */
function labelsFit(){ const W = app.clientWidth, B = btnBox(), sel = st.s, hit = (a,b) => Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
  const P = marks.map(m => map.project(m.getLngLat())), PH = part().stops.map(o => Snap.has(o.id)), dots = P.map((q,i) => { const r = i===sel ? 24 : PH[i] ? 21 : 15; return [q.x-r,q.y-r,q.x+r,q.y+r] }), done = [];
  marks.map((m,i) => i).sort((a,b) => (b===sel)-(a===sel) || a-b).forEach(i => { const e = marks[i].getElement(), n = e.querySelector('.nm'), o = part().stops[i], u0 = o.lab[1] < 0 ? 'up' : 'dn', s0 = o.lab[2] || 'c', w = n.offsetWidth, h = n.offsetHeight, q = P[i], g = i===sel ? 29 : PH[i] ? 25 : 19; if (!w) return; let best = null;
    for (const u of ['up','dn']) for (const s of ['c','l','r']) { let x = s==='c' ? q.x-w/2 : s==='l' ? q.x-15 : q.x+15-w, d = 0; const y = u==='up' ? q.y-g-h : q.y+g; const on = q.x > 4 && q.x < W-4; if (on && x < 8) d = 8-x; if (on && x+w > W-8) d = W-8-x-w; if (Math.abs(d) > w-24) d = 0; x += d; const R = [x,y,x+w,y+h];
      let c = (u!==u0)*60+(s!==s0)*30+Math.abs(d); dots.forEach((b,k) => { if (k!==i) c += hit(R,b)*3 }); done.forEach(b => c += hit(R,b)*2); B.forEach(b => c += hit(R,b)*3); if (y < 66) c += 400; if (!best || c < best.c) best = {c,u,s,d,R} }
    e.classList.remove('up','dn','c','l','r'); e.classList.add(best.u,best.s); n.style.marginLeft = best.d && best.s!=='r' ? best.d+'px' : ''; n.style.marginRight = best.d && best.s==='r' ? -best.d+'px' : ''; const area = w*h, cov = done.reduce((t,b) => t+hit(best.R,b),0)+(dots.some((b,k) => k!==i && hit(best.R,b) > 170) ? 1e6 : 0); const hid = i!==sel && cov > area*.22; n.style.visibility = hid ? 'hidden' : ''; if (!hid) done.push(best.R) }) }
const btnBox = () => { const A = app.getBoundingClientRect(); return ['#loc','#yen','#pick','#parts','#snapb','#from'].map(s => $(s).getBoundingClientRect()).filter(r => r.width).map(r => [r.left-A.left-6,r.top-A.top-6,r.right-A.left+6,r.bottom-A.top+6]) };
function chipsPlace(){ if (nav || st.d < 0) return; labelsFit(); const W = app.clientWidth, H = card.hidden ? app.clientHeight-30 : card.offsetTop, box = btnBox().concat(marks.flatMap(m => { const r = m.getElement().querySelector('.nm').getBoundingClientRect(), d = m.getElement().querySelector('.dot').getBoundingClientRect(), a = app.getBoundingClientRect(); return [r,d].map(q => [q.left-a.left-3,q.top-a.top-3,q.right-a.left+3,q.bottom-a.top+3]) }));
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
  nav = {to:o,R:plan(w.c,w.s),s:0,live:false,sim:false,follow:true,bad:0,said:'',fix(p,acc){ if (nav.busy) return; const q = snap(nav.R,p); const lim = Math.max(35,Math.min(70,acc||0)); if (q.off > lim) { if (++nav.bad >= 3) reroute(p); $('#nmsg').textContent = '好像偏離路線了'; $('#nmsg').hidden = false; return tick(q.s,p) } nav.bad = 0; $('#nmsg').hidden = true; tick(q.s,p) }};
  $('#nav').hidden = false; nav.name = o.wt || o.name; $('#nto').textContent = nav.name; $('#ngo').hidden = false; $('#nsim').hidden = false; $('#nrec').hidden = true; $('#nmsg').hidden = true; try { history.pushState({...st,nav:1},'') } catch {}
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
function overview(){ const W = app.clientWidth, H = app.clientHeight, sc = Math.max(W/390, H/882), X0 = 124*sc, f = ([x,y]) => [x*sc+X0,y*sc], S = $('#stage'); const b = $('#base'); if (!b.src) b.src = 'maps/tohoku.webp'; b.style.cssText = `width:${587*sc}px;height:${882*sc}px;opacity:1;object-fit:cover`;
  over.style.width = 587*sc+'px'; over.style.height = 882*sc+'px';
  const pt = Object.fromEntries(T.ov.map(o => [o[0],[o[2],o[3]]])); let svg = '', hit = '', ico = '';
  T.ovr.forEach(([a,c],i) => { const p = f(pt[a]), q = f(pt[c]), last = T.ovl[i][0]==='tazawako-st2', nx = -(q[1]-p[1])*.045*(last?-1:1), ny = (q[0]-p[0])*.045, cx = (p[0]+q[0])/2+nx, cy = (p[1]+q[1])/2+ny, d = `M${p}Q${cx} ${cy} ${q}`, [id,k] = T.ovl[i], r = rideOf(id,k), col = MODE[r.i], tr = r.i==='train';
    svg += `<path d="${d}" stroke="#fff" stroke-width="8" opacity=".92"/><path d="${d}" stroke="${col}" stroke-width="${tr?5:3.6}"/>${tr ? `<path d="${d}" stroke="#fff" stroke-width="2" stroke-dasharray="6 6" stroke-linecap="butt"/>` : ''}`; hit += `<path data-l="${i}" d="${d}" stroke="#000" stroke-opacity="0" stroke-width="30"/>`;
    const t = last ? .62 : T.ovl[i][0]==='aomori-st' ? .3 : .5, u = 1-t, x = u*u*p[0]+2*u*t*cx+t*t*q[0], y = u*u*p[1]+2*u*t*cy+t*t*q[1]; if (Math.hypot(q[0]-p[0],q[1]-p[1]) > 74*sc) ico += `<button class="lg" data-l="${i}" style="left:${x}px;top:${y}px;--c:${col}" aria-label="${esc(a)}到${esc(c)}，${esc(r.no)}">${ic(r.i)}</button>` });
  over.innerHTML = `<svg class="rt" fill="none" stroke-linecap="round">${svg}<g class="hit">${hit}</g></svg>${ico}` + T.ov.map(([n,d,x,y,p=0,tag]) => { const q = f([x,y]); return `<button class="pin" data-day="${d}" data-p="${p}" style="left:${q[0]}px;top:${q[1]}px">${n}${tag ? `<em>${tag}</em>` : ''}</button>` }).join('');
  over.querySelectorAll('.pin').forEach(b => { const o = b.offsetLeft+b.offsetWidth-(X0+W)+8; if (o > 0) b.style.left = (parseFloat(b.style.left)-o)+'px' });
  if (ovW !== W) { ovW = W; S.scrollLeft = X0-(W-390*sc)/2; S.scrollTop = Math.max(0,109*sc-88) } }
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
const ticket = (r,i) => { const T1 = isT(r.dep) ? r.dep : r.dep || r.arr; return `<${r.url ? 'button' : 'div'} class="tk" data-r="${i}" style="--c:${MODE[r.i]}">${ic(r.i)}<span class="a"><b class="${isT(T1)?'':'w'}">${esc(T1)}</b>${r.f ? `<em class="${r.f==='已買票'?'ok':''}">${esc(r.f)}</em>` : /¥/.test(r.yen) ? `<u>${esc(r.yen)}</u>` : ''}</span><span class="n">${esc(shortNo(r))}</span><span class="g">往 ${esc(r.b)}</span></${r.url ? 'button' : 'div'}>` };
const host = u => /maps\/dir/.test(u) ? '用 Google 地圖導航' : /jreast/.test(u) ? 'JR 東日本時刻表' : /jrbus/.test(u) ? 'JR 巴士時刻表' : /yamagatakotsu/.test(u) ? '山交巴士時刻表' : /ugokotsu/.test(u) ? '羽後交通時刻表' : /tsutetsu/.test(u) ? '津輕鐵道時刻表' : /konantetsudo/.test(u) ? '弘南鐵道時刻表' : /kenpokubus/.test(u) ? '岩手縣北巴士時刻表' : '官網';
let popFrom = null;
function pop(r, el){ popFrom = el; const P = $('#pop'), dur = (a,b) => `${(mins(b)-mins(a))} 分`; const nm = r.tt?.some(q => q[2]);
  P.style.setProperty('--c',MODE[r.i]);
  P.innerHTML = `<div class="sq" role="dialog" aria-modal="true" aria-label="${esc(r.no)}"><button class="x" aria-label="關閉">${ic('x')}</button><h3>${ic(r.i)}${esc(shortNo(r))}</h3><div class="ft">${esc(r.a)} → ${esc(r.b)}${r.yen ? `<b class="${/¥/.test(r.yen)?'pr':''}">${esc(r.yen)}</b>` : ''}</div>${r.tt?.length ? `<table><thead><tr><th>出發</th><th>時長</th><th>到達</th>${nm?'<th></th>':''}</tr></thead><tbody>${r.tt.map(q => `<tr class="${q[0]===r.dep?'on':''}"${q[0]===r.dep?' aria-current="true"':''}><td>${q[0]}</td><td>${dur(q[0],q[1])}</td><td>${q[1]}</td>${nm?`<td>${esc(q[2]||'')}</td>`:''}</tr>`).join('')}</tbody></table>` : `<div class="one">${[isT(r.dep)||/^\d/.test(r.dep) ? r.dep : '', r.arr].filter(Boolean).map(esc).join('　')}</div>`}${r.more ? `<p>${hl(r.more)}</p>` : ''}${T.geo[r.g] ? '<button class="see">看這條路線</button>' : ''}${r.sv ? `<a class="sv" href="${sv(r.sv)}" target="_blank" rel="noopener">${ic('man')}上車的地方長這樣</a>` : ''}<a href="${esc(r.url)}" target="_blank" rel="noopener">${host(r.url)}<i><svg viewBox="0 0 24 24"><path d="M8 16 17 7M9.500 7H17v7.500"/></svg></i></a></div>`;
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
  const o = stop(), c = CAT[o.cat], w = T.walk[o.w], nv = 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(o.q);
  card.innerHTML = `<div class="in" style="--c:${c[1]}"><div class="when"><span class="ct">${c[0]}</span>${day().d}　${esc(o.t)}</div><div class="hd"><h2>${esc(o.name)}</h2><div class="gm">${o.sv ? `<a href="${sv(o.sv)}" target="_blank" rel="noopener" aria-label="看${esc(o.name)}的街景">${ic('man')}<span>街景</span></a>` : ''}<a href="${nv}" target="_blank" rel="noopener" aria-label="在 Google 地圖開啟${esc(o.name)}">${ic('pin')}<span>地圖</span></a></div></div><p>${esc(o.p)}</p>${o.n.length ? `<dl>${rows(o.n)}</dl>` : ''}${BK && o.bk ? `<dl class="bk">${bkRows(o.bk)}</dl>` : ''}</div>${(o.ri||[]).length ? `<div class="tks n${Math.min(3,o.ri.length)}">${o.ri.map(ticket).join('')}</div>` : ''}${w || Snap.has(o.id) ? `<div class="acts">${Snap.has(o.id) ? `<button class="snapgo"><img src="art/girls.webp" alt=""><b>${Snap.last(o.id) ? '再拍一張' : '快拍'}</b></button>` : ''}${w ? `<button class="walkgo">${ic('walk')}<div class="wt"><b>${o.wt ? `走到${esc(o.wt)}` : '走路帶路'}</b><span>${mt(w.m)}・約 ${Math.max(1,Math.round(w.m/70))} 分鐘</span></div></button>` : ''}</div>` : ''}`;
  card.hidden = false; card.style.transform = ''; card.style.opacity = ''; const g = card.querySelector('.walkgo'); if (g) g.onclick = startNav; const sn = card.querySelector('.snapgo'); if (sn) sn.onclick = () => { if (!moved) Snap.open('cam',o.id) }; card.querySelectorAll('.tk').forEach(b => { const i = +b.dataset.r; if (i===st.f) b.classList.add('on'); b.onclick = () => { if (moved) return; if (o.ri[i].url) pop(o.ri[i], b); else if (T.geo[o.ri[i].g]) go({d:st.d,p:st.p,s:st.s,f:i}) } }); const cs = card.querySelector('.tk.on'); if (cs) cs.scrollIntoView({block:'nearest',inline:'center'});
}
function chrome(){
  const all = st.d < 0; app.classList.toggle('all',all); $('#title').hidden = !all; $('#yen').hidden = $('#snapb').hidden = st.s >= 0; $('#pickLabel').textContent = all ? '全部' : day().d; $('#loc').hidden = all; const o0 = !all && st.s < 0 && part().stops[0], G = $('#from'); G.hidden = !(o0 && o0.far) || !!st.c; if (!G.hidden) { G.innerHTML = `<i>1</i><b>${esc(o0.name)}</b><em>${esc(o0.t)} 出發</em>`; G.onclick = () => go({d:st.d,p:st.p,s:0}) }
  const ps = all || day().parts.length < 2 || day().opt ? [] : day().parts; $('#parts').innerHTML = !all && day().opt && !st.c ? `<button data-back><span>‹ 換一個</span></button><b>${esc(part().name)}</b>` : ps.map((p,i) => `<button data-p="${i}" aria-current="${i===st.p}"><span>${esc(p.name)}</span></button>`).join('');
  $('#days').innerHTML = `<h2>行程</h2><button class="all" data-d="-1" aria-current="${all}">全部</button>` + T.days.map((d,i) => `<button data-d="${i}" aria-current="${i===st.d}"><em>${d.d}</em><u>${d.w}</u>${esc(d.name)}</button>`).join('');
}
function render(fly = true){ if (nav) return; $('#pop').hidden = true; renderCard(); chrome(); choose(); $('#stage').hidden = st.d >= 0; if (st.d < 0) overview(); else showDay(fly).catch(e => { console.error(e); toast('地圖載不出來，檢查一下網路') }); $('#loc').style.bottom = card.hidden ? '' : (app.clientHeight-card.offsetTop+12)+'px' }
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
addEventListener('popstate', e => { if (Snap.pop()) return; if (!$('#ledger').hidden) { const ed = $('#ledger .ed'); if (ed) { ed.remove(); try { history.pushState(st,'') } catch {} return } $('#ledger').hidden = true; return } const n = e.state ? {d:e.state.d,p:e.state.p,s:e.state.s,f:e.state.f} : {d:-1,p:0,s:-1}; if (nav) { st = n; return endNav() } st = n; menu(false); render() });
addEventListener('hashchange', async () => { await unlock(); render() });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { map?.resize(); if (!nav) render(false) }, 150) });
document.addEventListener('visibilitychange', async () => { if (document.visibilityState==='visible' && nav?.live) try { nav.wl = await navigator.wakeLock?.request('screen') } catch {} });

/* 花費表：全部換算成台幣，日圓放後面 */
const M = T.members, L = $('#ledger'), TR = '轉帳', PAYS = ['信用卡','現金'], CATS = [['交通','#1F5F8B'],['住宿','#5B4A9C'],['吃','#C2502A'],['門票','#3B7A4E'],['伴手禮','#A87400'],['機票','#2A6E7C'],['藥妝','#A03E74']], OLD = {'票券':'門票','買東西':'伴手禮'};
const J = (k,d) => { try { return JSON.parse(LS.get(k)) ?? d } catch { return d } }; let E = J('stm-ledger',[]), RT = J('stm-rate',{v:.205,u:0}), MY = J('stm-cats',[]);
E.forEach(e => { e.cat = OLD[e.cat] || e.cat || '吃'; e.note ??= ''; e.pay ??= ''; if (e.est) { e.st = 'est'; delete e.est } if (!e.s) e.d = 1 });
/* 出發前已經付的、收到的轉帳：從加密資料帶進來，每一版只帶一次，之後照大家改的為準 */
(() => { const S = BK?._seed; if (!S || J('stm-seed',0) >= S.v) return; S.rows.forEach(r => { const o = E.find(e => e.id===r.id), n = {note:'',pay:'',...r,d:1}; if (!o) E.push(n); else if (!o.x && o.u < r.u) Object.assign(o,n) }); LS.set('stm-seed',S.v); LS.set('stm-ledger',JSON.stringify(E)) })();
const cats = () => [...CATS.map(c => c[0]), ...new Set([...MY,...E.filter(e => !e.x).map(e => e.cat)].filter(c => c !== TR && c !== '其他' && !CATS.some(q => q[0]===c)))], catc = n => CATS.find(c => c[0]===n)?.[1] || '#5E625B';
const save = () => LS.set('stm-ledger', JSON.stringify(E)), pre = e => e.id.startsWith('p-'), live = () => E.filter(e => !e.x).sort((a,b) => pre(a)-pre(b) || (pre(a) ? a.id.localeCompare(b.id) : b.date.localeCompare(a.date) || b.u-a.u));
const nt = n => 'NT$'+Math.round(n).toLocaleString('en-US'), yen = n => '¥'+Math.round(n).toLocaleString('en-US'), n0 = n => Math.round(n).toLocaleString('en-US').replace('-','−'), tw = e => e.cur==='TWD' ? e.amt : e.twd > 0 ? e.twd : Math.round(e.amt*RT.v);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` };
const keep = {cur:'JPY',by:0,cat:'吃',pay:'信用卡'};
function setRate(v){ if (!(v > .01 && v < 1) || v === RT.v) return false; RT = {v,u:Date.now(),d:1}; LS.set('stm-rate',JSON.stringify(RT)); SY.same = 0; if (G().u) sync(); return true }
function calc(){ const z = () => M.map(() => 0), paid = z(), owe = z(), tr = z(); let sum = 0; live().forEach(e => { const a = tw(e); if (e.cat===TR) { tr[e.by] += a; e.for.forEach(i => tr[i] -= a/e.for.length); return } sum += a; if (e.st==='done') { e.for.forEach(i => { paid[i] += a/e.for.length; owe[i] += a/e.for.length }); return } paid[e.by] += a; e.for.forEach(i => owe[i] += a/e.for.length) });
  const net = paid.map((p,i) => p+tr[i]-owe[i]), n = [...net], out = []; for (let g = 0; g < 9; g++) { const a = n.indexOf(Math.min(...n)), b = n.indexOf(Math.max(...n)), x = Math.min(-n[a], n[b]); if (x < 1.5) break; out.push([a,b,x]); n[a] += x; n[b] -= x } return {paid,owe,tr,net,out,sum} }
/* 和共用試算表同步：手機先存，連得上就送出去，再把大家的帳拿回來。兩邊改到同一筆，後改的算 */
const G = () => BK?._sync || {}, SY = {t:0,err:false,busy:false,same:0};
async function sync(){ const g = G(); if (!g.u || SY.busy) return; SY.busy = true; const snap = JSON.stringify([E,RT.v]), sent = E.filter(e => e.d).map(({d,s,...e}) => e), stamp = Object.fromEntries(sent.map(e => [e.id,e.u]));
  try { const ac = new AbortController(), to = setTimeout(() => ac.abort(),20000), r = await (await fetch(g.u,{method:'POST',body:JSON.stringify({k:g.k,rows:sent,rate:{v:RT.v,u:RT.u}}),signal:ac.signal})).json(); clearTimeout(to); if (!r.ok || !Array.isArray(r.rows)) throw 0;
    const ok = r.rows.filter(x => typeof x.id==='string' && typeof x.what==='string' && x.amt > 0 && ['JPY','TWD'].includes(x.cur) && M[x.by] && Array.isArray(x.for) && x.for.length && x.for.every(i => M[i]) && /^\d{4}-\d\d-\d\d$/.test(x.date)).map(x => ({id:x.id,what:x.what,cat:String(x.cat||'吃'),pay:PAYS.includes(x.pay)?x.pay:'',amt:+x.amt,cur:x.cur,twd:x.twd > 0 ? +x.twd : undefined,st:['est','done'].includes(x.st) ? x.st : undefined,by:x.by,for:x.for,date:x.date,note:String(x.note||''),u:+x.u,s:1}));
    const fresh = E.filter(e => e.d && stamp[e.id] !== e.u), id = new Set(fresh.map(e => e.id)); E = [...ok.filter(e => !id.has(e.id)),...fresh]; if (r.rate && r.rate.v > 0 && r.rate.u > RT.u) { RT = {v:+r.rate.v,u:+r.rate.u}; LS.set('stm-rate',JSON.stringify(RT)) } save(); SY.t = Date.now(); SY.err = false } catch { SY.err = true }
  SY.busy = false; const same = snap === JSON.stringify([E,RT.v]); SY.same = same ? SY.same+1 : 0; if (!L.hidden) { if (!same) drawLedger(true); else drawSync() } }
let poll = 0; const tickSync = () => { clearTimeout(poll); if (L.hidden || document.hidden || !G().u) return; sync().finally(() => { poll = setTimeout(tickSync, SY.same > 18 ? 30000 : 10000) }) };
const touch = () => { save(); SY.same = 0; if (G().u) sync() };
function syncText(){ const n = E.filter(e => e.d).length, h = new Date(SY.t); if (SY.err) return n ? `現在連不上，${n} 筆先存在這支手機` : '現在連不上，等一下會再試'; if (!SY.t) return '連線中'; return `${h.getHours()}:${String(h.getMinutes()).padStart(2,'0')} 更新過` }
const drawSync = () => { const e = L.querySelector('.lk small'); if (e) { e.textContent = syncText(); e.parentNode.parentNode.classList.toggle('off', SY.err) } };
const who = f => f.length===M.length ? '三個人' : f.map(i => M[i]).join('、');
const rateBox = id => `<label class="rate">1 日圓＝<input id="${id}" name="rate" inputmode="decimal" autocomplete="off" value="${RT.v}" aria-label="1 日圓等於多少台幣">台幣</label>`;
function drawLedger(stay){ const y = L.querySelector('.lb2')?.scrollTop || 0, g = G(), A = live(), r = calc();
  const row = e => { const t = e.cat===TR, a = tw(e); return `<tr data-id="${esc(e.id)}" tabindex="0" role="button" aria-label="修改 ${esc(e.what)}">${pre(e) ? '<td class="wd" colspan="2">' : `<td>${e.date.slice(5).split('-').map(Number).join('/')}</td><td>`}<b>${esc(e.what)}</b><span><i style="--c:${catc(e.cat)}">${esc(e.cat)}</i>${e.st==='est' ? '<i class="es">估計、多退少補</i>' : e.st==='done' ? '<u>已結清</u>' : ''}${e.pay ? `<u>${e.pay}</u>` : ''}${e.note ? `<small>${esc(e.note)}</small>` : ''}</span></td><td>${nt(a)}${e.cur==='JPY' ? `<small>${yen(e.amt)}</small>` : ''}</td><td>${M[e.by]}</td><td>${t ? '給 ' : ''}${who(e.for).split('、').join('<br>')}</td><td>${t ? '' : n0(a/e.for.length)}</td></tr>` };
  const grp = (h,B) => B.length ? `<tr class="gh"><th colspan="6">${h}</th></tr>${B.map(row).join('')}` : '', pr = A.filter(pre), tp = A.filter(e => !pre(e));
  const head = `<svg viewBox="0 0 24 24"><rect x="4" y="3.500" width="16" height="17" rx="2"/><path d="M4 9h16M4 14.500h16M10 9v11.500"/></svg><span><b>共用花費表</b><small>${syncText()}</small></span>`;
  const f0 = L.querySelector('.ed'); const panel = f0 && stay ? f0 : null;
  L.innerHTML = `<div class="lb2"><header><h2>花費表</h2><button class="x" data-x aria-label="關閉">${ic('x')}</button></header>
  ${g.u && g.sheet ? `<a class="lk ${SY.err?'off':''}" href="${esc(g.sheet)}" target="_blank" rel="noopener">${head}<em>打開</em></a>` : ''}
  <div class="rt">${rateBox('r-main')}<span>改這個數字，日圓的帳全部重算</span></div>
  ${A.length ? `<section class="su"><h3>SUM UP<b>${nt(r.sum)}</b></h3><table><thead><tr><th></th><th>該出</th><th>先付了</th><th>轉帳</th><th>差額</th></tr></thead><tbody>${M.map((m,i) => `<tr><td>${m}</td><td>${n0(r.owe[i])}</td><td>${n0(r.paid[i])}</td><td>${Math.abs(r.tr[i]) < 1 ? '' : (r.tr[i] > 0 ? '+' : '')+n0(r.tr[i])}</td><td>${Math.abs(r.net[i]) < 1.5 ? '0' : (r.net[i] > 0 ? '+' : '')+n0(r.net[i])}</td></tr>`).join('')}</tbody></table><div class="settle">${r.out.length ? r.out.map(([a,b,x]) => `${M[a]} 給 ${M[b]} <b>${nt(x)}</b>`).join('<br>') : '都結清了'}</div>${A.some(e => e.st==='est') ? '<p>標「估計」的等實際扣款再改，多退少補。海外刷卡手續費之後再記。</p>' : ''}</section>
  <div class="tw"><table class="led"><thead><tr><th>日期</th><th>項目</th><th>台幣</th><th>誰付</th><th>誰要分</th><th>每人</th></tr></thead><tbody>${grp('旅途中',tp)}${grp('出發前',pr)}</tbody></table></div>` : '<p class="empty">還沒有紀錄。按下面的「記一筆」開始。</p>'}</div><button class="big" data-add><b>記一筆</b></button>`;
  L.querySelector('.lb2').scrollTop = y; if (panel) L.append(panel) }
const seg = (n,t,l,on) => `<div class="seg">${l.map(([v,s]) => `<label><input type="${t}" name="${n}" value="${esc(v)}" ${on(v)?'checked':''}><span>${esc(s)}</span></label>`).join('')}</div>`;
function editor(e){ const o = e || {what:'',amt:'',cur:keep.cur,cat:keep.cat,pay:keep.pay,by:keep.by,for:M.map((_,i) => i),date:today(),note:''}; L.querySelector('.ed')?.remove(); const d = document.createElement('div'); d.className = 'ed'; d.dataset.id = e?.id || '';
  d.innerHTML = `<form class="add" novalidate><header class="w"><h2>${e?'修改':'記一筆'}</h2>${e?`<button type="button" class="dl" data-del>刪除</button>`:''}<button type="button" class="x" data-close aria-label="關閉">${ic('x')}</button></header>
  <label class="w">項目<input type="text" name="what" id="f-what" maxlength="40" autocomplete="off" value="${esc(o.what)}"></label>
  <label>金額<input class="amt" name="amt" id="f-amt" inputmode="decimal" autocomplete="off" value="${o.amt}"></label>
  <fieldset><legend>幣別</legend>${seg('cur','radio',[['JPY','日圓'],['TWD','台幣']],v => v===o.cur)}</fieldset>
  <div class="w jp">${rateBox('f-rate')}<output id="f-tw"></output><label class="ac">刷卡後實際扣的台幣<input name="twd" id="f-twd" inputmode="decimal" autocomplete="off" placeholder="知道再填" value="${o.twd||''}"></label></div>
  <fieldset class="w cs"><legend>類別</legend>${seg('cat','radio',[...cats(),TR].map(c => [c,c]),v => v===o.cat)}<div class="nc"><input type="text" id="f-nc" maxlength="8" autocomplete="off" placeholder="自己新增類別"><button type="button" data-nc>加入</button></div></fieldset>
  <fieldset class="w"><legend>付款方式</legend>${seg('pay','radio',PAYS.map(p => [p,p]),v => v===o.pay)}</fieldset>
  <fieldset class="w"><legend id="l-by">誰付</legend>${seg('by','radio',M.map((m,i) => [i,m]),v => v===o.by)}</fieldset>
  <fieldset class="w"><legend><span id="l-for">誰要分</span><output id="f-each"></output></legend>${seg('for','checkbox',M.map((m,i) => [i,m]),v => o.for.includes(v))}</fieldset>
  <label>日期<input type="date" name="date" id="f-date" value="${o.date}"></label>
  <label>備註<input type="text" name="note" id="f-note" maxlength="80" autocomplete="off" value="${esc(o.note)}"></label>
  <fieldset class="w"><legend>狀態</legend>${seg('st','radio',[['','一般'],['est','估計'],['done','已結清']],v => v===(o.st||''))}</fieldset>
  <div class="err" role="alert"></div><button class="go">${e?'改好了':'記下來'}</button></form>`; L.append(d); each(); if (!e) $('#f-what').focus({preventScroll:true}) }
const num = v => +String(v||'').normalize('NFKC').replace(/[,，\s¥$]/g,'').replace(/^NT/i,'');
function each(){ const q = L.querySelector('form'); if (!q) return; const f = new FormData(q), a = num(f.get('amt')), n = f.getAll('for').length, jp = f.get('cur')==='JPY', rv = num(f.get('rate')) || RT.v, act = num(f.get('twd')), t = jp ? act > 0 ? act : Math.round(a*rv) : a, tr = f.get('cat')===TR; q.querySelector('.jp').hidden = !jp; $('#f-tw').textContent = jp && a > 0 ? `約 ${nt(a*rv)}` : ''; $('#l-by').textContent = tr ? '誰轉的' : '誰付'; $('#l-for').textContent = tr ? '轉給誰' : '誰要分'; $('#f-each').textContent = !tr && t > 0 && n ? `每人 ${nt(t/n)}` : '' }
function ledger(o){ L.hidden = !o; if (o) { L.innerHTML = ''; SY.same = 0; drawLedger(); try { history.pushState(st,'') } catch {} L.querySelector('.x').focus({preventScroll:true}); tickSync() } else history.back() }
$('#yen').onclick = () => ledger(true);
function toast(t, fn, lbl){ document.querySelector('.toast')?.remove(); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role','status'); d.textContent = t; if (fn) { const b = document.createElement('button'); b.textContent = lbl; b.style.cssText = 'margin-left:14px;color:#F6C98A;padding:4px'; b.onclick = () => { fn(); d.remove() }; d.append(b) } app.append(d); setTimeout(() => d.remove(), fn ? 6000 : 2600) }
L.addEventListener('input', each);
L.addEventListener('change', e => { if (e.target.id !== 'r-main') return; const v = num(e.target.value); if (!(v > .01 && v < 1)) { e.target.value = RT.v; return toast('匯率要像 0.205 這樣') } if (setRate(v)) { drawLedger(); toast('全部重算好了') } });
L.addEventListener('submit', e => { e.preventDefault(); const f = new FormData(e.target), er = L.querySelector('.err'), id = L.querySelector('.ed').dataset.id, what = f.get('what').trim(), amt = num(f.get('amt')), wh = f.getAll('for').map(Number), jp = f.get('cur')==='JPY', rv = num(f.get('rate')), act = num(f.get('twd'));
  if (!what) return er.textContent = '寫一下買了什麼。', $('#f-what').focus(); if (!(amt > 0)) return er.textContent = '金額要填數字。', $('#f-amt').focus(); if (jp && !(rv > .01 && rv < 1)) return er.textContent = '匯率要像 0.205 這樣。', $('#f-rate').focus(); if (!wh.length) return er.textContent = f.get('cat')===TR ? '選一下轉給誰。' : '至少選一個人分。';
  const v = {what,amt,cur:f.get('cur'),twd:jp && act > 0 ? act : undefined,st:f.get('st') || undefined,cat:f.get('cat')||'吃',pay:f.get('pay')||'',by:+f.get('by'),for:wh,date:f.get('date')||today(),note:f.get('note').trim(),u:Date.now(),d:1}; if (jp) setRate(rv); Object.assign(keep,{cur:v.cur,by:v.by,...(v.cat===TR ? {} : {cat:v.cat}),pay:v.pay||keep.pay}); const old = id && E.find(q => q.id===id); if (old) Object.assign(old,v); else E.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),...v}); L.querySelector('.ed').remove(); touch(); drawLedger(); toast(old ? '改好了' : '記好了') });
L.addEventListener('click', e => { const b = e.target.closest('button'), r = e.target.closest('tr[data-id]'); if (r) { const o = E.find(q => q.id===r.dataset.id); if (o) editor(o); return } if (e.target.classList.contains('ed')) return e.target.remove(); if (!b) return;
  if ('x' in b.dataset) return ledger(false); if ('add' in b.dataset) return editor(); if ('close' in b.dataset) return L.querySelector('.ed').remove();
  if ('nc' in b.dataset) { const i = $('#f-nc'), c = i.value.trim(); if (!c || c===TR) return i.focus(); if (!cats().includes(c)) { MY.push(c); LS.set('stm-cats',JSON.stringify(MY)) } const S = L.querySelector('.cs .seg'); let q = [...S.querySelectorAll('input')].find(x => x.value===c); if (!q) { S.lastElementChild.insertAdjacentHTML('beforebegin',`<label><input type="radio" name="cat" value="${esc(c)}"><span>${esc(c)}</span></label>`); q = [...S.querySelectorAll('input')].find(x => x.value===c) } q.checked = true; i.value = ''; return each() }
  if ('del' in b.dataset) { const o = E.find(q => q.id===L.querySelector('.ed').dataset.id); L.querySelector('.ed').remove(); if (!o) return; const c = {...o}; o.x = 1; o.d = 1; o.u = Date.now(); touch(); drawLedger(); toast('刪掉了', () => { const i = E.findIndex(q => q.id===c.id); const n = {...c,u:Date.now(),d:1}; delete n.x; if (i < 0) E.push(n); else E[i] = n; touch(); drawLedger() }, '復原') } });
L.addEventListener('keydown', e => { if (e.key==='Enter' && e.target.matches('tr[data-id]')) e.target.click(); if (e.key==='Enter' && e.target.id==='f-nc') { e.preventDefault(); L.querySelector('[data-nc]').click() } if (e.key==='Enter' && e.target.id==='r-main') e.target.blur() });
document.addEventListener('visibilitychange', () => { if (!document.hidden) tickSync() }); addEventListener('online', () => sync());
await Snap.init({T,esc,dist,toast,me:() => me,st:() => st,refresh:() => { if (nav) return; renderCard(); curKey = ''; if (st.d >= 0) showDay(false) }});
if (G().u && (RT.d || E.some(e => e.d))) sync();
window.__t = {get E(){return E},get RT(){return RT},calc,sync,go:(d,p,s) => go({d,p,s},false),get map(){return map},get nav(){return nav},startNav,plan,snap,tick,T,fix(ll,acc=8){ me = {...(me||{}),ll,acc,spd:1}; onFix() }};
try { history.replaceState(st,'') } catch {}
render(); document.fonts?.ready.then(() => st.d < 0 && overview()); setTimeout(initMap, 900);
/* 手機存著舊版時，自動換成最新版 */
try { const cur = (document.querySelector('script[src*="app.js"]').src.match(/v=(\d+)/)||[])[1], t = await (await fetch('index.html', {cache:'no-store'})).text(), nw = (t.match(/app\.js\?v=(\d+)/)||[])[1];
  if (nw && +nw > +cur && !location.search.includes('v='+nw)) location.replace(location.pathname + '?v=' + nw + location.hash) } catch {}
})();
