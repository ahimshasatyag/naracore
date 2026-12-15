# PRODUCT.md - Naracore ERP & Integrated Core Terminal

## Product Overview
Naracore ERP is an integrated Enterprise Resource Planning system for multi-branch corporate organizations (manufacturing, distribution, and services). It unifies end-to-end operational workflows (Procure-to-Pay, Warehouse Management, Order-to-Cash, Manufacturing, Quality, Maintenance, Projects, Human Capital) with real-time Financial Accounting (General Ledger) and an embedded Web Command Terminal (Naracore Core Terminal) for power users and Basis/IT administrators.

## Target Users & Roles
- **Direksi / C-Level (`DIRECTOR`)**: Real-time financial KPI overview, cross-module Approval Inbox, and cash/credit exposure monitoring.
- **Staf Operasional (`OPS_STAFF`)**: Validated daily operational transactions across Purchasing (MM), Warehouse (WM), Sales (SD), and Production (PP) with automatic stock checks, credit limit checks, and three-way matching.
- **Finance, Accounting & Tax (`FINANCE`)**: Real-time General Ledger, automated cross-module journals, AP/AR, bank reconciliation, fixed assets, cost control (CO), and payroll journal integration.
- **System Administrator / IT Basis (`SYSADMIN`)**: User and RBAC authorization matrix management, system audit logs, and direct access to Naracore Core Terminal (`id_menu = '11209'`) for T-Code navigation and host diagnostics.

## Core Functional Scope
- **12 ERP Modules** dynamically rendered from hierarchical `public.m_menu`:
  1. `101` Executive Dashboard & My Inbox Approval Center
  2. `102` Materials Management (MM)
  3. `103` Warehouse Management (WM)
  4. `104` Sales & Distribution (SD)
  5. `105` Production Planning (PP)
  6. `106` Quality Management (QM)
  7. `107` Plant Maintenance (PM/CS)
  8. `108` Project System (PS)
  9. `109` Financial Accounting (FI)
  10. `110` Controlling & Treasury (CO)
  11. `111` Human Capital (HCM & Payroll)
  12. `112` Basis & Administration (including `11209` System Terminal CMD)
- **Naracore Core Terminal (`/ws/terminal`)**:
  - Full xterm.js emulator with ANSI 256-color support, `FitAddon` + `ResizeObserver`, `WebLinksAddon`, copy/paste, and quick toolbar (`HELP`, `SYSINFO`, `Clear Screen`, `Reconnect`).
  - Cross-platform Go backend (`creack/pty` on Linux/macOS, `cmd.exe` stdio pipes on Windows).
  - T-Code interceptor (`naracore`, `erp-help`, `tcode <KODE>`, `sysinfo`, `whoami`).
  - Mandatory JWT auth, RBAC enforcement on `id_menu = '11209'`, 15-minute idle disconnect, and asynchronous command audit logging to `public.t_terminal_logs`.

## Architecture & Constraints
- Frontend: React 18+, TypeScript, Vite, Tailwind CSS, `@xterm/xterm`, `@xterm/addon-fit`, `@xterm/addon-web-links`.
- Backend: Golang (GoFiber v2, `gofiber/contrib/websocket`).
- Database & Auth: Supabase (PostgreSQL 15+, JWT Auth, RLS) with local in-memory ACID fallback mode for immediate local testing when Supabase credentials are not yet configured.
- Financial Posting Rule: Every General Ledger journal entry must pass ACID balanced validation (`SUM(debit) = SUM(credit)`).
