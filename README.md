# Rival Keeps

**[Play Rival Keeps](https://nicsten.github.io/catapult-game/)** in any browser on a phone, tablet or computer.

To keep it as an app, open the link and install it. In Chrome or Edge on Windows, click the install icon at the right of the address bar. On Android, use the Chrome menu and choose **Add to Home screen** or **Install app**. On iPhone or iPad, tap **Share** in Safari and choose **Add to Home Screen**. After the first visit it also works offline.

The game starts against **Captain**, the computer commander of Ember. It compares legal orders over two volleys using hypothetical dice and your last three revealed buildings and targets. It locks in before your dice roll and forgets your history on rematch. Open **CPU · Captain ▾** to change opponents. Rookie gives you the only reroll. Veteran uses scripted tactics and can reroll. In 2 players mode, pass the device at the privacy screens. Use Battle log to review the dice and results of each exchange. Sound is optional.

For a single file with no install, download the [game ZIP](https://github.com/NicSten/catapult-game/archive/refs/heads/main.zip), extract it and open **Rival-Keeps.html**.

## Two-player tabletop rules

Print [the board](Tabletop.pdf) and [the pieces](Pieces.pdf) on A4 landscape at 100%. Cut out seven markers and six tactic cards. Bring four six-sided dice, two scraps of paper and pencils. Start both keeps at 24, walls and forges at 0, round at 1.

1. Check health before healing. If one keep trails by at least 3, it rallies for +1 shot strength this round. Roll two dice each. Each player may reroll one die once and must keep the new value.
2. Secretly write down a build die, building (wall or forge), target (keep or forge), and an optional tactic. The other die fires. Reveal together.
3. Cross off any tactics played. Each captain has one use each of Barrage (+3 shot strength), High arc (ignore the enemy wall without damaging it), and Masons (restore up to 4 keep health before firing, maximum 24). Play at most one per round. Masons can't be played while your keep is at 24. Build on both sides. A 1–2 adds one forge point, 3–4 adds two, 5–6 adds three. For a wall, add one to that yield (2, 3 or 4 wall points). When building walls without a forge, gain one more wall point. Cap walls at 6 and forges at 5. You can't write down a building that is already full unless both are full. Buildings persist.
4. Announce both shot strengths before applying damage. Add 2 to the firing die if your forge has any points. Both shots land even if your forge or keep falls.
5. Subtract damage from the enemy wall first. If targeting the forge, spend remaining damage on its points next. All leftover damage hits the keep. Track damage past zero for a possible tiebreaker.
6. If either keep falls or round 10 ends, higher keep health wins. If both fall, the captain who dealt more damage past zero wins. Exact ties are draws. Otherwise advance the round.

Example: build a forge with 3 and shoot with 5. Your forge gains 2 and your shot hits for 7. Against 2 wall and 1 forge, a forge raid strips both and deals 4 keep damage. A direct shot deals 5 keep damage and leaves their forge standing.

## Design and testing

[Hunicke, LeBlanc and Zubek, MDA](https://www.cs.northwestern.edu/~hunicke/MDA.pdf) discuss visible feedback in competitive games and how rules shape player experience. The board exposes both defenses and the power preview shows the immediate consequence of switching dice. Rolling before orders gives players a decision even after a poor roll. The forge presents a dilemma between immediate damage and denying future firepower.

See [simulation results](BALANCE.md) for the latest matchup comparisons and limitations.

Run `node test.mjs` for rule checks and `node simulate.mjs` for simulations. Edit rules.mjs for mechanics, art.mjs for artwork, game.mjs and index.html for the interface. Run `node build.mjs` to regenerate the three standalone HTML files. The web app is index.html with its modules, manifest.webmanifest, sw.js and icons/, served by GitHub Pages from the root of main. When you change a module, bump `CACHE` in sw.js so installed copies drop their old files.

See [CHANGELOG.md](CHANGELOG.md) for rule and app fixes.

## Regression checks

- `node test.mjs` checks legality, simultaneous resolution, symmetry, damage accounting and tiebreakers.
- `node captain-test.mjs` plays 1,000 seeded matches and checks adaptive targeting and final-round choices.
- `python browser-test.py` runs the standalone HTML in headless Chromium with Python Playwright. Supply a URL as the first argument to test a running demo instead. The checks include keyboard focus, narrow screens, reduced motion, hidden dice during handoffs, the battle log and rematches.
