# Geechu (draw and guess)

"Geechu" (ಗೀಚು) is Kannada for *scribble*. One player draws a word on their phone; everyone else races to guess it. The owner asked for "skribbl or something similar" (1 Dec 2026). It is our own game: our own name, words, look and scoring. Don't use the skribbl name or copy its screens.

## The owner's choices
- **Guessing:** type the word (not picking from choices).
- **Words:** everyday English, Indian flavour, the host's own words, and Kannada and Hindi words. Kannada and Hindi rooms guess by **picking 1 of 4 words**, because typing those scripts on a phone is slow. The owner was told this when choosing.
- **Name:** Geechu.
- **Scope:** the full game in one go.

## How a game runs
- 2 to 8 players, no computer players. The host sets **rounds** (2 to 5, default 3), **time to draw** (40 to 120 s, default 80) and the **words**.
- In a round everyone draws once. The drawer is offered **three words** and has 15 s to pick (then one is picked for them).
- **Typed rooms:** guessers see a blank per letter and the letter count. Letters appear as hints part-way through (none for words of 3 letters or fewer, up to three for long words). A guess that is one letter out (two for long words) is marked "so close" for that player only. Case, spaces and hyphens don't matter.
- **Pick rooms (Kannada, Hindi):** four words, one pick each per turn. The drawer sees the English meaning; everyone sees it when the turn ends.
- **Points:** a right guess scores 50 to 150, more the sooner it comes. The drawer scores the average of what the guessers scored (people who did not get it count as 0), so a clear, quick drawing pays.
- The turn ends when everyone has guessed (or picked), when time runs out, or when the drawer leaves. The word and the turn's points show for 6 s, then the next drawer.
- Someone who joins during a turn watches it and is seated when the next turn starts. Under 2 players, the game ends.
- The word being drawn cannot be typed into the room chat (`chatBlocked`). Voice notes are not checked.
- The host's own words stay on the server and on the host's phone; other players only see how many there are. The host knows the list, so the host has an edge when guessing in such a room.

## The drawing
- The paper is a 1000 × 750 sheet (4:3). A stroke is `{ id, c, w, p }`: colour number, width number, points as whole numbers.
- The drawer's phone sends new points about 20 times a second as `{ t: 'ink', k: 's', n: turn number, id, c, w, p }`. `k: 'u'` is undo, `k: 'c'` is clear, `k: 'b'` is a batch of strokes.
- **Relayed, never stored** (rule 5 in `AGENTS.md`): `relayInk` in `src/worker.js` checks the sender is the drawer of the turn that is on, tidies the numbers and passes the message on. Nothing about the picture is kept in the room.
- Because nothing is stored, a phone that arrives or reconnects mid-turn sends `k: 'ask'`; the server passes that to the drawer's phone, which sends the picture so far to that phone only. If the drawer reloads the page their sheet is blank, and everyone's sheet is cleared to match.
- Pens: eight colours, three sizes, eraser, undo, clear. Limits: 500 strokes, 6000 characters a message.

## Words
- In `public/shared/geechu.js`: about 230 everyday English words, about 80 Indian-flavour words, 60 Hindi and 63 Kannada words with English meanings.
- These lists were **written for this game by the builder**, not taken from the school textbooks that the Vyanjan tab uses. Nobody who reads Kannada or Hindi has checked them yet.
- Host's own list: 5 to 150 words or short phrases, one a line. Words in another script work but show no letter blanks.

## Screen
- `public/geechu.js` (`window.KOGeechu`), markup `#geechu` in `index.html`, styles at the end of `style.css` (`.gc-…`).
- The home title gets a small original orange hand-drawn scribble immediately after **Geechu**, only while the Geechu tab is selected.
- Fits the phone with no scrolling; the paper keeps 4:3 and shrinks to the room there is.
- **Keyboard:** while the guess box is in use and the keyboard is up, the screen shrinks to the space the keyboard leaves (class `gc-kb`): word, paper and guess box only. Tested only with a pretend keyboard height in Chromium; real Android and iPhone keyboards have not been tried.

## Tests
- `node tests/geechusim.mjs`: 168 whole games across all word packs, 2 to 8 players, with leavers and late joiners; checks the word never reaches a player who has not guessed it.
- `python3 tests/ui_geechu.py`: the screens, drawing reaching other phones, late joiner, guesses, a Kannada room, the end, keyboard layout, fit at five sizes. Stand-in shortcut: `/__test/geechu?room=CODE[&ms=…]`.

## Not done
- No "End game" button for the host (the rules accept `stop`; there is no button).
- No fill bucket, no word-difficulty levels, no votes to skip a drawer.
- Not tried on real phones.
