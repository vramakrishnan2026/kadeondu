# Vyanjan: Hindi and Kannada consonants

A learning tab for children (it started as an idea for a Hindi teacher's students). The child picks a language
(हिन्दी or ಕನ್ನಡ) and a row of letters (or all of them), then plays on their own, or a teacher runs a class room.

Files: `public/shared/vyanjan.js` (letters, picture words, question maker, class-room rules; used by the room server
and the phone) and `public/vyanjan.js` (the screens, `window.KOVyanjan`).

## The letters
Since Dec 2026 the letters, their order and the words come from the school textbooks where those have been read. The
data from the books is written out in `docs/syllabus/` (start with its README).

- **Hindi (Class 1):** 13 vowels in 2 rows, 33 consonants in 7 rows (क-वर्ग … श ष स ह) and the row क्ष त्र ज्ञ श्र: 50 letters, in
  the usual order, which is also the order of Karnataka's Hindi books. Each letter's picture word (`w`) and its other
  words (`x`) are from the Class 6 **third-language** book first (the teacher this tab was made for teaches Hindi as a
  third language), then the Class 1 first-language book. Class 2's picture words are from the third-language book's
  lesson on vowel signs, and two of Class 3's rows from its lessons on joined letters and on the forms of र (रेफ, पदेन). The vowel rows come **after** the consonant rows in the data (so
  row numbers and saved stars from before did not move), but the course teaches them first.
- **Kannada (Class 1):** the 11 letter lessons of the Karnataka second-language book (ಕಲಿ ಕನ್ನಡ, where they are Class 2), in
  the book's order: ರ ಗ ಸ ದ ಅ, ಜ ಉ ಮ ಬ ನ, ಪ ಯ ವ ಟ ಚ, … 4-5 mixed vowels and consonants a lesson, 49 letters in all. Each
  row also holds the lesson's practice words. **Every word uses only letters taught so far** (no vowel signs, no joined
  letters), and the new letter is often inside the word (ರ**ಸ**). `tests/vyanjansim.mjs` checks this, and that every wrong
  option in a Kannada question is a letter taught by that lesson.
- Each letter has its sound in English letters (`r`) and, where the book gives a word with a usable picture, a picture
  word (`w`, `wr`, `e` emoji, `m` meaning). A few picture words are another word from the same lesson because the book's
  own has no emoji (ದಡ for ಕಡಗ, ಕದ for ಕರಗ, ಪಥ for ರಥ, ಮಠ for ಜಠರ, ठग for ठठेरा …). Letters with no word are asked by sound only.
- **To change a word or a sound, edit `LANGS` / `VOWELS` at the top of `shared/vyanjan.js`.** The meanings in English are
  ours. The books were read as page images, so a teacher should still check the lists.

## The students' link: /vyanjan
`https://kadeondu.goarena.workers.dev/vyanjan` opens the page with **only Vyanjan**: no game tabs, "Vyanjan" in the
header and browser tab, and no invites to the other games. The Worker sends `/vyanjan` to `/?only=vyanjan`; `app.js`
reads `only` (any ready game id from `config.js` works the same way). Class-room links and the share button made on
that page keep it (`?room=CODE&only=vyanjan`), so a student who joins from a teacher's link never sees the other games.
A second Worker gives students an address of their own, `https://vyanjan.goarena.workers.dev`, where the page is
always Vyanjan-only and the installed app is "Vyanjan" (see docs/DEPLOYMENT.md). The main page still has the Vyanjan tab. Limits: the address is the same site, so someone who deletes the end of the
link reaches the main page; and installing the app from the students' link installs the whole of Kade Ondu (one
`manifest.webmanifest`, `start_url` `/`). Test: `tests/ui_only.py`.

## On a computer screen
From 900 px wide (the end of `public/style.css`) the Vyanjan tab uses the width: the home is two columns (language,
class and course on the left; letters, activities and the class room on the right), the practice card is 760 px,
Memory pairs is four across and the Trace pad grows with the screen height. Phones and upright tablets are unchanged.
Only Vyanjan does this: the other games stay phone-shaped. Test: `tests/ui_vyanjan_desktop.py`.

## French (the third language)
Added 2 Dec 2026 for the owner's child (Grade 2), whose book is "Nouvel Apprenons le français 0" (New Saraswati
House). We have the book's contents page only (docs/syllabus/french-apprenons-0.md): **the topics and their order
follow the book; the words and sentences are ours**, so line them up with the lesson pages when we see them, and have
a French teacher check them. `latin: true` in `LANGS.fr` marks a language written in English letters: no
transliteration (`r` is empty for words; the English meaning is shown where the reading would be), and Classes 2
and 3 mean something else.

