# DESIGN.md - Naracore ERP Visual System

## Surface Mode
**Operate Mode** (enterprise operational workspace: high scanability, tabular precision, calm hierarchy, zero decorative clutter).

## Visual Identity & Aesthetic Direction
Naracore ERP adopts an **Industrial Swiss-Corporate Operations** aesthetic: crisp architectural grids, quiet warm-mineral light surfaces, high-contrast slate ink, and a disciplined deep operational teal accent. The terminal viewport (`11209`) uses an authentic obsidian console surface (`#0D1117`) strictly inside the xterm.js canvas to preserve ANSI 256-color contrast and operator readability.

## Color System (WCAG AA Verified)
- **Canvas Background (Utama)**: `#E0E0E0` (`--brand-canvas` / `bg-brand-canvas`)
- **Primary Surface (Workspace / Panels)**: `#FFFFFF`
- **Secondary Neutral Layer (Sidebar / Sub-toolbars)**: `#ECEEF2` with `#C6C9D2` structural hairlines
- **Primary Ink**: `#1C1C1C` (`--brand-ink` / `text-brand-ink`, contrast > 12:1 on `#E0E0E0` and > 17:1 on `#FFFFFF`)
- **Secondary Ink**: `#3B3F4C` (contrast > 7:1 on `#FFFFFF`)
- **Muted / Metadata Ink**: `#525768` (contrast > 6:1 on `#FFFFFF`)
- **Primary Operational Accent**: `#09074F` (`--brand-navy` / `bg-brand-navy`; hover `#000321` `--brand-midnight`; soft tint `#E0EDFE` `--brand-ice`)
- **Semantic Status Palette**:
  - Success / Posted / Approved: `#146C43` on `#E8F5EE`
  - Warning / Pending Approval / Low Stock: `#8A4B08` on `#FEF3E2`
  - Danger / Rejected / Over Credit Limit: `#B42318` on `#FDECEC`
  - Info / In Progress / Open: `#09074F` on `#E0EDFE`
- **Terminal Canvas (Scoped solely to xterm.js)**: `#000321` (`--brand-midnight`) background, `#09074F` header bar, `#E0EDFE` (`--brand-ice`) foreground

## Typography
- **Primary UI & Data Family**: `IBM Plex Sans` (chosen for industrial legibility, distinct numeral glyphs, and corporate ERP authority; fallback `system-ui, sans-serif`)
- **Code, T-Codes, Document IDs & Terminal**: `IBM Plex Mono` (`font-variant-numeric: tabular-nums` enforced on all financial tables, quantities, timestamps, and T-Code tags)
- **Fixed Rem Scale** (Operate mode, tight 1.15 ratio):
  - Page H1: `1.375rem` (22px), weight `600`, tracking `-0.02em`
  - Section H2: `1.0625rem` (17px), weight `600`
  - Panel H3: `0.9375rem` (15px), weight `600`
  - Body / Table Cells: `0.875rem` (14px), line-height `1.45`
  - Compact Metadata / Column Headers: `0.75rem` (12px), weight `600`

## Layout & Component Rules
- **Shell**: Persistent 264px collapsible left navigation rail (renders `m_menu` tree), 56px top utility bar (T-Code quick input, breadcrumbs, connection mode indicator, active persona/session control), and fluid main content viewport.
- **Mobile (< 1024px)**: Sidebar collapses into an accessible slide-over drawer (`Escape` closes, backdrop closes, 44px minimum touch targets). Horizontal data tables wrap inside controlled scroll containers without causing page overflow.
- **No Slop Guardrails**:
  - Zero em dashes in UI copy.
  - Zero eyebrow/kicker tags above headings.
  - Zero colored left accent stripes on cards.
  - Zero gradient text, zero neon glows, zero glassmorphism stacks.
  - Consistent 6px radius for controls/inputs and 8px radius for structural panels.
  - All transitions 150ms ease-out; honor `prefers-reduced-motion: reduce`.
  - Every data panel implements explicit Loading, Empty, Error, and Populated states.
