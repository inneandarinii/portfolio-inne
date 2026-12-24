/* ==========================================================
   Portfolio Inne Andarini Herdianti — interaksi halaman
   Isi (pengalaman, proyek, sertifikat, pendidikan) ada di data.js
   ========================================================== */
const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ICON = {
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m0 0l-6-6m6 6l-6 6"/></svg>',
  ext: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/></svg>',
  doc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.3-7-11a7 7 0 0114 0c0 4.7-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
};
const CERT_LOGO = { coursera: "./assets/certs/logo-coursera.png", linkedin: "./assets/certs/logo-linkedin.png", bnsp: "./assets/certs/logo-bnsp.png", dskola: "./assets/logo-dskola.png" };
const P_IMG = (n) => `./assets/projects/${n}.jpg`;

/* ---------- Navbar: garis bawah saat scroll, menu aktif, menu mobile ---------- */
const nav = $("nav"), menu = $("menu"), menuBtn = $("menuBtn");
addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 8), { passive: true });
menuBtn.addEventListener("click", () => { const o = !menu.classList.contains("open"); menu.classList.toggle("open", o); menuBtn.setAttribute("aria-expanded", o); });
menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => { menu.classList.remove("open"); menuBtn.setAttribute("aria-expanded", false); }));
const spy = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) menu.querySelectorAll("a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id)); }),
  { rootMargin: "-45% 0px -50% 0px" });
document.querySelectorAll("main section[id]").forEach((s) => spy.observe(s));

/* ---------- Muncul saat discroll + angka KPI menghitung naik ---------- */
const rv = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); rv.unobserve(e.target); } }), { threshold: .12 });
const watchReveal = () => document.querySelectorAll(".reveal:not(.in)").forEach((x) => rv.observe(x));
watchReveal();
const kpiObs = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; kpiObs.disconnect();
  e.target.querySelectorAll("[data-count]").forEach((b) => { const n = +b.dataset.count, suf = b.dataset.suffix || "", t0 = performance.now();
    const step = (t) => { const k = Math.min(1, (t - t0) / 1100); b.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))) + suf; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step); }); }), { threshold: .5 });
kpiObs.observe($("kpis"));
/* Lama pengalaman: dihitung dari bulan pertama di peran data (Feb 2024) sampai bulan ini */
(function years() { const b = $("kpiYears"); if (!b) return;
  const [y, m] = b.dataset.since.split("-").map(Number), d = new Date(), n = (d.getFullYear() - y) * 12 + d.getMonth() + 1 - m;
  const Y = Math.floor(n / 12), M = n % 12;
  b.innerHTML = `${Y} <small>${Y === 1 ? "year" : "years"}</small>` + (M ? ` ${M} <small>${M === 1 ? "month" : "months"}</small>` : ""); })();

/* ---------- Pop-up ---------- */
const modal = $("modal"), mBody = $("mBody"), lb = $("lightbox");
const openModal = (node) => { mBody.innerHTML = ""; mBody.appendChild(node); if (modal.open) modal.close(); modal.showModal(); modal.scrollTop = 0; };
$("mClose").addEventListener("click", () => modal.close());
modal.addEventListener("click", (e) => { if (e.target === modal) modal.close(); });
const zoom = (src, cap) => { $("lbImg").src = src; $("lbImg").alt = cap || ""; $("lbCap").textContent = cap || ""; lb.showModal(); };
$("lbClose").addEventListener("click", () => lb.close());
lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });

// isi bagian detail (dipakai pengalaman & pendidikan): teks, daftar, chips, tautan, dokumen
const boldLead = (t) => { const i = t.indexOf(": "); return i > 0 && i < 70 ? `<b>${esc(t.slice(0, i))}:</b> ${esc(t.slice(i + 2))}` : esc(t); };
function sections(list) {
  const f = document.createDocumentFragment();
  list.forEach((s) => {
    const b = el("div", "block");
    if (s.label) b.appendChild(el("h4", null, esc(s.label)));
    if (s.text) b.appendChild(el("p", null, esc(s.text)));
    if (s.list) { const ul = el("ul"); s.list.forEach((t) => ul.appendChild(el("li", null, boldLead(t)))); b.appendChild(ul); }
    if (s.chips) { const c = el("div", "chips"); s.chips.forEach((t) => c.appendChild(el("span", "chip", esc(t)))); b.appendChild(c); }
    if (s.href) { const a = el("a", "doc-link", `${ICON.doc}<span><b>${esc(s.link)}</b><small>${esc(s.cta || "Open ↗")}</small></span>`); a.href = s.href; a.target = "_blank"; a.rel = "noopener"; b.appendChild(a); }
    if (s.docs) s.docs.forEach((d) => { const a = el("a", "doc-link", `${ICON.doc}<span><b>${esc(d.title)}</b><small>${esc(d.note)}</small></span>`); a.href = d.url; a.target = "_blank"; a.rel = "noopener"; b.appendChild(a); });
    f.appendChild(b);
  });
  return f;
}
const metaRow = (items) => { const m = el("div", "meta"); items.filter(Boolean).forEach((t) => m.appendChild(el("span", null, esc(t)))); return m; };

