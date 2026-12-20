/* ==========================================================
   CV — GANTI DI SINI SAJA
   Default: file lokal di folder assets/ (taruh CV_Inne_Andarini.pdf di sana).
   Kalau mau pakai Google Drive (Manage Versions → update file tanpa ganti link):
     1. Ganti nilai CV_URL dengan:
        "https://drive.google.com/file/d/17rEva2rl47WiXnlLxeKgjwuTNJ9WUjhR/preview"
     2. Pastikan akses file di Drive: "Anyone with the link – Viewer".
   Bila file lokal belum ada, tombol otomatis memakai CV_FALLBACK_URL (Drive).
   ========================================================== */
const CV_URL = "./assets/CV_Inne_Andarini.pdf";
const CV_FALLBACK_URL = "https://drive.google.com/file/d/17rEva2rl47WiXnlLxeKgjwuTNJ9WUjhR/view?usp=sharing";

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);

/* ---------- Download CV: pop-up di halaman yang sama (tanpa pindah tab) ----------
   CV digambar dengan PDF.js (dari CDN) supaya tampil sama di semua browser, termasuk HP.
   Tombol "Download" di pop-up mengunduh file CV_URL. */
const PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
const cvModal = $("cvModal"), cvBody = $("cvBody"), cvStatus = $("cvStatus"), cvDownload = $("cvDownload");
let cvLoaded = false;
cvDownload.href = CV_URL;
const loadScript = (src) => new Promise((ok, fail) => {
  const el = document.createElement("script"); el.src = src; el.onload = ok; el.onerror = fail; document.head.appendChild(el);
});
async function renderCV() {
  let data;
  try { const r = await fetch(CV_URL); if (!r.ok) throw 0; data = new Uint8Array(await r.arrayBuffer()); }
  catch {
    // File lokal belum ada: tampilkan dari Google Drive
    cvDownload.href = CV_FALLBACK_URL; cvDownload.removeAttribute("download"); cvDownload.target = "_blank"; cvDownload.rel = "noopener";
    cvBody.innerHTML = `<iframe src="${CV_FALLBACK_URL.replace(/\/view.*$/, "/preview")}" title="CV"></iframe>`;
    return;
  }
  try {
    if (!window.pdfjsLib) { await loadScript(PDFJS + "pdf.min.js"); await loadScript(PDFJS + "pdf.worker.min.js"); }
    pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.js";
    const pdf = await pdfjsLib.getDocument({ data }).promise;
    cvStatus.remove();
    const width = Math.min(cvBody.clientWidth - 36, 800), dpr = Math.min(devicePixelRatio || 1, 2);
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n), base = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: (width / base.width) * dpr });
      const c = document.createElement("canvas"); c.width = vp.width; c.height = vp.height;
      c.setAttribute("aria-label", `CV halaman ${n}`); cvBody.appendChild(c);
      await page.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
    }
  } catch (err) {
    console.warn("PDF.js gagal, memakai penampil bawaan browser:", err);
    cvBody.innerHTML = `<iframe src="${CV_URL}" title="CV"></iframe>`;
  }
}
$("cvBtn").addEventListener("click", () => {
  cvModal.showModal();
  if (!cvLoaded) { cvLoaded = true; renderCV(); }
});
$("cvClose").addEventListener("click", () => cvModal.close());
cvModal.addEventListener("click", (e) => { if (e.target === cvModal) cvModal.close(); }); // klik di luar kotak = tutup

/* ---------- Bintang & kunang-kunang berkelap-kelip ---------- */
(function buildSparkles() {
  const box = $("sparkles"), frag = document.createDocumentFragment();
  const make = (cls, n, sizeMin, sizeMax) => {
    for (let i = 0; i < n; i++) {
      const el = document.createElement("span");
      const s = rand(sizeMin, sizeMax);
      el.className = cls;
      el.style.cssText =
        `left:${rand(0, 100)}%;top:${rand(6, 92)}%;width:${s}px;height:${s}px;` +
        `--d:${rand(2.2, 6)}s;--delay:${-rand(0, 6)}s;--dx:${rand(-60, 60)}px;--dy:${rand(-50, 50)}px`;
      frag.appendChild(el);
    }
  };
  make("sparkle", 45, 2, 5);     // titik cahaya
  make("sparkle star", 16, 9, 18); // bintang 4 sudut
  make("firefly", 14, 6, 6);     // kunang-kunang melayang
  box.appendChild(frag);
})();

/* ==========================================================
   RUBAH HIDUP — satu gambar (assets/fox.webp) dilengkungkan di GPU.
   Kepala, telinga, ekor & kaki digerakkan dengan "bobot" halus,
   jadi tidak ada sambungan yang bisa sobek. Kedipan digambar di shader.
   Kontrol dari scene lain:  window.FOX.walk = 0..1 (jalan di tempat), window.FOX.facing = 1 | -1 (hadap kanan/kiri)
   ========================================================== */
window.FOX = { walk: 0, facing: 1 };
const stage = $("foxStage"), cv = $("foxCanvas"), orbiters = $("orbiters");
/* Bintang mengorbit badan rubah seperti cincin: lewat DI DEPAN (bawah, lebih besar & terang)
   lalu DI BELAKANG badan (atas, lebih kecil & redup). cy = tinggi orbit (0 = atas, 1 = kaki). */
