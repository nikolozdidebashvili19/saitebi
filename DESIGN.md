---
name: Saiti
description: Painted, photo-led websites for Georgian businesses, built in a quiet white app.
colors:
  site-bg: "#F9F5EE"
  site-surface: "#EADFCC"
  site-text: "#2B1D14"
  site-muted: "#483B33"
  site-primary: "#7C2D22"
  site-primary-text: "#FFFFFF"
  site-border: "#BFB9B1"
  app-background: "#ffffff"
  app-subtle: "#f6f6f7"
  app-subtle-strong: "#ececef"
  app-foreground: "#18181b"
  app-muted: "#5e5e68"
  app-border: "#e5e5e9"
  app-border-strong: "#d2d2d9"
  app-accent: "#6b3fd6"
  app-accent-hover: "#5a31bd"
  app-accent-soft: "#f3effd"
  app-accent-foreground: "#ffffff"
  app-danger: "#c4312b"
  app-success: "#1a7548"
  app-warning: "#8a5607"
typography:
  site-display:
    fontFamily: "Noto Serif Georgian, Georgia, serif"
    fontSize: "clamp(2.75rem, 6.6vw, 6rem)"
    fontWeight: 900
    lineHeight: 1.04
    letterSpacing: "-0.015em"
    fontVariation: "'wdth' 70"
  site-title:
    fontFamily: "Noto Serif Georgian, Georgia, serif"
    fontSize: "clamp(2.2rem, 4.2vw, 3.75rem)"
    fontWeight: 900
    lineHeight: 1.08
    letterSpacing: "-0.015em"
    fontVariation: "'wdth' 70"
  site-body:
    fontFamily: "Noto Sans Georgian, system-ui, sans-serif"
    fontSize: "1rem"
    lineHeight: 1.6
  app-display:
    fontFamily: "Inter, Noto Sans Georgian, system-ui, sans-serif"
    fontSize: "clamp(32px, 4.3vw, 60px)"
    fontWeight: 700
    lineHeight: 1.2
  app-headline:
    fontFamily: "Inter, Noto Sans Georgian, system-ui, sans-serif"
    fontSize: "clamp(28px, 3.2vw, 42px)"
    fontWeight: 700
    lineHeight: 1.25
  app-body:
    fontFamily: "Inter, Noto Sans Georgian, system-ui, sans-serif"
    fontSize: "1rem"
    lineHeight: 1.6
rounded:
  site-none: "0px"
  site-sm: "4px"
  site-md: "10px"
  site-lg: "22px"
  app-md: "6px"
  app-lg: "8px"
  app-xl: "12px"
spacing:
  site-section-compact: "clamp(3.25rem, 9vw, 5rem)"
  site-section-comfortable: "clamp(4rem, 9vw, 6.25rem)"
  site-section-spacious: "clamp(4.75rem, 9vw, 7.5rem)"
  site-gutter: "1.25rem"
  site-gutter-wide: "2rem"
components:
  site-button-primary:
    backgroundColor: "{colors.site-primary}"
    textColor: "{colors.site-primary-text}"
    rounded: "{rounded.site-none}"
    padding: "0.75rem 1.5rem"
  site-button-secondary:
    textColor: "{colors.site-text}"
    rounded: "{rounded.site-none}"
    padding: "0.75rem 1.5rem"
  site-input:
    backgroundColor: "{colors.site-bg}"
    textColor: "{colors.site-text}"
    rounded: "{rounded.site-none}"
    padding: "0.65rem 0.9rem"
  app-button-primary:
    backgroundColor: "{colors.app-accent}"
    textColor: "{colors.app-accent-foreground}"
    rounded: "{rounded.app-lg}"
    height: "44px"
    padding: "0 18px"
  app-button-primary-hover:
    backgroundColor: "{colors.app-accent-hover}"
  app-input:
    backgroundColor: "{colors.app-background}"
    textColor: "{colors.app-foreground}"
    rounded: "{rounded.app-lg}"
    height: "44px"
    padding: "0 14px"
  app-card:
    backgroundColor: "{colors.app-background}"
    rounded: "{rounded.app-xl}"
