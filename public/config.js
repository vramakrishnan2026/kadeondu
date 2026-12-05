// ─────────────────────────────────────────────────────────────
//  RENAME THE GAME HERE. This is the only file you need to edit.
//  Save, then run:  npx wrangler deploy
// ─────────────────────────────────────────────────────────────
window.GAME_CONFIG = {
  name: 'Kade Ondu',             // shown in the header, browser tab and share message
  callWord: 'Ondu!',             // what you shout on your last card (button text)
  tagline: 'Race to your last card. Anyone with the link can play.',
  credits: 'Created by Vinay Ramakrishnan',   // shown at the bottom of the home screen

  // Game tabs at the top of the home screen. The first one is this game (it uses `name` and `tagline` above).
  // A tab with ready: false shows a "Brewing…" notice with a steaming coffee cup instead of a game.
  // Rename a tab by changing its label. Set ready: true only once that game has been built.
  // (The id 'ludo' is what the room server knows the Ludo game by: don't change it.)
  games: [
    { id: 'ondu', ready: true },
    { id: 'ludo', label: 'Ludo', ready: true, tagline: 'Roll, race and send them home. 2 to 4 players, anyone with the link can play.' },
    // Ondu Ruthless: the tougher version of the card game (rules in shared/game.js, room made by shared/ruthless.js).
    // (The id 'ruthless' is what the room server knows it by: don't change it.)
    { id: 'ruthless', label: 'Ondu Ruthless', ready: true, tagline: 'The card game with the gloves off. Play if you can, stack the draw cards, and 25 cards puts you out.' },
    // Carrom: flick the striker, pocket the coins. (The id 'carrom' is what the room server knows it by.)
    { id: 'carrom', label: 'Carrom', ready: true, tagline: 'Flick the striker and clear your coins. 2 or 4 players, or play the computer.' },
    // Cricket: bowl and bat in a 3D stadium. 2 to 8 players in two sides, or play the computer.
    // (The id 'cricket' is what the room server knows it by: don't change it. Rules are in shared/cricket.js.)
    { id: 'cricket', label: 'Cricket', ready: true, tagline: 'Bowl it where you want, time your shot, clear the rope. 1 v 1 or sides of up to 4, or play the computer.' },
    // Poker School: lessons, drills and practice tables for Texas Hold'em, by level. Play chips only.
    // (The id 'poker' is what the room server knows it by: don't change it. Lessons are in poker-learn.js.)
    { id: 'poker', label: 'Poker School', ready: true, tagline: "Learn Texas Hold'em at your own level. Lessons, drills and practice tables with play chips." },
    // Vyanjan: learn the Hindi and Kannada consonants (and French, added later). Practice on your own, or a class room where everyone answers together.
    // (The id 'vyanjan' is what the room server knows it by: don't change it. Letters and picture words are in shared/vyanjan.js.)
    // Geechu ("scribble" in Kannada): one player draws a word, the others race to guess it. 2 to 8 players.
    // (The id 'geechu' is what the room server knows it by: don't change it. Words and rules are in shared/geechu.js.)
    { id: 'geechu', label: 'Geechu', ready: true, tagline: 'Draw it, guess it. One player draws a word and everyone else races to guess. 2 to 8 players.' },
    { id: 'vyanjan', label: 'Vyanjan', ready: true, tagline: 'Learn Hindi, Kannada and French letters and words: hear them, match pictures, trace them, play memory, or quiz a whole class.' },
  ],

  // The custom Wild +4 effect (photo + laugh). SWITCHED OFF at the owner's request (Nov 2026):
  // with enabled: false the effect never plays and the "Wild +4 laugh animation" setting is hidden.
  // Set enabled: true to bring both back.
  // Swap the picture by replacing public/fx/mani.webp (or point to another file).
  // sound: a sound file to play, false = silent, true = the phone speaks "mwa ha ha"
  drawFourEffect: {
    enabled: false,
    image: 'fx/mani.webp',
    text: 'MWA-HA-HA!',
    sound: 'fx/evil-laugh.mp3',   // your own recording works too, e.g. 'fx/mani-laugh.mp3'
    durationMs: 3000,
  },

  // Reactions (room setting, off by default): ordinary emoji that float up the side of the screen.
  // The ids must match the REACTIONS list in src/worker.js. (Photo stickers were used here until Nov 2026.)
  reactions: [
    { id: 'up',    emoji: '👍', label: 'Thumbs up' },
    { id: 'lol',   emoji: '😂', label: 'Laughing' },
    { id: 'wow',   emoji: '😮', label: 'Surprised' },
    { id: 'sad',   emoji: '😢', label: 'Sad' },
    { id: 'angry', emoji: '😡', label: 'Angry' },
    { id: 'evil',  emoji: '😈', label: 'Evil grin' },
    { id: 'clap',  emoji: '👏', label: 'Clapping' },
    { id: 'fire',  emoji: '🔥', label: 'Fire' },
  ],

  // Colours of the four suits and the app accent
  theme: {
    red: '#e5484d',
    yellow: '#f2b705',
    green: '#2f9e5b',
    blue: '#1f7ae0',
    accent: '#ff6a2b',
    background: '#17171c',
  },
};
