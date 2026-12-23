// ======================================================================
// DAFTAR EMAIL ADMIN & DATA AWAL (SEED MASTER DATA KE CLOUDFLARE D1)
// ======================================================================

// Super Admin - Akses penuh
const SUPER_ADMIN_EMAILS = [
  'lpkinsanjaya@gmail.com',
  'yumenoboken@gmail.com',
  'calonmaou@gmail.com'
];

// Admin / Pimpinan - Bisa akses halaman admin (Rekap Keuangan, Pendaftaran, Rekap Online, Kelola Guru & Program)
const ADMIN_EMAILS = [
  'lpkinsanjaya@gmail.com',
  'yumenoboken@gmail.com',
  'elsasidamawarniut@gmail.com',
  'zilisaje@gmail.com',
  'calonmaou@gmail.com'
];

// Data awal Program & Kelas (otomatis di-seed sekali ke tabel D1 master_program saat pertama kali jalan)
const DEFAULT_MASTER_PROGRAMS = [
  { nama_program: "bimbel", daftar_kelas: ["Kelas 1", "Kelas 2", "Kelas 3", "Kelas 4", "Kelas 5", "Kelas 6", "Kelas 7", "Kelas 8", "Kelas 9"] },
  { nama_program: "bahasa inggris", daftar_kelas: ["Beginner", "Intermediate", "Upper Intermediate", "Advanced"] },
  { nama_program: "bahasa arab", daftar_kelas: ["Iqra + B Arab Dasar"] },
  { nama_program: "komputer", daftar_kelas: ["SD", "SMP", "SMA"] },
  { nama_program: "calistung", daftar_kelas: ["Baca + Tulis + Hitung"] },
  { nama_program: "menggambar & mewarnai", daftar_kelas: ["Gambar + Warna"] },
  { nama_program: "desain grafis", daftar_kelas: ["Kelas Dasar"] }
];

// Data awal Guru & Email (otomatis di-seed sekali ke tabel D1 master_guru saat pertama kali jalan)
const DEFAULT_MASTER_GURU = [
  { nama: "Agun Ikhsan Ramadhan", email: "agunikhsan114@gmail.com", programs: ["bimbel", "bahasa arab"], is_non_guru: 0 },
  { nama: "Usniatun Sudiarsih, SH", email: "usniatun25@gmail.com", programs: ["bimbel", "calistung"], is_non_guru: 0 },
  { nama: "Meli Gustiani", email: "gustianimeli970@gmail.com", programs: ["bimbel"], is_non_guru: 0 },
  { nama: "Ildatun Nazila S.E", email: "ildanazila15@gmail.com", programs: ["bimbel"], is_non_guru: 0 },
  { nama: "Tri Zahara, S.Pd", email: "tzaharasyaputri@gmail.com", programs: ["bahasa inggris"], is_non_guru: 0 },
  { nama: "Wasaluwa", email: "salwamansyur@gmail.com", programs: ["bahasa inggris"], is_non_guru: 0 },
  { nama: "Rifa Delvin Satria Vigo", email: "rifadelvinsatriavigo@gmail.com", programs: ["bahasa inggris"], is_non_guru: 0 },
  { nama: "Ayu Nurhasanah, S.Sos", email: "ayunurhasanah1707@gmail.com", programs: ["bahasa arab"], is_non_guru: 0 },
  { nama: "Nova Damayanti", email: "novadamayanti850@gmail.com", programs: ["komputer"], is_non_guru: 0 },
  { nama: "Futria Tamasari S.Hum", email: "uthiuthi1130@gmail.com", programs: ["menggambar & mewarnai"], is_non_guru: 0 },
  { nama: "M Raehan Aditio", email: "mraehanaditio11@gmail.com", programs: ["desain grafis"], is_non_guru: 0 },
  { nama: "Natasya Wulandari", email: "natasyaawulandarii2@gmail.com", programs: [], is_non_guru: 1 }
];

function isSuperAdminEmail(email) {
  const clean = String(email || "").toLowerCase().trim();
  return !!clean && SUPER_ADMIN_EMAILS.some(e => e.toLowerCase().trim() === clean);
}

function isAdminEmail(email) {
  const clean = String(email || "").toLowerCase().trim();
  return !!clean && (ADMIN_EMAILS.some(e => e.toLowerCase().trim() === clean) || isSuperAdminEmail(clean));
}

let masterTablesReady = false;