/* ---------- Pengalaman: daftar kiri, detail kanan ---------- */
(function experience() {
  const list = $("expList"), detail = $("expDetail");
  const show = (i) => {
    const x = EXPERIENCE[i], d = x.detail;
    list.querySelectorAll(".exp-tab").forEach((t, k) => t.setAttribute("aria-selected", k === i));
    detail.innerHTML = ""; detail.style.animation = "none"; void detail.offsetWidth; detail.style.animation = "";
    const h = el("div", "ed-head", `<img src="${x.logo}" alt="${esc(x.org)} logo"><div><h3>${esc(d.title || x.role)}</h3><div class="ed-org">${esc(x.org)}</div></div>`);
    h.lastChild.appendChild(metaRow([d.kicker, ...(d.meta || [])]));
    detail.appendChild(h);
    if (x.div) detail.appendChild(el("p", "chip", esc(x.div))).style.display = "inline-block";
    detail.appendChild(sections(d.sections));
  };
  EXPERIENCE.forEach((x, i) => {
    // kartu ID yang tergantung di tali (referensi "hanging ID cards"); klik = kartu berputar + detail di bawah
    const b = el("button", "exp-tab id-card", `<i class="id-cord" aria-hidden="true"></i><span class="id-face"><span class="id-top"><span>EXPERIENCE · 0${i + 1}</span>${x.now ? '<span class="now">NOW</span>' : ""}</span>
      <img src="${x.logo}" alt=""><span class="id-txt"><b>${esc(x.role)}</b><small>${esc(x.org)}</small></span><span class="id-date">${esc(x.date)}</span></span>`);
    b.type = "button"; b.setAttribute("role", "tab"); b.style.setProperty("--i", i);
    b.addEventListener("click", () => { b.classList.remove("flip"); void b.offsetWidth; b.classList.add("flip"); show(i); }); list.appendChild(b);
  });
  list.insertAdjacentHTML("afterbegin", '<i class="id-wire" aria-hidden="true"></i>');
  show(0);
})();

/* ---------- Proyek: filter kategori + cari + pop-up studi kasus ---------- */
(function projects() {
  const grid = $("projGrid"), tabs = $("projTabs"), q = $("projSearch");
  let cat = "All";
  const cats = ["All", ...PROJ_CATS];
  cats.forEach((c) => { const n = c === "All" ? PROJECTS.length : PROJECTS.filter((p) => p.cat === c).length;
    const b = el("button", "filter", `${esc(c)}<i>${n}</i>`); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", c === cat);
    b.addEventListener("click", () => { cat = c; tabs.querySelectorAll(".filter").forEach((t) => t.setAttribute("aria-selected", t === b)); render(); }); tabs.appendChild(b); });
  function render() {
    const s = q.value.trim().toLowerCase(); grid.innerHTML = "";
    const items = PROJECTS.filter((p) => (cat === "All" || p.cat === cat) && (!s || [p.title, p.summary, p.cat, ...p.tools].join(" ").toLowerCase().includes(s)));
    items.forEach((p, k) => {
      const c = el("button", "pcard", `<div class="pc-img"><img src="${P_IMG(p.id + "-t")}" alt="" loading="lazy"><span class="pc-no">Project ${p.no}</span></div>
        <div class="pc-body"><span class="pc-cat">${esc(p.cat)}</span><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>
        <div class="pc-foot"><div class="tags">${p.tools.slice(0, 3).map((t) => `<span>${esc(t)}</span>`).join("")}</div><span class="pc-more">Details ${ICON.arrow}</span></div></div>`);
      c.type = "button"; c.style.animationDelay = k * 40 + "ms"; c.addEventListener("click", () => openProject(p)); grid.appendChild(c);
    });
    $("projEmpty").hidden = items.length > 0;
  }
  q.addEventListener("input", render); render();
})();

