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
// Penampil dokumen yang sama juga dipakai untuk report/sertifikat di pop-up Education: openDoc(url, judul)
let cvShown = CV_URL;
async function renderCV(url = CV_URL) {
  let data;
  try { const r = await fetch(url); if (!r.ok) throw 0; data = new Uint8Array(await r.arrayBuffer()); }
  catch {
    if (url !== CV_URL) { cvBody.innerHTML = `<p class="cv-status">Dokumen tidak ditemukan.</p>`; return; }
    // File lokal belum ada: tampilkan dari Google Drive
    cvDownload.href = CV_FALLBACK_URL; cvDownload.removeAttribute("download"); cvDownload.target = "_blank"; cvDownload.rel = "noopener";
    cvBody.innerHTML = `<iframe src="${CV_FALLBACK_URL.replace(/\/view.*$/, "/preview")}" title="CV"></iframe>`;
    return;
  }
  try {
    if (!window.pdfjsLib) { await loadScript(PDFJS + "pdf.min.js"); await loadScript(PDFJS + "pdf.worker.min.js"); }
    pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.js";
    const pdf = await pdfjsLib.getDocument({ data }).promise;
    cvBody.innerHTML = "";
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
    cvBody.innerHTML = `<iframe src="${url}" title="Dokumen"></iframe>`;
  }
}
function openDoc(url, title, file) {
  $("cvTitle").textContent = title; cvDownload.href = url; cvDownload.setAttribute("download", file || url.split("/").pop());
  cvModal.showModal();
  if (cvShown !== url || !cvLoaded) {
    cvShown = url; cvLoaded = true; cvBody.innerHTML = '<p class="cv-status">Memuat…</p>';
    if (/\.(png|jpe?g|webp)$/i.test(url)) { const im = new Image(); im.src = url; im.alt = title; im.className = "cv-img"; cvBody.innerHTML = ""; cvBody.appendChild(im); }
    else renderCV(url);
  }
}
$("cvBtn").addEventListener("click", () => openDoc(CV_URL, "Curriculum Vitae", "CV_Inne_Andarini.pdf"));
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
  // scene 3 (di balik pintu): cahaya keemasan
  make("sparkle", 30, 2, 5); make("sparkle star", 12, 8, 16);
  $("insideSparkles").appendChild(frag);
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
      if (S.active && !S.active()) { requestAnimationFrame(frame); return; }   // tidak terlihat: hemat GPU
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
/* Scene 3 (di balik pintu): daun merambat di lengkung pintu bergoyang pelan */
const SCENE3 = { leaves: 1.3, grass: 1, active: () => $("inside").style.visibility === "visible" };
bgSafe($("insideCanvas"), $("insideBg"), SCENE3);

/* ==========================================================
   SCENE 3 — RUBAH DUDUK YANG HIDUP (assets/fox.webp)
   Rangka sama dengan rubah duduk di hero, ditambah kaki depan yang bisa diangkat.
   Kebiasaan diam seekor rubah: bernapas, ekor bergoyang & sesekali dikibas, telinga berkedut,
   berkedip, menoleh ke kiri/kanan, memiringkan kepala, dan menjilat kaki depannya.
   ========================================================== */
