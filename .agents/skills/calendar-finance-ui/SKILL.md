---
name: calendar-finance-ui
description: Design system, motion, accessibility, and mobile PWA quality contract for Calendar Finance. Activate before modifying any UI component, layout, modal/sheet, form input, or animation in this repository.
---

# Calendar Finance — UI/UX & Engineering Contract

Visual mode: **Operate** (minimalist OLED iOS fintech PWA — scanability, tabular precision, zero clutter, crisp contrast).

## 1. Non-Negotiable Visual Rules

- **Do NOT modify `src/components/SpiralCalendar.tsx`** unless the user explicitly asks to change the calendar component itself.
- **Dynamic Accent Tokens Only:** Use `var(--accent)`, `var(--accent-solid)`, and `var(--accent-soft)` for interactive chrome (active buttons, FAB, focus rings, switches, non-semantic progress bars).
- **Reserve Semantic Colors for Financial Meaning Only:**
  - `emerald` (`#10B981` / `text-emerald-400`): positive net balance, income, money remaining, savings goal reached.
  - `rose` (`#F43F5E` / `text-rose-400`): deficit, negative delta, overdue/destructive actions.
  - `amber` (`#F59E0B` / `text-amber-500`): duplicate charge alerts, approaching budget limit (>=80%), upcoming overdue warning.
- **Numeric Precision:** Always apply `tabular-nums` to amounts, percentages, totals, and counts.
- **Card & Grouping Grammar:**
  - Surface cards: `rounded-[22px]` + `.calendar-card-surface` (`var(--bg-card)`, subtle border).
  - Grouped rows inside cards/sheets: `rounded-[20px]` or `rounded-2xl` with `divide-y` and `borderColor: var(--border-subtle)`.
  - Section headers: `SectionLabel` (`text-[10.5px] font-bold tracking-wider uppercase`).

## 2. Mobile iOS Safari & Touch Discipline (320px–390px)

- **Minimum Touch Targets:** Interactive controls (`button`, switch rows, tabs, icon buttons) must maintain at least `44px` comfortable hit height on touch screens (`h-[44px]` or generous vertical padding).
- **Prevent Input Overlap on iOS Grid Columns:** Paired `<input type="date">`, `<select>`, or numeric inputs inside 2-column grids MUST use `grid-cols-[minmax(0,1fr)_minmax(0,1fr)]`, `min-w-0 max-w-full`, `h-[44px]`, and `appearance-none` on date inputs so Safari iOS never overflows or overlaps adjacent columns.
- **Prevent Text Truncation on Labels:** Keep card labels short and scannable (e.g., `"Salidas"` instead of `"Salidas sociales"`, `"Nov vs. Dic"` instead of full month names in tight pills). Always pair `truncate` with `min-w-0` on flex children.
- **Safe Areas:** Preserve `.pt-safe`, `.pb-safe`, `.pb-nav-safe`, and `scroll-padding-bottom` so the floating dock and iPhone home indicator never obscure focused inputs or scroll targets.

## 3. Reusable Primitives (Single Source of Truth)

Prefer shared primitives in `src/components/ui/` and helpers in `src/lib/` over bespoke duplicates:
- **`BottomSheet`**: All modal bottom sheets (drag-to-dismiss with `useDragControls()`, `Esc` key handler, backdrop click, `overscroll-contain`, `role="dialog"`, `aria-modal="true"`).
- **`ToggleSwitch`**: Accessible `role="switch"` pill using `var(--accent-solid)`.
- **`MoneyInput`**: Currency input with `$` prefix, `inputMode="decimal"`, currency badge, and optional quick clear/reset.
- **`SectionLabel`**: Uppercase `10.5px` section title with optional right metadata or `InfoTip`.
- **`InfoTip`**: Pair any composite financial metric or projection formula with a concise tap-to-open `?` explanation.
- **Format Helpers (`src/lib/format.ts`)**: `toLocalDateStr()`, `parseDecimalInput()`, `sumLifestyleBudget()`.

## 4. Motion & Accessibility Rules (Emil Kowalski + Web Guidelines)

- Root app wraps Framer Motion in `<MotionConfig reducedMotion="user">`.
- Animate `transform` and `opacity` instead of layout geometry (`width`/`top`/`left`) on rapid interactions.
- Keep UI micro-transitions snappy (`150–260ms`, `ease-out`, or crisp spring `{ stiffness: 320, damping: 32 }` on sheets).
- Every icon-only button MUST have a descriptive `aria-label`. Decorative icons should stay non-interactive.
- Focus rings (`:focus-visible`) must remain clearly visible (`--accent`).

## 5. Financial Logic & Pre-Deploy Checklist

- Never count past `once` (one-time) expenses as pending/overdue in balance splitters unless explicitly un-paid or manually selected; expose a non-deducting `"Ya lo pagué"` path and `"¿Ya lo pagaste?"` creation toggle.
- Before finishing any UI or calculation change:
  1. Run `npm test` (Vitest domain suite).
  2. Run `npm run build` (`tsc --noEmit && vite build`).
  3. Bump `CACHE_NAME` in `public/sw.js` for user-visible PWA updates.
  4. Verify `SpiralCalendar.tsx` has zero unintended diffs.
  5. Preserve git author `David Angulo <82685627+DavidAngulo02@users.noreply.github.com>` for Vercel Hobby auto-deploy.
