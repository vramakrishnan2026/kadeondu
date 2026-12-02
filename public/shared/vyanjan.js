// Vyanjan: learn the consonants (vyanjan / vyanjanagalu) of Hindi and Kannada, then vowel signs and joined letters
// (Classes 1–3), then words to read (Class 4); see CLASS_NAMES below. The letters, their order and the words come from the school textbooks where
// those have been read: see docs/syllabus/.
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
export const KINDS = ['mix', 'hear', 'picture', 'gap']; // gap: a word with a letter (Class 1) or a syllable (Class 4) missing
export const IDLE_KICK = 99;
export const SHOW_MS = 3500;        // how long the right answer stays up before the next question
export const OPTIONS = 4;
const LOG_MAX = 40;

export const LANGS = {
  // Hindi: the consonants in the usual order, which is also the order of Karnataka's Hindi books. The picture word (w)
  // and the other words (x) are the books' words for the letter: first the Class 6 third-language book's (the teacher
  // this tab was made for teaches Hindi as a third language), then the Class 1 first-language book's. See docs/syllabus/.
  hi: {
    name: 'हिन्दी', label: 'Hindi', speech: 'hi-IN', font: 'deva',
    rows: [
      ['क-वर्ग', [
        { ch: 'क', r: 'ka', w: 'कबूतर', wr: 'kabūtar', e: '🕊️', m: 'pigeon', x: ['कलम', 'कटहल'] },
        { ch: 'ख', r: 'kha', w: 'खरगोश', wr: 'khargosh', e: '🐇', m: 'rabbit', x: ['खग'] },
        { ch: 'ग', r: 'ga', w: 'गमला', wr: 'gamlā', e: '🪴', m: 'flower pot', x: ['गठरी', 'गदा', 'गगन'] },
        { ch: 'घ', r: 'gha', w: 'घर', wr: 'ghar', e: '🏠', m: 'house', x: ['घड़ी', 'घड़ा'] },
        { ch: 'ङ', r: 'ṅa' },
      ]],
      ['च-वर्ग', [
        { ch: 'च', r: 'cha', w: 'चम्मच', wr: 'chammach', e: '🥄', m: 'spoon', x: ['चरखा', 'चटाई'] },
        { ch: 'छ', r: 'chha', w: 'छतरी', wr: 'chhatrī', e: '☂️', m: 'umbrella', x: ['छत', 'छड़ी'] },
        { ch: 'ज', r: 'ja', w: 'जहाज़', wr: 'jahāz', e: '🚢', m: 'ship', x: ['जंगल', 'जल', 'जवान'] },
        { ch: 'झ', r: 'jha', w: 'झंडा', wr: 'jhanḍā', e: '🚩', m: 'flag', x: ['झूला', 'झरना'] },
        { ch: 'ञ', r: 'ña' },
      ]],
      ['ट-वर्ग', [
        { ch: 'ट', r: 'ṭa', w: 'टमाटर', wr: 'ṭamāṭar', e: '🍅', m: 'tomato', x: ['टोकरी', 'टहनी', 'टब'] },
        { ch: 'ठ', r: 'ṭha', w: 'ठग', wr: 'ṭhag', e: '🦹', m: 'cheat', x: ['ठठेरा', 'ठप्पा'] },
        { ch: 'ड', r: 'ḍa', w: 'डमरू', wr: 'ḍamrū', e: '🪘', m: 'hand drum', x: ['डिब्बा', 'डफली', 'डाकिया'] },
        { ch: 'ढ', r: 'ḍha', w: 'ढाल', wr: 'ḍhāl', e: '🛡️', m: 'shield', x: ['ढक्कन', 'ढोलक'] },
        { ch: 'ण', r: 'ṇa', w: 'बाण', wr: 'bāṇ', e: '🏹', m: 'arrow', x: ['रण', 'फण'] },
      ]],
      ['त-वर्ग', [
        { ch: 'त', r: 'ta', w: 'तलवार', wr: 'talvār', e: '🗡️', m: 'sword', x: ['तबला', 'तराज़ू'] },
        { ch: 'थ', r: 'tha', w: 'थाली', wr: 'thālī', e: '🍽️', m: 'plate', x: ['थैली', 'थरमस'] },
        { ch: 'द', r: 'da', w: 'दरवाज़ा', wr: 'darvāzā', e: '🚪', m: 'door', x: ['दीया', 'दवात', 'दरिया'] },
        { ch: 'ध', r: 'dha', w: 'धन', wr: 'dhan', e: '💰', m: 'money', x: ['धनुष', 'धरती'] },
        { ch: 'न', r: 'na', w: 'नल', wr: 'nal', e: '🚰', m: 'tap', x: ['नयन', 'नमक'] },
      ]],
      ['प-वर्ग', [
        { ch: 'प', r: 'pa', w: 'पतंग', wr: 'patang', e: '🪁', m: 'kite', x: ['पपीता', 'पग', 'पत्थर'] },
        { ch: 'फ', r: 'pha', w: 'फल', wr: 'phal', e: '🍎', m: 'fruit', x: ['फूल', 'फसल', 'फलक'] },
        { ch: 'ब', r: 'ba', w: 'बत्तख', wr: 'battakh', e: '🦆', m: 'duck', x: ['बकरी', 'बगीचा', 'बच्चा'] },
        { ch: 'भ', r: 'bha', w: 'भालू', wr: 'bhālū', e: '🐻', m: 'bear', x: ['भवन', 'भजन'] },
        { ch: 'म', r: 'ma', w: 'मछली', wr: 'machhlī', e: '🐟', m: 'fish', x: ['मगर', 'मटर'] },
      ]],
      ['य र ल व', [
        { ch: 'य', r: 'ya', w: 'यात्री', wr: 'yātrī', e: '🧳', m: 'traveller', x: ['यति', 'यज्ञ'] },
        { ch: 'र', r: 'ra', w: 'रवि', wr: 'ravi', e: '☀️', m: 'sun', x: ['राखी', 'रथ', 'रस्सी'] },
        { ch: 'ल', r: 'la', w: 'लड़का', wr: 'laṛkā', e: '👦', m: 'boy', x: ['लड्डू', 'लहसुन', 'लगाम'] },
        { ch: 'व', r: 'va', w: 'वन', wr: 'van', e: '🌳', m: 'forest', x: ['वीणा', 'वट', 'वधू'] },
      ]],
      ['श ष स ह', [
        { ch: 'श', r: 'sha', w: 'शरबत', wr: 'sharbat', e: '🥤', m: 'sherbet', x: ['शहनाई', 'शलगम', 'शर'] },
        { ch: 'ष', r: 'ṣha', w: 'षट्कोण', wr: 'ṣhaṭkoṇ', e: '⬡', m: 'hexagon', x: ['षट्दल', 'षडानन'] },
        { ch: 'स', r: 'sa', w: 'सड़क', wr: 'saṛak', e: '🛣️', m: 'road', x: ['सपेरा', 'सरोवर'] },
        { ch: 'ह', r: 'ha', w: 'हथौड़ा', wr: 'hathauṛā', e: '🔨', m: 'hammer', x: ['हल', 'हथेली'] },
      ]],
      ['क्ष त्र ज्ञ श्र', [
        { ch: 'क्ष', r: 'kṣha', w: 'क्षत्रिय', wr: 'kṣhatriya', e: '🤴', m: 'warrior king', x: ['रक्षक', 'कक्षा', 'नक्षत्र', 'शिक्षक'] },
        { ch: 'त्र', r: 'tra', w: 'त्रिशूल', wr: 'triśūl', e: '🔱', m: 'trident', x: ['पत्र', 'नेत्र', 'त्रिकोण'] },
        { ch: 'ज्ञ', r: 'gya', w: 'विज्ञान', wr: 'vigyān', e: '🔬', m: 'science', x: ['यज्ञ', 'ज्ञान'] },
        { ch: 'श्र', r: 'shra', w: 'श्रमिक', wr: 'shramik', e: '👷', m: 'worker', x: ['परिश्रम'] },
      ]],
    ],
  },
  // Kannada: the 11 letter lessons of the Karnataka second-language book (ಕಲಿ ಕನ್ನಡ, Class 2), in the book's order:
  // 4-5 mixed vowels and consonants a lesson, so that real words can be read from lesson 1. Each row is
  // [letters as the row's name, letters, the lesson's practice words]. Every word uses only letters taught so far,
  // and the new letter is often inside the word (ರ**ಸ**), not at the start. See docs/syllabus/kannada-second-language.md.
  kn: {
    name: 'ಕನ್ನಡ', label: 'Kannada', speech: 'kn-IN', font: 'knda',
    rows: [
      ['ಪಾಠ ೧', [
        { ch: 'ರ', r: 'ra', w: 'ರಸ', wr: 'rasa', e: '🧃', m: 'juice' },
        { ch: 'ಗ', r: 'ga', w: 'ಗರಗಸ', wr: 'garagasa', e: '🪚', m: 'saw' },
        { ch: 'ಸ', r: 'sa', w: 'ಸರ', wr: 'sara', e: '📿', m: 'necklace' },
        { ch: 'ದ', r: 'da', w: 'ದಸರ', wr: 'dasara', e: '🎉', m: 'Dasara festival' },
        { ch: 'ಅ', r: 'a', w: 'ಅರಸ', wr: 'arasa', e: '🤴', m: 'king' },
      ], 'ಅರ ದರ ಸರ ಗರ ರಸ ಸದರ ಅದರ ದರಗ ಸರಸ ಅರಸ ದಸರ ಗರಗಸ ಸರಸರ ಗರಗರ ಅರಸರ'],
      ['ಪಾಠ ೨', [
        { ch: 'ಜ', r: 'ja', w: 'ಜನ', wr: 'jana', e: '👥', m: 'people' },
        { ch: 'ಉ', r: 'u', w: 'ಉರಗ', wr: 'uraga', e: '🐍', m: 'snake' },
        { ch: 'ಮ', r: 'ma', w: 'ಮರ', wr: 'mara', e: '🌳', m: 'tree' },
        { ch: 'ಬ', r: 'ba', w: 'ಬನ', wr: 'bana', e: '🌲', m: 'grove' },
        { ch: 'ನ', r: 'na', w: 'ನಗರ', wr: 'nagara', e: '🏙️', m: 'city' },
      ], 'ಜನ ಉಮ ಬನ ನಗ ಮನ ಜಮ ಮಜ ದನ ಬರ ನರ ಜಗ ಮಗ ಸಮ ಸಜ ರಜ ಉರಗ ನಗರ ಅಮರ ಉದರ ನಮನ ಮದಗಜ ಮದರಸ ಗಗನ'],
      ['ಪಾಠ ೩', [
        { ch: 'ಪ', r: 'pa', w: 'ಪಟ', wr: 'paṭa', e: '🪁', m: 'kite' },
        { ch: 'ಯ', r: 'ya', w: 'ನಯನ', wr: 'nayana', e: '👁️', m: 'eye' },
        { ch: 'ವ', r: 'va', w: 'ವನ', wr: 'vana', e: '🏞️', m: 'forest' },
        { ch: 'ಟ', r: 'ṭa', w: 'ನಟ', wr: 'naṭa', e: '🎭', m: 'actor' },
        { ch: 'ಚ', r: 'cha', w: 'ಚಮಚ', wr: 'chamacha', e: '🥄', m: 'spoon' },
      ], 'ಜಯ ಜಪ ನಟ ಮಯ ಪದ ನಯ ಗಯ ಪಟ ಪಚನ ಉದಯ ನಯನ ವಚನ ಚಮಚ ಟಪಟಪ ಚಟಚಟ ವಟವಟ ಗಟಗಟ ಮಟಮಟ ಪಟಪಟ ಪವನ ಸಮಯ ಜನಮನ'],
      ['ಪಾಠ ೪', [
        { ch: 'ಲ', r: 'la', w: 'ಸಲಗ', wr: 'salaga', e: '🐘', m: 'tusker elephant' },
        { ch: 'ಡ', r: 'ḍa', w: 'ದಡ', wr: 'daḍa', e: '🏖️', m: 'shore' },
        { ch: 'ಇ', r: 'i', w: 'ಇನ', wr: 'ina', e: '☀️', m: 'sun' },
        { ch: 'ಊ', r: 'ū', w: 'ಊಟ', wr: 'ūṭa', e: '🍛', m: 'meal' },
        { ch: 'ಕ', r: 'ka', w: 'ಕದ', wr: 'kada', e: '🚪', m: 'door' },
      ], 'ಜಲ ಇನ ಊಟ ಕದ ಕಡ ಲವ ಕಚ ಊನ ಲಯ ಕರ ಬಲ ಕದನ ಉದಕ ಕಡಜ ಕಡಗ ಅಗಲ ಕರಗ ಲಕಲಕ ಕಲಕಲ ಕಟಕಟ ಕಲರವ ಉಗಮ ಬಸವ ಗಜ ದಡ ಕಸ ಚರಕ ವದನ ಸಲಗ'],
      ['ಪಾಠ ೫', [
        { ch: 'ಎ', r: 'e', w: 'ಎಡ', wr: 'eḍa', e: '⬅️', m: 'left' },
        { ch: 'ಏ', r: 'ē', w: 'ಏಕ', wr: 'ēka', e: '1️⃣', m: 'one' },
        { ch: 'ಐ', r: 'ai', w: 'ಐದಳ', wr: 'aidaḷa', e: '🌺', m: 'five-petalled flower' },
        { ch: 'ತ', r: 'ta', w: 'ತಬಲ', wr: 'tabala', e: '🪘', m: 'tabla' },
        { ch: 'ಳ', r: 'ḷa', w: 'ಕಳಸ', wr: 'kaḷasa', e: '🏺', m: 'kalasha pot' },
      ], 'ಏಕ ಏತ ತಡ ತಳ ಎಡ ತನಯ ಕಳಸ ಬಳಪ ತವಕ ಎರಕ ಎಡಚ ತಬಲ ಕಡತ ಕವಳ ಏಕದಳ ಪಳಪಳ ಎಡಬಲ ಪಡವಲ ತರತರ ತಳಮಳ ಕಡಪ ಜಳಕ ಕವನ ಸರಳ ಕಳವಳ ನವರಸ ಸಮಬಲ ಐದಳ'],
      ['ಪಾಠ ೬', [
        { ch: 'ಆ', r: 'ā', w: 'ಆಟ', wr: 'āṭa', e: '⚽', m: 'play' },
        { ch: 'ಈ', r: 'ī', w: 'ಈಚಲ', wr: 'īchala', e: '🌴', m: 'date palm' },
        { ch: 'ಓ', r: 'ō', w: 'ಓಟ', wr: 'ōṭa', e: '🏃', m: 'running' },
        { ch: 'ಣ', r: 'ṇa' },
      ], 'ಆಟ ಆತ ಮಣ ಓಟ ಈತ ಆಯತ ಓರಣ ಓಲಗ ಆವರಣ ಕಣ ಆಗಸ ಕಣಜ ಚರಣ ಆಗಮನ ಈಚಲ'],
      ['ಪಾಠ ೭', [
        { ch: 'ಒ', r: 'o', w: 'ಒಣಮರ', wr: 'oṇamara', e: '🍂', m: 'dry tree' },
        { ch: 'ಹ', r: 'ha', w: 'ಹಯ', wr: 'haya', e: '🐎', m: 'horse' },
        { ch: 'ಔ', r: 'au', w: 'ಔತಣ', wr: 'autaṇa', e: '🍽️', m: 'feast' },
        { ch: 'ಛ', r: 'chha', w: 'ಛಗ', wr: 'chhaga', e: '🐐', m: 'goat' },
      ], 'ಒಣ ಒಳ ಹಯ ಹಣ ಹದ ಛಗ ಛಲ ಹರಣ ಔಡಲ ಔತಣ ಔರಸ ಹಡಪ ಹನನ'],
      ['ಪಾಠ ೮', [
        { ch: 'ಧ', r: 'dha', w: 'ಧನ', wr: 'dhana', e: '💰', m: 'money' },
        { ch: 'ಥ', r: 'tha', w: 'ಪಥ', wr: 'patha', e: '🛤️', m: 'path' },
        { ch: 'ಢ', r: 'ḍha', w: 'ಢಣಢಣ', wr: 'ḍhaṇaḍhaṇa', e: '🔔', m: 'ringing of a bell' },
        { ch: 'ಭ', r: 'bha', w: 'ಭಟ', wr: 'bhaṭa', e: '💂', m: 'soldier' },
      ], 'ಭರ ಧನ ಭವ ಪಥ ಭಟ ಕಥನ ಭರತ ಮಥನ ಭವನ ಭಜಕ ಧಗಧಗ ಥಳಥಳ ಢಣಢಣ ಥಕಥಕ ಆಭರಣ ರಥ'],
      ['ಪಾಠ ೯', [
        { ch: 'ಠ', r: 'ṭha', w: 'ಮಠ', wr: 'maṭha', e: '🛕', m: 'monastery' },
        { ch: 'ಘ', r: 'gha', w: 'ಘಟ', wr: 'ghaṭa', e: '🫙', m: 'pot' },
        { ch: 'ಫ', r: 'pha', w: 'ಫಲ', wr: 'phala', e: '🍇', m: 'fruit' },
        { ch: 'ಝ', r: 'jha', w: 'ಝಳ', wr: 'jhaḷa', e: '🥵', m: 'heat of the sun' },
      ], 'ಘಟ ಝಳ ಮಠ ಫಲ ಹಠ ಘನ ಘಟಕ ಫಲಕ ಪಠಣ ಸಫಲ ಜಠರ ಝಳಝಳ ಫಳಫಳ ಝಣಝಣ ಠಣಠಣ'],
      ['ಪಾಠ ೧೦', [
        { ch: 'ಖ', r: 'kha', w: 'ಖಗ', wr: 'khaga', e: '🐦', m: 'bird' },
        { ch: 'ಋ', r: 'ṛu' },
        { ch: 'ಶ', r: 'sha', w: 'ಶರ', wr: 'shara', e: '🏹', m: 'arrow' },
        { ch: 'ಷ', r: 'ṣha', w: 'ಔಷಧ', wr: 'auṣhadha', e: '💊', m: 'medicine' },
      ], 'ಖಗ ಶರ ಔಷಧ'],
      ['ಪಾಠ ೧೧', [
        { ch: 'ಅಂ', r: 'aṁ', w: 'ಅಂಗಳ', wr: 'aṅgaḷa', e: '🏡', m: 'courtyard' },
        { ch: 'ಅಃ', r: 'aḥ' },
        { ch: 'ಙ', r: 'ṅa' },
        { ch: 'ಞ', r: 'ña' },
      ], 'ಅಂದ ಅಂಗ ಅಂಶ ಅಂಕ ಅಂಜನ ಅಂಗಳ'],
    ],
  },
  // French: for a Grade 2 student whose book is "Nouvel Apprenons le français 0" (Mahitha Ranjit, New Saraswati
  // House). We have its contents page only: the topics and their order follow it, the words and sentences are ours
  // (see docs/syllabus/french-apprenons-0.md). `latin: true` marks a language written in English letters:
  // no transliteration, and its Classes 2 and 3 are accents and letter groups (ACCENTS and JOINED below).
  // r of a letter is its French name, in English spelling, for phones with no French voice.
  fr: {
    name: 'Français', label: 'French', speech: 'fr-FR', font: 'latin', latin: true,
    rows: [
      ['a b c d e', [
        { ch: 'a', r: 'ah', w: 'avion', wr: '', e: '✈️', m: 'aeroplane', x: ['ami', 'arbre'] },
        { ch: 'b', r: 'bay', w: 'ballon', wr: '', e: '🎈', m: 'balloon', x: ['bateau', 'banane'] },
        { ch: 'c', r: 'say', w: 'canard', wr: '', e: '🦆', m: 'duck', x: ['carotte', 'sac'] },
        { ch: 'd', r: 'day', w: 'dent', wr: '', e: '🦷', m: 'tooth', x: ['dix', 'deux'] },
        { ch: 'e', r: 'uh', w: 'escargot', wr: '', e: '🐌', m: 'snail', x: ['elle'] },
      ]],
      ['f g h i j', [
        { ch: 'f', r: 'eff', w: 'fleur', wr: '', e: '🌸', m: 'flower', x: ['fromage', 'feu'] },
        { ch: 'g', r: 'zhay', w: 'gâteau', wr: '', e: '🎂', m: 'cake', x: ['gant'] },
        { ch: 'h', r: 'ash', w: 'hibou', wr: '', e: '🦉', m: 'owl', x: ['huit'] },
        { ch: 'i', r: 'ee', w: 'insecte', wr: '', e: '🐛', m: 'insect', x: ['lit'] },
        { ch: 'j', r: 'zhee', w: 'jus', wr: '', e: '🧃', m: 'juice', x: ['jaune', 'jupe'] },
      ]],
      ['k l m n o', [
        { ch: 'k', r: 'kah', w: 'kiwi', wr: '', e: '🥝', m: 'kiwi' },
        { ch: 'l', r: 'ell', w: 'lune', wr: '', e: '🌙', m: 'moon', x: ['livre', 'lapin'] },
        { ch: 'm', r: 'emm', w: 'maison', wr: '', e: '🏠', m: 'house', x: ['main', 'mer'] },
        { ch: 'n', r: 'enn', w: 'nez', wr: '', e: '👃', m: 'nose', x: ['neuf', 'noir'] },
        { ch: 'o', r: 'oh', w: 'orange', wr: '', e: '🍊', m: 'orange', x: ['oiseau'] },
      ]],
      ['p q r s t', [
        { ch: 'p', r: 'pay', w: 'pomme', wr: '', e: '🍎', m: 'apple', x: ['pain', 'porte'] },
        { ch: 'q', r: 'kew', w: 'quatre', wr: '', e: '4️⃣', m: 'four' },
        { ch: 'r', r: 'air', w: 'robot', wr: '', e: '🤖', m: 'robot', x: ['rouge', 'riz'] },
        { ch: 's', r: 'ess', w: 'soleil', wr: '', e: '☀️', m: 'sun', x: ['sept', 'stylo'] },
        { ch: 't', r: 'tay', w: 'train', wr: '', e: '🚆', m: 'train', x: ['table', 'trois'] },
      ]],
      ['u v w x y z', [
        { ch: 'u', r: 'ew', w: 'usine', wr: '', e: '🏭', m: 'factory', x: ['un'] },
        { ch: 'v', r: 'vay', w: 'vélo', wr: '', e: '🚲', m: 'bicycle', x: ['vache', 'vert'] },
        { ch: 'w', r: 'doo-bluh-vay', w: 'wagon', wr: '', e: '🚃', m: 'railway carriage' },
        { ch: 'x', r: 'eeks', w: 'taxi', wr: '', e: '🚕', m: 'taxi' },
        { ch: 'y', r: 'ee-grek', w: 'yeux', wr: '', e: '👀', m: 'eyes' },
        { ch: 'z', r: 'zed', w: 'zèbre', wr: '', e: '🦓', m: 'zebra', x: ['zéro'] },
      ]],
    ],
  },
};

