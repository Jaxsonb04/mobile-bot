# Design direction: a quiet studio for the robot

The page becomes a warm, putty-grey studio and the robot supplies the only strong orange. It follows the device's light or dark setting. Rounded panels sit on a quiet page, one typeface does all the work, and the pictures answer when you point at, tap or tab to them. All 25 planned features can be explored on the robot itself.

`home.html` is the reference. Its CSS and JavaScript are inline and can be moved into `style.css` and a script as they are.

## How it answers Jaxson

| Jaxson said | What changes |
| --- | --- |
| Very strong orange, make it softer | No orange surfaces. Putty, warm off-white and graphite. Strong orange is only on the robot. Small details use a soft peach or a dark clay. |
| No blue. "I like the putty one next to sage" | Putty is the main color, `#d9cfc2` in light and `#645b53` as the lit color in dark. There is no blue in the page. |
| Detect dark and light mode | Colors and robot pictures follow the device. |
| Show all our features on the robot | A five-way switch, dots on the robot and a list beside it, all on the first screen. The full list is also plain text lower down. |
| The goal is trash on the floor, into a bin | It is the first thing the page says after the headline, with the fact that the first design can't reach the floor yet. |
| Hard to navigate | A menu that stays, a section switch that names where you are, a contents list on long pages, and a page index at the end of every page. |
| No animation | The robot builds up on load, sections and data arrive as you reach them, phases swap the robot, the ramp tilts. |
| No hover information | Cards on features, terms, menu links and test layouts. They work by mouse, tap and keyboard. |
| Not modern | See the next section. |

## What makes it current

- **The picture is the interface.** You explore the robot itself, not a list beside it.
- **Rounded, inset panels** instead of full-width bands, echoing the robot's shells.
- **One variable font** with a width axis: headings are the same face, slightly widened.
- **Native platform features**: `light-dark()` colors, popovers, exclusive accordions, height transitions, reduced-motion queries. No library.
- **Motion that explains something**: assembly, phase by phase growth, a slope.
- **Context that follows you**: the bar names the section and shows how far you have read.

## Color

Putty was tested behind the robot in both modes. In light, the grey shells and the black parts both read clearly. In dark, black parts would vanish on a near-black page, so the robot always stands in a putty panel with a soft light behind it.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--paper` | `#faf9f7` | `#1b1917` | The page |
| `--haze` | `#efebe5` | `#2a2623` | Quiet cards, bar buttons |
| `--panel` | `#d9cfc2` | `#4a433d` | The robot's panels: hero and phases |
| `--frame` | `#efebe5` | `#4a433d` | Frames around smaller robot pictures |
| `--glow` | `#e6ded4` | `#7a7067` | Center of the light behind the robot |
| `--glow-2` | `#dfd6ca` | `#645b53` | Rest of that light |
| `--deep` | `#2f2c29` | `#272320` | The arm section and the footer, nothing else |
| `--deep-2` | `#46413c` | `#3d3732` | Tiles on deep |
| `--ink` | `#24211e` | `#f4f0ea` | Text, main button, current page |
| `--soft` | `#524a43` | `#cdc4b9` | Secondary text |
| `--acc` | `#86431f` | `#f0b593` | Links, progress, focus ring |
| `--line` | `#dad2c7` | `#453f39` | Decorative rules |
| `--edge` | `#85796c` | `#9a8e81` | Dotted underline of terms, progress ring |
| `--pop` | `#ffffff` | `#38322d` | Cards and menus that float |
| `--veil` | white, 50% | `#1b1917`, 50% | Quiet buttons and the group switch, on a panel |

The same in both modes: `--on-deep` `#faf8f5` (text on deep), `--fog` `#d0c8be` (secondary text on deep), `--data` `#f0b593` (data and links on deep). A dot on the robot is a white disc with a `#a65a34` center.

