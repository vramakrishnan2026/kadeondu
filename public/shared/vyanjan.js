// Vyanjan: learn the consonants (vyanjan / vyanjanagalu) of Hindi and Kannada, then vowel signs and joined letters
// (Classes 1–3, see CLASS_NAMES below).
// This file holds the letters, the picture words, the question maker, and the rules for a class room
// (a room where everyone answers the same questions at the same time). The room server and the phones use it.
//
// ── To fix a letter, a sound or a picture word, edit LANGS below. ──
//   ch: the letter   r: how it sounds, in English letters (shown when the phone has no voice for the language)
//   w: a word that starts with the letter   wr: that word in English letters   e: its picture (an emoji)   m: what it means
//   Letters with no common word that starts with them (ङ, ञ, ण, …) have no w/e and never come up in Picture match.

export const GAME = 'vyanjan';
export const MAX_PLAYERS = 60;      // a class
export const MAX_BOTS = 0;          // no computer players in a class room
export const TURN_TIMES = [];       // (no turn timer: each question has its own time, below)
export const Q_TIMES = [10, 15, 20, 30];
export const Q_COUNTS = [5, 10, 15, 20];
export const KINDS = ['mix', 'hear', 'picture'];
export const IDLE_KICK = 99;
export const SHOW_MS = 3500;        // how long the right answer stays up before the next question
export const OPTIONS = 4;
const LOG_MAX = 40;

