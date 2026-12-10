# Design Brief — AutoInnovates

_Started 2026-12-09 from the lets-scroll intake; completed by /design-grill on 2026-12-10. Update this file when design decisions change._

## Product Context
- **Category:** consumer marketplace web app (peer-to-peer car rental). Academic project built to production standard.
- **Target user:** a university student renting a car for a weekend trip, on their phone, comparing a few cars quickly and wanting to book without friction. Hosts (managing listings on a laptop) and admins are served too, but trade-offs favour this renter.
- **Primary device/context:** mobile-first for renter pages; desktop-first for host and admin dashboards.
- **Defining screen:** the home page film (done). First app screen to perfect: **car details + booking**.

## Brand Personality
- **Name:** AutoInnovates
- **Tagline:** Rent the car next door.
- **5 adjectives:** cinematic, confident, warm, honest, effortless
- **Emotional goal:** **Free**: "the weekend is mine". The opposite, which competitors cause: feeling stuck in paperwork.
- **Tone:** premium and assured like a car commercial, but friendly and plain-spoken: no hype, no jargon, prices and steps stated up front. Big photography and bold headlines carry the emotion; the interface itself stays quiet and gets out of the way.

## Visual References
- **Premium car-commercial cinematography** — golden-hour light, amber highlights, deep teal shadows (the film; reuse its stills on marketing pages).
- **Airbnb** — photo-first listing cards in a grid with rating + price on one line; a sticky booking panel that shows the total before you commit.
- **Apple product pages** — large confident headlines, very short copy, generous whitespace, one idea per section.

## What to Avoid
- Looks like: **Turo** (which the old site copied) — white pages with purple-black accents, small cramped cards, generic marketplace feel.
- Looks like: generic Bootstrap — default blue buttons, default form controls, stock spacing.
- Hype or dark patterns: fake urgency, hidden fees, countdown timers.

## Color System
- **Default mode:** light ("Paper") for app pages; dark (Midnight) for the film and hero/marketing bands. Same accents in both.
- **Temperature:** warm accents on cool, deep neutrals.
- **Palette approach:** one primary accent (amber) + one secondary (teal) + neutrals.
- **Saturation:** saturated accents used sparingly; neutrals carry most surfaces.

| Name | Hex | Role |
|---|---|---|
| Midnight | `#0E1116` | Film/hero background, dark sections; primary text on light |
| Graphite | `#1C222B` | Cards and panels on dark |
| Paper | `#F6F3EC` | Light app-page background; text on dark |
| Ignition Amber | `#F5A524` | Primary buttons and highlights (dark text on amber) |
| Signal Teal | `#2EC4B6` | Links on dark, success, secondary accent |
| Asphalt | `#8A94A6` | Muted text on dark, borders |
| Deep Teal | `#0E766D` | Links and accent text on light backgrounds (Signal Teal is too light there) |
| Slate | `#5B6372` | Muted text on Paper and white (passes 4.5:1) |

- **Specific starting point:** primary `#F5A524`, background `#0E1116` (landing) / `#F6F3EC` (app), text `#F6F3EC` on dark / `#0E1116` on light.
- Contrast note: amber and teal are for fills and for text on dark only; on Paper, use Midnight text and amber as a button fill. Muted text on Paper needs a darker grey than Asphalt to pass 4.5:1.

## Typography
- **Typeface:** **Plus Jakarta Sans** for everything — geometric but warm, confident at large sizes, very readable on phones. Self-hosted (no Google Fonts requests). Also used for the film's headlines.
- **Weights:** headings 700–800, body 400–500, labels/buttons 600.
- **Scale approach:** spacious editorial on renter pages (big headlines, short copy); balanced in dashboards.
- **Heading/body:** same font.

## Component Style
- **Corner radius:** 12px cards and inputs; buttons are pills (full radius), matching the film's CTAs.
- **Elevation:** very subtle shadows at rest; a soft lift on hover for interactive cards.
- **Density:** spacious on marketing and renter pages; balanced in host/admin dashboards.
- **Borders:** light 1px, low-contrast.
- **Overall:** soft and photo-first: rounded, quiet surfaces that let car photography do the work.

## Animation
- **Level:** expressive on the home film; **subtle** everywhere else (150–250 ms, ease-out).
- **Key interaction to make feel great:** the booking box: picking dates updates days and total smoothly; the request button gives clear feedback.
- **Easing preference:** ease-out entrances, no bouncing or springs; always respect `prefers-reduced-motion`.

## Dark Mode
- **Add later.** Build on tokens so a dark theme can be added without rewriting components; ship light only for now.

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
| Primary persona | Renter on a phone | User choice: design trade-offs favour mobile renters |
| Personality | Cinematic, confident, warm, honest, effortless | Matches the film; plain-spoken, no hype |
| Emotional goal | Free | User choice |
| References | Airbnb (cards, booking box), Apple (type, whitespace) | User choice |
| Competitive stance | Familiar patterns, clearly different look from Turo | User choice |
| Typeface | Plus Jakarta Sans, one family | User choice |
| Components | 12px radius, pill buttons, subtle shadows, light borders | User choice: "soft & photo-first" |
| App motion / mode | Subtle motion; light only, tokens ready for dark later | User choice |
| First screen to redesign | Car details + booking | Where the renter decides; sets the pattern |

## Ruled Out
_Directions explicitly rejected. Do not re-propose these without reopening the decision._

| Direction | Why it was rejected |
|-----------|-------------------|
| Codex for image generation | User preference: keep the work with Claude |
| Scroll films on every page | Too heavy; working pages (search, booking, dashboards) must stay fast |
| Mixing video tools within one film | Each model's look differs: visible pops at the joins |
| Looking like Turo | User wants a clearly different look; the old site was a Turo copy |
| Dark theme throughout the app | Hard to read on phones in daylight; dark stays for film and hero bands |
| Dark mode at launch | Deferred: doubles visual QA; tokens keep the door open |
| Expressive motion inside the app | Distracting on phones; subtle only |
| Inter / two-family type pairings | Plus Jakarta Sans chosen for warmth with one family |

## Open Questions
- Car photo aspect ratio for cards and galleries (likely 4:3 cards, 16:9 gallery hero): settle on the car details redesign.
