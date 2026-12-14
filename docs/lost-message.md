# The message that never reached Bob

Alice sent “Hello, Bob!” and saw it on her laptop. Bob's phone showed
“No messages yet” for the whole 30 seconds the test waited. A check of
Alice's screen alone would have passed.

![Screens from the two runs. Bob misses the message when the chat loads history first and receives it when the live stream opens first.](images/lost-message.gif)

The [test](../examples/two-person-chat/qa/recordings/chat.spec.mjs)
keeps Bob on the same page. Refreshing it could fetch the message from
history and hide the bug. The example uses Chromium with Playwright's
desktop and phone profiles.

## Try the fixed chat

Use Node 20 or newer, Git and a **fresh, disposable clone**. The second
part switches one file in this clone. Keep the two terminals in the
same `qa` folder.

```bash
git clone https://github.com/iban-borras/qa-cockpit.git qa-cockpit-demo
cd qa-cockpit-demo/examples/two-person-chat/qa
npm ci
npx --no-install playwright install chromium
npx --no-install qa-cockpit up
npx --no-install qa-cockpit cockpit --no-open
```

Open [the local cockpit](http://localhost:3160) and leave that terminal
running. In the second terminal, play T1 with Bob's responses delayed
by 800 ms. A seeded replay resets the example and runs its setup for you.

```bash
npx --no-install qa-cockpit replay chat --chaos-seed 127 -g T1 --realtime
npx --no-install qa-cockpit down
```

Expect one passing test. Inspect Bob's third step and find the message
on his screen. Look at the time between Alice's click and Bob seeing it.

## Reproduce the old behaviour

In the **disposable clone only**, restore the chat client from the
[parent of the fix](https://github.com/iban-borras/qa-cockpit/commit/a3c77594de8a2627b02463b5820f696d417c913a).
Leave the server, recording and QA Cockpit unchanged.

```bash
git restore --source=a3c7759 -- ../app/public/app.js
npx --no-install qa-cockpit up
npx --no-install qa-cockpit setup chat
npx --no-install qa-cockpit replay chat -g T1
npx --no-install qa-cockpit replay chat --chaos-seed 127 -g T1 --realtime
```

The first replay can pass. In the slow run, look for a failure in
**T1, step 3**. The seed repeats the delays. The machine and browser
still influence the exact order. If both pass, inspect the requests
on each screen and repeat the seeded command.

After the expected failure, stop the demo app and put the current
client back. Stop the cockpit in the first terminal with Ctrl+C.

```bash
npx --no-install qa-cockpit down
git restore --source=HEAD -- ../app/public/app.js
```

## What the two runs showed

These are observed request start times from one pair of local runs
with QA Cockpit 0.17.1, relative to Bob's first request in the table.

| Request | Old chat | Fixed chat |
|---|---:|---:|
| Bob requests history, `GET /api/messages` | 0 ms | +807 ms |
| Alice sends, `POST /api/messages` | +259 ms | +326 ms |
| Bob opens the live stream, `GET /api/events` | +820 ms | 0 ms |

The old client took its snapshot of history before Alice sent and
started listening after she sent. Neither path delivered the message.
[The fix](https://github.com/iban-borras/qa-cockpit/commit/9656dbed40aa40a472fc282f97bd03146a8684ad)
opens the stream first, fetches history once connected and merges messages
by ID. In the fixed run Bob saw the message 486 ms after Alice's click.
Those timings illustrate the sequence. The test only requires that Bob
sees the message exactly once without a refresh.
