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
  plane:'<path d="M3 13.500 21 6l-4.500 12.500-4-4.500-4.500 4v-5Z"/>' };
const ic = n => `<i><svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg></i>`;
document.querySelectorAll('i[data-i]').forEach(e => e.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${I[e.dataset.i]}</svg>`);
const LS = { get(k){ try { return localStorage.getItem(k) } catch { return null } }, set(k,v){ try { localStorage.setItem(k,v) } catch {} } };

const T = await (await fetch('data/trip.json?v=9')).json();
let BK = null;
async function unlock(){
  const k = (location.hash.match(/k=([\w-]{40,})/) || [])[1] || LS.get('stm-k'); if (!k) return;
  try {
    const b = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')), c => c.charCodeAt(0));
    const e = await (await fetch('data/bookings.enc.json?v=9')).json();
    const key = await crypto.subtle.importKey('raw', b(k + '='), 'AES-GCM', false, ['decrypt']);
    BK = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM', iv:b(e.iv)}, key, b(e.ct))));
    LS.set('stm-k', k);
  } catch { BK = null }
}
await unlock();

/* state: d = day index (-1 all), p = part, s = stop (-1 day map) */
let st = {d:-1,p:0,s:-1}, img = $('#base'), alt = $('#base2'), curMap = '';
const day = () => T.days[st.d], part = () => day().parts[st.p], stop = () => part().stops[st.s];
const flat = T.days.flatMap((d,di) => d.parts.flatMap((p,pi) => p.stops.map((_,si) => ({d:di,p:pi,s:si}))));
/* 先抓前後的底圖，換站時不用等（Safari 不支援 prefetch，所以用 Image） */
const got = {}, load = m => got[m] = got[m] || new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = `maps/${m}.webp`; (load.keep = load.keep || []).push(i) });
const seq = [...new Set(T.days.flatMap(d => d.parts.map(p => p.m)))];
let wt; function warm(){ clearTimeout(wt); wt = setTimeout(async () => { const m = st.d < 0 ? seq[0] : part().m, k = Math.max(0, seq.indexOf(m)); for (const x of [seq[k], seq[k+1], seq[k-1], seq[k+2], ...seq]) if (x) await load(x) }, 500) }

function view(){
  const W = app.clientWidth, H = app.clientHeight, sc = Math.max(W/390, H/844), ox = (W-390*sc)/2;
  let z = 1, tx = ox, ty = 0;
  if (st.s >= 0) {
    const o = stop(); z = o.z; const top = card.offsetTop || H*.55;
    tx = W/2 - o.at[0]*sc*z; ty = Math.max(150, (top+70)/2) - o.at[1]*sc*z;
    tx = Math.min(0, Math.max(W-390*sc*z, tx)); ty = Math.min(0, Math.max(H-844*sc*z, ty));
  }
  const k = sc*z; return {W,H,k,tx,ty,f:([x,y]) => [x*k+tx, y*k+ty]};
}
function base(v){
  const m = st.d < 0 ? 'tohoku' : part().m, all = m === 'tohoku';
  const place = el => { const w = all ? 587 : 390, h = all ? 882 : 844, dx = all ? -124 : 0;
    el.classList.toggle('soft', !all); el.style.width = w+'px'; el.style.height = h+'px'; el.style.objectFit = 'cover'; el.style.transform = `translate(${v.tx+dx*v.k}px,${v.ty}px) scale(${v.k})` };
  if (m !== curMap) {
    [img,alt] = [alt,img]; img.style.transition = 'opacity .4s'; img.src = `maps/${m}.webp`; place(img);
    const a = img, b = alt; ready = false; const go = () => { if (curMap !== m) return; ready = true; a.classList.add('on'); b.classList.remove('on'); requestAnimationFrame(() => a.style.transition = '') };
    curMap = m; a.onerror = go; (a.decode ? a.decode().catch(() => new Promise(r => a.complete ? r() : a.addEventListener('load', r, {once:true}))) : new Promise(r => a.complete ? r() : a.onload = r)).then(go);
  } else place(img);
}
const path = P => P.map((q,i) => (i?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1)).join('');
function mid(P, ok){
  let L = 0; const seg = P.slice(1).map((q,i) => { const l = Math.hypot(q[0]-P[i][0], q[1]-P[i][1]); L += l; return l });
  let best = null, bd = 1e9;
  for (let t = .08; t <= .93; t += .04) { let g = t*L, i = 0; while (i < seg.length-1 && g > seg[i]) g -= seg[i++]; const r = seg[i] ? g/seg[i] : 0;
    const q = [P[i][0]+(P[i+1][0]-P[i][0])*r, P[i][1]+(P[i+1][1]-P[i][1])*r]; const s = Math.abs(t-.5); if (ok(q) && s < bd) { bd = s; best = q } }
  return best;
}
const hm = t => t >= 60 ? `${Math.floor(t/60)}h${t%60 ? String(t%60).padStart(2,'0') : ''}` : t+' min';
/* 走路＝圓點、公車和車＝實線、電車＝鐵軌、纜車＝長虛線；底下都墊白邊 */
function line(P, i, on){
  const d = path(P), w = on ? 1.35 : 1, c = i==='train' ? '#3E493B' : '#85502F', k = `<path d="${d}" stroke="#F8F9F7" stroke-width="${8.5*w}" opacity=".92"/>`;
  const g = on ? `<path d="${d}" stroke="#F6C98A" stroke-width="15" opacity=".7" filter="url(#g)"/>` : '';
  if (i==='walk') return g+k+`<path d="${d}" stroke="${c}" stroke-width="${3.8*w}" stroke-dasharray=".1 ${6.6*w}"/>`;
  if (i==='train') return g+k+`<path d="${d}" stroke="${c}" stroke-width="${4.8*w}" stroke-linecap="butt"/><path d="${d}" stroke="#fff" stroke-width="${2*w}" stroke-dasharray="6 6" stroke-linecap="butt"/>`;
  if (i==='ropeway') return g+k+`<path d="${d}" stroke="${c}" stroke-width="${3*w}" stroke-dasharray="11 6"/>`;
  return g+k+`<path d="${d}" stroke="${c}" stroke-width="${3.6*w}"/>`;
}
let tm, ready = true;
function draw(v){
  let svg = '', h = '';
  if (st.d < 0) {
    const pt = Object.fromEntries(T.ov.map(o => [o[0],[o[2],o[3]]]));
    T.ovr.forEach(([a,b],i) => { const p = v.f(pt[a]), q = v.f(pt[b]); const nx = -(q[1]-p[1])*.045*(i===10?-1:1), ny = (q[0]-p[0])*.045; const d = `M${p}Q${(p[0]+q[0])/2+nx} ${(p[1]+q[1])/2+ny} ${q}`;
      svg += `<path d="${d}" stroke="#F6C98A" stroke-width="7" opacity=".5" filter="url(#g)"/><path d="${d}" stroke="#3E332B" stroke-width="2.800" stroke-dasharray="8 4"/><path d="${d}" stroke="#9A6B4F" stroke-width="1.200" stroke-dasharray="4 5" transform="translate(3.200 1)"/>` });
    T.ov.forEach(([n,d,x,y,p=0]) => { const q = v.f([x,y]); h += `<button class="pin" data-day="${d}" data-p="${p}" style="left:${q[0]}px;top:${q[1]}px">${n}</button>` });
  } else {
    const stops = part().stops, sel = st.s, lim = sel >= 0 ? card.offsetTop : v.H, vis = (q,m=0) => q[0] > m && q[0] < v.W-m && q[1] > 66+m && q[1] < lim-m;
    const hitB = (a,b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
    const used = sel >= 0 ? [labBox(stops[sel], v.f(stops[sel].at), 1.1)] : stops.map(o => labBox(o, v.f(o.at), 1));
    const marks = sel >= 0 ? [v.f(stops[sel].at)] : stops.map(o => v.f(o.at));
    const chip = (P,i,t,to) => { const w = 34 + String(hm(t)).length*7.6 + (to ? to.length*12.5+5 : 0), h2 = 13;
      const m = mid(P, q => vis(q,h2+3) && q[0]-w/2 > 6 && q[0]+w/2 < v.W-6 && !used.some(b => hitB([q[0]-w/2-3,q[1]-h2-3,q[0]+w/2+3,q[1]+h2+3],b)) && !marks.some(k => Math.abs(k[0]-q[0]) < w/2+8 && Math.abs(k[1]-q[1]) < h2+9))
        || (() => { for (const [dx,dy] of [[0,30],[0,-30],[w/2+16,0],[-w/2-16,0],[w/2,30],[-w/2,30],[w/2,-30],[-w/2,-30],[0,58],[0,-58],[w/2,58],[-w/2,58]]) for (const t0 of [.5,.3,.7,.15,.85]) { const q0 = P[Math.min(P.length-1, Math.round(t0*(P.length-1)))], q = [Math.min(v.W-w/2-8, Math.max(w/2+8, q0[0]+dx)), q0[1]+dy]; if (!vis(q0,-6) || !vis([v.W/2,q[1]],h2+3)) continue; if (!used.some(b => hitB([q[0]-w/2-3,q[1]-h2-3,q[0]+w/2+3,q[1]+h2+3],b)) && !marks.some(k => Math.abs(k[0]-q[0]) < w/2+8 && Math.abs(k[1]-q[1]) < h2+9)) return q } return null })();
      if (!m) return; used.push([m[0]-w/2,m[1]-h2,m[0]+w/2,m[1]+h2]); h += `<span class="tag ${i==='train'?'rail':''}" style="left:${m[0]}px;top:${m[1]}px">${ic(i)}${to?`<b>${esc(to)}</b>`:''}${hm(t)}</span>` };
    /* 其他路段 */
    const seen = new Set(), key = P => [P[0],P[P.length-1]].map(String).sort().join('|');
    const all = stops.flatMap((o,i) => [...(o.r ? [{...o.r,s:i}] : []), ...(o.tr||[]).map(r => ({...r,s:i}))]);
    const mine = all.filter(r => r.s === sel), rest = all.filter(r => r.s !== sel), mk = new Set(mine.map(r => key(r.d)));
    svg += '<g opacity="' + (sel < 0 ? 1 : .6) + '">' + rest.map(r => { const k = key(r.d); if (mk.has(k) || seen.has(k)) return ''; seen.add(k); return line(r.d.map(v.f), r.i, false) }).join('') + '</g>';
    if (sel >= 0) { const o = stops[sel], q = v.f(o.at); h += `<div class="halo" style="left:${q[0]}px;top:${q[1]}px"></div>`; }
    mine.forEach(r => svg += line(r.d.map(v.f), r.i, true));
    (sel >= 0 ? mine : rest.filter(r => r.i !== 'walk')).forEach(r => chip(r.d.map(v.f), r.i, r.min, r.to));
    (T.roads[part().m]||[]).forEach(([n,x,y,a]) => { const q = v.f([x,y]), l = n.length*6+8, c = Math.abs(Math.cos(a*Math.PI/180))*l+8, e = Math.abs(Math.sin(a*Math.PI/180))*l+8, b = [q[0]-c,q[1]-e,q[0]+c,q[1]+e]; if (vis(q,24) && !used.some(k => hitB(b,k)) && !marks.some(k => hitB(b,[k[0]-9,k[1]-9,k[0]+9,k[1]+9]))) { used.push(b); h += `<span class="road" style="left:${q[0]}px;top:${q[1]}px;transform:translate(-50%,-50%) rotate(${a}deg)">${esc(n)}</span>` } });
    stops.forEach((o,i) => { const q = v.f(o.at), me = i === sel; if (sel >= 0 && !me && !vis(q,20)) return;
      const f = me ? 1.1 : sel >= 0 ? .55 : 1, [dx,dy,al] = o.lab, ax = q[0]+dx*f, ay = q[1]+dy*f; let show = true;
      if (sel >= 0 && !me) { const b = labBox(o,q,.55), c = v.f(stops[sel].at); show = !used.some(k => hitB(b,k)) && !hitB(b,[c[0]-32,c[1]-32,c[0]+32,c[1]+32]) && Math.hypot(q[0]-c[0],q[1]-c[1]) > 40; if (show) used.push(b) }
      if (show) svg += `<path d="M${q[0]} ${q[1]}L${ax} ${ay}" stroke="#fff" stroke-width="4"/><path d="M${q[0]} ${q[1]}L${ax} ${ay}" stroke="#3E423D" stroke-width="1.200"/>`;
      svg += `<circle cx="${q[0]}" cy="${q[1]}" r="${me?11:8.5}" fill="#F6C98A" opacity=".85"/><circle cx="${q[0]}" cy="${q[1]}" r="${me?6:5}" fill="#fff"/><circle cx="${q[0]}" cy="${q[1]}" r="${me?4.4:3.6}" fill="#85502F"/>`;
      if (show) h += `<button class="lb ${me?'sel':sel>=0?'dim':''}" data-s="${i}" data-x="${ax}" data-a="${al}" style="${dy<0?`bottom:${v.H-ay-1}px`:`top:${ay+1}px`};left:${ax}px"><span>${esc(o.sh||o.name)}</span><small>${esc(o.t)}</small></button>` });
    if (sel >= 0) (stops[sel].nb||[]).forEach(([n,x,y]) => { const p = v.f([x,y]), w = n.length*10.5+14, b = [p[0]-4,p[1]-9,p[0]+w,p[1]+9], q = marks[0];
      if (vis(p,14) && p[0]+w < v.W-6 && Math.hypot(p[0]-q[0],p[1]-q[1]) > 32 && !used.some(k => hitB(b,k))) { used.push(b); svg += `<circle cx="${p[0]}" cy="${p[1]}" r="2" fill="#5E625B"/>`; h += `<span class="nb" style="left:${p[0]+5}px;top:${p[1]-8}px">${esc(n)}</span>` } });
  }
  over.innerHTML = `<svg class="rt" fill="none" stroke-linecap="round" stroke-linejoin="round"><defs><filter id="g" x="-30%" y="-30%" width="160%" height="160%" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="3"/></filter></defs>${svg}</svg>${h}`;
  over.querySelectorAll('.lb').forEach(b => { const w = b.offsetWidth-12, x = +b.dataset.x, a = b.dataset.a; let l = a==='l' ? x : a==='r' ? x-w : x-w/2; l = Math.min(v.W-w-10, Math.max(10,l)); b.style.left = l+'px'; if (a==='r') b.style.textAlign = 'right' });
  over.querySelectorAll('.pin').forEach(b => { const o = b.offsetLeft + b.offsetWidth - v.W + 8; if (o > 0) b.style.left = (parseFloat(b.style.left)-o)+'px' });
}
function labBox(o,q,f){ const [dx,dy,a] = o.lab, w = [...(o.sh||o.name)].reduce((n,c) => n+(c.charCodeAt(0) < 256 ? 9 : 16.5),0), x = q[0]+dx*f, y = q[1]+dy*f; const l = a==='l'?x:a==='r'?x-w:x-w/2; return dy<0 ? [l-4,y-40,l+w+4,y] : [l-4,y,l+w+4,y+40] }

function rows(n){ return n.map(([k,x]) => `<dt>${esc(k)}</dt><dd>${esc(x)}</dd>`).join('') }
function bkRows(ids){ return ids.map(i => { const b = BK[i]; return `<div class="t">${esc(b.title === stop().name ? '訂房' : b.title)}</div>` + b.rows.map(([k,x]) => `<dt>${esc(k)}</dt><dd>${esc(x)}</dd>`).join('') }).join('') }
function renderCard(){
  if (st.s < 0) { card.hidden = true; return }
  const o = stop(), nav = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(o.q);
  const legs = o.l.map(([m,t,a,b]) => { const tt = t >= 60 ? `${Math.floor(t/60)} h ${t%60 ? t%60+' min' : ''}` : t+' min'; return `<div class="leg">${ic(m)}<b>${tt}</b><span>${esc(a)} → ${esc(b)}</span></div>` }).join('');
  card.innerHTML = `<div class="in"><div class="when">${day().d}　${esc(o.t)}</div><div class="hd"><h2>${esc(o.name)}</h2><a class="nav" href="${nav}" target="_blank" rel="noopener" aria-label="在 Google 地圖開啟${esc(o.name)}">${ic('pin')}</a></div><p>${esc(o.p)}</p><dl>${rows(o.n)}</dl>${BK && o.bk ? `<dl class="bk">${bkRows(o.bk)}</dl>` : ''}${legs ? `<div class="legs">${legs}</div>` : ''}</div>`;
  card.hidden = false; card.style.transform = ''; card.style.opacity = '';
}
function chrome(){
  const all = st.d < 0; $('#title').hidden = !all; $('#yen').hidden = st.s >= 0; $('#pickLabel').textContent = all ? '全部' : day().d;
  const ps = all || day().parts.length < 2 ? [] : day().parts; $('#parts').innerHTML = ps.map((p,i) => `<button data-p="${i}" aria-current="${i===st.p}"><span>${esc(p.name)}</span></button>`).join('');
  $('#days').innerHTML = `<h2>行程</h2><button class="all" data-d="-1" aria-current="${all}">全部</button>` + T.days.map((d,i) => `<button data-d="${i}" aria-current="${i===st.d}"><em>${d.d}</em><u>${d.w}</u>${esc(d.name)}</button>`).join('') + '<a class="osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">地圖 © OpenStreetMap</a>';
}
function render(){
  renderCard(); chrome(); const v = view(), swap = curMap !== (st.d < 0 ? 'tohoku' : part().m); over.classList.add('off'); base(v); clearTimeout(tm);
  const t1 = Date.now(), want = curMap; const show = () => { if (curMap !== want) return; if (!ready && Date.now()-t1 < 8000) { tm = setTimeout(show, 60); return } draw(v); over.classList.remove('off') };
  tm = setTimeout(show, swap ? 160 : 330); warm();
}
function go(n, push = true){ const was = st.s >= 0; st = {...n}; if (push) { try { was && st.s >= 0 ? history.replaceState(st, '') : history.pushState(st, '') } catch {} } menu(false); render() }
function step(k){ if (st.d < 0) return; let i = flat.findIndex(f => f.d===st.d && f.p===st.p && f.s===st.s); i = i < 0 ? flat.findIndex(f => f.d===st.d && f.p===st.p) + (k > 0 ? 0 : -1) : i+k;
  if (T.days[st.d].opt && st.s >= 0 && flat[i] && flat[i].d===st.d && flat[i].p!==st.p) i = k > 0 ? flat.findIndex(f => f.d===st.d+1) : flat.findIndex(f => f.d===st.d)-1;
  if (!flat[i]) return bounce(k);
  if (card.hidden) return go(flat[i]); card.style.transition = ''; card.style.transform = `translateX(${-k*110}%)`; card.style.opacity = 0; setTimeout(() => { go(flat[i]); card.style.transition = 'none'; card.style.transform = `translateX(${k*50}%)`; card.style.opacity = 0; card.offsetWidth; card.style.transition = ''; card.style.transform = ''; card.style.opacity = '' }, 170) }
function bounce(k){ card.style.transition = ''; card.style.transform = `translateX(${-k*14}px)`; setTimeout(() => card.style.transform = '', 160) }
function menu(o){ $('#days').hidden = !o; $('#pick').setAttribute('aria-expanded', o) }

$('#pick').onclick = () => menu($('#days').hidden);
$('#days').onclick = e => { const b = e.target.closest('[data-d]'); if (b) go({d:+b.dataset.d,p:0,s:-1}) };
$('#parts').onclick = e => { const b = e.target.closest('[data-p]'); if (b) go({d:st.d,p:+b.dataset.p,s:-1}) };
let swiped = 0;
over.onclick = e => { if (Date.now()-swiped < 350) return; if (!$('#days').hidden) return menu(false);
  const p = e.target.closest('.pin'), l = e.target.closest('.lb');
  if (p) return go({d:T.days.findIndex(d => d.id===p.dataset.day),p:+p.dataset.p,s:-1});
  if (l) return go({...st,s:+l.dataset.s});
  if (st.d < 0) return; const r = app.getBoundingClientRect(), v = view(), x = e.clientX-r.left, y = e.clientY-r.top; let b = -1, bd = 34;
  part().stops.forEach((o,i) => { const q = v.f(o.at), d = Math.hypot(q[0]-x,q[1]-y); if (d < bd) { bd = d; b = i } });
  if (b >= 0 && b !== st.s) go({...st,s:b}); else if (st.s >= 0) go({...st,s:-1}) };
/* 下一站在右邊：手指往左撥＝下一站，往右撥＝上一站（子芸錄影確認，不要再改） */
/* 擋掉 iPhone 從螢幕邊緣滑動的「上一頁／下一頁」 */
app.addEventListener('touchstart', e => { if (st.d < 0 || e.touches.length !== 1 || e.target.closest('button,a,input,textarea,.ledger,.days,.legs')) return; const x = e.touches[0].clientX; if (e.cancelable && (x < 30 || x > innerWidth-30)) e.preventDefault() }, {passive:false});
let t0 = null;
app.addEventListener('pointerdown', e => { if (e.target.closest('.legs,.ledger,.days,.top')) return; t0 = {x:e.clientX,y:e.clientY} });
app.addEventListener('pointerup', e => { if (!t0) return; const dx = e.clientX-t0.x, dy = e.clientY-t0.y; t0 = null; if (st.d >= 0 && Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)*1.4) { swiped = Date.now(); step(dx < 0 ? 1 : -1) } else if (!card.hidden) { card.style.transition = ''; card.style.transform = '' } });
app.addEventListener('pointermove', e => { if (!t0 || card.hidden) return; const dx = e.clientX-t0.x; if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(e.clientY-t0.y)*1.2) return; card.style.transition = 'none'; card.style.transform = `translateX(${dx*.7}px)` });
app.addEventListener('pointercancel', () => { t0 = null; card.style.transition = ''; card.style.transform = '' });
addEventListener('keydown', e => { if (!$('#ledger').hidden) { if (e.key==='Escape') ledger(false); return } if (e.key==='ArrowRight') step(1); if (e.key==='ArrowLeft') step(-1); if (e.key==='Escape') { if (!$('#days').hidden) menu(false); else if (st.s >= 0) go({...st,s:-1}); else if (st.d >= 0) go({d:-1,p:0,s:-1}) } });
addEventListener('popstate', e => { if (!$('#ledger').hidden) { $('#ledger').hidden = true; if (e.state) st = {...e.state}; return } st = e.state ? {...e.state} : {d:-1,p:0,s:-1}; menu(false); render() });
addEventListener('hashchange', async () => { await unlock(); render() });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(render, 120) });

/* 花費表 */
const M = T.members, L = $('#ledger'); let E = []; try { E = JSON.parse(LS.get('stm-ledger') || '[]') } catch {}
const save = () => LS.set('stm-ledger', JSON.stringify(E)), live = () => E.filter(e => !e.x).sort((a,b) => b.date.localeCompare(a.date) || b.u-a.u);
const CUR = {JPY:'¥',TWD:'NT$'}, money = (n,c) => CUR[c] + Math.round(n).toLocaleString('en-US');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` };
const keep = {cur:'JPY',by:0,date:''};
function calc(c){ const paid = M.map(() => 0), owe = M.map(() => 0); live().filter(e => e.cur===c).forEach(e => { paid[e.by] += e.amt; e.for.forEach(i => owe[i] += e.amt/e.for.length) });
  const net = paid.map((p,i) => p-owe[i]), n = [...net], out = []; for (let g = 0; g < 9; g++) { const a = n.indexOf(Math.min(...n)), b = n.indexOf(Math.max(...n)), x = Math.min(-n[a], n[b]); if (x < .5) break; out.push([a,b,x]); n[a] += x; n[b] -= x } return {paid,owe,out,sum:paid.reduce((a,b) => a+b,0)} }
