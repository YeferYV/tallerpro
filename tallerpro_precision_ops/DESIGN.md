---
name: TallerPro Precision Ops
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#434655'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#737686'
  outline-variant: '#c3c6d7'
  surface-tint: '#0053db'
  primary: '#004ac6'
  on-primary: '#ffffff'
  primary-container: '#2563eb'
  on-primary-container: '#eeefff'
  inverse-primary: '#b4c5ff'
  secondary: '#565e74'
  on-secondary: '#ffffff'
  secondary-container: '#dae2fd'
  on-secondary-container: '#5c647a'
  tertiary: '#005a89'
  on-tertiary: '#ffffff'
  tertiary-container: '#0073ae'
  on-tertiary-container: '#e7f2ff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dbe1ff'
  primary-fixed-dim: '#b4c5ff'
  on-primary-fixed: '#00174b'
  on-primary-fixed-variant: '#003ea8'
  secondary-fixed: '#dae2fd'
  secondary-fixed-dim: '#bec6e0'
  on-secondary-fixed: '#131b2e'
  on-secondary-fixed-variant: '#3f465c'
  tertiary-fixed: '#cce5ff'
  tertiary-fixed-dim: '#93ccff'
  on-tertiary-fixed: '#001d31'
  on-tertiary-fixed-variant: '#004b73'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  headline-xl:
    fontFamily: Inter
    fontSize: 30px
    fontWeight: '700'
    lineHeight: 38px
  headline-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  headline-sm:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-lg:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  margin: 2rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

This design system is tailored for automotive workshop management specializing in structural repair, bodywork, and paint services (*planchado y pintura*). The visual identity balances rigorous industrial utility with the clarity and poise of high-efficiency enterprise SaaS. 

### Design Direction
- **Personality**: Pragmatic, authoritative, lucid, and dependable.
- **Tone**: Professional and systematic, engineered to reduce cognitive strain during high-stress shop-floor and service-advisory operations.
- **Design Movement**: Corporate Modern with clean surface layers, crisp hairline divisions, structured tabular layouts, and high-readability metric telemetry.

### Visual Foundations
- Clean white surfaces sit atop a cool-slate tinted base canvas (`#F8FAFC`), establishing distinct elevation without excessive drop shadows.
- Micro-interactions are snappy and deterministic (150ms ease-out transitions), reflecting the operational velocity expected by shop technicians, estimators, and operations managers.

## Colors

The palette establishes an immediate operational hierarchy, optimizing contrast for daylight workshop environments and brightly lit administrative bays.

### Palette Architecture
- **Primary Canvas**: `#F8FAFC` (Slate 50) provides a soft, low-glare backdrop that frames cards and modules.
- **Card & Elevated Surfaces**: `#FFFFFF` (Pure White) defines interactive cards, modals, and datagrids.
- **Primary Brand Interactive**: `#2563EB` (Blue 600) drives key focal points, global primary actions, active table selections, and focus rings. Hover shifts decisively to `#1D4ED8`.
- **Text & Structure**: `#0F172A` (Slate 900) anchors high-contrast typography, paired with `#64748B` (Slate 500) for metadata, labels, and iconography.
- **Borders & Hairstyle Dividers**: `#E2E8F0` (Slate 200) sets structural boundaries without visually fragmenting layouts.

### Status Semantic Tokens
Designed specifically for stage pipelines (Estimating, Disassembly, Body Pulling, Prep, Paint Booth, Reassembly, QC Delivery):
- **Success (Ready / Completed)**: `#16A34A` text/icon on `#DCFCE7` background.
- **Warning (Bottleneck / Awaiting Parts)**: `#D97706` text/icon on `#FEF3C7` background.
- **Danger (Rework / Critical Delay)**: `#DC2626` text/icon on `#FEE2E2` background.
- **Info (In Progress / Paint Booth Active)**: `#0284C7` text/icon on `#E0F2FE` background.

## Typography

Typography relies entirely on **Inter** to ensure maximum metric clarity, legibility in nested data grids, and fast scanning across multi-column order boards.

### Numeric & Data Formatting
- Enable `font-feature-settings: "tnum"` (tabular figures) for all numerical displays, repair estimate subtotals, VIN displays, and labor time logs.
- Metric values in KPI cards employ `headline-xl` (`30px`, weight `700`) paired with uppercase `label-sm` (`11px`, weight `600`, letter spacing `0.05em`) for tracking labels.
- Dense table rows use `body-md` (`14px`) with vertical line centering to preserve vertical rhythm.

## Layout & Spacing

The layout structure is built around a rigorous 8px metric base unit, operating on a fluid grid model that maximizes usable horizontal dashboard width.

