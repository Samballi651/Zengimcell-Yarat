# 08 · ZəngimCELL AI — solution architecture

Proposed architecture (2026-12-10). To be agreed with Azercell and validated in a PoC.

## Overview

```
 zengim.az / Azercell self-care app (ZəngimCELL AI web wizard)
                 │ HTTPS
          ┌──────▼──────┐
          │ API Gateway │  rate limits, anti-fraud, number-bound sessions
          └──────┬──────┘
   ┌─────────────┼───────────────┬────────────────┐
┌──▼───┐   ┌─────▼──────┐   ┌────▼─────┐   ┌──────▼───────┐
│ Auth │   │Orchestrator│   │ Billing  │   │ Admin / CMS  │
│ OTP  │   │ (requests) │   │ quota +  │   │ moderation,  │
└──┬───┘   └─────┬──────┘   │ 1,80 AZN │   │ complaints,  │
   │        job queue       └────┬─────┘   │ dictionary   │
   │   ┌─────────┼─────────┐     │         └──────────────┘
   │ ┌─▼──────┐┌─▼──────┐┌─▼───────┐
   │ │ LLM    ││Moder-  ││ Music / │
   │ │ lyrics ││ation   ││ voice + │
   │ │        ││3 levels││ audio   │
   │ └────────┘└────────┘└─────────┘
   │                         │
┌──▼─────────────────────────▼──────────────┐
│ Azercell: SMS gateway · DCB billing ·     │
│ ZəngimCELL RBT platform (ringback tones)  │
└───────────────────────────────────────────┘
 Storage: PostgreSQL (metadata, audit) + S3-compatible (audio, voice)
```

## Components

1. **Frontend.** The wizard from the canvas, on zengim.az and in the self-care app WebView. If the user is logged in to the app, the number can come from there and the first OTP can be skipped.
2. **Auth (OTP).** SMS via the Azercell gateway. Checks: Azercell number and active ZəngimCELL subscription. Issues a session token bound to the MSISDN. Limits: max 3 codes per 15 minutes, block after 5 wrong entries.
3. **Orchestrator.** Each creation is a request with a state machine:
   `draft → lyrics → lyrics_approved → generating → audio_check → ready → connected`.
   Heavy steps run in workers via a queue (Redis or RabbitMQ). The frontend gets status by polling or SSE.
4. **LLM service.** Writes lyrics for Musiqi, Şeir and Assistent with content rules in the system prompt. Only the description is sent out, never the number or user data. Behind an adapter so the model can be swapped.
5. **Moderation (3 levels).** See [07](07-moderation.md).
   - L1, instant: normalisation (translit, Cyrillic/Latin, symbol swaps) + dictionary (az/ru/tr/en).
   - L2, semantic: LLM classifier risk score → low pass / medium manual / high block. Runs on the description and each edit.
   - L3, audio: speech recognition compared with approved lyrics; for own voice also single speaker, no third-party music, no celebrity voice.
6. **Music, voice, audio.**
   - **Provider: ElevenLabs** (decided 2026-12-10), behind an adapter.
   - Own voice: simple path = user recording over a generated backing track; advanced = voice cloning (explicit consent, sample stored as personal data).
   - Post-processing (ffmpeg): cut ~30s, normalise loudness, convert to the RBT platform format (often narrowband telephone audio; format to confirm with Azercell).
