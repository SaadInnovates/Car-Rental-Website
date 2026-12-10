# Design Brief — AutoInnovates

_Started 2026-12-09 from the lets-scroll intake. Sections marked "open" are filled in by the /design-grill session before the site redesign. Update this file when design decisions change._

## Product Context
- **Category:** consumer marketplace web app (peer-to-peer car rental). Academic project built to production standard.
- **Target user:** renters looking for a nearby car, and car owners ("hosts") who list theirs; admins moderate.
- **Primary device/context:** both desktop and mobile.
- **Defining screen:** the home page, with a scroll-driven cinematic film (lets-scroll) as the hero.

## Brand Personality
- **Name:** AutoInnovates
- **Tagline:** Rent the car next door.
- **5 adjectives:** open
- **Emotional goal:** open
- **Tone:** cinematic and premium on the landing page (like a car commercial), clear and practical inside the app.

## Visual References
- Premium car-commercial cinematography: golden-hour light, warm amber highlights, deep teal-blue shadows, anamorphic look.
- Others: open

## Color System
- **Default mode:** dark for the landing film and hero sections; light ("Paper") for app pages, with the same accents.
- **Temperature:** warm accents on cool, deep neutrals.
- **Palette approach:** full palette, one primary accent.

| Name | Hex | Role |
|---|---|---|
| Midnight | `#0E1116` | Film/hero background, dark sections |
| Graphite | `#1C222B` | Cards and panels on dark |
| Paper | `#F6F3EC` | Light app-page background; text on dark |
| Ignition Amber | `#F5A524` | Primary buttons and highlights (dark text on amber) |
| Signal Teal | `#2EC4B6` | Links on dark, success, secondary accent |
| Asphalt | `#8A94A6` | Muted text, borders |

- **Specific starting point:** primary `#F5A524`, background `#0E1116` (landing) / `#F6F3EC` (app), text `#F6F3EC` on dark / `#0E1116` on light.
- Contrast note: amber and teal are for fills and text on dark only; on Paper, use Midnight text and amber as a button fill.

## Typography
open

## Component Style
open

## Animation
- **Level:** expressive on the landing page (scroll-scrubbed film); open for the app.
- Respect `prefers-reduced-motion`: the film falls back to stills.

## Dark Mode
- Landing is dark by design; app dark mode: open.

## Decisions Made
| Decision | What was decided | Why |
|----------|-----------------|-----|
| Landing hero | lets-scroll cinematic film, home page only | Wow factor where it matters; working pages stay fast |
| Art style | Photoreal cinematic, generic modern city, golden hour | User choice |
| Camera | Continuous walkthrough (one forward glide, no cuts) | Fits photoreal; the skill's recommended pairing |
| Length | 6 scenes | User choice |
| Mobile | Native 9:16 film for phones | User choice |
| Generator | Google Flow for every final still and clip | One tool keeps one consistent look |
| Palette | Table above | User approved |
| People on screen | Hands or distant figures only | AI video warps faces across clips |
| Film (built 2026-12-09) | 6 scenes: city, streets, host's driveway, key handover, open road, hilltop overlook with "Find a car" / "Become a host" | Shipped in Client/public/film, wired by HomeFilm.jsx |
| Car brands | The phone film's car shows a Ford logo; accepted | User decision (academic project) |

## Ruled Out
| Direction | Why it was rejected |
|-----------|-------------------|
| Codex for image generation | User preference: keep the work with Claude |
| Scroll films on every page | Too heavy; working pages (search, booking, dashboards) must stay fast |
| Mixing video tools within one film | Each model's look differs: visible pops at the joins |

## Open Questions
- Typography, component style, brand adjectives, app dark mode: settle in /design-grill before the site redesign.