// Hindi vowels (स्वर), part of Class 1 with the consonants. They are kept apart from LANGS.rows and come after the
// consonant rows in rowsOf(), so the row numbers (and the stars saved against them) from before vowels stay as they were.
// The course (lessonOrder below) teaches them first. Words are the Karnataka Class 1 Hindi book's.
export const VOWELS = {
  hi: [
    ['स्वर १', [
      { ch: 'अ', r: 'a', w: 'अनाज', wr: 'anāj', e: '🌾', m: 'grain', x: ['अनार', 'अमरूद', 'अलमारी'] },
      { ch: 'आ', r: 'ā', w: 'आम', wr: 'ām', e: '🥭', m: 'mango', x: ['आग', 'आलू', 'आसमान'] },
      { ch: 'इ', r: 'i', w: 'इंजन', wr: 'injan', e: '🚂', m: 'engine', x: ['इमली', 'इमारत'] },
      { ch: 'ई', r: 'ī', w: 'ईंट', wr: 'īnṭ', e: '🧱', m: 'brick', x: ['ईख', 'ईद'] },
      { ch: 'उ', r: 'u', w: 'उल्लू', wr: 'ullū', e: '🦉', m: 'owl', x: ['उदय', 'उदर'] },
      { ch: 'ऊ', r: 'ū', w: 'ऊन', wr: 'ūn', e: '🧶', m: 'wool', x: ['ऊख', 'ऊँट'] },
      { ch: 'ऋ', r: 'ṛi', w: 'ऋषि', wr: 'ṛiṣhi', e: '🧘', m: 'sage', x: ['ऋतु'] },
    ]],
    ['स्वर २', [
      { ch: 'ए', r: 'e', w: 'एक', wr: 'ek', e: '1️⃣', m: 'one', x: ['एकतारा', 'एड़ी'] },
      { ch: 'ऐ', r: 'ai', w: 'ऐनक', wr: 'ainak', e: '👓', m: 'glasses', x: ['ऐरावत'] },
      { ch: 'ओ', r: 'o', w: 'ओठ', wr: 'oṭh', e: '👄', m: 'lips', x: ['ओखली', 'ओस'] },
      { ch: 'औ', r: 'au', w: 'औरत', wr: 'aurat', e: '👩', m: 'woman', x: ['औज़ार', 'औषध'] },
      { ch: 'अं', r: 'aṁ', w: 'अंगूर', wr: 'angūr', e: '🍇', m: 'grapes', x: ['अंडा', 'अंगूठी'] },
      { ch: 'अः', r: 'aḥ' },
    ]],
  ],
  kn: [], // (Kannada's vowels are inside its lessons, as the book has them)
  fr: [],
};

