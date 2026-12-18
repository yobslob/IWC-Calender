# Production calendar

A single-page content production calendar. Plain HTML, CSS and JavaScript, no build step, no backend.

## Files

- `index.html` the page
- `styles.css` all styling, light and dark themes
- `app.js` all behaviour
- `icons/` platform icons (see icons/README.md)

## Put it on GitHub Pages

1. Create a repository and upload these files to its root (keep the `icons` folder).
2. In the repository go to Settings > Pages, choose "Deploy from a branch", pick `main` and `/ (root)`, save.
3. The site appears at `https://<your-user>.github.io/<repo>/` within a minute or two.

## How data is kept

Everything saves to the browser's localStorage on the device you use. Use Import / export to
download a JSON copy, move it to another browser, or share the calendar with a teammate.
Calendar days follow New Jersey time (US Eastern); the editor also shows New Delhi time.

## Insights CSV

Either layout works:

```
Platform,Do,Don't
Instagram,Hook in the first second,Post the same cut as TikTok
```

```
Platform,Type,Tip
YouTube,Do,Put the product name in the title
YouTube,Don't,Hide the price until the end
```

A blank Platform cell repeats the platform from the row above. Cells with line breaks become separate tips.

## Shortcuts

N new piece, / search, M month, W week, T today, arrow keys move, Ctrl/Cmd Z undo, Ctrl/Cmd Enter save, Esc close.