| Class | French | Items | Notes |
|---|---|---|---|
| 1 | Alphabet | a to z, five rows, a picture word each (avion, ballon … zèbre) | `r` is the letter's French name in English spelling (ah, bay, say …) for phones with no French voice |
| 2 | Accents | é è ê ë · à â ç · î ï ô ù û œ (`ACCENTS`) | a sound question reads out the accent's name ("e accent grave"), because è and ê sound alike (`say`) |
| 3 | Sons (letter groups) | ou oi ai eu eau · an on in ui ill · ch gn qu ph (`JOINED.fr`) | a sound question reads out the picture word (loup, chat); each word has only one of the class's groups |
| 4 | Mots | 126 words in fourteen topics. The book's, in its order: Vive la France, Salutations, Mon cartable, Famille, Fruits, Légumes, Couleurs, La semaine, Les mois. Then extras: Animaux, Nourriture, Corps, Maison, Nature | Fill the gap leaves out the word's first vowel (p__in: a, e, i or u?) |
| 5 | Nombres | 1-50, with hyphens all through (vingt-et-un, the 1990 spelling) | the picture is the number |
| 6 | Phrases | 68 sentences in eleven rows, in the book's order: je tu il elle · je m'appelle · être · adjective endings · un une des · avoir · le la les l' · -er verbs · ne … pas · aller · mon ma mes | our own sentences |

The French voice is the phone's `fr-FR` voice. The letters use the same font as Hindi's (Baloo 2 has the Latin letters).
Test: `tests/ui_vyanjan_french.py`.

## Classes
The tab has six classes (Kannada has five), chosen with the **Class** buttons above the letter rows (and in the class-room settings):

| Class | Hindi | Kannada | Rows | Picture question |
|---|---|---|---|---|
| 1 | वर्णमाला: 13 vowels + 37 consonants | ವರ್ಣಮಾಲೆ: 49 letters in the book's 11 lessons | Hindi: vargas and two vowel rows. Kannada: one row per lesson | the word starts with the letter, or (when the letter is inside the word: ರಸ for ಸ, बाण for ण) the word is shown with a gap |
| 2 | मात्राएँ: 12 signs × 21 consonants (ृ on 9) | ಕಾಗುಣಿತ: 14 signs × 20 consonants (ೃ on 9) | one row per sign (का कि की …) | the word starts with the syllable; the wrong options are the same consonant with other signs |
| 3 | संयुक्ताक्षर: 36 (doubled, mixed, 12 from the third-language book's lesson 6, 9 forms of र from its lesson 5) | ಒತ್ತಕ್ಷರ: 25: the three ಒತ್ತಕ್ಷರ lessons of the Class 3 second-language book (ಜ್ಜ ಟ್ಟ ಣ್ಣ ಬ್ಬ ವ್ವ / ಕ್ಕ ಗ್ಗ ಚ್ಚ ಡ್ಡ ದ್ದ ಪ್ಪ ಸ್ಸ ಳ್ಳ / ತ್ತ ನ್ನ ಮ್ಮ ಯ್ಯ ಲ್ಲ ರ್ರ) with words from its lists, then 6 mixed ones of our own | Hindi four rows, Kannada four | the word is shown with a gap (प__, ಬೆ__): which joined letter fills it |
| 4 | शब्द: 190 words to read, a row per vowel sign (का कि की … कं कँ), from lesson 4 of the Class 6 third-language book | ಪದಗಳು: 77 words, a row per sign (ಕಾ … ಕಂ), from the two ಗುಣಿತಾಕ್ಷರ lessons of the Class 2 second-language book | one row per sign | a picture asks **which word** it is; the options are words |
| 5 | गिनती: the number words 1-50 as the Class 6 third-language book spells them (छः, पन्द्रह, अट्ठाईस …) | ಸಂಖ್ಯೆಗಳು: 1-50. 1-10 (ಒಂದು … ಹತ್ತು) are from the counting poem ಊಟದ ಆಟ in the Class 1 first-language book. **11-50 are the standard Kannada number words, not from a textbook** (the Kannada books up to Class 3 go no further; the owner asked for them on 1 Dec 2026): a teacher should check the spellings | ten numbers a row | the number is shown in both kinds of digits (7 · ७); the options are number words |
| 6 | वाक्य: 65 sentences with one word left out, ten rows after lessons 8-17 of the Class 6 third-language book (मैं हम तू तुम आप · यह ये वह वे · मेरा हमारा … · इसका इनका … · का की के · आया आये … · था थे … · ता ते ती · रहा रही रहे · जायेगा …) | none | one row per lesson | a sentence with a gap and four words: which word fits. The English is shown under it |

**Class 6's items are sentences** (`SENTENCES`): one activity, Fill the gap, in practice and in a class room (whatever
question kind the room has set). The grammar points and their order are the book's; **the sentences are our own**, in the
book's pattern, so a teacher should check them. Nothing is read out before the answer (that would give it away); the
whole sentence is said after a right answer.