const orbs = [
  { rx: .62, ry: .10, cy: .66, sp: 1.1,  s: 36, ph: 0,   tilt: -.10 },
  { rx: .50, ry: .08, cy: .52, sp: 1.5,  s: 28, ph: 2.1, tilt: .08 },
  { rx: .72, ry: .12, cy: .80, sp: .8,   s: 24, ph: 4.2, tilt: .04 },
].map((o) => { const el = document.createElement("span"); el.className = "orb"; el.style.setProperty("--s", o.s + "px"); orbiters.appendChild(el); return { ...o, el }; });

class Spring { constructor(k, d) { this.x = 0; this.v = 0; this.t = 0; this.k = k; this.d = d; }
  step(dt) { this.v += ((this.t - this.x) * this.k - this.v * this.d) * dt; this.x += this.v * dt; return this.x; } }
const sYaw = new Spring(170, 14), sRoll = new Spring(140, 12), sPitch = new Spring(150, 13),
      sEarL = new Spring(240, 10), sEarR = new Spring(240, 10), sSquash = new Spring(230, 9);
const later = (ms, fn) => setTimeout(fn, ms);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const noise = (t, s) => Math.sin(t * 1.3 * s) * .5 + Math.sin(t * 2.7 * s + 1.7) * .3 + Math.sin(t * 5.1 * s + 4) * .2;
const K = reduceMotion ? .5 : 1, D2R = Math.PI / 180;
let interactive = false, mx = 0, my = 0, excite = 0, nextAct = .8, nextBlink = 1.5, blinkT = -1, doubleBlink = false, amt = 0, phase = 0;

function act(starSide) {
  const side = Math.random() < .7 ? starSide : -starSide, r = Math.random();
  excite = 1; sSquash.v -= 1.3; sEarL.v += rand(-160, 160); sEarR.v += rand(-160, 160);
  if (r < .42) { sYaw.t = -side * .25; sRoll.t = -side * 2;
    later(120, () => { sYaw.t = side * rand(.7, 1); sRoll.t = side * rand(4, 8); sPitch.t = rand(-3, 3); }); nextAct = rand(1, 2.2);
  } else if (r < .62) { sYaw.t = side * .35; sRoll.t = side * rand(10, 14); sPitch.t = -4; nextAct = rand(1.5, 2.6);
  } else if (r < .8) { sYaw.t = side; sRoll.t = side * 6;
    later(260, () => { sYaw.t = -side * .9; sRoll.t = -side * 6; excite = 1; }); nextAct = rand(1.6, 2.6);
  } else { sYaw.t = 0; sRoll.t = 0; sPitch.t = 7; later(150, () => sPitch.t = -3); later(320, () => sPitch.t = 0); nextAct = rand(1.2, 2); }
}

/* ---------- WebGL mesh ---------- */
const VS = `attribute vec2 aUv;
uniform float uYaw,uRoll,uPitch,uEarL,uEarR,uTail,uSq,uBreath,uLean,uPh,uAmt,uFlip;
varying vec2 vUv; const float AR=.75;
vec2 rot(vec2 p,vec2 c,float a){float s=sin(a),k=cos(a);vec2 d=p-c;return c+vec2(k*d.x-s*d.y,s*d.x+k*d.y);}
void main(){
  vUv=aUv; vec2 p=vec2(aUv.x*AR,aUv.y);
  vec2 bL=vec2(.24*AR,.34), bR=vec2(.70*AR,.29), bT=vec2(.36*AR,.82);
  float wL=smoothstep(.05,.17,distance(p,bL))*(1.-smoothstep(.30,.38,aUv.x))*(1.-smoothstep(.34,.42,aUv.y));
  float wR=smoothstep(.05,.18,distance(p,bR))*smoothstep(.5,.58,aUv.x)*(1.-smoothstep(.34,.42,aUv.y));
  float wT=smoothstep(.04,.16,distance(p,bT))*(1.-smoothstep(.30,.42,aUv.x))*smoothstep(.58,.64,aUv.y);
  p=rot(p,bL,uEarL*wL); p=rot(p,bR,uEarR*wR); p=rot(p,bT,uTail*wT);
  // kepala: pivot di leher, bobot memudar halus di area leher
  float wH=1.-smoothstep(.54,.66,aUv.y); vec2 P=vec2(.52*AR,.585);
  p=rot(p,P,uRoll*wH);
  float face=wH*(1.-pow(clamp(abs(aUv.x-.52)/.42,0.,1.),2.))*(1.-pow(clamp(abs(aUv.y-.40)/.40,0.,1.),2.));
  p.x+=uYaw*.05*face; p.y+=uPitch*.02*face;           // wajah bergeser lebih jauh dari siluet = efek menoleh
  p.x=P.x+(p.x-P.x)*(1.-.035*abs(uYaw)*wH);
  // kaki: melangkah bergantian (hanya saat uAmt > 0)
  float wl=smoothstep(.80,.90,aUv.y), side=aUv.x<.5?1.:-1., st=sin(uPh)*side;
  p.x+=wl*cos(uPh)*side*.028*uAmt; p.y-=wl*max(0.,st)*.035*uAmt;
  // badan: tumpuan di kaki
  vec2 F=vec2(.5*AR,.95); p=rot(p,F,uLean+uAmt*sin(uPh)*.04);
  p.x=F.x+(p.x-F.x)*(1.-uSq*.05); p.y=F.y+(p.y-F.y)*(1.+uBreath*.006+uSq*.14);
  float u=p.x/AR; if(uFlip<0.) u=1.-u;
  gl_Position=vec4((u*2.-1.)/1.2,(1.-p.y*2.)/1.2,0.,1.);
}`;
const FS = `precision mediump float; uniform sampler2D uTex; uniform float uBlink; varying vec2 vUv;
vec4 lid(vec4 c,vec2 ctr,vec2 r){
  vec2 e=(vUv-ctr)/r; float m=1.-smoothstep(.9,1.04,length(e)); float y=(vUv.y-(ctr.y-r.y))/(2.*r.y);
  float t=uBlink*1.05, cover=m*(1.-smoothstep(t-.02,t+.02,y))*step(.001,uBlink);
  c=mix(c,vec4(mix(vec3(.94,.55,.17),vec3(.96,.78,.60),clamp(y,0.,1.)),1.),cover);
  float line=m*step(.8,uBlink)*(1.-smoothstep(0.,.04,abs(y-(.64+.14*e.x*e.x))));
  return mix(c,vec4(.23,.13,.06,1.),line*.9);
}
void main(){ vec4 c=texture2D(uTex,vUv); c=lid(c,vec2(.376,.446),vec2(.074,.056)); c=lid(c,vec2(.663,.388),vec2(.075,.058));
  // menyatu dengan latar: bagian bawah sedikit gelap & kehijauan (pantulan rumput), sisi kanan-atas hangat (sinar matahari)
  float ground=smoothstep(.72,.97,vUv.y);
  c.rgb*=mix(vec3(1.),vec3(.78,.86,.70),ground);
  c.rgb+=c.a*vec3(1.,.86,.55)*.07*smoothstep(.2,.9,vUv.x)*(1.-smoothstep(.1,.7,vUv.y));
  gl_FragColor=c; }`;