function openProject(p) {
  const w = el("div");
  const pad = el("div", "m-pad"); w.appendChild(pad);
  const top = el("div", "m-top"), tx = el("div");
  tx.appendChild(el("span", "m-kicker", `Project ${p.no} · ${esc(p.cat)}`));
  tx.appendChild(el("h2", null, esc(p.title))).id = "mTitle";
  tx.appendChild(el("p", "sec-sub", esc(p.summary))).style.marginTop = "0";
  tx.appendChild(el("div", "m-tools", p.tools.map((t) => `<span class="chip">${esc(t)}</span>`).join("")));
  const th = el("button", "fig m-thumb", `<img src="${P_IMG(p.id + "-t")}" alt="${esc(p.title)}">`); th.type = "button"; th.addEventListener("click", () => zoom(P_IMG(p.id + "-t"), p.title));
  top.append(tx, th); pad.appendChild(top);
  const two = el("div", "m-two block");
  two.appendChild(el("div", "m-card", `<h4>Background</h4><p>${esc(p.background)}</p>`));
  two.appendChild(el("div", "m-card", `<h4>Objectives</h4><ul>${(p.goals || []).map((g) => `<li>${esc(g)}</li>`).join("")}</ul>`));
  two.querySelectorAll("h4").forEach((h) => h.style.cssText = "font-size:.78rem;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-bottom:10px;font-family:var(--body)");
  two.querySelectorAll("ul").forEach((u) => u.style.cssText = "margin:0;padding-left:18px;color:var(--ink-2);font-size:.92rem;display:grid;gap:6px");
  two.querySelectorAll("p").forEach((u) => u.style.cssText = "margin:0;color:var(--ink-2);font-size:.92rem");
  pad.appendChild(two);
  if (p.method?.length) {
    const b = el("div", "block", "<h4>Methodology</h4>"), st = el("div", "steps");
    p.method.forEach((m) => { const s = el("div", "step", `<b>${esc(m.t)}</b>`);
      if (m.d?.length) s.appendChild(el("ul", null, m.d.map((d) => `<li>${esc(d)}</li>`).join("")));
      if (m.img) { const im = el("img"); im.src = P_IMG(m.img); im.alt = m.t; im.addEventListener("click", () => zoom(im.src, m.t)); s.appendChild(im); }
      st.appendChild(s); });
    b.appendChild(st);
    (p.methodImg || []).forEach((n) => { const f = el("button", "fig", `<img src="${P_IMG(n)}" alt="Methodology figure">`); f.type = "button"; f.style.marginTop = "12px"; f.addEventListener("click", () => zoom(P_IMG(n), "Methodology")); b.appendChild(f); });
    pad.appendChild(b);
  }
  if (p.results?.length) {
    const b = el("div", "block", "<h4>Results &amp; insights</h4>");
    p.results.forEach((r) => {
      const imgs = r.img || [], hasText = r.text || r.list || r.note;
      const row = el("div", "res" + (!imgs.length || !hasText ? " only" : ""));
      if (r.h) row.appendChild(el("h4", null, esc(r.h)));
      if (imgs.length) { const fg = el("div", "figs" + (imgs.length === 2 && !hasText ? " two" : ""));
        imgs.forEach((n) => { const f = el("button", "fig", `<img src="${P_IMG(n)}" alt="${esc(r.h || p.title)}" loading="lazy">`); f.type = "button"; f.addEventListener("click", () => zoom(P_IMG(n), r.h || p.title)); fg.appendChild(f); });
        row.appendChild(fg); }
      if (hasText) { const t = el("div");
        if (r.text) t.appendChild(el("p", null, esc(r.text)));
        if (r.list) t.appendChild(el("ul", null, r.list.map((x) => `<li>${boldLead(x)}</li>`).join("")));
        if (r.note) t.appendChild(el("p", "note", esc(r.note)));
        row.appendChild(t); }
      b.appendChild(row);
    });
    pad.appendChild(b);
  }
  if (p.links?.length) {
    const b = el("div", "block", "<h4>Links</h4>"), l = el("div", "m-links");
    p.links.forEach(([label, url, note]) => { const a = el("a", "btn btn-ghost btn-sm", `${esc(label)} ${ICON.ext}`); a.href = url; a.target = "_blank"; a.rel = "noopener"; if (note) a.title = note; l.appendChild(a); });
    b.appendChild(l); pad.appendChild(b);
  }
  openModal(w);
}