---

# Design System: Saiti

## Overview

**Creative North Star: "The Painted Entrance Hall"**

Saiti has two separate visual systems. **Generated websites** (`site-` tokens, `src/site/`) are what customers publish, and are the main subject here. **The app** (`app-` tokens, `src/app/globals.css`) is the landing page, dashboard, wizard, editor and admin. They share no color, type or radius tokens.

A generated website takes after the painted entrance hall of an old Tbilisi house: flat walls in two tones, the owner's photos set against the paint, and prices, hours, address and phone written out as plain text. One renderer draws every site. Thirty-six styles choose its theme and section layouts, and 86 designs pair a style with a business category and a palette.

Because the palette changes per design, the `site-` color, type and component values in the frontmatter are one worked example: the restaurant "retro" design. The structure of roles is the system; the tables below hold the other palettes.

The app stays out of the way: white, thin borders, one purple accent.

**Key Characteristics:**
- Two flat wall colors and one main color per design; twenty designs add a second color.
- One heading face per design, always drawn with Georgian letters.
- Twenty-nine opening-screen layouts, never the same one twice within a business category, each with the address, hours and phone as text when the owner has given them.
- Ruled lists and full-bleed photos do most of the work; boxes are painted, never shadowed.

## Colors

Calm, flat paint: the walls stay quiet so the photos and one main color stand out. Each design supplies five colors, and some a sixth; the renderer reads them only through roles.

### Primary
- **Main color** (`site-primary`): buttons, the painted opening block or lower wall, offers, statements, block footers, rating stars and focus outlines. `site-primary-text` is the only color set on it.
- **Second color** (`site-accent`, optional): the offers block and one painted shape in the opening. Text on it is `site-accent-text`, picked for contrast. Patterns and trims (`src/site/patterns.tsx`) are drawn from the main and second colors.

### Neutral
- **Wall** (`site-bg`): the page.
- **Second wall** (`site-surface`): heading bands, team, reviews and booking sections, tiles and sheets.
- **Text** (`site-text`): headings and body.
- **Quiet text and lines** (`site-muted`, `site-border`): derived, not chosen. They are the text color with 14% and 72% of the wall mixed in.

### Category palettes

Every business category has its own designs: a classic or traditional one, a modern one, and kinds that fit the trade, each with its own name and palette. A design starts from one of the styles and can change its shapes and layouts. A palette is one family: quiet walls, a dark of the same tone for text, a single main color and sometimes a second one. An owner can also replace the main color, switch between light and dark, or pick a heading font style. If the resulting colors make text unreadable, the design's own palette is kept.