| Pair | Light | Dark |
| --- | --- | --- |
| Ink on paper / haze / panel | 15.2 / 13.5 / 10.4 | 15.4 / 13.2 / 8.6 |
| Soft on paper / haze / panel | 8.3 / 7.3 / 5.6 | 10.2 / 8.7 / 5.6 |
| Accent on paper / haze / panel | 7.0 / 6.2 / 4.8 | 9.8 / 8.4 / 5.4 |
| Button text on ink | 15.2 | 15.4 |
| Ink / soft on a floating card | 16.0 / 8.7 | 11.1 / 7.3 |
| On-deep text on deep / deep-2 | 13.1 / 9.5 | 14.7 / 11.1 |
| Fog on deep / deep-2 | 8.4 / 6.1 | 9.4 / 7.1 |
| Data on deep / deep-2 | 7.8 / 5.6 | 8.7 / 6.6 |
| Empty tile outline `#a3978a` on deep-2 (a shape, needs 3) | 3.5 | 4.1 |

Rules:

- Never use the robot's orange `#f0601f` as a surface or as text. Never put `--data` on a light background. No blue and no green in the page's own colors.
- **In dark, keep text off the glow.** Soft text on `#645b53` is only 3.9. The light belongs behind the robot, and text next to it gets a higher `z-index`.
- At most one deep panel per page, plus the footer.

## Light and dark

- `:root` has `color-scheme: light dark`, and every token is `light-dark(light, dark)`. `data-theme="light"` or `"dark"` on the root sets `color-scheme` to one of them and wins over the device. There is no switch on the page.
- **Pictures:** dark renders sit in `media/dark/` with the same names, angles and pixel sizes. In `home.html` one list in the script maps each light file to its dark one, and changes them live. To swap a render, change one line.
- **In the real build,** write each robot picture as `<picture>` with a `prefers-color-scheme: dark` source, so the right file loads first. Keep the script only for `data-theme`.
- The light behind the robot is the `.lit::before` radial gradient. The dark renders bring their own edge light and floor, so the gradient stays dim.
- Photos and video don't change with the mode.
- The 3D robot and the figures need both sets of colors. Read the tokens with `getComputedStyle`, and again when the mode changes.

## Type

**Mona Sans**, variable, SIL Open Font License 1.1, from Google Fonts. Files and license are in `fonts/`: 98 KB for Latin and 2 KB for the π in π0.5. It replaces six Barlow files.

| Role | Size | Weight / width | Line height | Tracking |
| --- | --- | --- | --- | --- |
| h1 | `clamp(38px, 4vw, 58px)` in the home hero, up to 76px on pages without a list beside it | 620 / 112% | 1.03 | -0.028em |
| h2 | `clamp(29px, 3.5vw, 50px)` | 620 / 112% | 1.08 | -0.026em |
| Lead finding | `clamp(24px, 2.4vw, 34px)` | 620 / 108% | 1.14 | -0.02em |
| h3 | `clamp(20px, 1.6vw, 23px)` | 620 / 100% | 1.25 | -0.012em |
| Lead text | `clamp(18px, 1.4vw, 20px)` | 400 | 1.55 | 0 |
| Body | 17px | 400 | 1.6 | 0 |
| Small, captions, cards | 15 to 16px, never less | 400 | 1.45 to 1.6 | 0 |

Sentence case everywhere. Headings balance their lines. Body lines stay under about 70 characters. Numbers keep their unit on the same line with a no-break space.

## Layout and spacing

- Content is at most 1312 px wide. Side padding is 24 px on phones, rising to 64 px.
- Panels sit 8 to 16 px from the window edge, with a 20 to 32 px radius. Content inside a panel lines up with content outside it.
- Section gap 64 to 120 px. Panel padding 36 to 88 px. Inside: 4, 8, 12, 16, 24, 36, 48.
- Two-column splits: 5/7 when a picture supports text, 10/19 in the home hero (text, then robot with its list). No empty left columns: if a column has nothing to hold, it goes.
- Radii: 24 px cards, 14 to 20 px popovers and pictures, full round for buttons and dots.
- Shadows only on things that float (cards, popovers).
- Breakpoints: 480, 700, 900, 1000 (full menu), 1100 (hero columns).
- Touch targets 44 px. Inline terms are the exception, as text links are.

## Navigation

