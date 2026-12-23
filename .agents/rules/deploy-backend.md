---
trigger: always_on
description: Aturan deploy otomatis doc/backend.js ke Cloudflare Worker absensi-api.
---

# Deploy Otomatis `doc/backend.js` ke Cloudflare Workers

Setiap kali file `doc/backend.js` diperbarui:
1. Langsung deploy isi terbaru `doc/backend.js` ke Cloudflare Worker **`absensi-api`** (`https://absensi-api.yumenoboken.workers.dev/`) menggunakan MCP Cloudflare (`cloudflare_cloudflare/execute` dengan `PUT /accounts/87fd046285c5ab020b875f8c425f3558/workers/scripts/absensi-api`, `main_module: "worker.js"`).
2. Wajib pertahankan seluruh binding dan konfigurasi produksi Worker `absensi-api`:
   - **D1 Database (`DB`)**: `absensi-db` (`id: "963a99e5-0e49-4692-803b-bf50b5574977"`)
   - **R2 Bucket (`BUCKET`)**: `lkp-absensi-foto`
   - **Secrets**: `keep_bindings: ["secret_text", "secret_key"]`
   - **Compatibility Date**: `"2026-04-16"` (atau sesuai setting aktif Worker)
   - **Observability**: `enabled: true`, `logs.enabled: true`, `traces.enabled: true`