/* ---------- Skill explorer: klik skill → tampil di mana dipakai ---------- */
const SKILL_GROUPS = [
  { name: "Data & Databases", icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>',
    skills: [["SQL", /\bsql\b|sql server|stored procedure/], ["SQL Server", /sql server/], ["PostgreSQL", /postgres/], ["AWS Redshift", /aws|redshift|amazon web/],
      ["ETL", /\betl\b|extract, transform|tableau prep|power query/], ["Data Modeling", /data model|star schema|schema/], ["Data Quality", /data quality|data integrity|data validation|accuracy and consistency/]] },
  { name: "BI & Visualization", icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10m6 10V4m6 16v-7m4 7H2"/></svg>',
    skills: [["Tableau", /tableau/], ["Power BI", /power bi|\bdax\b/], ["Microsoft Excel", /excel|power pivot|pivot table/], ["Power Query", /power query/],
      ["Looker / Google Data Studio", /looker|data studio/], ["SAP Analytics Cloud", /analytics cloud/], ["Data Storytelling", /storytelling/]] },
  { name: "Data Science & ML", icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M8 7.5l3 8.5m5-8.5l-3 8.5M8.5 6h7"/></svg>',
    skills: [["Python", /python|jupyter/], ["Machine Learning", /machine learning|predictive model|xgboost|lightgbm/], ["XGBoost", /xgboost/], ["LightGBM", /lightgbm/],
      ["Logistic Regression", /logistic regression/], ["Feature Engineering", /feature engineering/], ["RFM / CLV / Churn", /\brfm\b|lifetime value|churn/]] },
  { name: "Apps & Business", icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><path d="M7 7h.01M7 17h.01"/></svg>',
    skills: [["SAP Build Apps", /build apps/], ["Business Analysis", /business analy|business process|business requirement/], ["Agile & Jira", /jira|agile|kanban/],
      ["Stakeholder Collaboration", /stakeholder|cross-functional|collaborat/], ["Process Improvement", /process improvement|process management|process analysis/]] },
];
const textOf = {
  exp: (x) => [x.role, x.summary, x.div, ...x.detail.sections.flatMap((s) => [s.text, ...(s.list || []), ...(s.chips || [])])].join(" ").toLowerCase(),
  proj: (p) => [p.title, p.summary, ...p.tools, ...(p.method || []).flatMap((m) => [m.t, ...(m.d || [])])].join(" ").toLowerCase(),
  cert: (c) => [c.title, ...(c.skills || [])].join(" ").toLowerCase(),
};
(function skills() {
  const box = $("skillGroups"), use = $("skillUse");
  SKILL_GROUPS.forEach((g) => {
    const s = el("div", "sg", `<h3>${g.icon}${esc(g.name)}</h3>`), c = el("div", "chips");
    g.skills.forEach(([name, re]) => { const b = el("button", "skill", esc(name)); b.type = "button"; b.setAttribute("aria-pressed", false);
      b.addEventListener("click", () => { box.querySelectorAll(".skill").forEach((x) => x.setAttribute("aria-pressed", x === b)); showUse(name, re); }); c.appendChild(b); });
    s.appendChild(c); box.appendChild(s);
  });
  function showUse(name, re) {
    const hits = [
      ...EXPERIENCE.filter((x) => re.test(textOf.exp(x))).map((x) => ({ kind: "Work", title: x.role, sub: `${x.org} · ${x.date}`, img: x.logo, go: () => { document.querySelectorAll(".exp-tab")[EXPERIENCE.indexOf(x)].click(); $("experience").scrollIntoView(); } })),
      ...PROJECTS.filter((p) => re.test(textOf.proj(p))).map((p) => ({ kind: "Project", title: p.title, sub: p.cat, img: P_IMG(p.id + "-t"), go: () => openProject(p) })),
      ...CERTS.filter((c) => re.test(textOf.cert(c))).map((c) => ({ kind: "Cert", title: c.title, sub: `${c.issuer} · ${c.date}`, img: `./assets/certs/${c.id}-t.jpg`, go: () => openCert(c) })),
    ];
    use.innerHTML = `<h3>${esc(name)}</h3><p class="su-count">Used in ${hits.length} ${hits.length === 1 ? "place" : "places"}</p>`;
    hits.forEach((h) => { const b = el("button", "su-item", `<img src="${h.img}" alt=""><span><b>${esc(h.title)}</b><small>${esc(h.sub)}</small></span><span class="su-kind">${h.kind}</span>`);
      b.type = "button"; b.addEventListener("click", h.go); use.appendChild(b); });
    if (!hits.length) use.appendChild(el("p", "su-hint", "Practised through coursework and daily work."));
  }
  box.querySelector(".skill").click();   // tampilkan contoh pertama
})();

/* ---------- Pendidikan ---------- */
(function education() {
  const grid = $("eduGrid");
  Object.values(EDU_DETAILS).forEach((d) => {
    const ph = d.photos?.[0];
    const c = el("article", "edu reveal", `<div class="edu-img"><img src="${ph[0]}" alt="${esc(ph[1])}" loading="lazy" style="${ph[2] === "contain" ? "object-fit:contain;background:#fff" : ph[2] ? `object-position:${ph[2]}` : ""}"></div>
      <div class="edu-body"><div class="edu-top"><img src="${d.logo}" alt=""><span class="edu-kicker">${esc(d.kicker)}</span></div>
      <h3>${esc(d.title)}</h3><p class="edu-sub">${esc(d.sub)}</p></div>`);
    const body = c.querySelector(".edu-body"); body.appendChild(metaRow(d.meta));
    const b = el("button", "btn btn-ghost btn-sm", `View details ${ICON.arrow}`); b.type = "button"; b.addEventListener("click", () => openEdu(d)); body.appendChild(b);
    grid.appendChild(c);
  });
  watchReveal();
})();
function openEdu(d) {
  const w = el("div", "m-pad");
  w.appendChild(el("div", "ed-head", `<img src="${d.logo}" alt=""><div><span class="m-kicker">${esc(d.kicker)}</span><h2 id="mTitle" style="margin:4px 0 2px">${esc(d.title)}</h2><div class="ed-org">${esc(d.sub)}</div></div>`));
  w.firstChild.lastChild.appendChild(metaRow(d.meta));
  if (d.photos?.length) { const g = el("div", "m-gallery");
    d.photos.forEach(([src, cap, pos]) => { const b = el("button", null, `<img src="${src}" alt="${esc(cap)}" class="${pos === "contain" ? "fit" : ""}" style="${pos && pos !== "contain" ? `object-position:${pos}` : ""}">`);
      b.type = "button"; b.title = cap; b.addEventListener("click", () => zoom(src, cap)); g.appendChild(b); });
    w.appendChild(g); }
  w.appendChild(sections(d.sections));
  openModal(w);
}

