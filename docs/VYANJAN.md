# Vyanjan: Hindi and Kannada consonants

A learning tab for children (it started as an idea for a Hindi teacher's students). The child picks a language
(हिन्दी or ಕನ್ನಡ) and a row of letters (or all of them), then plays on their own, or a teacher runs a class room.

Files: `public/shared/vyanjan.js` (letters, picture words, question maker, class-room rules; used by the room server
and the phone) and `public/vyanjan.js` (the screens, `window.KOVyanjan`).

## The letters
- **Hindi:** 33 consonants in 7 rows (क-वर्ग … श ष स ह) plus the row क्ष त्र ज्ञ: 36 letters.
- **Kannada:** 34 consonants in 7 rows (ಕ ವರ್ಗ … ಶ ಷ ಸ ಹ ಳ).
- **Vowels** (`VOWELS` in `shared/vyanjan.js`): Hindi 13 (अ to औ, अं, अः) and Kannada 15 (ಅ to ಔ, ಅಂ, ಅಃ), two rows each. They are
  part of Class 1. Their rows come **after** the consonant rows (so row numbers and saved stars from before did not move), but
  the course teaches them first. ऋ / ಋ and अः / ಅಃ have no picture word.
- Each letter has its sound in English letters (`r`: ka, kha, ṭa…) and, when there is a common word that starts with
  the plain letter, a picture word (`w`, `wr`, `e` emoji, `m` meaning). Letters with no such word (ङ ञ ण ठ ष, ಙ ಞ ಣ ಝ
  ಠ ಥ ಷ ಳ, and the conjuncts) are asked by sound only.
- **To change a word or a sound, edit `LANGS` at the top of `shared/vyanjan.js`.** `tests/vyanjansim.mjs` checks that every
  word starts with its plain letter and that no picture is used twice in a language. The word list was written by Claude
  and should be checked by a teacher.

## Classes
The tab has three classes, chosen with the **Class** buttons above the letter rows (and in the class-room settings):

| Class | Hindi | Kannada | Rows | Picture question |
|---|---|---|---|---|
| 1 | वर्णमाला: 13 vowels + 36 consonants | ವರ್ಣಮಾಲೆ: 15 vowels + 34 consonants | the vargas above, then two vowel rows | the word starts with the letter |
| 2 | मात्राएँ: 12 signs × 21 consonants (ृ on 9) | ಕಾಗುಣಿತ: 14 signs × 20 consonants (ೃ on 9) | one row per sign (का कि की …) | the word starts with the syllable; the wrong options are the same consonant with other signs |
| 3 | संयुक्ताक्षर: 15 (doubled, then mixed) | ಒತ್ತಕ್ಷರ: 18 (same-letter, then other-letter) | two rows | the word is shown with a gap (प__, ಬೆ__): which joined letter fills it |

Why: NCERT's Class 1 Hindi book (Sarangi) teaches all the consonants क to ज्ञ in Class 1, so the consonants alone would all be Class 1.
The owner chose to grow the tab by class instead. **The split is our reading of the usual teaching order, not taken from
the NCERT or Karnataka textbooks** (the owner's share.google links to them could not be opened): a teacher should check it.
Class 2 and 3 words are in `SIGN_WORDS` and `JOINED` in `shared/vyanjan.js`. Stars are kept per class (`lang:c2:set:act`;
Class 1 keeps the older `lang:set:act` keys), and the chosen class in `ko-vy-cls`.

## Course (per class and language)
The home shows a **course card** under the Class buttons: the rows of the class as lessons in teaching order
(`lessonOrder`: in Class 1 the vowels first, then the consonant rows; Classes 2 and 3 in row order). Each lesson is four
steps, the four practice activities in order (Hear & pick, Picture match, Trace, Memory pairs). A step is done once it has
a star, a lesson when all four are. The card's button starts the next step; the end screen of a round started from the
card offers **Next: …** (or **Lesson n ›**). Finished rows get a ✓ on their chip. Nothing is locked: any row and activity
can still be picked by hand. Progress is worked out from the saved stars (`courseOf` in `shared/vyanjan.js`), so stars
earned before the course existed count. Courses: Hindi 10 / 12 / 2 lessons, Kannada 9 / 14 / 2.

**Classes 4 and 5 are not built.** They wait for the school's textbooks (the owner is finding them, Dec 2026): from Class 3
on NCERT's Veena books are stories and poems, and the letter work per chapter is not available online. It is also open
whether the school uses Sarangi/Veena at all (Hindi may be a second or third language there), and which Kannada book.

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
- Host settings: language, class (1–3), letters (a row or all), questions (sounds and pictures / sounds / pictures), 5/10/15/20
  questions, 10/15/20/30 s each, private, reactions. No computer players, no turn timer, up to 60 players.
- Everyone gets the same question. When all players have answered, or the time is up, the answer shows for 3.5 s, then
  the next question. Right answer: 100 points + up to 50 for speed. Host buttons: **Show answer / Next ›**, **End quiz**,
  **Play again**. People who join mid-quiz wait and join the next one.
- The server drives the clock with `room.deadline` (`timeoutMove` closes a question or moves on), like a turn timer.
- Messages: `answer {q, o}` (question number, option 0–3), host `next`, `stop`, `start`, `settings`.
- In a sound question the letter to say is sent while it is open (`question.say`), so a determined reader of the
  network traffic could see it. Fine for a classroom game.
