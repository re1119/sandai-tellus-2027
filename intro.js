/* 開場：狐狸跑過藏王樹冰，跳進雪洞，標題浮現，縮進左上角，接「全部」 */
(() => {
const box = document.getElementById('intro'); if (!box) return;
const get = k => { try { return localStorage.getItem(k) } catch { return null } }, set = (k,v) => { try { localStorage.setItem(k,v) } catch {} };
const app = document.getElementById('app'), day = () => new Date().toDateString(), q = new URLSearchParams(location.search);
const cv = box.querySelector('canvas'), g = cv.getContext('2d'), tt = box.querySelector('.itt'), title = document.getElementById('title');
const A = {}, load = n => new Promise((ok,no) => { const i = new Image(); i.onload = () => { A[n] = i; ok() }; i.onerror = no; i.src = `art/${n}.webp` });
const cl = (x,a=0,b=1) => Math.max(a,Math.min(b,x)), sm = x => { x = cl(x); return x*x*(3-2*x) }, seg = (t,a,b) => cl((t-a)/(b-a)), lerp = (a,b,t) => a+(b-a)*t;
const CW = 364, CH = 312, RUN = [7,2,1,3,5,4,6];
const T = {run:2.0, hole:2.95, zoom:2.78, dark:3.3, white:3.4, title:3.62, fly:5.4, end:6.3};
let W, H, D, raf = 0, t0 = 0, now = 0, done = true, flakes = [];
let sd = 5; const rnd = () => (sd = sd*16807%2147483647)/2147483647;
function crystal(r){ const c = document.createElement('canvas'), s = c.width = c.height = Math.ceil(r*2+4)*2, x = c.getContext('2d'); x.scale(2,2); x.translate(s/4,s/4); x.lineCap = 'round'; x.lineWidth = Math.max(.9,r*.1); x.strokeStyle = '#93A9B7'; for (let k=0;k<6;k++){ x.beginPath(); x.moveTo(0,0); x.lineTo(0,-r); x.moveTo(0,-r*.42); x.lineTo(r*.24,-r*.64); x.moveTo(0,-r*.42); x.lineTo(-r*.24,-r*.64); x.moveTo(0,-r*.7); x.lineTo(r*.17,-r*.87); x.moveTo(0,-r*.7); x.lineTo(-r*.17,-r*.87); x.stroke(); x.rotate(Math.PI/3) } return c }
const CR = [crystal(7),crystal(11),crystal(17)];
function size(){ W = app.clientWidth; H = app.clientHeight; D = Math.min(2,devicePixelRatio||1); cv.width = W*D; cv.height = H*D; sd = 5; flakes = Array.from({length:64}, (_,i) => ({x:rnd(),y:rnd(),z:.35+rnd()*.65,p:rnd()*6.3,k:i%4===0 ? 1+(i%8===0) : 0,a:rnd()*6.3})) }
function snow(t, dark, fall){ for (const f of flakes){ const sp = (34+f.z*62)*fall, y = ((f.y*H+t*sp)%(H+60))-30, x = ((f.x*W+Math.sin(t*.8+f.p)*16*f.z-t*fall*8)%W+W)%W;
  if (f.k && dark < .5) { const c = CR[f.k], s = c.width/2*(.7+f.z*.4); g.save(); g.globalAlpha = .28+f.z*.55; g.translate(x,y); g.rotate(f.a+t*.35*(f.k===1?1:-1)); g.drawImage(c,-s/2,-s/2,s,s); g.restore() }
  else { const r = 1.2+f.z*2.6; g.beginPath(); g.arc(x,y,r,0,7); g.fillStyle = dark > .5 ? `rgba(255,255,255,${.5+f.z*.5})` : `rgba(150,172,186,${.22+f.z*.4})`; g.fill() } } }
function spr(i,x,y,s,rot=0){ g.save(); g.translate(x,y); if (rot) g.rotate(rot); g.drawImage(A.fox,(i%4)*CW,(i>>2)*CH,CW,CH,-CW/2*s,-(CH-10)*s,CW*s,CH*s); g.restore() }
function scene(t){
  const gy = H*.715, S = Math.min(1.15,W/390), fs = .56*S, hw = 372*S, hh = hw*297/689;
  const cam = 760*S*(sm(t/2.6)*.45+cl(t/2.6)*.55), holeW = 760*S+W*.6;            /* 雪洞在世界座標的位置 */
  const hx = holeW-cam, ox = hx+hw*.089, oy = gy+16*S-hh*.475+hh*.525-hh*.5+10*S;   /* 洞口中心 */
  const top = oy-hh*.525, rx = hw*.139, ry = hh*.235;
  const z = seg(t,T.zoom,T.dark), k = Math.pow(26,z*z*(1.6-.6*z)); g.save(); if (z > 0) { g.translate(ox,oy); g.scale(k,k); g.translate(-ox,-oy) }
  const bh = H*1.04, bw = bh*1.5; g.drawImage(A.zao,-cam*.3*Math.min(1,(bw-W)/(760*S*.3+1)),-H*.02,bw,bh);
  const mon = (n,wx,p,base,h) => { const i = A[n], w = h*i.width/i.height, x = wx-cam*p; if (x < W+10 && x+w > -10) g.drawImage(i,x,base-h,w,h) };
  mon('mon2',W*.98,.62,H*.665,H*.3); mon('mon0',W*1.62,.62,H*.672,H*.4);
  /* 腳印 */
  const fx = foxWorld(Math.min(t,T.run),S,W), step = 44*S; g.fillStyle = 'rgba(126,146,160,.34)'; for (let x = -80*S; x < fx-46*S; x += step){ const sx = x-cam; if (sx < -10 || sx > W) continue; g.beginPath(); g.ellipse(sx,gy+(Math.round(x/step)%2?1.5:-2)*S,4.4*S,1.7*S,0,0,7); g.fill(); g.beginPath(); g.ellipse(sx+13*S,gy+(Math.round(x/step)%2?-1.5:2.500)*S,4*S,1.6*S,0,0,7); g.fill() }
  g.drawImage(A.hole,hx-hw/2,top,hw,hh);
  const sh = (x,a,r) => { const q = g.createRadialGradient(x,gy+2,2,x,gy+2,r); q.addColorStop(0,`rgba(92,112,128,${a})`); q.addColorStop(1,'rgba(92,112,128,0)'); g.save(); g.translate(0,(gy+2)*.86); g.scale(1,.14); g.fillStyle = q; g.beginPath(); g.arc(x,gy+2,r,0,7); g.fill(); g.restore() };
  if (t < T.run) { const x = foxWorld(t,S,W)-cam, ph = t*15.5, fr = RUN[Math.floor(ph)%7], lift = [3,9,1,0,0,1,2][Math.floor(ph)%7]*S; sh(x,.42-lift*.012,74*S); puff(t,cam,gy,S); spr(fr,x,gy-lift,fs) }
  else if (t < T.hole+.08) { const u = seg(t,T.run,T.hole), x0 = foxWorld(T.run,S,W), xE = holeW+hw*.089-30*S, wx = lerp(x0,xE,Math.pow(u,.92)), x = wx-cam;
    const v = seg(u,.6,1), y = gy-4*u*(1-u*.93)*92*S+Math.pow(v,1.7)*250*S, fr = u < .13 ? 8 : u < .4 ? 9 : u < .66 ? 10 : 11;
    if (u < .7) sh(x,.36*(1-u),74*S); g.save(); if (u > .5) { g.beginPath(); g.rect(-W,-H,W*4,H+oy); g.ellipse(ox,oy,rx,ry,0,0,Math.PI*2); g.clip() }
    spr(fr,x+(fr===11?(4-26*v)*S:0),y+(fr===11?22*S:fr===9?6*S:0),fs*(1-.22*v),fr===11?.5*v:0); g.restore(); puff(t,cam,gy,S) }
  mon('mon1',W*.16,1.5,H*1.0,H*.72); mon('mon0',W*3.62,1.5,H*1.06,H*.6);
  g.restore(); return z }
const foxWorld = (t,S,W) => -46*S+(760*S+46*S-28*S)*(cl(t/T.run)*.9+sm(t/T.run)*.1);
const PF = Array.from({length:26}, (_,i) => ({b:.1+i*.072,x:rnd()*20-10,v:20+rnd()*46,h:26+rnd()*40,r:1.4+rnd()*2.6}));
function puff(t,cam,gy,S){ for (const p of PF){ const u = (t-p.b)/.42; if (u < 0 || u > 1 || p.b > T.run) continue; const x = foxWorld(p.b,S,W)-cam+(-42+p.x-p.v*u)*S, y = gy-(p.h*u-52*u*u)*S; g.beginPath(); g.arc(x,y,p.r*S*(1-u*.4),0,7); g.fillStyle = `rgba(255,255,255,${.95*(1-u)})`; g.fill(); g.lineWidth = .7; g.strokeStyle = `rgba(140,160,174,${.6*(1-u)})`; g.stroke() } }
function draw(t){
  now = t; g.setTransform(D,0,0,D,0,0); g.globalAlpha = 1; g.fillStyle = '#F7F8F6'; g.fillRect(0,0,W,H);
  if (t < T.white+.1 && A.fox) { const z = scene(t); snow(t,0,1.15); const d = seg(z,.42,.95); if (d > 0) { g.globalAlpha = d; g.fillStyle = '#465663'; g.fillRect(0,0,W,H); g.globalAlpha = 1 } }
  const w = seg(t,T.white,T.white+.5); if (t >= T.dark || !A.fox) { if (w < 1 && A.fox) { g.fillStyle = '#465663'; g.fillRect(0,0,W,H); for (const f of flakes){ const a = f.a, r = ((f.y+(t-T.dark)*1.500*f.z)%1)*H*.75; g.beginPath(); g.arc(W/2+Math.cos(a)*r,H/2+Math.sin(a)*r,1.4+f.z*7*r/H*1.6,0,7); g.fillStyle = `rgba(255,255,255,${cl(r/90)*.9})`; g.fill() }
      const q = g.createRadialGradient(W/2,H*.44,0,W/2,H*.44,H*(.05+sm(w)*1.1)); q.addColorStop(0,'rgba(247,248,246,1)'); q.addColorStop(.62,'rgba(247,248,246,.96)'); q.addColorStop(1,'rgba(247,248,246,0)'); if (w > 0) { g.fillStyle = q; g.fillRect(0,0,W,H) } }
    if (w >= .35 || !A.fox) { g.globalAlpha = 1; if (w >= 1 || !A.fox) { g.fillStyle = '#F7F8F6'; g.fillRect(0,0,W,H) } snow(t,0,1) } }
  if (t < .3) { g.fillStyle = `rgba(247,248,246,${1-t/.3})`; g.fillRect(0,0,W,H) }
  letters(t);
}
/* 標題：每個字母自己浮上來，最後飛到左上角的標題位置 */
const chars = []; let dst = null;
function build(){ tt.innerHTML = ''; chars.length = 0; for (const l of ['SENDAI','TELL ME']) { const d = document.createElement('div'); for (const c of l) { const s = document.createElement('span'); s.textContent = c === ' ' ? '\u00a0' : c; d.append(s); chars.push(s) } tt.append(d) } }
function measure(){ const n = title.firstChild, r = document.createRange(), a = app.getBoundingClientRect(), txt = n.data; dst = []; const map = [0,1,2,3,4,5,7,8,9,10,11,12,13]; const was = title.hidden; title.hidden = false; map.forEach(i => { r.setStart(n,i); r.setEnd(n,Math.min(txt.length,i+1)); const b = r.getBoundingClientRect(); dst.push([b.left-a.left,b.top-a.top,b.height]) }); title.hidden = was;
  chars.forEach(s => s.style.transform = ''); const from = chars.map(s => { const b = s.getBoundingClientRect(); return [b.left-a.left,b.top-a.top,b.height] }); const fs = parseFloat(getComputedStyle(chars[0]).fontSize), fd = parseFloat(getComputedStyle(title).fontSize); dst.k = fd/fs; dst.from = from }
function letters(t){ const on = t > T.title-.05; tt.style.visibility = on ? 'visible' : 'hidden'; if (!on) return; const f = seg(t,T.fly,T.end-.1); if (f > 0 && !dst) measure();
  chars.forEach((s,i) => { const u = seg(t,T.title+i*.052,T.title+i*.052+.62), e = 1-Math.pow(1-u,3); if (f <= 0) { s.style.opacity = e; s.style.filter = u < 1 ? `blur(${(1-e)*9}px)` : ''; s.style.transform = `translate(0,${(1-e)*20}px)` }
    else { const v = seg(f,i*.004,.95+i*.004), k = v < .5 ? 4*v*v*v : 1-Math.pow(-2*v+2,3)/2, a = dst.from[i], b = dst[i], sc = lerp(1,dst.k,k); s.style.opacity = 1; s.style.filter = ''; s.style.transform = `translate(${(b[0]-a[0])*k}px,${(b[1]+b[2]/2-(a[1]+a[2]/2)*1)*k+(sc-1)*0}px) scale(${sc})` } });
  const o = seg(t,T.fly+.1,T.end-.15); cv.style.opacity = 1-sm(o); box.style.background = 'transparent'; if (o > 0) { app.classList.add('landing'); app.style.setProperty('--in',sm(o)) } }
function finish(){ if (done) return; done = true; cancelAnimationFrame(raf); app.classList.remove('intro','landing'); app.style.removeProperty('--in'); box.hidden = true; set('stm-intro',day()) }
function loop(ts){ if (done) return; if (!t0) t0 = ts; let t = (ts-t0)/1000; draw(t); if (t >= T.end+.12) return finish(); raf = requestAnimationFrame(loop) }
function skip(){ if (done || now >= T.fly) return; if (now < T.title+.7) { t0 -= (T.title+.9-now)*1000 } else t0 -= (T.fly-now)*1000 }
async function play(){ if (!done) return; done = false; t0 = 0; dst = null; now = 0; box.hidden = false; box.style.background = ''; cv.style.opacity = 1; app.classList.add('intro'); size(); build(); g.setTransform(D,0,0,D,0,0); g.fillStyle = '#F7F8F6'; g.fillRect(0,0,W,H); tt.style.visibility = 'hidden';
  await Promise.race([Promise.all(['zao','fox','hole','mon0','mon1','mon2'].map(n => A[n] ? 0 : load(n))).catch(() => { delete A.fox }), new Promise(r => setTimeout(r,3500))]);
  if (!A.zao || !A.hole || !A.mon0 || !A.mon1 || !A.mon2) delete A.fox; const lag = A.fox ? 0 : T.title-.2; try { await Promise.race([document.fonts.load('400 58px "Noto Serif TC"','SENDAI'),new Promise(r => setTimeout(r,700))]) } catch {}
  if (window.__introHold) return; raf = requestAnimationFrame(ts => { t0 = ts-lag*1000; loop(ts) }) }
box.addEventListener('click', skip); addEventListener('keydown', e => { if (!done && (e.key==='Escape' || e.key==='Enter')) skip() });
title.addEventListener('click', play);
window.__intro = {seek(t){ draw(t) },play,T,A,finish};
if (matchMedia('(prefers-reduced-motion:reduce)').matches || (get('stm-intro') === day() && !q.has('intro'))) box.hidden = true; else play();
})();
