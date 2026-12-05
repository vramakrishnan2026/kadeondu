# Handover: Kade Ondu games

Written 4 Dec 2026 by Claude (Anthropic) for the assistant taking over. The owner, **Vinay Ramakrishnan**, has decided that from now on all the games are maintained and enhanced with **ChatGPT**. Everything needed is in this repo; nothing lives only in a Claude chat.

Read this file, then [`AGENTS.md`](../AGENTS.md) (the owner's rules and how he likes to work), then the doc for the game you are about to touch.

## 1. What this is

One web app with eight games behind tabs on the home screen. Friends open a link, type a name, and join or start a room. It installs as a phone app (PWA).

| Tab | What it is | Rules / engine | Screen | Doc |
|---|---|---|---|---|
| Kade Ondu | Last-card game, any number of players, computer players | `public/shared/game.js` | `public/app.js` | `FEATURES.md` |
| Ondu Ruthless | Tougher mode of the card game | `shared/game.js` (mode) + `shared/ruthless.js` | `app.js` | `RUTHLESS.md` |
| Ludo | 2 to 4 players, computer players | `shared/ludo.js` | `app.js` | `LUDO.md` |
| Carrom | 2 or 4 players, physics, sounds | `shared/carrom.js` | `public/carrom.js` | `CARROM.md` |
| Poker School | Texas Hold'em lessons, drills, practice table, AI coach's note. **Play chips only** | `shared/poker.js`, `poker-learn.js` | `public/poker.js` | `POKER.md` |
| Cricket | 3D stadium (three.js), bowling and timing shots, 2 to 8 players in two sides, computer players | `shared/cricket.js` | `public/cricket.js`, `public/cricket3d.js` | `CRICKET.md` |
| Geechu | Draw and guess, 2 to 8 players | `shared/geechu.js` | `public/geechu.js` | `GEECHU.md` |
| Vyanjan | Hindi, Kannada and French for children, with a class room | `shared/vyanjan.js` | `public/vyanjan.js` | `VYANJAN.md`, `docs/syllabus/` |

Plain JavaScript, HTML and CSS. No framework, no build step, no bundler. The one library is three.js for Cricket, already bundled in `public/vendor/three.js` (rebuild only with `tools/build-three.sh`). About 10,500 lines of JavaScript.

## 2. Repo

| | |
|---|---|
| GitHub | `https://github.com/vramakrishnan2026/kadeondu` (**public**) |
| Branch | `main` is the only branch that matters. **Every push to `main` goes live** in about 30 seconds |
| Owner's GitHub user | `vramakrishnan2026` |
| Commit author used so far | `vramakrishnan2026 <noreply@users.noreply.github.com>` |
| Secrets in the repo | None, and it must stay that way (the repo is public) |

Layout:
```
src/worker.js          the server: rooms, lobby, relays (voice, reactions, carrom aim, Geechu drawing), stats, AI calls
public/                the page, served as static files
  index.html app.js style.css config.js sw.js
  shared/*.js          one rules engine per game; the SAME file runs on the server and in tests
  carrom.js poker.js poker-learn.js geechu.js vyanjan.js   screens that are not in app.js
wrangler.jsonc         config for the Worker "kadeondu"
vyanjan/wrangler.jsonc config for the second Worker "vyanjan" (same code, students' address)
tests/                 local stand-in server, Node rule simulations, Playwright screen tests
docs/                  one file per game, plus architecture, deployment, design, changelog, open items
AGENTS.md              the owner's rules for an AI assistant
```

## 3. Hosting

Everything runs on **Cloudflare Workers, free plan**. Full detail, limits and past problems: [`DEPLOYMENT.md`](DEPLOYMENT.md).

| | |
|---|---|
| Cloudflare account | A dedicated account made with the **Kade Ondu Gmail**. Only the owner has the login. An assistant never needs it for normal work |
| Worker 1 | `kadeondu` → **https://kadeondu.goarena.workers.dev** (all games) |
| Worker 2 | `vyanjan` → **https://vyanjan.goarena.workers.dev** (same code; the page shows only Vyanjan there; its own rooms). Set up by the owner in the dashboard with root directory `vyanjan` |
| workers.dev subdomain | `goarena` |
| How deploys happen | Cloudflare **Workers Builds** is connected to the GitHub repo. Push to `main` → `npx wrangler deploy` runs for each Worker. No GitHub Actions, no manual step |
| Room state | Durable Objects `GameRoom` (one per room code) and `Lobby`, SQLite-backed. Migrations in `wrangler.jsonc` are append-only |
| AI | Workers AI binding `AI` (free 10,000 neurons a day), used only by Poker School. Model and daily cap are constants in `src/worker.js` |
| Secret | `STATS_KEY` (password for `/stats.html`), set by the owner in the dashboard. Not in the repo |
| Custom domain | Not done. `goarena.in` is at GoDaddy and points at a **different** Cloudflare account. Do not change its nameservers (see `DEPLOYMENT.md`) |

**Check a deploy** after pushing:
```bash
gh api repos/vramakrishnan2026/kadeondu/commits/<sha>/check-runs --jq '.check_runs[] | "\(.name): \(.status) \(.conclusion)"'
```
`Workers Builds: kadeondu: completed success` means the main site is live. The `vyanjan` Worker has not always reported a check here; if a Vyanjan change matters, ask the owner to look at that Worker's Deployments tab.

## 4. What the new assistant needs from the owner

1. **Write access to the GitHub repo** through ChatGPT's own GitHub connection (for example its coding agent, Codex). The exact steps are on OpenAI's side and were not checked for this note.
2. Nothing else. No Cloudflare login, no API keys: pushing to `main` is the deploy.

Once the new assistant can push, the owner can remove the **Claude** app's access to the repo (GitHub → Settings → Applications). Leave **Cloudflare Workers and Pages** installed: that one does the deploys.

Things only the owner can do: the Cloudflare dashboard, GoDaddy, GitHub app permissions, and testing on real phones.

## 5. How to work on it

1. Branch from `origin/main`, make the change.
2. Start the stand-in and run the tests for what you touched (see [`tests/README.md`](../tests/README.md)):
   ```bash
   cd tests && bash prepare-mock.sh     # http://localhost:8788, drives the real room classes through a mock
   node geechusim.mjs                   # rule simulations: one per game, Node only
   python3 ui_geechu.py                 # screen tests: Python Playwright with Chromium
   ```
   Needs Node 18+ and Python with `playwright` (`pip install playwright && playwright install chromium`). Real Cloudflare cannot run locally without `wrangler dev`; the stand-in is what the tests use.
3. Look at a screenshot for anything visual. The game screen must fit a phone with no scrolling (the UI tests check five sizes).
4. Bump `CACHE` in `public/sw.js` (now `kade-ondu-v41`) when shipped files change, and add new files to `SHELL`.
5. Update the game's doc and `docs/CHANGELOG.md` in the same commit.
6. Commit, push to `main`, check the build, and tell the owner to **close and reopen the game** to get the new version.

Adding a game: copy how Geechu is wired (it is the most recent and smallest): an engine in `public/shared/` with the common interface (`newRoom, addPlayer, removePlayer, startRound, handle, viewFor, summary, timeoutMove, …`), one line in `engineFor` in `src/worker.js`, a `window.KO…` screen file, and the per-game branches in `public/app.js` (search for `geechu`).

## 6. The owner's rules (short form; full text in `AGENTS.md`)

- **Ask before building** when a request is ambiguous, and explain the reasoning behind a fix. He usually answers quick multiple-choice questions.
- **Original names and artwork only.** Never copy UNO/Mattel, skribbl or any other commercial game's name, cards or look.
- **New switches default to off.**
- **Voice notes, emoji reactions and Geechu drawings are relayed, never stored.** Room chat keeps the last 200 messages until the room empties.
- **Poker School is play chips only.** No real money, prizes or gambling links. The AI is sent numbers and lesson titles, never names, and must stay inside the free allowance.
- Never rename the Worker, never edit an existing Durable Object migration.
- He gives short, blunt feedback and expects a visible change plus a screenshot.
- He often works from an Android phone: give phone-friendly, step-by-step instructions.

## 7. What has not been checked

Everything was tested in desktop Chromium at phone sizes against the local stand-in. Be straight with the owner about this list:

- **Cricket** (added 5 Dec 2026) has not been played on a real phone: smoothness, batting timing and the 3D download on mobile data need the owner's check. See `CRICKET.md`.
- **Real phones:** Ludo, Carrom (aiming feel, sounds), Poker School, Ondu Ruthless, Geechu and most of Vyanjan have not been confirmed on a real Android or iPhone by the builder. Voice notes work on the owner's Android; sending from iPhone Safari was fixed but not re-confirmed.
- **Geechu keyboard:** while typing a guess the screen should shrink to word, paper and guess box. Tested only with a pretend keyboard height.
- **Geechu Kannada and Hindi word lists** were written by the builder and not checked by a reader of those languages. (Vyanjan's words, by contrast, come from the school textbooks listed in `VYANJAN.md`.)
- **Carrom sounds** are synthesised and were never heard by the builder. The owner said the first version sounded like bamboo; it was remade from noise bursts and his verdict on the remake is not recorded.
- **Poker School's AI note and session answers** were never read live by the builder.
- **Browser tests sometimes flake on timing.** Re-run before believing a failure.

## 8. Waiting on the owner, and ideas

The running list is [`OPEN-ITEMS.md`](OPEN-ITEMS.md). The main ones:

- **Play Store:** he asked for the procedure (27 Nov). Answered: wrap the site as a Trusted Web Activity (Bubblewrap or PWABuilder), serve `/.well-known/assetlinks.json`, and for a new personal developer account run a closed test with 12 testers for 14 days. Google's rules for apps with chat and voice notes also need terms of use, a privacy policy page, and report and block. None of that is built; he has not said to start.
- **Carrom:** board friction is set to 37 and he called that final. He was offered a host setting for smoothness and has not asked for it. Whether sounds should default to on is open. Coins, pockets and frame corners were redrawn with depth on 28 Nov; no feedback yet.
- **Ludo:** ends when only computer players are left racing; with 3 real players a computer is added. Both were his requests.
- **Geechu:** no "End game" button for the host, no fill bucket.
- **Housekeeping:** the temporary voice test page, unused photos still in the public repo, the `STATS_KEY` secret, the custom domain.

## 9. Things that do not transfer

- **Claude's memory of this project** is not available to another assistant. What mattered is written into `AGENTS.md` and the docs.
- **The friends' intro page** ("Kade Ondu Games Intro") is a private page inside the owner's Claude account, not part of this repo. If it is still wanted, it should be rebuilt in the repo (for example `public/intro.html`).
- **The intro video** for Ludo was a one-off file sent to the owner; it is not in the repo.
- Older commits end with `Co-Authored-By: Claude …` and a Claude session link. Those lines were Claude's attribution; a new assistant should not add them.

## 10. A first message the owner can paste to ChatGPT

> You are taking over the Kade Ondu games repo, `vramakrishnan2026/kadeondu` on GitHub. Read `docs/HANDOFF.md` and `AGENTS.md` first and follow the rules there. Every push to `main` deploys to the live site, so run the tests in `tests/README.md` before pushing. Start by telling me, in a few lines, what you understand the project to be and what you would check first. Don't change anything yet.

## Not covered here

The owner's **rent collection app** (`vramakrishnan2026/rent_collection`) is a separate repo with its own `docs/HANDOFF.md`. It is not a game and was not part of this handover request.