function drawLedger(){
  const cs = ['JPY','TWD'].filter(c => live().some(e => e.cur===c));
  const sums = cs.map(c => { const r = calc(c); return `<div class="sum"><table><tr><th>${c==='JPY'?'日圓':'台幣'}　共 ${money(r.sum,c)}</th><th>先付了</th><th>該出</th></tr>${M.map((m,i) => `<tr><td>${m}</td><td>${money(r.paid[i],c)}</td><td>${money(r.owe[i],c)}</td></tr>`).join('')}</table>${r.out.length ? `<div class="settle">${r.out.map(([a,b,x]) => `${M[a]} 給 ${M[b]} <b>${money(x,c)}</b>`).join('<br>')}</div>` : ''}</div>` }).join('');
  L.innerHTML = `<header><h2>花費表</h2><button class="x" aria-label="關閉">${ic('x')}</button></header>${sums}
  <h3>記一筆</h3><form class="add" novalidate>
  <label class="w">買了什麼<input type="text" name="what" id="f-what" maxlength="40" autocomplete="off"></label>
  <label>金額<input class="amt" name="amt" id="f-amt" inputmode="decimal" autocomplete="off"></label>
  <fieldset><legend>幣別</legend><div class="seg">${['JPY','TWD'].map(c => `<label><input type="radio" name="cur" value="${c}" ${keep.cur===c?'checked':''}><span>${c==='JPY'?'日圓':'台幣'}</span></label>`).join('')}</div></fieldset>
  <fieldset class="w"><legend>誰先付</legend><div class="seg">${M.map((m,i) => `<label><input type="radio" name="by" value="${i}" ${keep.by===i?'checked':''}><span>${m}</span></label>`).join('')}</div></fieldset>
  <fieldset class="w"><legend>誰要分</legend><div class="seg">${M.map((m,i) => `<label><input type="checkbox" name="for" value="${i}" checked><span>${m}</span></label>`).join('')}</div></fieldset>
  <label class="w">日期<input type="date" name="date" id="f-date" value="${keep.date||today()}"></label>
  <div class="err" role="alert"></div><button class="go">記下來</button></form>
  <h3>明細</h3>${live().length ? `<ul class="items">${live().map(e => `<li><div><b>${esc(e.what)}</b><small>${e.date.slice(5).split('-').map(Number).join('/')}　${M[e.by]}付${e.for.length===M.length?'，三個人分':'，'+e.for.map(i => M[i]).join('、')+(e.for.length>1?'分':'的')}</small></div><em>${money(e.amt,e.cur)}</em><button data-del="${e.id}" aria-label="刪除 ${esc(e.what)}">${ic('x')}</button></li>`).join('')}</ul>` : '<p class="empty">還沒有紀錄。</p>'}
  <div class="share"><button id="exp">複製帳目</button><button id="imp">貼上別人的帳目</button></div><div id="io"></div>
  <p class="hint">每支手機各記各的。按「複製帳目」傳到群組，其他人貼上就會合併，重複的不會算兩次。</p>`;
}
function ledger(o){ L.hidden = !o; if (o) { drawLedger(); L.scrollTop = 0; try { history.pushState(st,'') } catch {} L.querySelector('.x').focus({preventScroll:true}) } else history.back() }
$('#yen').onclick = () => ledger(true);
function toast(t, fn, lbl){ document.querySelector('.toast')?.remove(); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role','status'); d.textContent = t; if (fn) { const b = document.createElement('button'); b.textContent = lbl; b.style.cssText = 'margin-left:14px;color:#F6C98A;padding:4px'; b.onclick = () => { fn(); d.remove() }; d.append(b) } app.append(d); setTimeout(() => d.remove(), fn ? 6000 : 2200) }
L.addEventListener('submit', e => { e.preventDefault(); const f = new FormData(e.target), er = L.querySelector('.err'); const what = f.get('what').trim(), amt = +String(f.get('amt')).normalize('NFKC').replace(/[,，\s¥$]/g,''), who = f.getAll('for').map(Number);
  if (!what) return er.textContent = '寫一下買了什麼。', $('#f-what').focus(); if (!(amt > 0)) return er.textContent = '金額要填數字。', $('#f-amt').focus(); if (!who.length) return er.textContent = '至少選一個人分。';
  Object.assign(keep,{cur:f.get('cur'),by:+f.get('by'),date:f.get('date')||today()}); E.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),what,amt,cur:keep.cur,by:keep.by,for:who,date:keep.date,u:Date.now()}); save(); drawLedger(); toast('記好了') });
