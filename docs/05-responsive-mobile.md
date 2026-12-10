# 05 · Responsive & mobile

## Breakpoints

| Width | Layout |
|---|---|
| **≥1280** desktop | Sidebar 260 + content (max 1240), 6 cards per row |
| **768–1279** tablet | Sidebar 240, 4 cards per row, 24px side padding |
| **<768** mobile | Sidebar hidden. Header with logo (148) + burger; full-width search; category chips; collections as horizontal scroll rows with scroll-snap (card 148); floating player; `main` gets 120px bottom padding so the player never covers content |

Reference build media queries: `max-width: 1279px`, `max-width: 767px`, `prefers-reduced-motion: reduce`.

## Mobile behaviour

- The burger opens a left drawer (AntD `Drawer`, `placement="left"`) with the sidebar content. **The drawer is closed on load.**
- Hero: decorative card hidden, price badge Ø96 below the text, CTA full width, display type 30px.
- Section titles 24px; codes 18px; lead 16px.
- Player: fixed bar, bottom 12px, `--shadow-float`.
- Input font size ≥16px so iOS does not zoom on focus.
- No horizontal page scroll at 390, 768, 1280 or 1440.

## ZəngimCELL AI on mobile

The design canvas has a **clickable mobile prototype** (390×844, one phone that runs the whole flow) and a **7-screen overview** ("Mobile — 7 ekran, icmal"):

1. Home with the three modes, "Necə işləyir" (3 steps) and pricing ("Ayda 1 melodiya pulsuz", "Hər növbəti — 1,80 AZN", "ZəngimCELL abunəçisi olmaq kifayətdir")
2. Description (with moderation block demo)
3. Number + SMS code
4. Lyrics review and voice choice
5. Own voice recording (when "Öz səsim" is chosen)
6. Generation → variant and 30s fragment
7. Connection confirmation (same locked number, second OTP) → done

The back button in the header works on every step. Touch targets ≥44px, visible focus, animations off under reduced motion.
