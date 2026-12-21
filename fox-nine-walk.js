/* ==========================================================
   SCENE 7 — RUBAH EKOR SEMBILAN BERJALAN (assets/fox-nine-walk.webp)
   Dibuat dari rangka rubah berjalan scene 2 (fox-walk.js), dengan titik kaki/kepala/ekor gambar gumiho.
   Posisi dari window.NINE_WALKER (diisi fox-nine.js saat rubah berjalan ke terowongan).
   Satu gambar rubah samping yang "dirangka" di GPU: tiap kaki diputar dari pangkalnya
   bergantian seperti hewan berkaki empat sungguhan (kaki belakang → depan → belakang seberang → depan seberang),
   telapak terangkat saat mengayun maju, badan naik-turun, kepala mengangguk, ekor bergoyang.
   Kecepatan langkah mengikuti kecepatan scroll (dari window.WALKSTATE di script.js),
   jadi telapak tidak "meluncur". Berhenti scroll = rubah berdiri diam.
   ========================================================== */
(function () {
  const IMG = "./assets/fox-nine-walk.webp";
  const IW = 1024, IH = 1024;           // ukuran gambar (px)
  const PAWY = 900;                     // garis bawah telapak di gambar (px)
  const CFG = {
    height: .95,    // tinggi gambar rubah berjalan dibanding tinggi rubah duduk (1.0 = kepala kira-kira sama besar)
    swing: 20,      // besar ayunan kaki (derajat)
    lift: 22,       // tinggi angkat telapak saat mengayun (px gambar)
    bob: 5,         // naik-turun badan (px gambar)
  };
  // Rangka kaki dalam koordinat gambar: pangkal (hip/bahu) → telapak, dan urutan langkahnya.
  // Ubah angka ini kalau gambar rubahnya diganti.
  const LEGS = [
    { hip: [450, 770], paw: [440, 888], r: 31, ph: 0 },             // belakang dekat
    { hip: [650, 800], paw: [680, 905], r: 35, ph: Math.PI / 2 },   // depan dekat
    { hip: [562, 800], paw: [580, 878], r: 31, ph: Math.PI },       // belakang jauh
    { hip: [748, 800], paw: [780, 858], r: 31, ph: Math.PI * 1.5 }, // depan jauh
  ];
  const TAIL = { base: [470, 660] }, NECK = [700, 640];

  const n2 = (p) => `vec2(${(p[0] / IW).toFixed(4)},${(p[1] / IH).toFixed(4)})`;
  const legCode = LEGS.map((l, i) => `
    { vec2 H=${n2(l.hip)}*S, F=${n2(l.paw)}*S, d=F-H; float L=length(d);
      float t=clamp(dot(q-H,d)/(L*L),0.,1.); float dist=length(q-(H+d*t));
      float w=(1.-smoothstep(${(l.r / IW).toFixed(4)}*S.x*.8,${(l.r / IW).toFixed(4)}*S.x*1.35,dist))*smoothstep(-.05,.35,t);
      float a=uLeg[${i}]; float s=sin(a), c=cos(a); vec2 v=q-H;
      vec2 r=H+vec2(c*v.x+s*v.y,-s*v.x+c*v.y); r.y-=uLift[${i}]*smoothstep(.3,1.,t);
      p+= (r-q)*w; }`).join("");

  const VS = `attribute vec2 aUv; uniform float uLeg[4], uLift[4]; uniform float uBob,uHead,uTail,uFlip,uPad;
  varying vec2 vUv; const vec2 S=vec2(${(IW / IH).toFixed(4)},1.);
  vec2 rot(vec2 p,vec2 c,float a){float s=sin(a),k=cos(a);vec2 d=p-c;return c+vec2(k*d.x-s*d.y,s*d.x+k*d.y);}
  void main(){
    vUv=aUv; vec2 q=aUv*S, p=q;
    ${legCode}
    // ekor: berputar dari pangkalnya, makin ke ujung makin besar
    vec2 TB=${n2(TAIL.base)}*S; float wt=smoothstep(TB.x-.01,TB.x-.09,q.x)*(1.-smoothstep(.71,.77,q.y));
    p=mix(p,rot(p,TB,uTail),wt);
    // kepala: mengangguk dari leher
    vec2 NK=${n2(NECK)}*S; float wh=smoothstep(.46,.52,q.x)*(1.-smoothstep(.58,.65,q.y))*(1.-smoothstep(.83,.88,q.x));
    p=mix(p,rot(p,NK,uHead),wh);
    // badan naik-turun (kaki tetap menapak: bobot berkurang ke arah telapak)
    p.y-=uBob*(1.-smoothstep(.70,.92,q.y));
    vec2 u=p/S; if(uFlip<0.) u.x=1.-u.x;
    u=(u-.5)/(1.+2.*uPad)+.5;
    gl_Position=vec4(u.x*2.-1.,1.-u.y*2.,0.,1.);
  }`;
  const FS = `precision mediump float; uniform sampler2D uTex; uniform float uGlow, uWarm; varying vec2 vUv;
  void main(){ vec4 c=texture2D(uTex,vUv);
    c.rgb*=mix(vec3(1.),vec3(1.08,.86,.58),uWarm);                       // tersiram cahaya kuning terowongan
    c.rgb+=vec3(.16,.09,.0)*c.a*uWarm*smoothstep(.2,.8,vUv.x);          // sisi kanan (arah cahaya) lebih terang
    c.rgb=mix(c.rgb,vec3(1.,.9,.62)*c.a,uGlow);
    gl_FragColor=c; }`;

  const PAD = .08;   // ruang ekstra di sekeliling gambar agar kaki yang terayun tidak terpotong
  const D2R = Math.PI / 180;
  const img = new Image(); img.src = IMG;
  const imgReady = new Promise((ok) => { if (img.complete && img.naturalWidth) ok(); else img.onload = ok; });

  /* Satu rubah berjalan di dalam `box` (section). place(dt) mengembalikan:
     { cx: titik tengah rubah (px), groundY: garis telapak (px), h: tinggi gambar (px), v: kecepatan (px/detik), show } */
  function createWalker(box, place) {
    const cv = document.createElement("canvas");
    cv.className = "fox-walk"; cv.setAttribute("aria-hidden", "true"); box.appendChild(cv);
    const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) { cv.remove(); return false; }
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    let pg;
    try {
      pg = gl.createProgram(); gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(pg); if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) throw new Error("link");
    } catch (e) { console.warn("Rubah berjalan gagal:", e); cv.remove(); return false; }
    gl.useProgram(pg);
    const NX = 96, NY = 72, uv = [], idx = [];
    for (let y = 0; y <= NY; y++) for (let x = 0; x <= NX; x++) uv.push(x / NX, y / NY);
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const a = y * (NX + 1) + x, b = a + 1, c = a + NX + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pg, "aUv"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    const U = {}; ["uLeg", "uLift", "uBob", "uHead", "uTail", "uFlip", "uPad", "uTex", "uGlow", "uWarm"].forEach((n) => U[n] = gl.getUniformLocation(pg, n));
    gl.uniform1f(U.uPad, PAD);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    imgReady.then(() => {
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([p, v]) => gl.texParameteri(gl.TEXTURE_2D, p, v));
      requestAnimationFrame(loop);
    });

    let last = 0, phase = 0, amp = 0, facing = 1;
    function loop(ms) {
      const dt = Math.min(.05, last ? (ms - last) / 1000 : .016); last = ms;
      const P = place(dt);
      cv.classList.toggle("on", !!P.show);
      cv.style.opacity = P.show && P.alpha !== undefined && P.alpha < 1 ? P.alpha.toFixed(3) : "";
      const h = P.h, w = h * IW / IH, px = h / IH;
      const cw = w * (1 + 2 * PAD), ch = h * (1 + 2 * PAD), dpr = Math.min(devicePixelRatio || 1, 2);
      if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) {
        cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); cv.style.width = cw + "px"; cv.style.height = ch + "px"; gl.viewport(0, 0, cv.width, cv.height); }
      const left = P.cx - cw / 2, top = P.groundY - h * (PAWY / IH) - h * PAD;
      cv.style.transform = `translate(${left.toFixed(1)}px,${top.toFixed(1)}px)`;
      // saat masuk pintu: hanya bagian di dalam celah cahaya yang terlihat
      if (P.clipPoly) cv.style.clipPath = P.clipPoly(left, top, cw, ch);
      else if (P.clip) {
        const ct = Math.max(0, P.clip.t - top), cl = Math.max(0, P.clip.l - left), cr = Math.max(0, left + cw - P.clip.r);
        cv.style.clipPath = `inset(${ct.toFixed(1)}px ${Math.min(cw, cr).toFixed(1)}px 0 ${Math.min(cw, cl).toFixed(1)}px)`;
      } else cv.style.clipPath = "";

      // siklus langkah: maju sesuai jarak tempuh sehingga telapak tidak meluncur
      const speed = Math.abs(P.v);
      if (Math.abs(P.v) > 8) facing = P.v > 0 ? 1 : -1;
      amp += ((speed > 6 ? 1 : 0) - amp) * Math.min(1, dt * 6);
      const legLen = 150 * px, sweep = 2 * legLen * Math.sin(CFG.swing * D2R);
      phase += (speed * dt / Math.max(1, 2 * sweep)) * Math.PI * 2;
      const legs = [], lifts = [];
      LEGS.forEach((l) => { const a = phase + l.ph, ang = Math.sin(a) * CFG.swing * D2R * amp;
        // kaki yang diputar dari pangkalnya jadi "lebih pendek" & telapaknya naik dari tanah:
        // hitung naiknya lalu turunkan lagi, supaya telapak yang sedang menapak tetap menempel di tanah
        const vx = l.paw[0] - l.hip[0], vy = l.paw[1] - l.hip[1], s = Math.sin(ang), c = Math.cos(ang);
        const rise = vy - (-s * vx + c * vy);
        const swingLift = Math.pow(Math.max(0, Math.cos(a)), 2) * CFG.lift * amp; // hanya kaki yang mengayun yang terangkat
        legs.push(ang);
        lifts.push((swingLift - rise) / IH); });
      gl.uniform1fv(U.uLeg, legs); gl.uniform1fv(U.uLift, lifts);
      gl.uniform1f(U.uBob, Math.abs(Math.sin(phase)) * CFG.bob / IH * amp);
      gl.uniform1f(U.uHead, Math.sin(phase * 2) * 2.2 * D2R * amp);
      gl.uniform1f(U.uTail, (Math.sin(phase) * 5 * amp + Math.sin(ms / 900) * 2) * D2R);
      gl.uniform1f(U.uFlip, facing); gl.uniform1f(U.uGlow, P.glow || 0); gl.uniform1f(U.uWarm, P.warm || 0);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      requestAnimationFrame(loop);
    }
    return true;
  }

  const host = document.querySelector("#night .night-sky");
  if (host && createWalker(host, () => window.NINE_WALKER || { cx: -999, groundY: 0, h: 100, v: 0, show: false }))
    window.NINEWALK = { ready: true, config: CFG };
})();
