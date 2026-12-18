# Changelog

## 2026-12-18: Siege War

### New game
- The app now opens on Siege War, a territory war on a 91-hex map with towns that pay gold, three unit types, dice battles with a win-chance preview, walls, and catapults you aim yourself against the wind. The map, names, rules and art are original to this game.
- Three computer generals (Squire, Captain, Warlord) plus two-player pass and play. The war saves after every action and resumes on reload.
- Tap the map during the computer's turn to skip its pauses.

### Art
- New inked parchment war map style: watercolour washes, paper grain, sepia ink terrain symbols, a compass rose, and painted wooden army tokens with a count badge. Town names sit on top so no hex covers them.

### Balance decisions
- Ember moves second, so it starts with 10 gold to Blue's 0. In 60 Warlord-vs-Warlord wars, 5 gold left Blue winning 45 to 15; 10 gold gave 33 to 26 with one draw; 15 gold tipped it to Ember 46 to 13.
- The war ends after 15 rounds. Longer wars mostly stalled into trading the same towns.
- Only forests, hills and towns you don't hold end a march, so knights can actually reach the front in two moves.
- With that start, 100 Warlord-vs-Warlord wars came out Blue 51, Ember 48, one draw. Warlord beats Captain about 9 times in 10 from either side, and beats Squire 89 to 11.
- A player who only ends turns loses the keep to the Warlord by round 8.

### Classic duel
- The original duel moved to duel.html and is linked from the header. Its rules and computer opponents are unchanged.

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
