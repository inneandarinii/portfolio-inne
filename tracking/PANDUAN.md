# Panduan pasang pelacak pengunjung

Pelacak ini mencatat setiap kunjungan ke Google Sheet milikmu. Yang tercatat adalah waktu, kota, provinsi, negara, jenis perangkat, browser, asal pengunjung (misalnya linkedin.com), serta rating bintang, feedback, dan nama **kalau pengunjung mau mengisinya** di pop-up.

Website tidak bisa mengetahui nama atau email pengunjung secara otomatis. Browser memblokirnya demi privasi.

Kamu cukup memasangnya sekali, sekitar 10 menit.

## 1. Buat Google Sheet dan Apps Script

1. Buka https://sheets.new lalu beri nama, misalnya **Portfolio Visitors**.
2. Di menu atas, pilih **Extensions → Apps Script**.
3. Hapus semua isi editor, lalu tempel seluruh isi file `tracking/apps-script.gs`.
4. Di baris `const TRACK_KEY = "GANTI-DENGAN-KATA-SANDI-BEBAS";`, ganti teksnya dengan kata sandi buatanmu, misalnya `inne-portfolio-2026-xyz`. Catat kata sandi ini.
5. (Opsional) Isi `NOTIFY_EMAIL` dengan Gmail-mu kalau mau dapat email setiap ada pengunjung yang mengirim rating atau feedback.
6. Klik **Save** (ikon disket).
7. Klik **Deploy → New deployment**. Di ikon roda gigi, pilih **Web app**, lalu isi:
   - Execute as: **Me**
   - Who has access: **Anyone**
8. Klik **Deploy**, lalu **Authorize access**. Pilih akun Google-mu. Kalau muncul "Google hasn't verified this app", klik **Advanced → Go to ... (unsafe)**. Ini aman karena script-nya milikmu sendiri.
9. Salin **Web app URL** yang muncul. Bentuknya seperti `https://script.google.com/macros/s/AKfy.../exec`.

## 2. Isi Environment Variables di Vercel

1. Buka https://vercel.com, pilih project portfolio-mu, lalu buka **Settings → Environment Variables**.
2. Tambahkan dua variabel ini (Environment: Production, Preview, Development):
   - `SHEET_WEBHOOK_URL` = Web app URL dari langkah 1.9
   - `TRACK_KEY` = kata sandi yang sama dengan langkah 1.4
3. Klik **Save**.

## 3. Upload ke GitHub

1. Upload isi zip seperti biasa. **Folder `api` wajib ikut terupload** karena di dalamnya ada `visit.js`, yaitu pencatatnya.
2. Folder `tracking` tidak dipakai oleh website. Boleh ikut terupload, boleh juga tidak.
3. Vercel akan deploy otomatis. Kalau tidak, buka **Deployments → ... → Redeploy**. Langkah ini wajib setelah Environment Variables diisi.

## 4. Supaya kunjunganmu sendiri tidak tercatat

Di setiap browser atau HP yang kamu pakai, buka website-mu sekali dengan tambahan `?me=1`, misalnya:
`https://portfolio-inneandarini.vercel.app/?me=1`

Kalau mau dibatalkan, buka sekali dengan `?me=0`.

## 5. Lihat hasilnya

Buka Google Sheet-mu. Tab **Visitors** akan muncul sendiri setelah kunjungan pertama. Arti tiap kolom **Type**:
- `visit` = ada yang membuka website.
- `feedback` = pengunjung memberi rating bintang dan/atau feedback (kolom **Rating**, **Feedback**, **Name**).

**Visitor ID** sama untuk browser yang sama, jadi kamu bisa tahu kalau seseorang kembali lagi. Lihat juga kolom **Visit #**.

## Catatan

- Lokasi diperkirakan dari IP, biasanya akurat sampai tingkat kota. Kalau pengunjung memakai VPN atau data seluler, kotanya bisa berbeda.
- Bot dan crawler (Google, LinkedIn preview, dan sejenisnya) tidak dicatat.
- Pop-up muncul otomatis setiap kali website dibuka, sampai pengunjung mengirim feedback. Setelah itu yang tampil hanya tombol "Rate my portfolio" di kanan atas. Untuk mematikan pop-up tapi tetap mencatat kunjungan, ubah `popup: true` menjadi `popup: false` di `app.js` (cari `const VISITOR`).