/* ---------- Sertifikat ---------- */
(function certs() {
  const list = $("certList"), tabs = $("certTabs"); let cat = "All";
  ["All", ...CERT_CATS].forEach((c) => { const n = c === "All" ? CERTS.length : CERTS.filter((x) => x.cat === c).length;
    const b = el("button", "filter", `${esc(c)}<i>${n}</i>`); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", c === cat);
    b.addEventListener("click", () => { cat = c; tabs.querySelectorAll(".filter").forEach((t) => t.setAttribute("aria-selected", t === b)); render(); }); tabs.appendChild(b); });
  function render() {
    list.innerHTML = "";
    CERTS.filter((c) => cat === "All" || c.cat === cat).forEach((c, k) => {
      const b = el("button", "cert", `<img src="./assets/certs/${c.id}-t.jpg" alt=""><span class="cert-info"><b>${esc(c.title)}</b><small>${esc(c.issuer)} · ${esc(c.date)}</small></span><span class="cert-go">${ICON.arrow}</span>`);
      b.type = "button"; b.style.animationDelay = k * 30 + "ms"; b.addEventListener("click", () => openCert(c)); list.appendChild(b);
    });
  }
  render();
})();
function openCert(c) {
  const w = el("div", "cert-m");
  const f = el("button", "fig", `<img src="./assets/certs/${c.id}.jpg" alt="${esc(c.title)} certificate">`); f.type = "button"; f.addEventListener("click", () => zoom(`./assets/certs/${c.id}.jpg`, c.title));
  w.appendChild(f);
  const info = el("div");
  info.appendChild(el("div", "ed-head", `<img src="${CERT_LOGO[c.logo]}" alt=""><div><span class="m-kicker">Issued ${esc(c.date)}</span><h2 id="mTitle" style="margin:4px 0 2px;font-size:1.35rem">${esc(c.title)}</h2><div class="ed-org">${esc(c.issuer)}</div></div>`));
  const secs = [];
  if (c.learn?.length) secs.push({ label: "What I learned", list: c.learn });
  if (c.skills?.length) secs.push({ label: "Skills", chips: c.skills });
  if (c.cred) secs.push({ label: "Credential ID", text: c.cred });
  info.appendChild(sections(secs));
  const l = el("div", "m-links"); l.style.marginTop = "20px";
  if (c.verify) { const a = el("a", "btn btn-primary btn-sm", `Show credential ${ICON.ext}`); a.href = c.verify; a.target = "_blank"; a.rel = "noopener"; l.appendChild(a); }
  if (c.pdf) { const a = el("a", "btn btn-ghost btn-sm", `View PDF ${ICON.doc}`); a.href = `./assets/certs/${c.id}.pdf`; a.target = "_blank"; a.rel = "noopener"; l.appendChild(a); }
  if (l.children.length) info.appendChild(l);
  w.appendChild(info);
  openModal(w);
}

/* ---------- Kontak: kirim lewat aplikasi email (situs statis), salin email ---------- */
const EMAIL = "inneandarinii@gmail.com";
$("cForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target.elements, name = f.name.value.trim(), mail = f.email.value.trim(), msg = f.message.value.trim(), note = $("cNote");
  const bad = [[f.name, !name], [f.email, !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)], [f.message, !msg]];
  bad.forEach(([x, b]) => x.classList.toggle("bad", b));
  if (bad.some(([, b]) => b)) { note.className = "c-note"; note.textContent = "Please fill in your name, a valid email and a message."; return; }
  location.href = `mailto:${EMAIL}?subject=${encodeURIComponent("Portfolio message from " + name)}&body=${encodeURIComponent(`${msg}\n\n${name}\n${mail}`)}`;
  note.className = "c-note ok"; note.textContent = "Opening your email app… thank you for reaching out!";
});
$("copyEmail").addEventListener("click", async (e) => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText(EMAIL); b.textContent = "Copied"; b.classList.add("done"); } catch { b.textContent = "Copy"; }
  setTimeout(() => { b.textContent = "Copy"; b.classList.remove("done"); }, 1800);
});

/* ==========================================================
   COVER: animasi pembuka
   Waktu (detik sejak halaman dibuka) mengatur intro; posisi scroll di .cover-track
   mengatur kartu menutup menjadi tumpukan lalu turun saat pindah ke halaman berikutnya.
   ========================================================== */
