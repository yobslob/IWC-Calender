# Production calendar

A single-page content production calendar. Plain HTML, CSS and JavaScript, no build step, no backend.

## Files

- `index.html` the page
- `styles.css` all styling, light and dark themes
- `app.js` all behaviour
- `sync.js` live sharing (loaded only when `config.js` has a Firebase config)
- `config.js` live sharing settings
- `firestore.rules` who may read and write the shared calendar
- `icons/` platform icons (see icons/README.md)

## Put it on GitHub Pages

1. Create a repository and upload these files to its root (keep the `icons` folder).
2. In the repository go to Settings > Pages, choose "Deploy from a branch", pick `main` and `/ (root)`, save.
3. The site appears at `https://<your-user>.github.io/<repo>/` within a minute or two.

## How data is kept

Out of the box, everything saves to the browser's localStorage on the device you use, so teammates
can't see each other's changes. Turn on live sharing below to give the whole team one calendar.

## Live sharing (one calendar for the whole team, updates in real time)

GitHub Pages only serves files, so the shared data lives in Firebase (Google's hosted database).
The free Spark plan is far more than a media team needs. Setup takes about 10 minutes:

1. Go to https://console.firebase.google.com, click "Create a project", name it (for example
   "production-calendar"). Google Analytics is not needed.
2. Build > Firestore Database > Create database. Pick a US location (for example nam5), start in
   production mode.
3. Build > Authentication > Get started > Sign-in method > Google > Enable > Save.
   Then Authentication > Settings > Authorized domains > Add domain: `<your-user>.github.io`.
4. Project settings (gear icon) > General > Your apps > Web (`</>`), register the app (no hosting).
   Copy the `firebaseConfig` values into `config.js` in this repo:
   ```js
   window.CALENDAR_FIREBASE = {
     apiKey: "…", authDomain: "…firebaseapp.com", projectId: "…", appId: "…"
   };
   ```
   These values are meant to be public; access is controlled by the rules in the next step.
5. Firestore Database > Rules: paste the contents of `firestore.rules`, replace the two example
   emails with your team's Google accounts (lowercase, add as many as you need), and Publish.
   To add a colleague later, add their email here and Publish again.
6. Commit `config.js` and push. Open the site, sign in with Google.
7. The first time, the calendar offers to add the pieces saved in your browser to the shared
   calendar. Click "Add them to the shared calendar".

How it behaves:
- Every change (a piece, a drag, a deletion, an import) is one all-or-nothing write. It either
  fully lands or not at all; nobody sees half a change.
- Everyone with the calendar open sees changes within a second or two, without reloading.
- Only the fields you changed are written. If you change a piece's stage while a colleague edits
  its title, both changes are kept. If you both change the same field, the later save wins.
- Undo reverses only your own last change, never a teammate's newer edits.
- Offline, changes are kept on the device and sync when the connection is back. The status next
  to the clocks shows Live, Saving, or Offline.
Calendar days follow New Jersey time (US Eastern); the editor also shows New Delhi time.

## Posting slots

The week view shows a researched weekly posting rhythm (Instagram, Facebook, TikTok, YouTube Shorts) as dashed open slots.
Click a slot to plan a piece with its platform, format and time filled in.
Default volume per week: Instagram 3 Reels, 3 carousels, 1 still, 3 Stories; Facebook 3 Reels, 3 carousels,
2 stills, 2 text posts, 3 Stories; TikTok 3 videos; YouTube 4 Shorts and 2 image posts. Edit or reset the rhythm under Insights, where the sources are listed.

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
