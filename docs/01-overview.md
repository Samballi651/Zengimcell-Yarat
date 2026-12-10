# 01 · Overview & goals

## Product context

**ZəngimCELL** is Azercell's ringback-tone service: subscribers choose the melody their callers hear instead of the standard ring. **zengim.az** is the catalogue site. Today a tone is set by catalogue code (`*185*<code>#YES` or SMS to 6900).

The site is built on **Next.js + Ant Design + Tailwind**. The partner footer shows Azercell and DSC.

## Workstream 1 — home page redesign

**Brief:** redesign the zengim.az home page following the Azercell brand book, using the ZəngimCELL logo, **without changing the site structure**.

Goals:
- Bring the page onto the Azercell brand system (purple-led palette, brand typography, "messaging stack" banner, Spark arcs, outline icons).
- Keep the information architecture, routes, anchors and data exactly as they are, so the change is a visual-layer swap.
- Give the frontend developer a ready-to-implement kit (tokens, reference build, icons, logos, instructions).
- Fix obvious copy errors on the current site.
- Make mobile a first-class layout, not a squeezed desktop.

Status: the kit v1.0 was delivered on 2026-11-04 and the developer shipped most of it. A review of the live build on 2026-12-04 lists the remaining fixes (see [04 · Home page](04-home-page.md#review-of-the-live-build-2026-12-04)).

## Workstream 2 — ZəngimCELL AI

**Brief:** a new feature on zengim.az where a subscriber creates their own ringback tone.

- Three modes: **Musiqi** (a song), **Şeir** (a poem read over music), **Assistent** (a spoken greeting for callers).
- The voice is either an **AI voice** or the user's **own voice** (recorded in the browser or uploaded).
- Every piece of text is **moderated**, so offensive content cannot be created.
- The result is set as the ringback tone of **the user's own number only** — personal use, no sharing for now.
- The number that creates the tone and the number it is connected to **must be the same**, verified by OTP.
- Pricing: **1 melody per month free** for ZəngimCELL subscribers, **each next one 1,80 AZN**.
- Music/voice provider: **ElevenLabs** (decided 2026-12-10). The provider is **never named to users**.

Status: designed and prototyped (desktop + mobile, clickable, fully in Azerbaijani). Next steps are the Azercell technical meeting, the ElevenLabs commercial agreement and a 2-week PoC (see [08 · Architecture](08-architecture.md#roadmap)).

## Out of scope (for now)

- Sharing a ZəngimCELL AI tone with friends, codes for others, or publishing to the catalogue.
- Pages other than the home page (header, sidebar, player and footer are shared, so they change site-wide).
- Backend changes for the home page redesign.

## Decision log

| Date | Decision |
|---|---|
| 2026-11-04 | Visual layer only; structure, URLs and data unchanged |
| 2026-11-04 | Inter / Inter Tight stand in for Lota Grotesque until a web licence is available |
| 2026-11-04 | White footer so ZəngimCELL, Azercell and DSC logos sit on a light background in their own colours |
| 2026-12-04 | Purple ZəngimCELL logo from the live zengim.az used on all boards (replaces the earlier teal one) |
| 2026-12-04 | Feature named **ZəngimCELL Yarat**, three modes Musiqi / Şeir / Assistent |
| 2026-12-04 | Tone goes on the user's own ringback only; personal use, no sharing or codes |
| 2026-12-04 | User may choose AI voice or own voice |
| 2026-12-04 | Same number for creation and connection, verified by OTP |
| 2026-12-04 | The generation provider is not mentioned anywhere in the user interface |
| 2026-12-04 | Pricing: 1 free melody per month for subscribers, then 1,80 AZN each |
| 2026-12-10 | Renamed **ZəngimCELL Yarat → ZəngimCELL AI** (YARAT is an existing art centre in Baku). Code, routes (`/api/ai/…`) and docs follow; the repo, the Render service and the design canvas keep the old name for now |
| 2026-12-10 | Words are the subscriber's message to the caller, not about calls; languages az / ru / tr |
| 2026-12-04 | Wording: "Qoşulma" instead of "Qurulma"; buttons use the softer "Qoşulmanı təsdiqlə" |
| 2026-12-10 | ElevenLabs chosen as the music/voice provider |