export const LANGS = {
  hi: {
    name: 'हिन्दी', label: 'Hindi', speech: 'hi-IN', font: 'deva',
    rows: [
      ['क-वर्ग', [
        { ch: 'क', r: 'ka', w: 'कबूतर', wr: 'kabūtar', e: '🕊️', m: 'pigeon' },
        { ch: 'ख', r: 'kha', w: 'खरगोश', wr: 'khargosh', e: '🐇', m: 'rabbit' },
        { ch: 'ग', r: 'ga', w: 'गाय', wr: 'gāy', e: '🐄', m: 'cow' },
        { ch: 'घ', r: 'gha', w: 'घर', wr: 'ghar', e: '🏠', m: 'house' },
        { ch: 'ङ', r: 'ṅa' },
      ]],
      ['च-वर्ग', [
        { ch: 'च', r: 'cha', w: 'चम्मच', wr: 'chammach', e: '🥄', m: 'spoon' },
        { ch: 'छ', r: 'chha', w: 'छतरी', wr: 'chhatrī', e: '☂️', m: 'umbrella' },
        { ch: 'ज', r: 'ja', w: 'जहाज़', wr: 'jahāz', e: '🚢', m: 'ship' },
        { ch: 'झ', r: 'jha', w: 'झंडा', wr: 'jhanḍā', e: '🚩', m: 'flag' },
        { ch: 'ञ', r: 'ña' },
      ]],
      ['ट-वर्ग', [
        { ch: 'ट', r: 'ṭa', w: 'टमाटर', wr: 'ṭamāṭar', e: '🍅', m: 'tomato' },
        { ch: 'ठ', r: 'ṭha' },
        { ch: 'ड', r: 'ḍa', w: 'डिब्बा', wr: 'ḍibbā', e: '📦', m: 'box' },
        { ch: 'ढ', r: 'ḍha', w: 'ढोल', wr: 'ḍhol', e: '🥁', m: 'drum' },
        { ch: 'ण', r: 'ṇa' },
      ]],
      ['त-वर्ग', [
        { ch: 'त', r: 'ta', w: 'तितली', wr: 'titlī', e: '🦋', m: 'butterfly' },
        { ch: 'थ', r: 'tha', w: 'थैला', wr: 'thailā', e: '👜', m: 'bag' },
        { ch: 'द', r: 'da', w: 'दाँत', wr: 'dā̃t', e: '🦷', m: 'tooth' },
        { ch: 'ध', r: 'dha', w: 'धनुष', wr: 'dhanuṣ', e: '🏹', m: 'bow' },
        { ch: 'न', r: 'na', w: 'नाव', wr: 'nāv', e: '⛵', m: 'boat' },
      ]],
      ['प-वर्ग', [
        { ch: 'प', r: 'pa', w: 'पतंग', wr: 'patang', e: '🪁', m: 'kite' },
        { ch: 'फ', r: 'pha', w: 'फूल', wr: 'phūl', e: '🌸', m: 'flower' },
        { ch: 'ब', r: 'ba', w: 'बकरी', wr: 'bakrī', e: '🐐', m: 'goat' },
        { ch: 'भ', r: 'bha', w: 'भालू', wr: 'bhālū', e: '🐻', m: 'bear' },
        { ch: 'म', r: 'ma', w: 'मछली', wr: 'machhlī', e: '🐟', m: 'fish' },
      ]],
      ['य र ल व', [
        { ch: 'य', r: 'ya', w: 'योग', wr: 'yog', e: '🧘', m: 'yoga' },
        { ch: 'र', r: 'ra', w: 'रोटी', wr: 'roṭī', e: '🫓', m: 'roti' },
        { ch: 'ल', r: 'la', w: 'लहसुन', wr: 'lahsun', e: '🧄', m: 'garlic' },
        { ch: 'व', r: 'va', w: 'विमान', wr: 'vimān', e: '✈️', m: 'aeroplane' },
      ]],
      ['श ष स ह', [
        { ch: 'श', r: 'sha', w: 'शेर', wr: 'sher', e: '🦁', m: 'lion' },
        { ch: 'ष', r: 'ṣha' },
        { ch: 'स', r: 'sa', w: 'सेब', wr: 'seb', e: '🍎', m: 'apple' },
        { ch: 'ह', r: 'ha', w: 'हाथी', wr: 'hāthī', e: '🐘', m: 'elephant' },
      ]],
      ['क्ष त्र ज्ञ', [
        { ch: 'क्ष', r: 'kṣha' },
        { ch: 'त्र', r: 'tra' },
        { ch: 'ज्ञ', r: 'gya' },
      ]],
    ],
  },
  kn: {
    name: 'ಕನ್ನಡ', label: 'Kannada', speech: 'kn-IN', font: 'knda',
    rows: [
      ['ಕ ವರ್ಗ', [
        { ch: 'ಕ', r: 'ka', w: 'ಕಪ್ಪೆ', wr: 'kappe', e: '🐸', m: 'frog' },
        { ch: 'ಖ', r: 'kha', w: 'ಖಡ್ಗ', wr: 'khaḍga', e: '🗡️', m: 'sword' },
        { ch: 'ಗ', r: 'ga', w: 'ಗಡಿಯಾರ', wr: 'gaḍiyāra', e: '⏰', m: 'clock' },
        { ch: 'ಘ', r: 'gha', w: 'ಘಂಟೆ', wr: 'ghaṇṭe', e: '🔔', m: 'bell' },
        { ch: 'ಙ', r: 'ṅa' },
      ]],
      ['ಚ ವರ್ಗ', [
        { ch: 'ಚ', r: 'cha', w: 'ಚಮಚ', wr: 'chamacha', e: '🥄', m: 'spoon' },
        { ch: 'ಛ', r: 'chha', w: 'ಛತ್ರಿ', wr: 'chhatri', e: '☂️', m: 'umbrella' },
        { ch: 'ಜ', r: 'ja', w: 'ಜಿಂಕೆ', wr: 'jinke', e: '🦌', m: 'deer' },
        { ch: 'ಝ', r: 'jha' },
        { ch: 'ಞ', r: 'ña' },
      ]],
      ['ಟ ವರ್ಗ', [
        { ch: 'ಟ', r: 'ṭa', w: 'ಟಗರು', wr: 'ṭagaru', e: '🐏', m: 'ram' },
        { ch: 'ಠ', r: 'ṭha' },
        { ch: 'ಡ', r: 'ḍa', w: 'ಡಬ್ಬ', wr: 'ḍabba', e: '📦', m: 'box' },
        { ch: 'ಢ', r: 'ḍha', w: 'ಢಕ್ಕೆ', wr: 'ḍhakke', e: '🥁', m: 'drum' },
        { ch: 'ಣ', r: 'ṇa' },
      ]],
      ['ತ ವರ್ಗ', [
        { ch: 'ತ', r: 'ta', w: 'ತೆಂಗಿನಕಾಯಿ', wr: 'tenginakāyi', e: '🥥', m: 'coconut' },
        { ch: 'ಥ', r: 'tha' },
        { ch: 'ದ', r: 'da', w: 'ದನ', wr: 'dana', e: '🐄', m: 'cow' },
        { ch: 'ಧ', r: 'dha', w: 'ಧನುಸ್ಸು', wr: 'dhanussu', e: '🏹', m: 'bow' },
        { ch: 'ನ', r: 'na', w: 'ನವಿಲು', wr: 'navilu', e: '🦚', m: 'peacock' },
      ]],
      ['ಪ ವರ್ಗ', [
        { ch: 'ಪ', r: 'pa', w: 'ಪುಸ್ತಕ', wr: 'pustaka', e: '📖', m: 'book' },
        { ch: 'ಫ', r: 'pha', w: 'ಫಲ', wr: 'phala', e: '🍇', m: 'fruit' },
        { ch: 'ಬ', r: 'ba', w: 'ಬಾಳೆಹಣ್ಣು', wr: 'bāḷehaṇṇu', e: '🍌', m: 'banana' },
        { ch: 'ಭ', r: 'bha', w: 'ಭೂಮಿ', wr: 'bhūmi', e: '🌍', m: 'earth' },
        { ch: 'ಮ', r: 'ma', w: 'ಮೀನು', wr: 'mīnu', e: '🐟', m: 'fish' },
      ]],
      ['ಯ ರ ಲ ವ', [
        { ch: 'ಯ', r: 'ya', w: 'ಯೋಗ', wr: 'yōga', e: '🧘', m: 'yoga' },
        { ch: 'ರ', r: 'ra', w: 'ರೈಲು', wr: 'railu', e: '🚂', m: 'train' },
        { ch: 'ಲ', r: 'la', w: 'ಲೋಟ', wr: 'lōṭa', e: '🥛', m: 'tumbler' },
        { ch: 'ವ', r: 'va', w: 'ವಿಮಾನ', wr: 'vimāna', e: '✈️', m: 'aeroplane' },
      ]],
      ['ಶ ಷ ಸ ಹ ಳ', [
        { ch: 'ಶ', r: 'sha', w: 'ಶಂಖ', wr: 'shankha', e: '🐚', m: 'conch' },
        { ch: 'ಷ', r: 'ṣha' },
        { ch: 'ಸ', r: 'sa', w: 'ಸೇಬು', wr: 'sēbu', e: '🍎', m: 'apple' },
        { ch: 'ಹ', r: 'ha', w: 'ಹಾವು', wr: 'hāvu', e: '🐍', m: 'snake' },
        { ch: 'ಳ', r: 'ḷa' },
      ]],
    ],
  },
};