Why: NCERT's Class 1 Hindi book (Sarangi) teaches all the consonants क to ज्ञ in Class 1, so the consonants alone would all be Class 1.
The owner chose to grow the tab by class instead. **The split is our reading of the usual teaching order, not taken from
the NCERT or Karnataka textbooks** (the owner's share.google links to them could not be opened): a teacher should check it.
**Class 5's items are number words** (`NUMBERS`): Hear & pick, Picture match (the number is the picture) and Memory pairs;
no Trace, no Fill the gap. In Classes 4 and 5 the wrong options come from the same row.
**Class 4's items are whole words** (`WORD_ROWS`): Hear & pick says a word and shows four words, Picture match shows a
picture and four words, Fill the gap leaves out the syllable that carries the row's sign (__ताब: कि, की, के, क), and
Memory pairs a word with its picture. There is no Trace. With no voice, the word is written in English letters by
`translit` (letter by letter: कागज → kāgaj). Class 2 and 3 words are in `SIGN_WORDS` and `JOINED` in `shared/vyanjan.js`. Stars are kept per class (`lang:c2:set:act`;
Class 1 keeps the older `lang:set:act` keys), and the chosen class in `ko-vy-cls`.

## Course (per class and language)
The home shows a **course card** under the Class buttons: the rows of the class as lessons in teaching order
(`lessonOrder`: Hindi Class 1 the vowels first, then the consonant rows; everything else in row order). Each lesson's
steps are the practice activities in order (Hear & pick, Picture match, Fill the gap in Classes 1 and 4, Trace except in
Class 4, Memory pairs). A step is done once it has
a star, a lesson when all of them are. The card's button starts the next step; the end screen of a round started from the
card offers **Next: …** (or **Lesson n ›**). Finished rows get a ✓ on their chip. Nothing is locked: any row and activity
can still be picked by hand. Progress is worked out from the saved stars (`courseOf` in `shared/vyanjan.js`), so stars
earned before the course existed count. Courses: Hindi 10 / 12 / 4 / 12 / 5 lessons, Kannada 11 / 14 / 2 / 13 / 1. (Kannada Class 1 rows
changed on 1 Dec 2026 to the book's lessons, so Kannada Class 1 stars from that first day no longer line up.)

**The class numbers are the tab's own steps, not the books' classes.** Kannada second language teaches letters and vowel
signs in Class 2 and joined letters in Class 3; Hindi third language teaches all of it in Class 6. The owner chose
(1 Dec 2026) to keep Classes 1-3 as they are and add further classes after them from the textbooks.
**Still to build from the books already read:** Hindi pronouns, possessives, का/की/के and verb endings (lessons
7-17 of the Class 6 book), its sentences, Kannada numbers above 10 (not in the Kannada books read so far), and Kannada joined-letter words once those lessons are read.

## Practice (on the phone, no server)
| Activity | What happens | Stars |
|---|---|---|
| Hear & pick | The phone says a letter; tap it from four. A wrong tap says which letter it was and the child tries again | right first time out of 10: 90% ★★★, 70% ★★, 40% ★ |
| Picture match | An emoji and its meaning in English (🔊 says the word); tap the first letter, or the letter that fills the gap when the letter is inside the word | same |
| Fill the gap (Classes 1 and 4; Class 4 leaves out a syllable, see above) | A word with one letter left out (ಗರ__ಸ); tap the missing letter. Words: Kannada the lesson's practice words, Hindi the book's words for each letter. No wrong option makes another word the game knows, and a word that would leave too few options is passed over. With no voice, a Kannada word is also written in English letters (garagasa) | same |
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
- Host settings: language, class (1–5), letters (a row or all), questions (a mix / sounds / pictures / missing letters, which is Classes 1 and 4 only), 5/10/15/20
  questions, 10/15/20/30 s each, private, reactions. No computer players, no turn timer, up to 60 players.
- Everyone gets the same question. When all players have answered, or the time is up, the answer shows for 3.5 s, then
  the next question. Right answer: 100 points + up to 50 for speed. Host buttons: **Show answer / Next ›**, **End quiz**,
  **Play again**. People who join mid-quiz wait and join the next one.
- The server drives the clock with `room.deadline` (`timeoutMove` closes a question or moves on), like a turn timer.
- Messages: `answer {q, o}` (question number, option 0–3), host `next`, `stop`, `start`, `settings`.
- In a sound question the letter to say is sent while it is open (`question.say`), so a determined reader of the
  network traffic could see it. Fine for a classroom game.