(function insideFox() {
  const cvs = $("insideFoxCanvas"), box = $("insideFox"), img = $("insideFoxImg");
  const VS3 = VS.replace("uniform float uYaw,", "uniform float uPaw,uYaw,")
    .replace("  // badan: tumpuan di kaki", `  // kaki depan kanan (sisi kanan layar) terangkat ke arah mulut saat menjilat
  float wp=smoothstep(.565,.60,aUv.x)*(1.-smoothstep(.70,.74,aUv.x))*smoothstep(.64,.92,aUv.y);
  float wl2=wp*smoothstep(.66,.80,aUv.y);                 // makin ke telapak makin terangkat
  p.y-=wl2*uPaw*.15; p.x-=wl2*uPaw*.045;
  // badan: tumpuan di kaki`);
  const FS3 = FS.replace("vec3(.78,.86,.70)", "vec3(.93,.84,.66)");   // pantulan lantai keemasan
  let gl;
  try {
    gl = cvs.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) throw new Error("no webgl");
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    var pg = gl.createProgram(); gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS3)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS3));
    gl.linkProgram(pg); if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) throw new Error("link");
  } catch (e) { console.warn("Rubah scene 3 statis:", e); cvs.hidden = true; img.hidden = false; return; }
  gl.useProgram(pg);
  const NX = 40, NY = 54, uv = [], idx = [];
  for (let y = 0; y <= NY; y++) for (let x = 0; x <= NX; x++) uv.push(x / NX, y / NY);
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const a = y * (NX + 1) + x, b = a + 1, c = a + NX + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pg, "aUv"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  const U = {}; ["uPaw","uYaw","uRoll","uPitch","uEarL","uEarR","uTail","uSq","uBreath","uLean","uPh","uAmt","uFlip","uBlink"].forEach((n) => U[n] = gl.getUniformLocation(pg, n));
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const go = () => {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([p, v]) => gl.texParameteri(gl.TEXTURE_2D, p, v));
    requestAnimationFrame(loop);
  };
  if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });

  const yaw = new Spring(120, 13), roll = new Spring(110, 12), pitch = new Spring(120, 12),
        earL = new Spring(260, 9), earR = new Spring(260, 9), paw = new Spring(90, 13), tailK = new Spring(60, 6);
  let next = 1.2, blinkT = -1, nextBlink = 1, licking = 0, swish = 0, look = 0, last = 0;
  // pilih kebiasaan berikutnya
  function act() {
    const r = .26 + Math.random() * .74;           // menjilat kaki dimatikan (kaki terlihat terpotong); ganti ke Math.random() untuk menyalakan lagi
    if (r < .26) {                                   // menjilat kaki depan
      licking = 2.6; paw.t = 1; pitch.t = 9; roll.t = 8; yaw.t = .2; next = rand(5, 7);
      later(2600, () => { paw.t = 0; pitch.t = 0; roll.t = 0; yaw.t = 0; });
    } else if (r < .5) {                             // menoleh ke kiri/kanan lalu kembali
      const s = Math.random() < .5 ? -1 : 1; yaw.t = s * rand(.6, .9); roll.t = s * rand(3, 6); next = rand(2.5, 4);
      later(rand(1200, 1900), () => { yaw.t = 0; roll.t = 0; });
    } else if (r < .68) {                            // memiringkan kepala, penasaran
      roll.t = (Math.random() < .5 ? -1 : 1) * rand(10, 14); pitch.t = -3; earL.v += 150; earR.v -= 150; next = rand(2.5, 3.5);
      later(1300, () => { roll.t = 0; pitch.t = 0; });
    } else if (r < .86) {                            // mengibaskan ekor
      swish = 1; next = rand(2, 3);
    } else {                                         // telinga berkedut dua kali
      earL.v += rand(-260, 260); later(250, () => earR.v += rand(-260, 260)); next = rand(1.5, 2.5);
    }
  }
  // kursor di scene 3: rubah sesekali melirik ke arah kursor
  $("inside").addEventListener("pointermove", (e) => {
    if (licking > 0) return; const r = box.getBoundingClientRect();
    if (Math.random() < .03) { yaw.t = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 500)); look = 1.5; }
  });
  function loop(ms) {
    requestAnimationFrame(loop);
    if ($("inside").style.visibility !== "visible") { last = 0; return; }
    const t = ms / 1000, dt = Math.min(.033, last ? t - last : .016); last = t;
    const W = box.clientWidth, H = box.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    const cw = Math.round(W * 1.2 * dpr), ch = Math.round(H * 1.2 * dpr);
    if (cvs.width !== cw || cvs.height !== ch) { cvs.width = cw; cvs.height = ch; gl.viewport(0, 0, cw, ch); }
    if ((next -= dt) <= 0 && licking <= 0) act();
    if (look > 0 && (look -= dt) <= 0) yaw.t = 0;
    if ((nextBlink -= dt) <= 0) { blinkT = 0; nextBlink = rand(2.2, 5); }
    let blink = 0; if (blinkT >= 0) { blinkT += dt; blink = Math.sin(Math.min(blinkT / .16, 1) * Math.PI); if (blinkT > .16) blinkT = -1; }
    if (Math.random() < dt * .35) (Math.random() < .5 ? earL : earR).v += rand(-180, 180);
    // menjilat: kepala mengangguk cepat kecil + mata setengah terpejam
    let lick = 0; if (licking > 0) { licking -= dt; lick = Math.max(0, Math.sin(t * 13)) * Math.min(1, paw.x * 1.4); blink = Math.max(blink, .45 * Math.min(1, paw.x * 1.5)); }
    swish *= Math.exp(-1.2 * dt);
    const tail = Math.sin(t * 1.5) * 3 + Math.sin(t * 9) * swish * 11 + tailK.step(dt);
    const y = yaw.step(dt) + noise(t, .8) * .04, rl = roll.step(dt) + noise(t, 1.1) * .7, pt = pitch.step(dt) + lick * 3.5 + noise(t, 1.5) * .5;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(U.uPaw, Math.max(0, paw.step(dt)) + lick * .06);
    gl.uniform1f(U.uYaw, y * K); gl.uniform1f(U.uRoll, rl * D2R * K); gl.uniform1f(U.uPitch, pt * K);
    gl.uniform1f(U.uEarL, (earL.step(dt) - y * 3) * D2R * K); gl.uniform1f(U.uEarR, (earR.step(dt) - y * 3) * D2R * K);
    gl.uniform1f(U.uTail, tail * D2R * K); gl.uniform1f(U.uSq, 0); gl.uniform1f(U.uBreath, Math.sin(t * 2.3) * K);
    gl.uniform1f(U.uLean, (y * .6 + paw.x * -1.2) * D2R * K); gl.uniform1f(U.uPh, 0); gl.uniform1f(U.uAmt, 0);
    gl.uniform1f(U.uFlip, 1); gl.uniform1f(U.uBlink, blink);
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
  }
})();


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
  walkEnd: 0.3132,  // progres scroll saat rubah sudah masuk seluruhnya ke balik pintu → animasi masuk pintu diputar otomatis
  sky: 0.4323,      // progres scroll saat pindah ke scene 4 (Education): layar meredup lalu langit muncul
  skyTime: 1.3,   // lama animasi pindah ke scene 4 (detik): redup dulu, lalu langit muncul
  skyWait: 1.5,
  exp: 0.4966,      // progres scroll saat pindah ke scene 5 (Experience): latar langit sama, isi berganti
  cert: 0.5797,     // progres scroll saat pindah ke scene 6 (Licenses & Certifications)
  night: 0.6291,     // progres scroll saat pindah ke scene 7 (malam): siang berputar turun, malam berputar naik
  nineWalk: [0.6829, 0.7826], // progres scroll saat rubah ekor sembilan berjalan ke terowongan (mulai, sampai)
  proj: 0.8206,      // progres scroll saat scene 8 (Projects) muncul dari cahaya terowongan (setelah rubah masuk)
  projTime: 1.5,
  portal: [.885, .975], // scroll: portal galaksi muncul (tiba-tiba) di tengah → berputar 3D sambil di-scroll → layar baru (scene 9)  // lama animasi munculnya Projects (detik) // progres scroll saat rubah ekor sembilan berjalan ke terowongan (mulai, sampai)
  nightTime: 1.8, // lama animasi putar siang → malam (detik)
  certTime: 1.1,  // lama animasi pindah ke scene 6 (detik)
  expTime: 1.1,   // lama animasi pindah ke scene 5 (detik)   // scene About Me (ID card) tampil penuh minimal sekian detik sebelum boleh pindah
  enterTime: 1.3, // lama animasi masuk pintu (detik); mundur lebih cepat
  // bagian animasi masuk pintu (0..1 dari enterTime)
  open: [0, .32],     // daun pintu terbuka lebar
  zoom: [.12, .66],   // kamera masuk ke celah pintu + cahaya emas memenuhi layar
  reveal: [.58, 1],   // scene 3 (di balik pintu) membesar dari celah pintu
  leaf: [998 / 1344, 268 / 756, 1132 / 1344, 598 / 756], // kotak daun pintu di bg-about.jpg (kiri, atas, kanan, bawah)
  doorEdge: .740,     // tepi daun pintu (batas cahaya kuning & kayu) di gambar latar: rubah hilang di balik garis ini
  steps: [.64, .71, .78], // anak tangga: mulai naik (x), sudah di atas (x), tinggi ambang pintu (y)
  insideSize: .72,    // ukuran rubah di ambang pintu
  textFade: 0.0171,  // teks scene 1 hilang setelah progres ini
  gap: .56,       // jarak rubah dari pintu (× lebar gambar rubah)
  ground2: .895,  // garis tanah scene 2 (0..1 tinggi gambar latar)
  size2: .47,     // tinggi gambar rubah di scene 2 (× tinggi layar)
  overlap: .2,    // bagian scene 2 yang menumpuk di atas scene 1 (sama dengan 20% di style.css #about)
};
(function storyScroll() {
  const track = $("storyTrack"), story = $("story"), hero = $("home"), about = $("about"), abg = $("aboutBg");
  const text = hero.querySelector(".hero-text"), grass = $("grassFront");
  const world = $("world"), doorOpen = $("doorOpen"), leaf = doorOpen.querySelector(".door-leaf"), hole = doorOpen.querySelector(".door-hole");
  const flash = $("doorFlash"), inside = $("inside"), aboutText = about.querySelector(".about-text");
  const IA3 = 1344 / 680, lamps = [[$("lampL"), .19, .30], [$("lampR"), .763, .225]];
  const rng = (r, p) => Math.max(0, Math.min(1, (p - r[0]) / (r[1] - r[0])));
  let fx = null, last = 0, ph = 0, T = 0, T4 = 0, shown = 0, T5 = 0, shown4 = 0, T6 = 0, shown5 = 0, T7 = 0, shown6 = 0, T8 = 0, PT = 0, T9 = 0, spinT = 0, psS = 0;   // T4 = jalannya animasi ke scene 4, shown = lama scene 3 tampil penuh
  const edu = $("education"), seam = $("skySeam"), exp = $("experience"), cert = $("certs"), certWrap = $("certs").querySelector(".cert-wrap"), night = $("night"), nightTitle = $("nightTitle"), proj = $("projects"), projFlash = $("projFlash"), portal = $("portal"), portalDisc = $("portalDisc"), portalBack = $("portalBack"), scene9 = $("scene9"), portalStar = $("portalStar"), portalFlash = $("portalFlash"), projWrap = $("projects").querySelector(".cert-wrap"), projBg = $("projects").querySelector(":scope > img"), expWrap = exp.querySelector(".exp-wrap"), eduFx = edu.querySelectorAll(".edu-scroll,.edu-sprite,.edu-burst");   // T = jalannya animasi masuk pintu (0..1, berbasis waktu)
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
    window.STORY_FOX = { cx: cx - cam, groundY: gy, h: hh, v, show: moved > 20 && T < .05, clip: b > .5 ? { l: -1e5, r: edgeX - cam, t: -1e5 } : null };
    SCENE2.door.power = 1 + .5 * d;                                    // celah makin terang saat rubah masuk

    // 3) pintu terbuka lebar → kamera masuk → scene 3 membesar dari celah pintu
    const L = STORY.leaf, a0 = coverPt(L[0], L[1], W, H, IA, SCENE2.focus), a1 = coverPt(L[2], L[3], W, H, IA, SCENE2.focus);
    const inDoor = p >= STORY.walkEnd - .005 && fx > finX - 4;
    T = inDoor ? Math.min(1, T + dt / STORY.enterTime) : Math.max(0, T - dt / (STORY.enterTime * .45));
    const o = ease(rng(STORY.open, T)), z = rng(STORY.zoom, T), r = rng(STORY.reveal, T);
    doorOpen.style.cssText = `left:${a0[0].toFixed(1)}px;top:${a0[1].toFixed(1)}px;width:${(a1[0] - a0[0]).toFixed(1)}px;height:${(a1[1] - a0[1]).toFixed(1)}px;visibility:${T > 0 ? "visible" : "hidden"}`;
    leaf.style.transform = `rotateY(${(o * 84).toFixed(2)}deg)`;
    hole.style.opacity = o > .001 ? 1 : 0;
    const ez = ease(z), dcx = S2X - cam + (a0[0] + a1[0]) / 2, dcy = (a0[1] + a1[1]) / 2;
    const zs = Math.pow(H * 1.25 / Math.max(40, a1[1] - a0[1]), ez);
    world.style.transformOrigin = `${dcx.toFixed(1)}px ${dcy.toFixed(1)}px`;
    world.style.transform = z > 0 ? `translate(${((W / 2 - dcx) * ez).toFixed(1)}px,${((H / 2 - dcy) * ez).toFixed(1)}px) scale(${zs.toFixed(4)})` : "";
    aboutText.style.opacity = Math.max(0, 1 - z * 3).toFixed(2);
    const fl = Math.pow(Math.max(0, (z - .3) / .7), 1.4) * (1 - ease(r));
    flash.style.opacity = fl.toFixed(3);
    if (r > 0) {
      const er = ease(r), w0 = W * .26, h0 = H * .6, w = w0 + (W * 1.6 - w0) * er, hgt = h0 + (H * 1.6 - h0) * er;
      const l = Math.max(0, (W - w) / 2), t = Math.max(0, (H - hgt) / 2 - H * .05 * (1 - er)), bt = Math.max(0, H - t - hgt);
      inside.style.visibility = "visible"; inside.style.opacity = Math.min(1, r * 3).toFixed(3);
      inside.style.clipPath = r < 1 ? `inset(${t.toFixed(1)}px ${l.toFixed(1)}px ${bt.toFixed(1)}px ${l.toFixed(1)}px round ${(w / 2).toFixed(1)}px ${(w / 2).toFixed(1)}px 0 0)` : "none";
      inside.style.transform = `scale(${(1.2 - .2 * er).toFixed(4)})`;
      lamps.forEach(([el, u, v]) => { const q = coverPt(u, v, W, H, IA3); el.style.left = q[0] + "px"; el.style.top = q[1] + "px"; });
    } else { inside.style.visibility = "hidden"; inside.style.opacity = 0; }
    if (r >= .85) inside.classList.add("on"); else if (r < .5) inside.classList.remove("on");
    // 4) melihat ke langit: scene 3 turun, scene 4 (Education) masuk dari atas
    shown = T >= 1 ? shown + dt : 0;
    const goSky = p >= STORY.sky && shown >= STORY.skyWait;
    T4 = goSky ? Math.min(1, T4 + dt / STORY.skyTime) : (p < STORY.sky ? Math.max(0, T4 - dt / (STORY.skyTime * .6)) : T4);
    const e4 = T4 * T4 * (3 - 2 * T4);
    if (T4 > 0) {   // layar meredup → lalu langit biru muncul (pop), tanpa digeser
      const dimIn = Math.min(1, T4 / .45), popK = Math.max(0, (T4 - .5) / .5), ep = 1 - Math.pow(1 - popK, 3);
      seam.style.visibility = T4 < 1 ? "visible" : "hidden";
      seam.style.opacity = (T4 < .5 ? .82 * dimIn * dimIn * (3 - 2 * dimIn) : .82 * (1 - ep)).toFixed(3);
      const sky = T4 >= .5;
      edu.style.visibility = sky ? "visible" : "hidden";
      edu.style.opacity = sky ? Math.min(1, popK * 2.5).toFixed(3) : 0;
      edu.style.transform = sky ? `scale(${(.92 + .08 * ep + .025 * Math.sin(Math.PI * Math.min(1, popK * 1.4))).toFixed(4)})` : "";
      inside.style.transform = "";
      if (T4 >= .75) inside.style.visibility = "hidden";   // baru disembunyikan setelah langit menutup penuh
    } else { edu.style.visibility = "hidden"; seam.style.visibility = "hidden"; }
    // 5) Experience: langit tetap, isi Education naik & memudar, kartu pengalaman naik masuk
    shown4 = T4 >= 1 ? shown4 + dt : 0;
    T5 = p >= STORY.exp && shown4 >= .4 ? Math.min(1, T5 + dt / STORY.expTime) : (p < STORY.exp ? Math.max(0, T5 - dt / (STORY.expTime * .6)) : T5);
    const e5 = T5 * T5 * (3 - 2 * T5);
    eduFx.forEach((el) => { el.style.opacity = T5 > 0 ? Math.max(0, 1 - e5 * 1.6).toFixed(3) : ""; el.style.translate = T5 > 0 ? `0 ${(-70 * e5).toFixed(1)}px` : ""; });
    exp.style.visibility = T5 > 0 ? "visible" : "hidden"; exp.style.opacity = e5.toFixed(3);
    exp.style.setProperty("--rise", ((1 - e5) * 60).toFixed(1) + "px");
    if (T5 >= 1) edu.style.visibility = "hidden";
    // 6) Licenses & Certifications: langit tetap, kartu pengalaman naik & memudar, kartu sertifikat masuk
    shown5 = T5 >= 1 ? shown5 + dt : 0;
    T6 = p >= STORY.cert && shown5 >= .4 ? Math.min(1, T6 + dt / STORY.certTime) : (p < STORY.cert ? Math.max(0, T6 - dt / (STORY.certTime * .6)) : T6);
    const e6 = T6 * T6 * (3 - 2 * T6);
    expWrap.style.opacity = T6 > 0 ? Math.max(0, 1 - e6 * 1.6).toFixed(3) : "";
    expWrap.style.translate = T6 > 0 ? `0 ${(-70 * e6).toFixed(1)}px` : "";
    cert.style.visibility = T6 > 0 ? "visible" : "hidden"; cert.style.opacity = e6.toFixed(3);
    cert.style.setProperty("--rise", ((1 - e6) * 60).toFixed(1) + "px");
    if (T6 >= 1) exp.style.visibility = "hidden";
    // 7) Malam: seperti roda siang-malam. Layar tetap diam; garis batas siang|malam berputar dari poros jauh di bawah layar,
    //    menyapu dari kanan ke kiri, isi kartu memudar.
    shown6 = T6 >= 1 ? shown6 + dt : 0;
    T7 = p >= STORY.night && shown6 >= .4 ? Math.min(1, T7 + dt / STORY.nightTime) : (p < STORY.night ? Math.max(0, T7 - dt / (STORY.nightTime * .6)) : T7);
    const e7 = T7 < .5 ? 4 * T7 * T7 * T7 : 1 - Math.pow(-2 * T7 + 2, 3) / 2;   // pelan–cepat–pelan
    night.style.visibility = T7 > 0 ? "visible" : "hidden";
    night.style.setProperty("--d", (75 - 150 * e7).toFixed(2));       // sudut garis batas (derajat dari atas)
    certWrap.style.opacity = T7 > 0 ? Math.max(0, 1 - e7 * 2.2).toFixed(3) : "";
    if (T7 >= 1) cert.style.visibility = "hidden";
    nightTitle.classList.toggle("show", T7 >= .85 && T8 < .3);
    // 8) Projects: cahaya emas dari terowongan membesar, lalu scene Projects terbuka melingkar dari mulut terowongan
    const inTunnel = !!window.NINE_IN;
    T8 = p >= STORY.proj && T7 >= 1 && inTunnel ? Math.min(1, T8 + dt / STORY.projTime) : (p < STORY.proj || !inTunnel ? Math.max(0, T8 - dt / (STORY.projTime * .6)) : T8);
    const [tx, ty] = coverPt(.83, .62, innerWidth, night.clientHeight || innerHeight, 1344 / 756);
    proj.style.visibility = T8 > 0 ? "visible" : "hidden"; proj.style.opacity = T8 > 0 ? "1" : "0";
    const r8 = Math.max(0, (T8 - .25) / .75), R8 = Math.hypot(innerWidth, innerHeight) * 1.25 + innerHeight * .14;
    proj.style.setProperty("--r", (r8 * r8 * (3 - 2 * r8) * R8).toFixed(1) + "px");
    [proj, projFlash].forEach((el) => { el.style.setProperty("--px", tx.toFixed(0) + "px"); el.style.setProperty("--py", ty.toFixed(0) + "px"); });
    projFlash.style.opacity = (T8 < .35 ? T8 / .35 : Math.max(0, 1 - (T8 - .35) / .6)).toFixed(3);   // cahaya terowongan menyala dulu, lalu Projects terbuka
    // 9) Portal galaksi: muncul tiba-tiba di tengah, berputar 3D mengikuti scroll, lalu masuk ke layar baru
    const psT = Math.max(0, Math.min(1, (p - STORY.portal[0]) / (STORY.portal[1] - STORY.portal[0])));
    psS += Math.sign(psT - psS) * Math.min(Math.abs(psT - psS), dt / 1.6);   // dibatasi kecepatannya: scroll cepat tetap memutar portal utuh (±1.6 dtk)
    const ps = psS;
    PT = p >= STORY.portal[0] && T8 >= 1 ? Math.min(1, PT + dt / .45) : Math.max(0, PT - dt / .3);
    T9 = p >= STORY.portal[1] && PT >= 1 && psS >= .999 ? Math.min(1, T9 + dt / 1.1) : Math.max(0, T9 - dt / .7);
    portal.style.visibility = PT > 0 ? "visible" : "hidden";
    if (PT > 0) {
      spinT += dt;
      const pop = 1;
      const tilt = Math.sin(Math.min(1, ps / .85) * Math.PI) * 58;                              // miring seperti pusaran, lalu kembali menghadap
      const grow = .015 + .985 * (1 - Math.pow(1 - Math.min(1, ps / .55), 2.4));              // mulai dari titik kecil, membesar mengikuti scroll
      const dive = grow * (1 + Math.pow(Math.max(0, (ps - .55) / .45), 2.2) * 9);              // akhirnya membesar memenuhi layar
      const rot = spinT * 14 + ps * 900;
      const cover = T9 >= .35 ? 0 : 1;                                                          // galaksi hilang di balik kilatan putih
      portal.style.setProperty("--pa", Math.min(1, PT * 1.4) * cover);
      const sa = PT * (1 - Math.max(0, Math.min(1, (ps - .06) / .22))) * (.72 + .28 * Math.sin(spinT * 9)) * cover;   // bintang putih berkedip, lalu mekar jadi galaksi
      portalStar.style.opacity = sa.toFixed(3);
      portalStar.style.transform = `translate(-50%,-50%) rotate(${(spinT * 20).toFixed(1)}deg) scale(${(.55 + Math.min(1, ps / .2) * .9 + .12 * Math.sin(spinT * 9)).toFixed(3)})`;
      portalDisc.style.transform = `perspective(1100px) rotateX(${tilt.toFixed(2)}deg) rotate(${rot.toFixed(1)}deg) scale(${(pop * dive).toFixed(3)})`;
      portalBack.style.transform = `perspective(1100px) rotateX(${(tilt * .8).toFixed(2)}deg) rotate(${(-rot * .55).toFixed(1)}deg) scale(${(pop * dive * 1.32).toFixed(3)})`;
    }
    // kartu & latar Projects ikut tersedot dan terpilin ke pusaran
    const sk = Math.max(0, Math.min(1, ps / .62)), sks = sk * sk * (3 - 2 * sk);
    const ox = innerWidth / 2 - projWrap.offsetLeft, oy = (proj.clientHeight || innerHeight) * .52 - projWrap.offsetTop;
    projWrap.style.transformOrigin = `${ox.toFixed(0)}px ${oy.toFixed(0)}px`;
    projWrap.style.transform = sks > 0 ? `rotate(${(sks * 150).toFixed(1)}deg) scale(${(1 - .93 * sks).toFixed(3)})` : "";
    projWrap.style.filter = sks > 0 ? `blur(${(sks * 5).toFixed(1)}px)` : "";
    projWrap.style.opacity = sks > 0 ? (1 - Math.max(0, Math.min(1, (ps - .3) / .32))).toFixed(3) : "";
    projBg.style.transform = sks > 0 ? `scale(${(1 + sks * .4).toFixed(3)}) rotate(${(sks * 22).toFixed(1)}deg)` : "";
    // kilatan putih dari pusat galaksi → layar baru
    portalFlash.style.opacity = (T9 < .35 ? T9 / .35 : Math.max(0, 1 - (T9 - .35) / .65)).toFixed(3);
    portalFlash.style.visibility = T9 > 0 ? "visible" : "hidden";
    scene9.style.visibility = T9 >= .35 ? "visible" : "hidden"; scene9.style.opacity = T9 >= .35 ? "1" : "0";
    window.NINE_WALK = Math.max(0, Math.min(1, (p - STORY.nineWalk[0]) / (STORY.nineWalk[1] - STORY.nineWalk[0])));   // rubah ekor sembilan berjalan ke terowongan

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
      const id = T9 > .5 ? "#contact" : T7 > .5 ? "#projects" : b < .5 ? "#home" : "#about";   // scene 2–6 = About Me, scene 7 (malam) = Projects
      links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === id));
    }
    stopsTick(p, dt);
    requestAnimationFrame(tick);
  }
  // ---------- Titik berhenti tiap scene ----------
  // Scroll terlalu cepat bisa melompati scene (mis. Projects). Saat melewati titik scene sambil turun,
  // scroll ditahan di titik itu sampai scene tampil penuh + STOP_HOLD detik, baru boleh lanjut.
  const STOP_HOLD = .9;
  const STOPS = [
    { at: () => STORY.walkEnd, ready: () => T >= 1 },                                   // About Me / ID card
    { at: () => STORY.sky, ready: () => T4 >= 1 },                                      // Education
    { at: () => STORY.exp, ready: () => T5 >= 1 },                                      // Experience
    { at: () => STORY.cert, ready: () => T6 >= 1 },                                     // Licenses & Certifications
    { at: () => STORY.night, ready: () => T7 >= 1 && !!window.NINE && window.NINE.a >= 1 },   // malam + gumiho muncul
    { at: () => STORY.proj, ready: () => T8 >= 1 },                                     // Featured Projects
  ].map((s) => ({ ...s, passed: false, held: 0 }));
  let stopNow = null, stopInit = false, bypassUntil = 0;
  window.storyBypass = (ms = 2500) => { bypassUntil = performance.now() + ms; stopNow = null; };
  function stopsTick(p, dt) {
    if (!stopInit) { STOPS.forEach((s) => s.passed = p > s.at() + .002); stopInit = true; }
    if (performance.now() < bypassUntil) { STOPS.forEach((s) => s.passed = p > s.at() - .002); return; }
    STOPS.forEach((s) => { if (p < s.at() - .006) { s.passed = false; s.held = 0; } });   // naik lagi → titik aktif lagi
    if (!stopNow) stopNow = STOPS.find((s) => !s.passed && p >= s.at()) || null;
    if (!stopNow) return;
    const y = Math.ceil(track.offsetTop + len() * stopNow.at()) + 2;   // sedikit lewat titik, supaya scene di titik itu pasti terpicu
    if (scrollY > y + 1) scrollTo({ top: y, behavior: "instant" });
    if (p < stopNow.at() - .006) { stopNow = null; return; }     // pengunjung scroll ke atas
    stopNow.held = stopNow.ready() ? stopNow.held + dt : 0;
    if (stopNow.held >= STOP_HOLD) { stopNow.passed = true; stopNow = null; }
  }
  // selama ditahan: roda/sentuh/tombol ke bawah diabaikan (biar tidak bergetar)
  const blockDown = (e) => { if (stopNow && performance.now() >= bypassUntil) e.preventDefault(); };
  addEventListener("wheel", (e) => { if (e.deltaY > 0) blockDown(e); }, { passive: false });
  let ty0 = 0; addEventListener("touchstart", (e) => { ty0 = e.touches[0].clientY; }, { passive: true });
  addEventListener("touchmove", (e) => { if (e.touches[0].clientY < ty0) blockDown(e); }, { passive: false });
  addEventListener("keydown", (e) => { if (["ArrowDown", "PageDown", " ", "End"].includes(e.key) && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) blockDown(e); });
  requestAnimationFrame(tick);
  // tautan ke #home / #about = gulir ke titik cerita yang sesuai
  const goto = (id) => (window.storyBypass(), scrollTo)({ top: track.offsetTop + (id === "#about" ? len() * 0.3728 : 0), behavior: "smooth" }); // About = di balik pintu (scene 3)
  document.querySelectorAll('a[href="#home"],a[href="#about"]').forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); goto(a.getAttribute("href")); }));
  document.querySelectorAll('.menu a[href="#projects"]').forEach((a) => a.addEventListener("click", (e) => { e.preventDefault();
    window.storyBypass(); scrollTo({ top: track.offsetTop + len() * (STORY.night + .02), behavior: "smooth" }); }));   // Projects = scene malam
  document.querySelectorAll('.menu a[href="#contact"]').forEach((a) => a.addEventListener("click", (e) => { e.preventDefault();
    window.storyBypass(); scrollTo({ top: track.offsetTop + len(), behavior: "smooth" }); }));   // Contact = akhir cerita (setelah portal galaksi)
  $("storyBtn").addEventListener("click", (e) => { e.preventDefault(); goto("#about"); });
})();