1. **Bar, 68 px, always visible.** Name, six page links, section switch. The current page is a filled pill. Each link shows a one-line description on hover or focus. Under 1000 px the links move into a Menu that shows the descriptions in full.
2. **Section switch.** Names the section you are in, fills a ring as you read, and opens the list of sections. The ring is hidden under 480 px to keep the name whole.
3. **Contents column on Robot, Roadmap, Findings and Log.** From 1100 px, a sticky list in the left column, with the current item marked. It replaces the empty column. Below that width the section switch does the job.
4. **Page index at the end.** Every page ends with "Explore the project": the other pages, each with a line on what it holds.
5. Every section and finding keeps its own link target.

## Features on the robot

The first screen has text, robot and list, in three columns from 1100 px. Below that width the robot and list sit below the text, and under 700 px everything stacks.

- **Group switch:** Senses 9, Moves 4, Thinks 5, Safety 6, Power 1. These are native radio buttons, so arrow keys work. Only the chosen group's dots and names show, so the robot is never covered by 25 dots.
- **Dots:** a filled dot is a part on the outside. A dashed ring is inside the body. A part can have two dots. Software and parts with no place in the CAD are in the list only.
- **List:** one row per feature, with its phase. The row is the keyboard and screen reader route. The dots are shortcuts for a mouse or finger, and hidden from screen readers.
- **Card:** name, one or two sentences, "Planned, phase N", and "Inside the body" or "Software" where it applies. It opens beside the dot. Point to preview, click to keep it open, Escape or a click elsewhere closes it. On phones it is a sheet at the bottom of the window.
- **Plain text:** "All 25 planned features" repeats everything, open, in five groups. Nothing is only in a card.
- **Data:** keep the 25 features in one content file (group, name, text, phase, place, positions) and build the rows, dots, cards and plain list from it. Positions are fractions of `hero.webp`, from `hero.at` in `renders.json`. When the body is redesigned and rendered again, only the positions change.
- Always in view next to the robot: "A render of the first design. The arm mounts are changing to reach the floor, and the base isn't built yet."

## The goal, in words

- Say: it will pick up trash from the floor and drop it in a bin. The steps are Drive, Pick up, Carry, Drop it in.
- Say just as plainly: the first design can't do it yet. By calculation its fingertips stop about 10 cm above the floor, so the arm mounts are being redesigned.
- That gap is the only reach number on the site. Leave out other reach and lifting numbers until the new arms are worked out.
- The first arm's results stay as they are: tools into a box, 42 of 80.

## Cards on terms and menu links

A smaller card for terms in the text and for menu links. `--pop` background, 14 px radius, up to 290 px wide.

- **Mouse:** opens on hover, and stays open while you move onto it.
- **Keyboard:** opens on focus. Escape closes it without moving focus.
- **Touch:** tap opens, tap elsewhere closes.
- The card moves sideways to stay inside the window. The trigger is a real button with `aria-describedby`.
- Nothing essential lives only in a card. "Not built yet" and "calculated" are always in the visible text.

Text comes from the content files. Good terms for other pages: CAN, PLC, LiDAR, field-oriented control, SLAM, PPO, E-stop.

## Motion

| What | How | Time |
| --- | --- | --- |
| Hero robot assembles: wheel, base, touch, whole robot | Crossfade of four renders, once | 2.5 s |
| Dots change with the group | Scale and fade, 50 ms apart | 0.4 s |
| Headings, video, columns, cards arrive | Rise 28 px and fade, once, 90 ms apart in a row | 0.7 s |
| Tool squares fill | Scale, 22 ms apart | 0.45 s |
| Ramp tilts to 8° | Rotate, once | 1.3 s |
| Phase opens, robot swaps | Height, crossfade | 0.45 s |
| Hover | Color, arrow slides 4 px, tile lifts 3 px | 0.2 to 0.3 s |
| Arm video | Plays while in view, with a Pause button | |

Curve: `cubic-bezier(.22, 1, .36, 1)`.

- **Content is visible by default.** The entrance plays when an element arrives. It never waits hidden, so printing, full-page captures and no-JavaScript all show the whole page.
- **Reduced motion** removes all of it: the robot is whole at once, the video waits for Play, jumps are instant.
- Between pages, add `@view-transition { navigation: auto }` inside a `prefers-reduced-motion: no-preference` query. Browsers without it just load the page.

## Imagery

