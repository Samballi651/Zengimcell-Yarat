# 06 · ZəngimCELL Yarat — product spec

## What it is

A wizard on zengim.az (and in the Azercell self-care app WebView) where a ZəngimCELL subscriber creates a personal ringback tone. Callers to that number hear it instead of the standard ring.

- **Personal use only.** The tone goes on the creator's own number. No sharing, no codes for friends, no catalogue (a later phase).
- **The provider is invisible.** Users never see the name of the generation service. Stage labels are neutral: "Musiqi bəstələnir", "Səs yaradılır", "Səsin musiqiyə salınır".

## Modes

| Mode | Output | Inputs | Length |
|---|---|---|---|
| **Musiqi** | A song | Description, genre (Pop, Muğam, Rep…), mood, language (or instrumental), optional name to sing, voice | Generated full, 30s fragment chosen |
| **Şeir** | A poem read over music | Theme, style (klassik, müasir, uşaq), background music (fortepiano, tar, saz, none), male/female voice | 30s fragment |
| **Assistent** | A spoken greeting for callers, e.g. "Salam! Siz Elvinə zəng etmisiniz, hazırda iclasdayam..." | Situation (work, family, friends, holiday), tone | <30s, no fragment step |

## Voice

"Kim oxusun?" (shown on the lyrics step, when the text is visible):
- **Süni intellekt səsi** — female or male AI voice.
- **Öz səsim** — after lyrics approval a step "Səsini yaz və ya yüklə" shows the text to read or sing. Record in the browser or upload MP3, M4A or WAV. Required consent: "Yazıda yalnız mənim səsim var...". One click returns to the AI voice.
  - Musiqi: the user's voice is laid over the generated music.
  - Şeir and Assistent: background music is added to the recording.
  - The recording is moderated the same way as AI audio (see [07](07-moderation.md)).

## User flow

Step bar: **Təsvir → Sözlər və səs → Dinlə və seç → Qoşulma**

1. **Təsvir (describe).** Pick a mode. Empty field with an example hint and idea chips. Genre and mood preselected and collapsed. Live moderation: on a violation the field turns orange, the reason and fragment are shown, "Sözləri yarat" is disabled; "Problemli hissələri sil" fixes it in one tap. Browsing and describing need no login.
2. **Number + OTP** (on the first "Sözləri yarat"). "Melodiya hansı nömrə üçündür?": +994 field, then a 4-digit code. Non-Azercell numbers (not 050, 051, 010) are rejected with an explanation. On Azercell mobile data the number can be prefilled, but the code is still required. Non-subscribers are offered to join ZəngimCELL after verification ("ZəngimCELL abunəçisi deyilsənsə, təsdiqdən sonra qoşulmağı təklif edəcəyik"). After verification a locked chip shows "+994 50 123 45 67 · təsdiqlənib".
3. **Sözlər və səs (lyrics & voice).** AI writes the text; the user reads and may edit it; every edit is re-moderated. Only approved text goes to generation. Voice choice here.
4. **Own voice** (if chosen): record/upload + consent.
5. **Generation.** Progress, current stage, "~2 dəq", the user's lyrics. "Gözləməyə ehtiyac yoxdur — hazır olanda SMS göndər" lets the user leave; a notification with "Dinlə" appears when ready.
6. **Dinlə və seç (listen & choose).** Two variants side by side, each with Play and "Bunu seç". A 30-second window is auto-placed (chorus for songs) and can be moved. "Zəngdə necə səslənir" plays it as a caller will hear it. Price is on the button.
7. **Qoşulma (connect).** Summary: melody, fragment, the **same locked number** ("Melodiya bu nömrə ilə yaradılıb və yalnız ona qurula bilər"), price. A second code goes to the same number ("Qoşulmanı təsdiqləmək üçün kod"); the tone is connected as soon as the 4th digit is entered ("Gözləmə siqnalına qoşulur...").
8. **Done.** "+994 50 123 45 67 nömrəsinə zəng edənlər... eşidəcək", a block "Yalnız şəxsi istifadə üçün", a hint to test with a call from a friend, and a link to **"Mahnılarım"**, where the user can change, turn off or delete the tone. Deleting the tone also deletes the voice recording.

## Number binding (key rule)

- One session = one number. Attempts, moderation decisions, the voice recording and the finished audio are all stored under the number verified by the first OTP.
- Connection requires a second OTP to the same number. The number cannot be changed at this step.
- **The server enforces it:** a connect request whose number differs from the creation number is rejected, even if the UI is tampered with.
- The second OTP was added by design to confirm connection and that the number is still with the same person. It can be dropped if one confirmation is enough.

## Pricing

- **1 melody per calendar month free** for ZəngimCELL subscribers ("Ayda 1 melodiya pulsuz", "ZəngimCELL abunəçisi olmaq kifayətdir").
- **Each next melody 1,80 AZN** (comma decimal, as in Azerbaijani), charged from the number's balance.
- Generation attempts are free; only **connecting** a tone is paid. A daily attempt limit (placeholder "gündə [3]") is still open.
- First-of-month button: "Gözləmə melodiyası et · Pulsuz" with "Bu ayın pulsuz melodiyası". After that: "· 1,80 AZN" and "1,80 AZN · balansdan" in the summary.

## Copy rules

- The install word is **"Qoşulma"** (not "Qurulma"). Buttons use the softer form **"Qoşulmanı təsdiqlə"**; avoid the bare command "qoş".
- The feature name is **"ZəngimCELL Yarat"** everywhere (desktop title, sidebar, mobile banner and header).
- The whole interface is in Azerbaijani.

## UX principles applied

- Everything is clear up front: how it works, what is free, what it costs, how long it takes.
- Always show where the user is (step bar) and, on desktop, a live summary panel "Sənin melodiyan".
- Fewer decisions at once: sensible defaults, collapsed options, voice choice next to the text.
- Moderation helps rather than only forbids: show the reason and offer a fix.
- No dead waiting: progress, lyrics, and an SMS when ready.
- Listen before paying; price on the button.
- Accessibility: inputs ≥16px, targets ≥44px, visible focus, reduced motion respected.
