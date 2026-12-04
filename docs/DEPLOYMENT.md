# Deployment and accounts

## Where things live

| What | Where |
|---|---|
| Code | GitHub `vramakrishnan2026/kadeondu`, branch `main` |
| Hosting | Cloudflare account created with the **dedicated Kade Ondu Gmail** (the owner has the login). Workers free plan |
| Worker name | `kadeondu` (must match `"name"` in `wrangler.jsonc` and the Cloudflare project name) |
| workers.dev subdomain | `goarena` (changed from `kadeondu` on 2026-11-10) |
| Live URL | https://kadeondu.goarena.workers.dev |

## How a deploy happens

Cloudflare **Workers Builds** is connected to the GitHub repo (Worker → Settings → Build):
- Production branch: `main`
- Build command: *(empty)*
- Deploy command: `npx wrangler deploy`
- Preview builds: off (not needed)

**Every push to `main` builds and deploys in about 30 seconds.** Check under Worker → **Deployments** (the newest row should be your commit message, marked Ready).

Deploying by hand (fallback): `npm install`, then `npx wrangler login` (signed in as the Kade Ondu Gmail account), then `npx wrangler deploy`.

### Things that went wrong before, and the fixes
- **Pushes didn't deploy** (the dashboard showed "Manually deployed", plus "This project is disconnected from your Git account"). Fix: Worker → Settings → Build → Disconnect, then Connect again (GitHub, `vramakrishnan2026/kadeondu`, `main`), then push a commit. If the repo isn't listed: GitHub → Settings → Applications → **Cloudflare Workers and Pages** → Configure → add `kadeondu`.
- **After changing the subdomain:** the Domains tab still showed the old `kadeondu.kadeondu.workers.dev` and the browser showed `ERR_SSL_VERSION_OR_CIPHER_MISMATCH`. Fix: redeploy (push a commit), toggle the workers.dev route off and on if needed, and wait 10–30 min for the certificate.
- **An AI assistant pushing to GitHub:** it needs write access to `vramakrishnan2026/kadeondu` through its own GitHub connection, which the owner sets up in that assistant's settings and on GitHub (Settings → Applications). Until 4 Dec 2026 that was the Claude GitHub App; the owner can remove it there once the new assistant can push.

## The second Worker: `vyanjan` (the students' address)
`https://vyanjan.goarena.workers.dev` is a second Worker built from the same repo, for sharing with students: the page
shows only Vyanjan there (`ONLY` in `public/app.js` looks at the first part of the address) and the installed app is
"Vyanjan" (`public/vyanjan.webmanifest`). Its config is `vyanjan/wrangler.jsonc` (name `vyanjan`, code from `../src`
and `../public`, `ONLY_GAME` variable). It has its own rooms, separate from Kade Ondu's.

Set up once in the dashboard (owner): Workers & Pages → Create → import the GitHub repo `vramakrishnan2026/kadeondu` →
project name **vyanjan** → Advanced settings → Root directory (Path) **vyanjan** → deploy command `npx wrangler deploy`
→ Deploy. After that every push to `main` deploys both Workers.
- If the build cannot find the config, clear the root directory and use the deploy command `npx wrangler deploy --config vyanjan/wrangler.jsonc`.
- **Never merge a pull request from Cloudflare that changes `name` in the root `wrangler.jsonc`**: that file belongs to the `kadeondu` Worker.
- Not set there: `STATS_KEY` and the AI binding (the students' address has no stats page and no Poker School AI).

## Custom domain (not done; see OPEN-ITEMS)

`goarena.in` is registered at **GoDaddy** and already uses **Cloudflare nameservers (etta / gerardo .ns.cloudflare.com) in a different Cloudflare account** that runs another project. **Don't change the nameservers at GoDaddy**, or the other project breaks. Options:
1. Import this repo as a Worker in **that** account, then add `"routes": [{ "pattern": "ondu.goarena.in", "custom_domain": true }]` to `wrangler.jsonc`. At the same time, delete or disconnect the Worker in the Kade Ondu account so its builds don't fail.
2. Keep the dedicated account and use a different domain added to it.

## Free plan limits (checked 2026-11-10; resets 00:00 UTC = 05:30 IST)

| Limit | Free plan | What it means here |
|---|---|---|
| Worker requests | 100,000 / day | Page and asset loads are free. Each WebSocket connection is 1 request. Incoming WS messages count 20:1. Outgoing messages and auto-response pings are free |
| Durable Object time | 13,000 GB-s / day | **The real limit.** A room is billed while it's active (turn timer and bots keep it awake). Roughly 25–30 room-hours of active play per day (estimate) |
| SQLite rows written | 100,000 / day | About one save per move, so tens of thousands of moves (~200+ games) |
| Storage | 5 GB | Rooms are tiny |
| CPU | 10 ms per request | Handlers are light |

If a limit is hit, operations of that type fail until the reset. The Workers paid plan (US$5/month) removes this. Watch Worker → **Metrics** and **Durable Objects** usage. Built-in caps: 300 connections per room, 20 computer players per room, 100 rooms listed, 200 people listed.

## Stats password (`STATS_KEY`)

The join stats page (`/stats.html`) only works once a secret called `STATS_KEY` exists. Only the owner can add it:

1. Cloudflare dashboard → **Workers & Pages** → **kadeondu** → **Settings** → **Variables and Secrets** → **Add**.
2. Type: **Secret**. Name: `STATS_KEY`. Value: a password of **12 or more characters** (shorter ones are ignored).
3. **Deploy**. Then open `https://kadeondu.goarena.workers.dev/stats.html` and type the password.

Use the type **Secret**, not plain text: secrets stay in place when GitHub deploys a new version. Never put the password in the repo (it is public). To change it, edit the secret; every device then has to type the new one.

## Workers AI (Poker School's AI note)

The `ai` binding in `wrangler.jsonc` gives the Worker Cloudflare's built-in AI. Nothing needs switching on in the dashboard. The free allowance is 10,000 neurons a day and resets at midnight UTC; on the free plan, requests beyond it fail and the app falls back to its own report. Usage is shown in the Cloudflare dashboard under Workers AI.
