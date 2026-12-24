/**
 * Google Apps Script untuk mencatat pengunjung portfolio ke Google Sheet.
 * Cara pasang: lihat tracking/PANDUAN.md.
 *
 * 1. Ganti TRACK_KEY di bawah dengan kata sandi bebas (harus sama dengan TRACK_KEY di Vercel).
 * 2. (Opsional) Isi NOTIFY_EMAIL kalau mau dapat email setiap ada pengunjung yang mengirim feedback.
 */
const TRACK_KEY = "GANTI-DENGAN-KATA-SANDI-BEBAS";
const NOTIFY_EMAIL = "";            // contoh: "emailkamu@gmail.com", kosongkan kalau tidak mau
const TIMEZONE = "Asia/Jakarta";

const HEADERS = ["Time (WIB)", "Type", "Rating", "Name", "Feedback", "City", "Region", "Country",
  "Device", "Browser", "OS", "Came from", "Page", "Screen", "Language", "Visitor timezone", "Visitor ID", "Visit #"];

function doPost(e) {
  let d = {};
  try { d = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false }); }
  if (d.key !== TRACK_KEY) return out({ ok: false });

  const sheet = getSheet();
  const time = Utilities.formatDate(new Date(), TIMEZONE, "yyyy-MM-dd HH:mm:ss");
  sheet.appendRow([time, d.type, d.rating ? "★".repeat(d.rating) + " (" + d.rating + "/5)" : "", d.name, d.note, d.city, d.region, d.country,
    d.device, d.browser, d.os, d.referrer || "(direct)", d.page, d.screen, d.lang, d.tz, d.visitor, d.visits]);

  if (d.type === "feedback" && NOTIFY_EMAIL) {
    MailApp.sendEmail(NOTIFY_EMAIL, "Portfolio feedback" + (d.rating ? ": " + d.rating + "/5 ★" : ""),
      (d.name || "Someone") + " from " + ([d.city, d.country].filter(String).join(", ") || "unknown location") +
      " (" + d.device + ") left feedback at " + time + " WIB.\n\nRating: " + (d.rating ? "★".repeat(d.rating) + " " + d.rating + "/5" : "-") +
      "\nFeedback: " + (d.note || "-"));
  }
  return out({ ok: true });
}

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName("Visitors");
  if (!sh) {
    sh = ss.insertSheet("Visitors");
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
  }
  return sh;
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