| Category | Design | Style | Palette | Wall | Second wall | Text | Main | On main |
|---|---|---|---|---|---|---|---|---|
| beauty_salon | Classic | elegant | dusty rose | #FBF6F5 | #F3E4E2 | #2E1A1D | #9A4A58 | #FFFFFF |
| beauty_salon | Modern | modern | coral | #FFFFFF | #F8F0EE | #241A1A | #AD4549 | #FFFFFF |
| beauty_salon | Bold | pop | cranberry | #FFFFFF | #F7EBEA | #2C171A | #7D2F3A | #FFFFFF |
| beauty_salon | Premium | luxury | plum and rose gold | #2B1720 | #3A212C | #F8ECEA | #E5BDB0 | #2B1720 |
| beauty_salon | Spa | evening | dark sage and blush | #1F2A26 | #2A3732 | #F3F1EA | #E3B7A8 | #1F2A26 |
| beauty_salon | Natural | warm | sage | #F5F7F3 | #DDE7DB | #1F2B22 | #4A6B52 | #FFFFFF |
| beauty_salon | Boutique | retro | mocha | #F8F5F0 | #E8DED2 | #2A2420 | #6E4A3A | #FFFFFF |
| beauty_salon | Color studio | swatches | raspberry and peach | #FFFFFF | #F9ECF1 | #2B1220 | #A81C55 | #FFFFFF |
| beauty_salon | Sulphur bath | mosaic | glazed turquoise and ochre | #F3F9F8 | #DAEBE8 | #0E2B2D | #0F666A | #FFFFFF |
| beauty_salon | Mirror room | mirror | orchid and pearl | #F8F5FA | #E9E1F0 | #2A2033 | #5F4579 | #FFFFFF |
| barbershop | Traditional | retro | oxblood | #F6F3EE | #E2DACD | #211D18 | #7A2E2A | #FFFFFF |
| barbershop | Modern | modern | pine | #FFFFFF | #ECF1EE | #151B19 | #1F4D40 | #FFFFFF |
| barbershop | Urban | bold | charcoal and brass | #1B1D1F | #272A2D | #F3F1EC | #D9A05B | #1B1D1F |
| barbershop | Gentlemen's club | luxury | bottle green and gold | #1E2620 | #2A342C | #F1EFE6 | #CDB27A | #1E2620 |
| barbershop | Poster | poster | navy | #F4F4F2 | #E1E4E7 | #1A1D22 | #23395B | #FFFFFF |
| barbershop | Barber's pole | pole | red, white and navy | #FFFFFF | #E9EDF3 | #14213A | #B3202E | #FFFFFF |
| barbershop | By appointment | week | violet ink and mustard | #F6F5F9 | #E4E1EC | #1E1A2B | #43327A | #FFFFFF |
| barbershop | The comb | comb | tortoiseshell on pale blue | #F5F8F9 | #DDE8EB | #1D1512 | #6E3312 | #FFFFFF |
| gym | Strength | bold | graphite and orange | #16191D | #22272D | #F4F6F8 | #FF8A4C | #16191D |
| gym | Modern | modern | court green | #FFFFFF | #E9F1EF | #0F1C1A | #0E6655 | #FFFFFF |
| gym | Sports club | pop | deep blue | #FFFFFF | #E8EEF4 | #101B28 | #17365C | #FFFFFF |
| gym | Functional training | poster | concrete and rust | #F3F4F5 | #E1E4E7 | #14171A | #BF3D18 | #FFFFFF |
| gym | Yoga and Pilates | evening | pool at night | #14222B | #1E313C | #F0F4F5 | #8CCFC4 | #14222B |
| gym | Club pass | pass | electric blue and lime | #FFFFFF | #E6EAFA | #0E1433 | #2B3FD0 | #FFFFFF |
| gym | Boxing club | panels | boxing red and gold | #FFFFFF | #F8EAE7 | #240F0C | #BE2419 | #FFFFFF |
| gym | Barbell | barbell | black iron and hot orange | #FFFFFF | #ECECEE | #101014 | #101014 | #FFFFFF |
| restaurant | Traditional | retro | red wine | #F9F5EE | #EADFCC | #2B1D14 | #7C2D22 | #FFFFFF |
| restaurant | Modern | modern | clay | #FFFFFF | #F6F1ED | #1F1A17 | #8F3B26 | #FFFFFF |
| restaurant | Fine dining | luxury | saperavi and amber | #2A1618 | #3A2022 | #F6ECE4 | #DDB58A | #2A1618 |
| restaurant | Wine bar | evening | vineyard and candlelight | #1C2A22 | #283A30 | #F4F0E4 | #E2B268 | #1C2A22 |
| restaurant | Khinkali house | poster | paprika | #FAF5F1 | #F2E3D8 | #2A1611 | #A83A22 | #FFFFFF |
| restaurant | Grill | bold | embers | #1F2023 | #2C2E32 | #F5F2EC | #E98A5B | #1F2023 |
| restaurant | Bistro | elegant | herb garden | #F6F8F5 | #E3EAE1 | #1E2620 | #3F5B45 | #FFFFFF |
| restaurant | Garden and terrace | warm | olive | #F8F8F1 | #E7E9D3 | #23291A | #56682F | #FFFFFF |
| restaurant | Blue tablecloth | cloth | tablecloth blue and pomegranate | #FFFFFF | #E6ECF7 | #101D3F | #1D3A8A | #FFFFFF |
| restaurant | Wine cellar | seal | amber wine and clay | #271A12 | #38281D | #FAF0E2 | #F0A94A | #271A12 |
| restaurant | Carved pillar | pillar | saperavi, parchment and old brass | #FAF6EE | #EFE6D8 | #2A1B16 | #4B161C | #FBF4E8 |
| cafe | Classic | elegant | berry | #FAF6F6 | #EFE3E2 | #2D2022 | #7B4250 | #FFFFFF |
| cafe | Modern | modern | cinnamon | #FFFFFF | #F6F0EB | #241A14 | #9A4F2B | #FFFFFF |
| cafe | Bakery | warm | caramel | #FBF6EE | #F1E2CA | #33210F | #8A4B1F | #FFFFFF |
| cafe | City coffee | pop | enamel cup blue | #FFFFFF | #E8F0F1 | #1B2A30 | #2F5D6B | #FFFFFF |
| cafe | Tea house | retro | green tea | #F7F6EF | #E1E3D0 | #26281C | #4C5B34 | #FFFFFF |
| cafe | Brunch | snapshots | morning sky and orange | #FFFFFF | #EAF4F9 | #1C2A33 | #C0400C | #FFFFFF |
| cafe | Coffee to go | receipt | bottle green and pink | #F3F6F4 | #DFE7E2 | #16201C | #0E5C46 | #FFFFFF |
| cafe | Paper cup | cup | butter and cocoa | #FFFDF7 | #FBF1D4 | #31180F | #6B2F1C | #FFFFFF |
| hotel | Classic | elegant | mountain air | #F5F8F9 | #DFE8EB | #17262C | #2F5A6B | #FFFFFF |
| hotel | Modern | modern | eucalyptus | #FFFFFF | #EDF2F0 | #14201E | #2C5A52 | #FFFFFF |
| hotel | Luxury | luxury | lake at dusk and sand | #15262C | #20353C | #F0F2EE | #D9BC8C | #15262C |
| hotel | City hotel | evening | night sky and lamplight | #1B2436 | #273249 | #F2F0EA | #E0B98A | #1B2436 |
| hotel | Mountain lodge | retro | pine forest | #F6F5F0 | #DFE1D6 | #22261F | #3E5646 | #FFFFFF |
| hotel | Guesthouse | warm | wooden balcony | #FBF8F2 | #F0E4D1 | #2E2216 | #855424 | #FFFFFF |
| hotel | Seaside | clean | sea | #FFFFFF | #E7EFF3 | #132430 | #24557A | #FFFFFF |
| hotel | Postcard | postcard | airmail red and sky | #FFFFFF | #E1EEF5 | #12304A | #BF3B2B | #FFFFFF |
| hotel | Mountain dusk | ridge | rhododendron and sunset | #FAF6F9 | #EBDFE9 | #2A1A2E | #7E2B5C | #FFFFFF |
| hotel | Tbilisi balcony | balcony | painted wood and rose plaster | #FCF5F1 | #F2DFD6 | #1C2A26 | #17594F | #FFFFFF |
| dental_clinic | Classic | elegant | mint | #F5F9F8 | #DDEBE7 | #17302B | #2F6F62 | #FFFFFF |
| dental_clinic | Modern | modern | clear blue | #FFFFFF | #E9F0FA | #101D33 | #2458B8 | #FFFFFF |
| dental_clinic | Family clinic | clean | teal | #FFFFFF | #E4F1F0 | #0F2626 | #12686A | #FFFFFF |
| dental_clinic | Children's clinic | pop | sky blue | #FFFFFF | #E8F2F9 | #14263A | #2A6B9E | #FFFFFF |
| dental_clinic | Bright smile | bubbles | violet, mint and lemon | #FFFFFF | #E2F3EC | #221A3D | #6A3FB5 | #FFFFFF |
| dental_clinic | Visit planner | week | indigo and mint | #FFFFFF | #E9E8F8 | #171638 | #3D3BA8 | #FFFFFF |
| dental_clinic | Big smile | smile | navy and healthy pink | #FFFFFF | #FFECEC | #15224A | #1F3478 | #FFFFFF |
| car_service | Traditional | clean | copper | #FFFFFF | #F4EDE8 | #211A15 | #A8450F | #FFFFFF |
| car_service | Modern | modern | workshop blue | #FFFFFF | #EAEFF5 | #121A24 | #1F4B8F | #FFFFFF |
| car_service | Workshop | bold | night garage and signal amber | #1A2029 | #262E3A | #F2F4F7 | #F0A63C | #1A2029 |
| car_service | Quick service | poster | steel and red | #F3F4F5 | #E0E4E7 | #15191D | #B3301F | #FFFFFF |
| car_service | Detailing | luxury | black and silver | #15171A | #212429 | #F1F3F5 | #B9C7D6 | #15171A |
| car_service | Number plate | numberplate | racing green and yellow | #FFFFFF | #E3ECE7 | #121A16 | #0B5D3B | #FFFFFF |
| car_service | Job sheet | receipt | night blue and headlight | #1B2733 | #283746 | #F2F6F9 | #7FD1E8 | #1B2733 |
| car_service | Roller shutter | shutter | steel and warning yellow | #17191B | #292D31 | #F4F5F2 | #FFD21F | #17191B |
| photography | Classic | elegant | olive grey | #F7F7F4 | #E6E7E0 | #1D1E1A | #4E5640 | #FFFFFF |
| photography | Modern | modern | black and white | #FFFFFF | #F1F1F0 | #161616 | #242424 | #FFFFFF |
| photography | Studio | luxury | darkroom and paper | #17181A | #232528 | #F1F0ED | #D8C7AE | #17181A |
| photography | Weddings | evening | golden hour | #22201F | #302D2B | #F4EFEA | #E0A98A | #22201F |
| photography | Reportage | poster | slate blue | #F3F5F7 | #E0E6EB | #141B22 | #2F4A63 | #FFFFFF |
| photography | Film roll | film | film box yellow | #141414 | #242424 | #F4F4F2 | #F2C230 | #141414 |
| photography | Photo book | spine | ultramarine and apricot | #FFFFFF | #ECECF9 | #111033 | #2A24C0 | #FFFFFF |
| photography | Aperture | aperture | darkroom safelight | #130C0C | #2B1D1C | #F8EFEC | #FF7A62 | #130C0C |
| other | Classic | elegant | violet grey | #F6F6F9 | #E5E5EE | #1E1D2B | #514A78 | #FFFFFF |
| other | Modern | modern | indigo | #FFFFFF | #ECEEF8 | #171A2E | #3B4A9C | #FFFFFF |
| other | Practical | clean | green | #FFFFFF | #E7F0EB | #14241C | #23614A | #FFFFFF |
| other | Friendly | warm | honey | #FBF8F1 | #F0E5D0 | #2C2314 | #85551A | #FFFFFF |
| other | Bold | poster | brick | #F6F5F3 | #E7E2DD | #1E1B18 | #9E3B2A | #FFFFFF |
| other | Ticket | pass | theatre purple and gold | #FFFFFF | #F4E9F6 | #2A1030 | #87299A | #FFFFFF |
| other | Palette | swatches | petrol and apricot | #F6FAFA | #DFEDEF | #0D2529 | #0C5F6E | #FFFFFF |
| other | Folders | folders | graphite and pistachio | #FFFFFF | #E9EEDD | #1F2329 | #2C323B | #FFFFFF |

