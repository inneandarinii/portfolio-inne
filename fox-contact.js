/* ==========================================================
   SCENE 9 (CONTACT) — GUMIHO DUDUK (assets/fox-contact.webp)
   Dirangka di GPU: sembilan ekor bergoyang bergelombang dengan kesan 3D (tiap ekor maju-mundur:
   memanjang/memendek + terang-gelap), kepala menoleh/memiring/mengangguk, telinga berkedut,
   napas, dan bulu berkilau memancarkan cahaya.
   ========================================================== */
(function () {
  const box = document.querySelector("#scene9 .s9-fox");
  if (!box) return;
  const IW = 800, IH = 800;
  const CFG = { tail: 1, head: 5, breath: .01, glow: 1 };
  // titik rangka (piksel gambar 800×800)
  const P = { tailBase: [422, 575], neck: [425, 470], head: [422, 352], headR: [150, 132], earL: [318, 245], earR: [545, 245], body: [422, 600], bodyR: [112, 105], feet: 692 };
  const n = (p) => `vec2(${(p[0] / IW).toFixed(4)},${(p[1] / IH).toFixed(4)})`;
  const VS = `attribute vec2 aUv; uniform float uT, uTail, uHead, uNod, uEarL, uEarR, uBreath, uPad, uMode; varying vec2 vUv; varying float vTail, vZ, vDist;
  vec2 rot(vec2 p,vec2 c,float a){float s=sin(a),k=cos(a);vec2 d=p-c;return c+vec2(k*d.x-s*d.y,s*d.x+k*d.y);}
  float ell(vec2 q,vec2 c,vec2 r,float f){vec2 d=(q-c)/r;return 1.-smoothstep(1.-f,1.+f,length(d));}
  void main(){
    vUv=aUv; vec2 q=aUv, p=q;
    float earL=ell(q,${n(P.earL)},vec2(.1,.14),.3), earR=ell(q,${n(P.earR)},vec2(.1,.14),.3);
    float head=max(ell(q,${n(P.head)},vec2(${(P.headR[0] / IW).toFixed(4)},${(P.headR[1] / IH).toFixed(4)}),.15),max(earL,earR));
    float legs=(1.-smoothstep(.13,.17,abs(q.x-.528)))*smoothstep(.62,.68,q.y);
    float body=max(ell(q,${n(P.body)},vec2(${(P.bodyR[0] / IW).toFixed(4)},${(P.bodyR[1] / IH).toFixed(4)}),.2),legs)*(1.-head);
    float tail=(1.-head)*(1.-body);
    // ekor: berputar dari pangkal, gelombang menjalar per sudut; 3D = tiap ekor memanjang/memendek (maju-mundur)
    vec2 TB=${n(P.tailBase)}; vec2 d=q-TB; float ang=atan(d.x,-d.y), dist=length(d);
    float w=sin(uT*1.6+ang*2.4), z=sin(uT*1.6+ang*2.4+1.4);
    float a=(w*.085+sin(uT*.7+ang*1.1)*.035)*uTail*smoothstep(.03,.35,dist);
    vec2 pt=rot(p,TB,a); pt=TB+(pt-TB)*(1.+z*.05*smoothstep(.05,.35,dist));
    pt=TB+(pt-TB)*(1.+uMode*.14*smoothstep(.08,.4,dist));   // lapisan cahaya: ekor cahaya sedikit lebih panjang
    p=mix(p,pt,tail); vTail=tail*smoothstep(.06,.2,dist); vZ=z; vDist=dist;
    // telinga berkedut
    p=mix(p,rot(p,${n([P.earL[0] + 30, P.earL[1] + 70])},uEarL),earL);
    p=mix(p,rot(p,${n([P.earR[0] - 30, P.earR[1] + 70])},uEarR),earR);
    // kepala: menoleh (geser + sedikit skala horizontal), miring, mengangguk dari leher
    vec2 NK=${n(P.neck)}; p=mix(p,rot(p,NK,uHead),head); p.y+=uNod*head;
    // napas
    p.y-=(${(P.feet / IH).toFixed(4)}-q.y)*uBreath*body;
    vec2 u=(p-.5)/(1.+2.*uPad)+.5;
    gl_Position=vec4(u.x*2.-1.,1.-u.y*2.,0.,1.);
  }`;
  const FS = `precision highp float; uniform sampler2D uTex; uniform float uT, uGlow, uMode; varying vec2 vUv; varying float vTail, vZ, vDist;
  void main(){ vec4 c=texture2D(uTex,vUv);
    float flow=.7+.3*sin(vDist*26.-uT*3.2);                 // cahaya mengalir dari pangkal ke ujung ekor
    if(uMode>.5){ gl_FragColor=vec4(vec3(1.,.97,.93),1.)*c.a*vTail*flow*uGlow; return; }   // siluet ekor cahaya (diburamkan di CSS)
    c.rgb*=1.+vTail*vZ*.12;                                    // 3D: ekor yang maju lebih terang
    c.rgb=mix(c.rgb,vec3(1.)*c.a,vTail*smoothstep(.1,.4,vDist)*(.3+.25*flow)*uGlow);   // ujung ekor memutih bercahaya
    gl_FragColor=c; }`;

  const PAD = .1;
  const cv = document.createElement("canvas"); cv.setAttribute("aria-hidden", "true");
  const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true });
  let pg;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  try {
    if (!gl) throw new Error("no webgl");
    pg = gl.createProgram(); gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pg);
    if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) throw new Error("link");
  } catch (e) { console.warn("Gumiho contact:", e); return; }   // cadangan: <img> statis tetap tampil
  gl.useProgram(pg);
  const NX = 90, NY = 90, uv = [], idx = [];
  for (let y = 0; y <= NY; y++) for (let x = 0; x <= NX; x++) uv.push(x / NX, y / NY);
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const a = y * (NX + 1) + x, b = a + 1, c = a + NX + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pg, "aUv"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  const U = {}; ["uT", "uTail", "uHead", "uNod", "uEarL", "uEarR", "uBreath", "uPad", "uTex", "uGlow", "uMode"].forEach((k) => U[k] = gl.getUniformLocation(pg, k));
  gl.uniform1f(U.uPad, PAD); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let ready = false;
  const img = new Image(); img.src = "./assets/fox-contact.webp";
  img.onload = () => { gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    ready = true; box.classList.add("rigged"); box.appendChild(glow); box.appendChild(cv); };
  const glow = document.createElement("canvas"); glow.className = "s9-glow"; const g2 = glow.getContext("2d");

  const D2R = Math.PI / 180, rnd = (a, b) => a + Math.random() * (b - a);
  let look = 0, lookTo = 0, lookNext = 1.5, eL = 0, eR = 0, earNext = 2;
  function loop(ms) {
    requestAnimationFrame(loop);
    if (!ready || getComputedStyle(document.getElementById("scene9")).visibility === "hidden") return;
    const t = ms / 1000, W = box.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2), s = Math.round(W * (1 + 2 * PAD) * dpr);
    if (cv.width !== s) { cv.width = cv.height = s; gl.viewport(0, 0, s, s); glow.width = glow.height = Math.round(s / 2); }
    if (t > lookNext) { lookTo = rnd(-1, 1); lookNext = t + rnd(1.8, 4); }
    look += (lookTo - look) * .05;
    if (t > earNext) { if (Math.random() < .5) eL = 1; else eR = 1; earNext = t + rnd(2, 5); }
    eL *= .87; eR *= .87;
    gl.uniform1f(U.uT, t); gl.uniform1f(U.uTail, CFG.tail);
    gl.uniform1f(U.uHead, (look * CFG.head + Math.sin(t * 1.1) * 1.5) * D2R);
    gl.uniform1f(U.uNod, Math.sin(t * 1.4) * .005);
    gl.uniform1f(U.uEarL, Math.sin(eL * Math.PI) * 10 * D2R);
    gl.uniform1f(U.uEarR, -Math.sin(eR * Math.PI) * 10 * D2R);
    gl.uniform1f(U.uBreath, Math.sin(t * 2.1) * CFG.breath);
    // 1) lapisan ekor cahaya → disalin ke kanvas di belakang (CSS blur = pendar lembut)
    gl.uniform1f(U.uGlow, CFG.glow * (.8 + .2 * Math.sin(t * 1.8))); gl.uniform1f(U.uMode, 1);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    g2.clearRect(0, 0, glow.width, glow.height); g2.drawImage(cv, 0, 0, glow.width, glow.height);
    // 2) gumiho
    gl.uniform1f(U.uGlow, CFG.glow); gl.uniform1f(U.uMode, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
  }
  requestAnimationFrame(loop);
})();
