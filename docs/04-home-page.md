# 04 · Home page

The redesign keeps the order of blocks, navigation, routes and anchors of the current zengim.az. Only the visual layer changes.

Previews: [`preview-desktop.png`](../design/frontend-kit/preview-desktop.png), [`preview-desktop-full.png`](../design/frontend-kit/preview-desktop-full.png), [`preview-mobile.png`](../design/frontend-kit/preview-mobile.png).

## Page structure (top to bottom)

1. **Sidebar (left, sticky).** Logo; "Yenilər", "Top", "Seçilmişlər"; expandable "Kateqoriyalar" (10 categories); mini player at the bottom.
2. **Top bar.** "Xidmət haqqında", "FAQ", "Əlaqə" and search.
3. **Hero carousel.** Annual package slide: messaging stack (white title plate + Mid Purple lead plate), decorative "1 illik" card, yellow price badge "Cəmi 18 AZN", green CTA "ƏTRAFLI", Spark arcs behind. Built in **HTML, not as an image**.
4. **13 collections**, 6 melodies each, every card with code and title and a "Hamısını göstər" link. Section anchors, in order: `#new`, `#top`, `#featured`, `#patriot`, `#classic`, `#funny`, `#film`, `#poem`, `#islam`, `#turk`, `#xarici`, `#rus`, `#sanat`. Codes and titles in the reference build are real data from the site.
5. **Footer.** White, 4px purple top border, transparent ZəngimCELL logo, "Tərəfdaşlar" block with Azercell (purple) and DSC.

## Mapping current markup → new components

| Current site | Becomes | What to do |
|---|---|---|
| `header.ant-layout-header` (logo, 3 links, search) | `.topbar` | Logo moves to the sidebar (stays in the header on mobile); links 15/600; pill search 48px with round button |
| Side menu `ul.ant-menu` | `.sidebar` + `.nav-item` | 260px sticky; icons from `/icons`; active item with `aria-current="page"` |
| Player under the menu (`fallback.svg`, 00:00) | `.player` | Purple card; floating bar on mobile |
| Image banner + "ƏTRAFLI" | `.hero` | Messaging stack + price + CTA in HTML |
| `main#new` … `#sanat` | `.section` | Keep ids and order; `h2` 30px Inter Tight 800 + blue marker |
| Card (img, `play.png`, code `text-blue-0`, title `text-gray-1`) | `.track` | SVG play button; code 800 20px purple; title 14px, 2 lines |
| "Hamsını göstər" | `.section__more` | "Hamısını göstər" + arrow |
| `footer#request` | `.footer` | White, purple top border, logos from `/logos` |

Replace legacy utility classes `text-blue-0`, `text-gray-1`, `hover:text-green-0` with tokens (`--c-purple`, `--c-text-muted`, `--c-purple-mid`). Remove the Roboto font (`font-roboto` on `<main>`).

## Hero slide data model

Banners are managed content so they can change without a designer:

```ts
type HeroSlide = {
  eyebrow: string;
  title: string;
  lead: string;
  price?: string;      // e.g. "18" → yellow badge "Cəmi 18 AZN"
  ctaText: string;     // "ƏTRAFLI"
  ctaHref: string;
  howTo: string;       // how to activate, e.g. USSD / SMS
};
```

On mobile the decorative "1 illik" card is hidden, the badge (Ø96) sits under the text and the CTA is full width.

## Copy fixes

| Was | Now |
|---|---|
| Hamsını göstər | **Hamısını göstər** |
| Kategoriyalar | **Kateqoriyalar** |
| Axtarış edin... | **Melodiya, ifaçı və ya kod** |

## Menu entry for ZəngimCELL AI

The design canvas adds a sidebar item **"ZəngimCELL AI"** with a green "YENİ" label, and replaces "Kateqoriyalar" with **"Mahnılarım"** on the ZəngimCELL AI page, because created melodies live there. On mobile the entry is a large purple card above the "Yenilər" collection.

## Review of the live build (2026-12-04)

The redesign is live and broadly matches the design (checked at 1440 and 390).

**Done as designed:** Azercell colours, silver background, white sidebar; hero with white and lilac plates, "Cəmi 18 AZN" badge and green "ƏTRAFLI"; working mini player (floating bar on mobile); purple bold codes; white footer with "Tərəfdaşlar" and transparent Azercell and DSC logos; "Kateqoriyalar" and search placeholder fixed; Inter and Inter Tight loaded.

**Added by the developer:** a purple ZəngimCELL logo with a gradient icon (later adopted on the boards; the gradient needs brand sign-off); five melody slides in the carousel on a stock microphone photo with glow; Instagram, Facebook and WhatsApp icons in the footer.

**Still to fix:**
1. **Mobile: the menu is open on first load** and covers the page. Most serious issue.
2. **No logo in the mobile header**; four icons (search, info, chat, phone) instead of the designed search + category chips.
3. **Section titles and cards still on Roboto** at weight 400 instead of Inter Tight 800; no blue marker; Roboto and Open Sans still loaded.
4. **"Hamsını göstər"** not yet corrected.
5. **Active menu item not highlighted** ("Yenilər").
6. **"ƏTRAFLI" button too small**: 14px semibold instead of 16px bold.
7. **Melody slides off-brand**: stock photo, gradient glow, Play button over the song title. Move them to the same plate layout as the first slide.

Items 1–6 are small CSS/markup fixes, roughly one day of work.
