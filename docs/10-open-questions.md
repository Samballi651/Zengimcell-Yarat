# 10 · Open questions & decisions

Decided items are in the [decision log](01-overview.md#decision-log).

## Home page redesign

| # | Question | Owner | Notes |
|---|---|---|---|
| 1 | **Lota Grotesque web licence** (woff2) | Azercell marketing | Only `--font-display` / `--font-text` change once files arrive |
| 2 | Melody **preview length** and audio source | ZəngimCELL / dev | 30s placeholder in the player |
| 3 | Content for hero **slides 2 and 3** | Marketing | Only slide 1 is designed; the live site's melody slides need restyling |
| 4 | **DSC logo** as SVG or 2× PNG | DSC | Current PNG is 160×113 |
| 5 | Approve the **purple ZəngimCELL logo** (gradient icon vs brand rules) and supply it as SVG | Brand owner | Kit still has the teal PNG |
| 6 | Remaining fixes on the live build | Frontend dev | List in [04](04-home-page.md#review-of-the-live-build-2026-12-04) |

## ZəngimCELL Yarat

| # | Question | Owner | Notes |
|---|---|---|---|
| 1 | RBT platform API to upload a **personal tone for one number** (no catalogue) | Azercell | Blocks launch; ask first |
| 2 | Ringback **audio format** and **max length** | Azercell | Designed for 30s |
| 3 | SMS gateway, **DCB billing**, ZəngimCELL subscription check, MSISDN header enrichment | Azercell | |
| 4 | ElevenLabs contract: ringback use, IP indemnity, voice cloning, no training on our data, data location, volume price | ElevenLabs sales | |
| 5 | Quality of **Azerbaijani singing** in Eleven Music | PoC | Main unknown |
| 6 | Content rules agreed with Azercell | Azercell + legal | |
| 7 | Who does **manual moderation** and SLA | Ops | |
| 8 | Voice and log **retention** policy (personal data law) | Legal | Proposal: keep voice only while tone is active |
| 9 | **Generation attempt limit** per day | Product | Currently unlimited; only connection is paid |
| 10 | Keep the **second OTP** at connection? | Product | Added by design; can be removed |
| 11 | 24h pause after 3 blocks in a row | Product | Proposal |
| 12 | Complaint channel for callers in the personal-only version | Product / ops | |
| 13 | Sharing / catalogue | Product | Later phase |
