# Site direction: hand-over

The home page design Jaxson approved on December 30, 2026, ready to build into all six pages. This folder is reference material. It isn't part of the site build, and nothing outside it changed on this branch.

## What's here

| File | What it is |
| --- | --- |
| `home.html` | The approved mockup, working. Open it in a browser next to `media/` and `fonts/`. Its CSS and JavaScript are inline and can move into `style.css` and a script. |
| `direction.md` | The direction for all six pages: colors in light and dark with contrast, fonts, spacing, navigation, motion, the feature component, and the renders still needed. |
| `features.json` | The 25 planned features: group, name, phase, description, whether it's inside the body, and dot positions as percentages of the hero render. |
| `critique.md` | What was wrong with the old site. It was written before the goal changed to trash. |
| `media/`, `media/dark/` | The pictures and video the mockup uses. The dark set comes from the `dark-renders` branch. |
| `fonts/` | Mona Sans, with its SIL Open Font License. |
| `screens/` | Screenshots in light and dark, on desktop and phone. |

Only the home page is drawn. The other five pages are described in `direction.md`.

## Jaxson's own words

**About the old site**

> the color choice, very strong orange, the color needs to be more softer, hard to navigate, no animation. no hover to show informatoin, and not modern

**About the first mockup, which was soft blue**

> add all our features on the robot [...] like all kind of sensors and feature we about to add. make auto dectect dark and light mode on device. and I dont like blue it doesnt match our theme. can you find a better color?

**The goal**

> and since it is mobile bot our goal is pick up trash and put into a trash bin

> trash on the floor

**The color, picked from eight tested behind the robot**

> I like the putty one next to sage

**After the second mockup, which is this one**

> lets build it out

They haven't commented on the layout, the font or the motion one by one.

## Keep in mind while building

- **Say what isn't built.** The base isn't built, the first design's fingertips stop about 10 cm above the floor by calculation, and every feature is planned. Leave out reach and lifting numbers until the new arm mounts are settled.
- **Dots move with the body.** `features.json` positions fit the first design's hero render. Redo them from `renders.json` when the new body is rendered.
- **The dark renders are placeholders** for the same reason. Each one is a one-line swap in the list at the top of the script.
- **The buzzer** has no place in the CAD, so its dot marks only the status light.
- **Text to keep in step:** the mockup's wording follows `site/content/project.mjs` at commit `1ec006f`, with a shorter hero and shorter feature descriptions. If the two disagree later, the content files win.
- **Leave out** Jaxson's employer, job roles, budget and prices.
- **Remove this folder, or at least the quotes above, before the repo goes public.**

## Checked, and not checked

Checked in Chrome: hover, tap, keyboard, reduced motion, a live switch between light and dark, no sideways scroll from 390 to 1920 px, no outside requests, and text contrast of at least 4.81:1.

Not checked: Safari, Firefox, a real phone or a screen reader. The full-page screenshots were taken just before a small alignment fix to the feature list.
