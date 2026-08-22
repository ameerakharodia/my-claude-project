# ScanSnack

A standalone version of the ScanSnack pantry-tracking app: expiry reminders,
AI recipe generation (with ingredients/method separated and nutrition info),
a weekly meal planner with per-meal servings, an AI shopping list, dietary
requirement filters, and a daily calorie log.

This is a small full-stack app:
- **Frontend** — React + Tailwind (built with Vite), in `src/`
- **Backend** — a tiny Express server (`server/index.js`) that holds your
  Anthropic API key and proxies the AI requests, so the key never ships to
  the browser

Data (pantry items, meal plan, dietary prefs, calorie log) is saved in each
visitor's own browser via `localStorage` — there's no shared database, so
everyone who opens the app has their own private data.

---

## 1. Prerequisites

- [Node.js](https://nodejs.org) version 18 or later (check with `node -v`)
- An Anthropic API key — get one at
  [console.anthropic.com/settings/keys](https://console.anthropic.com/settings/keys)
  (you'll need a card on file; this is a pay-as-you-go API key, separate
  from a claude.ai subscription)

## 2. Set up

```bash
# Install dependencies
npm install

# Add your API key
cp .env.example .env
# then open .env and paste your key in place of sk-ant-your-key-here
```

## 3. Run it locally

```bash
npm run dev
```

This starts the Vite dev server (frontend) and the Express server (backend)
together. Open the URL it prints — usually **http://localhost:5173**.

## 4. Run it "for real" (single server, production build)

```bash
npm run build
npm start
```

This builds the frontend into `dist/` and starts one Express server that
serves both the UI and the `/api/claude` endpoint from a single port —
**http://localhost:8787** by default. This is the version you'd deploy.

---

## Sharing it with friends

Running it on your own laptop only works for people on your same network
(and only while your laptop is on). To actually send friends a link that
works from anywhere, deploy it to a small always-on host. Any of these work
well for a project this size, and all have free tiers:

- **[Render](https://render.com)** — connect your GitHub repo, choose
  "Web Service", set the build command to `npm install && npm run build`
  and the start command to `npm start`, and add `ANTHROPIC_API_KEY` as an
  environment variable in its dashboard.
- **[Railway](https://railway.app)** — similar flow: point it at your repo,
  it detects the `npm start` script, add the API key as an environment
  variable.
- **[Fly.io](https://fly.io)** — a bit more manual (uses a `Dockerfile` or
  `fly launch`) but works the same way.

The important part on any host: set `ANTHROPIC_API_KEY` as a server-side
**environment variable** in that platform's dashboard — never commit your
`.env` file or put the key in frontend code. `.gitignore` already excludes
`.env` for you.

Once it's deployed, you'll get a public URL (e.g.
`https://scansnack.onrender.com`) — that's what you send your friends.
Everyone who opens it can use every feature; each person's pantry/log data
stays private to their own browser.

---

## Notes on costs

The recipe generator, shopping list, and weekly meal-prep recipes all call
the Anthropic API, which is billed per use on your API key (not covered by
a claude.ai subscription). Usage from a few people trying out an app like
this is typically very cheap (a small fraction of a cent per request), but
if you're sharing this publicly at any scale, keep an eye on
[console.anthropic.com](https://console.anthropic.com) for usage, and
consider setting a spend limit there.

## Project structure

```
scansnack-app/
├── server/
│   └── index.js        # Express server — holds the API key, proxies AI calls
├── src/
│   ├── main.jsx         # Mounts the app, polyfills window.storage → localStorage
│   ├── App.jsx           # The whole app (pantry, recipes, planner, log)
│   └── index.css         # Tailwind entry
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
└── .env.example
```

## Troubleshooting

- **"Server is missing ANTHROPIC_API_KEY"** — you haven't created `.env`
  yet, or it's missing the key. Re-check step 2.
- **Recipes/shopping list spin forever then error** — check the terminal
  running `npm run dev` / `npm start` for the actual error from Anthropic
  (often an invalid key or no credit on the account).
- **Data disappeared** — `localStorage` is per-browser. Clearing browser
  data, using a different browser, or incognito mode will show an empty
  pantry.
