# 02 · Brand & design system

Source: Azercell Brand Guideline UPD (colour pp. 29–31, typography pp. 33–37, icons pp. 39–40). Tokens live in [`design/frontend-kit/tokens/tokens.css`](../design/frontend-kit/tokens/tokens.css) and [`tokens.json`](../design/frontend-kit/tokens/tokens.json).

## Colour

### Primary palette

| Token | Hex | Brand name | Use |
|---|---|---|---|
| `--c-purple` | `#5C2483` | Azercell Purple (Pantone 268C) | Main brand colour: hero, headings, codes, player, active states |
| `--c-purple-mid` | `#7C6EB0` | Mid Purple (Pantone 272C) | Secondary blocks, hero lead plate, hover |
| `--c-blue` | `#00B0DB` | Electric Blue (Pantone 298C) | Small accents only: section-title marker, focus ring |
| `--c-silver` | `#EDEDED` | Silver (Cool Gray 1C) | Page background |
| `--c-white` | `#FFFFFF` | White | Surfaces: sidebar, cards, footer |

### Highlight palette — use sparingly, never as a section background

| Token | Hex | Only for |
|---|---|---|
| `--c-green` / `--c-green-hover` | `#BCCF00` / `#A9BA00` | The main CTA ("ƏTRAFLI"), playing state |
| `--c-yellow` | `#EBBD00` | Price / promo badge ("Cəmi 18 AZN") |
| `--c-orange` | `#EA5B0C` | Reserve: errors, moderation blocks, "new" badge |

### Tints & neutrals

| Token | Hex | Use |
|---|---|---|
| `--c-purple-deep` | `#3A1458` | Text on green, yellow and blue |
| `--c-purple-20` | `#DED3E6` | Search border, dividers on purple tints |
| `--c-purple-10` | `#EFE9F3` | Active nav item background |
| `--c-purple-05` | `#F7F5F9` | Hover background |
| `--c-ink` | `#2B2233` | Body text |
| `--c-text` | `#3D3546` | Secondary text |
| `--c-text-muted` | `#55525C` | Muted text, track titles |
| `--c-caption` | `#6B6573` | Captions |
| `--c-line` | `#E2DDE8` | Lines and borders |

Semantic aliases: `--bg-page` (silver), `--bg-surface` (white), `--bg-hero` (purple), `--fg-heading` (purple), `--fg-body` (ink), `--focus-ring: 3px solid var(--c-blue)`.

## Typography

The brand typeface is **Lota Grotesque** (Black for big headlines and numbers, Bold for subheads and accents, Regular for body). It is a paid font with no web files yet, so the build uses **Inter Tight** (display) and **Inter** (text), which cover Azerbaijani latin-ext and Cyrillic.

| Token | Spec | Mobile | Lota target | Used for |
|---|---|---|---|---|
| `--t-display` | 900 44/1.05, −0.01em | 30 | Black | Hero title, "1 illik", price "18" |
| `--t-h2` | 800 30/1.1 | 24 | Bold | Section titles (Yenilər, Top…) |
| `--t-code` | 800 20/1.2, +0.02em | 18 | Bold | Melody codes |
| `--t-lead` | 600 19/1.35 | 16 | Regular | Hero lead |
| `--t-ui` | 600 15/1.4 | — | Regular | Buttons, top links |
| `--t-nav` | 500 16/1.4 | — | Regular | Sidebar items |
| `--t-body` | 400 14/1.4 | — | Regular | Track titles, body |
| `--t-caption` | 700 12/1.3, +0.08em, uppercase | — | Regular | Eyebrows, labels |

Swapping to Lota Grotesque later only changes `--font-display` and `--font-text` (a stub is ready in `integration/fonts.ts`). The brand book allows Arial only for internal documents.

**Uppercase needs `lang="az"`**, otherwise `i` becomes `I` instead of `İ`. In JS use `toLocaleUpperCase('az')`.

## Spacing, radii, elevation, layout, motion

| Group | Values |
|---|---|
| Spacing (4px base) | `--s-1` 4 · `--s-2` 8 · `--s-3` 12 · `--s-4` 16 · `--s-5` 20 · `--s-6` 24 · `--s-7` 32 · `--s-8` 40 · `--s-9` 48 · `--s-10` 56 |
| Radii | `--r-0` 0 (messaging stack, CTA, carousel arrows) · `--r-sm` 8 (covers, nav items) · `--r-md` 12 (cards, player) · `--r-lg` 16 (hero) · `--r-pill` 24 (search, chips) |
| Elevation | `--shadow-btn: 0 2px 8px rgba(43,34,51,.18)` · `--shadow-float: 0 8px 24px rgba(43,34,51,.28)` (mobile player) |
| Layout | `--sidebar-w` 260 · `--content-max` 1240 · `--header-h` 76 · `--tap-min` 44 |
| Motion | `--ease-out: cubic-bezier(.2,.7,.2,1)` · `--dur-fast` 160ms · `--dur-base` 240ms; all transitions off under `prefers-reduced-motion` |

## Signature brand devices

- **Messaging stack.** Headline on a white plate, lead on a Mid Purple plate offset by 28px, both with **square corners (r0)**. This is an Azercell signature and must not be rounded.
- **Spark.** Elliptical arcs used as decoration only (`icons/spark-hero.svg`, fallback covers): `aria-hidden`, `pointer-events: none`, never over text.
- **Price badge.** Yellow circle Ø124 (mobile Ø96), rotated −8°, text in `--c-purple-deep`.

## Icons

14 outline SVGs in `design/frontend-kit/icons/`: 24×24, 2px stroke, rounded joins, `currentColor`. Set: `new`, `top`, `featured`, `categories`, `calendar`, `note`, `search`, `menu`, `play`, `pause`, `chevron-left/right/down`, `arrow-right`, plus decorative `spark-hero.svg`. No emoji in UI.

## Logos

In `design/frontend-kit/logos/` (transparent PNG): ZəngimCELL, Azercell purple, Azercell white, DSC.

- Logos go **only on white or silver** backgrounds.
- The ZəngimCELL logo used on all current boards is the **purple** one from the live zengim.az (adopted 2026-12-04). The kit still contains the earlier teal version; replace it with the purple file when the developer supplies an SVG. The purple logo's gradient icon conflicts with the brand book's no-gradient rule and needs sign-off.
- Footer sizes: ZəngimCELL 196 wide, Azercell h34, DSC h52. DSC is a small PNG (160×113); an SVG or 2× PNG is still needed.

## Rules that are easy to break

1. Green only for the main CTA, yellow only for the price badge. Never a section background.
2. Text on green, yellow or blue is `#3A1458`, never white.
3. White text on Mid Purple or Electric Blue only at ≥24px.
4. Messaging-stack plates and CTA have no radius.
5. No shadows, gradients or radii beyond the tokens.
6. Do not replace Azerbaijani letters with Latin look-alikes.
