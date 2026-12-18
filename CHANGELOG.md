# Changelog

## 2026-12-18: web app and rule cleanup

### App
- Rival Keeps is now an installable web app on GitHub Pages: https://nicsten.github.io/catapult-game/
- Added manifest.webmanifest, an app icon (icons/) and an offline service worker (sw.js). After the first visit the game opens without a connection. The worker always tries the network first, so new pushes show up on the next launch.
- The standalone Rival-Keeps.html build strips the app-only tags, so the single-file download still opens from disk with no errors.

### Rules
- Tabletop rules now say Masons can't be played while your keep is at 24. The app already refused it, so the printed rules and the app disagreed.
- Tabletop rules now say you can't pick a building that's already full unless both are full. The app already enforced this by disabling the full building's button; the printed rules didn't mention it.
- In-app How to play now explains both of those limits, so a greyed-out button has a reason on screen.

### Housekeeping
- The balance simulation now prints Rookie instead of the old name Solo, and BALANCE.md drops its note about the mismatch.
- README leads with the play link and how to install the app on Windows, Android and iPhone.

### Checked and left as is
- Rule tests, 1,000 Captain matches and the balance simulation all pass unchanged.
- A full game was played to the end in every mode (Captain, Rookie, Veteran, 2 players) in headless Chromium, at phone and desktop widths.
