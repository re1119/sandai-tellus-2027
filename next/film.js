/* 底片濾鏡：自己調的顏色。褪色的黑、偏青綠的陰影、偏暖的亮部、閃光燈的中間亮四角暗、柔光、顆粒、橘色日期 */
window.Film = (() => {
  const cl = x => x < 0 ? 0 : x > 1 ? 1 : x, ss = x => x*x*(3-2*x);
  /* 每個色版的曲線：控制點之間平滑內插 */
  const curve = P => { const o = new Uint8ClampedArray(256); for (let i=0;i<256;i++){ const x = i/255; let k = 0; while (k < P.length-2 && x > P[k+1][0]) k++; const [x0,y0] = P[k], [x1,y1] = P[k+1], t = cl((x-x0)/(x1-x0)); const m = j => j<=0 ? (P[1][1]-P[0][1])/(P[1][0]-P[0][0]) : j>=P.length-1 ? (P[j][1]-P[j-1][1])/(P[j][0]-P[j-1][0]) : (P[j+1][1]-P[j-1][1])/(P[j+1][0]-P[j-1][0]); const h = x1-x0, t2 = t*t, t3 = t2*t; o[i] = 255*((2*t3-3*t2+1)*y0+(t3-2*t2+t)*h*m(k)+(-2*t3+3*t2)*y1+(t3-t2)*h*m(k+1)) } return o };
  const R = curve([[0,.045],[.22,.185],[.5,.53],[.78,.83],[1,.972]]), G = curve([[0,.062],[.22,.215],[.5,.532],[.78,.832],[1,.976]]), B = curve([[0,.092],[.22,.238],[.5,.505],[.78,.79],[1,.95]]);
  const SEG = {0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'};
  function digits(g,s,x,y,h){ const w = h*.52, t = h*.115, sk = -.11; g.save(); g.lineCap = 'butt'; g.lineWidth = t; let cx = x; const ln = (a,b,c,d) => { const f = (px,py) => [cx+px+(py-h)*sk,y+py-h]; g.beginPath(); g.moveTo(...f(a,b)); g.lineTo(...f(c,d)); g.stroke() }; const q = t*.62;
    const S = {a:[q,0,w-q,0],b:[w,q,w,h/2-q],c:[w,h/2+q,w,h-q],d:[q,h,w-q,h],e:[0,h/2+q,0,h-q],f:[0,q,0,h/2-q],g:[q,h/2,w-q,h/2]};
    for (const c of s) { if (c===' ') { cx += h*.42; continue } if (c==="'") { ln(w*.35,0,w*.28,h*.24); cx += w*.62; continue } for (const k of SEG[c]) ln(...S[k]); cx += w+h*.2 } g.restore(); return cx-x-h*.2 }
  function develop(src, sw, sh, {flash = true, date = new Date(), max = 2000, seed = 7, tall = false} = {}){
    const land = !tall && sw > sh*1.05, ar = land ? 4/3 : 3/4; let cw = Math.min(sw,sh*ar), ch = cw/ar; const k = Math.min(1,max/Math.max(cw,ch)), W = Math.round(cw*k), H = Math.round(ch*k);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d',{willReadFrequently:true}); g.imageSmoothingQuality = 'high'; g.drawImage(src,(sw-cw)/2,(sh-ch)/2,cw,ch,0,0,W,H);
    const im = g.getImageData(0,0,W,H), d = im.data, n = W*H;
    /* 平均亮度：太暗的照片閃光給多一點，雪地大太陽就少一點 */
    let sum = 0, cnt = 0; for (let i=0;i<d.length;i+=4*97){ sum += d[i]*.3+d[i+1]*.59+d[i+2]*.11; cnt++ } const avg = sum/cnt/255, gain = flash ? cl(.15+(.97-avg)/.3)*(.26+1.25*Math.pow(cl((.6-avg)/.5),1.3)) : 0;
    let s = seed; const N = 1<<16, noise = new Float32Array(N); for (let i=0;i<N;i++){ s = s*16807%2147483647; const a = s/2147483647; s = s*16807%2147483647; noise[i] = a+s/2147483647-1 }
    const fx = W/2, fy = H*.46, rr = Math.hypot(W,H)*.5, gs = Math.max(1,Math.round(Math.max(W,H)/1150));
    for (let y=0,i=0;y<H;y++){ const dy = (y-fy)/rr, gy = (y/gs|0)*977; for (let x=0;x<W;x++,i+=4){ const dx = (x-fx)/rr, q = Math.sqrt(dx*dx+dy*dy), f = ss(cl(1-q/.92)), vg = flash ? .70+.30*ss(cl((1.08-q)/.72)) : .86+.14*ss(cl((1.12-q)/.7)), m = (1+gain*f)*vg;
      let r = d[i]*m, gg = d[i+1]*m, b = d[i+2]*m; const L0 = r*.3+gg*.59+b*.11; if (flash) { const c2 = 1+.10*f; r = L0+(r-L0)*c2; gg = L0+(gg-L0)*c2; b = L0+(b-L0)*c2 }
      const sh1 = v => v > 205 ? 205+(v-205)/(1+(v-205)/62) : v < 0 ? 0 : v; r = sh1(r); gg = sh1(gg); b = sh1(b);
      let R1 = R[r|0], G1 = G[gg|0], B1 = B[b|0]; const L = R1*.3+G1*.59+B1*.11, sa = .88; R1 = L+(R1-L)*sa; G1 = L+(G1-L)*(sa-.05); B1 = L+(B1-L)*sa;
      const w = noise[(gy+(x/gs|0)*3+((x*7+y*13)>>5)*31)&65535]*(8.5+11*(1-Math.abs(L/127.5-1))); d[i] = R1+w; d[i+1] = G1+w; d[i+2] = B1+w*.92 } }
    /* 亮部往外暈一點暖光（縮小再放大，不用 ctx.filter，Safari 才會有） */
    const sm = document.createElement('canvas'), q = Math.max(1,Math.round(Math.max(W,H)/110)); sm.width = Math.max(1,W/q|0); sm.height = Math.max(1,H/q|0); g.putImageData(im,0,0); const e = sm.getContext('2d',{willReadFrequently:true}); e.imageSmoothingQuality = 'high'; e.drawImage(c,0,0,sm.width,sm.height); const z = e.getImageData(0,0,sm.width,sm.height), y = z.data; for (let i=0;i<y.length;i+=4){ const L = y[i]*.3+y[i+1]*.59+y[i+2]*.11, a = cl((L-176)/70); y[i] = 255*a; y[i+1] = 196*a; y[i+2] = 140*a } e.putImageData(z,0,0);
    const s2 = document.createElement('canvas'); s2.width = Math.max(1,sm.width>>1); s2.height = Math.max(1,sm.height>>1); const e2 = s2.getContext('2d'); e2.imageSmoothingQuality = 'high'; e2.drawImage(sm,0,0,s2.width,s2.height); g.globalCompositeOperation = 'screen'; g.globalAlpha = .17; g.imageSmoothingEnabled = true; g.drawImage(s2,0,0,W,H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    /* 日期 */
    const t = `'${String(date.getFullYear()).slice(2)} ${date.getMonth()+1} ${date.getDate()}`, h = Math.min(W,H)*.037; const wd = digits(document.createElement('canvas').getContext('2d'),t,0,0,h); const X = W-wd-Math.min(W,H)*.06, Y = H-Math.min(W,H)*.06; g.save(); g.shadowColor = 'rgba(255,96,20,.9)'; g.shadowBlur = h*.42; g.strokeStyle = 'rgba(250,104,24,.96)'; digits(g,t,X,Y,h); g.shadowBlur = h*.12; g.strokeStyle = '#FFB169'; g.globalAlpha = .75; digits(g,t,X,Y,h); g.restore();
    return c }
  return {develop}
})();
