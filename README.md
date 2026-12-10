# ZəngimCELL — web design & ZəngimCELL AI

Documentation for two pieces of work on **zengim.az**, the ZəngimCELL ringback-tone site (Azercell):

1. **Home page redesign.** The existing zengim.az home page moved onto the Azercell brand system with the ZəngimCELL logo. The site structure, URLs and data stay the same; only the visual layer changes.
2. **ZəngimCELL AI** (the planned feature this repo is named after). Subscribers create their own ringback tone (what callers hear instead of the ring) in three modes: **Musiqi**, **Şeir** and **Assistent**.

## Contents

| Doc | What it covers |
|---|---|
| [01 · Overview & goals](docs/01-overview.md) | Product context, goals, scope, decisions made so far |
| [02 · Brand & design system](docs/02-brand-design-system.md) | Colours, type, spacing, radii, elevation, motion, icons, logos, brand rules |
| [03 · Components](docs/03-components.md) | Every UI component with sizes and states |
| [04 · Home page](docs/04-home-page.md) | Page sections, markup mapping, copy fixes, review of the live build |
| [05 · Responsive & mobile](docs/05-responsive-mobile.md) | Breakpoints and mobile behaviour |
| [06 · ZəngimCELL AI: product spec](docs/06-ai-feature.md) | Modes, user flow, voice, number binding (OTP), pricing, UX rules |
| [07 · ZəngimCELL AI: content moderation](docs/07-moderation.md) | Three checkpoints, banned content, filter evasion, statuses |
| [08 · ZəngimCELL AI: architecture](docs/08-architecture.md) | Services, ElevenLabs integration, billing, ringback platform, data |
| [09 · Frontend handoff](docs/09-frontend-handoff.md) | Step-by-step implementation guide and acceptance checklist |
| [10 · Open questions & decisions](docs/10-open-questions.md) | What is decided, what is still open, and who owns it |

## Design sources

- **Canvas "ZəngimCELL — home page redesign"**: boards *Main* (desktop), *Mobile 390* and *Spec for frontend*. <https://claude.ai/code/artifact/3c2a326c-5951-43c1-bd3f-c89e5ed6e951>
- **Canvas "ZəngimCELL Yarat"** (the feature is now called ZəngimCELL AI): desktop wizard, clickable mobile prototype, 7-screen mobile overview and the moderation board. <https://claude.ai/code/artifact/d2f9a83b-b9a2-4d48-83a0-b4f3c3e28b36>
- **Frontend kit v1.0**: [`design/frontend-kit/`](design/frontend-kit/) — tokens, reference HTML/CSS/JS build, icons, logos, integration snippets for Next.js + Tailwind + Ant Design, previews.
- **Azercell Brand Guideline (UPD)**: colour pp. 29–31, typography pp. 33–37, icons pp. 39–40. Not stored in this repo.

When sources disagree, the priority is: **canvas → `design/frontend-kit/reference/index.html` → these docs**.

## Language

UI copy is Azerbaijani (`lang="az"`). Strings in these docs are quoted exactly as they appear in the designs; keep Azerbaijani letters (Ə ə, İ ı, Ğ ğ, Ş ş, Ç ç, Ö ö, Ü ü) intact.
