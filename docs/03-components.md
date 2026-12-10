# 03 · Components

Class names match [`design/frontend-kit/reference/index.html`](../design/frontend-kit/reference/index.html) and `styles.css`.

| Component | Class | Key sizes | States / behaviour |
|---|---|---|---|
| Sidebar | `.sidebar` | 260px (tablet 240), sticky, padding 28/20/24, gap 28 | Hidden on mobile → `.topbar` + `.chips`; burger opens a left drawer with the same content |
| Nav item | `.nav-item` | h48, r8, padding 0 14, icon 24, gap 14 | hover `--c-purple-05`; active `aria-current="page"` → `--c-purple-10`, 700, purple |
| Categories | `.nav-sub` | padding-left 52, item h36, 15px | Toggle button with `aria-expanded`; 10 categories |
| Mini player | `.player` | r12, padding 16, button 44 | idle / playing / paused; mobile `.player--mobile` fixed bottom 12 with `--shadow-float` |
| Top bar | `.topbar` | min-h 76, padding 14 40 | Links "Xidmət haqqında", "FAQ", "Əlaqə" at 15/600 + search |
| Search | `.search` | h48, pill, 2px `--c-purple-20` border, round button 40 | focus: purple border, white bg; placeholder "Melodiya, ifaçı və ya kod" |
| Hero | `.hero` | min-h 420, r16, padding 48 56 | Carousel: dots 12×4 (active 24×4 white), arrows 44×44 r0 |
| Messaging stack | `.hero__title` + `.hero__lead` | White plate + Mid Purple plate offset 28px | r0 mandatory |
| CTA | `.btn-cta` | h52, padding 0 28, r0, 800 16px, +4% tracking | hover `#A9BA00`; focus ring 3px blue |
| Price badge | `.price` | Ø124 (mobile 96), yellow, rotate −8° | Price / promo only |
| Section title | `.section__title` | 30px (mobile 24), Electric Blue marker 32×4 above | — |
| "Show all" link | `.section__more` | — | Text "Hamısını göstər" + arrow |
| Track card | `.track` | r12, padding 10/10/16; cover 1:1 r8; Play 48 (mobile 44) | hover: 2px purple ring + translateY(−2px); playing: `.is-playing`, Play → Pause on green, `aria-pressed="true"` |
| Track grid | `.grid` | `repeat(auto-fill, minmax(156px,1fr))`, gap 16 → 6 per row at 1440 | Tablet 4 columns; mobile horizontal scroll, card 148, scroll-snap |
| Footer | `.footer` | White, 4px purple top border, padding 40/40/28 | "Tərəfdaşlar" block with transparent logos |

## Track card details

- Code: Inter Tight 800 20px, purple. Title: 14px, two lines max, muted.
- Cover: `/music_images/{code}.jpg` as `<img loading="lazy" alt="">` inside `.track__cover`, `object-fit: cover`.
- Fallback when there is no cover or it fails (`onError`): coloured tile `v-{(sectionIndex + itemIndex) % 4}`, artist initials and a Spark arc.
- Initials: `title.split(' - ')[0]` → first letters of the first two words → `toLocaleUpperCase('az')`.
- Play button: `aria-label="Dinlə: {title}"`, `aria-pressed`.

## Player behaviour

- One `<audio>` for the whole app (context or store). Cards and mini player read one state: `{ code, title, playing, currentTime, duration }`.
- Only one melody plays at a time. Clicking the playing card pauses it.
- `reference/app.js` fakes the timer; replace with real `timeupdate` / `ended` events. Preview length is a 30s placeholder.

## ZəngimCELL AI components (from the design canvas)

| Component | Notes |
|---|---|
| Mode cards | Three large cards: Musiqi, Şeir, Assistent. CTA adapts: "Mahnı yarat" / "Şeir yarat" / "Salamlama yarat" |
| Step bar | 4 numbered steps with checkmarks: Təsvir → Sözlər və səs → Dinlə və seç → Qoşulma |
| Step card | Current step on the left; actions pinned to the bottom; a disabled button always says why, e.g. "Bir cümlə yaz və ya ideyalardan birini seç" |
| Summary panel "Sənin melodiyan" (desktop) | Always visible on the right: mode, voice, fragment, number (with lock after OTP), price ("Pulsuz" or "1,80 AZN"), plus a tip for the current step |
| Idea chips | One tap fills the description field |
| Collapsed options | Genre and mood preselected and collapsed into one line, e.g. "Janr: Pop · Əhval: Şən", marked "istəyə görə" |
| Moderation alert | Orange field highlight, reason and offending fragment, one-tap fix "Problemli hissələri sil" |
| OTP input | 4 digits, auto-submits on the 4th, paste from SMS, resend after 45s with countdown, "SMS pulsuzdur" |
| Locked number chip | "+994 50 123 45 67 · təsdiqlənib" with a lock icon; also shown in the top bar after verification |
| Generation progress | Progress bar, current stage, "~2 dəq", the user's lyrics, and "Gözləməyə ehtiyac yoxdur — hazır olanda SMS göndər" |
| Variant picker | Two variants side by side, each with Play and "Bunu seç" |
| Fragment selector | 30-second window on the waveform, auto-placed on the chorus for songs, movable; "Zəngdə necə səslənir" preview |
| Voice recorder | Record in browser or upload MP3/M4A/WAV; required consent checkbox "Yazıda yalnız mənim səsim var..." |