/* ---------- Toggle pojok bawah ---------- */
// Kiri bawah: petunjuk "Scroll Slowly" (bukan tombol)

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
links.forEach((a) => { const h = a.getAttribute("href"); if (h === "#home" || h === "#about" || h === "#projects" || h === "#contact") return; // diatur oleh CERITA
  const s = document.querySelector(h); if (s) io.observe(s); });


/* ==========================================================
   SCENE 4 — EDUCATION & CERTIFICATION
   Posisi panel, aset & kilauan dihitung dari koordinat gambar assets/bg-edu.jpg (0..1),
   jadi tetap pas di atas latar di ukuran layar apa pun. Isi pop-up "View Details" ada di EDU_DETAILS.
   ========================================================== */
const EDU = {
  img: 1344 / 680,
  panels: { eduPanelL: [.14, .153, .496, .906], eduPanelR: [.519, .153, .884, .582] },   // kiri, atas, kanan, bawah
  burst: [.70, .738],
  sprites: { cap: [.0536, .0471, .1726, .2324], plane: [.311, .0176, .3973, .1471], star1: [.2455, .0765, .2961, .1735],
    star2: [.4851, .0676, .5357, .1706], star3: [.9167, .1618, .9613, .2471], star4: [.0298, .4662, .0759, .5559],
    book: [.7932, .0412, .9077, .2088], notebook: [.1042, .8059, .2039, .9676] },
};
const EDU_DETAILS = {
  itb: { logo: "./assets/logo-itb.png", kicker: "Education", title: "Bachelor of Science (S.Si.), Physics", sub: "Institut Teknologi Bandung (ITB)",
    meta: ["Bandung, Indonesia", "2019 – 2023"],
    photos: [["./assets/itb-campus.jpg", "Institut Teknologi Bandung"], ["./assets/inne-graduation.jpg", "Graduation day at ITB", "70% 20%"]],
    sections: [
      { label: "Activities and Societies", list: ["Head of Production at PPA HIMAFI ITB", "Head of Media and Information", "Member of HIMAFI ITB"] },
      { label: "Field of Expertise", chips: ["Nuclear Physics", "Biophysics"] },
      { label: "Thesis", link: "Analysis of Fluence Distribution in Radiography Room using Monte Carlo Simulation with PHITS",
        cta: "Read on Digilib ITB ↗",
        href: "https://digilib.itb.ac.id/gdl/view_data/analisis-distribusi-fluence-pada-ruang-radiografi-umum-menggunakan-simulasi-monte-carlo-dengan-phits/Inne-Andarini?rows=1&per_page=2" },
    ] },
  uec: { logo: "./assets/logo-uec.png", kicker: "Exchange Program", title: "The University of Electro-Communications", sub: "Sakura Science Exchange Program",
    meta: ["Tokyo, Japan", "Oct 2023"],
    photos: [["./assets/uec-gate.jpg", "The University of Electro-Communications", "50% 40%"],
      ["./assets/uec-group.jpg", "Sakura Science Program FY 2023", "contain"],
      ["./assets/uec-jaea.jpg", "Japan Atomic Energy Agency (CLADS)", "contain"]],
    sections: [{ label: "Program Activities", list: [
      "Participated in informative tours and presentations, including a library tour and a presentation on Fukushima fieldwork. Engaged in guided tours of the museum and research facility center, deepening understanding of scientific endeavors.",
      "Participated in the CLADS Tomioka meeting, fostering discussions on pertinent scientific issues. Explored the Okuma decontamination facility, witnessing practical applications of scientific research."] }] },
  dskola: { logo: "./assets/logo-dskola.png", kicker: "Professional Certification", title: "Data Science Bootcamp", sub: "Digital Skola • Batch 31",
    meta: ["Sep 2023 – Nov 2023", "Excellent Grade"],
    photos: [["./assets/dskola-certificate.jpg", "Certificate of Graduation", "contain"], ["./assets/dskola-report.jpg", "Final Report", "contain"]],
    sections: [
      { text: "Intensive training in machine learning, Python, and data analytics workflows." },
      { label: "Highlights", list: ["Completed the 3-month intensive Data Science training program with Excellent Grade", "Machine learning, Python, and data analytics workflows"] },
      { label: "Documents", docs: [
        { title: "Certificate of Graduation", note: "18 January 2024 • View certificate", url: "./assets/dskola-certificate.jpg", file: "Certificate_DigitalSkola_Inne.jpg" },
        { title: "Final Report", note: "Data Science Batch 31 • View report (PDF)", url: "./assets/Report_DigitalSkola_Inne.pdf", file: "Report_DigitalSkola_Inne.pdf" }] },
    ] },
};
(function eduScene() {
  const sec = $("education"), burst = $("eduBurst"), sprites = [...sec.querySelectorAll(".edu-sprite")];
  // bintang kecil berkelip di langit
  const box = $("eduSparkles");
  for (let i = 0; i < 34; i++) { const el = document.createElement("span"), sz = rand(2, 5); el.className = i % 4 ? "sparkle" : "sparkle star";
    el.style.cssText = `left:${rand(0, 100)}%;top:${rand(4, 96)}%;width:${i % 4 ? sz : sz * 3}px;height:${i % 4 ? sz : sz * 3}px;--d:${rand(2.2, 5)}s;--delay:${-rand(0, 5)}s`; box.appendChild(el); }
  const place = (el, b) => { const W = sec.clientWidth, H = sec.clientHeight, a = coverPt(b[0], b[1], W, H, EDU.img), c = coverPt(b[2], b[3], W, H, EDU.img);
    el.style.left = a[0] + "px"; el.style.top = a[1] + "px"; el.style.width = (c[0] - a[0]) + "px"; el.style.height = (c[1] - a[1]) + "px"; };
  function layout() {
    const W = sec.clientWidth, H = sec.clientHeight;
    // panel: posisi & lebar mengikuti latar, tinggi mengikuti isi (tanpa scrollbar)
    if (innerWidth > 820) Object.entries(EDU.panels).forEach(([id, b]) => {
      const el = $(id); place(el, b); el.style.height = "auto";
      if (W / H < 1.65) {   // layar lebih kotak (mis. 4:3): latar terpotong, panel disusun ulang agar tetap di dalam layar
        const L = id === "eduPanelL"; el.style.left = (L ? W * .04 : W * .53) + "px"; el.style.width = (L ? W * .46 : W * .43) + "px";
        el.style.top = (H * .15) + "px";
      }
    });
    sprites.forEach((el) => place(el, EDU.sprites[el.dataset.k]));
    const q = coverPt(EDU.burst[0], EDU.burst[1], W, H, EDU.img); burst.style.left = q[0] + "px"; burst.style.top = q[1] + "px";
  }
  layout(); addEventListener("resize", layout); new ResizeObserver(layout).observe(sec);

  // pop-up View Details (foto di kiri jika entri punya photos)
  const dlg = $("eduModal"); let slides = [], cur = 0;
  const show = (i) => { if (!slides.length) return; cur = (i + slides.length) % slides.length;
    [...$("eduMFrame").children].forEach((im, k) => im.classList.toggle("on", k === cur));
    [...$("eduMDots").children].forEach((d, k) => d.classList.toggle("on", k === cur));
    $("eduMCount").textContent = `${cur + 1} / ${slides.length}`; $("eduMCap").textContent = slides[cur][1]; };
  $("eduPrev").addEventListener("click", () => show(cur - 1)); $("eduNext").addEventListener("click", () => show(cur + 1));
  // dipakai juga oleh scene Experience
  window.openDetail = (d) => {
    $("eduMLogo").src = d.logo; $("eduMLogo").alt = "Logo " + d.title; $("eduMKicker").textContent = d.kicker;
    $("eduMTitle").textContent = d.title; $("eduMSub").textContent = d.sub;
    $("eduMMeta").innerHTML = ""; d.meta.forEach((m) => { const s = document.createElement("span"); s.textContent = m; $("eduMMeta").appendChild(s); });
    // isi: "sections" (chips / teks / tautan) atau teks + daftar highlights
    const body = $("eduMBody"); body.innerHTML = "";
    const sec4 = (label) => { const w = document.createElement("div"); w.className = "edu-m-sec"; const h = document.createElement("h4"); h.textContent = label; w.appendChild(h); body.appendChild(w); return w; };
    const secs = d.sections || [{ text: d.text }, { label: "Highlights", list: d.list }];
    secs.forEach((x) => {
      const w = x.label ? sec4(x.label) : (() => { const e = document.createElement("div"); e.className = "edu-m-sec"; body.appendChild(e); return e; })();
      if (x.chips) { const c = document.createElement("div"); c.className = "edu-chips";
        x.chips.forEach((t, k) => { const s = document.createElement("span"); s.textContent = t; if (x.max && k >= x.max) s.hidden = true; c.appendChild(s); });
        // terlalu banyak skill: tampilkan beberapa dulu, sisanya muncul saat "+N skills" diklik
        if (x.max && x.chips.length > x.max) { const m = document.createElement("button"); m.type = "button"; m.className = "edu-chip-more";
          m.textContent = `+${x.chips.length - x.max} skills`;
          m.addEventListener("click", () => { c.querySelectorAll("span[hidden]").forEach((s) => s.hidden = false); m.remove(); }); c.appendChild(m); }
        w.appendChild(c); }
      if (x.text) { const p = document.createElement("p"); p.textContent = x.text; w.appendChild(p); }
      if (x.list) { const ul = document.createElement("ul"); x.list.forEach((t) => { const li = document.createElement("li"); li.textContent = t; ul.appendChild(li); }); w.appendChild(ul); }
      if (x.docs) x.docs.forEach((dc) => { const a = document.createElement("button"); a.type = "button"; a.className = "edu-thesis";
        a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h11l5 5v11H4z"/><path d="M15 4v5h5M8 13h8M8 17h5"/></svg><span><b></b><small></small></span>';
        a.querySelector("b").textContent = dc.title; a.querySelector("small").textContent = dc.note;
        a.addEventListener("click", () => openDoc(dc.url, dc.title, dc.file)); w.appendChild(a); });
      if (x.href) { const a = document.createElement("a"); a.className = "edu-thesis"; a.href = x.href; a.target = "_blank"; a.rel = "noopener";
        a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h11l5 5v11H4z"/><path d="M15 4v5h5M8 13h8M8 17h5"/></svg><span><b></b><small></small></span>';
        a.querySelector("b").textContent = x.link; a.querySelector("small").textContent = x.cta || "Open ↗"; w.appendChild(a); }
    });
    slides = d.photos || []; dlg.classList.toggle("has-media", slides.length > 0); dlg.classList.toggle("wide-media", slides.length > 0 && slides.every((x) => x[2] === "contain"));
    $("eduMFrame").querySelectorAll("img").forEach((im) => im.remove()); $("eduMDots").innerHTML = "";
    slides.forEach(([src, cap, pos], k) => { const im = document.createElement("img"); im.src = src; im.alt = cap;
      if (pos === "contain") { im.style.objectFit = "contain"; im.classList.add("fit"); }   // foto lebar: utuh, latar blur
      else if (pos) im.style.objectPosition = pos;
      $("eduMFrame").insertBefore(im, $("eduMCount"));
      const dt = document.createElement("i"); dt.addEventListener("click", () => show(k)); $("eduMDots").appendChild(dt); });
    dlg.classList.toggle("wide-text", !!d.wide && !slides.length); dlg.classList.toggle("plain", !!d.plain); dlg.classList.toggle("deck", !!d.deck);
    show(0); dlg.showModal();
  };
  sec.querySelectorAll(".edu-more").forEach((b) => b.addEventListener("click", () => { const d = EDU_DETAILS[b.dataset.d]; if (d) openDetail(d); }));
  $("eduClose").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });   // klik di luar kotak = tutup
})();


/* ==========================================================
   SCENE 5 — EXPERIENCE
   Kartu per pekerjaan (tanpa kotak luar). Isi kartu & pop-up dari EXPERIENCE di bawah.
   ========================================================== */
