# Process documentation — The Colorado Christmas Express

## 1. Concept and design change

The project began as a winter train storytelling experience. The redesign moves away from the dark, cinematic 3D experiment and turns the same narrative idea into a predominantly white, watercolor-inspired Christmas storybook. The page is one connected illustrated landscape rather than a stack of rectangular content cards.

The little red locomotive is the visual thread. It follows a single vertical SVG railway as the visitor scrolls from the snowy introduction through a forest, three Colorado stops, the winter snowfall story, a Christmas wonderland, and the North Pole-inspired ending.

## 2. Visual direction

The palette is snow white, warm ivory, soft beige, Christmas red, forest green, warm brown, and pale winter blue. Cormorant Garamond provides the storybook display voice, DM Sans is used for small labels and controls, and Caveat adds occasional handwritten notes.

The forest scene uses the supplied layered watercolor PSD export. Other supplied illustrations are used for the wooden signs, deer, snowman, Christmas bows, evergreen, gifts, gingerbread house, candy cane, holly, candle, and lettering. Images are treated as parts of the same paper world through whitespace, scale, and gentle parallax.

## 3. Story structure

1. **The Beginning** — an illustrated opening, a ticket reveal, randomized coach and seat details, and a start action.
2. **Through the Snowy Forest** — a quiet watercolor forest scene with the first movement of the train.
3. **Colorado Winter Stops** — Durango, the Animas River, and Cascade Canyon. Expandable notes add factual context and source links.
4. **The Winter Almanac** — the supplied December snowfall dataset, with Mountain Country and Front Range filters and selectable values.
5. **A Christmas Wonderland** — supplied illustrations become clickable discoveries.
6. **The Final Destination** — a North Pole-inspired scene and a visitor wish interaction.

## 4. Interaction and motion system

- One custom SVG locomotive follows one SVG path based on document scroll progress. The path is rebuilt from chapter positions and viewport dimensions, rather than moving the locomotive between independent section animations.
- SVG wheel groups rotate and steam puffs drift upward.
- Snow particles fall on a canvas layer.
- Selected scenery layers shift more slowly than the page for subtle 2D parallax.
- Visitors can reveal a ticket, download it as an SVG, expand stop notes, filter and select chart values, click illustrated discoveries, submit a local wish, and enable or disable optional synthesized ambience.

The implementation uses vanilla HTML, CSS, JavaScript, inline SVG, Canvas, and Web Audio. There is no 3D renderer or framework dependency. `prefers-reduced-motion` disables continuous snow and animation and removes smooth scrolling.

## 5. Research and data

The Durango, Animas River, and Cascade Canyon notes are based on the official Durango & Silverton Narrow Gauge Railroad history and route pages. The route notes distinguish the winter journey to Cascade Station from the longer summer trip to Silverton.

The snowfall chart preserves `data/december-snowfall.json` from the existing project. It compares selected published average December snowfall totals in inches and clearly labels the 1991–2020 climate-normal period. The visualization is historical context, not a live forecast.

## 6. Accessibility and responsive behavior

The site includes a skip link, semantic headings, landmark navigation, keyboard-operable buttons, visible focus styling, accessible names, live regions for changing messages, alt descriptions for informative illustrations, and decorative-image handling. The mobile navigation has an expanded state and closes after a visitor chooses a section. Layout and train size adapt at smaller widths.

## 7. AI-assisted workflow transparency

This version was assembled with AI assistance using the existing project code, the supplied SVG/PSD files, supplied illustrations, and the existing snowfall dataset. The student should review the final implementation, test the live deployment on their own devices, and add any personal sketches, design iterations, peer feedback, and verified asset licensing details before submission. This document does not claim that unrecorded user testing or original artwork creation took place.