// French Class 2: the accents. r is the accent's French name; `say` is what the phone reads out for a sound question
// (è and ê sound alike, so the name is said, not the letter). Not from a textbook.
const ACCENTS = {
  fr: [
    ['é è ê ë', [
      { ch: 'é', r: 'e accent aigu', say: 'e accent aigu', w: 'école', wr: '', e: '🏫', m: 'school' },
      { ch: 'è', r: 'e accent grave', say: 'e accent grave', w: 'zèbre', wr: '', e: '🦓', m: 'zebra' },
      { ch: 'ê', r: 'e accent circonflexe', say: 'e accent circonflexe', w: 'fête', wr: '', e: '🎉', m: 'party' },
      { ch: 'ë', r: 'e tréma', say: 'e tréma', w: 'Noël', wr: '', e: '🎄', m: 'Christmas' },
    ]],
    ['à â ç', [
      { ch: 'à', r: 'a accent grave', say: 'a accent grave' },
      { ch: 'â', r: 'a accent circonflexe', say: 'a accent circonflexe', w: 'gâteau', wr: '', e: '🎂', m: 'cake' },
      { ch: 'ç', r: 'c cédille', say: 'c cédille', w: 'garçon', wr: '', e: '👦', m: 'boy' },
    ]],
    ['î ï ô ù û œ', [
      { ch: 'î', r: 'i accent circonflexe', say: 'i accent circonflexe', w: 'île', wr: '', e: '🏝️', m: 'island' },
      { ch: 'ï', r: 'i tréma', say: 'i tréma', w: 'maïs', wr: '', e: '🌽', m: 'corn' },
      { ch: 'ô', r: 'o accent circonflexe', say: 'o accent circonflexe', w: 'hôpital', wr: '', e: '🏥', m: 'hospital' },
      { ch: 'ù', r: 'u accent grave', say: 'u accent grave', w: 'où', wr: '', e: '❓', m: 'where' },
      { ch: 'û', r: 'u accent circonflexe', say: 'u accent circonflexe', w: 'flûte', wr: '', e: '🎶', m: 'flute' },
      { ch: 'œ', r: 'o et e liés', say: 'e dans l\'o', w: 'œuf', wr: '', e: '🥚', m: 'egg' },
    ]],
  ],
};