### App

White background and surfaces, two quiet greys for fills, near-black text, and one purple (`app-accent`) for primary actions, selection and focus. Danger, success and warning appear as text on a 10% tint of themselves in badges.

### Named Rules
**The Quiet Wall Rule.** Walls are near-white or near-black tints. A strong color appears only as the main color, never as a wall and never beside a second strong color. A test limits how colorful walls can be.

**The Readable Paint Rule.** Text, quiet text and text on the main color meet 4.5:1 on every surface they use; the main color meets 3:1 against both walls. Tests check every built-in design.

**The Belonging Rule.** In every built-in design, quiet text and lines are mixed from its own text and wall colors.

**The Swap Rule.** On a block in the main color, the primary button reverses: `site-primary-text` fill with `site-primary` lettering.

## Typography

**Site fonts:** Noto Sans Georgian, Noto Serif Georgian and Google Sans, each with system fallbacks.
**App font:** Inter, with Noto Sans Georgian for Georgian letters.

**Character:** Site variety comes from the weight and width of three families, not from many families. Georgian words are long, so the largest faces are narrow.

### Hierarchy

| Heading look | Used by | Family | Weight / width | Display | Title | Leading |
|---|---|---|---|---|---|---|
| poster_sans | poster | Noto Sans | 900 / 62.5% | clamp(3.1rem, min(7.5vw, 13svh), 6rem) | clamp(2.5rem, 5.6vw, 5rem) | 0.98 |
| heavy_sans | pop | Noto Sans | 850 / 88% | clamp(2.5rem, 6vw, 5.5rem) | clamp(2rem, 3.8vw, 3.25rem) | 1.06 |
| heavy_serif | retro | Noto Serif | 900 / 70% | clamp(2.75rem, 6.6vw, 6rem) | clamp(2.2rem, 4.2vw, 3.75rem) | 1.04 |
| soft_serif | evening, luxury | Noto Serif | 300 / 75% | clamp(2.9rem, 7vw, 6rem) | clamp(2.3rem, 4.6vw, 4rem) | 1.08 |
| classic_serif | elegant | Noto Serif | 500 / 88% | clamp(2.5rem, 5.4vw, 4.75rem) | clamp(1.9rem, 3.2vw, 2.9rem) | 1.14 |
| modern_sans | modern | Noto Sans | 500 / 100% | clamp(2.25rem, 4.6vw, 4rem) | clamp(1.75rem, 2.8vw, 2.5rem) | 1.12 |
| friendly_sans | clean, warm | Google Sans | 600 / 100% | clamp(2.25rem, 4.8vw, 4.25rem) | clamp(1.75rem, 3vw, 2.6rem) | 1.14 |
| condensed_sans | bold | Noto Sans | 700 / 66% | clamp(2.9rem, 7vw, 6rem) | clamp(2.25rem, 4.4vw, 3.75rem) | 1.06 |
| caps_sans | shutter | Noto Sans | 700 / 80% | clamp(2.3rem, 5.2vw, 4.75rem) | clamp(1.8rem, 3.2vw, 2.9rem) | 1.08 |
| thin_serif | mirror | Noto Serif | 200 / 100% | clamp(2.6rem, 5.4vw, 5rem) | clamp(2rem, 3.8vw, 3.4rem) | 1.16 |
| book_serif | pillar | Noto Serif | 400 / 100% | clamp(2.3rem, 4.8vw, 4.4rem) | clamp(1.9rem, 3.2vw, 2.9rem) | 1.18 |

