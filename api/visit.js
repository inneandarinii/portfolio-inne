// Vercel Function: mencatat kunjungan portfolio.
// Lokasi (kota/negara) dibaca dari header geolokasi Vercel, lalu dikirim ke Google Sheet
// lewat Google Apps Script (lihat tracking/apps-script.gs dan tracking/PANDUAN.md).
// Environment variables di Vercel: SHEET_WEBHOOK_URL dan TRACK_KEY.

const dec = (v) => { try { return v ? decodeURIComponent(v) : ""; } catch { return v || ""; } };
const clip = (v, n = 120) => String(v || "").replace(/[\r\n\t]/g, " ").slice(0, n);

function parseUA(ua = "") {
  const device = /iPad|Tablet/i.test(ua) ? "Tablet" : /Mobi|Android|iPhone/i.test(ua) ? "Mobile" : "Desktop";
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "Samsung Internet"
    : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Other";
  const os = /Windows/.test(ua) ? "Windows" : /iPhone|iPad|iOS/.test(ua) ? "iOS" : /Mac OS X/.test(ua) ? "macOS"
    : /Android/.test(ua) ? "Android" : /Linux/.test(ua) ? "Linux" : "Other";
  const bot = /bot|crawl|spider|preview|facebookexternalhit|slurp|headless/i.test(ua);
  return { device, browser, os, bot };
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ ok: false });

  const h = req.headers;
  const geo = {
    city: dec(h["x-vercel-ip-city"]),
    region: dec(h["x-vercel-ip-country-region"]),
    country: dec(h["x-vercel-ip-country"]),
  };
  let body = req.body || {};
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  const ua = parseUA(h["user-agent"]);

  const row = {
    key: process.env.TRACK_KEY || "",
    type: ["intro", "feedback"].includes(body.type) ? body.type : "visit",
    rating: Math.max(0, Math.min(5, Number(body.rating) || 0)) || "",
    visitor: clip(body.visitor, 40),
    visits: Number(body.visits) || 1,
    name: clip(body.name, 80),
    note: clip(body.note, 300),
    city: geo.city, region: geo.region, country: geo.country,
    device: ua.device, browser: ua.browser, os: ua.os,
    referrer: clip(body.referrer, 200), page: clip(body.page, 120),
    screen: clip(body.screen, 20), lang: clip(body.lang, 20), tz: clip(body.tz, 40),
  };

  if (!ua.bot && process.env.SHEET_WEBHOOK_URL) {
    try {
      await fetch(process.env.SHEET_WEBHOOK_URL, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(row), redirect: "follow",
      });
    } catch (e) { /* jangan ganggu pengunjung kalau Sheet sedang tidak bisa dihubungi */ }
  }
  // Hanya kota dan negara yang dikembalikan ke browser pengunjung (untuk sapaan pop-up)
  return res.status(200).json({ ok: true, city: geo.city, country: geo.country });
};
