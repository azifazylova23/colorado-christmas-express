# The Colorado Christmas Express

A single-page, 2D illustrated Christmas storybook. The visitor scrolls through a continuous winter landscape while a small red SVG locomotive follows a winding railway from the first page to the North Pole.

## Run locally

1. Unzip the project folder.
2. Open the folder in Visual Studio Code.
3. Start a local static server. For example:

   ```bash
   python3 -m http.server 8000
   ```

4. Visit `http://localhost:8000`.

The snowfall chart reads `data/december-snowfall.json`. The script also contains a small fallback copy so the chart still renders when the page is opened without a local server.

## Main experience and interactions

- **Unfold your ticket:** reveals a randomly generated coach and seat; visitors can draw a new ticket or save the ticket as an SVG.
- **Scroll-linked train:** the custom SVG locomotive travels along a single SVG railway path that is rebuilt to fit the page and current viewport. The locomotive does not jump between chapters.
- **Train details:** the SVG wheels rotate and the steam drifts upward; the train visually idles at the three Colorado stops.
- **Layered 2D scenery:** the supplied watercolor forest PSD export, woodland illustrations, signs, bows, gifts, gingerbread house, snowman, and deer create depth through scale and subtle parallax.
- **Colorado stops:** Durango, the Animas River, and Cascade Canyon reveal short factual notes with links to the Durango & Silverton Narrow Gauge Railroad.
- **Winter almanac:** a button-based chart compares December snowfall totals in Mountain Country and Front Range locations. Visitors can select a place to update the readout.
- **Little discoveries:** visitors can click the snowman or gingerbread house to reveal a hidden note.
- **Wish lantern:** visitors can type a wish and reveal it on the page. The text is not sent to a server.
- **Optional ambience:** a gentle original synthesized tone can be switched on or off. Audio never starts automatically.

## Technologies

- HTML5 and semantic form/navigation controls
- CSS3, responsive layouts, media queries, layered composition, keyframe motion, and reduced-motion support
- Vanilla JavaScript
- Inline SVG locomotive and SVG railway path
- Canvas snowfall particles
- SVG ticket download
- Web Audio API for opt-in synthesized ambience

No framework, build step, database, API key, or server-side service is required.

## Responsive and accessibility notes

The layout adapts for mobile and tablet widths. The mobile menu exposes the same anchor navigation. Buttons have keyboard focus states and accessible names; dynamic messages use live regions; informative images have alt text; decorative images are hidden from assistive technology; and the experience honors `prefers-reduced-motion` by disabling continuous snow and animation and using immediate scrolling.

## Research and data notes

The Colorado stop descriptions are based on the official Durango & Silverton Narrow Gauge Railroad route and history pages. The snowfall JSON is preserved from the supplied project. It reports average total new snowfall in December, in inches, for selected places. Its period is 1991–2020 climate normals; it is not a live forecast.

## Deploy

This is a static site. Upload the contents of the project folder to the root of your existing site or repository, keeping `index.html`, `style.css`, `script.js`, `assets/`, and `data/` together. See `DEPLOYMENT.md` for a checklist.