- **Display:** the opening line, and the name in block footers. Beside a photo or list it is also capped at clamp(2.5rem, 4.9vw, 4.75rem).
- **Title:** section headings, with leading 0.04 looser than display.
- **Item:** list names set as large as headings, clamp(1.6rem, 3.2vw, 2.75rem).
- **Body:** 1rem at 1.6; leads and list names 1.125–1.25rem. Prose is at most 68ch. Elegant and luxury use the serif for body; pop, clean and warm use Google Sans; the rest use Noto Sans.

### Named Rules
**The Whole Word Rule.** A large heading shrinks until its longest word fits its container. Use the shared heading component, which measures this.

**The Mtavruli Rule.** Poster headings are set in capitals by changing the text itself; CSS `text-transform` leaves Georgian unchanged.

**The Tabular Rule.** Prices, hours and phone numbers use tabular figures.

## Layout

**Sites.** Content sits in an 80rem container with 1.25rem gutters, 2rem from 640px. Full-bleed photos and painted blocks run to the window edge while their words keep the container's margin. The main layout change is at 1024px. Vertical section padding is one of three steps: compact (clean), spacious (evening, elegant, luxury) or comfortable (the rest).

Section headings sit in one of three places, set by the style: on top (poster, luxury, bold, warm), beside the content at 4:7 and sticky on wide screens (evening, elegant, modern, clean), or on a full-width band in the second wall color (pop, retro). Sections that need the full width override "beside" with "top".

