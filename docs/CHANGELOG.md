# Changelog

## 2026-11-10
- First version, "Ondu!": Cloudflare Worker + GameRoom Durable Object, multiplayer rooms by code, no player limit (a deck per 10 players), reconnects, scoring, host controls. Tested with a local Cloudflare stand-in and simulated games.
- Repo created and Cloudflare connected (Worker name `kadeondu`). Renamed to **Kade Ondu**; the call button stays **Ondu!**.
- Live **Open rooms** list (Lobby Durable Object, migration v2). Mid-round joiners **watch** and are dealt in next round.
- **Online now** and **invites** (pop-up with Join / Not now).
- Connection dot (green/amber/red). Fixed Cloudflare Git builds (reconnected the repo).
- **Computer players**: Play vs computer (solo, in the browser) and Add computer player (rooms), Easy/Normal. Engine moved to `public/shared/game.js`.
- **Round table** (seats in a circle), card flight animations, plainer cards with a new font.
- **Turn timer** (default 15 s) with a simple auto-move when time runs out.
- **Wild +4 effect** with Mani's photo. Then: +4 lands first and bots wait; centred on screen; spoken laugh replaced by an evil-laugh sound file (owner-supplied).
- New look: textured original cards (kolam star, thick italic numbers), richer background, wooden-rim table.
- workers.dev subdomain changed to `goarena`.
- Share panel (share to apps / WhatsApp / copy link), line icons, credits "Created by Vinay Ramakrishnan".
- Fixes: colour picker colours; everyone can close the round-over pop-up (plus Scores, and Next round in the bar).
- **Voice notes** (hold to talk, relayed, never stored), then iPhone fixes (sound unlock, MP4/AAC, kept-open mic, touch-hold, audio session), the temporary **voice test page**, the **Turn on voice notes** button and blocked-mic help.
- **Installable app** (manifest, icons, offline helper, Install button, iPhone steps).
- New **landing flow** (name first, Join a game first, one-tap join from links).
- Wild +4 animation became a room setting, **off by default**.
- Game screen **fits the phone** (no scrolling, seats inside the table area).
- **Thumb-friendly controls** (based on research), **left-handed mode**, **private rooms**. Then Draw made smaller twice and the mic moved to the far right.

