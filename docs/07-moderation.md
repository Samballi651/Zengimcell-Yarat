# 07 · ZəngimCELL AI — content moderation

Goal: nobody can create offensive or harmful content, while honest users get clear, fixable feedback. Only text that has passed moderation is ever voiced.

## Checkpoints

| # | Step | What happens | On failure |
|---|---|---|---|
| 1 | **Description** | Every keystroke: word filter + AI classifier (az / ru / tr / en, transliteration) | Block before generation: button disabled, reason and fragment shown |
| 2 | **Lyrics writing** | AI writes text under the content rules: no profanity, politics or name + insult | — |
| 3 | **Lyrics moderation** | The text and every user edit are checked; the user then approves the lyrics | Returned for editing: violation highlighted; "Yenidən yaz" or manual edit |
| 4 | **Audio** | AI voice: approved lyrics go to ElevenLabs Music. Own voice: browser recording or file + consent | — |
| 5 | **Audio check** | Speech → text → compared with approved lyrics. Own recording: one voice only, no third-party music | AI: silently regenerated. Own: reason shown, re-record offered |
| 6 | **Ringback** | Connected to the own number only. No sharing, catalogue or codes | Manual review on caller complaint or sample audit; tone turned off on violation |

## Banned content

- Profanity and obscene words, including disguised forms
- Insults, especially name + insult ("ona axmaq de")
- Hate speech: nationality, religion, gender, region
- Politics: parties, elections, named politicians
- Sexual and erotic content
- Violence, threats, extremism, drugs
- Disrespect to religion, martyrs (şəhidlər) and state symbols
- Imitating the voice or style of famous performers (the ElevenLabs API also rejects artist names in styles)
- Other people's song or poem lyrics (copyright)
- Personal data: phone numbers, addresses, card numbers
- Someone else's voice in an "own" recording: without consent, famous people, broadcast recordings
- Advertising and spam, links, promo codes
- **Assistent mode:** speaking on behalf of a bank, government agency or operator (fraud risk, e.g. "Siz bankdan zəng...")

## How people evade filters — and how we catch it

- **Transliteration:** ə→e, ı→i, ş→s, ç→c, ğ→g. Text is normalised before checking.
- **Cyrillic, Latin and mixed** spellings of the same word.
- **Symbol substitution:** a→@, o→0, i→1; spaced letters "a x m a q".
- **Meaning without banned words:** the classifier looks at context, not only the dictionary.
- **Jokes vs insults:** humour is fine, mocking a specific person is not.
- **Extra words in audio:** the generator may sing something else; step 5 compares recognised speech with approved text (ElevenLabs word timestamps help).
- **Repeated attempts:** 24-hour pause after 3 blocks in a row (proposal, not yet a rule).

## Decisions and UI statuses

| Risk | Status shown | Action |
|---|---|---|
| Low | ✓ "Təsvir qaydalara uyğundur" | Passes automatically |
| Medium | ⏳ "Yoxlanılır" | Manual review before the ringback is connected |
| High | ✕ "Bu təsviri qəbul edə bilmirik" | Blocked, reason shown |

- Always show the reason for a block, without revealing the rules in detail (harder to game).
- Log: number, description, lyrics, decision, rules version.
- The stop-word dictionary is maintained by the content team in the admin panel; updates need no release.
- Caller complaints trigger manual review (an earlier design version had a "Şikayət et" button; the complaint channel for the personal-only version still needs to be defined).

## Personal data

- Own voice is personal data: stored only while the tone is active, deleted on request, never used to train models.
- External AI services receive only anonymised text or audio, never the phone number.

## Prototype vs product

The prototype uses a simple word list for demonstration (try "Moderasiya testi" in the idea chips). The product needs an AI classifier plus a content-team dictionary.

## To settle before launch

- ElevenLabs agreement: using tracks as ringback tones, cloning subscribers' voices, data processing.
- Content rules agreed with Azercell.
- Who does manual review and within what SLA.
- Retention of voice recordings and logs.
- Whether generation attempts need a limit.
