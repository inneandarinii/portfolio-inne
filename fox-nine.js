/* ==========================================================
   SCENE 7 — RUBAH EKOR SEMBILAN (assets/fox-nine.webp)
   Muncul setelah bola cahaya jatuh (script.js mengisi window.NINE = { x, y, h, a }).
   Gambar dirangka di GPU agar terasa hidup seperti hewan: kesembilan ekor bergoyang
   bergelombang (tiap ekor sedikit beda waktu), kepala memiringkan & mengangguk, telinga
   berkedut sesekali, dada naik-turun bernapas.
   ========================================================== */
(function () {
  const host = document.querySelector("#night .night-sky");
  if (!host) return;
  const IW = 800, IH = 697;
  const CFG = {
    tail: 1,      // besar goyangan ekor (1 = normal)
    head: 4,      // miring kepala (derajat)
    breath: .012, // napas
  };
  // titik-titik rangka (piksel gambar 800×697)
  const P = { tailBase: [420, 590], tailBaseR: [625, 560], neck: [540, 480], head: [545, 330], headR: [195, 175],
    earL: [380, 205], earR: [655, 175], earPivot: [640, 265], body: [500, 585], bodyR: [150, 125] };
  const n = (p) => `vec2(${(p[0] / IW).toFixed(4)},${(p[1] / IH).toFixed(4)})`;
  const A = (IW / IH).toFixed(4);

  const VS = `attribute vec2 aUv; uniform float uT, uTail, uHead, uNod, uEar, uBreath, uPad; varying vec2 vUv;
  const vec2 S=vec2(${A},1.);
  vec2 rot(vec2 p,vec2 c,float a){float s=sin(a),k=cos(a);vec2 d=p-c;return c+vec2(k*d.x-s*d.y,s*d.x+k*d.y);}
  float ell(vec2 q,vec2 c,vec2 r,float f){vec2 d=(q-c)/r;return 1.-smoothstep(1.-f,1.+f,length(d));}
  void main(){
    vUv=aUv; vec2 q=aUv*S, p=q;
    // bagian tubuh
    float head=max(ell(aUv,${n(P.head)},vec2(${(P.headR[0] / IW).toFixed(4)},${(P.headR[1] / IH).toFixed(4)}),.18),
               max(ell(aUv,${n(P.earL)},vec2(.11,.13),.25),ell(aUv,${n(P.earR)},vec2(.11,.13),.25)));
    float body=max(ell(aUv,${n(P.body)},vec2(${(P.bodyR[0] / IW).toFixed(4)},${(P.bodyR[1] / IH).toFixed(4)}),.2),
               (1.-smoothstep(.43,.47,abs(aUv.x-.625)*1.0+.25))*smoothstep(.66,.72,aUv.y));
    float tail=(1.-head)*(1.-body);
    // ekor: tiap ekor berputar dari pangkalnya, gelombang menjalar sesuai sudut (ekor kiri & atas beda waktu)
    vec2 TB=mix(${n(P.tailBase)},${n(P.tailBaseR)},smoothstep(.72,.8,aUv.x))*S;
    vec2 d=q-TB; float ang=atan(d.x,-d.y), dist=length(d);
    float a=(sin(uT*1.7+ang*2.6)*.075+sin(uT*.8+ang*1.3)*.04)*uTail*smoothstep(.02,.4,dist);
    p=mix(p,rot(p,TB,a),tail);
    // telinga kanan berkedut
    float ear=ell(aUv,${n(P.earR)},vec2(.1,.12),.3);
    p=mix(p,rot(p,${n(P.earPivot)}*S,uEar),ear);
    // kepala: miring & mengangguk dari leher
    vec2 NK=${n(P.neck)}*S; p=mix(p,rot(p,NK,uHead),head); p.y+=uNod*head;
    // napas: badan sedikit mengembang dari telapak
    p.y-=(${(690 / IH).toFixed(4)}-q.y)*uBreath*body;
    vec2 u=p/S; u=(u-.5)/(1.+2.*uPad)+.5;
    gl_Position=vec4(u.x*2.-1.,1.-u.y*2.,0.,1.);
  }`;
  const FS = `precision mediump float; uniform sampler2D uTex; uniform float uGlow; varying vec2 vUv;
  void main(){ vec4 c=texture2D(uTex,vUv); c.rgb=mix(c.rgb,vec3(1.)*c.a,uGlow); gl_FragColor=c; }`;

  const PAD = .08;
  const cv = document.createElement("canvas"); cv.className = "nine-fox"; cv.setAttribute("aria-hidden", "true"); host.appendChild(cv);
  const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true });
  const fallback = () => { cv.remove(); const im = new Image(); im.src = "./assets/fox-nine.webp"; im.className = "nine-fox"; host.appendChild(im); return im; };
  let el = cv, pg;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  try {
    if (!gl) throw new Error("no webgl");
    pg = gl.createProgram(); gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pg);
    if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) throw new Error("link");
  } catch (e) { console.warn("Rubah ekor sembilan:", e); el = fallback(); pg = null; }

  let U = {}, nIdx = 0;
  if (pg) {
    gl.useProgram(pg);
    const NX = 90, NY = 80, uv = [], idx = [];
    for (let y = 0; y <= NY; y++) for (let x = 0; x <= NX; x++) uv.push(x / NX, y / NY);
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const a = y * (NX + 1) + x, b = a + 1, c = a + NX + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    nIdx = idx.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pg, "aUv"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    ["uT", "uTail", "uHead", "uNod", "uEar", "uBreath", "uPad", "uTex", "uGlow"].forEach((k) => U[k] = gl.getUniformLocation(pg, k));
    gl.uniform1f(U.uPad, PAD); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const img = new Image(); img.src = "./assets/fox-nine.webp";
    img.onload = () => { gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); };
  }

  // jalan ke terowongan saat di-scroll (garis merah user, koordinat gambar bg-night.jpg 0..1);
  // titik awal = tempat rubah muncul. Rubah terpotong di garis hijau (WALK.clip) = dinding dalam terowongan.
  const WALK = { path: [[.502, .877], [.547, .894], [.696, .89], [.80, .852], [.85, .825], [.89, .812], [.95, .802], [1.03, .796], [1.14, .79]],
    clip: [[.856, .403], [.878, .589], [.874, .747], [.863, .840], [.847, .893]],   // garis hijau (koordinat gambar): rubah hilang di kanan garis ini
    endScale: .42, speed: .3, walkH: 1.3 };
  const IA = 1344 / 756;
  const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  function along(P, u) { const N = P.length - 1, f = Math.min(N - 1e-6, Math.max(0, u * N)), i = Math.floor(f), t = f - i;
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(N, i + 2)];
    return [cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t)]; }
  let wu = 0, gait = 0, lastMs = 0, prevX = null;
  const D2R = Math.PI / 180, rnd = (a, b) => a + Math.random() * (b - a);
  let ear = 0, earNext = 3, look = 0, lookTo = 0, lookNext = 2;
  function loop(ms) {
    requestAnimationFrame(loop);
    const N = window.NINE;
    const dt = Math.min(.05, lastMs ? (ms - lastMs) / 1000 : .016); lastMs = ms;
    if (!N || !N.a) { el.style.opacity = 0; el.style.visibility = "hidden"; wu = 0; prevX = null; window.NINE_WALKER = null; window.NINE_IN = false; return; }
    // langkah: hanya berjalan setelah rubah muncul penuh; kecepatan jalan dibatasi agar terlihat melangkah
    const want = N.a >= 1 ? (window.NINE_WALK || 0) : 0, step = want - wu;
    const mv = Math.sign(step) * Math.min(Math.abs(step), WALK.speed * dt);
    wu += mv; const moving = Math.abs(step) > .002;
    gait += moving ? dt * 7.5 : 0; if (!moving) gait += ((Math.round(gait / Math.PI) * Math.PI) - gait) * .15;   // selesai melangkah → mendarat
    const W = host.clientWidth, H = host.clientHeight;
    const pts = [[N.x, N.y], ...WALK.path.map(([u, v]) => coverPt(u, v, W, H, IA))];
    const [fx, fy] = along(pts, wu), ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); },
      k = 1 - (1 - WALK.endScale) * (.25 * Math.min(1, wu / .5) + .75 * ss(.45, .92, wu));   // makin kecil saat masuk terowongan (menjauh)
    const vx = prevX === null ? 0 : (fx - prevX) / Math.max(dt, 1e-3);
    const t = ms / 1000, sc = (.92 + .08 * Math.min(1, N.a)) * k;   // sedikit membesar saat muncul, mengecil masuk terowongan
    const h = N.h * sc, w = h * IW / IH, cw = w * (1 + 2 * PAD), ch = h * (1 + 2 * PAD);
    el.style.visibility = "visible"; el.style.opacity = Math.min(1, N.a).toFixed(3);
    el.style.width = cw + "px"; el.style.height = ch + "px";
    const hop = 0, tilt = 0;
    const left = fx - cw / 2, top = fy - ch + h * PAD + h * .02 - hop;
    el.style.transform = `translate(${left.toFixed(1)}px,${top.toFixed(1)}px) rotate(${tilt.toFixed(2)}deg)`;
    // terpotong di garis hijau: bagian kanan garis tidak tampak (bukan memudar)
    const cl = WALK.clip.map(([u, v]) => coverPt(u, v, W, H, IA));
    const poly = (L, T, w2, h2) => { if (L + w2 < Math.min(...cl.map((c) => c[0]))) return "";
      const q = cl.map(([x, y]) => `${(x - L).toFixed(1)}px ${(y - T).toFixed(1)}px`);
      const top = `${(cl[0][0] - L).toFixed(1)}px -9999px`, bot = `${(cl[cl.length - 1][0] - L).toFixed(1)}px 9999px`;
      return `polygon(-9999px -9999px, ${top}, ${q.join(", ")}, ${bot}, -9999px 9999px)`; };
    // berjalan: pakai gambar rubah berdiri yang kakinya melangkah (fox-nine-walk.js); diam = rubah duduk
    window.NINE_IN = wu >= .995;   // sudah masuk terowongan → scene Projects boleh muncul
    const walking = window.NINEWALK && (wu > .004 || moving);
    window.NINE_WALKER = walking ? { cx: fx, groundY: fy, h: N.h * k * WALK.walkH, v: vx, show: true, clipPoly: poly, warm: ss(.5, .9, wu) } : null;
    if (walking) { el.style.visibility = "hidden"; prevX = fx; return; }
    el.style.clipPath = poly(left, top, cw, ch); prevX = fx;
    if (!pg) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), pw = Math.round(cw * dpr), ph = Math.round(ch * dpr);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; gl.viewport(0, 0, pw, ph); }
    // perilaku: sesekali menoleh/memiringkan kepala, telinga berkedut
    if (t > lookNext) { lookTo = rnd(-1, 1); lookNext = t + rnd(2, 4.5); }
    look += (lookTo - look) * .04;
    if (t > earNext) { ear = 1; earNext = t + rnd(2.5, 6); }
    ear *= .88;
    gl.uniform1f(U.uT, t); gl.uniform1f(U.uTail, CFG.tail);
    gl.uniform1f(U.uHead, (look * CFG.head + Math.sin(t * .9) * 1.2) * D2R);
    gl.uniform1f(U.uNod, Math.sin(t * 1.3) * .004 + Math.sin(gait * 2) * .006);
    gl.uniform1f(U.uEar, -Math.sin(ear * Math.PI) * 9 * D2R * (ear > .05 ? 1 : 0));
    gl.uniform1f(U.uBreath, Math.sin(t * 2.1) * CFG.breath);
    gl.uniform1f(U.uGlow, Math.pow(Math.max(0, 1 - N.a), 1.5) * .85);           // muncul dari cahaya putih
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0);
  }
  requestAnimationFrame(loop);
})();