(function cover() {
  const track = $("coverTrack"), deck = $("cvDeck"), title = $("cvTitle"), head = title.parentElement, foot = $("cvFoot"), cue = $("cvCue");
  if (!track) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CFG = { wordsAt: .15, wordGap: .07, flyAt: .55, flyDur: .6, stackAt: 1.05, fanAt: 1.45, fanDur: .9, tagsAt: 2.1, footAt: 2.35 };
  const TAGS = [["SQL", "#d9577f", 1, -1], ["Tableau", "#e98aa5", 5, 1], ["Python", "#c27a8e", 0, 1], ["Power BI", "#e27396", 6, -1]]; // teks, warna, kartu ke-, sisi

  // judul: pecah jadi kata
  const words = [];
  const split = (node) => [...node.childNodes].forEach((n) => {
    if (n.nodeType === 3) { const f = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((t) => { if (!t) return; if (/^\s+$/.test(t)) f.appendChild(document.createTextNode(" ")); else { const w = el("span", "w"); w.textContent = t; words.push(w); f.appendChild(w); } });
      n.replaceWith(f); }
    else if (n.nodeType === 1 && n.tagName !== "BR") split(n);
  });
  split(title);

  // kartu proyek (7 kartu, yang tengah paling depan)
  const list = PROJECTS.slice(0, 7), n = list.length, mid = (n - 1) / 2;
  const cards = list.map((p) => {
    const b = el("button", "cv-card", `<img src="${P_IMG(p.id + "-t")}" alt=""><span>${esc(p.title.length > 34 ? p.title.slice(0, 32) + "…" : p.title)}<small>${esc(p.cat)}</small></span>`);
    b.type = "button"; b.setAttribute("aria-label", "Open project: " + p.title); b.addEventListener("click", () => openProject(p)); deck.appendChild(b); return b;
  });
  const tags = TAGS.map(([t, c, , side]) => { const g = el("span", "cv-tag" + (side > 0 ? " r" : ""), esc(t)); g.style.background = c; deck.appendChild(g); return g; });
  let hover = -1;
  cards.forEach((c, i) => { c.addEventListener("pointerenter", () => hover = i); c.addEventListener("pointerleave", () => hover = -1); c.addEventListener("focus", () => hover = i); c.addEventListener("blur", () => hover = -1); });

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const eo = (t) => 1 - Math.pow(1 - t, 3);                         // ease out
  const eob = (t) => { const c = 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }; // ease out dengan sedikit pantulan
  const sm = (t) => t * t * (3 - 2 * t);
  const t0 = performance.now();
  let wordsShown = 0, tagsOn = false, footOn = false, lift = cards.map(() => 0);

  function frame(now) {
    requestAnimationFrame(frame);
    const t = reduce ? 99 : (now - t0) / 1000;
    const W = deck.clientWidth, H = deck.clientHeight;
    const cw = Math.round(clamp(Math.min(W * .135, H * .52), 96, 190));
    deck.style.setProperty("--cw", cw + "px");

    // scroll: 0 di awal track, 1 saat cover selesai
    const r = track.getBoundingClientRect(), span = track.offsetHeight - innerHeight;
    const sp = clamp(-r.top / Math.max(1, span));
    const close = sm(clamp(sp / .5));                 // kipas menutup
    const leave = sm(clamp((sp - .45) / .55));        // tumpukan turun dan memudar

    // judul kata demi kata
    while (wordsShown < words.length && t >= CFG.wordsAt + wordsShown * CFG.wordGap) words[wordsShown++].classList.add("on");
    head.style.transform = `translateY(${(-leave * 60).toFixed(1)}px)`;
    head.style.opacity = (1 - leave).toFixed(3);

    // intro kartu
    const fly = eo(clamp((t - CFG.flyAt) / CFG.flyDur));
    const fan = eob(clamp((t - CFG.fanAt) / CFG.fanDur)) * (1 - close);
    const gap = Math.min(cw * .8, (W - cw * 1.3) / (n - 1));
    cards.forEach((c, i) => {
      const o = i - mid, isMid = i === Math.round(mid);
      const appear = isMid ? 1 : clamp((t - CFG.stackAt - Math.abs(o) * .06) / .25);
      const st = o * 5;                                // sedikit bergeser saat bertumpuk
      let x = st * (1 - fan) + o * gap * fan;
      let y = Math.abs(o) * Math.abs(o) * cw * .045 * fan + (isMid ? (1 - fly) * H * .9 : 0);
      let rot = o * 2 * (1 - fan) + o * 4.5 * fan + (isMid ? (1 - fly) * -14 : 0);
      lift[i] += ((hover === i && fan > .95 ? 1 : 0) - lift[i]) * .18;
      y -= lift[i] * cw * .1;
      const sc = (1 - leave * .25) * (1 + lift[i] * .04);
      y += leave * H * .35;
      c.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(rot * (1 - lift[i])).toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      c.style.opacity = ((isMid ? clamp(fly * 3) : appear) * (1 - leave)).toFixed(3);
      c.style.zIndex = 50 - Math.round(Math.abs(o) * 2) + (hover === i ? 20 : 0);
      c.tabIndex = fan > .5 ? 0 : -1;
    });

    // label skill menempel di kartu
    const showTags = t >= CFG.tagsAt && close < .3 && leave === 0;
    TAGS.forEach(([, , ci, side], k) => {
      const o = ci - mid, x = o * gap * fan + side * cw * .32, y = Math.abs(o) * Math.abs(o) * cw * .045 * fan - cw * .7;
      tags[k].style.left = `calc(50% + ${x.toFixed(1)}px)`; tags[k].style.top = `calc(50% + ${y.toFixed(1)}px)`;
      tags[k].style.translate = side > 0 ? "-100% 0" : "0 0";
    });
    if (showTags !== tagsOn) { tagsOn = showTags;
      tags.forEach((g, k) => tagsOn ? setTimeout(() => tagsOn && g.classList.add("on"), reduce ? 0 : k * 110) : g.classList.remove("on")); }
    if (!footOn && t >= CFG.footAt) { footOn = true; foot.classList.add("on"); cue.classList.add("on"); }
    foot.style.opacity = footOn ? (1 - clamp(sp / .3)).toFixed(3) : "";
    cue.style.opacity = footOn ? (1 - clamp(sp / .15)).toFixed(3) : "";
  }
  requestAnimationFrame(frame);
})();