Opening screens:

| Layout | Composition |
|---|---|
| poster | Headline across the window; photo off the left edge; words and facts beside it |
| block | One field of the main color, photo in the far corner |
| framed | Headline and facts on the second wall; photo hung across the line where the main color begins |
| centered | Centered headline over three columns around an upright photo |
| minimal | Headline beside up to six real prices; photo below |
| full_image | Photo fills the window; words on a wall-colored panel in its corner |
| split | Photo and words side by side, facts on a strip under both |
| awning | A shop sign in the main color, a striped scalloped awning, the photo in the window under it |
| plate | One very large round photo sliding off the edge of a field of the main color |
| slant | Photo cut at an angle, with a stripe of the main color along the cut |
| printed | A card with a double border lying on the photo: headline, prices, facts |
| tiles | A wall of tiles: headline, photo, facts, prices and gallery photos |
| arch | Photo in an outlined arched window standing on the page's floor |
| swatches | A row of color cards at different heights, each with a real service and price |
| mosaic | A tiled wall with the photo in an eight-pointed star |
| pole | A turning barber's pole down the side of the screen |
| week | The opening hours drawn as a chart under the photo |
| pass | A ticket with a notched stub that holds the facts |
| panels | One photo cut into tall slots, with painted blocks between |
| cloth | A blue tablecloth's border and medallion around a round photo |
| seal | The business name set in a ring around a round photo |
| snapshots | Bordered photos lying at slight angles on the second color |
| receipt | A torn receipt with the first prices, hanging over the photo |
| postcard | An airmail edge, a stamp, and the facts on ruled address lines |
| ridge | Two painted mountain ranges in front of the photo |
| bubbles | A round photo among painted circles |
| numberplate | The phone number on a full-width number plate that calls when tapped |
| film | The owner's photos in the frames of a film strip that scrolls sideways |
| spine | The business name running up the side of the screen |
| pillar | A tall photo and the first dishes on either side of a carved post |
| shutter | A steel roller shutter going up over the photo, with a warning stripe on its edge |
| mirror | Oval mirrors in front of folds of satin |
| barbell | A loaded bar across the window with the photo between the plates |
| comb | A tortoiseshell comb running into the photo |
| cup | The photo printed on a paper cup, with the business name on its sleeve |
| balcony | The photo seen through the arches and rail of a carved wooden balcony |
| smile | The photo inside a wide smile under a row of teeth |
| aperture | A lens opening on the photo |
| folders | Tabbed folders that link to the first sections, with the photo clipped to the front one |