// Vowels (स्वर / ಸ್ವರ), part of Class 1 with the consonants. They are kept apart from LANGS.rows and come after the
// consonant rows in rowsOf(), so the row numbers (and the stars saved against them) from before vowels stay as they were.
// The course (lessonOrder below) teaches them first.
export const VOWELS = {
  hi: [
    ['स्वर १', [
      { ch: 'अ', r: 'a', w: 'अनानास', wr: 'anānās', e: '🍍', m: 'pineapple' },
      { ch: 'आ', r: 'ā', w: 'आम', wr: 'ām', e: '🥭', m: 'mango' },
      { ch: 'इ', r: 'i', w: 'इंद्रधनुष', wr: 'indradhanuṣh', e: '🌈', m: 'rainbow' },
      { ch: 'ई', r: 'ī', w: 'ईंट', wr: 'īnṭ', e: '🧱', m: 'brick' },
      { ch: 'उ', r: 'u', w: 'उल्लू', wr: 'ullū', e: '🦉', m: 'owl' },
      { ch: 'ऊ', r: 'ū', w: 'ऊन', wr: 'ūn', e: '🧶', m: 'wool' },
      { ch: 'ऋ', r: 'ṛi' },
    ]],
    ['स्वर २', [
      { ch: 'ए', r: 'e', w: 'एक', wr: 'ek', e: '1️⃣', m: 'one' },
      { ch: 'ऐ', r: 'ai', w: 'ऐनक', wr: 'ainak', e: '👓', m: 'glasses' },
      { ch: 'ओ', r: 'o', w: 'ओस', wr: 'os', e: '💧', m: 'dew' },
      { ch: 'औ', r: 'au', w: 'औरत', wr: 'aurat', e: '👩', m: 'woman' },
      { ch: 'अं', r: 'aṁ', w: 'अंगूर', wr: 'angūr', e: '🍇', m: 'grapes' },
      { ch: 'अः', r: 'aḥ' },
    ]],
  ],
  kn: [
    ['ಸ್ವರ ೧', [
      { ch: 'ಅ', r: 'a', w: 'ಅಳಿಲು', wr: 'aḷilu', e: '🐿️', m: 'squirrel' },
      { ch: 'ಆ', r: 'ā', w: 'ಆನೆ', wr: 'āne', e: '🐘', m: 'elephant' },
      { ch: 'ಇ', r: 'i', w: 'ಇಲಿ', wr: 'ili', e: '🐭', m: 'rat' },
      { ch: 'ಈ', r: 'ī', w: 'ಈರುಳ್ಳಿ', wr: 'īruḷḷi', e: '🧅', m: 'onion' },
      { ch: 'ಉ', r: 'u', w: 'ಉಂಗುರ', wr: 'uṅgura', e: '💍', m: 'ring' },
      { ch: 'ಊ', r: 'ū', w: 'ಊಟ', wr: 'ūṭa', e: '🍛', m: 'meal' },
      { ch: 'ಋ', r: 'ṛu' },
    ]],
    ['ಸ್ವರ ೨', [
      { ch: 'ಎ', r: 'e', w: 'ಎಲೆ', wr: 'ele', e: '🍃', m: 'leaf' },
      { ch: 'ಏ', r: 'ē', w: 'ಏಣಿ', wr: 'ēṇi', e: '🪜', m: 'ladder' },
      { ch: 'ಐ', r: 'ai', w: 'ಐದು', wr: 'aidu', e: '5️⃣', m: 'five' },
      { ch: 'ಒ', r: 'o', w: 'ಒಂಟೆ', wr: 'oṇṭe', e: '🐫', m: 'camel' },
      { ch: 'ಓ', r: 'ō', w: 'ಓಲೆ', wr: 'ōle', e: '✉️', m: 'letter (post)' },
      { ch: 'ಔ', r: 'au', w: 'ಔಷಧ', wr: 'auṣhadha', e: '💊', m: 'medicine' },
      { ch: 'ಅಂ', r: 'aṁ', w: 'ಅಂಗಡಿ', wr: 'aṅgaḍi', e: '🏪', m: 'shop' },
      { ch: 'ಅಃ', r: 'aḥ' },
    ]],
  ],
};

// ── Classes ──
// Class 1: the letters: vowels (above) and consonants (NCERT's Class 1 Hindi book, Sarangi, teaches क to ज्ञ in Class 1).
// Class 2: the vowel signs on a consonant (मात्राएँ / ಕಾಗುಣಿತ): का कि की …, one row per sign.
// Class 3: joined letters (संयुक्ताक्षर / ಒತ್ತಕ್ಷರ): doubled ones, then mixed ones.
// The split into classes is our reading of the usual order of teaching, not copied from a textbook: a teacher should check it.
export const CLASS_NAMES = {
  hi: ['वर्णमाला', 'मात्राएँ', 'संयुक्ताक्षर'],
  kn: ['ವರ್ಣಮಾಲೆ', 'ಕಾಗುಣಿತ', 'ಒತ್ತಕ್ಷರ'],
  en: ['Letters', 'Vowel signs', 'Joined letters'],
};
export const CLASSES = 3;
export const clsOf = c => (Number.isInteger(c) && c >= 0 && c < CLASSES ? c : 0);
// what a picture question asks: the first letter of the word (Classes 1–2), or the joined letter inside it (Class 3)
export const pictureAsk = cls => (cls === 2 ? 'has' : 'start');

