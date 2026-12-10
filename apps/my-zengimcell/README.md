# ZəngimCELL AI — web app (dev build)

The ZəngimCELL AI wizard from [docs/06](../../docs/06-ai-feature.md): a subscriber creates their own ringback tone in **Musiqi**, **Şeir** or **Assistent** mode. Built to be mounted later as a section of zengim.az (default path `/my`), on the ZəngimCELL design tokens from [`design/frontend-kit`](../../design/frontend-kit/).

**Stack:** Next.js 16 (App Router) + React 19 + TypeScript, plain CSS on `tokens.css`. All classes are prefixed `mz-` so they don't clash with the main site.

## Run

```bash
npm install
cp .env.example .env.local   # optional
npm run dev                  # http://localhost:3000/my
npm test                     # unit tests
```

## What is real and what is mocked

| Part | State |
|---|---|
| Wizard UI: describe → number + OTP → lyrics & voice → generation → listen & choose 30s → connect OTP → done | Real |
| L1 moderation (normalisation, Cyrillic/symbol swaps, dictionary, "Problemli hissələri sil") | Real logic, placeholder word list |
| L2 AI moderation of description, name and lyrics (meaning, not just words; az/ru/tr/en) | Real when `GEMINI_API_KEY` is set (Gemini Flash, JSON-schema verdict low/medium/high; a safety-filter block counts as high). High blocks, medium lets generation run but holds connection for a moderator. Without a key only L1 runs. |
| Lyrics writer (message to the caller, az/ru/tr) | Real when `GEMINI_API_KEY` is set: Gemini writes the song, poem or greeting in the chosen language, then the words go through L1 + L2 moderation like user text (blocked → template, borderline → moderator). "Yenidən yaz" asks for a clearly different version. Without a key, or if the call fails, offline templates are used. |
| Number binding: session bound to the OTP-verified number; connect rejected if the number differs | Real (server-enforced) |
| Pricing: 1 free per calendar month for subscribers, then 1,80 AZN; charge only at connection; idempotency key | Real logic, in-memory ledger |
| Music & voice generation | **ElevenLabs** when `ELEVENLABS_API_KEY` is set (Music API `music_v2_5` with a composition plan of the approved lyrics; Eleven v3 TTS for Assistent). Without a key, a local synth stands in. The provider is never named in the UI. |
| Lyrics writer | Templates (LLM adapter later) |
| SMS gateway, ZəngimCELL subscription check, DCB billing, RBT platform upload | Mocked (`TODO(prod)` in code). With `MOCK_OTP=true` the code is shown on screen. |
| Storage | In memory, reset on restart (PostgreSQL + S3 later) |

Test rule: numbers ending in **0** start without a ZəngimCELL subscription (to see the non-subscriber copy and price).

## Environment

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_BASE_PATH` | `/my` | Mount path. Empty string = site root. Build-time. |
| `SESSION_SECRET` | — | HMAC key for the session cookie (16+ chars). Required in production. |
| `MOCK_OTP` | — | `true` = no SMS, code returned to the UI. Test hosts only. |
| `ELEVENLABS_API_KEY` | — | Turns on real generation. Keep it in the host's secret store, never in git. |
| `GEMINI_API_KEY` | — | Turns on L2 AI moderation. Host secret store only. |
| `GEMINI_MODERATION_MODEL` | `gemini-3.8-flash` | Model for L2 moderation. |
| `GEMINI_LYRICS_MODEL` | same as moderation model | Model for the lyrics writer. |
| `GEMINI_FALLBACK_MODEL` | `gemini-3.5-flash-lite` | Used when the main model is overloaded. |
| `ELEVENLABS_VOICE_FEMALE` / `ELEVENLABS_VOICE_MALE` | — | Voice ids for Assistent TTS. |
| `ELEVENLABS_MUSIC_MODEL` | `music_v2_5` | |
| `ELEVENLABS_TTS_MODEL` | `eleven_v3` | |
| `AI_TRACK_SECONDS` / `NEXT_PUBLIC_AI_TRACK_SECONDS` (old `YARAT_*` names still read) | `45` | Generated length; the user picks a 30s window. Cost ≈ length × 2 variants. |

## Mounting into zengim.az

Either deploy this app behind the main site's reverse proxy at `/my` (`basePath` already handles assets, API and cookies), or copy `components/`, `lib/` and `app/api/` into the main Next.js app. The main site's header/footer can replace the local top bar.
