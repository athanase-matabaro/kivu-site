# KIVU — Design Notes

The design system was fixed **before any code**, from a generated set of
candidate systems arbitrated against the project's own requirements. Where
the two disagreed, the requirements won; every deviation is recorded here.

## Decisions

### Style — "editorial minimalism", light-first, full dark mode
The first candidate system was dark-only (OLED). The requirements call for
generous white space and both light AND dark modes, so the second family
(minimalism / editorial: whitespace, high contrast, grid-based,
print-inspired hierarchy) became the base, light-first, with a fully
designed dark variant (desaturated surfaces, not inverted colors; contrast
re-checked separately for dark mode).

### Typography — academic serif display over readable sans, mono numerals
From an "Academic/Research" pairing (Crimson Pro + Atkinson Hyperlegible),
adapted:

- **Display / headings:** Crimson Pro (600/700) — academic gravitas.
- **Body / UI:** Inter (400/500/600) — deviation from the candidate's
  Atkinson Hyperlegible, chosen for tighter UI density (nav, cards,
  chart labels) while keeping AA readability. Documented deviation.
- **Numerals / data:** JetBrains Mono (400/700), `font-variant-numeric:
  tabular-nums` — the site's heroes are numbers; they get a dedicated
  voice and never shift layout.

Type scale (px): 13 / 15 / 16 / 18 / 22 / 28 / 40 / 56-clamp. Body 16+,
line-height 1.6, measure ≤ 72ch.

**All fonts self-hosted via `@fontsource/*` npm packages** — the site must
have no runtime network dependency, so no Google Fonts CDN.

### Palette — "analytics trust blue" on paper white / ink dark
From an analytics-dashboard palette, tuned for AA/AAA:

| Token | Light | Dark |
|---|---|---|
| `--bg` | #FDFDFC (paper) | #0C1222 (ink) |
| `--surface` | #FFFFFF | #131B2F |
| `--text` | #101828 | #E6EAF2 |
| `--text-muted` | #475467 | #98A2B8 |
| `--brand` | #1E40AF | #93B4F8 (desaturated, AA on ink) |
| `--accent` (ours in charts) | #1D4ED8 | #7FA8F5 |
| `--baseline-1` (uniform/fixed) | #B45309 | #E5A44B |
| `--baseline-2` (H2O) | #64748B | #8B98AC |
| `--good` / `--bad` | #15803D / #B91C1C | #6EE7A0 / #F49A9A |
| `--border` | #E4E7EC | rgba(255,255,255,.09) |

Chart series are distinguished by color + marker shape + dash pattern
(never color alone). Confidence intervals:
same hue at 25 % opacity or error bars, labeled "95% CI".

### Grid & layout
- Content column `max-width: 72rem` (1152px), text measure capped at 68ch.
- Spacing scale: 4/8pt rhythm — 4, 8, 12, 16, 24, 32, 48, 64, 96.
- Mobile-first; breakpoints 375 / 768 / 1024 / 1440. No horizontal scroll.
- One page = one narrative section stack: hero claim → chart → honest
  caveat box ("what does this mean?" discloser under every chart).
- Sticky top nav (7 entries, text labels), footer with IP/verification
  links. Active page highlighted (`nav-state-active`).

### Motion — serves reading, never spectacle
- Tokens: 180 ms micro / 260 ms section, `cubic-bezier(0.2, 0, 0, 1)`
  ease-out entrances, exits ~65 % of enter duration.
- Hero numbers: count-up once on first view (600 ms, starts at final
  value ±20 % — the value is readable at all times), disabled under
  `prefers-reduced-motion` (rendered static instantly).
- Sections: fade + 12px translate-up on first scroll into view, stagger
  40 ms, once only. Charts render data immediately (no entrance delay on
  the data itself).
- No parallax, no looping animation, nothing blocks input.

### Accessibility floor (non-negotiable)
Contrast AA (4.5:1 body, 3:1 large/data), visible focus rings, full
keyboard nav, alt text on all figures, `aria-live` nowhere needed (static
site), semantic headings h1→h3 sequential, `prefers-reduced-motion` and
`prefers-color-scheme` respected, theme toggle persisted in
`localStorage`.

### Anti-patterns explicitly avoided
Emoji as icons (SVG only — Lucide, one stroke width), gray-on-gray text,
raw hex in components (semantic tokens only), animating width/height,
placeholder-only labels, charts relying on color alone, decorative-only
motion.

