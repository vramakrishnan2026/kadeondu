# Cricket

A cricket match in a 3D stadium under floodlights: one batter faces one bowler at a time, two sides, a set number of overs and wickets. Friends in a room (2 to 8 people, any number of them computer players) or one person against the computer. Added 5 Dec 2026.

## What the owner asked for

- Cricket (chosen over a Road Rash-style bike racer, which can come later under its own name and look).
- **Timing shots**, not hand cricket. Rooms **and** vs computer. The host picks **1, 2 or 5 overs**.
- Reuse an open-source game if one fits. None did as it was (see "Where things came from"), so HardHit's rules were borrowed.
- **"The best of the renders and smoothness for both batters and bowlers… not keen on the fielders, but the background and zoom-outs should feel really premium."** So: real 3D, no fielders, a full stadium, and cinematic cameras.

## How to play

**Bowling.** The bowler's camera looks down the pitch from behind the bowler's arm. Coloured bands show the lengths (yorker, full, good, short, bouncer). Tap or drag on the pitch to place the glowing target. Pick **Fast, Medium, Slow, Off spin or Leg spin**, then press **Bowl**. The last target and kind of ball are remembered on the phone. The server adds swing for the pace bowlers (it moves late, more on fuller balls) and turn after the bounce for the spinners, then works out where the ball reaches the batter.

**Batting.** The camera sits behind and above the batter's shoulder. Touch the screen as the ball reaches you: the moment your finger goes down is the swing.
- **Tap:** drive (the safest scoring shot, along the ground).
- **Swipe up:** loft it in the air (sixes, but a mistimed one is caught).
- **Swipe down:** block (safe, rarely scores).
- **Swipe left or right:** aim (the off side is to the right). Hitting across the line costs timing.
- **No touch:** the ball is left alone. That is out if it would hit the stumps.

**Timing is measured on the batter's own phone** against its own animation of the ball (`dt` in ms, early is negative). So the network delay between phones does not matter. The server turns `dt`, the shot and the direction into what happens. After each ball the banner shows the timing ("Perfect timing · +17 ms").

**Results.**
- 0, 1, 2, 3, 4 or 6 runs.
- Out bowled, lbw, caught, or caught behind.
- There are no wides, no-balls or running between the wickets. The batter faces every ball.
- Each side's batters take turns as wickets fall: with fewer players than wickets, people bat again. Bowlers change every over.
- The second side chases the target, and the match can be tied.

## Settings (host, in the waiting room)

| Setting | Default | Choices |
|---|---|---|
| Overs a side | 2 | 1, 2, 5 |
| Wickets | 3 | 1, 2, 3, 5 |
| Time per turn (to bowl) | 15 s | Off, 10 to 60 s. Runs out: a random ball is bowled for them |
| Computer players | Normal | Easy, Normal (🤖 Add computer player, up to 8 in the room) |
| Emoji reactions / Private room | off | as in the other games |

Sides are made when the match starts, alternating down the list of players (1 v 1, 2 v 1, 2 v 2 …). A side of one is named after the player; bigger sides are "Team Name". A coin toss decides who bats first. Joining mid-match means watching until the next match.

**Vs computer:** you against 1 computer, or you and a computer partner against 2. Overs, wickets, Easy/Normal. No bowling timer.

## The 3D view (`public/cricket3d.js`)

