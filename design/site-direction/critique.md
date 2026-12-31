# Critique of the current site

Based on the six built pages at 1440 px and 390 px, in light and dark, and on the source. Jaxson's own words lead: "the color choice, very strong orange, the color needs to be more softer, hard to navigate, no animation. no hover to show information, and not modern". All five complaints hold up. Problems are ranked by how much each one hurts.

## Whole site

### What doesn't work

1. **Orange has taken over.** Pure `#f0601f` fills 866 of the first 900 px on the home page, the top of all five other pages, and every footer. It is the strongest color on the robot (the wheel hubs and joint rings), so an orange page hides the one accent the robot has. It also makes six different pages look the same for the first screen. Next to near-black bands it reads as a warning label, not a portfolio.
2. **You can't tell where you are or get around.** The menu scrolls away and never comes back. Nothing lists what is on a page. The robot page is 10,785 px tall on a desktop and 16,080 px on a phone, and the roadmap is 11,414 and 14,026, with no contents list, no "you are here" and no next step at the end. The only way through is to scroll.
3. **The strongest evidence is buried.** Jaxson built an arm that puts tools away by itself, and there is video of it. That video starts about 3,700 px down the home page, after four sections about a robot that doesn't exist yet. A recruiter who leaves after two screens never learns that something already works.
4. **Nothing responds.** The stylesheet has no transitions and no keyframes. Hover only adds underlines or darkens a button. There is no hover detail anywhere, on a subject full of terms (π0.5, CAN, PLC, LiDAR) that admissions readers won't know. The good interactive parts, the 3D robot and the seven figures, are on two inner pages and don't say from the home page that they exist.
5. **It looks like a document, not a product.** Full-width color bands, 1 px rules, condensed bold headings and square 4 px buttons give it an older, printed-manual look. Almost every section uses the same layout: heading in a narrow left column, text on the right, and an empty left column below it.
6. **The same plan is told three times.** On the home page the timeline, "Where it stands" and "Six phases" all explain the schedule in different forms. None is complete, so the reader has to merge them.
7. **Dark mode breaks the pictures.** It switches on by itself. The robot's shadow disappears, its black neck, wheels and grippers sink into the background, and the faded phase pictures become grey blobs. Nobody seems to have designed for it.

### What works, and should stay

- The robot renders. They are clean and consistent, and their transparent backgrounds make a softer page possible.
- The honesty. "The base isn't built yet", "0 of 22", "calculated" and the findings about being wrong are the most convincing thing here.
- The writing: short, plain and specific.
- Real parts, dates and test limits instead of adjectives.
- The accessibility base: semantic HTML, a skip link, visible focus, alt text, a pause button on the video.
- No framework, no trackers, self-hosted fonts.

## Page by page

### Home
1. The orange first screen, then a black timeline strip that is hard to read: tiny empty boxes, labels of uneven width, and a wide gap after "Robot arms".
2. The arm video and its results come fifth.
3. Six phases become four pictures and two text blocks. Phases 5 and 6 look like leftovers. The faded phase 1 robot almost vanishes on white.
4. The findings teasers show only what changed, without the problem, so they make little sense on their own ("It drives only with its arms folded" answers a question nobody has read).
5. The results are four plain bars. The test had 20 photographed layouts, and the page never shows one.
6. The bench picture is mostly table. The robot is half hidden, and the render has a pale fringe around its edges.

### Robot
1. The longest page on a phone and the hardest to move around: eight sections and no contents list.
2. The 3D robot, the best thing on the site, sits under an orange header and a paragraph, in a white box with grey space below it. It should open the page.
3. The parts are explained three times: the 3D panel, the two numbered cutaways and the "Every major part" table. The numbers make you look back and forth between picture and list.
4. The 15-row specification table gives "Commands: fifteen numbers" the same weight as size and weight.
5. The three process rows are loose text joined by short orange dashes. They don't read as a flow.

### Roadmap
1. Six long, identical blocks: 11,414 px to answer "what happens when?".
2. The timeline can't be used to follow your place, because it scrolls away.
3. The left column holds one small picture and then hundreds of pixels of nothing.
4. The tests, which are the point of the page, come last in each block, under the study topics.
5. The interactive figures are good, but their titles and hints look like captions, so it isn't obvious you can move them.

### Findings
1. Fourteen entries with the same size, weight and layout make a wall of text. There is no way to scan, filter or jump.
2. There isn't one picture, although several findings are visual: the tipping slope, the LiDAR passing under the bench, the 8% coverage gap.
3. "What I expected / found / changed" is an excellent structure, shown as a plain list.

### Log
1. Readable, but it looks like an unstyled blog. No pictures, though dated build photos exist.
2. Two entries share a date and look the same, so the order isn't clear.
3. Entries don't show which project they belong to at a glance. That is small grey text.

### First robot
1. The proof page has no video. The footage is only on the home page.
2. The orange numbers on black pull hard, and "Under 0.5°" breaks onto two lines and pushes its row out of line.
3. The 20-layout picture is shrunk until its labels can't be read, and its baked-in orange and green frames clash with everything around it. The before-and-after picture has the same problem.
4. The build photos are cropped small and can't be opened.
