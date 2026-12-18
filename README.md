# Rival Keeps

**[Play Rival Keeps](https://nicsten.github.io/catapult-game/)** in any browser on a phone, tablet or computer.

To keep it as an app, open the link and install it. In Chrome or Edge on Windows, click the install icon at the right of the address bar. On Android, use the Chrome menu and choose **Add to Home screen** or **Install app**. On iPhone or iPad, tap **Share** in Safari and choose **Add to Home Screen**. After the first visit it also works offline.

## Siege War

The app now opens on **Siege War**, a strategy game on a hex map. Blue holds the lower left, Ember holds the upper right, and between them are ten towns and Crown Crossing. Each turn you collect gold from every town you hold, muster footmen, knights, catapults and rams, march them across forests, hills and fields, and attack. Battles are dice rolls, and the game shows your chance of winning before you commit. Catapults don't fight in battles. You aim them yourself, setting angle and power against a wind that changes every turn (and weather like fog, mud or a gale that changes some rounds), to knock down walls or crush troops from up to five hexes away. Take the enemy keep to win. If nobody has after 15 rounds, the side whose towns pay more gold wins.

Open **New war** to play against the Squire (gentle, wild aim), the Captain (steady), the Warlord (sharp aim, hard to beat) or the Overlord (an even fight for experts), each with a temper that changes from war to war, or with two players passing one device. Your first war is against the Captain. Pick the Old Frontier map for the same ground every war, or Wild lands for new forests, hills and lakes each time, or the Greywater, where a river splits the land and the war turns on its fords and bridge towns. For a longer game, the **Border campaign** is five wars in a row, each harder than the last, and after each victory you choose a boon (a war chest, veteran knights, siege engineers and more) that stays with you to the end; winning it opens the **Ember March**, five hard wars against the Warlord and the Overlord where your boons march with you. **Today's war** is one Wild lands map a day, the same for everyone, with your best result and a streak of days won. Winning can earn medals, the end-of-war screen replays the map and charts each side's gold round by round, footmen and knights who win an attack become veterans, the Orders card can show where Ember can strike next turn, Hint shows what the Warlord would do in your place, and the firing range lets you practise aiming on its own. The war saves itself, so closing the page and coming back picks up where you left off. **How to play** has the full rules and unit table.

The art is an inked parchment war map: watercolour hex washes, sepia ink symbols for forests, hills and towns, and painted wooden tokens for the armies.

## Classic duel

The original two-keep dice duel is still in the app under **Classic duel** (duel.html). It starts against **Captain**, the computer commander of Ember, which compares legal orders over two volleys using hypothetical dice and your last three revealed buildings and targets. Rookie gives you the only reroll. Veteran uses scripted tactics and can reroll. In 2 players mode, pass the device at the privacy screens.

For a single file of the classic duel with no install, download the [game ZIP](https://github.com/NicSten/catapult-game/archive/refs/heads/main.zip), extract it and open **Rival-Keeps.html**.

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

Siege War lives in war.mjs (rules), warai.mjs (computer generals), campaign.mjs (the Border campaign and the Ember March), warart.mjs (artwork), warui.mjs and index.html (interface). Run `node war-test.mjs` for its rule checks and `node war-sim.mjs` to pit the generals against each other. The classic duel lives in rules.mjs, art.mjs, game.mjs and duel.html; run `node test.mjs` and `node simulate.mjs` for it. Run `node build.mjs` to regenerate the three standalone HTML files. The web app is index.html and duel.html with their modules, manifest.webmanifest, sw.js and icons/, served by GitHub Pages from the root of main. When you change a module, bump `CACHE` in sw.js so installed copies drop their old files.

See [CHANGELOG.md](CHANGELOG.md) for rule and app fixes.

## Regression checks

- `node test.mjs` checks legality, simultaneous resolution, symmetry, damage accounting and tiebreakers.
- `node captain-test.mjs` plays 1,000 seeded matches and checks adaptive targeting and final-round choices.
- `node war-test.mjs` checks the war map's symmetry, income, movement, battles, catapult throws, wind, capture, the round limit, wild maps, fire pots, every campaign war, rams, weather, the danger view, tempers, and two dozen whole wars between every kind of general checked step by step.
- `python browser-test.py` runs the standalone duel HTML in headless Chromium with Python Playwright. Supply the duel's URL (ending in duel.html) as the first argument to test a running copy instead. The checks include keyboard focus, narrow screens, reduced motion, hidden dice during handoffs, the battle log and rematches.
