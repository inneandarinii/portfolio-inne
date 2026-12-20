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

/* ---------- Download CV: buka di tab baru ---------- */
$("cvBtn").addEventListener("click", async () => {
  let url = CV_URL;
  try {
    const r = await fetch(CV_URL, { method: "HEAD" });
    if (!r.ok) url = CV_FALLBACK_URL;
  } catch { url = CV_FALLBACK_URL; }
  window.open(url, "_blank", "noopener");
});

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
const orbs = [
  { rx: .78, ry: .38, sp: 1.2,  s: 26, ph: 0,   tilt: -.35 },
  { rx: .62, ry: .30, sp: -1.6, s: 18, ph: 2.1, tilt: .25 },
  { rx: .92, ry: .46, sp: .8,   s: 14, ph: 4.2, tilt: .1 },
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
  p.x+=wl*cos(uPh)*side*.015*uAmt; p.y-=wl*max(0.,st)*.018*uAmt;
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
void main(){ vec4 c=texture2D(uTex,vUv); c=lid(c,vec2(.376,.446),vec2(.074,.056)); c=lid(c,vec2(.663,.388),vec2(.075,.058)); gl_FragColor=c; }`;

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
      const a = t * o.sp + o.ph, x = Math.cos(a) * o.rx * W, y = Math.sin(a) * o.ry * H;
      const rx = x * Math.cos(o.tilt) - y * Math.sin(o.tilt), ry = x * Math.sin(o.tilt) + y * Math.cos(o.tilt);
      o.el.style.transform = `translate(${W / 2 + rx}px,${H * .5 + ry}px) rotate(${t * 40 + i * 30}deg) scale(${1 + Math.sin(t * 3 + i) * .2})`;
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
const links = [...document.querySelectorAll(".menu a")];
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (en.isIntersecting) links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id));
  });
}, { threshold: .55 });
links.forEach((a) => { const s = document.querySelector(a.getAttribute("href")); if (s) io.observe(s); });