const mono = (txt, c1, c2) => "data:image/svg+xml," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="64" height="64" rx="12" fill="url(#g)"/><text x="32" y="41" font-family="Inter,Arial,sans-serif" font-size="22" font-weight="700" fill="#fff" text-anchor="middle">${txt}</text></svg>`);
const EXPERIENCE = [
  { id: "mis", logo: "./assets/logo-linknet.png", role: "Management Information System & Application Analyst", org: "PT Link Net Tbk",
    date: "Oct 2026 – Present", dur: "3 mos", div: "Division: Commercial Sales", tags: ["Contract", "On-site"], now: true,
    summary: "Bridging operational systems (CHC UI), databases, data warehouse (Gold Layer), and Commercial Sales business requirements.",
    detail: { kicker: "Oct 2026 – Present • 3 mos", sub: "PT Link Net Tbk • Division: Commercial Sales", meta: ["Tangerang Regency, Banten, Indonesia", "On-site", "Contract"],
      sections: [
        { text: "Bridging operational systems (CHC UI), databases, data warehouse (Gold Layer), and Commercial Sales business requirements." },
        { label: "Key Responsibilities", list: [
          "End-to-End Data Flow & Quality: Ensuring data accuracy and consistency from CHC UI to the Gold Layer based on business requirements.",
          "Data Logic & Ownership Management: Developing business logic to identify and validate data attributable to SaaS.",
          "Cross-functional Collaboration: Working with CHC, Data Engineers, Data Analysts, and IT to improve data pipelines and business logic.",
          "Sales Performance & Commission Data Enablement: Providing automated and structured datasets for sales commission calculations, performance measurement, and daily monitoring.",
          "Automated Reporting & Data Integration: Integrating AWS data into Excel using Power Pivot to support daily reporting and data analysis for the Sales Performance team.",
          "Business Intelligence & Dashboard Development: Developing Tableau dashboards to provide summarized data and monitor sales performance, supporting data-driven decision-making."] },
        { label: "Skills", chips: ["SQL", "Tableau", "Microsoft Power Query", "Microsoft Excel", "Data Quality", "Data Analysis", "Cross-functional Collaborations"] }] } },
  { id: "da", logo: "./assets/logo-linknet.png", role: "Data Analyst", org: "PT Link Net Tbk",
    date: "Jun 2024 – Sep 2026", dur: "2 yrs 4 mos", div: "Division: Business Analyst & Process Improvement", tags: ["Contract", "On-site"],
    summary: "Developed end-to-end SQL and ETL processes, built data warehouse tables, and created Tableau dashboards to monitor business operations, project progress, and performance insights.",
    detail: { kicker: "Jun 2024 – Sep 2026 • 2 yrs 4 mos", sub: "PT Link Net Tbk • Division: Business Analyst & Process Improvement", meta: ["Tangerang Regency, Banten, Indonesia", "On-site", "Contract"],
      sections: [
        { list: [
          "Develop end-to-end SQL scripts across multiple data sources (SQL Server, AWS Redshift, SharePoint) and build stored procedures to create “gold” layer tables for dashboard consumption.",
          "Perform ETL processes to ensure data accuracy, consistency, and readiness for analytics and reporting.",
          "Collaborate with business users to define requirements and build dashboards aligned with business needs.",
          "Analyze findings, generate insights, and present results through clear data storytelling to stakeholders.",
          "Maintain, enhance, and troubleshoot existing dashboards to ensure ongoing reliability and performance."] },
        { label: "Key Projects", list: [
          "B2S Monitoring Dashboard: Designed the data model to identify relationships across tables, and built a dashboard to visualize the distribution of Homepass across company areas. Also conducted anomaly detection to highlight unusual patterns within the data.",
          "Interval Dashboard: Extracted data from SharePoint into Tableau Prep for ETL, then loaded the transformed output into SQL Server. Created a dashboard to analyze vendor progress from initial stage through Ready for Service (RFS).",
          "Vendor Hot List Dashboard: Retrieved SharePoint data and automated daily snapshots using Python (to capture daily changes and compare progress). Developed a dashboard to track vendor progress from permitting stage until RFS.",
          "Summary Cost Dashboard: Developed end-to-end SQL scripts from two data sources (SAP and internal back-end systems) to generate SQL Server reporting tables. Built the dashboard to show per-project activity volumes and total cost / asset values.",
          "Rebuild & Migration Dashboard: Analyzed remaining Homepass not yet rebuilt and customer accounts still pending migration. Identified priority targets that needed immediate execution."] },
        { label: "Skills", chips: ["Microsoft SQL Server", "Amazon Web Services (AWS)", "Tableau Desktop", "Tableau Prep Builder", "Python (Programming Language)", "Microsoft Excel", "Open Database Connectivity (ODBC)"] }] } },
  { id: "hci", logo: "./assets/logo-homecredit.png", role: "Project-Based Virtual Intern", org: "Home Credit Indonesia",
    date: "May 2024", dur: "1 mo", tags: ["Internship", "Remote"],
    summary: "Developed credit scoring models using LightGBM and Logistic Regression, applying machine learning and statistical analysis to evaluate customer creditworthiness.",
    detail: { kicker: "May 2024 • 1 mo", title: "Project-Based Virtual Intern: Home Credit Indonesia x Rakamin Academy", sub: "Home Credit Indonesia • Internship", meta: ["Remote", "Excellent (80.75)"],
      sections: [
        { text: "Successfully completed an online Data Scientist internship program with an Excellent rating (score: 80.75). Worked on a real-world project titled “Maximizing the Potential of Credit Scoring Data” aimed at improving the accuracy and fairness of credit scoring systems using Machine Learning and statistical modeling." },
        { label: "Highlights", list: [
          "Independently handled end-to-end data analysis processes, including data cleaning, feature engineering, data visualization, and model implementation using Python (LightGBM & Logistic Regression). Analyzed applicant demographics, income, contract types, and family status to uncover factors influencing creditworthiness.",
          "Evaluated model performance using metrics such as AUC, precision, and recall, achieving a Test AUC of 0.723 with the LightGBM model. Presented business insights and model findings to demonstrate how data-driven decisions can enhance lending accuracy and improve customer experience."] },
        { label: "Skills", chips: ["Machine Learning", "Python (Programming Language)", "Data Preprocessing", "Feature Engineering", "Business Acumen"] }] } },
  { id: "asean", logo: "./assets/logo-asean.png", role: "ASEAN Data Science Explorers", org: "ASEAN Foundation",
    date: "Apr 2024", dur: "1 mo", tags: ["Program"],
    summary: "Built interactive applications using SAP Build Apps and developed a COVID-19 analytics dashboard using SAP Analytics Cloud to communicate data-driven insights.",
    detail: { kicker: "Apr 2024 • 1 mo", title: "ASEAN Data Science Explorers Enablement Session 2024 – Student", sub: "ASEAN Foundation x Dampak Sosial Indonesia", meta: ["SAP", "Dampak Sosial Indonesia"],
      sections: [
        { text: "Participated in the ASEAN Data Science Explorers 2024 Enablement Session, a regional training initiative organized by the ASEAN Foundation in collaboration with SAP and Dampak Sosial Indonesia." },
        { label: "Highlights", list: [
          "Developed two innovative applications using SAP Build Apps, a barcode scanner app for food products that allows users to access real-time nutritional information via public APIs, and an IT order management system for streamlining product and service requests.",
          "Utilized SAP Analytics Cloud (SAC) to create an interactive COVID-19 data dashboard, visualizing global and ASEAN case trends from January 2020 to April 2021. Leveraged Smart Discovery features to uncover insights into infection rates, testing patterns, and positivity ratios, enhancing understanding of pandemic dynamics through data storytelling."] },
        { label: "Skills", chips: ["SAP Analytics Cloud", "SAP Build Apps", "SAP"] },
        { label: "Certificate", link: "Sertifikat Inne Andarini Herdianti.pdf", cta: "Open on Google Drive ↗", href: "https://drive.google.com/file/d/1aTETvAepjOIyajGVoYite6oKoiU3-aFU/view" }] } },
  { id: "deep", logo: "./assets/logo-deepublish.png", role: "Data Scientist Intern", org: "Penerbit Deepublish",
    date: "Feb 2024 – Apr 2024", dur: "3 mos", tags: ["Internship", "Remote"],
    summary: "Applied RFM analysis, Customer Lifetime Value forecasting, and churn prediction to uncover customer behavior patterns and support data-driven business strategies.",
    detail: { kicker: "Feb 2024 – Apr 2024 • 3 mos", sub: "Penerbit Deepublish • Internship", meta: ["Sleman Regency, Yogyakarta, Indonesia", "Remote", "Excellent grade"],
      sections: [
        { text: "Completed a six-week intensive internship program with an Excellent grade, recognized for initiative, active participation, and strong analytical performance." },
        { label: "Highlights", list: [
          "Analyzed sales data using the RFM (Recency, Frequency, Monetary) method to segment customers and identify purchasing behavior patterns. Developed predictive models to forecast Customer Lifetime Value (CLV) and detect potential churn risks, helping the business better understand customer retention dynamics.",
          "Designed and built interactive dashboards in Google Data Studio to visualize customer segmentation and sales trends. The insights were presented to stakeholders, explaining key performance findings and business implications from the data, which supported strategic decision-making and customer engagement improvement."] },
        { label: "Skills", chips: ["Data Analysis", "RFM Analysis", "Predictive Modeling", "Google Data Studio", "Customer Segmentation Strategy", "Data Storytelling"] }] } },
];
(function expScene() {
  const grid = $("expGrid");
  EXPERIENCE.forEach((x, i) => {
    const a = document.createElement("article"); a.className = "exp-card" + (x.now ? " now" : ""); a.style.setProperty("--i", i);
    a.innerHTML = `<div class="exp-head"><img class="edu-logo" alt=""><div class="exp-titles"><h3></h3><p class="exp-org"></p></div></div><p class="exp-div" hidden></p>
      <div class="exp-meta"><span class="exp-date"></span><span class="exp-dur"></span></div><p class="exp-sum"></p>
      <div class="exp-foot"><div class="exp-tags"></div><button class="edu-more" type="button">View Details <span aria-hidden="true">→</span></button></div>`;
    a.querySelector("img").src = x.logo; a.querySelector("img").alt = "Logo " + x.org;
    a.querySelector("h3").textContent = x.role; a.querySelector(".exp-org").textContent = x.org;
    a.querySelector(".exp-date").textContent = x.date; a.querySelector(".exp-dur").textContent = x.now ? "Present" : x.dur;
    a.querySelector(".exp-sum").textContent = x.summary;
    if (x.div) { const dv = a.querySelector(".exp-div"); dv.hidden = false; dv.textContent = x.div; }
    x.tags.forEach((t) => { const s = document.createElement("span"); s.textContent = t; a.querySelector(".exp-tags").appendChild(s); });
    a.querySelector(".edu-more").addEventListener("click", () => openDetail({ logo: x.logo, title: x.role, wide: true, ...x.detail }));
    grid.appendChild(a);
  });
  // kartu selalu muat di layar: huruf diperkecil sedikit demi sedikit bila isinya melebihi tinggi layar (tanpa scroll)
  const wrap = document.querySelector(".exp-wrap"), sec = $("experience");
  function fit() {
    if (innerWidth <= 820) { grid.style.fontSize = ""; return; }
    // ukuran huruf sama dengan panel Where I Studied; hanya diperkecil sedikit bila layar terlalu pendek
    const ref = parseFloat(getComputedStyle($("eduPanelL")).fontSize) || 14;
    let f = ref; grid.style.fontSize = f + "px";
    while (wrap.scrollHeight > wrap.clientHeight + 1 && f > 10.5) { f -= .25; grid.style.fontSize = f + "px"; }
  }
  addEventListener("resize", fit); new ResizeObserver(fit).observe(sec); fit();
  const box = $("expSparkles");
  for (let i = 0; i < 30; i++) { const el = document.createElement("span"), sz = rand(2, 5); el.className = i % 4 ? "sparkle" : "sparkle star";
    el.style.cssText = `left:${rand(0, 100)}%;top:${rand(4, 96)}%;width:${i % 4 ? sz : sz * 3}px;height:${i % 4 ? sz : sz * 3}px;--d:${rand(2.2, 5)}s;--delay:${-rand(0, 5)}s`; box.appendChild(el); }
})();

/* ==========================================================
   SCENE 5 — RUBAH MENGGELINDING di belakang kartu Experience.
   Muncul otomatis 1x tiap scene Experience tampil penuh (tanpa perlu kursor).
   Jalurnya mengikuti garis yang digambar: dari kanan atas, meliuk ke kiri bawah, keluar layar kiri.
   ========================================================== */
(function () {
  const el = document.getElementById("expRoll"), sec = document.getElementById("experience");
  if (!el || !sec) return;
  const ROLL = {
    // titik jalur (0..1 dari lebar & tinggi layar)
    path: [[.86, -.18], [.87, .17], [.75, .28], [.53, .35], [.40, .47], [.35, .61], [.27, .73], [.08, .78], [-.2, .72]],
    dur: 5.4,     // detik per gelindingan
    gap: .7,      // jeda antar gelindingan
    times: 1,     // berapa kali
    spin: 1,      // 1 = berputar sesuai jarak tempuh (menggelinding sungguhan)
  };
  const P = ROLL.path, N = P.length - 1;
  const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  function pt(u) {   // Catmull-Rom di sepanjang jalur
    const f = Math.min(N - 1e-6, Math.max(0, u * N)), i = Math.floor(f), t = f - i;
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(N, i + 2)];
    return [cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t)];
  }
  // panjang jalur (px) dihitung ulang tiap ukuran layar berubah, untuk putaran gelinding
  let lens = [], W = 0, H = 0;
  function measure() {
    W = innerWidth; H = innerHeight; lens = [0]; let prev = pt(0), acc = 0;
    for (let k = 1; k <= 200; k++) { const q = pt(k / 200); acc += Math.hypot((q[0] - prev[0]) * W, (q[1] - prev[1]) * H); lens.push(acc); prev = q; }
  }
  addEventListener("resize", measure); measure();
  let state = "idle", t0 = 0;
  function frame(ms) {
    requestAnimationFrame(frame);
    const vis = sec.style.visibility === "visible" && parseFloat(sec.style.opacity || "0") > .98;
    if (!vis) { if (state !== "idle") { state = "idle"; el.style.opacity = 0; } return; }
    if (state === "idle") { state = "run"; t0 = ms; }
    if (state !== "run") return;
    const T = (ms - t0) / 1000, cyc = ROLL.dur + ROLL.gap, k = Math.floor(T / cyc), lt = T - k * cyc;
    if (k >= ROLL.times) { state = "done"; el.style.opacity = 0; return; }
    if (lt > ROLL.dur) { el.style.opacity = 0; return; }
    const s = lt / ROLL.dur;
    const uu = Math.min(1, Math.max(0, s * .25 + (1 - Math.pow(1 - s, 1.6)) * .75));
    const p = pt(uu), size = el.offsetWidth || 200, R = size * .42;
    const dist = lens[Math.round(uu * 200)];
    const ang = -dist / R * ROLL.spin * 57.3;            // ke kiri = berputar berlawanan jarum jam
    const tilt = Math.sin(dist / R) * 28;                 // goyangan ke dalam layar: kesan 3D saat berguling
    const sq = 1 + Math.sin(dist / R * 2) * .06;          // sedikit memipih-memanjang tiap putaran
    el.style.transform = `translate(${(p[0] * W - size / 2).toFixed(1)}px,${(p[1] * H - size / 2).toFixed(1)}px) perspective(700px) rotateY(${tilt.toFixed(1)}deg) rotate(${ang.toFixed(1)}deg) scale(${sq.toFixed(3)},${(2 - sq).toFixed(3)})`;
    el.style.opacity = Math.min(1, s * 8, (1 - s) * 8).toFixed(3);
  }
  requestAnimationFrame(frame);
})();

/* ==========================================================
   SCENE 6 — LICENSES & CERTIFICATIONS
   Kartu dibuat dari CERTS di bawah. Tambah sertifikat baru = tambah satu objek.
   img: gambar sertifikat (assets/certs/<id>.jpg, thumbnail <id>-t.jpg), pdf: dokumen asli (opsional),
   verify: tautan "Show credential" (opsional). Kategori dipakai untuk tab filter.
   ========================================================== */
const CERT_LOGO = { coursera: "./assets/certs/logo-coursera.png", linkedin: "./assets/certs/logo-linkedin.png",
  bnsp: "./assets/certs/logo-bnsp.png", dskola: "./assets/logo-dskola.png" };
const CERT_CATS = ["Data & Analytics", "Business & Project", "Design"];
const CERTS = [
  { id: "ba", title: "Business Analysis & Process Management", issuer: "Coursera", logo: "coursera", date: "Oct 2025", cred: "YVF628YYXSHA", type: "Project Certificate",
    learn: ["Analyze business processes and find solutions to existing business problems", "Define your business processes, their objectives and how they flow within the organizational context", "Evaluate the current business from a process view, break down the problems, and find an applicable business solution."],
    cat: "Business & Project", skills: ["Business Process Modeling", "Business Process", "Computer Literacy", "Business Analysis", "Process Analysis", "Stakeholder Analysis", "Process Modeling", "Process Management"], verify: "https://coursera.org/verify/YVF628YYXSHA" },
  { id: "jira", title: "Get started with Jira", issuer: "Coursera", logo: "coursera", date: "Oct 2025", cred: "7B595J62A19L", type: "Project Certificate",
    learn: ["Create an agile project in Jira", "Set up and manage a Kanban board with epics, tasks and WIP limits", "Manage workflow and roadmap to plan and execute"],
    cat: "Business & Project", skills: ["Issue Tracking", "Agile Software Development", "Project Management Software", "Kanban Principles", "Jira (Software)", "Agile Project Management", "Agile Methodology", "Workflow Management"], verify: "https://coursera.org/verify/7B595J62A19L" },
  { id: "pbi-model", title: "Data Modeling in Power BI", issuer: "Coursera", by: "Microsoft", logo: "coursera", date: "Mar 2024", cred: "BDXPUGJH6NW5", type: "Course Certificate",
    learn: ["How to form a model using a Star Schema.", "How to write calculations DAX to create elements and analysis in Power BI.", "How to optimize performance in a Power BI model."],
    cat: "Data & Analytics", skills: ["Business Metrics", "Data Analysis Expressions (DAX)", "Data Modeling", "Analysis", "Data Analysis", "Star Schema", "Data Visualization", "Performance Tuning", "Model Optimization", "Power BI"], verify: "https://coursera.org/verify/BDXPUGJH6NW5" },
  { id: "pbi-etl", title: "Extract, Transform and Load Data in Power BI", issuer: "Coursera", by: "Microsoft", logo: "coursera", date: "Mar 2024", cred: "LPMWV32BTDQP", type: "Course Certificate",
    learn: ["How to set up a data source and explain and configure storage modes in Power BI.", "How to prepare for data modeling by cleaning and transforming data.", "How to use profiling tools to identify data anomalies.", "How to reference queries and dataflows and use the Advanced Editor to modify code."],
    cat: "Data & Analytics", skills: ["Power BI", "Extract, Transform, Load", "Data Cleansing", "Data Storage", "Data Import/Export", "Data Integrity", "Data Transformation", "Data Analysis"], verify: "https://coursera.org/verify/LPMWV32BTDQP", pdf: "Coursera LPMWV32BTDQP.pdf" },
  { id: "pbi-harness", title: "Harnessing the Power of Data with Power BI", issuer: "Coursera", by: "Microsoft", logo: "coursera", date: "Feb 2024", cred: "QLHY97RBE6TH", type: "Course Certificate",
    learn: ["How to recognize and use the key data analysis components of Microsoft Power BI.", "Understand a Power BI data analyst’s skills, tasks, and tools.", "Describe the different stages in the data analysis process that result in data-driven decisions."],
    cat: "Data & Analytics", skills: ["Data Analysis", "Data-Driven Decision-Making", "Extract, Transform, Load", "Data Cleansing", "Data Transformation", "Power BI", "Business Intelligence", "Data Integrity", "Data Collection"], verify: "https://coursera.org/verify/QLHY97RBE6TH" },
  { id: "excel", title: "Preparing Data for Analysis with Microsoft Excel", issuer: "Coursera", by: "Microsoft", logo: "coursera", date: "Feb 2024", cred: "M5HCNZZ8ZEPR", type: "Course Certificate",
    learn: ["NEW [optional] introduction to Generative AI"],
    cat: "Data & Analytics", skills: ["Data Cleansing", "Data Entry", "Power BI", "Data Manipulation", "Excel Formulas", "Data Analysis", "Spreadsheet Software", "Microsoft Excel", "Data Transformation"], verify: "https://coursera.org/verify/M5HCNZZ8ZEPR" },
  { id: "bnsp", title: "Associate Data Scientist", issuer: "Badan Nasional Sertifikasi Profesi (BNSP)", short: "BNSP", logo: "bnsp", date: "Jan 2024", cred: "TIK 1565 02724 2024", type: "Certificate of Competence",
    cat: "Data & Analytics", skills: ["Data Validation", "Data Cleaning", "Data Modeling", "Data Analysis", "Data Profiling", "Data Collection", "Data Wrangling", "Model Evaluation"], pdf: "BNSP DS Certification - Inne Andarini.pdf", tall: true },
  { id: "linkedin-pbi", title: "Power BI: Dashboards for Beginners", issuer: "LinkedIn Learning", logo: "linkedin", date: "Jan 2024",
    cred: "bdb9d7035d8a106f33591bb1772b7d6572ca462adf37719609674054b4f74e62", type: "Course Completion", cat: "Data & Analytics", skills: ["Dashboards", "Microsoft Power BI"] },
  { id: "dskola", title: "Data Science", issuer: "Digital Skola", logo: "dskola", date: "Jan 2024", cred: "669/BC/GRD/DS31/I/2024", type: "Bootcamp • Certificate of Graduation",
    cat: "Data & Analytics", skills: ["Google Data Studio", "PostgreSQL", "Thinking Skills", "Data Visualization", "Python (Programming Language)", "Data Storytelling", "Data Analysis"],
    docs: [{ url: "./assets/Report_DigitalSkola_Inne.pdf", title: "Final Report - Inne Andarini Herdianti", note: "PDF • open report", file: "Final Report - Inne Andarini Herdianti.pdf" }] },
  { id: "gd-fund", title: "Fundamentals of Graphic Design", issuer: "Coursera", by: "California Institute of the Arts", logo: "coursera", date: "Dec 2021", cred: "UBXKBCRDDYJT", type: "Course Certificate",
    learn: ["Master the fundamentals of color theory by implementing visual rhythm and repeating patterns within professional design projects.", "Apply principles of composition and visual hierarchy using scale, weight, direction, texture, and spatial awareness.", "Develop professional typography skills through precise text typesetting and creative experimentation with letterforms.", "Practice advanced imagemaking by creating a series of original visuals using diverse analog and digital design techniques."],
    cat: "Design", skills: ["Image Analysis", "Design Strategies", "Graphic Design", "Color Theory", "Visual Design", "Design Reviews", "Design Elements And Principles", "Creativity", "Graphic and Visual Design Software", "Design", "Creative Thinking", "Conceptual Design"], verify: "https://coursera.org/verify/UBXKBCRDDYJT", pdf: "Coursera UBXKBCRDDYJT.pdf" },
  { id: "gd", title: "Graphic Design", issuer: "Coursera", by: "University of Colorado Boulder", logo: "coursera", date: "Sep 2021", cred: "LLWFWU8FYLBE", type: "Course Certificate",
    learn: ["Apply inspired design ideas to your own work."],
    cat: "Design", skills: ["Design Software", "Design", "Design Strategies", "Graphic and Visual Design Software", "Graphics Software", "Typography", "Color Theory", "Adobe Photoshop", "Graphic Design", "Design Reviews", "Graphic and Visual Design", "Layout Design"], verify: "https://coursera.org/verify/LLWFWU8FYLBE", pdf: "Coursera LLWFWU8FYLBE.pdf" },
];
(function certScene() {
  const sec = $("certs"); if (!sec) return;
  const track = $("certTrack"), tabs = $("certTabs"), search = $("certSearch"), empty = $("certEmpty");
  const wrap = sec.querySelector(".cert-wrap"), rail = sec.querySelector(".cert-rail");
  const img = (c, t) => `./assets/certs/${c.id}${t ? "-t" : ""}.jpg`;
  const logoOf = (c) => CERT_LOGO[c.logo];
  $("certTotal").textContent = CERTS.length + " Total";
  let cat = "All", q = "";

  function detail(c) {
    const secs = [];
    if (c.learn) secs.push({ label: "What I Learned", list: c.learn });
    if (c.skills && c.skills.length) secs.push({ label: "Skills", chips: c.skills.concat(c.more ? [`+${c.more} skills`] : []), max: 3 });
    if (c.cred) secs.push({ label: "Credential ID", text: c.cred });
    const docs = [];
    if (c.pdf) docs.push({ url: `./assets/certs/${c.id}.pdf`, title: c.pdf.replace(/\.pdf$/i, ""), note: "PDF • open certificate", file: c.pdf });
    if (c.docs) docs.push(...c.docs);
    if (docs.length) secs.push({ label: "Documents", docs });
    if (c.verify) secs.push({ label: "Verification", link: "Show credential", href: c.verify, cta: c.verify.replace("https://", "") + " ↗" });
    if (c.noImg) secs.push({ text: "Certificate image will be added soon." });
    openDetail({ plain: true, logo: logoOf(c), title: c.title, kicker: c.date ? "Issued " + c.date : c.cat, wide: true,
      sub: [c.issuer, c.by && "offered by " + c.by].filter(Boolean).join(" • ") || c.cat,
      meta: [c.cat, c.type].filter(Boolean),
      photos: c.noImg ? [] : [[img(c), c.title, "contain"]], sections: secs });
  }

  function card(c, i) {
    const b = document.createElement("button"); b.type = "button"; b.className = "cert-card"; b.style.setProperty("--i", i);
    b.innerHTML = `<div class="cert-thumb${c.noImg ? " ph" : ""}">${c.noImg ? "" : `<img loading="lazy" alt="">`}<span class="cert-cat"></span></div>
      <div class="cert-body"><h3></h3><div class="cert-iss"><span></span></div><div class="cert-chips"></div><span class="edu-more cert-more">View Details <span aria-hidden="true">→</span></span></div>`;
    if (!c.noImg) b.querySelector(".cert-thumb img").src = img(c, true);
    b.querySelector(".cert-cat").textContent = c.cat;
    b.querySelector("h3").textContent = c.title; b.querySelector("h3").title = c.title;
    b.querySelector(".cert-iss span").textContent = [c.short || c.issuer, c.date].filter(Boolean).join(" • ");
    const chips = b.querySelector(".cert-chips");
    const sk = c.skills || [], extra = Math.max(0, sk.length - 3) + (c.more || 0);
    sk.slice(0, 3).forEach((t) => { const s = document.createElement("span"); s.textContent = t; chips.appendChild(s); });
    if (extra) { const s = document.createElement("span"); s.textContent = `+${extra}`; chips.appendChild(s); }
    b.addEventListener("click", () => detail(c));
    return b;
  }

  function render() {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = CERTS.filter((c) => (cat === "All" || c.cat === cat) &&
      words.every((w) => [c.title, c.issuer, c.by, c.cat, c.cred, ...(c.skills || [])].join(" ").toLowerCase().includes(w)));
    track.innerHTML = ""; list.forEach((c, i) => track.appendChild(card(c, i)));
    empty.hidden = list.length > 0; track.scrollLeft = 0; fit(); arrows();
  }

  // tab kategori + jumlahnya
  ["All", ...CERT_CATS].forEach((name) => {
    const n = name === "All" ? CERTS.length : CERTS.filter((c) => c.cat === name).length; if (!n) return;
    const t = document.createElement("button"); t.type = "button"; t.setAttribute("role", "tab");
    t.innerHTML = `<span></span><i>(${n})</i>`; t.querySelector("span").textContent = name;
    t.setAttribute("aria-selected", name === cat);
    t.addEventListener("click", () => { cat = name; tabs.querySelectorAll("button").forEach((x) => x.setAttribute("aria-selected", x === t)); render(); });
    tabs.appendChild(t);
  });
  search.addEventListener("input", () => { q = search.value; render(); });
  search.addEventListener("keydown", (e) => e.stopPropagation());

  // geser kartu dengan panah
  const step = () => (track.firstElementChild ? track.firstElementChild.offsetWidth + 16 : 300);
  $("certPrev").addEventListener("click", () => track.scrollBy({ left: -step() * 2 }));
  $("certNext").addEventListener("click", () => track.scrollBy({ left: step() * 2 }));
  function arrows() {
    const max = track.scrollWidth - track.clientWidth - 2;
    $("certPrev").disabled = track.scrollLeft <= 2; $("certNext").disabled = track.scrollLeft >= max;
  }
  track.addEventListener("scroll", arrows, { passive: true });

  // ukuran kartu: muat di tinggi layar (tanpa scroll ke bawah), kira-kira 4 kartu terlihat di layar lebar
  function fit() {
    if (innerWidth <= 820) { sec.style.removeProperty("--cw"); return; }
    const avail = rail.clientHeight - 24, wide = rail.clientWidth;
    const byWidth = (wide - 3 * 18) / 3.5, byHeight = (avail - 190) * 1.45;
    const cw = Math.max(200, Math.min(byWidth, byHeight, 360));
    sec.style.setProperty("--cw", cw + "px");
    sec.style.setProperty("--cf", Math.max(12, Math.min(15, cw / 22)) + "px");
    arrows();
  }
  addEventListener("resize", fit); new ResizeObserver(fit).observe(sec);
  render();

  const box = $("certSparkles");
  for (let i = 0; i < 24; i++) { const el = document.createElement("span"), sz = rand(2, 5); el.className = i % 4 ? "sparkle" : "sparkle star";
    el.style.cssText = `left:${rand(0, 100)}%;top:${rand(4, 96)}%;width:${i % 4 ? sz : sz * 3}px;height:${i % 4 ? sz : sz * 3}px;--d:${rand(2.2, 5)}s;--delay:${-rand(0, 5)}s`; box.appendChild(el); }
})();

/* ==========================================================
   SCENE 8 — PROJECTS
   Muncul dari terowongan setelah rubah ekor sembilan masuk (STORY.proj).
   Isi dari portofolio PDF user (assets/projects/<id>-N.jpg = halaman slide, <id>-t.jpg = gambar kartu).
   ========================================================== */
const PROJ_CATS = ["Machine Learning", "Dashboard & BI", "App Development"];
// method: langkah Methodology seperti di slide (t = judul langkah, d = poin). results: blok Results (h = judul, img = gambar hasil, text/list).
const PROJECTS = [
  { id: "income", no: "01", cat: "Machine Learning", title: "Income Category Prediction",
    summary: "Building a predictive model capable of predicting the income categories of potential customers to optimize the pricing strategy of the company's products.",
    tools: ["Python", "Jupyter", "XGBoost", "Streamlit"],
    background: "The company is currently facing difficulties in determining the appropriate pricing. Therefore, an analysis is conducted regarding the income of potential consumers by grouping them into two different categories. This is used to optimize the pricing strategy of the company's products.",
    goals: ["Building a predictive model capable of predicting the income categories of potential customers.", "Identifying patterns between the characteristics of potential customers and their income categories.", "Understanding the influence of various variables on potential customers."],
    method: [
      { t: "Business Problems", d: ["Customer Analysis: Understanding customer demographics"] },
      { t: "Data Understanding", d: ["Dataset information", "Columns Explanation", "Describe Dataset such as Numerical data and categorical data."] },
      { t: "EDA & Data Processing", d: ["Data Preparation: Handling duplicates and Missing values.", "Data Cleaning", "Data Visualization", "Data Encoding (Label encoding and one hot encoding).", "Splitting Dataset into 2 variable (target and predictors).", "Feature Scaling"] },
      { t: "Data Modelling", d: ["Model selection uses the K-fold Cross Validation method with a split 5 times.", "Evaluation model with hyperparameter tuning"] },
      { t: "Model Deployment", d: ["Deploy our machine learning model using the Streamlit framework and create interactive web applications that provide valuable insights and predictions to users."] }],
    results: [
      { img: ["income-r1"], list: ["After evaluating several algorithmic models, we identified the best model for predicting the income levels of potential customers as XGBoost, with an ROC/AUC score of 0.75 and a mean ROC/AUC score of 0.88."] },
      { img: ["income-r2"], list: ["Additionally, we discovered patterns between the characteristics of potential customers and their income categories. For instance, individuals with the marital status of \"Never-married,\" the relationship status of \"Not-in-family,\" and occupation in \"Other-service\" tended to have incomes <=50K.", "Variables such as marital status \"Never-married,\" relationship status \"Not-in-family,\" and occupation \"Other-service\" significantly influenced income prediction."] }],
    links: [["Streamlit", "https://finalprojectincomef4.streamlit.app/", "You can try to input your data in the Streamlit web framework!"], ["Python Code", "https://colab.research.google.com/drive/1CejzTpMVs0mhh2x83sBZ6antmBnxgw8z?usp=sharing"], ["Data Source", "https://www.kaggle.com/datasets/tawfikelmetwally/census-income-dataset"], ["More detail", "https://www.linkedin.com/posts/inneandarini_final-project-data-science-income-category-activity-7161003566529224704-aU3a?utm_source=share&utm_medium=member_desktop"]] },
  { id: "airline", no: "02", cat: "Dashboard & BI", title: "Airline Passenger Satisfaction Dashboard Using Power BI",
    summary: "Analyzing airline passenger satisfaction from 2021 to 2022 to identify areas that need improvement within the aviation industry.",
    tools: ["Power BI", "Power Query", "DAX", "Data Modeling"],
    background: "From 2021 to 2022, data collection was conducted to analyze airline passenger satisfaction, aiming to enhance and maintain satisfaction levels among airplane passengers. This was done to gain deeper insights into the dynamics of passenger experiences and to identify areas that need improvement within the aviation industry.",
    goals: ["Analyzing airplane passenger responses from 2021 to 2022 based on customer type, class, and the percentage of grand total response count.", "Measuring the level of airplane passenger satisfaction from 2021 to 2022 based on passengers' age, while assessing the increase or decrease in the Net Promoter Score (NPS) from the previous year to the following year for each age group.", "Analyzing the Year-over-Year Score Change based on experience category and experience attributes, the percentage of grand total count of ID by experience category, the average journey score by year and experience category, and the average of departure delay and passenger score."],
    method: [
      { t: "Raw Data", d: ["Raw data is extracted and then transformed using the Power Query Editor."] },
      { t: "ETL", d: ["Once the transformation process is completed, the modified data is loaded into the Power BI data model."] },
      { t: "Data Modelling", d: ["The airplane passenger satisfaction data table has been edited to establish a relationship with the date table, with a cardinality of \"many to one (*:1)\"."] },
      { t: "Visualization", d: ["Adding business logic with DAX into reports and visualizations. The visualization is divided into 3 sections: passenger overview, net promoter score, and satisfaction score."] },
      { t: "Report", d: [] }],
    results: [
      { h: "Passenger Overview", img: ["airline-r1"], text: "Indicates that the total number of passenger responses increased from 2021 to 2022 by 772 responses. Most of the responses are from returning passengers compared to first-time flight passengers, with business and economy classes being the most common. Age groups in their 20s, 30s, and 40s significantly contribute to the total passenger responses, while age groups 70+, 60s, and <20s have lower contributions. This suggests that further focus may be needed to understand the preferences and needs of these underrepresented age groups, as well as to adjust service strategies or product offerings to enhance their participation and satisfaction." },
      { h: "Passenger Net Promoter Score", img: ["airline-r2"], text: "The Net Promoter Score (NPS) data from passengers, filtered by age, indicates a significant increase from 2021 to 2022, rising from 1 to 47. Passengers in their 40s and 50s recorded the highest NPS, around 50 in 2022. The Year-over-Year (YOY) changes in NPS are quite stable at around 50, with age as the variable on the x-axis. This means that there are no major fluctuations in customer satisfaction improvement from one year to the next across different age groups." },
      { h: "Passenger Satisfaction Score", img: ["airline-r3"], list: ["The average percentage of Year-over-Year Score Change by Experience category and experience attributes is approximately 11.56%. Among the 14 experience attributes, 4 of them exceed this average growth percentage.", "The Grand Total Count of ID by Experience Category chart indicates the dominance of passenger scores between 6 to 10. This suggests that the majority of passengers provide favorable ratings for various experience attributes.", "The Line Chart Average Journey Score by Year and Experience Category depicts an increase in the average journey scores from 2021 to 2022 across various experience categories.", "Meanwhile, the Scatter Chart with Average of Departure Delay and Average of Passenger Score reveals a decrease in the relationship between average departure delay and passenger score averages."] }] },
  { id: "credit", no: "03", cat: "Machine Learning", title: "Maximizing the Potential of Credit Scoring Data",
    summary: "Analyzing applicant demographics and enhancing credit scoring models using Logistic Regression and LightGBM for Home Credit.",
    tools: ["Python", "Jupyter", "LightGBM", "Logistic Regression"],
    background: "Home Credit aims to optimize the accuracy and fairness of their credit scoring system using advanced statistical and Machine Learning methods. The goal is to ensure that creditworthy customers are not rejected and to provide loans with appropriate terms that encourage successful repayment.",
    goals: ["To maximize the potential of credit scoring data by analyzing applicant demographics and enhancing predictive models using Logistic Regression and LightGBM."],
    method: [{ t: "Remove Duplicates", d: [] }, { t: "Handling Missing Values", d: [] }, { t: "Correct data inconsistencies", d: [] }, { t: "Handle outliers", d: [] }],
    methodImg: ["credit-m1"],
    results: [
      { h: "Income Source of Applicants", img: ["credit-r1"], list: ["Most applicants have income from employment (working) or commercial associate, indicating strong economic activity.", "A significant proportion of retirees suggests that many retirees are still applying.", "The lower numbers of civil servants and students may indicate that these groups are less active in seeking loans."] },
      { h: "Before Hyperparameter Tuning", img: ["credit-r2"], list: ["Logistic Regression: Offers consistent performance with an AUC of 0.71 but has lower precision, indicating it might be better for initial insight and interpretability.", "LightGBM: Provides better overall performance with an AUC of 0.75 and higher recall, making it more suitable for practical deployment, especially after hyperparameter tuning."] },
      { h: "After Hyperparameter Tuning", img: ["credit-r3"] }],
    links: [["Full Version", "https://github.com/inneandarinii/pbi_ds"], ["More detail", "https://www.linkedin.com/posts/inneandarini_final-project-home-credit-indonesia-x-rakamin-activity-7204444939227734016-5MAo?utm_source=share&utm_medium=member_desktop"]] },
  { id: "sales", no: "04", cat: "Dashboard & BI", title: "Monitoring Sales Performances Analyst",
    summary: "An interactive Excel dashboard for sales performance analysis to give stakeholders comprehensive insights into sales activities.",
    tools: ["Microsoft Excel", "Power Query", "Power Pivot", "Pivot Table"],
    background: "In today's competitive business environment, a deep understanding of sales performance is crucial for any company. An effective dashboard for analyzing sales performance is a valuable tool for analysts to monitor and evaluate various aspects of a company's sales activities. This dashboard helps visualize complex data, allowing users to quickly identify trends, patterns, and business opportunities that may otherwise be overlooked.",
    goals: ["Develop an interactive dashboard for sales performance analysis to provide stakeholders with comprehensive insights into sales activities.", "Enable users to monitor and evaluate key sales metrics, including total quantity, total COGS, total revenue, total profit, % profit margin, and transactions.", "Implement filters to allow users to segment data by month and country for more granular analysis."],
    method: [
      { t: "Data Collection & Preparation", d: ["Gather raw sales data, including fields such as Date, Product, Quantity Sold, Cost of Goods Sold (COGS), Revenue, Profit, Profit Margin, Transactions, Country, and Month.", "Clean the dataset by handling missing values, removing duplicates, and standardizing formats."] },
      { t: "Data Structuring & Pivot Table Creation", d: ["Organize data into a structured Excel table to facilitate analysis.", "Create Pivot Tables to aggregate key sales metrics: Total Quantity, Total COGS, etc.", "Apply slicers and filters (by Month and Country) to enable dynamic analysis."] },
      { t: "Dashboard Development", d: ["Use Pivot Charts to visualize sales performance trends.", "Arrange charts and tables in an interactive Excel dashboard layout for easy navigation."] },
      { t: "Interactivity & Usability Enhancements", d: ["Utilize Excel Slicers & Timeline Filters to allow users to filter data dynamically by Month and Country.", "Implement Conditional Formatting to highlight high/low profit margins, top/bottom-performing products, and sales growth/decline."] }],
    results: [{ h: "Time Analysis Dashboard", img: ["sales-r1"] }, { h: "Detail Dashboard", img: ["sales-r2"] }] },
  { id: "superstore", no: "05", cat: "Dashboard & BI", title: "Optimizing Superstore Sales Strategies",
    summary: "An in-depth analysis to identify key areas for improvement and develop effective strategies to enhance Superstore's performance and profitability.",
    tools: ["PostgreSQL", "Looker Studio", "EDA", "Data Visualization"],
    background: "Superstore is facing significant challenges in enhancing its performance and profitability. To address these challenges, an in-depth analysis is required to identify key areas for improvement and develop effective strategies for optimization.",
    goals: ["Which product categories contribute the most to sales and profit?", "Is optimization of discount strategies necessary to increase profit?", "What is the optimal strategy for distributing stock to prevent inventory shortages?", "How can Superstore identify product returns that may affect profitability? And what steps can be taken to prevent them?"],
    method: [
      { t: "Business Problems", d: ["Customer Analysis: Understanding customer demographics"] },
      { t: "Data Understanding", d: ["Dataset information", "Columns Explanation", "Describe Dataset such as Numerical data and categorical data."] },
      { t: "EDA & Data Processing", d: ["Data Preparation: Handling duplicates and Missing values.", "Data Cleaning", "Data Visualization", "Data Encoding (Label encoding and one hot encoding).", "Splitting Dataset into 2 variable (target and predictors).", "Feature Scaling"] },
      { t: "Data Modelling", d: ["Model selection uses the K-fold Cross Validation method with a split 5 times.", "Evaluation model with hyperparameter tuning"] },
      { t: "Model Deployment", d: ["Deploy our machine learning model using the Streamlit framework and create interactive web applications that provide valuable insights and predictions to users."] }],
    results: [{ h: "Dashboard", img: ["superstore-r1"], list: ["The product categories that contribute the most to sales and profit are Technology and Office Supplies.", "Discount strategies need to be optimized to increase profit by controlling the discount policies. Product discounts are expected to remain within the range of 0% to 20%. This is done to enhance profitability and prevent negative profit.", "The strategy for distributing product stock involves analyzing the quantity of products sold per category, analyzing total sales and profit per region, and reviewing monthly sales and profit trends.", "Conducting an annual product return analysis by evaluating and reassessing product quality to minimize losses and improve operational efficiency."] }] },
  { id: "barcode", no: "06", cat: "App Development", title: "Building a Barcode Scanner Application for Food Product Using Smartphone",
    summary: "A smartphone app that scans food barcodes and shows nutrient levels and nutrition facts, helping consumers make healthier food choices.",
    tools: ["SAP Build Apps", "Open Food Facts API", "Barcode Scanning", "Android & iOS"],
    background: "Building a barcode scanner application for food products using smartphones has become a relevant and significant initiative. This application is designed to provide users with easy and fast access to product information, such as nutrient level and Nutrition facts.",
    goals: ["Utilize barcode scanning technology integrated with smartphone cameras and access food product information databases to develop an application that serves as a useful tool for consumers seeking to make healthier food choices."],
    method: [
      { t: "Develop an application using SAP Build APPS.", d: ["Set up a project in SAP Build Apps to create a user-friendly barcode scanner application.", "Design the UI layout for easy navigation and product information display."] },
      { t: "Configuring Camera for Barcode Scanning", d: ["Enable camera access within the application to scan barcodes.", "Integrate barcode recognition technology to identify food products."] },
      { t: "Connecting to a Public API", d: ["Link the application to a Public API (e.g., Open Food Facts) to fetch product details.", "Ensure secure and efficient API calls to retrieve nutritional information."] },
      { t: "Data Retrieval and Display", d: ["Extract relevant product details like nutrient levels and ingredients from the API response.", "Present the data clearly in the app, with easy-to-read formatting and visual indicators."] },
      { t: "Testing and Deployment", d: ["Conduct functional testing to ensure accurate scanning and data retrieval.", "Deploy the app for Android and iOS, making it accessible to users for informed food choices."] }],
    results: [
      { img: ["barcode-r0"], text: "An example of a barcode product used for testing scanning. After scanning the barcode product, information about the product name, nutrient level, and nutrition facts will appear." },
      { img: ["barcode-r1"], text: "For Ocean Spray Whole Berry Cranberry Sauce, the nutritional levels indicate that:", list: ["Fat: low", "Saturated fat: low", "Sugars: high", "Nutrition facts: Energy (kcal) = 157, Protein per 100g: 0, Carbohydrates per 100g: 40, Sugars per 100g: 31.43"],
        note: "This signifies that Ocean Spray Whole Berry Cranberry Sauce is high in sugars and carbohydrates, while low in fat and saturated fat. With only 0 grams of protein per 100 grams, this product does not significantly contribute to protein intake. With 157 calories per serving, it can be considered a relatively high-calorie source, especially if consumed in large quantities." }] },
  { id: "itorder", no: "07", cat: "App Development", title: "Creating an IT Order Application",
    summary: "A simple IT order application that lets users browse IT products, view details, and place orders directly through the app.",
    tools: ["SAP Build Apps", "Front-end", "Back-end", "Web App"],
    background: "Creating a simple IT order application simplifies the process of ordering IT products and services. Users can browse through available items, view details, and place orders directly through the app.",
    goals: ["Enable users to input order information, including selected products, customer names, and quantities of purchase."],
    method: [{ t: "Creating the front-end (Web App) Project", d: [], img: "itorder-m1" }, { t: "Creating the back-end (Web App) Project", d: [], img: "itorder-m2" }],
    results: [{ img: ["itorder-r1", "itorder-r2"], list: ["On the Homepage, there is a product list available for users to browse through various products.", "On the Product Detail page, users can obtain more detailed information about the selected product, such as the product name and product ID.", "With the \"Create Order\" feature, users can quickly create a new order by clicking the button displayed on the Product Detail page."] }] },
  { id: "covid", no: "08", cat: "Dashboard & BI", title: "Exploring COVID-19 Data and Making Interactive Dashboard",
    summary: "An SAP Analytics Cloud dashboard for countries with the highest COVID-19 cases (Jan 2020 – Apr 2021), globally and in ASEAN, with Smart Discovery insights.",
    tools: ["SAP Analytics Cloud", "Smart Discovery", "Data Modeling", "Dashboard"],
    background: "Creating a dashboard for countries with the highest COVID-19 cases from January 1, 2020, to April 23, 2021, both globally and in the ASEAN region, serves a crucial purpose in monitoring and addressing this pandemic using SAP Analytics Cloud.",
    goals: ["Creating a dashboard for countries with the highest COVID-19 cases from January 1, 2020, to April 23, 2021 on a global and ASEAN scale.", "Utilizing smart discovery features and incorporating it into a new page to assist in gaining better insights and understanding."],
    method: [
      { t: "Creating the First Model and Story", d: ["Import COVID-19 case data from January 1, 2020, to April 23, 2021 into SAP Analytics Cloud.", "Build the initial data model, ensuring proper structuring for global and ASEAN-level analysis."] },
      { t: "Drilling Down to ASEAN Data", d: ["Filter and segment the dataset to focus on ASEAN countries.", "Establish hierarchical data relationships to enable drill-down analysis from global to regional insights."] },
      { t: "Visualizing", d: ["Use appropriate charts, graphs, and maps to represent COVID-19 trends effectively."] },
      { t: "Using Smart Discovery for Deeper Insights", d: ["Utilize SAP Smart Discovery to detect trends, anomalies, and key influencers in COVID-19 data.", "Integrate insights into a dedicated page for enhanced decision-making support."] },
      { t: "Deployment", d: ["Validate the accuracy of data and visualizations.", "Share the dashboard with stakeholders for monitoring and policy decision-making."] }],
    results: [
      { h: "Dashboard for countries with the highest COVID-19 cases on a global scale.", img: ["covid-r1"], list: ["The data on new_cases per location indicates that the top five countries with the highest number of cases globally are the United States, India, Brazil, France, and Russia.", "The data on new_tests per location reveals that the top five countries with the highest number of tests conducted are the United States, India, United Kingdom, Russia, and France.", "The Positivity Rate (the ratio of positive cases to total tests conducted) for the given period stands at 9.19%.", "On March 1, 2021, the total number of COVID-19 tests conducted globally reached 5,362,186."] },
      { h: "Dashboard for countries with the highest COVID-19 cases on a ASEAN scale.", img: ["covid-r2"], list: ["The data on new_cases per location indicates that the top five locations with the highest number of cases in the ASEAN region are Indonesia, Philippines, Malaysia, Myanmar, and Singapore.", "The data on new_tests per location reveals that the top five locations with the highest number of tests conducted in the ASEAN region are Philippines, Malaysia, Indonesia, Thailand, and Myanmar.", "The Positivity Rate for the given period in the ASEAN region stands at 10.11%. This reflects the percentage of positive COVID-19 cases out of the total tests conducted.", "On July 1, 2021, the total number of COVID-19 tests conducted in the ASEAN region reached 174,374 tests."] },
      { h: "Using smart discovery for gaining better insights and understanding", img: ["covid-r3", "covid-r5", "covid-r4"], text: "New_cases in world: The total so far for Q2 2021 is 16,742,717. The total for Q1 2021 was 45,338,095, a decrease of 7% (3,386,547) compared to Q4 2020 (48,724,642)." }] },
];
(function projScene() {
  const sec = $("projects"); if (!sec) return;
  const track = $("projTrack"), tabs = $("projTabs"), search = $("projSearch"), empty = $("projEmpty");
  const rail = sec.querySelector(".cert-rail");
  $("projTotal").textContent = PROJECTS.length + " Total";
  let cat = "All", q = "";
  const icon = (c) => mono(c.cat === "Machine Learning" ? "ML" : c.cat === "App Development" ? "App" : "BI", "#6a4bc4", "#f0b85a");

  // pop-up: dibangun ulang seperti slide portofolio (Background | Objectives, alur Methodology, Results + gambar hasil, Link)
  const dlg = $("projModal"), body = $("pmBody");
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const ul = (items) => { const u = el("ul"); items.forEach((t) => u.appendChild(el("li", "", t))); return u; };
  const pic = (name, alt) => { const b = el("button", "pm-fig"); b.type = "button"; b.title = "Click to zoom";
    const im = el("img"); im.src = `./assets/projects/${name}.jpg`; im.alt = alt; im.loading = "lazy"; b.appendChild(im);
    b.addEventListener("click", () => openDoc(im.src, alt)); return b; };
  function detail(c) {
    body.innerHTML = "";
    const hero = el("header", "pm-hero"); const hi = el("img"); hi.src = `./assets/projects/${c.id}-hero.jpg`; hi.alt = ""; hero.appendChild(hi);
    const ht = el("div", "pm-hero-txt"); ht.appendChild(el("span", "pm-no", "Project " + c.no));
    const h2 = el("h2", "", c.title); h2.id = "pmTitle"; ht.appendChild(h2); ht.appendChild(el("p", "pm-cat", c.cat));
    const tl = el("div", "pm-tools"); c.tools.forEach((t) => tl.appendChild(el("span", "", t))); ht.appendChild(tl);
    hero.appendChild(ht); body.appendChild(hero);
    const two = el("div", "pm-two");
    const bg = el("section", "pm-card"); bg.appendChild(el("h3", "", "Background")); bg.appendChild(el("p", "", c.background)); two.appendChild(bg);
    const ob = el("section", "pm-card"); ob.appendChild(el("h3", "", "Project Objectives")); ob.appendChild(ul(c.goals)); two.appendChild(ob);
    body.appendChild(two);
    const me = el("section", "pm-card pm-method"); me.appendChild(el("h3", "", "Methodology"));
    const steps = el("ol", "pm-steps"); steps.style.setProperty("--n", c.method.length);
    c.method.forEach((m, k) => { const li = el("li", "pm-step" + (m.d.length ? "" : " bare")); li.appendChild(el("span", "pm-num", k + 1));
      li.appendChild(el("h4", "", m.t)); if (m.d.length) li.appendChild(ul(m.d)); if (m.img) li.appendChild(pic(m.img, m.t)); steps.appendChild(li); });
    me.appendChild(steps);
    if (c.methodImg) { const mf = el("div", "pm-figs pm-mfigs"); c.methodImg.forEach((n) => mf.appendChild(pic(n, "Methodology"))); me.appendChild(mf); }
    body.appendChild(me);
    const rs = el("section", "pm-results"); rs.appendChild(el("h3", "pm-res-h", "Results"));
    c.results.forEach((r) => { const blk = el("div", "pm-res" + (r.text || r.list ? "" : " only-img"));
      if (r.h) blk.appendChild(el("h4", "", r.h));
      const figs = el("div", "pm-figs" + (r.img.length === 2 ? " multi" : "")); r.img.forEach((n) => figs.appendChild(pic(n, r.h || c.title))); blk.appendChild(figs);
      if (r.text || r.list) { const tx = el("div", "pm-res-txt"); if (r.text) tx.appendChild(el("p", "", r.text)); if (r.list) tx.appendChild(ul(r.list));
        if (r.note) tx.appendChild(el("p", "pm-note", r.note)); blk.appendChild(tx); }
      rs.appendChild(blk); });
    body.appendChild(rs);
    if (c.links && c.links.length) { const lk = el("section", "pm-card pm-links"); lk.appendChild(el("h3", "", "Link Project"));
      const row = el("div", "pm-link-row");
      c.links.forEach(([t, u, note]) => { const a = el("a", "pm-link"); a.href = u; a.target = "_blank"; a.rel = "noopener";
        a.appendChild(el("b", "", t)); a.appendChild(el("small", "", note || u.replace(/^https?:\/\/(www\.)?/, "").split("/")[0] + " ↗")); row.appendChild(a); });
      lk.appendChild(row); body.appendChild(lk); }
    dlg.showModal(); dlg.scrollTop = 0;
  }
  $("pmClose").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  function card(c, i) {
    const b = document.createElement("button"); b.type = "button"; b.className = "cert-card proj-card"; b.style.setProperty("--i", i);
    b.innerHTML = `<div class="cert-thumb"><img loading="lazy" alt=""><span class="cert-cat"></span></div>
      <div class="cert-body"><h3></h3><p class="proj-sum"></p><div class="cert-chips"></div><span class="edu-more cert-more">View Details <span aria-hidden="true">→</span></span></div>`;
    b.querySelector(".cert-thumb img").src = `./assets/projects/${c.id}-t.jpg`;
    b.querySelector(".cert-cat").textContent = c.cat;
    b.querySelector("h3").textContent = c.title; b.querySelector("h3").title = c.title;
    b.querySelector(".proj-sum").textContent = c.summary;
    const chips = b.querySelector(".cert-chips");
    c.tools.slice(0, 3).forEach((t) => { const s = document.createElement("span"); s.textContent = t; chips.appendChild(s); });
    if (c.tools.length > 3) { const s = document.createElement("span"); s.textContent = `+${c.tools.length - 3}`; chips.appendChild(s); }
    b.addEventListener("click", () => detail(c));
    return b;
  }
  function render() {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = PROJECTS.filter((c) => (cat === "All" || c.cat === cat) &&
      words.every((w) => [c.title, c.cat, c.summary, ...c.tools].join(" ").toLowerCase().includes(w)));
    track.innerHTML = ""; list.forEach((c, i) => track.appendChild(card(c, i)));
    empty.hidden = list.length > 0; track.scrollLeft = 0; fit(); arrows();
  }
  ["All", ...PROJ_CATS].forEach((name) => {
    const n = name === "All" ? PROJECTS.length : PROJECTS.filter((c) => c.cat === name).length; if (!n) return;
    const t = document.createElement("button"); t.type = "button"; t.setAttribute("role", "tab");
    t.innerHTML = `<span></span><i>(${n})</i>`; t.querySelector("span").textContent = name;
    t.setAttribute("aria-selected", name === cat);
    t.addEventListener("click", () => { cat = name; tabs.querySelectorAll("button").forEach((x) => x.setAttribute("aria-selected", x === t)); render(); });
    tabs.appendChild(t);
  });
  search.addEventListener("input", () => { q = search.value; render(); });
  search.addEventListener("keydown", (e) => e.stopPropagation());
  const step = () => (track.firstElementChild ? track.firstElementChild.offsetWidth + 16 : 300);
  $("projPrev").addEventListener("click", () => track.scrollBy({ left: -step() * 2 }));
  $("projNext").addEventListener("click", () => track.scrollBy({ left: step() * 2 }));
  function arrows() { const max = track.scrollWidth - track.clientWidth - 2;
    $("projPrev").disabled = track.scrollLeft <= 2; $("projNext").disabled = track.scrollLeft >= max; }
  track.addEventListener("scroll", arrows, { passive: true });
  function fit() {
    if (innerWidth <= 820) { sec.style.removeProperty("--cw"); return; }
    const avail = rail.clientHeight - 24, wide = rail.clientWidth;
    const byWidth = (wide - 3 * 18) / 3.2, byHeight = (avail - 230) * 1.45;
    const cw = Math.max(220, Math.min(byWidth, byHeight, 380));
    sec.style.setProperty("--cw", cw + "px");
    sec.style.setProperty("--cf", Math.max(12, Math.min(15, cw / 22)) + "px");
    arrows();
  }
  addEventListener("resize", fit); new ResizeObserver(fit).observe(sec);
  render();
  // Contact: kirim pesan lewat aplikasi email (situs statis, tanpa server), salin email, kembali ke atas
  const CONTACT_EMAIL = "inneandarinii@gmail.com";
  const s9Form = $("s9Form"), s9Note = $("s9Note");
  if (s9Form) s9Form.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = s9Form.elements, name = f.name.value.trim(), mail = f.email.value.trim(), msg = f.message.value.trim();
    const bad = [[f.name, !name], [f.email, !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)], [f.message, !msg]];
    bad.forEach(([el, b]) => el.classList.toggle("bad", b));
    if (bad.some(([, b]) => b)) { s9Note.className = "s9-note"; s9Note.textContent = "Please fill in your name, a valid email and a message."; return; }
    const subject = `Portfolio message from ${name}`, body = `${msg}\n\n${name}\n${mail}`;
    location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    s9Note.className = "s9-note ok"; s9Note.textContent = "Opening your email app… thank you for reaching out!";
  });
  $("s9Copy")?.addEventListener("click", async (e) => {
    const b = e.currentTarget, t = b.querySelector("span");
    try { await navigator.clipboard.writeText(CONTACT_EMAIL); t.textContent = "Copied"; b.classList.add("done"); }
    catch { t.textContent = "Copy"; }
    setTimeout(() => { t.textContent = "Copy"; b.classList.remove("done"); }, 1800);
  });
  $("s9Top")?.addEventListener("click", () => { window.storyBypass?.(); scrollTo({ top: 0, behavior: "smooth" }); });
  // Contact: bintang jatuh (kepala bercahaya + ekor memudar), muncul acak di langit
  (() => {
    const cv = $("s9Stars"), sc = $("scene9"); if (!cv) return;
    const g = cv.getContext("2d"); let stars = [], next = .6, last = 0;
    const spawn = (W, H) => { const ang = (150 + Math.random() * 18) * Math.PI / 180, sp = (.55 + Math.random() * .4) * Math.max(W, 900);
      stars.push({ x: W * (.25 + Math.random() * .8), y: H * (-.05 + Math.random() * .35), vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
        life: 0, dur: .9 + Math.random() * .7, len: 190 + Math.random() * 170, w: 2.4 + Math.random() * 1.8, hue: Math.random() < .3 ? 300 : 45 }); };
    const loop = (ms) => {
      requestAnimationFrame(loop);
      const dt = Math.min(.05, last ? (ms - last) / 1000 : .016); last = ms;
      if (sc.style.visibility !== "visible") { stars = []; return; }
      const dpr = Math.min(devicePixelRatio || 1, 2), W = sc.clientWidth, H = sc.clientHeight;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      next -= dt; if (next <= 0) { spawn(W, H); if (Math.random() < .3) spawn(W, H); next = .7 + Math.random() * 1.6; }
      g.globalCompositeOperation = "lighter";
      stars = stars.filter((s) => (s.life += dt) < s.dur);
      for (const s of stars) {
        const k = s.life / s.dur, a = Math.sin(Math.PI * Math.min(1, k * 1.15)), x = s.x + s.vx * s.life, y = s.y + s.vy * s.life;
        const m = Math.hypot(s.vx, s.vy), tx = x - s.vx / m * s.len, ty = y - s.vy / m * s.len;
        const gr = g.createLinearGradient(x, y, tx, ty);
        gr.addColorStop(0, `hsla(${s.hue},100%,92%,${a})`); gr.addColorStop(.25, `hsla(${s.hue},90%,80%,${a * .45})`); gr.addColorStop(1, `hsla(${s.hue},90%,70%,0)`);
        g.strokeStyle = gr; g.lineWidth = s.w; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); g.lineTo(tx, ty); g.stroke();
        const hg = g.createRadialGradient(x, y, 0, x, y, s.w * 6); hg.addColorStop(0, `rgba(255,255,255,${a})`); hg.addColorStop(.3, `hsla(${s.hue},100%,85%,${a * .6})`); hg.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = hg; g.beginPath(); g.arc(x, y, s.w * 6, 0, 7); g.fill();
      }
      g.globalCompositeOperation = "source-over";
    };
    requestAnimationFrame(loop);
  })();
  const box9 = $("s9Sparkles");
  if (box9) for (let i = 0; i < 40; i++) { const e = document.createElement("span"), sz = rand(2, 5); e.className = i % 4 ? "sparkle" : "sparkle star";
    e.style.cssText = `left:${rand(0, 100)}%;top:${rand(4, 96)}%;width:${i % 4 ? sz : sz * 3}px;height:${i % 4 ? sz : sz * 3}px;--d:${rand(2.2, 5)}s;--delay:${-rand(0, 5)}s`; box9.appendChild(e); }
  const box = $("projSparkles");
  for (let i = 0; i < 30; i++) { const el = document.createElement("span"), sz = rand(2, 5); el.className = i % 4 ? "sparkle" : "sparkle star";
    el.style.cssText = `left:${rand(0, 100)}%;top:${rand(4, 96)}%;width:${i % 4 ? sz : sz * 3}px;height:${i % 4 ? sz : sz * 3}px;--d:${rand(2.2, 5)}s;--delay:${-rand(0, 5)}s`; box.appendChild(el); }
})();

/* ==========================================================
   SCENE 7 — BOLA CAHAYA JATUH
   Bola bercahaya meluncur mengikuti busur (garis merah dari user: kiri atas → jalan setapak),
   jatuh menabrak tanah, lalu muncul kubah cahaya setengah lingkaran + percikan.
   Koordinat dalam gambar assets/bg-night.jpg (0..1).
   ========================================================== */
const NIGHT_ORBS = {
  path: [[.075, -.06], [.095, .16], [.15, .33], [.24, .50], [.35, .64], [.42, .75], [.465, .835]], // busur jatuh
  delay: 1.9,    // detik setelah layar malam mulai muncul (setelah putaran selesai)
  fall: 1.7,     // lama jatuh (detik)
  size: .072,    // jari-jari bola (× lebar layar)
  dome: .3,      // jari-jari kubah cahaya (× lebar layar)
  hold: .4,      // kubah putih terang (detik)
  flicker: .5,   // lama berkelap-kelip sebelum rubah muncul (detik) → rubah mulai muncul ±1.1 dtk setelah jatuh, utuh ±2 dtk
  foxH: .42,     // tinggi rubah ekor sembilan (× tinggi layar)
};
(function nightOrbs() {
  const cv = $("nightOrbs"), sec = $("night"); if (!cv) return;
  const g = cv.getContext("2d"), IA = 1344 / 756, C = NIGHT_ORBS, P = C.path, N = P.length - 1;
  const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const pt = (u) => { const f = Math.min(N - 1e-6, Math.max(0, u * N)), i = Math.floor(f), t = f - i;
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(N, i + 2)];
    return [cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t)]; };
  let W = 0, H = 0, dpr = 1, orbs = [], domes = [], sparks = [], next = C.delay, last = 0;
  function size() { dpr = Math.min(devicePixelRatio || 1, 1.5); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  addEventListener("resize", size);
  const scr = (u, v) => coverPt(u, v, W, H, IA);
  function glow(x, y, r, a, inner = "255,250,232", outer = "185,205,255") {
    const gr = g.createRadialGradient(x, y, 0, x, y, r * 2.4);
    gr.addColorStop(0, `rgba(255,255,255,${a * .9})`); gr.addColorStop(.12, `rgba(${inner},${a * .75})`);
    gr.addColorStop(.3, `rgba(${outer},${a * .3})`); gr.addColorStop(.6, `rgba(${outer},${a * .08})`); gr.addColorStop(1, `rgba(${outer},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.4, 0, Math.PI * 2); g.fill();
  }
  let motes = [];
  function frame(ms) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, last ? (ms - last) / 1000 : .016); last = ms;
    if (sec.style.visibility !== "visible") { orbs = []; domes = []; sparks = []; motes = []; next = C.delay; window.NINE = null; return; }   // muncul lagi tiap kali scene malam dibuka
    if (!W || cv.clientWidth !== W || cv.clientHeight !== H) size();
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.globalCompositeOperation = "lighter";
    next -= dt; if (next <= 0) { next = Infinity; orbs.push(   // hanya jatuh 1x
      { t: 0, off: (Math.random() - .5) * .03, trail: [] }); }
    const R = C.size * W;
    orbs = orbs.filter((o) => {
      o.t += dt / C.fall; const u = Math.pow(Math.min(1, o.t), 1.6);   // makin cepat saat jatuh
      const [pu, pv] = pt(u), [x, y] = scr(pu + o.off * (1 - u), pv);
      o.trail.push([x, y]); if (o.trail.length > 14) o.trail.shift();
      o.trail.forEach(([tx, ty], k) => glow(tx, ty, R * (.12 + .4 * k / o.trail.length), .07 * k / o.trail.length));
      glow(x, y, R * .7, .8);
      if (o.t >= 1) {   // menabrak tanah
        domes.push({ x, y, s: 0 });
        for (let k = 0; k < 10; k++) { const a = Math.PI * (1.1 + Math.random() * .8), s = (.15 + Math.random() * .35) * W * .25;
          sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: .6 + Math.random() * .6 }); }
        return false; }
      return true; });
    domes = domes.filter((d) => {
      // kubah cahaya lembut: mengembang → putih tenang ±3 detik → berkilau (butiran bintang) → rubah muncul pelan → cahaya surut
      d.s += dt; const s = d.s, grow = 1 - Math.pow(1 - Math.min(1, s / .8), 3);
      const T1 = .8 + C.hold, T2 = T1 + C.flicker;
      let fade = 1;
      if (s > T1 && s <= T2) fade = 1 - .35 * (s - T1) / C.flicker + .06 * Math.sin(s * 7);
      else if (s > T2) fade = Math.max(0, .65 - (s - T2) / 1.8);
      fade *= .9 + .1 * Math.sin(s * 2.2);                       // bernapas pelan
      if (s > T2 - .6) window.NINE = { x: d.x, y: d.y, h: C.foxH * H, a: Math.min(1, (s - (T2 - .6)) / .9) };
      // butiran bintang berkelip di dalam kubah, lalu naik seperti kunang-kunang
      if (s > T1 - .5 && s < T2 + .8 && Math.random() < dt * 26) {
        const a = Math.random() * Math.PI, rr = Math.sqrt(Math.random()) * C.dome * W * .85;
        motes.push({ x: d.x + Math.cos(a) * rr, y: d.y - Math.sin(a) * rr * .9, t: 0, life: 1 + Math.random() * 1.2, ph: Math.random() * 6 }); }
      const r = C.dome * W * grow;
      // kubah: cahaya radial lembut, tanpa garis tepi; dipotong hanya oleh tanah
      // atas: setengah bola; bawah: gradien sama tapi dipipihkan jadi genangan cahaya, jadi tidak ada garis potong
      for (const [sy, a0, a1] of [[.92, Math.PI, 0], [.22, 0, Math.PI]]) {
        g.save(); g.translate(d.x, d.y); g.scale(1, sy);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, r * 1.1);
        gr.addColorStop(0, `rgba(255,255,250,${.85 * fade})`); gr.addColorStop(.35, `rgba(250,250,255,${.6 * fade})`);
        gr.addColorStop(.7, `rgba(225,232,255,${.26 * fade})`); gr.addColorStop(.88, `rgba(210,220,255,${.12 * fade})`); gr.addColorStop(1, "rgba(210,220,255,0)");
        g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r * 1.1, a0, a1 + (a1 === 0 ? 2 * Math.PI : 0)); g.closePath(); g.fill();
        g.restore(); }
      // cahaya memantul di tanah
      g.save(); g.translate(d.x, d.y); g.scale(1, .2);
      const fl = g.createRadialGradient(0, 0, 0, 0, 0, r * 1.3);
      fl.addColorStop(0, `rgba(255,252,238,${.55 * fade})`); fl.addColorStop(.5, `rgba(220,228,255,${.18 * fade})`); fl.addColorStop(1, "rgba(200,210,255,0)");
      g.fillStyle = fl; g.beginPath(); g.arc(0, 0, r * 1.3, 0, Math.PI * 2); g.fill(); g.restore();
      if (s > T2 + 2) d.keep = true;
      return !d.keep; });
    motes = motes.filter((m) => {
      m.t += dt; const k = m.t / m.life, a = Math.sin(Math.PI * Math.min(1, k)) * (.6 + .4 * Math.sin(m.t * 9 + m.ph));
      m.y -= W * .018 * dt; m.x += Math.sin(m.t * 2 + m.ph) * W * .004 * dt;
      glow(m.x, m.y, W * .0035, a); return k < 1; });
    sparks = sparks.filter((s) => {
      s.t += dt; const a = Math.max(0, 1 - s.t / s.life); s.vy += W * .5 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      glow(s.x, s.y, R * .07, a * .8); return a > 0; });
    g.globalCompositeOperation = "source-over";
  }
  requestAnimationFrame(frame);
})();