- The robot stands on a putty panel or in a soft frame. Never on orange, on deep, or straight on the dark page.
- Real photos and video go in rounded frames, uncropped where possible, and open larger on click.
- The results sheet is used as a sprite: one layout at a time, without its baked-in orange frame.
- Every render on the site shows the first design until the new arm mounts are drawn. Say so next to the main one.

### New renders to ask for

Wait for the redesigned body, then make each in light and dark. In order of value:

1. **The redesigned robot from the hero camera**, with new positions for the dots.
2. **Hero stages 1 to 3** from exactly that camera, at 1052 × 1265 or larger. The current stage pictures come from a slightly different one. They are scaled to match, and still sit up to 23 px off at full size.
3. **Robot dropping a piece of trash in a bin.** This becomes the picture for "What it will do", which shows the plain front view for now.
4. **The other job poses**: driving with arms folded, picking up from the floor, carrying. Then that picture can change with each step.
5. **Side view with the arms folded**, same camera as `size-side.webp`, so the tipping figure can switch between arms out and folded.
6. **Covers off, from the hero camera**, for a covers on / covers off switch on the robot page.
7. Everything at 2× for sharp screens.

## What changes on each page

### Home
Order: robot with its features, where it stands, the first robot (video and results), what it will do, all 25 features as text, six phases, findings, explore.
- The timeline strip and the four-picture row merge into one interactive phase list. Empty squares are tests, so "0 of 23" can be seen. The dates overlap, so the intro text says so.
- The four result bars become the 20 real layouts. Point at one to see its photo.
- "The arms stop 10 cm above the floor" comes first and is open. Three more open in place. The tipping finding keeps its picture.
- "Latest work" moves into the Log card at the end.

### Robot
- **The 3D robot opens the page** in a full putty panel, about 75% of the window height, title at top left. The system buttons become one row of round tabs along the bottom, and the text card floats at the right (below it on phones).
- Colors: canvas background `--panel` with the light behind the robot, routes in `--acc`, selected part in the robot's own orange, other parts faded.
- The page opens by saying these are renders of the first design, drawn for a low bench, and that the arm mounts are changing.
- The numbered cutaways use the hero's dots and cards. The full list stays under each picture, folded on phones.
- Specifications in four groups: size and weight, moving, arms, control. Calculated values carry a "calculated" label next to the number.
- "Motor power", "Driving" and "Learning" become three tabs over one row of connected steps.
- "Every major part" gets a filter: all, my own, proven ones.
- Contents: 3D robot, covers off, size, what happens when it runs, every part, bought then replaced, how it stops, still open.

### Roadmap
- Starts with the phase list from the home page, as the page's index. Choosing a phase jumps to it.
- Each phase: goal, then **tests first**, then the interactive figure, then Build, Train and Learn as three columns.
- The left column holds the sticky contents with the robot at that phase, swapping as you scroll.
- Figures: `--haze` background, with `--acc`, `--ink` and `--edge` in place of the current orange, blue and lime. Tell series apart by line style or a label too, not by color alone. Add a visible "Try it" label to each hint.
- Version 2 and the risks become compact card grids.

### Findings
- Three lead findings with pictures: the arms stopping above the floor, the tipping slope, and the coverage gap (8% to 40%).
- The rest are rows that open in place, three columns inside: expected, found, changed. All open when printed.
- A filter for mobile robot and robot arm. A direct link opens its finding.

### Log
- A vertical line like "Where it stands" on phones, dates on the left, sticky while an entry is read.
- A small label for the project: `--panel` for the mobile robot, `--haze` for the arm.
- Use the dated build photos where a day has one.

### First robot
- **Opens with the video** in the deep panel, then the 20-layout explorer at full width.
- The four facts move into the text next to what they prove, in place of the row of large orange numbers.
- Before and after becomes one picture with a slider: 50 demonstrations, then 120. It needs the two halves exported without their baked-in titles.
- Build photos in a larger grid, opening full size.
- Ends with the report, build log and code links as three cards.

## Building it

- `home.html` uses each content file's text. The per-layout scores come from the labels on the results picture, and each group adds up to the matching total in `project.mjs`. Add them there as data.
- Shared parts to write once: color tokens, light and dark picture, bar, feature explorer, card, phase list, layout explorer, finding row, page index.
- Keep the site free of dependencies. Nothing here needs one.