Each style has a usual opening; a design may take another so that every design in its category opens differently. A test enforces this.

Ten designs, one per category, also carry their idea into a section that no other design uses:

| Section layout | Composition |
|---|---|
| menu: book | An open menu: two pages in one thin double frame |
| menu: letterboard | A felt letter board in a frame |
| services: bays | Prices standing between painted parking lines |
| services: couture | Centered names in two columns with a hairline between |
| services: teeth | Rounded bars of different lengths from the window's left edge |
| services: keys | Hotel key tags on brass rings |
| services: crowns | Each treatment on a tooth |
| services: files | Tabbed folders with the price on the tab |
| memberships: plates | Weight plates that grow with each plan |
| gallery: wall | Framed prints of different sizes on a wall |

Every layout has a no-photo form; full_image falls back to poster. Section order depends on the business: food places show the menu before the gallery, photographers open with the gallery, gyms put memberships early. A design can set its own order.

**App.** The landing page uses a 1240px container with 24px gutters.

## Elevation & Depth

Generated websites have no drop shadows, gradients or blur, except where a drawn object needs them to read as that object: the shutter's slats, satin, tortoiseshell, teeth, felt, a clipped photo and framed prints. Depth comes from the two walls, the main color, and photos that cross or meet a color edge. A one-pixel rule separates items.