## 2026-11-11
- **Sticker reactions** (owner's six stickers, cleaned and compressed): room setting, off by default. They float up the side of the screen with a trail, later spaced into lanes with more bubbles lasting about 3 s.

## 2026-11-12
- Tests moved into the repo (`tests/`), and full documentation written (`docs/`, `AGENTS.md`).

## 2026-11-14
- **Round time limit**: new setting **End round after** (Off / 3 min / 5 min, off by default) for rooms and Play vs computer. When time runs out, the lowest card points in hand wins and scores as a normal win. Countdown under the discard pile.
- Round clock made a bold dark pill (it was faint grey text that got lost on the coloured table).
- **Join stats** for the owner: name, approximate city and time of each room join, kept 90 days, shown on the password-protected `/stats.html`. Home screen notice added. Needs the `STATS_KEY` secret.
- Round time limit now **defaults to 3 min** and offers 7 and 10 min as well.

## 2026-11-22 (later)
- **Ludo** is a real game on its tab: 2 to 4 players in a room (others watch), classic rules with five house-rule switches for the host, playing on for 2nd and 3rd place, computer players, play vs computer, turn timer, inactive-player removal, room chat, voice notes and emoji reactions. See [LUDO.md](LUDO.md).
- Each tab's home lists its own game's rooms; invites say which game. Rooms now carry which game they play.

## 2026-11-22
- **Game tabs on the home screen:** Kade Ondu, **Ludo** and **Ondu Ruthless** (a tougher version of this game). The two new games are not built yet: tapping either tab shows a **"Brewing…"** notice with a steaming coffee cup and a button back to Kade Ondu. Tabs and their names are set in `games` in `public/config.js`.

## 2026-11-16
- **Wild +4 photo effect switched off** and its setting hidden (owner's request). **Reactions are now ordinary emoji** (👍 😂 😮 😢 😡 😈 👏 🔥) instead of the photo stickers. The photo and laugh files are no longer downloaded or kept for offline use.

## 2026-11-15
- Fix: the round clock and the turn clock jumped back up whenever the screen was redrawn without new data (rotating the phone, closing a pop-up). They now count from when the data arrived.
- **Invites ring** (tone + buzz every 3 s, up to 30 s) until answered; the inviter is told when there is no answer.

## 2026-11-14 (later)
- **Inactive players:** after the timer has played 5 turns in a row for someone, any other player can remove them with the ✕ on their cards (asks to confirm).
- **Table redesign:** opponents shown as fans of face-down cards with the name underneath (no circles, no seat for yourself), scores under names once anyone has points, new card back (Kannada ೧ on an orange disc).
- **Buttons:** top row Catch! · Ondu! · Draw in three equal sizes; **Catch!** now has a fixed place and lights up red instead of popping up on a seat. Small buttons, your card count and the mic are on a second row.
- **Room chat:** pull-out drawer at the edge with a dot for new messages; players and watchers; last 200 messages kept with the room and wiped when it empties. Not in Play vs computer.
- **Table colour** follows the colour being played (red, yellow, green or blue) with a short fade, instead of always green.
- **Poker School** tab: Texas Hold'em at three levels the learner picks. 18 lessons with quizzes, 7 drills, practice vs computer with a coach and hand review, and practice tables with friends (2 to 6 seats, same reactions, voice notes, chat, watchers). Play chips only. New engine `public/shared/poker.js`; see [POKER.md](POKER.md). Game tab labels may now take two lines so four tabs fit a narrow phone. Service worker cache v8.
- **Phone Back button** no longer closes the app from inside it. Back closes an open pop-up or the chat, returns from a lesson or drill to Poker School, and in a room or game asks before leaving (and stays if the answer is no). From the plain home screen it closes the app as before. Why: the app is one page, so the phone had no earlier step to go back to. `app.js` now keeps one history entry while anything is open (see "The phone's Back button" there). Test: `tests/ui_back.py`. Cache v9.
- **Carrom** tab: 2 or 4 players or vs computer, classic or points rules (host chooses, classic by default), pull-back aiming, shots replayed on every phone from the server's result. New engine with physics `public/shared/carrom.js`, screen `public/carrom.js`; see [CARROM.md](CARROM.md). Cache v10.
- **Poker School: your plan and AI coach.** A "Next for you" suggestion, revision quiz from wrong answers, table habits counted against the coach's advice, coach warnings on the learner's usual slip, a level-up nudge, and an optional note written by Cloudflare Workers AI (free allowance, `ai` binding added to `wrangler.jsonc`, new route `/api/poker-coach`). See [POKER.md](POKER.md). Cache v11.
- **Poker: the coach stops a mistake.** A mistaken move is held with a "Hold on" pop-up (what you chose, what the coach would do, why) and can be taken back or played anyway. Setting in the vs computer set-up, on for clear mistakes by default. See [POKER.md](POKER.md). Cache v12.
- **Poker: time to think and questions to the AI coach.** Vs computer the next hand waits for the learner; friends' tables pause longer (15 s / 8 s) and the last hand stays reviewable. The hand review has an "Ask the AI coach" box that answers about this table session only (`/api/poker-ask`). Cache v13.
- **Ondu Ruthless** is live on its tab (was "Brewing"): must-play, draw until a card fits, stacking draw cards up to +10, seven swaps and zero passes hands, Skip All, Dump, Roulette, and out at 25 cards. A mode of `shared/game.js`; see [RUTHLESS.md](RUTHLESS.md). Cache v14.
- **Fix: coming back to a room gave a second seat ("Vinay 2", "Vinay 3").** Cause: pressing Leave (or the phone's Back button, which asks to leave) while the connection was down sent nothing to the room and wiped the phone's saved seat, so the old seat stayed behind and the next join was a new player. The Back button change of 22 Nov made this path much more common. Two changes: (1) Leave now reconnects, tells the room, then goes home; (2) each browser has a private seat key (`cardgame-seat`, sent with every join, stored on the player as `seatKey`, never sent to anyone), and the room gives the same browser its own seat back. Tests: `tests/ui_rejoin.py`, `tests/seatsim.mjs`. Cache v15.
- **Carrom: see the other player aim.** Their striker position, aim line and power show live on the other phones (relayed, never stored), and every shot that is not yours opens with a half-second look at its aim. Cache v16.
- **Carrom and Ludo: three real players can start.** A computer player takes the fourth seat when the host starts (Carrom: any three; Ludo: three real players). Cache v17.
- **No watching computers finish.** Ondu Ruthless: when every real player is knocked out, the round ends at once (lowest points in hand wins). Ludo: when every real player has finished, the game ends and the computer players are placed as they stand. Cache v18.
- **Carrom board sounds** with a switch beside the striker slider: coin, striker, cushion and pocket sounds made with Web Audio, off by default. Cache v19.
- **Carrom sounds remade** after the owner said they sounded like bamboo pipes: noise-based wooden clacks instead of ringing tones, less echo. Cache v20.
- **Carrom looks:** coins, striker and pockets drawn with depth (lit rim, shaded top, turned grooves, soft shadow; light from the top left). The frame's corners carry a brass inlay line and the Kade Ondu four-colour star. Cache v21.
- **Carrom board about 20% smoother** at the owner's request: `FRICTION` 52 to 42 in `shared/carrom.js`, so coins and the striker slide about a quarter further at the same pull. Cache v22.
- **Carrom board 10% smoother again**, which the owner said settles it: `FRICTION` 42 to 37 (about 30% below the first value of 52). Cache v23.

## 2026-12-01
- **Vyanjan** tab: Hindi and Kannada consonants for children. Practice on the phone (Hear & pick, Picture match, Trace, Memory pairs) with stars per row, the phone's own voice with a written fallback when there is no Kannada/Hindi voice, and a **class room** where everyone answers the same questions (game id `vyanjan`). See `docs/VYANJAN.md`.
- Six game tabs now sit in two rows of three on the home screen so every name fits.
- **Trace check fixed** (owner's screenshot: a rough ख was marked right). It now compares the child's line with the letter's centre line instead of filled area, shows a dotted line to trace along, and shows missed parts in red.
- **Links that open on a tab:** `?tab=vyanjan` (or `ludo`, `carrom`, `poker`, `ruthless`) opens the home screen on that game. A room link (`?room=`) still takes priority.
- **Vyanjan Classes 1–3:** Class 1 consonants, Class 2 vowel signs (मात्राएँ / ಕಾಗುಣಿತ), Class 3 joined letters (संयुक्ताक्षर / ಒತ್ತಕ್ಷರ), in every practice activity and the class room. Class 3 picture questions show the word with a gap. Fixed: the chat tab sat on top of the question count for students in a Vyanjan class room.
- **Vyanjan course and vowels:** each class is now a course: its rows as lessons in teaching order, four steps a lesson (Hear & pick, Picture match, Trace, Memory pairs), with a course card on the home, **Next: …** on the end screen and a ✓ on finished rows. Class 1 gained the vowels (स्वर / ಸ್ವರ), taught first, and is now called वर्णमाला / ವರ್ಣಮಾಲೆ (Letters). Classes 4 and 5 wait for the textbooks. See `docs/VYANJAN.md`.
- **Vyanjan from the textbooks:** Kannada Class 1 is now the 11 letter lessons of the Karnataka second-language book in its order (ರ ಗ ಸ ದ ಅ first), with the book's picture words and practice words; every word uses only letters taught so far and wrong options are letters taught so far. Hindi Class 1 has the Karnataka Class 1 Hindi book's words for each letter, gains श्र, and Class 3 gains 12 joined letters from that book. New activity **Fill the gap** (Class 1): a word with one letter missing, also a class-room question type and a step in the course. Picture words with the letter inside are shown with a gap. The syllabus data is in `docs/syllabus/`.
- **Vyanjan Hindi from the third-language book:** Hindi now follows Karnataka's Class 6 Hindi third-language book where it has been read: Class 1 picture words (इंजन, ईंट, उल्लू, झंडा, थाली, धन, हथौड़ा, विज्ञान …), Class 2's 56 vowel-sign picture words (कान, किताब, चील, गुलाब, दूध, केला, मोर, घंटा …), and in Class 3 a row of joined letters from its lesson 6 and a new row for the forms of र (सूर्य, सर्प, वज्र, ट्रक). See `docs/syllabus/hindi-third-language.md`.
- **Vyanjan Class 4: words.** A fourth class after the three there were: words to read, a row per vowel sign, from the textbooks' own lists (Hindi 190 words from the Class 6 third-language book, Kannada 77 from the Class 2 second-language book). Hear & pick and Picture match choose between whole words, Fill the gap leaves out the syllable with the row's sign (__ताब: कि, की, के, क), Memory pairs a word with its picture; no Trace. Also in the class room. Words are written in English letters when the phone has no voice.
- **Vyanjan Class 5: numbers (Hindi).** The number words 1 to 50 as the Class 6 third-language book spells them, ten to a row. Hear & pick, Picture match (the number, in both kinds of digits, is the picture: 7 · ७) and Memory pairs, and in the class room. Kannada has 1 to 10, from the counting poem ಊಟದ ಆಟ in the Class 1 first-language book; the Kannada books read so far go no further.
- **Vyanjan: Kannada numbers to 50, Kannada joined letters from the book, Hindi Class 6 (sentences).** Kannada Class 5 now has 11-50 (standard Kannada, not from a textbook: marked in the code and docs). Kannada Class 3 follows the three ಒತ್ತಕ್ಷರ lessons of the Class 3 second-language book. New Hindi Class 6, वाक्य: 65 sentences with a word left out, ten rows after lessons 8-17 of the Class 6 third-language book (pronouns, possessives, का/की/के, verb endings); the sentences are our own. Cache `kade-ondu-v31`.
- **Students' link for Vyanjan: `/vyanjan`.** Opens the page with only the Vyanjan game (no tabs, its own name, no invites to other games); room and share links made there keep it. The main page is unchanged. The local stand-in now passes unknown paths to the Worker, as Cloudflare does. Cache `kade-ondu-v32`.
- **A second Worker for students: `vyanjan`.** `vyanjan/wrangler.jsonc` builds the same code as a Worker named `vyanjan`; on an address that starts with `vyanjan.` the page shows only Vyanjan and installs as "Vyanjan" (`vyanjan.webmanifest`). The owner creates it once in the dashboard (docs/DEPLOYMENT.md). Cache `kade-ondu-v33`.
- **Geechu, a draw-and-guess tab** (the owner asked for "skribbl or something similar"): 2 to 8 players take turns to draw one of three words while the others type guesses; letter blanks and hints, points for speed, eight colours, three pen sizes, eraser, undo and clear. Word packs: everyday English, Indian flavour, the host's own list, and Kannada and Hindi (those pick 1 of 4). The drawing is passed between phones and never stored. See [GEECHU.md](GEECHU.md). Cache v34.
- **Vyanjan on a computer screen.** From 900 px wide the Vyanjan home is two columns and the practice screens are wider (memory four across, a bigger trace pad). Phones unchanged. Cache `kade-ondu-v35`.
- **Vyanjan: French, the third language.** Six classes: alphabet, accents, letter groups, words by topic, numbers 1-50, sentences. Standard beginner content, not from a textbook (marked in the code and docs). Cache `kade-ondu-v36`.
- **Vyanjan French follows the child's book.** "Nouvel Apprenons le français 0" (Grade 2): word topics and sentence rows now come in the order of its contents page (greetings, school bag, family, fruits and vegetables, colours, days, months; pronouns, introductions, être, avoir, articles, -er verbs, aller). Words and sentences are still ours. Cache `kade-ondu-v37`.
- **Geechu home title:** added a small original orange scribble after the name, only on the Geechu tab. Cache `kade-ondu-v38`.

## 2026-12-05
- **Stats page: games, rooms and when people play.** Each join now also records the game (Kade Ondu, Ondu Ruthless, Ludo, Carrom, Poker School, Geechu, Vyanjan) and the room code; joins logged before this show "Not recorded". `/stats.html` adds: rooms, new names and games played tiles; a joins-per-day bar chart (per hour for Today; tap a bar for its numbers); by game (joins, names, rooms, and which games had no rooms); busiest times (weekday × hour grid); regulars (most different days, joins, rooms started, last seen), who plays what (each name's joins per game) and new names; by room (code, game, who started it, people, when). Recent joins show the game, Started/Joined and the room code. City and recent-join tables narrowed to fit a 320 px phone. Nothing new is stored about players beyond the game and room code. Test: `tests/ui_stats_page.py`. Cache `kade-ondu-v39`.
- **Cricket** tab, in a 3D stadium under floodlights (three.js, bundled as `public/vendor/three.js`, loaded only when Cricket is opened). Bowl by tapping the pitch where the ball should land and picking fast, medium, slow, off spin or leg spin; bat by touching as the ball arrives (tap drives, swipe up lofts, swipe down blocks, left/right aims), with the timing measured on the batter's own phone. Rooms of 2 to 8 in two sides with computer players, or vs computer (1 v 1 or with a computer partner). The host picks 1, 2 or 5 overs and 1 to 5 wickets. No fielders (the owner's choice); chase and wide cameras for big hits, a slow-motion stumps close-up when bowled, fireworks for a six. Rules adapted from HardHit (MIT). See [CRICKET.md](CRICKET.md). Cache `kade-ondu-v40`.
- **Stats page demo:** `/stats.html?demo` opens the page with made-up players and joins and no password, to try the layout on a phone. It never calls the server, so no real data is shown. Cache `kade-ondu-v41`.
