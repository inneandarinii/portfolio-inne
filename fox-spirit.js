/* ==========================================================
   SCENE 4 — RUBAH CAHAYA TERBANG (assets/edu/fox-spirit.webp)
   Gambar dirangka di GPU seperti rubah berjalan: keempat kaki mengayuh bergantian
   seperti anjing berenang (berputar dari pangkalnya + memanjang-memendek),
   ekor berkibas, kepala sedikit mengangguk. Melayang & cahayanya diatur CSS (.edu-fox).
   ========================================================== */
(function () {
  const box = document.getElementById("eduBurst"), sec = document.getElementById("education");
  const fallback = box && box.querySelector("img.edu-fox");
  if (!box || !fallback) return;
  const IW = 720, IH = 720;
  const CFG = {
    speed: 1.8,   // kayuhan per detik (putaran)
    swing: 20,    // besar ayunan kaki (derajat)
    reach: .12,
    knee: 26,     // tekukan lutut (derajat)
    turn: 9,      // badan berputar kiri-kanan dalam 3D (derajat)   // seberapa jauh kaki menjulur saat mengayuh (0.14 = 14% panjang kaki)
    tail: 6,      // kibasan ekor (derajat)
    head: 2.5,    // anggukan kepala (derajat)
  };
  // Rangka kaki (koordinat gambar 720px): pangkal → telapak, tebal, fase kayuhan.
  // Depan & belakang bergantian seperti anjing berenang.
  const LEGS = [
    { hip: [500, 488], paw: [612, 462], r: 38, ph: 0, near: 1 },              // depan atas (terangkat)
    { hip: [382, 505], paw: [458, 615], r: 34, ph: Math.PI },        // depan bawah
    { hip: [238, 405], paw: [ 85, 432], r: 32, ph: Math.PI * .5, near: 1 },   // belakang (menjulur ke kiri)
    { hip: [262, 452], paw: [190, 508], r: 30, ph: Math.PI * 1.5 },  // belakang bawah
  ];
  const TAIL = [262, 338], NECK = [410, 430], HEAD = [445, 330];

  const n2 = (p) => `vec2(${(p[0] / IW).toFixed(4)},${(p[1] / IH).toFixed(4)})`;
  const legCode = LEGS.map((l, i) => `
    { vec2 H=${n2(l.hip)}, F=${n2(l.paw)}, d=F-H; float L=length(d);
      float tt=dot(q-H,d)/(L*L), t=clamp(tt,0.,1.); float dist=length(q-(H+d*t));
      float rr=${(l.r / IW).toFixed(4)};
      float w=(1.-smoothstep(rr*.9,rr*1.6,dist))*smoothstep(-.08,.3,tt);
      // pangkal: berputar + menjulur + membesar saat kaki maju ke arah layar (kesan 3D)
      float a=uLeg[${i}]; float s=sin(a), c=cos(a); float k=(1.+uExt[${i}]*t)*(1.+uZ[${i}]*.10);
      vec2 v=(q-H)*k; vec2 r=H+vec2(c*v.x-s*v.y,s*v.x+c*v.y);
      // lutut: bagian bawah kaki menekuk sendiri seperti mendayung
      vec2 K0=(d*.5)*k; vec2 K=H+vec2(c*K0.x-s*K0.y,s*K0.x+c*K0.y);
      float b=uKnee[${i}]*smoothstep(.38,.62,t); float sb=sin(b), cb=cos(b); vec2 e=r-K;
      r=K+vec2(cb*e.x-sb*e.y,sb*e.x+cb*e.y);
      p+=(r-q)*w; sh+=w*uZ[${i}]*${l.near ? "1." : ".7"}; }`).join("");

  const VS = `attribute vec2 aUv; uniform float uLeg[4], uExt[4], uKnee[4], uZ[4]; uniform float uTail,uHead,uPad; varying vec2 vUv; varying float vSh;
  vec2 rot(vec2 p,vec2 c,float a){float s=sin(a),k=cos(a);vec2 d=p-c;return c+vec2(k*d.x-s*d.y,s*d.x+k*d.y);}
  void main(){
    vUv=aUv; vec2 q=aUv, p=q; float sh=0.;
    ${legCode}
    // ekor: berputar dari pangkal, makin ke ujung makin besar
    vec2 TB=${n2(TAIL)}; float wt=smoothstep(TB.x+.02,TB.x-.10,q.x)*(1.-smoothstep(TB.y-.02,TB.y+.06,q.y));
    p=mix(p,rot(p,TB,uTail),wt);
    // kepala: mengangguk dari leher
    vec2 HC=${n2(HEAD)}; float wh=1.-smoothstep(.17,.25,length(q-HC));
    p=mix(p,rot(p,${n2(NECK)},uHead),wh);
    vSh=sh;
    vec2 u=(p-.5)/(1.+2.*uPad)+.5;
    gl_Position=vec4(u.x*2.-1.,1.-u.y*2.,0.,1.);
  }`;
  const FS = `precision mediump float; uniform sampler2D uTex; uniform float uRoll; varying vec2 vUv; varying float vSh;
  void main(){ vec4 c=texture2D(uTex,vUv);
    c.rgb*=1.+vSh*.22;                                                  // kaki yang mendekat lebih terang, menjauh lebih gelap
    float lx=.42+uRoll*.22, hl=exp(-pow((vUv.x-lx)*3.2+(vUv.y-.45)*1.2,2.));
    c.rgb+=vec3(1.,.96,.86)*hl*.10*c.a;                                 // kilau cahaya ikut bergeser saat badan berputar
    gl_FragColor=c; }`;

  const PAD = .06;
  const cv = document.createElement("canvas");
  cv.className = "edu-fox edu-fox-gl"; cv.setAttribute("aria-hidden", "true");
  const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) return;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  let pg;
  try {
    pg = gl.createProgram(); gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pg); if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) throw new Error("link");
  } catch (e) { console.warn("Rubah cahaya gagal:", e); return; }
  gl.useProgram(pg);
  const NX = 80, NY = 80, uv = [], idx = [];
  for (let y = 0; y <= NY; y++) for (let x = 0; x <= NX; x++) uv.push(x / NX, y / NY);
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const a = y * (NX + 1) + x, b = a + 1, c = a + NX + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pg, "aUv"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  const U = {}; ["uLeg", "uExt", "uKnee", "uZ", "uTail", "uHead", "uPad", "uTex", "uRoll"].forEach((n) => U[n] = gl.getUniformLocation(pg, n));
  gl.uniform1f(U.uPad, PAD);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const img = new Image(); img.src = fallback.getAttribute("src");
  const start = () => {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([p, v]) => gl.texParameteri(gl.TEXTURE_2D, p, v));
    // kanvas sedikit lebih besar dari gambar agar kaki yang menjulur tidak terpotong
    cv.style.inset = `${-PAD * 100}%`; cv.style.width = cv.style.height = `${(1 + 2 * PAD) * 100}%`;
    box.appendChild(cv); fallback.style.display = "none";
    requestAnimationFrame(loop);
  };
  if (img.complete && img.naturalWidth) start(); else img.onload = start;

  const D2R = Math.PI / 180;
  let n = 0, visible = true;
  function loop(ms) {
    requestAnimationFrame(loop);
    if (n++ % 15 === 0) visible = getComputedStyle(sec).visibility !== "hidden";
    if (!visible) return;
    const s = cv.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2), px = Math.max(2, Math.round(s * dpr));
    if (cv.width !== px) { cv.width = cv.height = px; gl.viewport(0, 0, px, px); }
    const t = ms / 1000, ph = t * CFG.speed * Math.PI * 2;
    const legs = [], ext = [], knee = [], z = [];
    // kayuhan: kaki berputar maju-mundur sambil menjulur (maju) lalu ditarik (mundur), seperti mendayung
    LEGS.forEach((l) => { const a = ph + l.ph;
      legs.push(Math.sin(a) * CFG.swing * D2R); ext.push(Math.cos(a) * CFG.reach);
      knee.push(Math.sin(a + 1.1) * CFG.knee * D2R);   // lutut sedikit terlambat dari pangkal = gerak mendayung
      z.push(Math.cos(a)); });                          // kedalaman: +1 mendekat ke layar, -1 menjauh
    gl.uniform1fv(U.uLeg, legs); gl.uniform1fv(U.uExt, ext); gl.uniform1fv(U.uKnee, knee); gl.uniform1fv(U.uZ, z);
    // badan berputar pelan dalam ruang 3D (perspektif CSS), ikut sedikit bergoyang tiap kayuhan
    const ry = Math.sin(t * .9) * CFG.turn + Math.sin(ph) * 1.5, rx = Math.sin(t * .7 + 1) * CFG.turn * .45;
    cv.style.rotate = `${(rx / 10).toFixed(3)} ${(ry / 10).toFixed(3)} 0 ${Math.hypot(rx, ry).toFixed(2)}deg`;
    gl.uniform1f(U.uRoll, ry / CFG.turn);
    gl.uniform1f(U.uTail, (Math.sin(t * 2.2) * CFG.tail + Math.sin(t * 5.1) * 1.5) * D2R);
    gl.uniform1f(U.uHead, Math.sin(ph * 2) * CFG.head * D2R * .5 + Math.sin(t * 1.3) * CFG.head * D2R);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
  }
})();