### Layout Model
- **Shell**: Persistent 260px left sidebar navigation paired with a 64px persistent utility top-bar.
- **Grid Structure**: 12-column layout with 24px (`1.5rem`) gutters and a minimum outer margin of 32px (`2rem`) on desktop.
- **Breakpoints**:
  - `Desktop (>= 1280px)`: Full multi-column view with synchronized split-panes (e.g., Vehicle Work Order List + Inspection Detail Drawer).
  - `Tablet (768px - 1279px)`: Sidebar collapses into an icon-rail (64px width); vehicle Kanban boards switch to tabbed column carousels.
  - `Mobile (< 768px)`: Single-column linear stack, bottom navigation bar, edge margins compress to 16px (`1rem`).

## Elevation & Depth

Visual hierarchy is maintained primarily through structured borders and low-deflection ambient drop shadows, preventing visual noise.

### Layer Stack
- **Level 0 (Canvas Base)**: `#F8FAFC` flat surface.
- **Level 1 (Card & Content Blocks)**: `#FFFFFF` bounded by a 1px solid `#E2E8F0` hairline border and supported by shadow: `0 1px 3px 0 rgba(15, 23, 42, 0.04), 0 1px 2px -1px rgba(15, 23, 42, 0.04)`.
- **Level 2 (Hovered Cards & Dropdowns)**: Elevated with `0 4px 6px -1px rgba(15, 23, 42, 0.07), 0 2px 4px -2px rgba(15, 23, 42, 0.05)`.
- **Level 3 (Slide-over Drawers & Modals)**: Bounded by `0 20px 25px -5px rgba(15, 23, 42, 0.1), 0 8px 10px -6px rgba(15, 23, 42, 0.04)` over a backdrop blur overlay (`rgba(15, 23, 42, 0.4)`).

## Shapes

The interface balances sharp industrial utility with ergonomic modern SaaS radii.

### Radius Calibration
- Standard surfaces (KPI summary containers, order tables, filter toolbars) adopt **8px** border radii (`0.5rem`).
- Large containers, modals, and panel cards scale to **12px** (`0.75rem`) to maintain visual softening at scale.
- Interactive controls (input fields, selects, segmented buttons) hold strictly at **8px** to guarantee alignment across combined form rows.
- Full pills (`9999px`) are reserved exclusively for status badges and live status chips.

## Components

### Buttons
- **Primary**: Solid `#2563EB` fill, `#FFFFFF` text, 8px radius, height 40px (desktop) or 36px (dense). Hover state: `#1D4ED8`. Focus: 2px offset ring with `#2563EB`.
- **Secondary**: `#FFFFFF` background, 1px border `#E2E8F0`, `#0F172A` text. Hover state: `#F8FAFC` background with `#CBD5E1` border.
- **Destructive**: `#DC2626` background, `#FFFFFF` text. Hover state: `#B91C1C`.
- **Icon Support**: 16px Lucide outline icons set at 1.5px or 2px stroke, aligned with a 8px margin to text.

### Form Inputs & Controls
- **Text & Select Fields**: 40px height, 1px `#E2E8F0` border, `#FFFFFF` surface, 8px radius. Text `#0F172A`, placeholder `#64748B`. Active focus transitions border to `#2563EB` with a `0 0 0 3px rgba(37, 99, 235, 0.15)` focus ring.
- **Checkboxes & Radios**: 18px bounding box with 4px radius (checkbox) or circular (radio), `#2563EB` fill when checked with white glyph.

### Status Badges & Chips
- Compact dimensions: height 24px, horizontal padding 8px, font `12px` medium.
- Pill shape (`rounded-full`).
- Rendered using the semantic token combinations:
  - *En Cabina (In Booth)*: `#0284C7` on `#E0F2FE`
  - *Repuesto Pendiente (Parts Hold)*: `#D97706` on `#FEF3C7`
  - *Listo para Entrega (Ready)*: `#16A34A` on `#DCFCE7`
  - *Siniestro Observado (Claim Hold)*: `#DC2626` on `#FEE2E2`

### Data Grids & Tables
- Table header: `#F8FAFC` background, 1px bottom border `#E2E8F0`, `12px` uppercase `#64748B` labels.
- Table rows: Minimum height 52px, alternating hover highlight `#F8FAFC`, selectable checkbox column pinned left.

### Workshop Specialized Modules
- **Vehicle Inspection Card**: Dual-section card displaying vehicle thumbnail, license plate badge (`#0F172A` pill with white bold monospace tracking), insurance carrier tag, and progress tracker displaying linear stage completion percentage.
- **Paint Booth Schedule Matrix**: Time-blocked horizontal gantt segments using Info/Success semantic fills with 4px internal radii.