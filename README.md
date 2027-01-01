# Stand There

The website of the Stand There app: https://standthere.app/. GitHub Pages serves the `main` branch as it is, so there is no build step.

- `index.html`, `site.css`, `site.js`: the home page. Everything in the pinned part is a function of the scroll position `t` in `draw()`; `START` says when each scene begins. In the browser's console, `stageTime(3.4)` jumps to a moment.
- `privacy/`, `style.css`: the privacy policy. The app and the App Store link to `/privacy/`, and the App Store's support address is `/`, so keep both addresses, and keep the support section on the home page.
- `couple-poses/`: a page for people who search for couple poses. It shares the bar, buttons, questions and footer with the home page (`site.css`). The outlines are the app's own, from `Pose-c-*.svg`.
- `img/`: photos from Unsplash (free licence), the same ones as in the App Store pictures. The looks are made with the app's own formulas. `share.jpg` is the picture for shared links.
- `fonts/`: Inter Tight (SIL Open Font License).

- `robots.txt`, `sitemap.xml`, `llms.txt`: for search engines and AI assistants. When a page is added or changed, update its date in `sitemap.xml`; when prices or features change, update `llms.txt` and the JSON-LD block in `index.html`. The 32-character `.txt` file is the key that lets us tell Bing about new pages (IndexNow), so keep it.
- `img/*-small.webp`: the tour photos for phones.

To see it locally: `python3 -m http.server`, then open http://localhost:8000.