function startGL() {
  const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) throw new Error("no webgl");
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pg = gl.createProgram(); gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pg); if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) throw new Error("link");
  gl.useProgram(pg);
  const NX = 40, NY = 54, uv = [], idx = [];
  for (let y = 0; y <= NY; y++) for (let x = 0; x <= NX; x++) uv.push(x / NX, y / NY);
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const a = y * (NX + 1) + x, b = a + 1, c = a + NX + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pg, "aUv"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  const U = {}; ["uYaw","uRoll","uPitch","uEarL","uEarR","uTail","uSq","uBreath","uLean","uPh","uAmt","uFlip","uBlink"].forEach((n) => U[n] = gl.getUniformLocation(pg, n));
  const img = new Image();
  img.onload = () => {
    const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([p, v]) => gl.texParameteri(gl.TEXTURE_2D, p, v));
    requestAnimationFrame(loop);
  };
  img.src = $("foxFallback").src;

  let last = 0;
  function loop(ms) {
    const t = ms / 1000, dt = Math.min(.033, last ? t - last : .016); last = t;
    const W = stage.clientWidth, H = stage.clientHeight; let lead = 0;
    const dpr = Math.min(devicePixelRatio || 1, 2), cw = Math.round(W * 1.2 * dpr), ch = Math.round(H * 1.2 * dpr);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; gl.viewport(0, 0, cw, ch); }
    orbs.forEach((o, i) => {
      const a = t * o.sp + o.ph, depth = Math.sin(a); // depth > 0 = di depan rubah
      const x = Math.cos(a) * o.rx * W, y = depth * o.ry * H;
      const rx = x * Math.cos(o.tilt) - y * Math.sin(o.tilt), ry = x * Math.sin(o.tilt) + y * Math.cos(o.tilt);
      const sc = (1 + depth * .28) * (1 + Math.sin(t * 3 + i) * .12);
      o.el.style.zIndex = depth > 0 ? 3 : 1;
      o.el.style.opacity = (.5 + .5 * (depth + 1) / 2).toFixed(2);
      o.el.style.transform = `translate(${W * .53 + rx}px,${H * o.cy + ry}px) rotate(${t * 40 + i * 30}deg) scale(${sc})`;
      if (i === 0) lead = a;
    });
    if (interactive) { sYaw.t = mx; sRoll.t = mx * 5; sPitch.t = my * 5; }
    else { nextAct -= dt; if (nextAct <= 0) act(Math.cos(lead) >= 0 ? 1 : -1); }
    excite *= Math.exp(-1.3 * dt);
    if ((nextBlink -= dt) <= 0) { blinkT = 0; doubleBlink = Math.random() < .25; nextBlink = rand(2, 4.5); }
    let blink = 0;
    if (blinkT >= 0) { blinkT += dt; blink = Math.sin(Math.min(blinkT / .17, 1) * Math.PI);
      if (blinkT > .17) { blinkT = -1; if (doubleBlink) { doubleBlink = false; later(90, () => blinkT = 0); } } }
    if (Math.random() < dt * .5) pick([sEarL, sEarR]).v += rand(-200, 200);
    amt += (window.FOX.walk - amt) * Math.min(1, dt * 6); phase += dt * 9 * amt;

    const yaw = sYaw.step(dt) + noise(t, 1) * .04, roll = sRoll.step(dt) + noise(t, 1.4) * .8, pitch = sPitch.step(dt) + noise(t, 1.8) * .6;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(U.uYaw, yaw * K); gl.uniform1f(U.uRoll, roll * D2R * K); gl.uniform1f(U.uPitch, pitch * K);
    gl.uniform1f(U.uEarL, (sEarL.step(dt) - yaw * 3) * D2R * K); gl.uniform1f(U.uEarR, (sEarR.step(dt) - yaw * 3) * D2R * K);
    gl.uniform1f(U.uTail, (Math.sin(t * 1.9) * 2.5 + Math.sin(t * 14) * excite * 7) * D2R * K);
    gl.uniform1f(U.uSq, sSquash.step(dt) * K); gl.uniform1f(U.uBreath, Math.sin(t * 2.5) * K);
    gl.uniform1f(U.uLean, yaw * .7 * D2R * K); gl.uniform1f(U.uPh, phase); gl.uniform1f(U.uAmt, amt);
    gl.uniform1f(U.uFlip, window.FOX.facing); gl.uniform1f(U.uBlink, blink);
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    requestAnimationFrame(loop);
  }
}
try { startGL(); } catch (err) { console.warn("WebGL gagal, memakai gambar statis:", err); cv.hidden = true; $("foxFallback").hidden = false; }