- **three.js r187**, MIT licence. Only the parts used are bundled into `public/vendor/three.js`: 556 KB, 138 KB gzipped. It is downloaded the first time someone opens Cricket and kept by the offline helper after that. There is still no build step for the site. `tools/build-three.sh` rebuilds the file if `cricket3d.js` starts using another part of three.js.
- **The stadium:** an evening sky with stars, striped outfield with a pool of floodlight in the middle, worn pitch with crease markings, the rope, LED boards with our own names (KADE ONDU, GO ARENA, ೧ ONDU ೧, CRICKET), and tiered stands with a crowd in team-colour sections, aisles and a walkway. The crowd twinkles, and twinkles harder on a boundary. A ring of roof lights and four floodlight towers with glowing lamps complete it. Everything is drawn in the browser; no image files.
- **Players:** a batter (pads, gloves, helmet with grille, bat) and a bowler, in the two sides' colours. Your side is always orange. They are simple smooth figures (our own; no likeness of anyone). The bowler runs in, bowls over the top and follows through. The batter's swing starts the instant the finger touches.
- **No fielders**, at the owner's request. A catch is shown by the ball being stopped in the air plus the banner.
- **Cameras** glide between views:
  - `bowl`: behind the bowler's arm while aiming.
  - `bat`: behind the batter.
  - `tv`: a telephoto broadcast view from behind the bowler, used by everyone else during a delivery.
  - Chase camera: for boundaries and big hits it rides behind the ball, then lifts out over the ground at the rope and sweeps slowly round.
  - Stumps close-up: side-on, in slow motion, with the bails flying.
  - `orbit`: a slow orbit of the whole ground at innings breaks and at the end.
- **Sixes:** fireworks above the stand the ball lands in.
- **Smooth on phones:** the ball and the bowler run on the clock, not on frames, so a slow phone keeps the same timing. Phones with 4 or fewer cores, or 3 GB of memory or less, start with fewer pixels, no shadows and no anti-aliasing. Any phone averaging under about 38 frames a second after the first couple of seconds drops pixels and shadows. Drawing stops when the app is in the background.

## Files

| File | What |
|---|---|
| `public/shared/cricket.js` | Rules: deliveries, shots, scoring, sides, overs, computer players. The same file runs on the server, in vs computer and in the tests |
| `public/cricket3d.js` | The stadium, players, ball, cameras (three.js) |
| `public/cricket.js` | The screen: waiting room, controls, touch, scoreboard, banners, scorecard, vs computer |
| `public/vendor/three.js`, `three.LICENSE` | three.js (subset) and its licence |
| `tools/build-three.sh` | Rebuilds the three.js subset |
| `tests/cricketsim.mjs` | Rules: delivery ranges, timing → runs (a perfect loft is a six, a perfect drive a four, a mistimed loft gets caught, leaving a straight full ball is out), 180 matches of every size and setting with leavers and timeouts |
| `tests/ui_cricket.py` | Browser: tab, vs computer start to end, aiming and bowling, batting by timing, a room with two phones showing the same score, scorecard, fit at five sizes. Runs WebGL in software (SwiftShader) |

## Where things came from

- **HardHit** by Parth Kaushal (https://github.com/p8kaushal/HardHit, MIT licence). Adapted from it:
  - the timing window (150 ms base, wider for safe shots, narrower for hard lengths);
  - the kinds of ball (fast, medium, slow, off spin, leg spin);
  - swing before the bounce and turn after it;
  - the line/length layout;
  - the carry-to-runs scale.

  Its 3D engine (Babylon.js) and its screens were not used: too heavy for the arena, and it needs a build step.
- **Looked at and not used:** Pixel Cricket (MIT; solo only, with no bowling choices) and cricket07-desktop (a launcher for EA's commercial Cricket 07, against the original-only rule). The rest of the 33 repos in GitHub's `cricket-game` topic were other languages, scoreboards, or had no licence.

## Not checked yet

- **Real phones.** Everything was tested in desktop Chromium with software WebGL at phone sizes. The owner should try it on the Android phone and an iPhone:
  - Is it smooth?
  - Does the batting timing feel fair?
  - Is the 3D download quick enough on mobile data?
- **Difficulty.** The timing windows (±110 to ±240 ms depending on shot and ball) and the computer players' skill are first guesses.
- **Sounds:** none yet (bat on ball, crowd).

## Ideas not built

Fielders (the owner was not keen), a non-striker and running between the wickets, wides and no-balls, a free hit, bat and crowd sounds, choosing your side's colour, a bike racer in the Road Rash style (original name and look).