// ── Classes ──
// Class 1: the letters: vowels (above) and consonants (NCERT's Class 1 Hindi book, Sarangi, teaches क to ज्ञ in Class 1).
// Class 2: the vowel signs on a consonant (मात्राएँ / ಕಾಗುಣಿತ): का कि की …, one row per sign.
// Class 3: joined letters (संयुक्ताक्षर / ಒತ್ತಕ್ಷರ): doubled ones, then mixed ones.
// The split into classes is our reading of the usual order of teaching, not copied from a textbook: a teacher should check it.
export const CLASS_NAMES = {
  hi: ['वर्णमाला', 'मात्राएँ', 'संयुक्ताक्षर', 'शब्द', 'गिनती', 'वाक्य'],
  kn: ['ವರ್ಣಮಾಲೆ', 'ಕಾಗುಣಿತ', 'ಒತ್ತಕ್ಷರ', 'ಪದಗಳು', 'ಸಂಖ್ಯೆಗಳು', 'ವಾಕ್ಯಗಳು'],
  fr: ['Alphabet', 'Accents', 'Sons', 'Mots', 'Nombres', 'Phrases'],
  en: ['Letters', 'Vowel signs', 'Joined letters', 'Words', 'Numbers', 'Sentences'],
};
// what a class is called in English, by language (French's Classes 2 and 3 are accents and letter groups)
const CLASS_EN = { fr: ['Letters', 'Accents', 'Letter groups', 'Words', 'Numbers', 'Sentences'] };
export const classEn = (lang, c) => (CLASS_EN[langOf(lang)] || CLASS_NAMES.en)[clsOf(c)];
export const CLASSES = 6;
export const clsOf = c => (Number.isInteger(c) && c >= 0 && c < CLASSES ? c : 0);
// what a picture question asks: the first letter of the word, or (Class 3, and any word that has its letter inside,
// like ರಸ for ಸ or बाण for ण) the letter that fills the gap in the word
// The items of Classes 4 and 5 are whole words, so their picture question asks which word the picture (or number) is.
export const askOf = (x, cls) => (cls >= 3 ? 'word' : cls === 2 || (x.w && !x.w.startsWith(x.ch)) ? 'has' : 'start');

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
  // Hindi: from lesson 4, "स्वर और उनकी मात्राएँ", of the Class 6 third-language book (its picture words and word lists)
  hi: [
    ['का', 'कान', 'kān', '👂', 'ear'], ['ना', 'नाव', 'nāv', '⛵', 'boat'], ['गा', 'गाजर', 'gājar', '🥕', 'carrot'], ['चा', 'चाय', 'chāy', '☕', 'tea'],
    ['जा', 'जाल', 'jāl', '🕸️', 'net'], ['बा', 'बादल', 'bādal', '☁️', 'cloud'], ['पा', 'पालक', 'pālak', '🥬', 'spinach'],
    ['कि', 'किताब', 'kitāb', '📖', 'book'], ['गि', 'गिटार', 'giṭār', '🎸', 'guitar'], ['हि', 'हिरन', 'hiran', '🦌', 'deer'], ['दि', 'दिल', 'dil', '❤️', 'heart'],
    ['टि', 'टिकट', 'ṭikaṭ', '🎫', 'ticket'], ['सि', 'सितार', 'sitār', '🪕', 'sitar'],
    ['ची', 'चील', 'chīl', '🦅', 'eagle'], ['खी', 'खीरा', 'khīrā', '🥒', 'cucumber'], ['सी', 'सीढ़ी', 'sīṛhī', '🪜', 'ladder'], ['दी', 'दीवार', 'dīvār', '🧱', 'wall'],
    ['गु', 'गुलाब', 'gulāb', '🌹', 'rose'], ['पु', 'पुलिस', 'pulis', '👮', 'police'], ['कु', 'कुरता', 'kurtā', '👕', 'kurta'], ['दु', 'दुकान', 'dukān', '🏪', 'shop'],
    ['तु', 'तुलसी', 'tulsī', '🌿', 'tulsi_plant'],
    ['दू', 'दूध', 'dūdh', '🥛', 'milk'], ['चू', 'चूहा', 'chūhā', '🐭', 'mouse'], ['सू', 'सूरज', 'sūraj', '☀️', 'sun'], ['जू', 'जूता', 'jūtā', '👞', 'shoe'],
    ['पू', 'पूजा', 'pūjā', '🪔', 'worship'],
    ['गृ', 'गृह', 'gṛih', '🏠', 'house'], ['नृ', 'नृप', 'nṛip', '🤴', 'king'], ['कृ', 'कृषक', 'kṛiṣhak', '🧑‍🌾', 'farmer'],
    ['के', 'केला', 'kelā', '🍌', 'banana'], ['पे', 'पेड़', 'peṛ', '🌳', 'tree'], ['से', 'सेब', 'seb', '🍎', 'apple'], ['रे', 'रेल', 'rel', '🚆', 'train'],
    ['मे', 'मेला', 'melā', '🎡', 'fair'],
    ['पै', 'पैसा', 'paisā', '💰', 'money'], ['थै', 'थैला', 'thailā', '👜', 'bag'], ['बै', 'बैल', 'bail', '🐂', 'ox'], ['तै', 'तैराक', 'tairāk', '🏊', 'swimmer'],
    ['मो', 'मोर', 'mor', '🦚', 'peacock'], ['तो', 'तोता', 'totā', '🦜', 'parrot'], ['गो', 'गोभी', 'gobhī', '🥦', 'cauliflower'], ['रो', 'रोटी', 'roṭī', '🫓', 'roti'],
    ['बो', 'बोतल', 'botal', '🍾', 'bottle'], ['टो', 'टोकरी', 'ṭokrī', '🧺', 'basket'],
    ['पौ', 'पौधा', 'paudhā', '🪴', 'plant'], ['नौ', 'नौ', 'nau', '9️⃣', 'nine'], ['सौ', 'सौ', 'sau', '💯', 'hundred'], ['कौ', 'कौआ', 'kauā', '🐦‍⬛', 'crow'],
    ['चौ', 'चौकीदार', 'chaukīdār', '💂', 'watchman'],
    ['घं', 'घंटा', 'ghanṭā', '🔔', 'bell'], ['पं', 'पंख', 'pankh', '🪶', 'feather'], ['हं', 'हंस', 'hans', '🦢', 'swan'], ['चं', 'चंदा', 'chandā', '🌙', 'moon'],
    ['बं', 'बंदर', 'bandar', '🐒', 'monkey'], ['मं', 'मंदिर', 'mandir', '🛕', 'temple'],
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
      { ch: 'श्र', r: 'shra', w: 'श्रमिक', wr: 'shramik', e: '👷', m: 'worker', x: ['परिश्रम'] },
      { ch: 'स्त', r: 'sta', w: 'बस्ता', wr: 'bastā', e: '🎒', m: 'school bag' },
      { ch: 'स्क', r: 'ska', w: 'स्कूल', wr: 'skūl', e: '🏫', m: 'school' },
      { ch: 'प्र', r: 'pra', w: 'प्रकाश', wr: 'prakāsh', e: '💡', m: 'light' },
      { ch: 'क्र', r: 'kra', w: 'क्रिकेट', wr: 'kriket', e: '🏏', m: 'cricket' },
    ]],
    // from lesson 6, "संयुक्ताक्षर", of the Class 6 third-language book
    ['पाठ ६ के संयुक्ताक्षर', [
      { ch: 'क्त', r: 'kta', w: 'भक्त', wr: 'bhakt', e: '🙏', m: 'devotee' },
      { ch: 'ग्व', r: 'gva', w: 'ग्वाला', wr: 'gvālā', e: '🐄', m: 'cowherd' },
      { ch: 'त्थ', r: 'ttha', w: 'पत्थर', wr: 'patthar', e: '🪨', m: 'stone' },
      { ch: 'थ्व', r: 'thva', w: 'पृथ्वी', wr: 'pṛithvī', e: '🌍', m: 'earth' },
      { ch: 'श्म', r: 'shma', w: 'चश्मा', wr: 'chashmā', e: '👓', m: 'glasses' },
      { ch: 'ष्प', r: 'ṣhpa', w: 'पुष्प', wr: 'puṣhp', e: '🌺', m: 'flower' },
      { ch: 'द्य', r: 'dya', w: 'विद्या', wr: 'vidyā', e: '📚', m: 'learning' },
      { ch: 'द्व', r: 'dva', w: 'द्वार', wr: 'dvār', e: '🚪', m: 'door' },
      { ch: 'द्ध', r: 'ddha', w: 'युद्ध', wr: 'yuddh', e: '⚔️', m: 'war' },
      { ch: 'स्स', r: 'ssa', w: 'रस्सी', wr: 'rassī', e: '🪢', m: 'rope' },
      { ch: 'ट्ट', r: 'ṭṭa', w: 'लट्टू', wr: 'laṭṭū', e: '🪀', m: 'spinning top' },
      { ch: 'न्न', r: 'nna', w: 'अन्न', wr: 'ann', e: '🌾', m: 'food grain' },
    ]],
    // from lesson 5, "'र' की मात्राएँ": रेफ (र् on top: सूर्य) and पदेन (र below: वज्र, ट्रक)
    ['र के रूप: रेफ और पदेन', [
      { ch: 'र्य', r: 'rya', w: 'सूर्य', wr: 'sūrya', e: '☀️', m: 'sun' },
      { ch: 'र्प', r: 'rpa', w: 'सर्प', wr: 'sarp', e: '🐍', m: 'snake' },
      { ch: 'र्व', r: 'rva', w: 'पर्वत', wr: 'parvat', e: '⛰️', m: 'mountain' },
      { ch: 'र्ग', r: 'rga', w: 'मार्ग', wr: 'mārg', e: '🛣️', m: 'road' },
      { ch: 'र्च', r: 'rcha', w: 'खर्च', wr: 'kharch', e: '💸', m: 'spending' },
      { ch: 'ज्र', r: 'jra', w: 'वज्र', wr: 'vajra', e: '💎', m: 'diamond' },
      { ch: 'ट्र', r: 'ṭra', w: 'ट्रक', wr: 'ṭrak', e: '🚚', m: 'truck' },
      { ch: 'ड्र', r: 'ḍra', w: 'ड्रम', wr: 'ḍram', e: '🥁', m: 'drum' },
      { ch: 'भ्र', r: 'bhra', w: 'भ्रम', wr: 'bhram', e: '😵', m: 'confusion' },
    ]],
  ],
  // Kannada: the three ಒತ್ತಕ್ಷರ lessons of the Class 3 second-language book (Part 1), in the book's order and with
  // words from its own lists; then a row of mixed ones (ours, with ಸೂರ್ಯ from the book's ಅರ್ಕ ಒತ್ತು list).
  kn: [
    ['ಪಾಠ ೧', [
      { ch: 'ಜ್ಜ', r: 'jja', w: 'ಮಜ್ಜಿಗೆ', wr: 'majjige', e: '🥛', m: 'buttermilk' },
      { ch: 'ಟ್ಟ', r: 'ṭṭa', w: 'ಬೆಟ್ಟ', wr: 'beṭṭa', e: '⛰️', m: 'hill' },
      { ch: 'ಣ್ಣ', r: 'ṇṇa', w: 'ಕಣ್ಣು', wr: 'kaṇṇu', e: '👁️', m: 'eye' },
      { ch: 'ಬ್ಬ', r: 'bba', w: 'ಕಬ್ಬು', wr: 'kabbu', e: '🎋', m: 'sugarcane' },
      { ch: 'ವ್ವ', r: 'vva', w: 'ತೊವ್ವೆ', wr: 'tovve', e: '🍲', m: 'dal' },
    ]],
    ['ಪಾಠ ೨', [
      { ch: 'ಕ್ಕ', r: 'kka', w: 'ಹಕ್ಕಿ', wr: 'hakki', e: '🐦', m: 'bird' },
      { ch: 'ಗ್ಗ', r: 'gga', w: 'ಹಗ್ಗ', wr: 'hagga', e: '🪢', m: 'rope' },
      { ch: 'ಚ್ಚ', r: 'chcha', w: 'ಹೆಚ್ಚು', wr: 'hechchu', e: '➕', m: 'more' },
      { ch: 'ಡ್ಡ', r: 'ḍḍa', w: 'ಗಡ್ಡ', wr: 'gaḍḍa', e: '🧔', m: 'beard' },
      { ch: 'ದ್ದ', r: 'dda', w: 'ಹದ್ದು', wr: 'haddu', e: '🦅', m: 'eagle' },
      { ch: 'ಪ್ಪ', r: 'ppa', w: 'ಕಪ್ಪೆ', wr: 'kappe', e: '🐸', m: 'frog' },
      { ch: 'ಸ್ಸ', r: 'ssa', w: 'ಬಸ್ಸು', wr: 'bassu', e: '🚌', m: 'bus' },
      { ch: 'ಳ್ಳ', r: 'ḷḷa', w: 'ಬಳ್ಳಿ', wr: 'baḷḷi', e: '🌿', m: 'creeper' },
    ]],
    ['ಪಾಠ ೩', [
      { ch: 'ತ್ತ', r: 'tta', w: 'ಕತ್ತರಿ', wr: 'kattari', e: '✂️', m: 'scissors' },
      { ch: 'ನ್ನ', r: 'nna', w: 'ಚಿನ್ನ', wr: 'chinna', e: '🥇', m: 'gold' },
      { ch: 'ಮ್ಮ', r: 'mma', w: 'ಎಮ್ಮೆ', wr: 'emme', e: '🐃', m: 'buffalo' },
      { ch: 'ಯ್ಯ', r: 'yya' },
      { ch: 'ಲ್ಲ', r: 'lla', w: 'ಕಲ್ಲು', wr: 'kallu', e: '🪨', m: 'stone' },
      { ch: 'ರ್ರ', r: 'rra' },
    ]],
    ['ಬೇರೆ ಅಕ್ಷರದ ಒತ್ತು', [
      { ch: 'ಕ್ಷ', r: 'kṣa', w: 'ಅಕ್ಷರ', wr: 'akṣara', e: '🔤', m: 'letter' },
      { ch: 'ಜ್ಞ', r: 'jña' },
      { ch: 'ಸ್ತ', r: 'sta', w: 'ಪುಸ್ತಕ', wr: 'pustaka', e: '📖', m: 'book' },
      { ch: 'ತ್ರ', r: 'tra', w: 'ಚಿತ್ರ', wr: 'chitra', e: '🖼️', m: 'picture' },
      { ch: 'ದ್ರ', r: 'dra', w: 'ಚಂದ್ರ', wr: 'chandra', e: '🌙', m: 'moon' },
      { ch: 'ರ್ಯ', r: 'rya', w: 'ಸೂರ್ಯ', wr: 'sūrya', e: '☀️', m: 'sun' },
    ]],
  ],
  // French Class 3: letter groups that make one sound. r is the sound in English spelling; `say` is the word the phone
  // reads out for a sound question (the group alone is read letter by letter). Each word has only one of these groups.
  // Not from a textbook.
  fr: [
    ['ou oi ai eu eau', [
      { ch: 'ou', r: 'oo', say: 'loup', w: 'loup', wr: '', e: '🐺', m: 'wolf' },
      { ch: 'oi', r: 'wa', say: 'roi', w: 'roi', wr: '', e: '👑', m: 'king' },
      { ch: 'ai', r: 'eh', say: 'lait', w: 'lait', wr: '', e: '🥛', m: 'milk' },
      { ch: 'eu', r: 'uh', say: 'feu', w: 'feu', wr: '', e: '🔥', m: 'fire' },
      { ch: 'eau', r: 'oh', say: 'bateau', w: 'bateau', wr: '', e: '⛵', m: 'boat' },
    ]],
    ['an on in ui ill', [
      { ch: 'an', r: 'ahn (through the nose)', say: 'gant', w: 'gant', wr: '', e: '🧤', m: 'glove' },
      { ch: 'on', r: 'ohn (through the nose)', say: 'pont', w: 'pont', wr: '', e: '🌉', m: 'bridge' },
      { ch: 'in', r: 'ehn (through the nose)', say: 'lapin', w: 'lapin', wr: '', e: '🐇', m: 'rabbit' },
      { ch: 'ui', r: 'wee', say: 'nuit', w: 'nuit', wr: '', e: '🌃', m: 'night' },
      { ch: 'ill', r: 'ee-y', say: 'fille', w: 'fille', wr: '', e: '👧', m: 'girl' },
    ]],
    ['ch gn qu ph', [
      { ch: 'ch', r: 'sh', say: 'chat', w: 'chat', wr: '', e: '🐱', m: 'cat' },
      { ch: 'gn', r: 'ny', say: 'vigne', w: 'vigne', wr: '', e: '🍇', m: 'vine' },
      { ch: 'qu', r: 'k', say: 'quatre', w: 'quatre', wr: '', e: '4️⃣', m: 'four' },
      { ch: 'ph', r: 'f', say: 'photo', w: 'photo', wr: '', e: '📷', m: 'photo' },
    ]],
  ],
};

