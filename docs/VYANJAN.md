# Vyanjan: Hindi and Kannada consonants

A learning tab for children (it started as an idea for a Hindi teacher's students). The child picks a language
(हिन्दी or ಕನ್ನಡ) and a row of letters (or all of them), then plays on their own, or a teacher runs a class room.

Files: `public/shared/vyanjan.js` (letters, picture words, question maker, class-room rules; used by the room server
and the phone) and `public/vyanjan.js` (the screens, `window.KOVyanjan`).

## The letters
- **Hindi:** 33 consonants in 7 rows (क-वर्ग … श ष स ह) plus the row क्ष त्र ज्ञ: 36 letters.
- **Kannada:** 34 consonants in 7 rows (ಕ ವರ್ಗ … ಶ ಷ ಸ ಹ ಳ).
- Each letter has its sound in English letters (`r`: ka, kha, ṭa…) and, when there is a common word that starts with
  the plain letter, a picture word (`w`, `wr`, `e` emoji, `m` meaning). Letters with no such word (ङ ञ ण ठ ष, ಙ ಞ ಣ ಝ
  ಠ ಥ ಷ ಳ, and the conjuncts) are asked by sound only.
- **To change a word or a sound, edit `LANGS` at the top of `shared/vyanjan.js`.** `tests/vyanjansim.mjs` checks that every
  word starts with its plain letter and that no picture is used twice in a language. The word list was written by Claude
  and should be checked by a teacher.

## Practice (on the phone, no server)
| Activity | What happens | Stars |
|---|---|---|
| Hear & pick | The phone says a letter; tap it from four. A wrong tap says which letter it was and the child tries again | right first time out of 10: 90% ★★★, 70% ★★, 40% ★ |
| Picture match | An emoji and its meaning in English (🔊 says the word); tap the first letter | same |
| Trace | Trace the faint letter with a finger; **Check** | 5 letters, same scale |
| Memory pairs | 12 cards: a letter and its picture make a pair (row topped up from others when short) | turns ≤ pairs+2 ★★★, ≤ 2×pairs ★★ |

Wrong options come from the same row first (look-alike sounds are the useful practice). Stars are kept per
language + row + activity in `localStorage` (`ko-vy-stars`); language and row in `ko-vy-lang`, `ko-vy-set`.

**Trace check:** the letter is shown with a dotted centre line to trace along. The letter and the child's line are
drawn on a 96 × 96 copy and both are thinned to centre lines. It passes when 75% of the letter's centre line has the
child's line within 3.5 pixels, 70% of the child's line runs that close to the letter's centre line, 85% of the ink is
on the letter, and every part of the letter (3 × 3 grid) is at least half traced. After a miss, the parts not traced
show in red. After two misses a **Skip** button appears. `tests/fixtures/trace_kha_real.json` is a real trace from the
owner's phone that the first version (filled-area overlap) wrongly passed; `ui_vyanjan.py` checks it now fails. It
checks that the child followed the letter shown; it is not handwriting recognition, and stroke order is not checked.

**Sounds:** the phone's own text-to-speech (`speechSynthesis`, free). Many Android phones have no Kannada voice: then the
tab says so, the 🔊 buttons are hidden and the sound is written instead ("ka"). Nothing is recorded or sent.

## Class room (room server, game id `vyanjan`)
- Host settings: language, letters (a row or all), questions (sounds and pictures / sounds / pictures), 5/10/15/20
  questions, 10/15/20/30 s each, private, reactions. No computer players, no turn timer, up to 60 players.
- Everyone gets the same question. When all players have answered, or the time is up, the answer shows for 3.5 s, then
  the next question. Right answer: 100 points + up to 50 for speed. Host buttons: **Show answer / Next ›**, **End quiz**,
  **Play again**. People who join mid-quiz wait and join the next one.
- The server drives the clock with `room.deadline` (`timeoutMove` closes a question or moves on), like a turn timer.
- Messages: `answer {q, o}` (question number, option 0–3), host `next`, `stop`, `start`, `settings`.
- In a sound question the letter to say is sent while it is open (`question.say`), so a determined reader of the
  network traffic could see it. Fine for a classroom game.
