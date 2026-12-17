# Super Youssef

A mobile-first illustrated game built with Phaser and Vite. Progress and food records remain in the browser on the device. No application advertising, analytics or cloud save service.

Pages URL: https://meyworks.github.io/superyoussef/

## Development

Requires Node.js 24 and npm. Run `npm ci`, then `npm run dev`.

Run `npm test` and `npm run build` for the local build. Run `npm run build:pages` and `npm run audit:pages` for GitHub Pages. The published site is served from `/superyoussef/`; only `dist-pages` is deployed by Actions. Set repository Settings → Pages → Source to GitHub Actions.

## Android

Open the HTTPS Pages URL in Chrome. Wait for the parent device panel to report offline readiness, then choose Chrome → Add to home screen → Install. Keep Chrome site storage to preserve progress. Export a parent backup before moving to another origin or clearing browser data; restore it through the parent device panel on the new origin. Backups contain private records and the local parent PIN and must never be committed.

GitHub Pages is public by default: published game artwork is downloadable. The in-game parent PIN does not protect access to the website. Do not add personal photos or private documents to this repository.

## Bird mood engine V1.1

The bird derives its mood from cumulative food-category discoveries for the local day. Empty records are neutral; only treats/soft drinks produce gentle low energy; a first nutritious category after low energy starts a 12-second recovery; discovered categories produce playful energy; meeting the parent's existing variety target activates a cosmetic super mode. Repeats never multiply powers and treats never erase earlier discoveries. Water has its own hydration effect. These are fictional game reactions, with no portions, calorie scores, dietary assessment or pressure to eat.

Pretend play and parent-confirmed records have separate histories. The last explicit play feed or real-food action selects which history is shown by the bird across screens; a new day defaults to confirmed records. Pretend play never changes real-food readiness or adventure powers. Adventures and earned rewards remain available regardless of food. Mute, reduced motion, local backup and the existing parent-approved PWA update flow remain supported.