/* ==========================================================
   ANIMASI PER HALAMAN
   ========================================================== */
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Judul tiap halaman muncul kata demi kata, abu-abu lalu gelap (seperti cover) */
document.querySelectorAll(".sec-head h2").forEach((h) => {
  const walk = (node) => [...node.childNodes].forEach((n) => {
    if (n.nodeType === 3) { const f = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((t) => { if (!t) return; if (/^\s+$/.test(t)) f.appendChild(document.createTextNode(" ")); else { const w = el("span", "hw"); w.textContent = t; f.appendChild(w); } });
      n.replaceWith(f); } else if (n.nodeType === 1) walk(n); });
  walk(h); h.querySelectorAll(".hw").forEach((w, i) => w.style.transitionDelay = (.12 + i * .06) + "s");
});

/* About: kartu peran melebar saat dipilih (referensi "expanding cards"), berganti otomatis pelan */
(function pillars() {
  const box = document.querySelector(".pillars"); if (!box) return;
  const ps = [...box.querySelectorAll(".pillar")]; let cur = 0, hold = false, timer;
  ps.forEach((p, i) => { p.tabIndex = 0; p.insertAdjacentHTML("beforeend", `<span class="p-go" aria-hidden="true">${ICON.arrow}</span>`);
    const go = () => set(i); p.addEventListener("pointerenter", () => { hold = true; go(); }); p.addEventListener("focus", go); p.addEventListener("click", go); });
  box.addEventListener("pointerleave", () => hold = false);
  const set = (i) => { cur = i; ps.forEach((p, k) => p.classList.toggle("on", k === i)); };
  // skill: tampil 3 dulu, sisanya lewat tombol +N
  box.querySelectorAll(".tags").forEach((t) => { const xs = [...t.children]; if (xs.length <= 3) return;
    xs.slice(3).forEach((x) => x.hidden = true);
    const more = el("button", "tag-more", `+${xs.length - 3}`); more.type = "button"; more.setAttribute("aria-expanded", "false");
    more.addEventListener("click", (e) => { e.stopPropagation(); const open = more.getAttribute("aria-expanded") !== "true";
      xs.slice(3).forEach((x) => x.hidden = !open); more.textContent = open ? "Show less" : `+${xs.length - 3}`; more.setAttribute("aria-expanded", open); });
    t.appendChild(more); });
  set(0); box.classList.add("expand");
  new IntersectionObserver(([e]) => { clearInterval(timer); if (e.isIntersecting && !RM) timer = setInterval(() => { if (!hold) set((cur + 1) % ps.length); }, 3800); }, { threshold: .4 }).observe(box);
})();