7. **Billing.** Quota: 1 free melody per calendar month per number. Then 1,80 AZN via DCB (charged to the number's account). Charge at connection confirmation, not at generation. Idempotency key against double charges.
8. **Ringback connection.** Second OTP to the same number → server checks creation number = connection number, else reject → RBT platform API: upload personal content and assign it to the number. Marked personal, never in the catalogue.
9. **Admin / CMS.** Manual review queue, caller complaints, turning off a tone on violation, dictionary, reports, audit log (number, text, decision, rules version).
10. **Data & hosting.** Personal data (number, voice, audio) stored in Azerbaijan (Azercell data centre or local cloud). Voice kept only while the tone is active, deleted on request, never used for training. External AI services get only anonymised text/audio without the number.

## ElevenLabs integration

**Music (Eleven Music API, compose)**
- A song is described by a **composition plan**: sections such as `[Verse]`, `[Chorus]` with exact lyrics, in any language. We send only moderation-approved lyrics, so the model does not invent its own.
- Length is set exactly (3s to 10 min). For ringback: 30s.
- Styles are a list of English tags, e.g. "azerbaijani pop", "warm", "acoustic"; negative styles are supported.
- Word-level timestamps help the audio check.
- Artist names in styles are rejected, which matches the ban on imitating stars.

**Voice**
- Eleven v3 / v4 text-to-speech officially supports Azerbaijani → covers Assistent and Şeir narration.
- Voice cloning from the same vendor covers "Öz səsim".
- Whether the **music** model sings Azerbaijani well is not stated in the docs. This is the main thing to test.

Docs: [Composition plans](https://elevenlabs.io/docs/eleven-api/guides/how-to/music/composition-plans) · [Compose API](https://elevenlabs.io/docs/api-reference/music/compose.md) · [Supported languages](https://elevenlabs.io/docs/help-center/other/what-languages-do-you-support)

### Why ElevenLabs (options reviewed 2026-12-10)

| Option | Official API | Vocals + own lyrics | Notes |
|---|---|---|---|
| **ElevenLabs Music** ✔ | Yes | Yes | Trained on licensed data; commercial use allowed except film/TV/radio — ringback use must be confirmed in the contract. ≈ $0,15/min |
| Google Lyria 3 | Yes (preview) | Yes | Cheapest ($0,04 per 30s clip); training-data licensing unclear; SynthID watermark |
| Suno | Closed partner beta | Yes, best vocals | Unofficial "Suno API" wrappers violate Suno terms — not allowed |
| Mureka | Yes | Yes | Pricing on request |
| MiniMax, Udio | Closed / no | — | Not usable |
| Stable Audio | Yes | Mostly instrumental | — |
| ACE-Step (open source) | Self-hosted | Yes | Full data control; Azerbaijani quality unknown |

**Unit economics (estimate):** one generation $0,04–0,15; with two variants and a couple of regenerations ≈ $0,2–0,6 per melody. 1,80 AZN (≈ $1,06) leaves margin and the free monthly melody is affordable. To confirm in the PoC.

## Testing the provider

1. **Manual check (1–2 days).** Same 20 ready-made Azerbaijani lyrics (4–6 lines each) through the provider's own UI. Include hard letters (ə, ğ, ı, ö, ü, q, x, ç, ş), ZəngimCELL AI scenarios (birthday with a name, "I'll call back", "in a meeting", kids' song, joke), styles (pop, rap, ballad, meykhana, mugham-flavoured ethno, kids) and Şeir readings.
2. **Scoring (1–5):** Azerbaijani pronunciation (native speakers); intelligibility (Whisper WER vs source text); lyric accuracy; **sound over the phone** (re-encode to 8 kHz narrowband and listen); music quality; 30s fit; speed and stability. Blind test with 8–10 native speakers of different ages.
3. **API check (~1 week):** exact lyrics, length control, latency, error rate, real price per track, voice cloning on 3–4 staff recordings with consent.
4. **Vendor questions:** ringback use allowed? IP indemnity? Data location and no training on our data? Official Azerbaijani support in Music? Volume pricing (e.g. 50k tracks/month)?

## Roadmap

1. **ElevenLabs account** with Music API access; manual test on 20 texts in phone quality.
2. **Letter to ElevenLabs Enterprise sales** (see vendor questions, plus voice cloning of subscribers with consent).
3. **Azercell technical meeting:** RBT platform API for a personal tone, audio format, SMS gateway, DCB billing, ZəngimCELL subscription check, security and hosting requirements, max tone length (designed for 30s), MSISDN header enrichment.
4. **Legal:** music licence for ringback use, voice consent, personal data law, content rules agreed with Azercell.
5. **PoC (2 weeks):** text → moderation → ElevenLabs → speech-recognition check → 30s in ringback format. Measure Azerbaijani quality, false-block rate, time and cost per melody.
6. **MVP (~8–10 weeks after Azercell answers):** Musiqi and Şeir with AI voice, OTP, billing, ringback connection, moderation admin.
7. **Phase 2:** own voice, Assistent mode, later sharing.

**Main risks to close before development:** RBT platform API, music licence, Azerbaijani vocal quality, generation cost.