/* ==========================================================
   LATAR HIDUP — assets/bg-hero.jpg digambar ulang di GPU:
   • sinar matahari yang menyorot pelan dari celah pohon
   • daun & rumput bergoyang tertiup angin sepoi-sepoi
   Bagian yang bergerak dipilih otomatis dari warna hijau gambar (batang pohon & batu tetap diam).
   Atur kekuatan di sini:
   ========================================================== */
const SCENE = {
  sun: { x: .60, y: -.04, power: .30 },  // posisi sumber cahaya (0..1 dari lebar/tinggi gambar) & kekuatan sinar
  leaves: 1,                              // kekuatan goyang daun (0 = diam)
  grass: 1,                               // kekuatan goyang rumput
};
window.WIND = 1; // kecepatan angin global (bisa diubah dari scene lain)

const BG_VS = `attribute vec2 aP; varying vec2 vS; void main(){ vS=aP*.5+.5; vS.y=1.-vS.y; gl_Position=vec4(aP,0.,1.); }`;
const BG_FS = `precision mediump float;
uniform sampler2D uImg,uMask; uniform vec2 uScale,uOff,uSun,uDoor,uLamp1,uLamp2; uniform float uT,uWind,uLeaf,uGrass,uSunP,uDoorP,uAR,uTailA; uniform vec2 uTailB,uTailC;
varying vec2 vS;
void main(){
  vec2 uv=vS*uScale+uOff;                       // object-fit: cover
  vec4 m=texture2D(uMask,uv);                    // r = daun, g = rumput
  float t=uT, gust=.65+.35*sin(t*.37)+.15*sin(t*1.13);
  vec2 off=vec2(0.);
  // daun: ayunan besar & pelan + getaran kecil per rumpun
  off.x+=m.r*uLeaf*(sin(t*1.1+uv.y*9.+uv.x*5.)*.0055+sin(t*2.9+uv.x*31.+uv.y*17.)*.0018)*gust;
  off.y+=m.r*uLeaf*(sin(t*1.5+uv.x*11.)*.0028+sin(t*3.3+uv.y*27.)*.0010)*gust;
  off.x+=m.g*uGrass*(sin(t*1.9+uv.x*46.+sin(t*.6+uv.x*5.)*2.)*.0026)*gust;
  // ekor bergoyang (khusus close-up): piksel di sekitar ekor diambil dari posisi yang diputar di pangkal ekor
  vec2 su=uv;
  if(uTailA!=0.){ float w=smoothstep(.2,.08,length((uv-uTailC)*vec2(uAR,1.)));
    vec2 d=(uv-uTailB)*vec2(uAR,1.); float a=-uTailA*w, s=sin(a), k=cos(a);
    su=uTailB+vec2(k*d.x-s*d.y,s*d.x+k*d.y)/vec2(uAR,1.); }
  vec3 c=texture2D(uImg,su+off*uWind).rgb;
  // sinar matahari: berkas cahaya dari uSun, perlahan menyapu & bernapas
  vec2 d=(uv-uSun)*vec2(uAR,1.); float r=length(d), a=atan(d.x,d.y);
  float beams=0.;
  beams+=pow(.5+.5*sin(a*23.+t*.18),6.)*.9;
  beams+=pow(.5+.5*sin(a*41.-t*.27+1.3),8.)*.6;
  beams+=pow(.5+.5*sin(a*11.+t*.11+2.),4.)*.5;
  float cone=smoothstep(.62,.05,abs(a-.42));    // arah sinar: ke kiri-bawah seperti di gambar
  float fall=smoothstep(1.15,.05,r)*smoothstep(0.,.08,r);
  float breathe=.75+.25*sin(t*.45);
  vec3 light=vec3(1.,.93,.62)*(beams*cone*fall*breathe*uSunP + smoothstep(.55,0.,r)*.08*breathe);
  // cahaya pintu "memanggil": dua denyut lalu jeda (seperti "kemari… kemari"),
  // gelombang cahaya yang merambat keluar, dan berkas sinar yang menyapu ke arah kiri (ke luar pintu)
  if(uDoorP>0.){
    vec2 dd=(uv-uDoor)*vec2(uAR,1.); float rd=length(dd), ang=atan(dd.x,dd.y);
    float call=.5+.5*sin(t*1.1);                                  // napas pelan: terang… redup… seperti memanggil
    float glow=smoothstep(.38,0.,rd)*(.55+.45*call);
    float spill=smoothstep(.6,.0,length(dd*vec2(.6,1.6)))*smoothstep(.0,-.25,dd.x); // cahaya jatuh lembut ke arah kiri
    float fl=.92+.08*sin(t*9.)*sin(t*5.3);
    float lamps=smoothstep(.06,0.,length((uv-uLamp1)*vec2(uAR,1.)))+smoothstep(.06,0.,length((uv-uLamp2)*vec2(uAR,1.)));
    light+=vec3(1.,.82,.5)*((glow*.32+spill*.10*(.6+.4*call))*uDoorP+lamps*.22*fl);
  }
  c=1.-(1.-c)*(1.-light);                        // screen blend
  gl_FragColor=vec4(c,1.);
}`;