L.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return;
  if (b.classList.contains('x')) return ledger(false);
  if (b.dataset.del) { const r = E.find(q => q.id===b.dataset.del); r.x = 1; r.u = Date.now(); save(); const y = L.scrollTop; drawLedger(); L.scrollTop = y; return toast('刪掉了', () => { delete r.x; r.u = Date.now(); save(); drawLedger() }, '復原') }
  if (b.id === 'exp') { const t = 'STM1.' + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(E)))); try { await navigator.clipboard.writeText(t); toast('複製好了，貼到群組就可以') } catch { $('#io').innerHTML = `<div class="paste"><textarea readonly></textarea></div>`; const a = $('#io textarea'); a.value = t; a.select() } }
  if (b.id === 'imp') { $('#io').innerHTML = `<div class="paste"><textarea aria-label="貼上帳目" placeholder="STM1."></textarea><button id="merge">合併</button></div>`; $('#io textarea').focus() }
  if (b.id === 'merge') { try { const s = $('#io textarea').value.match(/STM1\.([A-Za-z0-9+/=]+)/)[1]; const a = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)))); let n = 0;
      a.forEach(r => { if (typeof r.id!=='string' || typeof r.what!=='string' || !(r.amt > 0) || !CUR[r.cur] || !M[r.by] || !Array.isArray(r.for) || !r.for.length || !r.for.every(i => M[i]) || !/^\d{4}-\d\d-\d\d$/.test(r.date)) return; const c = {id:r.id,what:r.what.slice(0,40),amt:+r.amt,cur:r.cur,by:r.by,for:r.for,date:r.date,u:+r.u||0,...(r.x?{x:1}:{})}; const i = E.findIndex(q => q.id===c.id); if (i < 0) { E.push(c); n++ } else if (c.u > E[i].u) { E[i] = c; n++ } });
      save(); drawLedger(); toast(n ? `合併了 ${n} 筆` : '沒有新的紀錄') } catch { toast('讀不懂這段文字，重新複製一次') } }
});
window.__go = (d,p,s) => go({d,p,s}, false); window.__ledger = () => { L.hidden = false; drawLedger() };
try { history.replaceState(st,'') } catch {}
render(); document.fonts?.ready.then(render);
/* 手機存著舊版時，自動換成最新版 */
try { const cur = (document.querySelector('script[src*="app.js"]').src.match(/v=(\d+)/)||[])[1], t = await (await fetch('index.html', {cache:'no-store'})).text(), nw = (t.match(/app\.js\?v=(\d+)/)||[])[1];
  if (nw && +nw > +cur && !location.search.includes('v='+nw)) location.replace(location.pathname + '?v=' + nw + location.hash) } catch {}
})();