// Class 2: vowel signs, and the consonants they are practised on
const MATRAS = {
  hi: [['ा', 'ā'], ['ि', 'i'], ['ी', 'ī'], ['ु', 'u'], ['ू', 'ū'], ['ृ', 'ṛ'], ['े', 'e'], ['ै', 'ai'], ['ो', 'o'], ['ौ', 'au'], ['ं', 'aṁ'], ['ः', 'aḥ']],
  kn: [['ಾ', 'ā'], ['ಿ', 'i'], ['ೀ', 'ī'], ['ು', 'u'], ['ೂ', 'ū'], ['ೃ', 'ṛ'], ['ೆ', 'e'], ['ೇ', 'ē'], ['ೈ', 'ai'], ['ೊ', 'o'], ['ೋ', 'ō'], ['ೌ', 'au'], ['ಂ', 'aṁ'], ['ಃ', 'aḥ']],
};
const CORE = {
  hi: 'क ख ग घ च ज ट ड त थ द न प फ ब भ म र ल स ह'.split(' '),
  kn: 'ಕ ಗ ಚ ಜ ಟ ಡ ತ ದ ನ ಪ ಬ ಭ ಮ ಯ ರ ಲ ವ ಶ ಸ ಹ'.split(' '),
};
const RI_ON = { hi: 'क ग त द न प म स ह'.split(' '), kn: 'ಕ ಗ ತ ದ ನ ಪ ಮ ಸ ಹ'.split(' ') }; // ृ / ೃ only on these
// picture words for Class 2: [syllable the word starts with, word, in English letters, picture, meaning]
const SIGN_WORDS = {
  hi: [
    ['गा', 'गाय', 'gāy', '🐄', 'cow'], ['ना', 'नाव', 'nāv', '⛵', 'boat'], ['हा', 'हाथी', 'hāthī', '🐘', 'elephant'], ['भा', 'भालू', 'bhālū', '🐻', 'bear'],
    ['बा', 'बादल', 'bādal', '☁️', 'cloud'], ['ता', 'ताला', 'tālā', '🔒', 'lock'],
    ['कि', 'किताब', 'kitāb', '📖', 'book'], ['ति', 'तितली', 'titlī', '🦋', 'butterfly'], ['बि', 'बिल्ली', 'billī', '🐈', 'cat'], ['दि', 'दिल', 'dil', '❤️', 'heart'],
    ['खी', 'खीरा', 'khīrā', '🥒', 'cucumber'], ['ची', 'चीता', 'chītā', '🐆', 'cheetah'], ['ती', 'तीर', 'tīr', '🏹', 'arrow'],
    ['गु', 'गुलाब', 'gulāb', '🌹', 'rose'], ['कु', 'कुत्ता', 'kuttā', '🐕', 'dog'], ['पु', 'पुल', 'pul', '🌉', 'bridge'], ['सु', 'सुई', 'suī', '🪡', 'needle'],
    ['फू', 'फूल', 'phūl', '🌸', 'flower'], ['भू', 'भूत', 'bhūt', '👻', 'ghost'], ['सू', 'सूरज', 'sūraj', '☀️', 'sun'],
    ['मृ', 'मृग', 'mṛg', '🦌', 'deer'],
    ['से', 'सेब', 'seb', '🍎', 'apple'], ['के', 'केला', 'kelā', '🍌', 'banana'], ['पे', 'पेड़', 'peṛ', '🌳', 'tree'], ['रे', 'रेल', 'rel', '🚆', 'train'],
    ['बै', 'बैल', 'bail', '🐂', 'ox'], ['थै', 'थैला', 'thailā', '👜', 'bag'], ['पै', 'पैसा', 'paisā', '💰', 'money'],
    ['मो', 'मोर', 'mor', '🦚', 'peacock'], ['तो', 'तोता', 'totā', '🦜', 'parrot'], ['घो', 'घोड़ा', 'ghoṛā', '🐎', 'horse'], ['रो', 'रोटी', 'roṭī', '🫓', 'roti'],
    ['पौ', 'पौधा', 'paudhā', '🪴', 'plant'], ['सौ', 'सौ', 'sau', '💯', 'hundred'],
    ['बं', 'बंदर', 'bandar', '🐒', 'monkey'], ['सं', 'संतरा', 'santrā', '🍊', 'orange'],
  ],
  kn: [
    ['ಹಾ', 'ಹಾವು', 'hāvu', '🐍', 'snake'], ['ಕಾ', 'ಕಾರು', 'kāru', '🚗', 'car'], ['ಗಾ', 'ಗಾಳಿಪಟ', 'gāḷipaṭa', '🪁', 'kite'], ['ಬಾ', 'ಬಾಳೆಹಣ್ಣು', 'bāḷehaṇṇu', '🍌', 'banana'],
    ['ಕಿ', 'ಕಿವಿ', 'kivi', '👂', 'ear'], ['ಗಿ', 'ಗಿಳಿ', 'giḷi', '🦜', 'parrot'], ['ಹಿ', 'ಹಿಮ', 'hima', '❄️', 'snow'],
    ['ಮೀ', 'ಮೀನು', 'mīnu', '🐟', 'fish'], ['ಬೀ', 'ಬೀಗ', 'bīga', '🔒', 'lock'], ['ಸೀ', 'ಸೀರೆ', 'sīre', '🥻', 'sari'],
    ['ಕು', 'ಕುದುರೆ', 'kudure', '🐎', 'horse'], ['ಹು', 'ಹುಲಿ', 'huli', '🐅', 'tiger'], ['ಪು', 'ಪುಸ್ತಕ', 'pustaka', '📖', 'book'], ['ಗು', 'ಗುಲಾಬಿ', 'gulābi', '🌹', 'rose'],
    ['ಹೂ', 'ಹೂವು', 'hūvu', '🌸', 'flower'], ['ಭೂ', 'ಭೂಮಿ', 'bhūmi', '🌍', 'earth'], ['ಸೂ', 'ಸೂರ್ಯ', 'sūrya', '☀️', 'sun'],
    ['ಕೃ', 'ಕೃಷಿ', 'kṛṣi', '🌾', 'farming'], ['ಮೃ', 'ಮೃಗ', 'mṛga', '🦌', 'deer'],
    ['ಬೆ', 'ಬೆಕ್ಕು', 'bekku', '🐈', 'cat'], ['ಮೆ', 'ಮೆಣಸಿನಕಾಯಿ', 'meṇasinakāyi', '🌶️', 'chilli'],
    ['ಸೇ', 'ಸೇಬು', 'sēbu', '🍎', 'apple'], ['ಮೇ', 'ಮೇಕೆ', 'mēke', '🐐', 'goat'], ['ದೇ', 'ದೇವಸ್ಥಾನ', 'dēvasthāna', '🛕', 'temple'],
    ['ಕೈ', 'ಕೈ', 'kai', '✋', 'hand'], ['ರೈ', 'ರೈಲು', 'railu', '🚂', 'train'], ['ಬೈ', 'ಬೈಸಿಕಲ್', 'baisikal', '🚲', 'bicycle'],
    ['ಕೊ', 'ಕೊಡೆ', 'koḍe', '☂️', 'umbrella'], ['ಮೊ', 'ಮೊಸಳೆ', 'mosaḷe', '🐊', 'crocodile'],
    ['ಕೋ', 'ಕೋತಿ', 'kōti', '🐒', 'monkey'], ['ದೋ', 'ದೋಣಿ', 'dōṇi', '🚣', 'boat'],
    ['ಶಂ', 'ಶಂಖ', 'shankha', '🐚', 'conch'], ['ಚಂ', 'ಚಂದ್ರ', 'chandra', '🌙', 'moon'], ['ಗಂ', 'ಗಂಟೆ', 'gaṇṭe', '🔔', 'bell'], ['ಹಂ', 'ಹಂಸ', 'hamsa', '🦢', 'swan'],
  ],
};
// Class 3: joined letters, each with a word that has it inside (w), when there is a good one
const JOINED = {
  hi: [
    ['दोहरे अक्षर', [
      { ch: 'क्क', r: 'kka', w: 'मक्का', wr: 'makkā', e: '🌽', m: 'maize' },
      { ch: 'च्च', r: 'chcha', w: 'बच्चा', wr: 'bachchā', e: '👶', m: 'child' },
      { ch: 'त्त', r: 'tta', w: 'पत्ता', wr: 'pattā', e: '🍃', m: 'leaf' },
      { ch: 'द्द', r: 'dda', w: 'गद्दा', wr: 'gaddā', e: '🛏️', m: 'mattress' },
      { ch: 'ल्ल', r: 'lla', w: 'बिल्ली', wr: 'billī', e: '🐈', m: 'cat' },
      { ch: 'ब्ब', r: 'bba', w: 'डिब्बा', wr: 'ḍibbā', e: '📦', m: 'box' },
      { ch: 'म्म', r: 'mma', w: 'चम्मच', wr: 'chammach', e: '🥄', m: 'spoon' },
    ]],
    ['मिले अक्षर', [
      { ch: 'क्ष', r: 'kṣha', w: 'पक्षी', wr: 'pakṣhī', e: '🐦', m: 'bird' },
      { ch: 'त्र', r: 'tra', w: 'त्रिशूल', wr: 'triśūl', e: '🔱', m: 'trident' },
      { ch: 'ज्ञ', r: 'gya' },
      { ch: 'श्र', r: 'shra', w: 'श्रमिक', wr: 'shramik', e: '👷', m: 'worker' },
      { ch: 'स्त', r: 'sta', w: 'बस्ता', wr: 'bastā', e: '🎒', m: 'school bag' },
      { ch: 'स्क', r: 'ska', w: 'स्कूल', wr: 'skūl', e: '🏫', m: 'school' },
      { ch: 'प्र', r: 'pra', w: 'प्रकाश', wr: 'prakāsh', e: '💡', m: 'light' },
      { ch: 'क्र', r: 'kra', w: 'क्रिकेट', wr: 'kriket', e: '🏏', m: 'cricket' },
    ]],
  ],
  kn: [
    ['ಒಂದೇ ಅಕ್ಷರದ ಒತ್ತು', [
      { ch: 'ಕ್ಕ', r: 'kka', w: 'ಬೆಕ್ಕು', wr: 'bekku', e: '🐈', m: 'cat' },
      { ch: 'ಗ್ಗ', r: 'gga', w: 'ಹಗ್ಗ', wr: 'hagga', e: '🪢', m: 'rope' },
      { ch: 'ಟ್ಟ', r: 'ṭṭa', w: 'ಬೆಟ್ಟ', wr: 'beṭṭa', e: '⛰️', m: 'hill' },
      { ch: 'ಡ್ಡ', r: 'ḍḍa', w: 'ಗಡ್ಡ', wr: 'gaḍḍa', e: '🧔', m: 'beard' },
      { ch: 'ಣ್ಣ', r: 'ṇṇa', w: 'ಕಣ್ಣು', wr: 'kaṇṇu', e: '👁️', m: 'eye' },
      { ch: 'ತ್ತ', r: 'tta', w: 'ಹತ್ತು', wr: 'hattu', e: '🔟', m: 'ten' },
      { ch: 'ನ್ನ', r: 'nna', w: 'ಕನ್ನಡಿ', wr: 'kannaḍi', e: '🪞', m: 'mirror' },
      { ch: 'ಪ್ಪ', r: 'ppa', w: 'ಕಪ್ಪೆ', wr: 'kappe', e: '🐸', m: 'frog' },
      { ch: 'ಬ್ಬ', r: 'bba', w: 'ಡಬ್ಬ', wr: 'ḍabba', e: '📦', m: 'box' },
      { ch: 'ಮ್ಮ', r: 'mma', w: 'ಅಮ್ಮ', wr: 'amma', e: '👩', m: 'mother' },
      { ch: 'ಲ್ಲ', r: 'lla', w: 'ಹಲ್ಲು', wr: 'hallu', e: '🦷', m: 'tooth' },
      { ch: 'ಳ್ಳ', r: 'ḷḷa', w: 'ಬಳ್ಳಿ', wr: 'baḷḷi', e: '🌿', m: 'creeper' },
    ]],
    ['ಬೇರೆ ಅಕ್ಷರದ ಒತ್ತು', [
      { ch: 'ಕ್ಷ', r: 'kṣa', w: 'ಪಕ್ಷಿ', wr: 'pakṣi', e: '🐦', m: 'bird' },
      { ch: 'ಜ್ಞ', r: 'jña' },
      { ch: 'ಸ್ತ', r: 'sta', w: 'ಪುಸ್ತಕ', wr: 'pustaka', e: '📖', m: 'book' },
      { ch: 'ತ್ರ', r: 'tra', w: 'ಚಿತ್ರ', wr: 'chitra', e: '🖼️', m: 'picture' },
      { ch: 'ದ್ರ', r: 'dra', w: 'ಚಂದ್ರ', wr: 'chandra', e: '🌙', m: 'moon' },
      { ch: 'ರ್ಯ', r: 'rya', w: 'ಸೂರ್ಯ', wr: 'sūrya', e: '☀️', m: 'sun' },
    ]],
  ],
};

