# Naracore ERP & Integrated Core Terminal

Sistem Enterprise Resource Planning (ERP) terintegrasi dengan **Integrated Core Terminal (Web CMD)** berbasis **React (TypeScript) + Golang (GoFiber v2) + Supabase (PostgreSQL & Auth)**.

## Struktur Monorepo

```text
naracore/
├── backend/                     # Golang GoFiber v2 REST API + WebSocket Core Terminal
│   ├── cmd/server/main.go       # Entrypoint server HTTP & /ws/terminal
│   ├── internal/auth/           # Validasi Supabase JWT + Dev Persona fallback
│   ├── internal/store/          # ACID ERP Store (12 modul, Auto-Journal, RBAC, Audit Log)
│   └── internal/terminal/       # PTY (Linux/macOS) & cmd.exe pipe (Windows) + T-Code Interceptor
├── frontend/                    # React 18 + TypeScript + Vite + Tailwind CSS + @xterm/xterm
│   └── src/
│       ├── components/          # AppShell (m_menu dinamis), WebTerminal.tsx, ErpIcon, UiStates
│       ├── context/             # AuthContext (Supabase Auth + Dev RBAC Persona switcher)
│       └── pages/               # Seluruh 12 modul ERP (101 - 112)
├── supabase/
│   ├── migrations/001_naracore_core_schema.sql
│   └── seed.sql
├── PRODUCT.md
└── DESIGN.md
```

## Menjalankan Secara Lokal (Mode Dev Instan)

Tanpa kredensial Supabase sekalipun, Naracore langsung berjalan penuh dengan ACID store lokal dan 4 persona RBAC (`SYSADMIN`, `DIRECTOR`, `OPS_STAFF`, `FINANCE`).

### 1. Jalankan Backend (Golang Fiber)
```powershell
cd backend
go run ./cmd/server
```
Server aktif di `http://localhost:8080` (WebSocket di `ws://localhost:8080/ws/terminal`).

### 2. Jalankan Frontend (React + Vite)
```powershell
cd frontend
npm install
npm run dev
```
Aplikasi terbuka di `http://localhost:5173`.

## Menghubungkan ke Supabase Live

1. Jalankan migrasi SQL di Supabase SQL Editor (atau via Supabase CLI):
   - `supabase/migrations/001_naracore_core_schema.sql`
   - `supabase/seed.sql`
2. Salin `backend/.env.example` ke `backend/.env` lalu isi `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, dan `SUPABASE_JWT_SECRET`.
3. Salin `frontend/.env.example` ke `frontend/.env` lalu isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.

## Perintah Naracore Core Terminal (Menu 11209 / T-Code `NARA_CMD`)

- `naracore` atau `erp-help`: Menampilkan panduan perintah CLI ERP.
- `tcode list`: Menampilkan seluruh kode transaksi ERP.
- `tcode ME21N` / `tcode MIGO` / `tcode FB50` / `tcode SU01`: Validasi T-Code dan navigasi otomatis ke modul terkait.
- `sysinfo`: Status layanan Golang Fiber, platform host, jumlah sesi aktif, dan koneksi database.
- `whoami`: Identitas email, role RBAC, dan cabang sesi aktif.
- Perintah OS lainnya (seperti `dir`, `echo`, `hostname` di Windows atau `ls`, `uname` di Linux/macOS) diteruskan ke shell sistem dan seluruh perintah direkam secara asinkron ke `t_terminal_logs`.