function startBG(cvs, src, S) {
  const gl = cvs.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) throw new Error("no webgl");
  const sh = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pg = gl.createProgram(); gl.attachShader(pg, sh(gl.VERTEX_SHADER, BG_VS)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, BG_FS));
  gl.linkProgram(pg); if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) throw new Error("link"); gl.useProgram(pg);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pg, "aP"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ["uImg","uMask","uScale","uOff","uSun","uDoor","uLamp1","uLamp2","uT","uWind","uLeaf","uGrass","uSunP","uDoorP","uAR","uTailA","uTailB","uTailC"].forEach((n) => U[n] = gl.getUniformLocation(pg, n));
  const tex = (unit, source) => { const tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([p, v]) => gl.texParameteri(gl.TEXTURE_2D, p, v)); };

  // Masker angin: piksel hijau di atas = daun, piksel hijau di bawah = rumput
  function makeMask(img) {
    const w = 320, h = Math.round(320 * img.naturalHeight / img.naturalWidth);
    const a = document.createElement("canvas"); a.width = w; a.height = h; const ax = a.getContext("2d", { willReadFrequently: true });
    ax.drawImage(img, 0, 0, w, h); const px = ax.getImageData(0, 0, w, h), d = px.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, y = (i / 4 / w | 0) / h;
      const mx = Math.max(r, g, b), sat = mx ? (mx - Math.min(r, g, b)) / mx : 0;
      // hijau s/d kuning-hijau yang pekat (daun); kabut sinar & batang cokelat tidak ikut
      const green = (g >= r * .92 && g > b * 1.15 ? 1 : 0) * Math.min(1, Math.max(0, (sat - .32) * 4)) * Math.min(1, g * 2.4);
      const leaf = green * (1 - Math.min(1, Math.max(0, (y - .74) / .06)));          // kanopi & semak
      const grass = Math.max(green, .35 * (g > r && g > b ? 1 : 0)) * Math.min(1, Math.max(0, (y - .7) / .1)); // bawah: rumput
      d[i] = leaf * 255; d[i + 1] = grass * 255; d[i + 2] = 0; d[i + 3] = 255;
    }
    ax.putImageData(px, 0, 0);
    const bl = document.createElement("canvas"); bl.width = w; bl.height = h; const bx = bl.getContext("2d");
    bx.filter = "blur(2px)"; bx.drawImage(a, 0, 0); return bl;
  }

  function go() {
    tex(0, src); tex(1, makeMask(src)); gl.uniform1i(U.uImg, 0); gl.uniform1i(U.uMask, 1);
    const IA = src.naturalWidth / src.naturalHeight;
    function frame(ms) {
      const W = cvs.clientWidth, H = cvs.clientHeight, dpr = Math.min(devicePixelRatio || 1, 1.5);
      const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
      if (cvs.width !== cw || cvs.height !== ch) { cvs.width = cw; cvs.height = ch; gl.viewport(0, 0, cw, ch); }
      const SA = W / H; let sx = 1, sy = 1; if (SA > IA) sy = IA / SA; else sx = SA / IA;
      const fx = S.focus ?? .5;                    // titik fokus saat gambar terpotong (0 = kiri, 1 = kanan)
      gl.uniform2f(U.uScale, sx, sy); gl.uniform2f(U.uOff, (1 - sx) * fx, (1 - sy) / 2);
      gl.uniform1f(U.uAR, IA);
      if (S.sun) { gl.uniform2f(U.uSun, S.sun.x, S.sun.y); gl.uniform1f(U.uSunP, S.sun.power); } else gl.uniform1f(U.uSunP, 0);
      if (S.door) { gl.uniform2f(U.uDoor, S.door.x, S.door.y); gl.uniform1f(U.uDoorP, S.door.power);
        gl.uniform2f(U.uLamp1, S.lamps[0][0], S.lamps[0][1]); gl.uniform2f(U.uLamp2, S.lamps[1][0], S.lamps[1][1]); } else gl.uniform1f(U.uDoorP, 0);
      gl.uniform1f(U.uT, ms / 1000 * (reduceMotion ? .4 : 1)); gl.uniform1f(U.uWind, window.WIND * K);
      gl.uniform1f(U.uLeaf, S.leaves); gl.uniform1f(U.uGrass, S.grass);
      if (S.tail) { gl.uniform2f(U.uTailB, S.tail.base[0], S.tail.base[1]); gl.uniform2f(U.uTailC, S.tail.center[0], S.tail.center[1]);
        gl.uniform1f(U.uTailA, Math.sin(ms / 1000 * 2.4) * S.tail.swing); } else gl.uniform1f(U.uTailA, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame((ms) => { frame(ms); cvs.classList.add("ready"); });
  }
  if (src.complete && src.naturalWidth) go(); else src.addEventListener("load", go, { once: true });
}
/* Scene 2 (About Me): pintu ajaib. Koordinat 0..1 dari lebar/tinggi assets/bg-about.jpg */
const SCENE2 = {
  door: { x: .765, y: .57, power: 1 },       // pusat cahaya pintu & kekuatannya
  lamps: [[.664, .456], [.863, .456]],        // dua lentera di samping pintu
  leaves: 1.8, grass: 2.2,                     // goyang daun & rumput (lebih kuat dari hero)
  focus: .8,                                   // di layar sempit (HP) geser gambar ke kanan supaya pintu terlihat
};
const bgSafe = (cvs, img, S) => { try { startBG(cvs, img, S); } catch (err) { console.warn("Latar WebGL gagal, memakai gambar statis:", err); cvs.hidden = true; } };
bgSafe($("bgCanvas"), $("heroBg"), SCENE);
bgSafe($("aboutCanvas"), $("aboutBg"), SCENE2);


/* ---------- Rumput di depan kaki rubah: menutupi ujung telapak supaya rubah "menapak" ---------- */
(function grassFront() {
  const c = $("grassFront"), x = c.getContext("2d");
  // posisi helai (0..1 dari lebar kanvas). Kanvas 120% lebar panggung, mulai -10%.
  const blades = [];
  const spots = [[.12, .32, 14], [.36, .48, 9], [.52, .62, 9], [.66, .80, 9]];
  spots.forEach(([a, b, n]) => { for (let i = 0; i < n; i++) blades.push({
    x: rand(a, b), h: rand(.14, .42), w: rand(.0022, .0045), lean: rand(-.35, .35), ph: rand(0, 6.3),
    col: pick(["#7fa835", "#94bb45", "#a9c95a", "#6f9a2c", "#b9d36a"]) }); });
  blades.sort((p, q) => p.h - q.h);
  function draw(ms) {
    const t = ms / 1000, dpr = Math.min(devicePixelRatio || 1, 2), W = c.clientWidth, H = c.clientHeight;
    if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    const gust = .65 + .35 * Math.sin(t * .37) + .15 * Math.sin(t * 1.13);
    blades.forEach((b) => {
      const bx = b.x * W, by = H * .64, h = b.h * H, sway = (Math.sin(t * 1.9 + b.x * 46) * .5 + b.lean) * h * .35 * gust * window.WIND * K;
      const g = x.createLinearGradient(0, by, 0, by - h); g.addColorStop(0, "#3c6420"); g.addColorStop(1, b.col);
      x.fillStyle = g; x.beginPath();
      x.moveTo(bx - b.w * W, by);
      x.quadraticCurveTo(bx - b.w * W * .4 + sway * .3, by - h * .55, bx + sway, by - h);
      x.quadraticCurveTo(bx + b.w * W * .4 + sway * .3, by - h * .55, bx + b.w * W, by);
      x.fill();
    });
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();

/* (logika scroll cerita ada di bagian "CERITA" di bawah) */

/* ---------- Scene 2: percikan cahaya dari pintu yang "melambai" memanggil ----------
   Butiran cahaya keluar dari pintu, berayun ke kiri lalu kembali masuk — seperti tangan yang memanggil. */
const coverPt = (u, v, W, H, IA, fx = .5) => {     // koordinat gambar (0..1) → piksel layar (object-fit: cover)
  const s = Math.max(W / IA, H), iw = IA * s, ih = s;
  return [(W - iw) * fx + u * iw, (H - ih) / 2 + v * ih];
};
(function doorMagic() {
  // butiran cahaya kecil keluar pelan dari pintu, melayang ke kiri lalu kembali masuk (gerakan "kemari")
  const c = $("doorMagic"), x = c.getContext("2d"), img = $("aboutBg");
  const motes = Array.from({ length: 16 }, (_, i) => ({ t: i / 16, sp: rand(.035, .06), out: rand(.12, .3), up: rand(-.08, .06), wob: rand(0, 6) }));
  function draw(ms) {
    const t = ms / 1000, W = c.clientWidth, H = c.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    if (!img.naturalWidth) return requestAnimationFrame(draw);
    const IA = img.naturalWidth / img.naturalHeight, [dx, dy] = coverPt(SCENE2.door.x - .02, SCENE2.door.y + .03, W, H, IA, SCENE2.focus);
    const span = Math.min(W, H * 1.6);
    x.globalCompositeOperation = "lighter";
    motes.forEach((m) => {
      m.t += m.sp / 60; if (m.t > 1) { m.t = 0; m.out = rand(.12, .3); m.up = rand(-.08, .06); }
      const px = dx - m.out * span * Math.sin(Math.PI * m.t), py = dy + m.up * span * Math.sin(Math.PI * 2 * m.t) + Math.sin(t * 1.5 + m.wob) * 4;
      const a = .38 * Math.sin(Math.PI * m.t), rr = 2.5 + 1.5 * Math.sin(t * 2 + m.wob) ** 2;
      const g = x.createRadialGradient(px, py, 0, px, py, rr * 3);
      g.addColorStop(0, `rgba(255,240,200,${a})`); g.addColorStop(1, "rgba(255,210,130,0)");
      x.fillStyle = g; x.beginPath(); x.arc(px, py, rr * 3, 0, 7); x.fill();
    });
    x.globalCompositeOperation = "source-over";
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();
/* ==========================================================
   CERITA — SCENE 1 & 2 DALAM SATU LAYAR
   Scroll menggerakkan rubah di "dunia" selebar 2 layar (scene 1 | scene 2).
   Kamera mengikuti rubah begitu ia melewati followX, sehingga scene 2 masuk dari kanan
   dan rubah terus berjalan sampai di depan pintu. Scroll ke atas = semuanya mundur.
   ========================================================== */
const STORY = {
  followX: .45,   // kamera mulai mengikuti saat rubah melewati posisi ini (0..1 lebar layar)
  walkEnd: .9,    // progres scroll saat rubah sudah masuk seluruhnya ke balik pintu
  doorEdge: .740,     // tepi daun pintu (batas cahaya kuning & kayu) di gambar latar: rubah hilang di balik garis ini
  steps: [.64, .71, .78], // anak tangga: mulai naik (x), sudah di atas (x), tinggi ambang pintu (y)
  insideSize: .72,    // ukuran rubah di ambang pintu
  textFade: .06,  // teks scene 1 hilang setelah progres ini
  gap: .56,       // jarak rubah dari pintu (× lebar gambar rubah)
  ground2: .895,  // garis tanah scene 2 (0..1 tinggi gambar latar)
  size2: .47,     // tinggi gambar rubah di scene 2 (× tinggi layar)
  overlap: .2,    // bagian scene 2 yang menumpuk di atas scene 1 (sama dengan 20% di style.css #about)
};
(function storyScroll() {
  const track = $("storyTrack"), story = $("story"), hero = $("home"), about = $("about"), abg = $("aboutBg");
  const text = hero.querySelector(".hero-text"), grass = $("grassFront");
  let fx = null, last = 0, ph = 0;
  const len = () => track.offsetHeight - innerHeight;
  const progress = () => len() > 0 ? Math.max(0, Math.min(1, (scrollY - track.offsetTop) / len())) : 0;
  const ease = (k) => k * k * (3 - 2 * k);
  function tick(ms) {
    const dt = Math.min(.05, last ? (ms - last) / 1000 : .016); last = ms;
    const W = story.clientWidth, H = story.clientHeight, p = progress();
    // titik awal: rubah duduk di scene 1 (koordinat dunia = koordinat scene 1)
    const hr = hero.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    const sitX = sr.left - hr.left + sr.width * .5, sitG = sr.bottom - hr.top - sr.height * .06, h1 = sr.height * .95;
    // tujuan: di depan pintu scene 2 (scene 2 dimulai di x = W)
    const IA = (abg.naturalWidth || 16) / (abg.naturalHeight || 9);
    const h2 = Math.min(H * STORY.size2, W * .62), door = coverPt(SCENE2.door.x, SCENE2.door.y, W, H, IA, SCENE2.focus);
    const S2X = W * (1 - STORY.overlap);                               // posisi scene 2 di dunia
    const g2 = coverPt(.5, STORY.ground2, W, H, IA, SCENE2.focus)[1];
    const px2 = (u) => S2X + coverPt(u, .5, W, H, IA, SCENE2.focus)[0];    // x gambar scene 2 → x dunia
    const edgeX = px2(STORY.doorEdge), up0 = px2(STORY.steps[0]), up1 = px2(STORY.steps[1]);
    const stepY = coverPt(.5, STORY.steps[2], W, H, IA, SCENE2.focus)[1];
    const hIn = h2 * STORY.insideSize, nearX = S2X + door[0] - h2 * STORY.gap;
    const finX = edgeX + hIn * .62;                 // seluruh badan sudah masuk melewati garis pintu
    // satu perjalanan tanpa berhenti: dari tempat duduk, menyeberang ke scene 2, naik tangga, masuk pintu
    const target = sitX + (finX - sitX) * ease(Math.min(1, p / STORY.walkEnd));
    if (fx === null) fx = target;
    const prev = fx; fx += (target - fx) * Math.min(1, dt * 3.2);
    const f0 = Math.max(sitX, STORY.followX * W);                  // kamera mulai bergeser dari sini…
    const b = Math.max(0, Math.min(1, (fx - f0) / Math.max(1, nearX - f0))), cam = b * S2X; // …dan berhenti saat scene 2 penuh
    const v = (fx - prev) / dt;
    hero.style.transform = `translate3d(${(-cam).toFixed(1)}px,0,0)`;
    about.style.transform = `translate3d(${(S2X - cam).toFixed(1)}px,0,0)`;
    const moved = fx - sitX;
    window.WALKSTATE = { x: moved, v, p };
    // 1) naik anak tangga: badan terangkat & sedikit mengecil
    const k2 = Math.max(0, Math.min(1, (fx - up0) / Math.max(1, up1 - up0)));
    let cx = fx, gy = sitG + (g2 - sitG) * b + (stepY - g2) * ease(k2), hh = (h1 + (h2 - h1) * b) * (1 - (1 - STORY.insideSize) * k2);
    // 2) masuk lewat celah cahaya: bagian rubah yang melewati tepi daun pintu tertutup pintu
    const d = Math.max(0, Math.min(1, (fx - edgeX) / Math.max(1, finX - edgeX)));
    window.STORY_FOX = { cx: cx - cam, groundY: gy, h: hh, v, show: moved > 20, clip: b > .5 ? { l: -1e5, r: edgeX - cam, t: -1e5 } : null };
    SCENE2.door.power = 1 + .5 * d;                                    // celah makin terang saat rubah masuk

    // rubah duduk: diganti rubah berjalan; tanpa WebGL, gambar duduk ikut bergeser sebagai cadangan
    const speed = Math.min(1, Math.abs(v) / 140);
    window.FOX.walk = speed > .04 ? Math.max(.6, speed) : 0;
    if (Math.abs(v) > 8) window.FOX.facing = v > 0 ? 1 : -1;
    if (window.FOXWALK?.ready) { stage.style.transform = ""; story.classList.toggle("walking", moved > 20); }
    else { ph += dt * 9 * window.FOX.walk; stage.style.transform = `translate(${moved.toFixed(1)}px,${(-Math.abs(Math.sin(ph)) * 7 * window.FOX.walk).toFixed(1)}px)`; }
    grass.style.opacity = (1 - Math.min(1, moved / 60)).toFixed(2);
    const fade = Math.max(0, 1 - p / STORY.textFade);
    text.style.opacity = fade.toFixed(2); text.style.visibility = fade ? "" : "hidden";
    // menu aktif selama di dalam cerita
    if (scrollY < track.offsetTop + len() + innerHeight * .5) {
      const id = b < .5 ? "#home" : "#about";
      links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === id));
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  // tautan ke #home / #about = gulir ke titik cerita yang sesuai
  const goto = (id) => scrollTo({ top: track.offsetTop + (id === "#about" ? len() * .55 : 0), behavior: "smooth" });
  document.querySelectorAll('a[href="#home"],a[href="#about"]').forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); goto(a.getAttribute("href")); }));
  $("storyBtn").addEventListener("click", (e) => { e.preventDefault(); goto("#about"); });
})();

/* ---------- Toggle pojok bawah ---------- */
// Sound: sekarang hanya mengganti label. Untuk musik latar, buat <audio id="bgm" src="./assets/ambient.mp3" loop>
// lalu panggil bgm.play()/pause() di dalam handler ini (browser butuh klik user dulu untuk autoplay).
const soundBtn = $("soundBtn");
soundBtn.addEventListener("click", () => {
  const on = soundBtn.getAttribute("aria-pressed") !== "true";
  soundBtn.setAttribute("aria-pressed", on);
  $("soundLabel").textContent = on ? "Sound: On" : "Sound: Off";
  $("soundIcon").style.opacity = on ? 1 : .45;
});

// Interactive Mode: rubah menoleh mengikuti kursor + klik memunculkan percikan bintang
const interactBtn = $("interactBtn");
interactBtn.addEventListener("click", () => {
  interactive = !interactive;
  interactBtn.setAttribute("aria-pressed", interactive);
  if (!interactive) { mx = 0; my = 0; sYaw.t = sRoll.t = sPitch.t = 0; }
});
addEventListener("mousemove", (e) => {
  if (!interactive) return;
  mx = Math.max(-1, Math.min(1, (e.clientX / innerWidth - .3) * 2.2)); my = Math.max(-1, Math.min(1, (e.clientY / innerHeight - .5) * 2));
});
$("home").addEventListener("click", (e) => {
  if (!interactive || e.target.closest("a,button")) return;
  const box = $("sparkles");
  for (let i = 0; i < 8; i++) {
    const s = document.createElement("span");
    s.className = "sparkle star";
    s.style.cssText = `left:${e.clientX + rand(-40, 40)}px;top:${e.clientY + rand(-40, 40)}px;width:${rand(10, 20)}px;height:${rand(10, 20)}px;--d:1.2s;--delay:0s;animation-iteration-count:1`;
    box.appendChild(s); setTimeout(() => s.remove(), 1300);
  }
});

/* ---------- Menu aktif saat scroll ----------
   Otomatis bekerja untuk setiap <section id="..."> yang href-nya ada di navbar.
   Saat menambah scene baru, cukup tambah <li> di navbar + <section id> yang sama. */
var links = [...document.querySelectorAll(".menu a")];
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (en.isIntersecting) links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id));
  });
}, { threshold: .55 });
links.forEach((a) => { const h = a.getAttribute("href"); if (h === "#home" || h === "#about") return; // diatur oleh CERITA
  const s = document.querySelector(h); if (s) io.observe(s); });