// The rows of a class: [[row name, [items]]]
const ROWS = {};
export function rowsOf(lang, cls = 0) {
  lang = langOf(lang); cls = clsOf(cls);
  const key = lang + cls;
  if (ROWS[key]) return ROWS[key];
  if (cls === 0) return (ROWS[key] = [...LANGS[lang].rows, ...VOWELS[lang]]);
  if (cls === 2) return (ROWS[key] = JOINED[lang]);
  // Class 2: one row per vowel sign, on the core consonants
  const cons = Object.fromEntries(LANGS[lang].rows.flatMap(([, l]) => l).map(x => [x.ch, x.r.replace(/a$/, '')]));
  const words = Object.fromEntries(SIGN_WORDS[lang].map(([syl, w, wr, e, m]) => [syl, { w, wr, e, m }]));
  const ri = MATRAS[lang][5][0];
  return (ROWS[key] = MATRAS[lang].map(([sign, v]) => {
    const list = CORE[lang].filter(c => sign !== ri || RI_ON[lang].includes(c)).map(c => {
      const ch = c + sign;
      return { ch, r: cons[c] + v, base: c, ...(words[ch] || {}) };
    });
    return [(lang === 'kn' ? 'ಕ' : 'क') + sign, list];
  }));
}
// Every letter (or syllable) of a class in order, each with its row number: [{ ...letter, i, row }]
const FLAT = {};
export function letters(lang, cls = 0) {
  lang = langOf(lang); cls = clsOf(cls);
  const key = lang + cls;
  if (!FLAT[key]) {
    FLAT[key] = rowsOf(lang, cls).flatMap(([, list], row) => list.map(x => ({ ...x, row })));
    FLAT[key].forEach((x, i) => (x.i = i));
  }
  return FLAT[key];
}
export function langOf(l) { return LANGS[l] ? l : 'hi'; }
// the letters of one row (set = row number), or all of them (set = -1)
export function pool(lang, cls, set) {
  const all = letters(lang, cls);
  return set >= 0 && set < rowsOf(lang, cls).length ? all.filter(x => x.row === set) : all;
}
// ── Course: the rows of a class as lessons in teaching order, each lesson four steps (the four practice activities) ──
// A step is done once it has a star; a lesson is done when all four are. Nothing is locked: a teacher can still pick
// any row. `stars` is what the phone keeps: { 'hi:0:hear': 3, 'hi:c1:2:trace': 1, … } (Class 1 keys have no class part).
export const STEPS = ['hear', 'picture', 'trace', 'memory'];
export const starKey = (lang, cls, set, act) => (cls ? `${lang}:c${cls}:${set}:${act}` : `${lang}:${set}:${act}`);
// row numbers in the order they are taught: in Class 1 the vowels come first, then the consonants
export function lessonOrder(lang, cls = 0) {
  lang = langOf(lang); cls = clsOf(cls);
  const n = rowsOf(lang, cls).length, all = Array.from({ length: n }, (_, i) => i);
  if (cls !== 0) return all;
  const cons = LANGS[lang].rows.length;
  return [...all.slice(cons), ...all.slice(0, cons)];
}
export function courseOf(lang, cls = 0, stars = {}) {
  lang = langOf(lang); cls = clsOf(cls);
  const lessons = lessonOrder(lang, cls).map((set, n) => {
    const steps = STEPS.map(a => stars?.[starKey(lang, cls, set, a)] || 0);
    return { n, set, steps, done: steps.every(x => x > 0) };
  });
  const nx = lessons.find(l => !l.done);
  return {
    lessons, total: lessons.length, done: lessons.filter(l => l.done).length,
    next: nx ? { lesson: nx.n, set: nx.set, act: STEPS[nx.steps.findIndex(x => !x)] } : null,
  };
}

