# Deployment checklist

The project is a static website and can be deployed to an existing domain or a static host.

## Upload

Upload the contents of this folder to the public web root. Keep these paths together:

- `index.html`
- `style.css`
- `script.js`
- `assets/`
- `data/`

Do not upload only the HTML file; the SVG, watercolor illustrations, and snowfall data use relative paths.

## Before publishing

- Test the homepage at desktop, tablet, and phone widths.
- Test the ticket reveal, new ticket, SVG ticket download, and Start the Journey button.
- Test all three expandable Colorado stop notes.
- Switch both snowfall regions and select individual chart rows.
- Click the snowman and gingerbread house illustrations.
- Submit a wish and verify that the revealed message is local to the page.
- Turn optional sound on and off; confirm it never starts automatically.
- Enable reduced motion in the operating system/browser and verify that continuous animation stops.
- Check the browser console and Network panel for missing files.
- Confirm the live URL loads the `assets/` and `data/` folders correctly.
- Verify the original creator/source/license details for each illustration before public submission.

## Existing domain

To publish through an existing domain, place the project in the intended directory on that host. If this is replacing an existing homepage, keep a backup of the current `index.html`, `style.css`, and `script.js` before uploading the new files.
