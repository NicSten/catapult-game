# Rival Keeps

Download the [game ZIP](https://github.com/NicSten/catapult-game/archive/refs/heads/main.zip), extract it and open **Rival-Keeps.html** in a browser. Play against Ember without an internet connection. The computer locks in its orders before you choose.

Open **Solo ▾** for a new match. Solo gives you the only reroll. Veteran lets Ember reroll too. In 2 players mode, pass the device at the privacy screens. Use Battle log to review the dice and results of each exchange. Sound is optional.

## Two-player tabletop rules

Print [the board](Tabletop.pdf) and [the pieces](Pieces.pdf) on A4 landscape at 100%. Cut out seven markers and six tactic cards. Bring four six-sided dice, two scraps of paper and pencils. Start both keeps at 24, walls and forges at 0, round at 1.

1. Roll two dice each. Each player may reroll one die once and must keep the new value.
2. Secretly write down a build die, building (wall or forge), target (keep or forge), and an optional tactic. The other die fires. Reveal together.
3. Cross off any tactics played. Each captain has one use each of Barrage (+3 shot strength), High arc (ignore the enemy wall without damaging it), and Masons (restore up to 4 keep health before firing, maximum 24). Play at most one per round. Build on both sides. A 1–2 adds one forge point, 3–4 adds two, 5–6 adds three. For a wall, add one to that yield (2, 3 or 4 wall points). Cap walls at 6 and forges at 5. Buildings persist.
4. Announce both shot strengths before applying damage. Add 2 to the firing die if your forge has any points. Both shots land even if your forge or keep falls.
5. Subtract damage from the enemy wall first. If targeting the forge, spend remaining damage on its points next. All leftover damage hits the keep. Stop at zero.
6. If either keep falls or round 10 ends, higher keep health wins. Equal health is a draw. Otherwise advance the round.

Example: build a forge with 3 and shoot with 5. Your forge gains 2 and your shot hits for 7. Against 2 wall and 1 forge, a forge raid strips both and deals 4 keep damage. A direct shot deals 5 keep damage and leaves their forge standing.

## Design and testing

[Hunicke, LeBlanc and Zubek, MDA](https://www.cs.northwestern.edu/~hunicke/MDA.pdf) discuss visible feedback in competitive games and how rules shape player experience. The board exposes both defenses and the power preview shows the immediate consequence of switching dice. Rolling before orders gives players a decision even after a poor roll. The forge presents a dilemma between immediate damage and denying future firepower.

The original sequential prototype scored 75.66% for the opening bot with half a point per draw. Both players now build before either shot lands. The revised game gives both captains the same three tactics. In 5,000 simulated Veteran mirror matches with tactics, Blue scored 51.36%, with 13.44% drawn and an average of 5.34 rounds. These are automated balance checks. Human enjoyment is still subjective.

Run `node test.mjs` for simulations. Edit rules.mjs for mechanics, art.mjs for artwork, game.mjs and index.html for the interface. Run `node build.mjs` to regenerate the three standalone HTML files.
