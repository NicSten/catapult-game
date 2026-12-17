# Siege balance trials

The first pass tested 10,000 games per matchup with seed 1234. The final comparison used a separate seed, 87113, with 25,000 games per matchup, 14 matchups and two builds. Both builds used the same dice streams. Each match reserves ten rounds of rolls including unused rerolls. The baseline is commit b8cc1d1. The new columns include the audit fixes for full buildings and rally-aware targeting. The simulation still labels Rookie as Solo.

The score is Blue wins plus half of draws as a percentage. Draws and match lengths appear separately. These scripted players measure specific choices and cannot estimate human win rates. In particular, mirror uses each build’s own Veteran policy for Blue, so only the Veteran mirror has identical opponents.

## Rookie (formerly Solo)

| Blue policy | Old score % | New score % | Old draws % | New draws % | Old rounds | New rounds |
|---|---:|---:|---:|---:|---:|---:|
| noCards | 16.33 | 18.12 | 12.52 | 3.31 | 4.65 | 4.57 |
| direct | 60.48 | 44.78 | 23.07 | 5.82 | 5.22 | 4.93 |
| raid | 77.41 | 68.25 | 8.31 | 3.76 | 5.01 | 4.99 |
| fortress | 14.26 | 41.42 | 9.16 | 6.37 | 7.36 | 8.55 |
| rush | 60.33 | 49.84 | 23.09 | 6.12 | 5.22 | 4.99 |
| flex | 79.94 | 78.58 | 16.46 | 3.22 | 4.67 | 4.62 |
| mirror | 75.34 | 82.37 | 10.44 | 4.38 | 5.22 | 4.99 |

## Veteran

| Blue policy | Old score % | New score % | Old draws % | New draws % | Old rounds | New rounds |
|---|---:|---:|---:|---:|---:|---:|
| noCards | 3.93 | 2.01 | 4.57 | 0.72 | 4.29 | 4.08 |
| direct | 35.58 | 13.58 | 24.78 | 3.42 | 5.09 | 4.47 |
| raid | 53.58 | 30.07 | 13.03 | 3.82 | 5.00 | 4.63 |
| fortress | 2.04 | 12.61 | 2.08 | 3.76 | 6.77 | 8.20 |
| rush | 35.20 | 16.23 | 24.76 | 3.88 | 5.08 | 4.51 |
| flex | 61.84 | 44.48 | 25.70 | 4.34 | 4.68 | 4.40 |
| mirror | 50.31 | 49.89 | 13.68 | 8.23 | 5.36 | 4.85 |

## Decisions

- A simultaneous knockout compares damage past zero. This resolved many draws without changing shot timing. Exact ties still count as draws.
- A keep without a forge gets one extra wall point when building a wall. Pure defense now competes in Rookie, though 18.51% of those matches reach round ten. It remains a weak Veteran strategy.
- Starting a round three health behind grants one point of rally power. The bonus is fixed before healing. In Veteran mirror games, Blue won 10.02% of matches where it trailed by at least four after round two, up from 4.66%. The builds differ in several ways, so this comparison measures their combined effect.
- Veteran anticipates an early forge when shot strength is at least five and the opponent has fewer than three forge points. Three rounds of this behavior reduced the direct strategy to 4.67% in development. Two rounds leave more room for attacking the keep.

## Policies and reproduction

Blue rerolls the lower die below three. The computer rerolls under the same condition only in Veteran. Except for mirror, Blue assigns the higher die to fire and builds a missing forge, then walls. Direct targets the keep, raid targets the forge, and flex raids for three rounds when the opposing forge has fewer than three points. Fortress builds only walls. NoCards skips tactics. Rush prioritizes High arc over healing after Barrage. See simulate.mjs for the exact choices.

Run the following from the repository root using Node. The last two output columns are the conditional win percentage after trailing by four or more after round two and the percentage of matches reaching round ten. Conditional samples can be small.

```sh
node test.mjs
node simulate.mjs 25000 87113
baseline=$(mktemp -d)
git show b8cc1d1:rules.mjs > "$baseline/rules.mjs"
cp simulate.mjs "$baseline/"
node "$baseline/simulate.mjs" 25000 87113
```
