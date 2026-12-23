# Ex-ercises for Hevy

Every exercise you stopped doing is an ex. Connect your [Hevy](https://www.hevyapp.com) log and your equipment starts texting you.

- **Still together:** exercises you still do, annoyed about a blank box, a 180 kg bicep curl, or two months at the same weight.
- **Exes:** exercises that slipped out of your training. Bring them back, or snooze them for a month.
- **Set-ups:** a friend's workout that becomes yours. Sample data only for now.

Independent, not made by Hevy. The jokes are written in advance, with no AI.

## What works today

The app connects to Hevy, reads the history and builds the chats from it. It is **read-only**: the server only accepts the five read requests listed at the top of `src/worker.js`.

## How it fits together

| Part | Job |
| --- | --- |
| `src/worker.js` | Cloudflare Worker: signs people in with Hevy and passes reads along. Stores and logs no workouts |
| `src/seal.js` | Encrypts the session cookie that holds the Hevy connection |
| `public/js/hevy.js` | Reads the history page by page, then only what changed |
| `public/js/rules.js` | Decides what counts as blank, odd or an ex |
| `public/js/copy.js` | What each character says |
| `public/js/app.js` | Screens and chats |
| `public/js/avatars.js` | Draws the characters |

The history is kept in the person's own browser. There is no database.

## Run it

```sh
npm install
npm test        # rules and server
npm run fake    # the whole app with an invented lifter, no Hevy account needed
```

## Put it online

It deploys to Cloudflare Workers with `npx wrangler deploy`. The Worker must be called `app`, because that is part of the address registered with Hevy.

It needs one secret, `HEVY_CLIENT_SECRET`, added in Cloudflare under the Worker's Settings, Variables and Secrets. Never put it in this repository. Replacing it signs everyone out. `/api/health` says whether the app is ready, and names any setting that is missing.

The Inter font in `public/fonts` is under the SIL Open Font License.