async function ensureMasterTables(env, forceCheck = false) {
  if (masterTablesReady && !forceCheck) return;

  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS pengaturan_meta (
      key TEXT PRIMARY KEY,
      value TEXT
    )
  `).run();

  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS master_program (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nama_program TEXT UNIQUE NOT NULL,
      daftar_kelas TEXT NOT NULL,
      created_at DATETIME DEFAULT (datetime('now', '+7 hours'))
    )
  `).run();

  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS master_guru (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nama TEXT NOT NULL,
      email TEXT NOT NULL,
      programs TEXT NOT NULL,
      is_non_guru INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT (datetime('now', '+7 hours'))
    )
  `).run();

  const seeded = await env.DB.prepare(
    "SELECT value FROM pengaturan_meta WHERE key = 'master_seeded_v1'"
  ).first();

  if (!seeded) {
    for (const p of DEFAULT_MASTER_PROGRAMS) {
      await env.DB.prepare(
        "INSERT OR IGNORE INTO master_program (nama_program, daftar_kelas) VALUES (?, ?)"
      ).bind(p.nama_program, JSON.stringify(p.daftar_kelas)).run();
    }

    const existingGuruCount = await env.DB.prepare("SELECT COUNT(*) as count FROM master_guru").first();
    if (!existingGuruCount || Number(existingGuruCount.count) === 0) {
      for (const g of DEFAULT_MASTER_GURU) {
        await env.DB.prepare(
          "INSERT INTO master_guru (nama, email, programs, is_non_guru) VALUES (?, ?, ?, ?)"
        ).bind(g.nama, g.email.toLowerCase().trim(), JSON.stringify(g.programs), g.is_non_guru ? 1 : 0).run();
      }
    }

    await env.DB.prepare(
      "INSERT OR REPLACE INTO pengaturan_meta (key, value) VALUES ('master_seeded_v1', '1')"
    ).run();
  }

  masterTablesReady = true;
}

export default {
  async fetch(request, env) {
    // 1. SETTING CORS (Biar nggak diblokir Browser)
    // WAJIB nambahin X-Admin-Email di sini biar browser ngizinin header ini lewat
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS, DELETE",
      "Access-Control-Allow-Headers": "Content-Type, X-Admin-Email",
    };

    // Handle request "salaman" dari browser
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    // ==============================================================
    // 🛡️ 2. GLOBAL SATPAM (CEK EMAIL KE ADMIN + DATABASE D1 MASTER_GURU)
    // ==============================================================
    // Kalau request-nya BUKAN GET (artinya POST, DELETE, PUT dll buat ngubah data)
    // KECUALI untuk pendaftaran, absensi siswa, absensi karyawan, dan upload foto (publik boleh submit)
    const url = new URL(request.url);
    const publicPostEndpoints = [
      "/api/pendaftaran-online", 
      "/api/absensi", 
      "/api/absensi-karyawan", 
      "/api/upload-foto-absensi"
    ];

    if (request.method !== "GET" && !publicPostEndpoints.includes(url.pathname)) {
      const userEmail = (request.headers.get("X-Admin-Email") || "").toLowerCase().trim();

      let isAuthorized = isAdminEmail(userEmail);
      if (userEmail && !isAuthorized) {
        await ensureMasterTables(env);
        const guruRow = await env.DB.prepare(
          "SELECT id FROM master_guru WHERE LOWER(TRIM(email)) = ? LIMIT 1"
        ).bind(userEmail).first();
        isAuthorized = !!guruRow;
      }

      if (!userEmail || !isAuthorized) {
        return new Response(JSON.stringify({
          success: false,
          error: "Akses Ditolak!",
          message: "Email Anda tidak terdaftar sebagai Admin atau Guru aktif!"
        }), {
          status: 403, // 403 Forbidden (Nggak Boleh Lewat)
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }
    }
    // ==============================================================

    // url sudah di-declare di atas

    try {
      // ✅ 1. GET KELAS (HANYA YANG ADA SISWA) - SEMUA ORANG BOLEH AKSES
      if (request.method === "GET" && url.pathname === "/api/kelas") {
        const { results } = await env.DB.prepare(`
          SELECT k.*
          FROM kelas k
          WHERE EXISTS (
            SELECT 1 
            FROM absensi a 
            WHERE a.kelas = k.nama_kelas
          )
          ORDER BY k.program, k.nama_kelas
        `).all();

        return Response.json(results, { headers: corsHeaders });
      }

      // ✅ 2. POST / UPDATE KELAS - HANYA ADMIN
      if (request.method === "POST" && url.pathname === "/api/kelas") {
        const data = await request.json();

        const existing = await env.DB.prepare(
          "SELECT * FROM kelas WHERE nama_kelas = ?"
        ).bind(data.nama_kelas).first();

        if (existing) {
          await env.DB.prepare(`
            UPDATE kelas 
            SET program = ?, guru = ?, jadwal = ?
            WHERE nama_kelas = ?
          `).bind(data.program, data.guru, data.jadwal, data.nama_kelas).run();

          return Response.json({
            success: true,
            message: "Kelas diperbarui"
          }, { headers: corsHeaders });
        }

        const info = await env.DB.prepare(`
          INSERT INTO kelas (program, nama_kelas, guru, jadwal)
          VALUES (?, ?, ?, ?)
        `).bind(data.program, data.nama_kelas, data.guru, data.jadwal).run();

        return Response.json({
          success: true,
          id: info.lastRowId
        }, { headers: corsHeaders });
      }

      // ✅ 3. TAMBAH SISWA - HANYA ADMIN
      if (request.method === "POST" && url.pathname === "/api/submit") {
        const data = await request.json();
        let jadwal = "";

        if (data.jadwal_custom) {
          try {
            const parsed = JSON.parse(data.jadwal_custom);
            jadwal = parsed.map(j => `${j.hari} (${j.jam})`).join(", ");
          } catch {
            jadwal = "";
          }
        } else {
          jadwal = `${data.hari || ""} (${data.jam || ""})`;
        }

        await env.DB.prepare(`
          INSERT INTO absensi (nama_siswa, program, kelas, guru, jadwal)
          VALUES (?, ?, ?, ?, ?)
        `).bind(data.nama_siswa, data.program, data.kelas, data.guru, jadwal).run();

        return Response.json({ success: true }, { headers: corsHeaders });
      }

      // ✅ 4. GET DASHBOARD - SEMUA ORANG BOLEH AKSES
      if (request.method === "GET" && url.pathname === "/api/data") {
        const { results } = await env.DB.prepare(`
          SELECT * FROM absensi ORDER BY waktu_input DESC
        `).all();

        const cleaned = results.map(r => ({
          ...r,
          jadwal: r.jadwal === "CUSTOM_SCHEDULE" ? "" : r.jadwal
        }));

        return Response.json(cleaned, { headers: corsHeaders });
      }

      // ✅ 5. DELETE SISWA - HANYA ADMIN
      if (request.method === "POST" && url.pathname === "/api/delete") {
        const { id } = await request.json();
        await env.DB.prepare(`DELETE FROM absensi WHERE id = ?`).bind(id).run();
        return Response.json({ success: true }, { headers: corsHeaders });
      }

      // ✅ 6. GET SISWA BY KELAS - SEMUA ORANG BOLEH AKSES
      if (request.method === "GET" && url.pathname === "/api/siswa-by-kelas") {
        const kelas = url.searchParams.get("kelas");
        const { results } = await env.DB.prepare(`
          SELECT id, nama_siswa FROM absensi WHERE kelas = ? ORDER BY nama_siswa
        `).bind(kelas).all();

        return Response.json(results, { headers: corsHeaders });
      }

      // ✅ 7. GET ABSENSI BY KELAS + BULAN - SEMUA ORANG BOLEH AKSES
      if (request.method === "GET" && url.pathname === "/api/absensi-by-kelas") {
        const kelas = url.searchParams.get("kelas");
        let bulan = url.searchParams.get("bulan") || new Date().toISOString().slice(0, 7);

        const { results } = await env.DB.prepare(`
          SELECT ad.siswa_id, ad.pertemuan_ke, ad.status
          FROM absensi_detail ad
          JOIN absensi a ON ad.siswa_id = a.id
          WHERE a.kelas = ? AND (ad.bulan = ? OR ad.bulan IS NULL)
        `).bind(kelas, bulan).all();

        return Response.json(results, { headers: corsHeaders });
      }

      // ✅ GET DAFTAR GURU - SEMUA ORANG BOLEH AKSES
      if (request.method === "GET" && url.pathname === "/api/guru") {
        const { results } = await env.DB.prepare(`
          SELECT DISTINCT guru FROM absensi WHERE guru IS NOT NULL AND guru != '' ORDER BY guru
        `).all();
        return Response.json(results, { headers: corsHeaders });
      }

      // ✅ GET SISWA BERDASARKAN GURU - SEMUA ORANG BOLEH AKSES
      if (request.method === "GET" && url.pathname === "/api/siswa-by-guru") {
        const guru = url.searchParams.get("guru");
        const { results } = await env.DB.prepare(`
          SELECT id, nama_siswa, kelas FROM absensi WHERE guru = ? ORDER BY nama_siswa
        `).bind(guru).all();
        return Response.json(results, { headers: corsHeaders });
      }

      // ✅ GET JADWAL BERDASARKAN GURU - SEMUA ORANG BOLEH AKSES
      if (request.method === "GET" && url.pathname === "/api/jadwal-by-guru") {
        const guru = url.searchParams.get("guru");
        const { results } = await env.DB.prepare(`
          SELECT DISTINCT jadwal FROM absensi WHERE guru = ? AND jadwal IS NOT NULL AND jadwal != '' ORDER BY jadwal
        `).bind(guru).all();
        return Response.json(results, { headers: corsHeaders });
      }

      // ✅ GET ABSENSI BERDASARKAN GURU - SEMUA ORANG BOLEH AKSES
      if (request.method === "GET" && url.pathname === "/api/absensi-by-guru") {
        const guru = url.searchParams.get("guru");
        let bulan = url.searchParams.get("bulan") || new Date().toISOString().slice(0, 7);

        const { results } = await env.DB.prepare(`
          SELECT ad.siswa_id, ad.pertemuan_ke, ad.status
          FROM absensi_detail ad
          JOIN absensi a ON ad.siswa_id = a.id
          WHERE a.guru = ? AND (ad.bulan = ? OR ad.bulan IS NULL)
        `).bind(guru, bulan).all();
        return Response.json(results, { headers: corsHeaders });
      }

      // ✅ GET SISWA BERDASARKAN GURU + JADWAL - SEMUA ORANG BOLEH AKSES
      if (request.method === "GET" && url.pathname === "/api/siswa-by-jadwal") {
        const guru = url.searchParams.get("guru");
        const jadwal = url.searchParams.get("jadwal");

        const { results } = await env.DB.prepare(`
          SELECT id, nama_siswa, kelas, jadwal FROM absensi WHERE guru = ? AND jadwal = ? ORDER BY nama_siswa
        `).bind(guru, jadwal).all();
        return Response.json(results, { headers: corsHeaders });
      }

      // ✅ 8. ABSENSI BULK (SUPER STABLE) - HANYA ADMIN
      if (request.method === "POST" && url.pathname === "/api/absensi-bulk") {
        const data = await request.json();
        const stmtInsert = env.DB.prepare(`
          INSERT INTO absensi_detail (siswa_id, pertemuan_ke, status, bulan) VALUES (?, ?, ?, ?)
        `);
        const stmtUpdate = env.DB.prepare(`
          UPDATE absensi_detail SET status = ? WHERE siswa_id = ? AND pertemuan_ke = ? AND bulan = ?
        `);

        for (const item of data) {
          const bulan = item.bulan || new Date().toISOString().slice(0, 7);
          try {
            const update = await stmtUpdate.bind(item.status, item.siswa_id, item.pertemuan_ke, bulan).run();
            if (update.meta.changes === 0) {
              await stmtInsert.bind(item.siswa_id, item.pertemuan_ke, item.status, bulan).run();
            }
          } catch (err) {
            console.error("Error absensi:", err);
          }
        }
        return Response.json({ success: true }, { headers: corsHeaders });
      }

      // ✅ 9. SAVE TANGGAL PERTEMUAN - HANYA ADMIN
      if (request.method === "POST" && url.pathname === "/api/tanggal-pertemuan") {
        const data = await request.json();
        for (const item of data) {
          await env.DB.prepare(`
            DELETE FROM tanggal_pertemuan WHERE jadwal = ? AND bulan = ? AND pertemuan_ke = ?
          `).bind(item.jadwal, item.bulan, item.pertemuan_ke).run();

          await env.DB.prepare(`
            INSERT INTO tanggal_pertemuan (jadwal, bulan, pertemuan_ke, tanggal) VALUES (?, ?, ?, ?)
          `).bind(item.jadwal, item.bulan, item.pertemuan_ke, item.tanggal).run();
        }
        return Response.json({ success: true }, { headers: corsHeaders });
      }

      // ✅ 10. GET TANGGAL - SEMUA ORANG BOLEH AKSES
      if (request.method === "GET" && url.pathname === "/api/tanggal-pertemuan") {
        const jadwal = url.searchParams.get("jadwal");
        const bulan = url.searchParams.get("bulan");

        const { results } = await env.DB.prepare(`
          SELECT pertemuan_ke, tanggal FROM tanggal_pertemuan WHERE jadwal = ? AND bulan = ?
        `).bind(jadwal, bulan).all();
        return Response.json(results, { headers: corsHeaders });
      }

      // ✅ 11. EDIT SISWA - HANYA ADMIN
      if (request.method === "POST" && url.pathname === "/api/edit") {
        const data = await request.json();

        const jadwalClean = data.jadwal === "CUSTOM_SCHEDULE" ? "" : data.jadwal;

        await env.DB.prepare(`
          UPDATE absensi
          SET nama_siswa = ?, program = ?, kelas = ?, guru = ?, jadwal = ?
          WHERE id = ?
        `).bind(data.nama_siswa, data.program, data.kelas, data.guru, jadwalClean, data.id).run();

        return Response.json({ success: true }, { headers: corsHeaders });
      }

      // ✅ 12. SETUP DATABASE PENDAFTARAN ONLINE
      if (request.method === "GET" && url.pathname === "/api/setup-db") {
        await env.DB.prepare(`
          CREATE TABLE IF NOT EXISTS pendaftaran_online (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nama_lengkap TEXT,
            jenis_kelamin TEXT,
            nisn TEXT,
            nik TEXT,
            tempat_lahir TEXT,
            tanggal_lahir TEXT,
            agama TEXT,
            alamat TEXT,
            kewarganegaraan TEXT,
            penerima_kps TEXT,
            no_kps TEXT,
            nama_ibu TEXT,
            pekerjaan_ibu TEXT,
            penghasilan_ibu TEXT,
            tahun_lahir_ibu TEXT,
            nama_ayah TEXT,
            pekerjaan_ayah TEXT,
            penghasilan_ayah TEXT,
            tahun_lahir_ayah TEXT,
            nama_wali TEXT,
            pekerjaan_wali TEXT,
            penghasilan_wali TEXT,
            tahun_lahir_wali TEXT,
            program TEXT,
            kelas TEXT,
            waktu_belajar TEXT,
            no_handphone TEXT,
            status TEXT DEFAULT 'Belum Lunas',
            waktu_daftar DATETIME DEFAULT (datetime('now', '+7 hours'))
          )
        `).run();
        
        // Coba tambahkan kolom baru jika belum ada (ignore error jika sudah ada)
        try { await env.DB.prepare(`ALTER TABLE pendaftaran_online ADD COLUMN kelas TEXT`).run(); } catch(e) {}
        try { await env.DB.prepare(`ALTER TABLE pendaftaran_online ADD COLUMN pas_foto_key TEXT`).run(); } catch(e) {}
        try { await env.DB.prepare(`ALTER TABLE pendaftaran_online ADD COLUMN kartu_keluarga_key TEXT`).run(); } catch(e) {}
        try { await env.DB.prepare(`ALTER TABLE absensi ADD COLUMN status_spp TEXT DEFAULT 'Belum Lunas'`).run(); } catch(e) {}
        try { await env.DB.prepare(`ALTER TABLE absensi ADD COLUMN format_absen INTEGER DEFAULT 12`).run(); } catch(e) {}
        try { await env.DB.prepare(`ALTER TABLE absensi_detail ADD COLUMN tanggal TEXT`).run(); } catch(e) {}

        // UNIQUE index untuk mendukung UPSERT pada absensi_detail (mencegah data hilang)
        try { await env.DB.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS idx_absensi_detail_unique ON absensi_detail(siswa_id, pertemuan_ke)`).run(); } catch(e) {}

        await env.DB.prepare(`
          CREATE TABLE IF NOT EXISTS laporan_draft (
            siswa_id TEXT,
            user_email TEXT,
            draft_data TEXT,
            PRIMARY KEY(siswa_id, user_email)
          )
        `).run();

        // Tabel Absensi Karyawan
        await env.DB.prepare(`
          CREATE TABLE IF NOT EXISTS absensi_karyawan (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL,
            nama TEXT NOT NULL,
            tanggal TEXT NOT NULL,
            sesi INTEGER DEFAULT 1,
            status TEXT DEFAULT 'Hadir',
            jam_masuk TEXT,
            jam_pulang TEXT,
            keterangan TEXT,
            foto_masuk_key TEXT,
            foto_pulang_key TEXT,
            lat_masuk REAL,
            lng_masuk REAL,
            lat_pulang REAL,
            lng_pulang REAL,
            edited_by TEXT,
            edit_note TEXT,
            created_at TEXT DEFAULT (datetime('now', '+7 hours'))
          )
        `).run();

        // Tabel Kategori Latihan Soal
        await env.DB.prepare(`
          CREATE TABLE IF NOT EXISTS latihan_kategori (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nama_kategori TEXT UNIQUE NOT NULL,
            created_at DATETIME DEFAULT (datetime('now', '+7 hours'))
          )
        `).run();

        // Tabel Soal Latihan
        await env.DB.prepare(`
          CREATE TABLE IF NOT EXISTS latihan_soal (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            kategori_id INTEGER NOT NULL,
            pertanyaan TEXT NOT NULL,
            opsi_a TEXT NOT NULL,
            opsi_b TEXT NOT NULL,
            opsi_c TEXT NOT NULL,
            opsi_d TEXT NOT NULL,
            kunci_jawaban TEXT NOT NULL,
            pembahasan TEXT,
            created_at DATETIME DEFAULT (datetime('now', '+7 hours')),
            FOREIGN KEY (kategori_id) REFERENCES latihan_kategori(id) ON DELETE CASCADE
          )
        `).run();

        // Tabel Rekap Keuangan
        await env.DB.prepare(`
          CREATE TABLE IF NOT EXISTS rekap_keuangan (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            tanggal TEXT NOT NULL,
            keterangan TEXT NOT NULL,
            jenis TEXT NOT NULL,
            nominal INTEGER NOT NULL,
            metode TEXT DEFAULT 'cash',
            email_penginput TEXT,
            waktu_input DATETIME DEFAULT (datetime('now', '+7 hours'))
          )
        `).run();

        // Tambah kolom metode jika belum ada (untuk database yang sudah ada)
        try { await env.DB.prepare(`ALTER TABLE rekap_keuangan ADD COLUMN metode TEXT DEFAULT 'cash'`).run(); } catch(e) {}

        // Siapkan & seed tabel Master Program dan Master Guru
        await ensureMasterTables(env, true);

        return Response.json({ success: true, message: "Semua tabel berhasil disiapkan!" }, { headers: corsHeaders });
      }

      // ✅ 13. POST PENDAFTARAN ONLINE (PUBLIK)
      if (request.method === "POST" && url.pathname === "/api/pendaftaran-online") {
        const contentType = request.headers.get("content-type") || "";
        let dataObj = {};
        let pasFotoKey = null;
        let kkKey = null;

        if (contentType.includes("multipart/form-data")) {
            const formData = await request.formData();
            
            const pasFotoFile = formData.get("pas_foto") || formData.get("foto_siswa") || formData.get("foto");
            if (pasFotoFile && pasFotoFile.size > 0) {
                const ext = (pasFotoFile.name || "").split('.').pop() || "jpg";
                pasFotoKey = `pasfoto-${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;
                await env.BUCKET.put(pasFotoKey, await pasFotoFile.arrayBuffer(), {
                  httpMetadata: { contentType: pasFotoFile.type || "image/jpeg" }
                });
            }

            const kkFile = formData.get("kartu_keluarga") || formData.get("foto_kk") || formData.get("kk");
            if (kkFile && kkFile.size > 0) {
                const ext = (kkFile.name || "").split('.').pop() || "jpg";
                kkKey = `kk-${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;
                await env.BUCKET.put(kkKey, await kkFile.arrayBuffer(), {
                  httpMetadata: { contentType: kkFile.type || "image/jpeg" }
                });
            }

            for (const [key, value] of formData.entries()) {
                if (typeof value === 'string') {
                    dataObj[key] = value;
                }
            }
        } else {
            dataObj = await request.json();
        }

        try {
          await env.DB.prepare(`
            INSERT INTO pendaftaran_online (
              nama_lengkap, jenis_kelamin, nisn, nik, tempat_lahir, tanggal_lahir, agama, alamat, kewarganegaraan, 
              penerima_kps, no_kps, nama_ibu, pekerjaan_ibu, penghasilan_ibu, tahun_lahir_ibu, nama_ayah, 
              pekerjaan_ayah, penghasilan_ayah, tahun_lahir_ayah, nama_wali, pekerjaan_wali, penghasilan_wali, 
              tahun_lahir_wali, program, kelas, waktu_belajar, no_handphone, status, waktu_daftar, pas_foto_key, kartu_keluarga_key
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Belum Lunas', datetime('now', '+7 hours'), ?, ?)
          `).bind(
            dataObj.nama_lengkap || "", dataObj.jenis_kelamin || "", dataObj.nisn || "", dataObj.nik || "", dataObj.tempat_lahir || "",
            dataObj.tanggal_lahir || "", dataObj.agama || "", dataObj.alamat || "", dataObj.kewarganegaraan || "", dataObj.penerima_kps || "",
            dataObj.no_kps || "", dataObj.nama_ibu || "", dataObj.pekerjaan_ibu || "", dataObj.penghasilan_ibu || "", dataObj.tahun_lahir_ibu || "",
            dataObj.nama_ayah || "", dataObj.pekerjaan_ayah || "", dataObj.penghasilan_ayah || "", dataObj.tahun_lahir_ayah || "",
            dataObj.nama_wali || "", dataObj.pekerjaan_wali || "", dataObj.penghasilan_wali || "", dataObj.tahun_lahir_wali || "",
            dataObj.program || "", dataObj.kelas || "", dataObj.waktu_belajar || "", dataObj.no_handphone || "",
            pasFotoKey, kkKey
          ).run();
        } catch (dbError) {
          // If the columns don't exist yet, we can catch it here and give a helpful message
          if (dbError.message && dbError.message.includes('has no column')) {
             return Response.json({ success: false, error: "Database belum diupdate! Silakan jalankan /api/setup-db dari browser Anda terlebih dahulu." }, { status: 500, headers: corsHeaders });
          }
          throw dbError;
        }

        // TRIGGER ONESIGNAL PUSH NOTIFICATION
        try {
            const ONE_SIGNAL_APP_ID = "ba38a67c-b19b-420e-8df6-fbacb19bf98e"; // App ID dari OneSignal
            // API Key diambil dari Environment Variables (Secrets) di Cloudflare Dashboard agar aman
            const ONE_SIGNAL_REST_API_KEY = env.ONE_SIGNAL_REST_API_KEY; 
            
            if (ONE_SIGNAL_REST_API_KEY) {
                await fetch('https://onesignal.com/api/v1/notifications', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json; charset=utf-8',
                        'Authorization': `Basic ${ONE_SIGNAL_REST_API_KEY}`
                    },
                    body: JSON.stringify({
                        app_id: ONE_SIGNAL_APP_ID,
                        headings: { "en": "Pendaftaran Baru LKP", "id": "Pendaftaran Baru LKP" },
                        contents: { "en": "Ada formulir pendaftaran baru yang masuk, segera cek di Rekap Online!", "id": "Ada formulir pendaftaran baru yang masuk, segera cek di Rekap Online!" },
                        filters: [
                            {"field": "tag", "key": "role", "relation": "=", "value": "admin"}
                        ]
                    })
                });
            }
        } catch (pushErr) {
            console.log("Gagal mengirim push notification OneSignal:", pushErr);
        }

        return Response.json({ success: true, message: "Pendaftaran berhasil dikirim!" }, { headers: corsHeaders });
      }

      // ✅ 14. GET COUNT PENDAFTARAN ONLINE (BUAT NOTIFIKASI)
      if (request.method === "GET" && url.pathname === "/api/pendaftaran-online/count") {
        const result = await env.DB.prepare(`SELECT COUNT(*) as count FROM pendaftaran_online WHERE status = 'Belum Lunas'`).first();
        return Response.json({ count: result ? result.count : 0 }, { headers: corsHeaders });
      }

      // ✅ 15. GET SEMUA PENDAFTARAN ONLINE (ADMIN)
      if (request.method === "GET" && url.pathname === "/api/pendaftaran-online") {
        const { results } = await env.DB.prepare(`SELECT * FROM pendaftaran_online ORDER BY waktu_daftar DESC`).all();
        const mappedResults = results.map(r => ({
          ...r,
          foto_siswa: r.pas_foto_key,
          foto_kk: r.kartu_keluarga_key
        }));
        return Response.json(mappedResults, { headers: corsHeaders });
      }

      // ✅ 16. UPDATE STATUS PENDAFTARAN ONLINE (ADMIN)
      if (request.method === "POST" && url.pathname === "/api/pendaftaran-online/status") {
        const data = await request.json();
        await env.DB.prepare(`UPDATE pendaftaran_online SET status = ? WHERE id = ?`).bind(data.status, data.id).run();
        return Response.json({ success: true }, { headers: corsHeaders });
      }

      // ✅ 17. DELETE PENDAFTARAN ONLINE (ADMIN)
      if (request.method === "POST" && url.pathname === "/api/pendaftaran-online/delete") {
        const { id } = await request.json();
        await env.DB.prepare(`DELETE FROM pendaftaran_online WHERE id = ?`).bind(id).run();
        return Response.json({ success: true }, { headers: corsHeaders });
      }

      // ✅ 18. SIMPAN ABSENSI SISWA LENGKAP (API BARU - UPSERT STRATEGY)
      if (request.method === "POST" && url.pathname === "/api/save-absensi-siswa") {
        const data = await request.json();
        
        // 1. Update status SPP dan format absen
        await env.DB.prepare(`
          UPDATE absensi SET status_spp = ?, format_absen = ? WHERE id = ?
        `).bind(data.status_spp || 'Belum Lunas', data.format_absen || 12, data.siswa_id).run();

        // 2. Cek apakah ini RESET (pertemuan kosong = admin sengaja reset)
        if (!data.pertemuan || data.pertemuan.length === 0) {
          // Reset: hapus semua detail absensi siswa ini
          await env.DB.prepare(`DELETE FROM absensi_detail WHERE siswa_id = ?`).bind(data.siswa_id).run();
        } else {
          // Upsert setiap pertemuan (AMAN, tidak menghapus data lama)
          const stmtUpsert = env.DB.prepare(`
            INSERT INTO absensi_detail (siswa_id, pertemuan_ke, status, tanggal)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(siswa_id, pertemuan_ke) DO UPDATE SET
              status = excluded.status,
              tanggal = excluded.tanggal
          `);
          for (const p of data.pertemuan) {
            await stmtUpsert.bind(data.siswa_id, p.ke, p.status || '', p.tanggal || '').run();
          }

          // Hapus pertemuan di luar format (misal: format=8, hapus pertemuan 9-12)
          const maxPertemuan = data.format_absen || 12;
          await env.DB.prepare(`
            DELETE FROM absensi_detail WHERE siswa_id = ? AND pertemuan_ke > ?
          `).bind(data.siswa_id, maxPertemuan).run();
        }
        
        return Response.json({ success: true, message: "Absensi berhasil disimpan ke Server!" }, { headers: corsHeaders });
      }

      // ✅ 19. AMBIL ABSENSI SISWA LENGKAP (API BARU)
      if (request.method === "GET" && url.pathname === "/api/get-absensi-siswa") {
        const siswa_id = url.searchParams.get("siswa_id");
        
        const siswa = await env.DB.prepare(`SELECT status_spp, format_absen FROM absensi WHERE id = ?`).bind(siswa_id).first();
        const { results } = await env.DB.prepare(`SELECT pertemuan_ke, status, tanggal FROM absensi_detail WHERE siswa_id = ? ORDER BY pertemuan_ke ASC`).bind(siswa_id).all();

        return Response.json({
          status_spp: siswa ? (siswa.status_spp || 'Belum Lunas') : 'Belum Lunas',
          format_absen: siswa ? (siswa.format_absen || 12) : 12,
          pertemuan: results || []
        }, { headers: corsHeaders });
      }

      // ✅ 20. SIMPAN DRAF LAPORAN (BERDASARKAN EMAIL + SISWA)
      if (request.method === "POST" && url.pathname === "/api/save-laporan-draft") {
        const data = await request.json();
        const userEmail = request.headers.get("X-Admin-Email");
        if (!userEmail) return Response.json({ error: "Email diperlukan" }, { status: 400, headers: corsHeaders });

        await env.DB.prepare(`
          INSERT INTO laporan_draft (siswa_id, user_email, draft_data)
          VALUES (?, ?, ?)
          ON CONFLICT(siswa_id, user_email) DO UPDATE SET draft_data = excluded.draft_data
        `).bind(data.siswa_id, userEmail, JSON.stringify(data.draft_data)).run();

        return Response.json({ success: true }, { headers: corsHeaders });
      }

      // ✅ 21. AMBIL DRAF LAPORAN (BERDASARKAN EMAIL + SISWA)
      if (request.method === "GET" && url.pathname === "/api/get-laporan-draft") {
        const siswa_id = url.searchParams.get("siswa_id");
        const userEmail = request.headers.get("X-Admin-Email");
        if (!userEmail) return Response.json({ error: "Email diperlukan" }, { status: 400, headers: corsHeaders });

        const draft = await env.DB.prepare(`
          SELECT draft_data FROM laporan_draft WHERE siswa_id = ? AND user_email = ?
        `).bind(siswa_id, userEmail).first();

        if (draft && draft.draft_data) {
          return Response.json({ draft_data: JSON.parse(draft.draft_data) }, { headers: corsHeaders });
        }
        return Response.json({ draft_data: null }, { headers: corsHeaders });
      }

      // ==========================================
      // FITUR ABSENSI KARYAWAN
      // ==========================================

      // ✅ 22. UPLOAD FOTO ABSENSI KE R2
      if (request.method === "POST" && url.pathname === "/api/upload-foto-absensi") {
        const data = await request.json();
        const base64Data = data.base64_data; // Format: "data:image/jpeg;base64,..."
        
        if (!base64Data) return Response.json({ error: "No image data" }, { status: 400, headers: corsHeaders });
        
        const base64Content = base64Data.split(',')[1];
        if (!base64Content) return Response.json({ error: "Invalid base64 format" }, { status: 400, headers: corsHeaders });

        const binaryString = atob(base64Content);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }

        const key = `absensi-${Date.now()}-${Math.random().toString(36).substring(7)}.jpg`;
        
        await env.BUCKET.put(key, bytes.buffer, {
          httpMetadata: { contentType: "image/jpeg" }
        });

        // Buat public URL, di R2 worker tidak langsung punya public URL kecuali disetup.
        // Kita simpan key-nya saja, nanti client yang akses via endpoint Worker jika perlu, 
        // ATAU kita layani GET foto via Worker.
        return Response.json({ success: true, key: key }, { headers: corsHeaders });
      }

      // ✅ 23. GET FOTO DARI R2 (Opsional, untuk menampilkan foto)
      if (request.method === "GET" && (url.pathname.startsWith("/api/foto-absensi/") || url.pathname.startsWith("/uploads/"))) {
        const key = url.pathname.split("/").pop();
        const object = await env.BUCKET.get(key);

        if (object === null) {
          return new Response("Not Found", { status: 404, headers: corsHeaders });
        }

        const headers = new Headers();
        object.writeHttpMetadata(headers);
        headers.set("etag", object.httpEtag);
        for (const [k, v] of Object.entries(corsHeaders)) {
          headers.set(k, v);
        }

        return new Response(object.body, {
          headers,
        });
      }

      // ✅ 24. POST ABSENSI KARYAWAN (Self Service)
      if (request.method === "POST" && url.pathname === "/api/absensi-karyawan") {
        const data = await request.json();
        
        // Cek apakah data untuk tanggal & sesi ini & email ini sudah ada
        const existing = await env.DB.prepare(`
          SELECT id, keterangan FROM absensi_karyawan 
          WHERE email = ? AND tanggal = ? AND sesi = ?
        `).bind(data.email, data.tanggal, data.sesi).first();

        if (existing) {
          // Update (biasanya untuk Absen Pulang)
          await env.DB.prepare(`
            UPDATE absensi_karyawan 
            SET status = ?, jam_pulang = ?, keterangan = ?, foto_pulang_key = ?, lat_pulang = ?, lng_pulang = ?
            WHERE id = ?
          `).bind(
            data.status || 'Hadir', 
            data.jam_pulang || null, 
            data.keterangan || existing.keterangan || null, 
            data.foto_pulang_key || null, 
            data.lat_pulang || null, 
            data.lng_pulang || null, 
            existing.id
          ).run();
        } else {
          // Insert baru (Absen Masuk)
          await env.DB.prepare(`
            INSERT INTO absensi_karyawan (
              email, nama, tanggal, sesi, status, jam_masuk, keterangan, foto_masuk_key, lat_masuk, lng_masuk
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).bind(
            data.email, data.nama, data.tanggal, data.sesi, data.status || 'Hadir',
            data.jam_masuk || null, data.keterangan || null, data.foto_masuk_key || null,
            data.lat_masuk || null, data.lng_masuk || null
          ).run();
        }

        return Response.json({ success: true, message: "Absensi berhasil disimpan!" }, { headers: corsHeaders });
      }

      // ✅ 25. GET ABSENSI HARI INI (Untuk Pimpinan & Data Diri)
      if (request.method === "GET" && url.pathname === "/api/absensi-karyawan/hari-ini") {
        const tanggal = url.searchParams.get("tanggal") || new Date().toISOString().slice(0, 10); // Format YYYY-MM-DD local? Sebaiknya dari parameter
        const email = url.searchParams.get("email"); // Jika ada, filter by email (untuk card self service)

        let query = `SELECT * FROM absensi_karyawan WHERE tanggal = ?`;
        let params = [tanggal];

        if (email) {
          query += ` AND email = ?`;
          params.push(email);
        }

        query += ` ORDER BY email, sesi`;

        const { results } = await env.DB.prepare(query).bind(...params).all();
        return Response.json(results, { headers: corsHeaders });
      }

      // ✅ 26. GET RIWAYAT ABSENSI KARYAWAN (Untuk Karyawan ybs / Semua)
      if (request.method === "GET" && url.pathname === "/api/absensi-karyawan") {
        const email = url.searchParams.get("email");
        let bulan = url.searchParams.get("bulan"); // Format YYYY-MM

        if (!bulan) bulan = new Date().toISOString().slice(0, 7);

        let query = `SELECT * FROM absensi_karyawan WHERE tanggal LIKE ?`;
        let params = [`${bulan}%`];

        if (email) {
          query += ` AND email = ?`;
          params.push(email);
        }

        query += ` ORDER BY tanggal DESC, sesi DESC`;

        const { results } = await env.DB.prepare(query).bind(...params).all();
        return Response.json(results, { headers: corsHeaders });
      }

      // ✅ 27. GET REKAP BULANAN (Untuk Pimpinan)
      if (request.method === "GET" && url.pathname === "/api/absensi-karyawan/rekap") {
        let bulan = url.searchParams.get("bulan"); // Format YYYY-MM
        if (!bulan) bulan = new Date().toISOString().slice(0, 7);

        // Menghitung Hadir, Izin, Sakit, Alpha per Karyawan (di bulan tsb)
        // Jika sesi lebih dari 1 per hari, apakah dihitung per sesi atau per hari?
        // Sesuai implementasi biasa, dihitung per data (per sesi).
        const { results } = await env.DB.prepare(`
          SELECT 
            email,
            nama,
            SUM(CASE WHEN status = 'Hadir' THEN 1 ELSE 0 END) as total_hadir,
            SUM(CASE WHEN status = 'Izin' THEN 1 ELSE 0 END) as total_izin,
            SUM(CASE WHEN status = 'Sakit' THEN 1 ELSE 0 END) as total_sakit,
            SUM(CASE WHEN status = 'Alpha' THEN 1 ELSE 0 END) as total_alpha
          FROM absensi_karyawan
          WHERE tanggal LIKE ?
          GROUP BY email, nama
          ORDER BY nama
        `).bind(`${bulan}%`).all();

        return Response.json(results, { headers: corsHeaders });
      }

      // ✅ 28. PUT (EDIT) ABSENSI (PIMPINAN & ADMIN)
      if (request.method === "PUT" && url.pathname.startsWith("/api/absensi-karyawan/")) {
        const userEmail = request.headers.get("X-Admin-Email");
        if (!ADMIN_EMAILS.includes(userEmail)) {
          return Response.json({ success: false, error: "Akses Ditolak!", message: "Hanya Admin & Pimpinan yang bisa mengedit absensi!" }, { status: 403, headers: corsHeaders });
        }

        const id = url.pathname.split("/").pop();
        const data = await request.json();

        await env.DB.prepare(`
          UPDATE absensi_karyawan 
          SET status = ?, edit_note = ?, edited_by = ?
          WHERE id = ?
        `).bind(data.status, data.edit_note, userEmail, id).run();

        return Response.json({ success: true, message: "Absensi berhasil diperbarui oleh Pimpinan." }, { headers: corsHeaders });
      }

      // ✅ 29. DELETE ABSENSI (PIMPINAN & ADMIN)
      if (request.method === "DELETE" && url.pathname.startsWith("/api/absensi-karyawan/")) {
        const userEmail = request.headers.get("X-Admin-Email");
        if (!ADMIN_EMAILS.includes(userEmail)) {
          return Response.json({ success: false, error: "Akses Ditolak!", message: "Hanya Admin & Pimpinan yang bisa menghapus absensi!" }, { status: 403, headers: corsHeaders });
        }

        const id = url.pathname.split("/").pop();

        await env.DB.prepare(`
          DELETE FROM absensi_karyawan 
          WHERE id = ?
        `).bind(id).run();

        return Response.json({ success: true, message: "Data absensi berhasil dihapus." }, { headers: corsHeaders });
      }

      // ✅ 30. GET KATEGORI LATIHAN - SEMUA ORANG BOLEH AKSES
      if (request.method === "GET" && url.pathname === "/api/latihan-kategori") {
        const { results } = await env.DB.prepare(`
          SELECT * FROM latihan_kategori ORDER BY nama_kategori
        `).all();
        return Response.json(results, { headers: corsHeaders });
      }

      // ✅ 31. POST KATEGORI LATIHAN - HANYA ADMIN
      if (request.method === "POST" && url.pathname === "/api/latihan-kategori") {
        const data = await request.json();
        if (!data.nama_kategori || !data.nama_kategori.trim()) {
          return Response.json({ success: false, error: "Nama kategori harus diisi" }, { status: 400, headers: corsHeaders });
        }
        const cleanName = data.nama_kategori.trim();
        
        const existing = await env.DB.prepare("SELECT * FROM latihan_kategori WHERE nama_kategori = ?").bind(cleanName).first();
        if (existing) {
          return Response.json({ success: false, error: "Kategori sudah terdaftar" }, { status: 400, headers: corsHeaders });
        }
        
        const info = await env.DB.prepare(`
          INSERT INTO latihan_kategori (nama_kategori) VALUES (?)
        `).bind(cleanName).run();
        
        return Response.json({ success: true, id: info.lastRowId }, { headers: corsHeaders });
      }

      // ✅ 32. DELETE KATEGORI LATIHAN - HANYA ADMIN
      if (request.method === "POST" && url.pathname === "/api/latihan-kategori/delete") {
        const { id } = await request.json();
        // Hapus semua soal terkait kategori ini terlebih dahulu (untuk mendukung cascade delete di SQLite)
        await env.DB.prepare(`DELETE FROM latihan_soal WHERE kategori_id = ?`).bind(id).run();
        await env.DB.prepare(`DELETE FROM latihan_kategori WHERE id = ?`).bind(id).run();
        return Response.json({ success: true }, { headers: corsHeaders });
      }

      // ✅ 33. GET SOAL LATIHAN - SEMUA ORANG BOLEH AKSES
      if (request.method === "GET" && url.pathname === "/api/latihan-soal") {
        const kategori_id = url.searchParams.get("kategori_id");
        let query = "SELECT s.*, k.nama_kategori FROM latihan_soal s JOIN latihan_kategori k ON s.kategori_id = k.id";
        let params = [];
        if (kategori_id) {
          query += " WHERE s.kategori_id = ?";
          params.push(kategori_id);
        }
        query += " ORDER BY s.id ASC";
        
        const { results } = await env.DB.prepare(query).bind(...params).all();
        return Response.json(results, { headers: corsHeaders });
      }

      // ✅ 34. POST SOAL LATIHAN - HANYA ADMIN
      if (request.method === "POST" && url.pathname === "/api/latihan-soal") {
        const data = await request.json();
        const { id, kategori_id, pertanyaan, opsi_a, opsi_b, opsi_c, opsi_d, kunci_jawaban, pembahasan } = data;
        
        if (!kategori_id || !pertanyaan || !opsi_a || !opsi_b || !opsi_c || !opsi_d || !kunci_jawaban) {
          return Response.json({ success: false, error: "Semua field wajib diisi kecuali pembahasan" }, { status: 400, headers: corsHeaders });
        }
        
        if (id) {
          await env.DB.prepare(`
            UPDATE latihan_soal 
            SET kategori_id = ?, pertanyaan = ?, opsi_a = ?, opsi_b = ?, opsi_c = ?, opsi_d = ?, kunci_jawaban = ?, pembahasan = ?
            WHERE id = ?
          `).bind(kategori_id, pertanyaan, opsi_a, opsi_b, opsi_c, opsi_d, kunci_jawaban, pembahasan || "", id).run();
          
          return Response.json({ success: true, message: "Soal berhasil diperbarui" }, { headers: corsHeaders });
        } else {
          const info = await env.DB.prepare(`
            INSERT INTO latihan_soal (kategori_id, pertanyaan, opsi_a, opsi_b, opsi_c, opsi_d, kunci_jawaban, pembahasan)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `).bind(kategori_id, pertanyaan, opsi_a, opsi_b, opsi_c, opsi_d, kunci_jawaban, pembahasan || "").run();
          
          return Response.json({ success: true, id: info.lastRowId }, { headers: corsHeaders });
        }
      }

      // ✅ 35. DELETE SOAL LATIHAN - HANYA ADMIN
      if (request.method === "POST" && url.pathname === "/api/latihan-soal/delete") {
        const { id } = await request.json();
        await env.DB.prepare(`DELETE FROM latihan_soal WHERE id = ?`).bind(id).run();
        return Response.json({ success: true }, { headers: corsHeaders });
      }

      // ==========================================
      // FITUR REKAP KEUANGAN
      // ==========================================

      // ✅ 36. GET REKAP KEUANGAN - HANYA ADMIN
      if (request.method === "GET" && url.pathname === "/api/rekap-keuangan") {
        // Validasi KTP sudah ada di satpam global untuk method GET non-public?
        // Wait, endpoint GET non-public tidak dilindungi oleh satpam global jika dia GET!
        // Jadi harus cek manual jika ini sensitif.
        const userEmail = request.headers.get("X-Admin-Email");
        if (!userEmail || !ADMIN_EMAILS.includes(userEmail)) {
           return Response.json({ success: false, error: "Akses Ditolak!" }, { status: 403, headers: corsHeaders });
        }

        const { results } = await env.DB.prepare(`
          SELECT * FROM rekap_keuangan ORDER BY waktu_input DESC
        `).all();
        
        return Response.json(results, { headers: corsHeaders });
      }

      // ✅ 37. POST REKAP KEUANGAN (TAMBAH/EDIT) - HANYA ADMIN
      if (request.method === "POST" && url.pathname === "/api/rekap-keuangan") {
        const data = await request.json();
        const userEmail = request.headers.get("X-Admin-Email");

        if (data.id) {
          await env.DB.prepare(`
            UPDATE rekap_keuangan 
            SET tanggal = ?, keterangan = ?, jenis = ?, nominal = ?, metode = ?
            WHERE id = ?
          `).bind(data.tanggal, data.keterangan, data.jenis, data.nominal, data.metode || 'cash', data.id).run();
          
          return Response.json({ success: true, message: "Transaksi diperbarui" }, { headers: corsHeaders });
        } else {
          const info = await env.DB.prepare(`
            INSERT INTO rekap_keuangan (tanggal, keterangan, jenis, nominal, metode, email_penginput, waktu_input)
            VALUES (?, ?, ?, ?, ?, ?, datetime('now', '+7 hours'))
          `).bind(data.tanggal, data.keterangan, data.jenis, data.nominal, data.metode || 'cash', userEmail).run();
          
          return Response.json({ success: true, id: info.lastRowId }, { headers: corsHeaders });
        }
      }

      // ✅ 38. DELETE REKAP KEUANGAN - HANYA ADMIN
      if (request.method === "POST" && url.pathname === "/api/rekap-keuangan/delete") {
        const userEmail = request.headers.get("X-Admin-Email");
        if (!isAdminEmail(userEmail)) {
          return Response.json({ success: false, error: "Akses Ditolak! Khusus Admin." }, { status: 403, headers: corsHeaders });
        }
        const { id } = await request.json();
        await env.DB.prepare(`DELETE FROM rekap_keuangan WHERE id = ?`).bind(id).run();
        return Response.json({ success: true }, { headers: corsHeaders });
      }

      // ======================================================================
      // FITUR KELOLA MASTER DATA (GURU, EMAIL, PROGRAM & KELAS - TANPA EDIT CONFIG.JS)
      // ======================================================================

      // ✅ 39. GET MASTER CONFIG (PROGRAM, KELAS, GURU & ROLE USER AKTIF)
      if (request.method === "GET" && url.pathname === "/api/master-config") {
        await ensureMasterTables(env);

        const reqEmail = (request.headers.get("X-Admin-Email") || "").toLowerCase().trim();
        const requesterIsSuperAdmin = isSuperAdminEmail(reqEmail);
        const requesterIsAdmin = isAdminEmail(reqEmail);

        const { results: progRows } = await env.DB.prepare(
          "SELECT id, nama_program, daftar_kelas FROM master_program ORDER BY nama_program ASC"
        ).all();

        const { results: guruRows } = await env.DB.prepare(
          "SELECT id, nama, email, programs, is_non_guru FROM master_guru ORDER BY id ASC"
        ).all();

        const programs = (progRows || []).map(r => {
          let kelasArr = [];
          try { kelasArr = JSON.parse(r.daftar_kelas || "[]"); } catch { kelasArr = []; }
          return {
            id: r.id,
            nama_program: (r.nama_program || "").toLowerCase().trim(),
            daftar_kelas: Array.isArray(kelasArr) ? kelasArr : []
          };
        });

        let isRequesterGuru = false;
        const guru = (guruRows || []).map(r => {
          let progArr = [];
          try { progArr = JSON.parse(r.programs || "[]"); } catch { progArr = []; }
          const cleanGuruEmail = (r.email || "").toLowerCase().trim();
          if (reqEmail && cleanGuruEmail === reqEmail) {
            isRequesterGuru = true;
          }
          const item = {
            id: r.id,
            nama: r.nama,
            programs: Array.isArray(progArr) ? progArr : [],
            is_non_guru: Number(r.is_non_guru) === 1 ? 1 : 0
          };
          if (requesterIsAdmin) {
            item.email = cleanGuruEmail;
          }
          return item;
        });

        let currentUserRole = "guest";
        if (requesterIsSuperAdmin) currentUserRole = "super_admin";
        else if (requesterIsAdmin) currentUserRole = "admin";
        else if (isRequesterGuru) currentUserRole = "guru";

        return Response.json({
          success: true,
          current_user_role: currentUserRole,
          programs,
          guru
        }, { headers: corsHeaders });
      }

      // ✅ 40. POST MASTER PROGRAM (TAMBAH / EDIT PROGRAM & KELAS) - KHUSUS ADMIN
      if (request.method === "POST" && url.pathname === "/api/master-program") {
        const userEmail = request.headers.get("X-Admin-Email");
        if (!isAdminEmail(userEmail)) {
          return Response.json({ success: false, error: "Akses Ditolak! Hanya Admin yang dapat mengelola program." }, { status: 403, headers: corsHeaders });
        }

        await ensureMasterTables(env);
        const data = await request.json();

        const cleanProgram = String(data.nama_program || "").toLowerCase().trim().replace(/\s+/g, " ");
        const cleanKelas = [...new Set(
          (Array.isArray(data.daftar_kelas) ? data.daftar_kelas : [])
            .map(k => String(k || "").trim().replace(/\s+/g, " "))
            .filter(Boolean)
        )];

        if (!cleanProgram) {
          return Response.json({ success: false, error: "Nama program wajib diisi!" }, { status: 400, headers: corsHeaders });
        }
        if (cleanKelas.length === 0) {
          return Response.json({ success: false, error: "Minimal harus ada 1 kelas dalam program ini!" }, { status: 400, headers: corsHeaders });
        }

        if (data.id) {
          const existing = await env.DB.prepare("SELECT * FROM master_program WHERE id = ?").bind(data.id).first();
          if (!existing) {
            return Response.json({ success: false, error: "Program tidak ditemukan!" }, { status: 404, headers: corsHeaders });
          }

          const duplicate = await env.DB.prepare(
            "SELECT id FROM master_program WHERE LOWER(TRIM(nama_program)) = ? AND id != ?"
          ).bind(cleanProgram, data.id).first();
          if (duplicate) {
            return Response.json({ success: false, error: "Nama program tersebut sudah digunakan!" }, { status: 400, headers: corsHeaders });
          }

          const oldProgram = (existing.nama_program || "").toLowerCase().trim();
          await env.DB.prepare(
            "UPDATE master_program SET nama_program = ?, daftar_kelas = ? WHERE id = ?"
          ).bind(cleanProgram, JSON.stringify(cleanKelas), data.id).run();

          // Cascade update jika nama program diubah
          if (oldProgram && oldProgram !== cleanProgram) {
            const { results: allGuru } = await env.DB.prepare("SELECT id, programs FROM master_guru").all();
            for (const g of (allGuru || [])) {
              let progs = [];
              try { progs = JSON.parse(g.programs || "[]"); } catch { progs = []; }
              if (progs.includes(oldProgram)) {
                const updatedProgs = [...new Set(progs.map(p => p === oldProgram ? cleanProgram : p))];
                await env.DB.prepare("UPDATE master_guru SET programs = ? WHERE id = ?")
                  .bind(JSON.stringify(updatedProgs), g.id).run();
              }
            }
            await env.DB.prepare("UPDATE absensi SET program = ? WHERE LOWER(TRIM(program)) = ?")
              .bind(cleanProgram, oldProgram).run();
            await env.DB.prepare("UPDATE kelas SET program = ? WHERE LOWER(TRIM(program)) = ?")
              .bind(cleanProgram, oldProgram).run();
          }

          return Response.json({ success: true, message: "Program & kelas berhasil diperbarui!" }, { headers: corsHeaders });
        } else {
          const duplicate = await env.DB.prepare(
            "SELECT id FROM master_program WHERE LOWER(TRIM(nama_program)) = ?"
          ).bind(cleanProgram).first();
          if (duplicate) {
            return Response.json({ success: false, error: "Program tersebut sudah terdaftar!" }, { status: 400, headers: corsHeaders });
          }

          const info = await env.DB.prepare(
            "INSERT INTO master_program (nama_program, daftar_kelas) VALUES (?, ?)"
          ).bind(cleanProgram, JSON.stringify(cleanKelas)).run();

          return Response.json({ success: true, id: info.lastRowId, message: "Program baru berhasil ditambahkan!" }, { headers: corsHeaders });
        }
      }

      // ✅ 41. DELETE MASTER PROGRAM - KHUSUS ADMIN
      if (request.method === "POST" && url.pathname === "/api/master-program/delete") {
        const userEmail = request.headers.get("X-Admin-Email");
        if (!isAdminEmail(userEmail)) {
          return Response.json({ success: false, error: "Akses Ditolak! Hanya Admin yang dapat menghapus program." }, { status: 403, headers: corsHeaders });
        }

        await ensureMasterTables(env);
        const { id } = await request.json();
        const existing = await env.DB.prepare("SELECT * FROM master_program WHERE id = ?").bind(id).first();

        if (existing) {
          const targetProg = (existing.nama_program || "").toLowerCase().trim();
          const { results: allGuru } = await env.DB.prepare("SELECT id, programs FROM master_guru").all();
          for (const g of (allGuru || [])) {
            let progs = [];
            try { progs = JSON.parse(g.programs || "[]"); } catch { progs = []; }
            if (progs.includes(targetProg)) {
              const filteredProgs = progs.filter(p => p !== targetProg);
              await env.DB.prepare("UPDATE master_guru SET programs = ? WHERE id = ?")
                .bind(JSON.stringify(filteredProgs), g.id).run();
            }
          }
          await env.DB.prepare("DELETE FROM master_program WHERE id = ?").bind(id).run();
        }

        return Response.json({ success: true, message: "Program berhasil dihapus!" }, { headers: corsHeaders });
      }

      // ✅ 42. POST MASTER GURU (TAMBAH / EDIT GURU + EMAIL + PROGRAM) - KHUSUS ADMIN
      if (request.method === "POST" && url.pathname === "/api/master-guru") {
        const userEmail = request.headers.get("X-Admin-Email");
        if (!isAdminEmail(userEmail)) {
          return Response.json({ success: false, error: "Akses Ditolak! Hanya Admin yang dapat mengelola data guru." }, { status: 403, headers: corsHeaders });
        }

        await ensureMasterTables(env);
        const data = await request.json();

        const cleanNama = String(data.nama || "").trim().replace(/\s+/g, " ");
        const cleanEmail = String(data.email || "").toLowerCase().trim();
        const isNonGuru = data.is_non_guru ? 1 : 0;
        const cleanPrograms = isNonGuru ? [] : [...new Set(
          (Array.isArray(data.programs) ? data.programs : [])
            .map(p => String(p || "").toLowerCase().trim())
            .filter(Boolean)
        )];

        if (!cleanNama) {
          return Response.json({ success: false, error: "Nama lengkap guru/staf wajib diisi!" }, { status: 400, headers: corsHeaders });
        }
        if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
          return Response.json({ success: false, error: "Format email Google tidak valid!" }, { status: 400, headers: corsHeaders });
        }
        if (!isNonGuru && cleanPrograms.length === 0) {
          return Response.json({ success: false, error: "Pilih minimal 1 program yang diajar (atau pilih peran Staf Non-Guru)!" }, { status: 400, headers: corsHeaders });
        }

        if (data.id) {
          const existing = await env.DB.prepare("SELECT * FROM master_guru WHERE id = ?").bind(data.id).first();
          if (!existing) {
            return Response.json({ success: false, error: "Data guru tidak ditemukan!" }, { status: 404, headers: corsHeaders });
          }

          const duplicateEmail = await env.DB.prepare(
            "SELECT id, nama FROM master_guru WHERE LOWER(TRIM(email)) = ? AND id != ?"
          ).bind(cleanEmail, data.id).first();
          if (duplicateEmail) {
            return Response.json({ success: false, error: `Email tersebut sudah terdaftar atas nama ${duplicateEmail.nama}!` }, { status: 400, headers: corsHeaders });
          }

          const oldNama = (existing.nama || "").trim();
          await env.DB.prepare(
            "UPDATE master_guru SET nama = ?, email = ?, programs = ?, is_non_guru = ? WHERE id = ?"
          ).bind(cleanNama, cleanEmail, JSON.stringify(cleanPrograms), isNonGuru, data.id).run();

          // Cascade update nama guru di data siswa/kelas jika nama guru diperbaiki
          if (oldNama && oldNama !== cleanNama) {
            await env.DB.prepare("UPDATE absensi SET guru = ? WHERE guru = ?").bind(cleanNama, oldNama).run();
            await env.DB.prepare("UPDATE kelas SET guru = ? WHERE guru = ?").bind(cleanNama, oldNama).run();
          }

          return Response.json({ success: true, message: "Data guru & email berhasil diperbarui!" }, { headers: corsHeaders });
        } else {
          const duplicateEmail = await env.DB.prepare(
            "SELECT id, nama FROM master_guru WHERE LOWER(TRIM(email)) = ?"
          ).bind(cleanEmail).first();
          if (duplicateEmail) {
            return Response.json({ success: false, error: `Email tersebut sudah terdaftar atas nama ${duplicateEmail.nama}!` }, { status: 400, headers: corsHeaders });
          }

          const info = await env.DB.prepare(
            "INSERT INTO master_guru (nama, email, programs, is_non_guru) VALUES (?, ?, ?, ?)"
          ).bind(cleanNama, cleanEmail, JSON.stringify(cleanPrograms), isNonGuru).run();

          return Response.json({ success: true, id: info.lastRowId, message: "Guru baru & akses email berhasil ditambahkan!" }, { headers: corsHeaders });
        }
      }

      // ✅ 43. DELETE MASTER GURU - KHUSUS ADMIN
      if (request.method === "POST" && url.pathname === "/api/master-guru/delete") {
        const userEmail = request.headers.get("X-Admin-Email");
        if (!isAdminEmail(userEmail)) {
          return Response.json({ success: false, error: "Akses Ditolak! Hanya Admin yang dapat menghapus data guru." }, { status: 403, headers: corsHeaders });
        }

        await ensureMasterTables(env);
        const { id } = await request.json();
        await env.DB.prepare("DELETE FROM master_guru WHERE id = ?").bind(id).run();
        return Response.json({ success: true, message: "Data guru & akses email berhasil dihapus!" }, { headers: corsHeaders });
      }

      return Response.json({ success: false, error: "Endpoint tidak ditemukan" }, { status: 404, headers: corsHeaders });

    } catch (e) {
      // Return 400 (Bad Request) agar response text lebih mudah ditangkap oleh frontend jika 500 diblok
      return Response.json({ 
        success: false, 
        error: e.message, 
        stack: e.stack 
      }, { status: 400, headers: corsHeaders });
    }
  }
};
