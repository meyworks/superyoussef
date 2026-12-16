# Super Youssef

A mobile-first illustrated game built with Phaser and Vite. Progress and food records remain in the browser on the device. No application advertising, analytics or cloud save service.

Pages URL: https://meyworks.github.io/superyoussef/

## Development

Requires Node.js 24 and npm. Run `npm ci`, then `npm run dev`.

Run `npm test` and `npm run build` for the local build. Run `npm run build:pages` and `npm run audit:pages` for GitHub Pages. The published site is served from `/superyoussef/`; only `dist-pages` is deployed by Actions. Set repository Settings → Pages → Source to GitHub Actions.

## Android

Open the HTTPS Pages URL in Chrome. Wait for the parent device panel to report offline readiness, then choose Chrome → Add to home screen → Install. Keep Chrome site storage to preserve progress. Export a parent backup before moving to another origin or clearing browser data; restore it through the parent device panel on the new origin. Backups contain private records and the local parent PIN and must never be committed.

GitHub Pages is public by default: published game artwork is downloadable. The in-game parent PIN does not protect access to the website. Do not add personal photos or private documents to this repository.