// a Class 3 picture question shows the word with the joined letter left out, together with any vowel sign on it
// (a sign left on its own would show as a dotted circle): पक्षी → प__, ಬೆಕ್ಕು → ಬೆ__, ಚಂದ್ರ → ಚಂ__
export const blankWord = (w, ch) => (w ? w.replace(new RegExp(ch + '[\\u0900-\\u0903\\u093A-\\u094F\\u0C80-\\u0C83\\u0CBC-\\u0CD6]*'), '__') : '');

// ── Random numbers: crypto in the browser and on the server, or a seeded one for tests ──
function cryptoRand() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] / 4294967296;
}
export function seeded(seed) { // mulberry32
  let t = seed >>> 0;
  return () => { t += 0x6d2b79f5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
}
function shuffle(list, rand) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function randomId(len = 16) {
  const chars = 'abcdefghijkmnopqrstuvwxyz23456789';
  let s = '';
  for (let i = 0; i < len; i++) s += chars[Math.floor(cryptoRand() * chars.length)];
  return s;
}

// ── Questions ──
// kind 'hear': the phone says a letter, pick it from four. kind 'picture': a picture, pick the letter its word starts with.
// Returns [{ kind, a (letter index), opts: [letter indexes, the answer among them] }]. Wrong options come from the
// same row when they can (look-alike sounds are the useful practice), topped up from the rest of the language.
export function makeQuestions(lang, cls, set, kind, n, rand = cryptoRand) {
  lang = langOf(lang); cls = clsOf(cls);
  const all = letters(lang, cls);
  const base = pool(lang, cls, set);
  const out = [];
  let last = -1, bag = [];
  for (let k = 0; k < n; k++) {
    let qk = kind === 'mix' ? (rand() < 0.5 ? 'hear' : 'picture') : kind;
    let cands = qk === 'picture' ? base.filter(x => x.w) : base;
    if (qk === 'picture' && !cands.length) { // a row with no picture words (क्ष त्र ज्ञ): ask by sound instead
      qk = 'hear'; cands = base;
    }
    // go through the letters in a shuffled order before repeating any, and never the same letter twice in a row
    bag = bag.filter(x => cands.includes(x));
    if (!bag.length) bag = shuffle(cands, rand);
    let pick = bag.findIndex(x => x.i !== last);
    if (pick < 0) pick = 0;
    const a = bag.splice(pick, 1)[0];
    last = a.i;
    // Class 2: the same consonant with other vowel signs (की or कि?). Otherwise: two from the same row, then any.
    const sameBase = a.base ? shuffle(all.filter(x => x.base === a.base && x.i !== a.i), rand) : [];
    const same = shuffle(all.filter(x => x.row === a.row && x.i !== a.i && !sameBase.includes(x)), rand);
    const rest = shuffle(all.filter(x => x.row !== a.row && !sameBase.includes(x)), rand);
    const wrong = (sameBase.length ? [...sameBase, ...same, ...rest] : [...same.slice(0, 2), ...rest]).slice(0, OPTIONS - 1);
    out.push({ kind: qk, a: a.i, opts: shuffle([a, ...wrong], rand).map(x => x.i) });
  }
  return out;
}
// stars for a practice round: 3 for 90%+, 2 for 70%+, 1 for 40%+
export const starsFor = (right, total) => (!total ? 0 : right / total >= 0.9 ? 3 : right / total >= 0.7 ? 2 : right / total >= 0.4 ? 1 : 0);
// points for a right answer in a class room: 100, plus up to 50 for being quick
export const pointsFor = (msLeft, msTotal) => 100 + Math.round(50 * Math.max(0, Math.min(1, msLeft / msTotal)));

// ───────────────────────────────────────────────────────────
// Class room: the host (the teacher) picks the language, the letters and how many questions. Everyone gets
// the same question at the same time and taps an answer. When everyone has answered, or the time is up,
// the right answer shows for a moment, then the next question. Fastest right answers score most.
// ───────────────────────────────────────────────────────────
export function newRoom() {
  return {
    game: GAME,
    phase: 'lobby', // lobby | playing | ended
    players: [],    // { id, token, name, score, right, idle }
    spectators: [], // people who came in during a quiz: they join the next one
    hostId: null,
    settings: { lang: 'hi', cls: 0, set: -1, kind: 'mix', count: 10, qTime: 15, private: false, reactions: false },
    round: 0,
    qs: [],          // the questions of this quiz
    q: 0,            // which one is up
    stage: 'ask',    // ask | show
    askedAt: 0,
    ans: {},         // { playerId: { o: option index, ok, pts } } for the question that is up
    deadline: null,
    roundEndsAt: null,
    lastRound: null, // { ranking: [{ id, name, score, right }], total }
    log: [],
    seq: 0,
  };
}
function log(s, entry) {
  s.seq++;
  s.log.push({ n: s.seq, ...entry });
  if (s.log.length > LOG_MAX) s.log.splice(0, s.log.length - LOG_MAX);
}
const playerById = (s, id) => s.players.find(p => p.id === id);
const spectatorById = (s, id) => (s.spectators || []).find(p => p.id === id);
const firstHuman = s => [...s.players, ...(s.spectators || [])].find(p => !p.bot)?.id ?? null;
function cleanName(name) {
  const n = String(name || '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 20);
  return n || 'Player';
}
function uniqueName(s, name) {
  let n = name, i = 2;
  const all = [...s.players, ...(s.spectators || [])];
  while (all.some(p => p.name.toLowerCase() === n.toLowerCase())) n = `${name} ${i++}`;
  return n;
}

export function addPlayer(s, name, opts = {}) {
  const p = { id: randomId(10), token: randomId(24), name: uniqueName(s, cleanName(name)), score: 0, right: 0 };
  if (s.phase === 'playing' || s.players.length >= MAX_PLAYERS) {
    s.spectators ||= [];
    s.spectators.push(p);
    log(s, { k: 'watch', p: p.name, full: s.phase !== 'playing' });
  } else {
    s.players.push(p);
    log(s, { k: 'join', p: p.name });
  }
  if (!s.hostId) s.hostId = p.id;
  return p;
}
function seatSpectators(s) {
  while (s.spectators?.length && s.players.length < MAX_PLAYERS) s.players.push(s.spectators.shift());
}
export function removePlayer(s, id, kind = 'leave') {
  const si = (s.spectators || []).findIndex(p => p.id === id);
  if (si >= 0) {
    const [sp] = s.spectators.splice(si, 1);
    log(s, { k: kind, p: sp.name });
  } else {
    const i = s.players.findIndex(p => p.id === id);
    if (i < 0) return;
    const [p] = s.players.splice(i, 1);
    log(s, { k: kind, p: p.name });
    delete s.ans[id];
    if (s.phase === 'playing') {
      if (!s.players.length) { s.phase = 'lobby'; s.deadline = null; s.qs = []; }
      else if (s.stage === 'ask' && everyoneAnswered(s)) reveal(s);
    }
  }
  if (s.hostId === id) s.hostId = firstHuman(s);
  if (s.phase !== 'playing') seatSpectators(s);
}

export function startRound(s) {
  seatSpectators(s);
  if (!s.players.length) return 'Nobody to play';
  const st = s.settings;
  s.round++;
  s.qs = makeQuestions(st.lang, st.cls || 0, st.set, st.kind, st.count);
  for (const p of s.players) { p.score = 0; p.right = 0; p.idle = 0; }
  s.phase = 'playing';
  s.lastRound = null;
  log(s, { k: 'vstart', r: s.round, total: s.qs.length });
  ask(s, 0);
  return null;
}
function ask(s, i, now = Date.now()) {
  s.q = i; s.stage = 'ask'; s.ans = {}; s.askedAt = now;
  s.deadline = now + s.settings.qTime * 1000;
}
const everyoneAnswered = s => s.players.length > 0 && s.players.every(p => s.ans[p.id]);
function reveal(s, now = Date.now()) {
  s.stage = 'show';
  const q = s.qs[s.q];
  for (const p of s.players) {
    if (!s.ans[p.id]) p.idle = (p.idle || 0) + 1;
  }
  log(s, { k: 'vshow', q: s.q, a: q.a, right: Object.values(s.ans).filter(x => x.ok).length, of: s.players.length });
  s.deadline = now + SHOW_MS;
}
function finish(s) {
  s.phase = 'ended'; s.deadline = null; s.stage = 'ask';
  const ranking = s.players.slice().sort((a, b) => b.score - a.score || b.right - a.right).map(p => ({ id: p.id, name: p.name, score: p.score, right: p.right }));
  s.lastRound = { ranking, total: s.qs.length, lang: s.settings.lang };
  log(s, { k: 'vend', p: ranking[0]?.name || '', score: ranking[0]?.score || 0 });
  seatSpectators(s);
}
// the clock: an open question closes, a shown answer moves on
export function timeoutMove(s, now = Date.now()) {
  if (s.phase !== 'playing' || !s.deadline || now < s.deadline) return false;
  if (s.stage === 'ask') reveal(s, now);
  else if (s.q + 1 < s.qs.length) ask(s, s.q + 1, now);
  else finish(s);
  return true;
}
export function refreshDeadline() {}
export function roundTimeUp() { return false; }

export function handle(s, pid, msg) {
  return handleInner(s, pid, msg);
}
function handleInner(s, pid, msg) {
  const p = playerById(s, pid) || spectatorById(s, pid);
  if (!p) return { error: 'You are not in this room' };
  const watching = !playerById(s, pid);
  const isHost = s.hostId === pid;
  const t = msg?.t;

  if (t === 'settings') {
    if (!isHost) return { error: 'Only the host can change settings' };
    if (s.phase === 'playing') return { error: 'Change settings between quizzes' };
    const st = s.settings;
    if (msg.lang && LANGS[msg.lang] && msg.lang !== st.lang) { st.lang = msg.lang; st.set = -1; }
    if (Number.isInteger(msg.cls) && msg.cls >= 0 && msg.cls < CLASSES && msg.cls !== (st.cls || 0)) { st.cls = msg.cls; st.set = -1; }
    if (Number.isInteger(msg.set) && msg.set >= -1 && msg.set < rowsOf(st.lang, st.cls || 0).length) st.set = msg.set;
    if (KINDS.includes(msg.kind)) st.kind = msg.kind;
    if (Q_COUNTS.includes(msg.count)) st.count = msg.count;
    if (Q_TIMES.includes(msg.qTime)) st.qTime = msg.qTime;
    for (const k of ['private', 'reactions']) if (typeof msg[k] === 'boolean') st[k] = msg[k];
    return {};
  }
  if (t === 'start') {
    if (!isHost) return { error: 'Only the host can start' };
    if (s.phase === 'playing') return { error: 'The quiz is already running' };
    const e = startRound(s);
    return e ? { error: e } : {};
  }
  if (t === 'addbot') return { error: 'No computer players in a class room' };
  if (t === 'rename') {
    const name = cleanName(msg.name);
    if (name === p.name) return {};
    p.name = '';
    p.name = uniqueName(s, name);
    return {};
  }
  if (t === 'kick') {
    if (!isHost) return { error: 'Only the host can remove players' };
    if (msg.target === pid) return { error: 'Use Leave instead' };
    if (!playerById(s, msg.target) && !spectatorById(s, msg.target)) return { error: 'No such player' };
    removePlayer(s, msg.target, 'kick');
    return { kick: msg.target };
  }
  if (t === 'leave') {
    removePlayer(s, pid, 'leave');
    return { kick: pid };
  }
  if (s.phase !== 'playing') return { error: 'No quiz running' };
  if (t === 'skipturn' || t === 'next') { // host: close this question now, or move on from the answer
    if (!isHost) return { error: 'Only the host can do that' };
    if (s.stage === 'ask') reveal(s);
    else if (s.q + 1 < s.qs.length) ask(s, s.q + 1);
    else finish(s);
    return {};
  }
  if (t === 'stop') {
    if (!isHost) return { error: 'Only the host can end the quiz' };
    finish(s);
    return {};
  }
  if (watching) return { error: 'You join the next quiz' };
  if (t === 'answer') {
    if (s.stage !== 'ask') return { error: 'Too late for that one' };
    if (msg.q !== s.q) return { error: 'That question has gone' };
    if (s.ans[pid]) return { error: 'You have answered' };
    const q = s.qs[s.q];
    const o = msg.o;
    if (!Number.isInteger(o) || o < 0 || o >= q.opts.length) return { error: 'Pick one of the letters' };
    const now = Date.now();
    const ok = q.opts[o] === q.a;
    const pts = ok ? pointsFor(s.deadline - now, s.settings.qTime * 1000) : 0;
    s.ans[pid] = { o, ok, pts };
    p.score += pts; if (ok) p.right++;
    p.idle = 0;
    if (everyoneAnswered(s)) reveal(s, now);
    return {};
  }
  return { error: 'Unknown action' };
}

export function viewFor(s, pid, online) {
  const me = playerById(s, pid);
  const playing = s.phase === 'playing';
  const q = playing ? s.qs[s.q] : null;
  const mine = s.ans[pid];
  const L = letters(s.settings.lang, s.settings.cls || 0);
  const show = playing && s.stage === 'show';
  return {
    t: 'state',
    game: GAME,
    you: pid,
    phase: s.phase,
    round: s.round,
    hostId: s.hostId,
    settings: s.settings,
    players: s.players.map(p => ({
      id: p.id, name: p.name, score: p.score || 0, right: p.right || 0,
      online: online.has(p.id), bot: false, idleOut: false,
      answered: playing && !!s.ans[p.id],
      ...(show && s.ans[p.id] ? { ok: s.ans[p.id].ok, pts: s.ans[p.id].pts } : {}),
    })),
    spectating: !me && !!spectatorById(s, pid),
    spectators: (s.spectators || []).map(p => ({ id: p.id, name: p.name, online: online.has(p.id) })),
    // the question: the letters as text, so the phone needs nothing else. (In a sound question the phone has to know
    // which letter to say, so `say` is sent while it is open; that is the answer, but only to someone reading the code.)
    question: q ? {
      n: s.q, total: s.qs.length, kind: q.kind, stage: s.stage,
      opts: q.opts.map(i => L[i].ch),
      ...(q.kind === 'hear' ? { say: L[q.a].ch, roman: L[q.a].r } : { e: L[q.a].e, m: L[q.a].m, ask: pictureAsk(s.settings.cls || 0), ...(pictureAsk(s.settings.cls || 0) === 'has' ? { blank: blankWord(L[q.a].w, L[q.a].ch), say: L[q.a].w } : {}) }),
      ...(show ? { right: q.opts.indexOf(q.a), word: L[q.a].w || '', wordRoman: L[q.a].wr || '', letter: L[q.a].ch, roman: L[q.a].r } : {}),
      mine: mine ? mine.o : null,
      ...(show && mine ? { ok: mine.ok, pts: mine.pts } : {}),
      answeredCount: Object.keys(s.ans).length,
    } : null,
    turnId: null,
    deadlineIn: s.deadline ? Math.max(0, s.deadline - Date.now()) : null,
    qTimeMs: s.settings.qTime * 1000,
    roundEndsIn: null,
    lastRound: s.lastRound,
    log: s.log.slice(-8),
  };
}

export function summary(s, code, onlineCount) {
  const host = playerById(s, s.hostId) || spectatorById(s, s.hostId);
  return { code, game: GAME, host: host ? host.name : '', players: s.players.length, watching: (s.spectators || []).length, phase: s.phase, online: onlineCount, private: !!s.settings.private };
}
export function botName() { return 'Computer'; }
export function botMove() { return null; }
export function nextBotAction() { return null; }