// Class 4: words to read, a row per vowel sign, from the textbooks' own word lists: Hindi from lesson 4 ("स्वर और उनकी
// मात्राएँ") of the Class 6 third-language book, Kannada from the two ಗುಣಿತಾಕ್ಷರ lessons of the Class 2 second-language book.
// Each row: [the sign, 'word word:picture:meaning …']. Every word has its row's sign. See docs/syllabus/.
const WORD_ROWS = {
  hi: [
    ['ा', 'कान:👂:ear नाव:⛵:boat गाजर:🥕:carrot नाक:👃:nose गाय:🐄:cow चाय:☕:tea जाल:🕸️:net बादल:☁️:cloud चावल:🍚:rice पालक:🥬:spinach कागज:📄:paper काम घास चार सात बाल छाल मानव चादर काजल बालक जानवर पाठशाला'],
    ['ि', 'किताब:📖:book किसान:🧑‍🌾:farmer गिटार:🎸:guitar हिरन:🦌:deer दिल:❤️:heart टिकट:🎫:ticket विमान:✈️:aeroplane लिफाफा:✉️:envelope दिन तिल सिर पिता किला सितार गिलास चिमटा शिला विधि'],
    ['ी', 'चील:🦅:eagle खीरा:🥒:cucumber सीढ़ी:🪜:ladder दीवार:🧱:wall कीड़ा:🐛:insect दीपक:🪔:lamp गीत:🎵:song बीमार:🤒:ill पीला नीला बीस सीटी दीदी लीची गीदड़ तीतर जीवन पीपल कीचड़'],
    ['ु', 'गुलाब:🌹:rose पुलिस:👮:police गुड़िया:🪆:doll कुरता:👕:kurta दुकान:🏪:shop तुलसी:🌿:tulsi_plant पुल:🌉:bridge चुप:🤫:quiet खुशी:😊:happiness कुटिया:🛖:hut मुनि सुन बुन सुनार लुहार कुमार'],
    ['ू', 'दूध:🥛:milk चूहा:🐭:mouse जूता:👞:shoe पूजा:🙏:worship सूरज:☀️:sun मूली चूड़ी झूला धूल धूप भूख चूना सूरत खूबसूरत दूधवाला'],
    ['ृ', 'वृक्ष:🌳:tree नृप:🤴:king गृह:🏠:house हृदय:🫀:heart मृग कृषक अमृत कृपाण तृण मृदु'],
    ['े', 'केला:🍌:banana पेड़:🌲:tree सेब:🍎:apple शेर:🦁:lion रेल:🚆:train मेला:🎡:fair केतली:🫖:kettle खेल खेत देश जेब बेल रेत सपेरा नेवला लेखक'],
    ['ै', 'तैराक:🏊:swimmer पैसा:💰:money पैर:🦶:foot थैला:👜:bag बैल:🐂:ox मैना भैया सैर चैन मैदान पैदल बैठक बैलगाड़ी'],
    ['ो', 'मोर:🦚:peacock तोता:🦜:parrot गोभी:🥦:cauliflower रोटी:🫓:roti बोतल:🍾:bottle टोकरी:🧺:basket ढोलक:🥁:drum भोजन:🍽️:meal मोती लोग छोटा गोल सोच धोती पोटली मोरनी'],
    ['ौ', 'पौधा:🪴:plant नौ:9️⃣:nine सौ:💯:hundred कौआ:🐦‍⬛:crow मौसम:🌦️:weather चौकीदार:💂:watchman लौकी नौका सौदा मौसी कौन चौथा दौलत तौलिया'],
    ['ं', 'घंटा:🔔:bell शंख:🐚:conch पंख:🪶:feather हंस:🦢:swan झंडा:🚩:flag चंदा:🌙:moon अंडा:🥚:egg अंगूर:🍇:grapes बंदर:🐒:monkey मंदिर:🛕:temple डंडा खंभा अंदर सुंदर मंजन'],
    ['ँ', 'अँगूठी:💍:ring दाँत:🦷:teeth पाँच:5️⃣:five साँप:🐍:snake बूँद:💧:drop आँख:👁️:eye बाँसुरी:🪈:flute ऊँट:🐫:camel आँधी टाँग चाँद पूँछ आँगन'],
  ],
  kn: [
    ['ಾ', 'ಪಾದ:🦶:foot ಬಾಣ:🏹:arrow ಸಾಗರ:🌊:sea ದಾಸವಾಳ:🌺:hibiscus ಕಾನನ:🌳:forest ಸಾಧನ'],
    ['ಿ', 'ಕಿವಿ:👂:ear ಕಿಟಕಿ:🪟:window ವಿಮಾನ:✈️:aeroplane ಹಿಮಾಲಯ:🏔️:Himalaya ಬಿಗಿ'],
    ['ೀ', 'ಬೀಗ:🔒:lock ಚೀಲ:👜:bag ಗೀಜಗ:🐦:weaver_bird ದೀಪಾವಳಿ:🪔:Deepavali ಕೀಲಿ:🔑:key ನೀರಾವಿ'],
    ['ು', 'ಗುಡಿ:🛕:temple ಕುರಿ:🐑:sheep ಬುಗುರಿ:🪀:spinning_top ಗುಡಿಸಲು:🛖:hut ಚುಟುಕು'],
    ['ೂ', 'ಹೂವು:🌸:flower ಮೂಗು:👃:nose ಕೂಸು:👶:baby ಕೂದಲು ಜೂಟಾಟ ಮೂಗುದಾರ'],
    ['ೆ', 'ಗೆಣಸು:🍠:sweet_potato ನೆಗಡಿ:🤧:a_cold ಗೆಳೆತನ:🤝:friendship ಕೆರೆ:🏞️:lake ಹೆಡೆ ನೆಲ'],
    ['ೇ', 'ಮೇಕೆ:🐐:goat ದೇವರು:🙏:god ಜೇನುಗೂಡು:🍯:beehive ನೇಗಿಲು ಕೇಶ'],
    ['ೊ', 'ಕೊಡೆ:☂️:umbrella ದೊರೆ:👑:king ಕೊಳಲು:🪈:flute ಮೊಸಳೆ:🐊:crocodile ಕೊಡ:🏺:pot ಜೊತೆಗಾರ'],
    ['ೋ', 'ಟೋಪಿ:🧢:cap ದೋಣಿ:🚣:boat ಯೋಗಾಸನ:🧘:yoga_pose ಕೋಡಗ:🐒:monkey ಕೋಗಿಲೆ ಜೋಕಾಲಿ'],
    ['ೈ', 'ಕೈ:✋:hand ರೈಲು:🚂:train ಮೈದಾನ:🏟️:playground ಸೈನಿಕ:💂:soldier ಮೈಲಿ'],
    ['ೌ', 'ನೌಕೆ:🚢:ship ಸೌತೆಕಾಯಿ:🥒:cucumber ಚೌಕ ನೌಕರ ಸೌರಭ'],
    ['ೃ', 'ಗೃಹ:🏠:house ಕೃಷಿ:🌾:farming ಮೃಗ:🦌:deer ಮೃಗಾಲಯ:🦁:zoo ಹೃದಯ:🫀:heart ಕೃತಕ ಆಕೃತಿ ಜಾಗೃತಿ'],
    ['ಂ', 'ಚೆಂಡು:⚽:ball ಗೊಂಬೆ:🧸:doll ಅಂಗಳ:🏡:courtyard ಚಂದಿರ:🌙:moon ಚದುರಂಗ:♟️:chess ಜಿಂಕೆ ಕಂದ'],
  ],
  // French: rows by topic, not by vowel sign. The topics and their order follow the contents page of the student's
  // book, "Nouvel Apprenons le français 0" (see docs/syllabus/french-apprenons-0.md): the lesson is in brackets.
  // We have only its contents page, so THE WORDS ARE OURS (standard words for each topic), not the book's lists.
  // The last five rows are extra topics that the book does not have. In a word, _ stands for a space.
  fr: [
    ['Vive la France', 'tour_Eiffel:🗼:Eiffel_Tower drapeau:🇫🇷:flag croissant:🥐:croissant baguette:🥖:baguette coq:🐓:rooster musée:🖼️:museum'], // (0)
    ['Salutations', 'bonjour:🌞:hello,_good_morning salut:🙋:hi au_revoir:👋:goodbye bonsoir:🌆:good_evening bonne_nuit:😴:good_night merci:🙏:thank_you pardon:😅:sorry oui:✅:yes non:❌:no'], // (1)
    ['Mon cartable', 'cartable:🎒:schoolbag livre:📖:book cahier:📓:notebook stylo:🖊️:pen crayon:✏️:pencil règle:📏:ruler ciseaux:✂️:scissors trousse:👝:pencil_case colle:🧴:glue chaise:🪑:chair école:🏫:school'], // (5)
    ['Famille', 'père:👨:father mère:👩:mother frère:👦:brother sœur:👧:sister bébé:👶:baby grand-père:👴:grandfather grand-mère:👵:grandmother oncle:🧔:uncle tante:👩‍🦰:aunt parents:👪:parents'], // (6)
    ['Fruits', 'pomme:🍎:apple banane:🍌:banana orange:🍊:orange raisin:🍇:grapes fraise:🍓:strawberry mangue:🥭:mango citron:🍋:lemon poire:🍐:pear cerise:🍒:cherry ananas:🍍:pineapple'], // (7)
    ['Légumes', 'carotte:🥕:carrot tomate:🍅:tomato pomme_de_terre:🥔:potato oignon:🧅:onion maïs:🌽:corn aubergine:🍆:brinjal concombre:🥒:cucumber chou:🥬:cabbage'], // (7)
    ['Couleurs', 'rouge:🔴:red bleu:🔵:blue vert:🟢:green jaune:🟡:yellow noir:⚫:black blanc:⚪:white marron:🟤:brown violet:🟣:purple rose:🎀:pink'], // (8)
    ['La semaine', 'lundi:1️⃣:Monday mardi:2️⃣:Tuesday mercredi:3️⃣:Wednesday jeudi:4️⃣:Thursday vendredi:5️⃣:Friday samedi:6️⃣:Saturday dimanche:7️⃣:Sunday'], // (9)
    ['Les mois', 'janvier:⛄:January février:💌:February mars:🌱:March avril:☔:April mai:🌷:May juin:🏖️:June juillet:🎆:July août:🏝️:August septembre:🍂:September octobre:🎃:October novembre:🌫️:November décembre:🎄:December'], // (10)
    ['Animaux', 'chat:🐱:cat chien:🐶:dog oiseau:🐦:bird poisson:🐟:fish cheval:🐴:horse vache:🐄:cow lapin:🐇:rabbit souris:🐭:mouse lion:🦁:lion singe:🐒:monkey'],
    ['Nourriture', 'pain:🍞:bread lait:🥛:milk fromage:🧀:cheese eau:💧:water œuf:🥚:egg gâteau:🎂:cake riz:🍚:rice'],
    ['Corps', 'main:✋:hand pied:🦶:foot œil:👁️:eye nez:👃:nose bouche:👄:mouth oreille:👂:ear dent:🦷:tooth jambe:🦵:leg cœur:❤️:heart'],
    ['Maison', 'maison:🏠:house porte:🚪:door lit:🛏️:bed voiture:🚗:car vélo:🚲:bicycle train:🚆:train avion:✈️:aeroplane bateau:⛵:boat clé:🔑:key'],
    ['Nature', 'soleil:☀️:sun lune:🌙:moon étoile:⭐:star pluie:🌧️:rain arbre:🌳:tree fleur:🌸:flower mer:🌊:sea neige:❄️:snow feu:🔥:fire'],
  ],
};
// A word in English letters, for phones with no voice for the language: letter by letter, so it is a help with
// reading and not a dictionary spelling (Hindi drops only the last silent "a": कागज → kāgaj).
const SIGNS = {
  hi: { 'ा': 'ā', 'ि': 'i', 'ी': 'ī', 'ु': 'u', 'ू': 'ū', 'ृ': 'ṛi', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au' },
  kn: { 'ಾ': 'ā', 'ಿ': 'i', 'ೀ': 'ī', 'ು': 'u', 'ೂ': 'ū', 'ೃ': 'ṛu', 'ೆ': 'e', 'ೇ': 'ē', 'ೈ': 'ai', 'ೊ': 'o', 'ೋ': 'ō', 'ೌ': 'au' },
};
const TR = {};
export function translit(lang, w) {
  lang = langOf(lang);
  if (!w || LANGS[lang].latin) return ''; // (French is in English letters already)
  if (!TR[lang]) {
    const one = [...LANGS[lang].rows, ...VOWELS[lang]].flatMap(row => row[1]).filter(x => [...x.ch].length === 1);
    const vowel = new Set(VOWELS[lang].flatMap(row => row[1]).map(x => x.ch));
    if (lang === 'kn') for (const ch of 'ಅಆಇಈಉಊಋಎಏಐಒಓಔ') vowel.add(ch);
    TR[lang] = { cons: Object.fromEntries(one.filter(x => !vowel.has(x.ch)).map(x => [x.ch, x.r.replace(/a$/, '')])), vow: Object.fromEntries(one.filter(x => vowel.has(x.ch)).map(x => [x.ch, x.r])) };
  }
  const { cons, vow } = TR[lang], sign = SIGNS[lang], hi = lang === 'hi';
  const nukta = { 'ड': 'ṛ', 'ढ': 'ṛh', 'ज': 'z', 'फ': 'f' };
  const chars = [...w];
  let out = '';
  for (let k = 0; k < chars.length; k++) {
    const ch = chars[k], nx = chars[k + 1];
    if (ch === ' ') { out += ' '; continue; }
    if (vow[ch]) { out += vow[ch]; continue; }
    if (cons[ch] != null) {
      let c = cons[ch], j = k + 1;
      if (hi && chars[j] === '़') { c = nukta[ch] || c; j++; }
      const after = chars[j];
      if (after === '्' || after === '್') { out += c; k = j; continue; }
      if (sign[after]) { out += c + sign[after]; k = j; continue; }
      const last = j >= chars.length || chars[j] === ' ';
      out += c + (hi && last && out ? '' : 'a');
      k = j - 1;
      continue;
    }
    if (ch === 'ं' || ch === 'ँ') out += 'n';
    else if (ch === 'ಂ') out += 'ṁ';
    else if (ch === 'ः' || ch === 'ಃ') out += 'ḥ';
    else return '';
  }
  return out;
}
// the syllable of a Class 4 word that carries its row's sign (कि in किताब), and three near misses: the same letters
// with other vowel signs or none (की, के, क). Returns null when the word has no such simple syllable.
export function syllableOf(lang, x) {
  lang = langOf(lang);
  if (LANGS[lang].latin) { // French: the first vowel of the word is left out (ch__t: a, e, i or o?)
    const m = x.ch.match(/[aeiouyàâéèêëîïôùûœ]/i);
    if (!m) return null;
    const syl = m[0].toLowerCase() === m[0] ? m[0] : null;
    if (!syl) return null;
    return { syl, wrong: [...(syl === 'e' ? 'aiou' : 'aeiouéè')].filter(v => v !== syl) }; // (not é or è for a plain e: too close)
  }
  const signs = Object.keys(SIGNS[lang]), hi = lang === 'hi', s = x.sign, w = x.ch;
  const C = hi ? '[क-ह]़?' : '[ಕ-ಹ]', H = hi ? '्' : '್';
  const nasal = hi ? 'ंँ' : 'ಂ';
  let syl, base, cur;
  if (nasal.includes(s)) { // the nasal dot: the letter under it, without any vowel sign of its own
    const m = w.match(new RegExp(`(${C}|[अ-औಅ-ಔ])${s}`));
    if (!m) return null;
    syl = m[0]; base = m[1]; cur = s;
    const alts = [base, ...(/[अ-औಅ-ಔ]/.test(base) ? (hi ? ['आ', 'ओ', 'इ'] : ['ಆ', 'ಒ', 'ಇ']) : [base + signs[0], base + signs[2]]), base + (hi ? (s === 'ं' ? 'ः' : 'ं') : 'ಃ')];
    return { syl, wrong: [...new Set(alts)].filter(a => a !== syl) };
  }
  const m = w.match(new RegExp(`((?:${C}${H})*${C})${s}`));
  if (!m) return null;
  syl = m[0]; base = m[1];
  return { syl, wrong: [base, ...signs.filter(z => z !== s).map(z => base + z)] };
}

// Class 5: numbers. Hindi: the number words 1-50 as the Class 6 third-language book spells them (lessons 7 and 24:
// छः, पन्द्रह, अट्ठाईस …), ten to a row. Kannada: 1-50 (below). The "picture" of a number word is the number, in both kinds of digits.
// A language with no entry here has no Class 5 (see classesOf).
const NUMBERS = {
  hi: ('एक दो तीन चार पाँच छः सात आठ नौ दस ग्यारह बारह तेरह चौदह पन्द्रह सोलह सत्रह अठारह उन्नीस बीस ' +
    'इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस ' +
    'इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास').split(' '),
  // Kannada: 1-10, from the counting poem "ಊಟದ ಆಟ" (lesson 3 of the Class 1 first-language book) and its exercises
  // 11-50 are the standard Kannada number words: NOT from a textbook (no KTBS book up to Class 3 that we have lists them),
  // so a teacher should check the spellings
  kn: ('ಒಂದು ಎರಡು ಮೂರು ನಾಲ್ಕು ಐದು ಆರು ಏಳು ಎಂಟು ಒಂಬತ್ತು ಹತ್ತು ' +
    'ಹನ್ನೊಂದು ಹನ್ನೆರಡು ಹದಿಮೂರು ಹದಿನಾಲ್ಕು ಹದಿನೈದು ಹದಿನಾರು ಹದಿನೇಳು ಹದಿನೆಂಟು ಹತ್ತೊಂಬತ್ತು ಇಪ್ಪತ್ತು ' +
    'ಇಪ್ಪತ್ತೊಂದು ಇಪ್ಪತ್ತೆರಡು ಇಪ್ಪತ್ತಮೂರು ಇಪ್ಪತ್ತನಾಲ್ಕು ಇಪ್ಪತ್ತೈದು ಇಪ್ಪತ್ತಾರು ಇಪ್ಪತ್ತೇಳು ಇಪ್ಪತ್ತೆಂಟು ಇಪ್ಪತ್ತೊಂಬತ್ತು ಮೂವತ್ತು ' +
    'ಮೂವತ್ತೊಂದು ಮೂವತ್ತೆರಡು ಮೂವತ್ತಮೂರು ಮೂವತ್ತನಾಲ್ಕು ಮೂವತ್ತೈದು ಮೂವತ್ತಾರು ಮೂವತ್ತೇಳು ಮೂವತ್ತೆಂಟು ಮೂವತ್ತೊಂಬತ್ತು ನಲವತ್ತು ' +
    'ನಲವತ್ತೊಂದು ನಲವತ್ತೆರಡು ನಲವತ್ತಮೂರು ನಲವತ್ತನಾಲ್ಕು ನಲವತ್ತೈದು ನಲವತ್ತಾರು ನಲವತ್ತೇಳು ನಲವತ್ತೆಂಟು ನಲವತ್ತೊಂಬತ್ತು ಐವತ್ತು').split(' '),
  // French 1-50: standard French, not from a textbook. The joined numbers are written with hyphens all through
  // (vingt-et-un: the 1990 spelling; the older one is 'vingt et un').
  fr: ('un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf vingt ' +
    'vingt-et-un vingt-deux vingt-trois vingt-quatre vingt-cinq vingt-six vingt-sept vingt-huit vingt-neuf trente trente-et-un trente-deux trente-trois trente-quatre trente-cinq ' +
    'trente-six trente-sept trente-huit trente-neuf quarante quarante-et-un quarante-deux quarante-trois quarante-quatre quarante-cinq quarante-six quarante-sept quarante-huit quarante-neuf cinquante').split(' '),
};
// Class 6 (Hindi): sentences with one word left out. The grammar points and their order are lessons 8 to 17 of the
// Class 6 third-language book (see docs/syllabus/hindi-third-language.md); the sentences are our own, in the book's
// pattern, so a teacher should check them. Each: 'sentence with __|the word|three wrong words|in English'.
// A language with no entry here has no Class 6.
const SENTENCES = {
  hi: [
    ['मैं हम तू तुम आप', ['मैं छात्र __।|हूँ|है,हो,हैं|I am a student.', '__ रोज़ स्कूल जाता हूँ।|मैं|तुम,हम,आप|I go to school every day.', 'हम दोस्त __।|हैं|हूँ,हो,है|We are friends.',
      'तू पानी पीता __।|है|हूँ,हो,हैं|You drink water.', 'तुम किसान __।|हो|हूँ,है,हैं|You are a farmer.', '__ खेत में काम करते हो।|तुम|मैं,वह,तू|You work in the field.',
      'आप अध्यापक __।|हैं|हूँ,हो,है|You are a teacher.', 'मैं कविता लिखती __।|हूँ|है,हो,हैं|I write a poem.']],
    ['यह ये वह वे', ['यह कलम __।|है|हैं,हूँ,हो|This is a pen.', 'ये पुस्तकें __।|हैं|है,हूँ,हो|These are books.', '__ संतरे हैं।|ये|यह,वह,मैं|These are oranges.',
      '__ तितली है।|वह|वे,ये,हम|That is a butterfly.', '__ फूल हैं।|वे|वह,यह,तू|Those are flowers.', 'वह गाना सुनता __।|है|हैं,हूँ,हो|He listens to a song.',
      'वे कहानी लिखते __।|हैं|है,हूँ,हो|They write a story.']],
    ['मेरा हमारा तेरा तुम्हारा', ['रवि __ भाई है।|मेरा|मेरी,तेरी,हमारी|Ravi is my brother.', 'मीना __ बहन है।|मेरी|मेरा,तेरा,हमारा|Meena is my sister.', 'यह __ घर है।|हमारा|हमारी,मेरी,तेरी|This is our house.',
      '__ नाम क्या है?|तेरा|तेरी,मेरी,हमारी|What is your name?', '__ गाँव कहाँ है?|तुम्हारा|तुम्हारी,मेरी,हमारी|Where is your village?', '__ पाठशाला साफ़ है।|हमारी|हमारा,मेरा,तेरा|Our school is clean.',
      'यह __ कुत्ता है।|मेरा|मेरी,तेरी,तुम्हारी|This is my dog.']],
    ['इसका इनका उसका उनका', ['यह घोड़ा है। __ रंग काला है।|इसका|इनका,इसकी,इनकी|This is a horse. Its colour is black.', 'यह हाथी है। __ शरीर बड़ा है।|इसका|इसकी,इनका,इनकी|This is an elephant. Its body is big.',
      'वह किसान है। __ खेत हरा है।|उसका|उसकी,उनका,उनकी|That is a farmer. His field is green.', 'ये बच्चे हैं। __ स्कूल पास है।|इनका|इसका,इनकी,इसकी|These are children. Their school is near.',
      'वे डॉक्टर हैं। __ अस्पताल बड़ा है।|उनका|उसका,उनकी,उसकी|They are doctors. Their hospital is big.', 'वह लड़की है। __ नाम गीता है।|उसका|उसकी,उनका,उनकी|That is a girl. Her name is Geeta.']],
    ['का की के', ['अनिल गीता __ भाई है।|का|की,के,को|Anil is Geeta\'s brother.', 'यह मोहन __ अलमारी है।|की|का,के,को|This is Mohan\'s cupboard.', 'ये किसान __ बैल हैं।|के|का,की,को|These are the farmer\'s bullocks.',
      'अलमारी __ चाबी मेज़ पर है।|की|का,के,को|The key of the cupboard is on the table.', 'बगीचे में आम __ पेड़ हैं।|के|का,की,को|There are mango trees in the garden.', 'यह हिंदी __ पुस्तक है।|की|का,के,को|This is a Hindi book.',
      'राम श्याम __ मित्र है।|का|की,के,को|Ram is Shyam\'s friend.']],
    ['आया आये आयी आयीं', ['माली खेत से __।|आया|आये,आयी,आयीं|The gardener came from the field.', 'दादाजी बाज़ार से __।|आये|आया,आयी,आयीं|Grandfather came from the market.', 'सीमा पाठशाला से __।|आयी|आया,आये,आयीं|Seema came from school.',
      'चिड़ियाँ पेड़ पर __।|आयीं|आया,आये,आयी|The birds came to the tree.', 'मामाजी गाँव से __।|आये|आया,आयी,आयीं|Uncle came from the village.', 'लड़का घर __।|आया|आये,आयी,आयीं|The boy came home.']],
    ['था थे थी थीं', ['अमर सिपाही __।|था|थे,थी,थीं|Amar was a soldier.', 'रवि और राजू मित्र __।|थे|था,थी,थीं|Ravi and Raju were friends.', 'आशा अच्छी खिलाड़ी __।|थी|था,थे,थीं|Asha was a good player.',
      'रीना और सीमा सहेलियाँ __।|थीं|था,थे,थी|Reena and Seema were friends.', 'लड़का रोज़ खेलता __।|था|थे,थी,थीं|The boy used to play every day.', 'लड़कियाँ झूला झूलती __।|थीं|था,थे,थी|The girls used to swing.']],
    ['ता ते ती', ['सुरेश गाना __ है।|गाता|गाते,गाती,गाना|Suresh sings a song.', 'पंछी आसमान में __ हैं।|उड़ते|उड़ता,उड़ती,उड़ना|Birds fly in the sky.', 'तितली फूल पर __ है।|बैठती|बैठता,बैठते,बैठना|The butterfly sits on the flower.',
      'बंदर केला __ है।|खाता|खाते,खाती,खाना|The monkey eats a banana.', 'लड़कियाँ मैदान में __ हैं।|खेलती|खेलता,खेलते,खेलना|The girls play in the field.', 'अध्यापक पाठ __ हैं।|पढ़ाते|पढ़ाता,पढ़ाती,पढ़ाना|The teacher teaches the lesson.']],
    ['रहा रही रहे', ['बच्चा रोटी खा __ है।|रहा|रही,रहे,रहीं|The child is eating roti.', 'कोयल गीत गा __ है।|रही|रहा,रहे,रहीं|The cuckoo is singing a song.', 'नानाजी आ __ हैं।|रहे|रहा,रही,रहीं|Grandfather is coming.',
      'नीता गाड़ी चला __ है।|रही|रहा,रहे,रहीं|Neeta is driving the car.', 'बच्चे आँगन में खेल __ हैं।|रहे|रहा,रही,रहीं|The children are playing in the courtyard.', 'दुकानदार फल बेच __ है।|रहा|रही,रहे,रहीं|The shopkeeper is selling fruit.']],
    ['जायेगा जायेंगे जायेगी जायेंगी', ['मनोज दुकान __।|जायेगा|जायेंगे,जायेगी,जायेंगी|Manoj will go to the shop.', 'चाचाजी शहर __।|जायेंगे|जायेगा,जायेगी,जायेंगी|Uncle will go to the city.', 'सरिता स्कूल __।|जायेगी|जायेगा,जायेंगे,जायेंगी|Sarita will go to school.',
      'महिलाएँ मेला देखने __।|जायेंगी|जायेगा,जायेंगे,जायेगी|The women will go to see the fair.', 'लड़के खिलौने __।|लायेंगे|लायेगा,लायेगी,लायेंगी|The boys will bring toys.', 'भाई किताब __।|लायेगा|लायेंगे,लायेगी,लायेंगी|Brother will bring a book.']],
  ],
  // French: the grammar points and their order follow the contents page of "Nouvel Apprenons le français 0"
  // (lessons 3 to 9: subject pronouns and introductions, être and adjectives, un/une/des and avoir, le/la/les,
  // -er verbs, aller). The sentences are our own; 'ne … pas' and 'mon ma mes' are not on its contents page.
  fr: [
    ['je tu il elle', ['__ suis indien.|Je|Tu,Il,Nous|I am Indian.', '__ es français ?|Tu|Je,Il,Vous|Are you French?', '__ est petit.|Il|Je,Tu,Nous|He is small.',
      '__ est petite.|Elle|Je,Tu,Vous|She is small.', '__ sommes amis.|Nous|Je,Vous,Ils|We are friends.', '__ êtes professeur ?|Vous|Nous,Tu,Elles|Are you a teacher?', '__ sont grandes.|Elles|Je,Tu,Nous|They are tall.']],
    ['je m\'appelle', ['Je __ Julien.|m\'appelle|t\'appelles,s\'appelle,appelles|My name is Julien.', 'Comment tu __ ?|t\'appelles|m\'appelle,s\'appelle,appelle|What is your name?', 'Il __ Thomas.|s\'appelle|m\'appelle,t\'appelles,appelles|His name is Thomas.',
      'Elle __ Marie.|s\'appelle|m\'appelle,t\'appelles,appelles|Her name is Marie.', 'J\'ai sept __.|ans|an,âge,jour|I am seven years old.', 'J\'habite __ Bangalore.|à|de,le,un|I live in Bangalore.']],
    ['être', ['Je __ content.|suis|es,est,sont|I am happy.', 'Tu __ mon ami.|es|suis,est,sommes|You are my friend.', 'Il __ grand.|est|suis,es,sont|He is tall.',
      'Nous __ à l\'école.|sommes|êtes,sont,est|We are at school.', 'Vous __ en retard.|êtes|sommes,sont,es|You are late.', 'Elles __ petites.|sont|est,sommes,êtes|They are small.']],
    ['petit petite', ['Le chat est __.|petit|petite,petits,petites|The cat is small.', 'La fille est __.|grande|grand,grands,grandes|The girl is tall.', 'Les garçons sont __.|contents|content,contente,contentes|The boys are happy.',
      'Les fleurs sont __.|belles|beau,belle,beaux|The flowers are beautiful.', 'La pomme est __.|verte|vert,verts,vertes|The apple is green.', 'Le livre est __.|noir|noire,noirs,noires|The book is black.']],
    ['un une des', ['C\'est __ chien.|un|une,des,la|It is a dog.', 'C\'est __ voiture.|une|un,des,le|It is a car.', 'Ce sont __ livres.|des|un,une,le|These are books.',
      'J\'ai __ frère.|un|une,des,la|I have a brother.', 'J\'ai __ sœur.|une|un,des,le|I have a sister.', 'Il mange __ pomme.|une|un,des,le|He is eating an apple.', 'Elle a __ stylos.|des|un,une,le|She has pens.']],
    ['avoir', ['J\'__ un chat.|ai|as,a,ont|I have a cat.', 'Tu __ un vélo.|as|ai,a,avez|You have a bicycle.', 'Elle __ dix ans.|a|ai,as,ont|She is ten years old.',
      'Nous __ une maison.|avons|avez,ont,a|We have a house.', 'Vous __ des livres.|avez|avons,ont,as|You have books.', 'Ils __ faim.|ont|a,avons,avez|They are hungry.']],
    ['le la les l\'', ['__ chat est noir.|Le|La,Les,L\'|The cat is black.', '__ maison est grande.|La|Le,Les,L\'|The house is big.', '__ enfants jouent.|Les|Le,La,L\'|The children are playing.',
      '__école est fermée.|L\'|Le,La,Les|The school is closed.', '__ livre est sur la table.|Le|La,Les,L\'|The book is on the table.', '__ pommes sont rouges.|Les|Le,La,L\'|The apples are red.',
      '__ fille chante.|La|Le,Les,L\'|The girl is singing.']],
    ['-er', ['Je __ français.|parle|parles,parlons,parlez|I speak French.', 'Tu __ au football.|joues|joue,jouons,jouez|You play football.', 'Il __ le chocolat.|aime|aimes,aimons,aiment|He likes chocolate.',
      'Nous __ une pomme.|mangeons|mangez,mangent,mange|We are eating an apple.', 'Vous __ bien.|chantez|chantons,chantent,chante|You sing well.', 'Elles __ dans le parc.|jouent|joue,jouons,jouez|They play in the park.']],
    ['ne … pas', ['Je ne suis __ fatigué.|pas|ne,non,et|I am not tired.', 'Il __ mange pas.|ne|pas,non,n\'|He is not eating.', 'Elle __aime pas le lait.|n\'|ne,pas,non|She does not like milk.',
      'Nous ne jouons __.|pas|ne,non,et|We are not playing.', 'Tu __ parles pas anglais.|ne|n\',pas,non|You do not speak English.']],
    ['aller', ['Je __ à l\'école.|vais|vas,va,allons|I go to school.', 'Tu __ au parc.|vas|vais,va,allez|You go to the park.', 'Il __ à la maison.|va|vais,vas,vont|He goes home.',
      'Nous __ au cinéma.|allons|allez,vont,va|We go to the cinema.', 'Vous __ à Paris.|allez|allons,vont,vas|You go to Paris.', 'Elles __ au marché.|vont|va,allons,allez|They go to the market.']],
    ['mon ma mes', ['C\'est __ père.|mon|ma,mes,une|This is my father.', 'C\'est __ mère.|ma|mon,mes,un|This is my mother.', 'Ce sont __ amis.|mes|mon,ma,un|These are my friends.',
      'Où est __ sac ?|mon|ma,mes,une|Where is my bag?', 'Voici __ sœur.|ma|mon,mes,un|Here is my sister.', 'J\'aime __ parents.|mes|mon,ma,un|I love my parents.']],
  ],
};
const DIGITS = { hi: '०१२३४५६७८९', kn: '೦೧೨೩೪೫೬೭೮೯' };
// the classes a language has, as class numbers from 0
export const classesOf = lang => Array.from({ length: CLASSES }, (_, c) => c).filter(c => rowsOf(lang, c).length > 0);

// The rows of a class: [[row name, [items]]]
const ROWS = {};
export function rowsOf(lang, cls = 0) {
  lang = langOf(lang); cls = clsOf(cls);
  const key = lang + cls;
  if (ROWS[key]) return ROWS[key];
  if (cls === 0) return (ROWS[key] = [...LANGS[lang].rows, ...VOWELS[lang]]);
  if (cls === 2) return (ROWS[key] = JOINED[lang]);
  if (cls === 1 && ACCENTS[lang]) return (ROWS[key] = ACCENTS[lang]);
  if (cls === 5) { // sentences: the item's letter (ch) is the whole sentence; ans is the word left out of `blank`
    return (ROWS[key] = (SENTENCES[lang] || []).map(([name, list]) => [name, list.map(t => {
      const [blank, ans, wrong, m] = t.split('|');
      return { ch: blank.replace('__', ans), r: '', blank, ans, wrong: wrong.split(','), m };
    })]));
  }
  if (cls === 4) { // numbers: ten to a row; the item's letter (ch) is the number word, its picture the number
    const words = NUMBERS[lang] || [], rows = [];
    for (let k = 0; k < words.length; k += 10) {
      rows.push([`${k + 1}–${Math.min(k + 10, words.length)}`, words.slice(k, k + 10).map((w, j) => {
        const n = k + j + 1, r = translit(lang, w), own = DIGITS[lang] ? String(n).replace(/\d/g, d => DIGITS[lang][d]) : '';
        return { ch: w, r, w, wr: r, e: own ? `${n} · ${own}` : String(n), m: `number ${n}`, num: n };
      })]);
    }
    return (ROWS[key] = rows);
  }
  if (cls === 3) { // words: the row is named by its sign on क / ಕ; an item's letter (ch) is the whole word
    return (ROWS[key] = WORD_ROWS[lang].map(([sign, spec]) => [LANGS[lang].latin ? sign : (lang === 'kn' ? 'ಕ' : 'क') + sign, spec.split(' ').map(t => {
      const [w0, e, ...m] = t.split(':'), w = LANGS[lang].latin ? w0.replace(/_/g, ' ') : w0, r = translit(lang, w);
      return { ch: w, r, sign, ...(e ? { w, wr: r, e, m: (m[0] || '').replace(/_/g, ' ') } : {}) };
    })]));
  }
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
export const STEPS = ['hear', 'picture', 'gap', 'trace', 'memory'];
// the steps of a lesson: Fill the gap is for Class 1 only (Class 3's picture questions are gap questions already)
// and Class 4 (in a word, the syllable with the row's vowel sign is left out). Class 4 has no Trace: its items are words.
export const stepsOf = cls => (clsOf(cls) === 0 ? STEPS : clsOf(cls) === 3 ? STEPS.filter(a => a !== 'trace') : clsOf(cls) === 4 ? ['hear', 'picture', 'memory'] : clsOf(cls) === 5 ? ['gap'] : STEPS.filter(a => a !== 'gap'));
export const starKey = (lang, cls, set, act) => (cls ? `${lang}:c${cls}:${set}:${act}` : `${lang}:${set}:${act}`);
// row numbers in the order they are taught: in Class 1 the vowels come first, then the consonants
export function lessonOrder(lang, cls = 0) {
  lang = langOf(lang); cls = clsOf(cls);
  const n = rowsOf(lang, cls).length, all = Array.from({ length: n }, (_, i) => i);
  if (cls !== 0 || !VOWELS[lang].length) return all;
  const cons = LANGS[lang].rows.length;
  return [...all.slice(cons), ...all.slice(0, cons)];
}
export function courseOf(lang, cls = 0, stars = {}) {
  lang = langOf(lang); cls = clsOf(cls);
  const acts = stepsOf(cls);
  const lessons = lessonOrder(lang, cls).map((set, n) => {
    const steps = acts.map(a => stars?.[starKey(lang, cls, set, a)] || 0);
    return { n, set, steps, done: steps.every(x => x > 0) };
  });
  const nx = lessons.find(l => !l.done);
  return {
    lessons, acts, total: lessons.length, done: lessons.filter(l => l.done).length,
    next: nx ? { lesson: nx.n, set: nx.set, act: acts[nx.steps.findIndex(x => !x)] } : null,
  };
}

// a Class 3 picture question shows the word with the joined letter left out, together with any vowel sign on it
// (a sign left on its own would show as a dotted circle): पक्षी → प__, ಬೆಕ್ಕು → ಬೆ__, ಚಂದ್ರ → ಚಂ__
export const blankWord = (w, ch) => (w ? w.replace(new RegExp(ch + '[\\u0900-\\u0903\\u093A-\\u094F\\u0C80-\\u0C83\\u0CBC-\\u0CD6]*'), '__') : '');

// ── Fill the gap (Class 1): a word with one of the row's letters left out ──
// Hindi: the book's words for each letter (w and x). Kannada: the lesson's practice words (third item of the row); the
// letter left out is one of that lesson's new letters, so the child looks for it inside the word.
// Returns [{ i (letter index), w }].
const GAPS = {};
export function gapItems(lang, set) {
  lang = langOf(lang);
  const key = lang + ':' + set;
  if (GAPS[key]) return GAPS[key];
  const rows = rowsOf(lang, 0), all = letters(lang, 0), out = [], seen = new Set();
  rows.forEach((row, ri) => {
    if (set >= 0 && set < rows.length && ri !== set) return;
    const mine = all.filter(x => x.row === ri).sort((a, b) => b.ch.length - a.ch.length); // ಅಂ before ಅ
    const add = (x, w) => { if (w && w.includes(x.ch) && !seen.has(w)) { seen.add(w); out.push({ i: x.i, w }); } };
    for (const x of mine) { add(x, x.w); for (const w of x.x || []) add(x, w); }
    for (const w of (row[2] || '').split(' ')) { const x = mine.find(y => w.includes(y.ch)); if (x) add(x, w); }
  });
  return (GAPS[key] = out);
}
// every word the language's Class 1 data knows (a wrong option must not turn a gap word into another real word)
const WORDS = {};
function knownWords(lang) {
  if (!WORDS[lang]) WORDS[lang] = new Set(rowsOf(lang, 0).flatMap(row => [...row[1].flatMap(x => [x.w, ...(x.x || [])]), ...(row[2] || '').split(' ')]).filter(Boolean));
  return WORDS[lang];
}
// a Kannada word with no vowel signs, in English letters (ರಸ → rasa): for phones with no Kannada voice
export function romanOf(lang, w) { return langOf(lang) === 'kn' ? translit('kn', w) : ''; }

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
  const gaps = cls === 0 ? gapItems(lang, set) : cls === 3 ? base.filter(x => syllableOf(lang, x)).map(x => ({ i: x.i, w: x.ch })) : cls === 5 ? base.map(x => ({ i: x.i, w: x.ch })) : [];
  const words4 = cls === 3 ? new Set(all.map(x => x.ch)) : null;
  const known = cls === 0 ? knownWords(lang) : null;
  const mixKinds = gaps.length ? ['hear', 'picture', 'gap'] : ['hear', 'picture'];
  const out = [];
  let last = -1, bag = [], gapBag = [], lastWord = '';
  for (let k = 0; k < n; k++) {
    let qk = kind === 'mix' ? mixKinds[Math.floor(rand() * mixKinds.length)] : kind;
    if (cls === 5) qk = 'gap'; // (Class 6 has one kind of question: the word that fits the sentence)
    if (qk === 'gap' && !gaps.length) qk = 'picture'; // (Classes 2 and 3, or a row with no words)
    let cands = qk === 'picture' ? base.filter(x => x.w) : base;
    if (qk === 'picture' && !cands.length) { // a row with no picture words: ask by sound instead
      qk = 'hear'; cands = base;
    }
    // the wrong options for an answer: Class 2 the same consonant with other vowel signs (की or कि?), otherwise two
    // from the same row, then any. For a word shown with a gap (w), nothing that would make another real word
    // (ಸ__ : ರ or ಮ?) and nothing that is a part or the whole of the answer (ಅ / ಅಂ).
    const wrongFor = (a, w) => {
      const sameBase = a.base ? shuffle(all.filter(x => x.base === a.base && x.i !== a.i), rand) : [];
      let same = shuffle(all.filter(x => x.row === a.row && x.i !== a.i && !sameBase.includes(x)), rand);
      let rest = shuffle(all.filter(x => x.row !== a.row && !sameBase.includes(x)), rand);
      // Kannada lessons build on each other: wrong options are letters taught so far, not ones still to come
      if (cls === 0 && rowsOf(lang, 0)[0].length > 2) rest = rest.filter(x => x.row < a.row);
      if (w && known) {
        const fits = x => !known.has(w.replace(a.ch, x.ch)) && !x.ch.startsWith(a.ch) && !a.ch.startsWith(x.ch);
        same = same.filter(fits); rest = rest.filter(fits);
      }
      // words and numbers (Classes 4 and 5): the other choices come from the same row (the same vowel sign, the same ten)
      return (sameBase.length || cls >= 3 ? [...sameBase, ...same, ...rest] : [...same.slice(0, 2), ...rest, ...same.slice(2)]).slice(0, OPTIONS - 1);
    };
    let a, word = '', wrong;
    if (qk === 'gap') {
      // go through the words in a shuffled order before repeating any, never the same word twice in a row, and pass
      // over a word that leaves too few wrong options (__ರ in lesson 1: ಅರ, ದರ, ಸರ and ಗರ are all words)
      if (!gapBag.length) gapBag = shuffle(gaps, rand);
      const enough = g => cls === 3 || cls === 5 || wrongFor(all[g.i], g.w).length >= OPTIONS - 1;
      let pick = gapBag.findIndex(g => g.w !== lastWord && enough(g));
      if (pick < 0) { const more = shuffle(gaps, rand).find(g => g.w !== lastWord && enough(g)); if (more) { gapBag.unshift(more); pick = 0; } }
      if (pick < 0) pick = Math.max(0, gapBag.findIndex(g => g.w !== lastWord));
      const g = gapBag.splice(pick, 1)[0];
      a = all[g.i]; word = lastWord = g.w;
    } else {
      // go through the letters in a shuffled order before repeating any, and never the same letter twice in a row
      bag = bag.filter(x => cands.includes(x));
      if (!bag.length) bag = shuffle(cands, rand);
      let pick = bag.findIndex(x => x.i !== last);
      if (pick < 0) pick = 0;
      a = bag.splice(pick, 1)[0];
    }
    last = a.i;
    if (qk === 'gap' && cls === 5) {
      const texts = shuffle([a.ans, ...a.wrong], rand);
      out.push({ kind: 'gap', a: a.i, w: word, blank: a.blank, texts, ans: texts.indexOf(a.ans), opts: texts.map((_, i) => i) });
      continue;
    }
    if (qk === 'gap' && cls === 3) {
      // Class 4: the options are syllables (की, कि, के, क), not items, so they travel as text with the place of the answer
      const sy = syllableOf(lang, a);
      const near = shuffle(sy.wrong.filter(t => !words4.has(word.replace(sy.syl, t))), rand).slice(0, OPTIONS - 1);
      const texts = shuffle([sy.syl, ...near], rand);
      out.push({ kind: 'gap', a: a.i, w: word, blank: word.replace(sy.syl, '__'), texts, ans: texts.indexOf(sy.syl), opts: texts.map((_, i) => i) });
      continue;
    }
    wrong = wrongFor(a, qk === 'gap' ? word : qk === 'picture' && askOf(a, cls) === 'has' ? a.w : '');
    // (a very small pool: top up with letters taught so far, then with any other letter)
    for (const x of [...shuffle(all.filter(y => y.row <= a.row), rand), ...shuffle(all, rand)]) { if (wrong.length >= OPTIONS - 1) break; if (x.i !== a.i && !wrong.includes(x) && !x.ch.startsWith(a.ch) && !a.ch.startsWith(x.ch)) wrong.push(x); }
    out.push({ kind: qk, a: a.i, ...(word ? { w: word } : {}), opts: shuffle([a, ...wrong], rand).map(x => x.i) });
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
    if (!rowsOf(st.lang, st.cls || 0).length) { st.cls = 0; st.set = -1; } // (a class the language does not have)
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
    const ok = q.ans != null ? o === q.ans : q.opts[o] === q.a;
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
    question: q ? (() => {
      const A = L[q.a], cls = s.settings.cls || 0, lang = s.settings.lang;
      // a gap question (Fill the gap, or a picture whose letter is inside the word) shows the word with a part left out
      const word = q.kind === 'gap' ? q.w : A.w || '';
      const ask = q.kind === 'gap' ? 'gap' : askOf(A, cls);
      const isPic = word === A.w;
      const hint = cls === 5 ? A.m : cls >= 3 ? A.r || A.m : romanOf(lang, word);
      return {
        n: s.q, total: s.qs.length, kind: q.kind, stage: s.stage,
        opts: q.texts || q.opts.map(i => L[i].ch),
        ...(q.kind === 'hear' ? { say: A.say || A.ch, roman: A.r || A.m || '' }
          : { ask, ...(q.kind === 'picture' || isPic ? { e: A.e, m: A.m } : {}),
            ...(ask === 'has' || ask === 'gap' ? { blank: q.blank || blankWord(word, A.ch), ...(cls === 5 ? {} : { say: word }), hint } : {}) }),
        ...(show ? { right: q.ans != null ? q.ans : q.opts.indexOf(q.a), word: cls >= 3 ? '' : q.kind === 'hear' ? A.w || '' : word,
          wordRoman: (q.kind === 'gap' && !isPic ? romanOf(lang, word) : A.wr) || '', letter: A.ch, roman: A.r } : {}),
        mine: mine ? mine.o : null,
        ...(show && mine ? { ok: mine.ok, pts: mine.pts } : {}),
        answeredCount: Object.keys(s.ans).length,
      };
    })() : null,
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