The app is mostly flat with borders. Small raised controls and floating panels use two shadows.

### Shadow Vocabulary
- **App raised** (`box-shadow: 0 1px 2px rgb(24 24 27 / 0.06)`): filled and outlined buttons, the selected segment.
- **App floating** (`box-shadow: 0 2px 6px rgb(24 24 27 / 0.06), 0 12px 32px rgb(24 24 27 / 0.12)`): dialogs, the mobile editor sheet, site previews.

## Shapes

One corner radius per site design, applied to buttons, photos, tiles and sheets: square (poster, retro, evening, elegant, luxury, bold), 4px (modern), 10px (pop, clean) or 22px (warm). Inputs cap at 12px. The pop opening photo rounds one corner at three times the radius. Specialists' small portraits in the booking form are round.

Lines carry structure: 1px rules between rows, 2px rules over columns, and a dotted leader between a name and its price.

The app uses 8px for controls, 12px for cards and dialogs, and 6px for badges and segments.

## Components

### Buttons
- **Site primary:** main color, weight 600, at least 48px high (44px in the header and floating actions). Hover mixes in 14% of the text color; pressing moves it down 1px.
- **Site secondary:** transparent with a 1.5px inset line in the current color; hover adds a 10% tint.
- **Site focus:** 2px outline in the main color, 3px offset; links and disclosures on main-color blocks use the current color.
- **App:** primary purple, secondary white with a border, ghost, and danger. Heights are 36, 44 and 48px. Focus is a 2px purple outline.

### Cards / Containers
- **Site tiles:** a photo with a caption, or a painted tile when there is no photo. Wide and narrow tiles alternate; every fourth photo-less tile takes the main color.
- **Site memberships:** second-wall panels; the plan the owner recommends takes the main color.
- **App cards:** white, 12px corners, 1px border, no shadow.

### Inputs / Fields
- **Site:** wall-colored fill, at least 48px high, 1px border mixed from 45% text color.
- **App:** white, 44px high, stronger grey border. Focus turns the border purple with a soft 3px ring; errors turn it red with a message below.

### Navigation
- **Simple:** wall-colored and sticky, links on the left.
- **Split:** the same, painted in the main color with centered links; used by pop.
- **Centered:** name in the middle, links in a row below; sticky only under 1024px.
- **Small screens:** a "Menu" text button opens a native disclosure panel that works without JavaScript.

### Price Lists
The signature of the sites. Name, dotted leader and bold price share a line, with details under it. Larger forms use heading-size names between full-strength rules.

### Facts
Address, grouped opening hours and a tappable phone number, as plain text on the opening screen. There are no icons or labels.

### Floating Actions
Optional call and WhatsApp buttons. On phones they form a sticky bottom bar that takes its own space; on larger screens they are fixed at the bottom right.

### Design Previews
The design picker, the landing page and the panel beside the setup steps draw a small website in the design's real colors, letters, menu bar, opening and price list. Until the owner adds a photo and prices, examples typical of the business stand in, and a note says so. Examples never reach a website.

### Motion
The opening photo is uncovered once, from the top down (1.1s, `cubic-bezier(0.16, 1, 0.3, 1)`). Everything else is short state feedback. Reduced motion removes both on sites.

## Do's and Don'ts

### Do:
- **Do** read every site color, font and radius from the theme variables, so all 86 designs keep working.
- **Do** test new site sections with long Georgian words, on phones, and without photos.
- **Do** run the contrast tests after adding or changing a palette.
- **Do** show an initial on the main color when a team member has no photo.
- **Do** keep app screens white and neutral, with purple reserved for action, selection and focus.

### Don't:
- **Don't** add gradients, glass or drop shadows to generated websites.
- **Don't** put a small label above a site heading. The optional extra opening line goes under the subheading.
- **Don't** use a site font without Georgian letters, or a second heading face in one design.
- **Don't** fill a missing photo, price or fact with an invented one; the section adapts or leaves it out.
- **Don't** bring app tokens into generated websites, or site paint into app chrome. Design previews are the exception, since they show the site itself.