/* ==========================================================
   SCENE 6: bola cahaya lewat di BELAKANG kartu sertifikat
   (terlihat menembus kaca kartu), ikut garis merah user, 1x tiap scene dibuka.
   ========================================================== */
const CERT_ORB = {
  // koordinat relatif ke area kartu (.cert-rail): 0,0 = kiri-atas kartu, 1,1 = kanan-bawah kartu
  path: [[.03, -.62], [.037, -.405], [.107, -.152], [.21, .025], [.378, .101], [.583, .165], [.77, .253], [.9, .405], [.938, .582],
         [.9, .709], [.77, .785], [.536, .861], [.35, .937], [.163, 1.038], [-.07, 1.165], [-.22, 1.26]],
  delay: .8,   // detik setelah scene sertifikat tampil penuh
  dur: 5.2,    // lama perjalanan (detik)
  size: .072,  // jari-jari bola (× lebar layar), sama dengan bola malam
};
(function certOrb() {
  const cv = $("certOrb"), sec = $("certs"), rail = sec && sec.querySelector(".cert-rail"); if (!cv || !rail) return;
  const g = cv.getContext("2d"), C = CERT_ORB, P = C.path, N = P.length - 1;
  const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const pt = (u) => { const f = Math.min(N - 1e-6, Math.max(0, u * N)), i = Math.floor(f), t = f - i;
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(N, i + 2)];
    return [cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t)]; };
  // panjang busur → kecepatan rata sepanjang garis
  const LUT = [0]; { let L = 0, p0 = pt(0); for (let k = 1; k <= 400; k++) { const p1 = pt(k / 400); L += Math.hypot(p1[0] - p0[0], (p1[1] - p0[1]) * .6); LUT.push(L); p0 = p1; } }
  const byLen = (s) => { const L = s * LUT[400]; let k = 1; while (k < 400 && LUT[k] < L) k++; return (k - 1 + (L - LUT[k - 1]) / Math.max(1e-9, LUT[k] - LUT[k - 1])) / 400; };
  let W = 0, H = 0, dpr = 1, t = -1, wait = C.delay, trail = [], last = 0;
  function size() { dpr = Math.min(devicePixelRatio || 1, 1.5); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  function glow(x, y, r, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r * 2.4);
    gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(.2, `rgba(255,252,240,${a * .9})`);
    gr.addColorStop(.38, `rgba(240,245,255,${a * .5})`); gr.addColorStop(.65, `rgba(220,232,255,${a * .16})`); gr.addColorStop(1, "rgba(220,232,255,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.4, 0, Math.PI * 2); g.fill(); }
  function frame(ms) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, last ? (ms - last) / 1000 : .016); last = ms;
    if (sec.style.visibility !== "visible") { if (t !== -1 || trail.length) { g.clearRect(0, 0, cv.width, cv.height); } t = -1; wait = C.delay; trail = []; return; }   // ulang tiap scene dibuka
    if (t >= 1 && !trail.length) return;   // sudah lewat 1x
    if (+sec.style.opacity < .98 && t < 0) return;
    if (!W || cv.clientWidth !== W || cv.clientHeight !== H) size();
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.globalCompositeOperation = "lighter";
    if (t < 0) { wait -= dt; if (wait > 0) return; t = 0; }
    const R = C.size * W;
    if (t < 1) {
      t = Math.min(1, t + dt / C.dur);
      const e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;   // pelan-cepat-pelan
      const rc = rail.getBoundingClientRect(), sc = sec.getBoundingClientRect();
      const [u, v] = pt(byLen(.04 + .96 * (.25 * t + .75 * e))), x = rc.left - sc.left + u * rc.width, y = rc.top - sc.top + v * rc.height;
      trail.push([x, y, 1]);
      const pulse = .9 + .1 * Math.sin(ms / 180);
      glow(x, y, R * .85, pulse);
    }
    trail.forEach((p) => p[2] -= dt * 1.6); trail = trail.filter((p) => p[2] > 0);
    trail.forEach(([x, y, a], k) => glow(x, y, R * (.2 + .35 * a), .14 * a * a));
    g.globalCompositeOperation = "source-over";
  }
  requestAnimationFrame(frame);
})();