/* Proyek: tiap kartu naik pelan di tempatnya sendiri saat pertama terlihat (tidak saling menutupi) */
(function projectReveal() {
  const grid = $("projGrid"); if (!grid || RM) return;
  const seen = new IntersectionObserver((es) => es.filter((e) => e.isIntersecting).forEach((e, k) => {
    seen.unobserve(e.target); e.target.classList.remove("wait");
    e.target.animate([{ opacity: 0, transform: "translateY(20px)" }, { opacity: 1, transform: "none" }],
      { duration: 450, delay: k * 70, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
  }), { threshold: .08 });
  [...grid.children].forEach((c) => { c.classList.add("wait"); seen.observe(c); });
})();

/* Skill & pendidikan: muncul berurutan saat terlihat */
document.querySelectorAll(".skill").forEach((s, i) => s.style.setProperty("--k", i));
document.querySelectorAll(".edu").forEach((s, i) => s.style.setProperty("--k", i));

/* ==========================================================
   PENGUNJUNG: pop-up kanan atas + catat kunjungan
   Kunjungan dikirim ke /api/visit (Vercel Function) → Google Sheet milik Inne.
   Buka situs dengan ?me=1 sekali agar kunjungan sendiri tidak ikut tercatat (?me=0 untuk membatalkan).
   ========================================================== */
const VISITOR = { popup: true, delay: 2600, endpoint: "/api/visit" };
(function visitor() {
  const qs = new URLSearchParams(location.search);
  try { if (qs.get("me") === "1") localStorage.setItem("ia_me", "1"); if (qs.get("me") === "0") localStorage.removeItem("ia_me"); } catch (e) {}
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  const isMe = store("ia_me") === "1";
  let id = store("ia_vid"); if (!id) { id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); store("ia_vid", id); }
  const first = !sessionStorage.getItem("ia_seen"); sessionStorage.setItem("ia_seen", "1");
  const visits = +(store("ia_visits") || 0) + (first ? 1 : 0); if (first) store("ia_visits", visits);
  const base = { visitor: id, visits, page: location.pathname + location.hash, referrer: document.referrer ? new URL(document.referrer).hostname : "",
    screen: `${screen.width}x${screen.height}`, lang: navigator.language, tz: Intl.DateTimeFormat().resolvedOptions().timeZone };
  const send = (extra) => isMe ? Promise.resolve(null) :
    fetch(VISITOR.endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...base, ...extra }), keepalive: true })
      .then((r) => r.ok ? r.json() : null).catch(() => null);

  const geo = first ? send({ type: "visit" }) : Promise.resolve(null);
  if (!VISITOR.popup) return;

  // tombol kecil di kanan atas untuk membuka pop-up kapan saja
  const pill = el("button", "visit-pill", `<span aria-hidden="true">💗</span> Rate my portfolio`);
  pill.type = "button"; document.body.appendChild(pill);
  let lastGeo = null, box = null;
  const showPill = (on) => pill.classList.toggle("on", on);
  pill.addEventListener("click", () => openPop(lastGeo));
  geo.then((g) => { lastGeo = g;
    if (!store("ia_named")) setTimeout(() => openPop(g), VISITOR.delay); else setTimeout(() => showPill(true), 1200); });

  function openPop(g) {
    if (box) return; showPill(false);
    const place = g && (g.city || g.country) ? [g.city, regionName(g.country)].filter(Boolean).join(", ") : "";
    box = el("aside", "visit-pop", `
      <button class="vp-x" type="button" aria-label="Close">×</button>
      <div class="vp-hi"><span class="vp-wave" aria-hidden="true">👋</span><div>
        <b>Hi${place ? `, visitor from ${esc(place)}` : " there"}!</b>
        <p>${visits > 1 ? `Welcome back! It really makes me happy to see you here again 💗` : "Thank you for visiting my portfolio. It really makes me happy 💗"}</p></div></div>
      <form class="vp-form"><label>How do you like my portfolio?</label>
        <div class="vp-stars" role="radiogroup" aria-label="Rating">${[1, 2, 3, 4, 5].map((n) => `<button type="button" role="radio" aria-checked="false" aria-label="${n} star${n > 1 ? "s" : ""}" data-n="${n}">★</button>`).join("")}<span class="vp-rate"></span></div>
        <textarea name="note" rows="2" maxlength="300" placeholder="Any feedback? (optional)"></textarea>
        <input name="name" maxlength="80" placeholder="Your name (optional)" autocomplete="name">
        <div class="vp-row"><button class="btn btn-primary btn-sm" type="submit">Send feedback</button><button class="vp-skip" type="button">Maybe later</button></div></form>`);
    box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Welcome");
    document.body.appendChild(box); requestAnimationFrame(() => box.classList.add("on"));
    const me = box, close = () => { me.classList.remove("on"); setTimeout(() => { me.remove(); if (box === me) box = null; showPill(true); }, 400); };
    box.querySelector(".vp-x").onclick = close; box.querySelector(".vp-skip").onclick = close;
    const LABEL = ["", "Needs work", "Okay", "Good", "Great", "Love it!"];
    let rating = 0; const stars = [...box.querySelectorAll(".vp-stars button")], lab = box.querySelector(".vp-rate");
    const paint = (n) => stars.forEach((b, k) => b.classList.toggle("on", k < n));
    stars.forEach((b) => { const n = +b.dataset.n;
      b.onmouseenter = () => { paint(n); lab.textContent = LABEL[n]; };
      b.onclick = () => { rating = n; stars.forEach((x) => x.setAttribute("aria-checked", x === b)); paint(n); lab.textContent = LABEL[n]; box.querySelector(".vp-form").classList.remove("need"); }; });
    box.querySelector(".vp-stars").onmouseleave = () => { paint(rating); lab.textContent = LABEL[rating]; };
    box.querySelector("form").addEventListener("submit", (e) => { e.preventDefault();
      const f = new FormData(e.target), name = String(f.get("name") || "").trim(), note = String(f.get("note") || "").trim();
      if (!rating && !note) { e.target.classList.add("need"); lab.textContent = "Tap a star to rate"; return; }
      send({ type: "feedback", rating, name, note }); store("ia_named", "1");
      box.querySelector(".vp-form").innerHTML = `<p class="vp-thanks">Thank you${name ? `, <b>${esc(name)}</b>` : ""}! 💗 Your feedback means a lot to me.</p>`;
      setTimeout(close, 4000); });
  }
  function regionName(c) { try { return c ? new Intl.DisplayNames(["en"], { type: "region" }).of(c) : ""; } catch (e) { return c; } }
})();
