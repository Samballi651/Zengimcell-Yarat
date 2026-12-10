# 09 · Frontend handoff (home page)

Full kit: [`design/frontend-kit/`](../design/frontend-kit/). Its original [`INSTRUCTION.md`](../design/frontend-kit/INSTRUCTION.md) and [`README.md`](../design/frontend-kit/README.md) are in Russian; this page is the English summary.

**Task:** move the zengim.az home page onto the Azercell brand system. Only the visual layer changes; structure, routes, API and data stay. **Estimate:** 3–5 working days for the home page plus the shared header, sidebar, player and footer.

## Start here (15 minutes)

1. Open `design/frontend-kit/reference/index.html` in a browser and resize from 1440 to 390.
2. Look at the `preview-*.png` files.
3. Read [03 · Components](03-components.md) and [02 · Brand](02-brand-design-system.md).
4. Open the canvas (link in the [README](../README.md#design-sources)). Priority on conflicts: **canvas → reference/index.html → docs**.

## Kit contents

| Path | What | How to use |
|---|---|---|
| `tokens/tokens.css` | Brand CSS variables | Import globally in `app/globals.css` |
| `tokens/tokens.json` | Same tokens as JSON | Source for Tailwind / AntD / Figma Tokens |
| `integration/fonts.ts` | `next/font` setup (Inter, Inter Tight; Lota stub) | Copy to `app/fonts.ts` |
| `integration/tailwind.config.snippet.js` | Colours, fonts, radii | Merge into `theme.extend` |
| `integration/antd-theme.ts` | Ant Design v5 theme | Wrap the app in `ConfigProvider` |
| `reference/index.html`, `styles.css`, `app.js` | Reference markup, styles, behaviour | Copy block structure and classes; port logic to React state |
| `icons/*.svg` | 14 icons + Spark | `public/icons` or SVGR components |
| `logos/*.png` | Transparent logos | `public/images` |

The integration files were not tested in the live project; some AntD theme keys may need small fixes for its version.

## Steps

1. **Tokens & fonts**
   ```bash
   cp tokens/tokens.css            src/styles/tokens.css
   cp integration/fonts.ts         src/app/fonts.ts
   cp integration/antd-theme.ts    src/theme/antd-theme.ts
   cp -r icons                     public/icons
   cp logos/*.png                  public/images/
   ```
   - `globals.css`: `@import './tokens.css';` and `body { background: var(--bg-page); font-family: var(--font-text); }`
   - `layout.tsx`: `<html lang="az" className={`${fontText.variable} ${fontDisplay.variable}`}>`
   - Remove Roboto (`font-roboto` on `<main>`) and Open Sans.
   - Fonts via `next/font/google`: Inter 400–800, Inter Tight 700–900, subsets `latin`, `latin-ext`, `cyrillic`, `display: swap`.
   - AntD: `colorPrimary: #5C2483`, `borderRadius: 8`, brand `fontFamily`.
2. **Map components** — see the table in [04 · Home page](04-home-page.md#mapping-current-markup--new-components).
3. **Hero** in HTML with the slide data model; Spark with `pointer-events: none` and `aria-hidden`.
4. **Track card** with cover + fallback tile, states and initials rule ([03](03-components.md#track-card-details)).
5. **Player**: one global `<audio>`, shared state, real `timeupdate` / `ended`.
6. **Responsive** per [05](05-responsive-mobile.md); mobile drawer closed on load.

## Acceptance checklist

**Visual**
- [ ] Colours match `tokens.css` (hero `#5C2483`, background `#EDEDED`)
- [ ] Headings Inter Tight 800/900, text Inter; no Roboto anywhere
- [ ] Hero matches the canvas at 1440 and 390
- [ ] Footer: three transparent logos on white

**Behaviour**
- [ ] Play on a card starts the melody and updates the mini player; another card stops the previous one
- [ ] "Kateqoriyalar" expands/collapses and `aria-expanded` changes
- [ ] Anchors `#new … #sanat`, routes `/new … /sanat` and `/music/{code}` work as before

**Responsive**
- [ ] No horizontal page scroll at 390, 768, 1280, 1440
- [ ] On mobile the player never covers the last content; the menu is closed on load

**Accessibility**
- [ ] All interactive elements are `<a>` / `<button>`, ≥44×44
- [ ] Visible focus: `:focus-visible { outline: 3px solid #00B0DB; outline-offset: 3px }`
- [ ] Icon buttons have `aria-label`; decorative SVGs `aria-hidden`
- [ ] Lighthouse Accessibility ≥ 95

**Performance**
- [ ] Covers `loading="lazy"` with dimensions; LCP image (logo) not lazy
- [ ] Fonts via `next/font` with `display: swap`
