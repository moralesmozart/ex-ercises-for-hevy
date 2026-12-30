# Ex-ercises for Hevy

You train and you log, but are you getting anywhere? Connect your [Hevy](https://www.hevyapp.com) log and your equipment texts you: what it sees, why it may matter and one thing to try.

- **Still together:** exercises you still do. You're stuck at the same weight, a number looks odd (a 180 kg bicep curl), or your training changed.
- **Exes:** exercises and muscles that slipped out of your training. Bring them back, or snooze them for a month.
- **Set-ups:** you trained with a friend and only they logged it. They send you a link, you put in your own numbers, and you copy the result. No account needed to open one.

Independent, not made by Hevy. The jokes are written in advance, with no AI.

## What works today

The app connects to Hevy, reads the history and builds the chats from it. It is **read-only**: the server only accepts the five read requests listed at the top of `src/worker.js`.

## How it fits together

| Part | Job |
| --- | --- |
| `src/worker.js` | Cloudflare Worker: signs people in with Hevy and passes reads along. Stores and logs no workouts |
| `src/seal.js` | Encrypts the session cookie that holds the Hevy connection |
| `public/js/hevy.js` | Reads the history page by page, then only what changed |
| `public/js/rules.js` | Decides what counts as odd, stuck or an ex |
| `public/js/changes.js` | Notices when the training changed, and compares the exercises that stayed |
| `public/js/after.js` | Looks again after someone tried something, and says what the log shows |
| `public/js/muscles.js` | Knows which exercise works which muscle, and which muscles were forgotten |
| `public/js/link.js` | Packs one workout into a link, and checks a link that comes in |
| `public/js/copy.js` | What each character says |
| `public/js/app.js` | Screens and chats |
| `public/js/avatars.js` | Draws the characters |

The history is kept in the person's own browser. There is no database.

## Set-ups by link

The workout travels inside the link, after the `#`. Browsers don't send that part to a server, so nobody but the people with the link can see it. It holds the date, length, exercise names and working sets of one workout, plus a first name if the sender adds one.

A link can be edited by anyone, so `link.js` treats it as untrusted: it limits the size, drops anything that isn't a sensible number or plain text, and the page shows all of it as text. Set-ups someone opens are kept in their own browser.

## When a training changed

Two or more exercises that came or went within three weeks count as a change, with eight weeks of history before it and at least four weeks since. For the exercises that stayed, the app compares the best sets of the last four sessions before with the last four now, and calls anything within 5% about the same. Even tested one-rep maxes vary by a median of 4.2% ([review](https://pmc.ncbi.nlm.nih.gov/articles/PMC7367986)). After a break of more than four weeks it says it can't tell.

It describes what the log shows. It never says the change was the reason.

## What happened next

When someone picks something to try, the character comes back. After three sessions (four weeks for a changed training) the app counts how many went past the old best of the four sessions before: heavier, or more reps or sets at the same weight. It only says things moved when at least two sessions, and at least half of them, went past it. In a simulated lifter whose reps vary by about one but who isn't improving, that happened in about 6% of cases. The price is caution: with one real extra rep, it says "not yet" more often than not.

After a break of more than four weeks, or ten trainings with too few sessions, it says it can't tell. It never says the idea was the reason. The plan and the answers stay in the person's browser.

Every chat also says what the log can't tell, such as whether you were ill, resting or training somewhere else.

## When you're stuck

The first suggestion is one more rep at the same weight. The American College of Sports Medicine recommends raising the load by 2 to 10% once you can do one or two reps more than planned ([position stand, 2009](https://pubmed.ncbi.nlm.nih.gov/19204579/)).

## Muscles

A muscle becomes an ex after 10 trainings and four weeks without real work, if it was trained at least 6 times before. A muscle that no exercise in the log ever worked gets a "we've never met" chat instead.

Hevy's own primary and secondary muscles come first. `public/js/muscles.js` adds what they leave out and removes what studies don't support:

- A helping muscle counts as half a set, so rows still count for biceps. [Pelland et al. 2024](https://sportrxiv.org/index.php/server/preprint/view/460) (preprint, not peer reviewed)
- Squats and leg presses don't count for hamstrings. [Kubo et al. 2019](https://link.springer.com/doi/10.1007/s00421-019-04181-y) measured squats; applying it to the leg press is our own step
- Hip thrusts count for glutes, not hamstrings. [Plotkin et al. 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10593473/)
- Deadlifts count for the back, glutes, quads and hamstrings. [Martín-Fuentes et al. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7046193/)
- Planks and roll-outs count for abs; back extensions and swings for the lower back. [Oliva-Lozano and Muyor 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7345922/)
- Four weeks, because strength is mostly unaffected by shorter breaks. [Stronger by Science](https://www.strongerbyscience.com/detraining/), a review article

Lines marked "common" in the file are ordinary gym knowledge without a study behind them. The limits of 6 and 10 trainings are ours. None of this is training or medical advice.

## Run it

```sh
npm install
npm test        # rules and server
npm run fake    # the whole app with an invented lifter, no Hevy account needed
```

## Put it online

It deploys to Cloudflare Workers with `npx wrangler deploy`. The Worker must be called `app`, because that is part of the address registered with Hevy.

It needs one secret, `HEVY_CLIENT_SECRET`, added in Cloudflare under the Worker's Settings, Variables and Secrets. Never put it in this repository. Its type must be Secret, not Text: publishing stops with an error if it's missing. Replacing it signs everyone out. `/api/health` says whether the app is ready, and names any setting that is missing.

The Inter font in `public/fonts` is under the SIL Open Font License.
