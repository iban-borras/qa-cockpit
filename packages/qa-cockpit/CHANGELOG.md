# Changelog

## 0.22.2 (2026-12-31)

- **A note follows its step when the step's title changed, and says
  so.** A note on a step's photo followed only a step of the same title.
  In one project, a step got a click more, «3 · Both look» became «3 ·
  Both look, and «Close»», and three notes to verify showed only their
  old photo, from before the fix: the person took it for not fixed. In
  the same test and of the same person, a step is now followed by its
  words under another number (a step added or taken out before it), or
  else by its number under other words, when those words were not in the
  test before, so a step that moved there is never taken for it. Only
  when one step fits. The post-it says «This step was called «…» before»,
  and `notes <run>` says it under the note. On an action's photo, the
  action must be in the step too.

## 0.22.1 (2026-12-31)

- **A note follows its action when another is added before it.** A note
  on the photo before a click follows into later runs on the photo
  before the same click. The click was known by its place in the step,
  so a new action before it, such as a click to go back, lost the note:
  the later run had no photo for it. The click is now known by its kind
  and its label, and the nth such in the step, so two alike stay apart.
  In one project a note was lost so, and its suite counted «1 open note»
  that no photo showed.
- A person's card counts the notes of earlier runs that have no photo in
  the run on screen, as well as those that follow into it. «Inspect»
  lists them at the top, each opening where it was pinned.
- **The suite's chips of notes take you to them.** «2 to verify» and «1
  open note», on the suite's panel, are buttons now. One opens the first
  such note: its person's inspector at its photo, with its post-it open,
  or where it was pinned when the run on screen has no photo for it. When
  the run on screen shows none of them, because they are on an earlier
  run and do not follow into it, the page goes to the newest run that has
  some first. Closing a note makes the next one the first.

## 0.22.0 (2026-12-30)

- **The list of suites says which have notes to verify.** An agent marks
  a note it fixed «to verify», and the note waits for a person to look.
  Nothing said which suites had such notes, so finding them meant opening
  suite after suite. In one project, 85 notes waited in 11 of 84 suites.
  Each suite in the list now shows «28 to verify», and its open notes, the
  agent's to act on, more quietly: «2 open notes». A chip at the top of
  the list, «To verify», shows only the suites with notes to verify, the
  newest first. The suite's panel and the list of its runs say the same.
  Picking such a suite shows its newest run when the notes follow into
  it, and otherwise the newest run that has some. A report from «Play
  as» counts as a note. Notes pinned before 0.14.0, which could not be
  closed then, are left out of the counts, unless somebody answered one
  or gave it a state since.
- The row picked in a list of suites, runs or steps, and an option
  somebody else changed, are marked by their background alone, with no
  coloured line down the left side.

## 0.21.0 (2026-12-15)

- **A capture lends its frames by its page too.** `sharedFrames`,
  `liveFrame` and `ownFrames` from `qa-cockpit/worker` took a person's
  name. A project's capture code has the page it films, and had to be
  given the name as well. Each now takes the page as well as the name.
  By the page, the frames are that page's, whoever plays on it: a capture
  of a page the person has left for a tab the app opened no longer shows
  on the live view, which shows the tab. When the tab closes, the live
  view shows the page's last frame at once. QA Cockpit's own video capture
  lends its frames by its page now.
- **A note pinned on the live view during a video run knows where the
  page was.** The video's capture passed its frames to the live view
  without their metadata, so a live picture held during `qa-cockpit
  video` had no scroll or window, and its note followed into later runs
  as if the page had not been scrolled. The capture now passes both on.

## 0.20.1 (2026-12-14)

- **On a narrow screen, a card is as wide as the table again.** In 0.20.0,
  a narrow but tall window fitted its one column of cards to its height
  too, and the cards came out narrower than the table, in its middle. A
  screen too narrow for two cards side by side now has one to a row, as
  wide as the table, whatever its height. The cards are also fitted again
  whenever the table's width changes.

## 0.20.0 (2026-12-14)

- **A run says what it does before its recording.** A run from fresh data
  goes through a reset and the suite's setup before its recording, and
  only the recording puts people on screen. In one project, a setup
  imported a whole rulebook for nine minutes. All that time, the cards
  said «No photos in this run», and nothing said why the replay had not
  begun. The header now shows the run's parts, «Reset → Setup 11 of 12 →
  Replay». While the data is prepared, the cards say so and say that the
  photos come with the replay. A setup run on its own, from the cockpit or
  from a terminal, says the same. The CLI tells the cockpit each part as
  it begins.
- **The test going has a clock.** Beside its name, the cockpit shows how
  long the test has taken so far. When earlier green runs of the suite
  know the test, it also shows how long it usually takes, «usually
  ~9 min»: the median of its last five, with a race search's rounds left
  out. The clock turns amber once the test takes much longer.
- **The bar goes by time.** It counted tests, so a nine-minute test held it
  still at 92%. While a part runs and earlier runs know most of its tests,
  each test now weighs what it usually takes, and the test going fills
  its share as its time passes. The count beside the bar is still a count.
- **`full <suite>`: a full run from a terminal.** It runs the reset, the
  setup and the recording as one run, as the cockpit's «Full run» button
  does. Three separate commands made three runs. The setup's run then
  could not tell that a recording came after it. A stale recording is
  refused before the reset, not after the setup. The replay's looks and
  `--allow-stale` go to the replay.
- **A run from another checkout keeps its photos.** A git worktree has its
  own `<out>`, and a run launched from it writes its photos there. The
  cockpit that followed the run from the main folder looked for them in its
  own `<out>`, found none, and dropped them all. In one project, a person
  had «No photos in this run» until the end of a run that had taken 100.
  The CLI now tells the cockpit where its `<out>` is, and the cockpit copies
  each photo into its own run as it arrives.
- **The inspector lists a run's steps as they go.** Its list had only the
  steps with a photo of the person, and a step has none until it ends.
  During a long first step, it read «This person has no photos in this
  run yet», with nothing to show what was going on. The list now has the
  run's tests in order. Under each are the steps begun so far: the
  person's own, the one going, and any step a live picture was held in.
  A click on the step going goes to the live view. Tests still to come
  close the list. A run that took no step photo of the person says so
  above its steps.
- **Notes on the live view.** The tack now works on the live picture too.
  Pressing it holds the picture on screen as a photo of the run, and the
  note goes on exactly what was seen. The photo keeps the step going then,
  the time, the page's address and where it was scrolled to. It sits under
  its step in the list and on the filmstrip. An agent reads it with
  `notes`, as any other: the picture, the copy with the pins, the page and
  the step. In later runs, the note follows to the photo of the same step,
  roughly: the picture was a moment in the step, and the photo is its end.
  A picture held between two steps follows nowhere, and is said to be
  missing.
- **A project's own capture can lend its frames to the live view.**
  Watching a person live takes a screencast of their page. A project that
  films clips with its own screencast had two on one page while somebody
  watched, and the two starve each other of frames. QA Cockpit's own video
  capture already shared its frames. Now a project's capture can too, with
  `sharedFrames`, `liveFrame` and `ownFrames` from `qa-cockpit/worker`.
  `sharedFrames` stops the live view's own screencast if one is going, and
  `ownFrames` gives it back.
- **The cards leave the log in the window.** Since 0.18.0 the cards take
  the table's whole width. Their 16:9 photos grow tall with it, and on a
  laptop the log fell below the window. A card's width now also depends
  on the window's height. The cards leave room for the log's bar when the
  log is folded, and for its bar and smallest box when it is open. If the
  open log would make the cards too small, only its bar stays in the
  window. The column count is the one that gives the widest cards. A card
  never gets narrower than 260 px, so in a window too short for that, the
  page scrolls. On a narrow screen a card is as wide as the table.
- **More room for the table.** The suite's panel starts folded, showing
  its title line and its state. Unfold it once and it stays unfolded. Its
  summary shows the document's own formatting (bold, code), cut to two
  lines; a click shows it whole. Hovering over the name or the logo shows
  which version of QA Cockpit is running.

## 0.19.0 (2026-12-14)

- **One lock per stack, whichever checkout drives it.** Each project's
  lock lived in its own `<out>`. Two checkouts of one project, such as git
  worktrees each with its own `<out>`, drive one stack, and neither saw the
  other's lock. In one project, two agents' runs met on one database that
  way. The lock now lives in a folder of the machine's, `~/.qa-cockpit/locks`
  (or `QA_LOCK_DIR`), one per stack: a compose project by its name, a
  process stack by its address. Another port is another stack, so a copy
  on its own ports keeps its own lock. A stack of the project's own making
  keeps its lock in `<out>`, unless the config gives it a `stack.lockKey`.
  A refusal, `lock`, `lock --json` (`where`, `file`) and the cockpit's
  «In use» name the folder the lock was taken from when it is another.
  Update every checkout together: one on 0.18 and one on 0.19 do not see
  each other's lock.
- **A race search on a development server says so.** `--chaos` slows a
  person's every request, and a development server (Vite, Next.js,
  webpack) sends its code as hundreds of modules, each a request. In one
  project, a page took 28 s to start at +800 ms, and a step failed on its
  own 15 s wait. The search reported that as a possible race. A round now
  notes the development server it saw. When steps failed, the terminal, the
  cockpit and the report say that a page still starting may be the cause,
  and that races are looked for on the built front. The skill says so
  before a search.

## 0.18.0 (2026-12-14)

- **A stale recording is not replayed unless someone asks to review it.
  Scripts and agents need to change.** A suite whose document changed
  after its last stamp, or whose recording was never stamped, now stops
  `replay` with exit 2, before the stack is touched. A green replay of
  such a recording had proved nothing about the tests added to the
  document since, and a CI run could still end green. To review one
  recording, use `replay <suite> --allow-stale`. In the cockpit, confirm
  the dialog, or send `"allowStale":true` with its `full` or `replay`
  action. Check every requirement before you `stamp` it, and keep the
  flag out of unattended runs. Update your project's copy of the skill.
  The cockpit also checks the newest run and the tests covered when a
  person stamps a recording.
- **A group passes over a stale recording and says so.** `replay --tag`
  plays the rest of its suites, names the stale one, and ends with exit 2
  when no suite was red. The group's other suites still report what they
  found, and an unattended run cannot end green if any suite in the
  group has a stale recording. When some suites were passed over, the
  cockpit's group strip names them instead of saying every suite was
  green.
- **A local npm link no longer asks for a reinstall.** A package linked
  from a local folder may carry a newer version than the lockfile says,
  and the check of the dependencies asked for `npm ci` after every version
  change. It now checks that the link points where the lockfile says.
- **A step that fails only in some rounds of `--chaos` is a possible
  race.** The terminal, the cockpit and the report say what the rounds
  showed, not what caused it. For a step that failed in every round, they
  say to look first at the app, the recording, or a slowness it cannot
  take.
- **The table gives the people on screen the room there is.** A single
  card stays centred, at most 840 px wide.
- **The example chat no longer waits four seconds after Bob signs out.**
  The sign-in screen has no language menu, and its language check says
  so instead of timing out.
- **Tests of QA Cockpit itself.** Node tests cover the CLI, the
  dependency check, the lock, timing, notes and HAR cleanup. CI also
  plays the slow phone case and reviews both chat suites through a
  cockpit in Chromium.
- **Both READMEs start with a message lost between two people.** It can be
  reproduced: the walkthrough plays the chat's old and fixed clients with
  the same seed.

## 0.17.1 (2026-12-09)

- **`replay --network`: a call that waited in the browser's queue keeps
  its wait.** The browser's network begins a call only when the page's
  queue lets it. When a page asks for a hundred files at once, as a built
  front does on opening, that can be hundreds of ms after the page asked.
  The start Playwright gives a call was taken as its start, so those calls
  did not seem to begin when their HAR entry did. They kept Playwright's
  time without their queue: 8% of one project's run, and the slowest ones.
  A call is now told by its order among those of its address and by its
  wait for the server and its download, which its HAR entry has from the
  same request. It must begin on the network no sooner than the page asked.
  A call with no such parts to tell it by, such as one from the cache,
  still needs the same start.
- **The inspector leaves the photos where the hand left them.** With the
  inspector open, the filmstrip and the list of steps glided back to the
  photo on screen whenever the inspector drew itself again. That happens
  with each photo of a run going on, and with each piece of news from the
  cockpit. So a person looking through the other photos lost their place.
  Once they scroll either one by hand, it stays where they left it. It
  follows the photo again when they pick one (a click, the arrows, play,
  live), or when the inspector is opened again.

## 0.17.0 (2026-12-07)

- **A phone keeps its touch screen after a step's photo.** On a touch
  screen, Chromium takes a page longer than its window by setting the
  device's size again, and the touch screen was lost on the way: the rest
  of the test went on as with a mouse (`pointer: fine`, no touch points),
  and a suite had to tell it again after each step. It is told again after
  each photo.
- **The cockpit says when a step's photo is painted as with a mouse.** That
  photo itself cannot be taken otherwise in Chromium (one in a window as
  long as the page would stretch what is sized to the window and move what
  is fixed to its foot), so what the app sizes for a finger shows smaller
  there than on the action photos, which are taken at the window. A line
  under it says so, and the frame keeps it (`pointerFine`).
- **Where a request's time went.** Each request of a step keeps its parts
  as the browser tells them: `queued` (waiting in the browser for a free
  connection), `connect` (opening one), `server` (from sent to its first
  byte) and `download`. The inspector says the parts worth saying of a
  step's slowest call («2462 ms (queued 1.9 s, server 448 ms)»), and the
  run report gives them per request, with the server's median and the
  longest queue per endpoint: a call slow because of the calls sent with
  it is no longer read as one slow in its server.
- **`replay --network`: a call's time is its own.** Its time to the last
  byte came from Playwright's record of the same address, the first not
  yet taken; a call that failed before it left (refused, cancelled in its
  queue) has no start, was taken first, and lent its end to a success of
  the same address: 200 ms read as 49 s in one project. A call is now known
  by its address and how many of the same came before it (the order the
  HAR keeps), and its start must agree; one that cannot be told for sure
  keeps Playwright's time, marked `_qaQueueUnknown`, and the report counts
  them.
- **`replay --network`: one folder per test.** A test's HARs went to a
  folder named by its file and its id, so the tests a loop makes with one
  id (a T10 on a phone, a tablet and a desk) wrote over each other, the
  last one kept. The folder now carries the whole title
  (`chat-T1-a-message-reaches-the-other-person-live`, a long one cut with
  a mark of the whole) and the project's name when there are several.
  `network --test T10` still finds them by id, and `--against` matches a
  test by its file and title, so a run from before still compares.

## 0.16.0 (2026-11-30)

- **A note closed leaves the photo.** Resolved or dismissed, its tack goes
  when its post-it is closed, here and where it was pinned: what is left on
  the photos is what is left to look at. Until then the post-it shows the
  state chosen, and «Reopen» takes it back. The inspector's bar says how
  many the run has closed, «2 closed», and shows them again, in grey, while
  it is pressed. Kept as a record as before: `notes --all` prints them
  whole.
- **A post-it's buttons are icons**, their names and what they do in their
  tooltips: with words, they did not fit in every language. Its send
  button sits beside the reply box.
- **«Still there» on a note from an earlier run.** The person who sees in a
  later run that its fix did not hold says so in one click: a line in its
  thread with that run's date, and the words in the reply box with it. A
  note from an earlier run, read only here, always has its reply box now:
  it was the only way to say anything under it, and it only showed once
  somebody had.
- **A reply sent no longer comes back as unsent.** Sent under a note from
  an earlier run, its words stayed in the post-it's reply box when the
  post-it was opened again (the server's copy of the note came while it
  was on its way). What is typed and not sent still stays with its note.
- **A stale recording a person can stamp in the cockpit.** A suite's
  document changed and nobody ran `stamp`: green runs left it «Needs
  re-recording» with no word on why. A run now keeps the hashes of the
  document and the recording it played, and when the newest run of both
  played every test of the recording green, the suite says «Needs a stamp»
  and offers «It is up to date (stamp it)», for a person who checked that
  the recording does all the document says now. Never on its own: a test
  added to the document and not recorded passes green unseen, so the
  button stays away while the document has tests the recording has not
  (or the other way round), and says which. A green replay of a stale
  suite says the same at its end, in the terminal.

## 0.15.0 (2026-11-23)

- Less time getting ready, measured in one project's group of 26 suites,
  where it was nearly half of 133 minutes:
  - **`composeStack` remembers the ports** compose publishes. Each ask
    took half a second and more on Windows, and a project's API helper
    asked for every request: 18 to 24 minutes of the group. A port is
    forgotten when the stack starts, stops or makes containers anew
    through it (`up`, `down`, `run(['restart', …])`), and after 30
    seconds in any case, for a cockpit that lives long while another
    process may restart a stack whose ports a compose file leaves to
    Docker. `stack.compose.url(service, port)` gives one service's
    address, for a helper that wants the backend alone.
  - **A group (`replay --tag`) checks the dependencies, the browser and
    the stack's guard once**, not again in the reset, setup and replay of
    each suite: it tells its steps so, with the token of the lock it hands
    them, which nothing outside the group has. Within one command, each is
    checked once too.
  - **`sessions: { parallel: true }`** (or a number) saves the cast's
    sessions side by side, each in a context of its own, when the app's
    sign-in can run so; one by one is still the default, since a sign-in
    that reads a mail or a code may not.

- A note follows into the later runs of its suite while it is open or to
  verify, so a fix is checked on the run that should show it. It sits on
  the same photo, the same test, step and person, and the same action:
  nothing else is taken for it, and a pin on an action moves with it. Its
  tack is dashed, with a clock, and its post-it says the run it comes
  from; **See where it was pinned** opens its own photo of its own run
  over the inspector, its tack and post-it as they were, to read, change,
  answer or close it in the context it was written in. It stays one note:
  what is done from a later run goes to its own. A note whose photo a run
  does not have, though the run played its test, is listed atop that
  person's steps as not in this run, and opens where it was pinned too.
  `notes <run>` ends with the notes from earlier runs, where each is now
  and where it was pinned. Only the notes pinned since 0.14.0 follow:
  before it nothing could close a note, and a project's earlier ones would
  bury its new runs.
- A report from «Play as» has a state and a thread as a pinned note has.
  On screen with it, the person's note on what went wrong is a post-it of
  its own, with the same ways on (Resolved, Not yet, Dismiss, Reopen) and
  the same reply box. An agent answers under it with `play reply <report>
  "<text>"`, says it fixed it with `play verify`, and closes it only on the
  person's word (`play resolve`, `dismiss`, `reopen`). `play` prints its
  state and thread, `play --list` each report's state, and a report still
  to deal with is kept past `keepRuns`.

- `lock` says in its exit code whether the stack is free: 0 free, 3 in use.
  It said so only in words, and always ended with 0, so an agent's
  `lock && <save a file>` went on with «In use» and saved under somebody's
  run: the hot reload broke it, in one project three times. **A script
  with `set -e` that calls `lock` while the stack is in use now stops
  there.** A command that takes the stack (reset, setup, replay…) and is
  refused because somebody holds it ends with 3 too, and 1 still means it
  broke. `lock --wait [--timeout <s>]` waits until it is free; `lock
  --json` says `{ free, yours, who, command, since, pid }`. A command
  handed the lock (QA_LOCK) finds it free: it is its own.
- `hold [--wait] [--timeout <s>] [--who <name>] -- <command...>` runs a
  command of yours with the stack held, as a run holds it: saving code a
  hot reload serves, a script on the stack's data. A check first and a
  write after left a gap a run could start in. The cockpit shows who holds
  it and what for; the command is handed QA_LOCK, so the qa-cockpit
  commands within go ahead; the lock goes when it ends, however it ends,
  and hold ends with its exit code, or 3 when the stack stayed in use. The
  skill tells agents to read the exit code and to hold the stack for what
  they write.

## 0.14.0 (2026-11-21)

- A note pinned on a photo has a state and a thread. Deleting a note was
  the only way to close one, and what it asked went with it. Now its
  post-it closes it: **Resolved**, or **Dismiss** when it is not a fault
  or is so by a decision, and **Reopen**. A closed note stays on its
  photo, a grey tack with a tick, as a record. Under the note, a thread:
  an agent answers there, with `notes reply <id> "<text>"` to ask what a
  note means or `notes verify <id> "<what changed>"` to say it fixed it,
  and the person replies under it. A fixed note waits, **to verify**,
  with a blue eye on its tack, until the person looks: **Resolved**, or
  **Not yet**, which opens it again for the agent with what is missing.
  The cockpit shows what an agent says at once. An agent closes a note
  only when the person tells it to (`notes resolve`, `notes dismiss`,
  `notes reopen`).
- The post-it shows these only when they mean something: nothing while a
  note is being written; its state's buttons once it is opened again, or
  as soon as somebody answers it; the reply box once there is a
  conversation.
- `notes` prints the newest run with open notes, each with its state, its
  id and its thread; a closed note is one line (`--all`: whole). `notes
  --list` counts each run's notes by state. The badges count the notes
  still to deal with, and a run whose notes are all closed is no longer
  kept past `keepRuns`.
- Two changes to a run's notes at once, a page saving what is typed and an
  agent replying, no longer write over each other.
- Esc on a post-it no longer closes the whole inspector: Chromium let a
  page keep its dialog open only a few times in a row, and the third Esc
  closed it.

## 0.13.2 (2026-11-17)

- When the cockpit, `doctor` or a run puts `node_modules` back as the
  lockfile says, and that changes QA Cockpit's own version, it says so. A
  newer version installed without being saved (`npm install --no-save`)
  was quietly taken back to the lockfile's by the next command, and the
  cockpit restarted on the old one. It now says «QA Cockpit is 0.13.0 now,
  as package-lock.json says; it was 0.13.1», and how to keep the newer one
  (`npm install -D qa-cockpit@0.13.1`, or the project's own manager). The
  skill says how to update the package so the project keeps it.

## 0.13.1 (2026-11-17)

- A person who follows a tab the app opens (`cockpit.register('alice',
  tab)`) no longer breaks the step when the app closes that tab. Closed
  while the step's photo waited for it, the tab ended the step with
  `Cannot read properties of undefined (reading 'page')`, which Playwright
  told in place of the test's own error. The person is now back on their
  page before the tab, and the step's photo shows it; the end of a step
  never fails a test. The tab's clicks were lost, and the photos of its
  actions with them: they now go with the person's step, and so does the
  photo of the click that opened it. A step whose person's only page
  closes stays open, and its next actions are photographed. The skill
  tells how to follow a tab.

## 0.13.0 (2026-10-27)

- A page that reloads without the test asking is told. A development
  server reloads every page open on it when one of the app's files is
  saved, and somebody editing the app while a suite runs reloads the
  replay's pages in the middle of a step: one waiting for a button the
  reload took away failed minutes later, with a timeout and nothing to say
  why. Now the step has an amber circular arrow in the inspector, a line
  under its photo with when and at which address (and, on a failed step,
  what that may mean), a line in the run report, and `replay` lists them
  at its end. Chromium tells which navigations the page itself asked for,
  so the test's own `page.reload()` is never told, and the app needs
  nothing. The skill tells the healer to look for them before a verdict.

## 0.12.1 (2026-10-26)

- The photo before an action waits for its target to be enabled (or
  editable, for a field filled), as the action itself does. A dialog's
  confirm button, disabled until the dialog's content had come, was
  photographed as soon as it showed, with the dialog still empty, and
  clicked only once it had filled: the photo was not what the person had
  before them as they acted. It now is, and the action's timing is the
  same, since Playwright waited for it anyway.

## 0.12.0 (2026-10-26)

- A passed step's photo waits for what its last action asked for. A
  dialog opened at a step's end, its content asked for a moment after the
  click, was photographed empty, and looked like a bug in the app. Before
  the photo, each person the step names now waits until their page has
  made no call of the app's for a moment (fetch, XHR, a script loaded on
  demand: Playwright sees them in the browser, whatever the app is written
  in) and shows none of its «still loading» marks (`[aria-busy=true]`, an
  indeterminate progress bar, and the project's own in
  `photos.settle.busy`), at most 2.5 s. A wait that reaches that limit
  takes the photo all the same and says so: an amber hourglass on the step
  in the inspector's list, a line under the photo with the calls still
  going, and the run report. A wait long enough to notice is said with the
  step's time. A call that never ends (a long poll, a stream) is not waited
  for once it has lasted, nor again after a wait gave up on it; the
  config's `photos.settle.ignore` leaves out others (analytics, a poll).
  The photos before each action never wait, nor a failed step's: they show
  the screen as it was. Nor do the races' rounds (`--chaos`), where time is
  what is tried. `replay --no-settle`, or `photos: { settle: false }` in the
  config, takes every photo at once, as before. A step where nothing loads
  waits a quarter of a second. In every language.
- The inspector's playing stops at a frame picked by hand: a photo in the
  strip, a step in the list, the arrows or ⏮ ⏭. Playing went on from
  there, and the photo you wanted to look at was gone a second later.
  Placing a note stops it too, so the note stays on the photo it was for.

## 0.11.0 (2026-10-17)

- The inspector's list flags a step where the page said something went
  wrong (its console's errors, what it threw), in red with how many: the
  line under the photo told them, but nothing in the list did. The box
  under the photo copies whole, from a button at its corner: each line
  uncut, and every page error in full. And Ctrl+C (⌘C) copies what is
  selected there, as the inspector's own C key had taken it to hide the
  clicks. In every language.
- A page older than the cockpit that answers it tells so by the page's own
  files too, not only by the version: a cockpit restarted on other page
  files of the same version (an unreleased change, a package packed
  again) is seen as newer, and the page reloads itself as soon as nobody
  is using it, at the same suite and run, as it did on a new version. Its
  banner now says it will, and has a «Reload now» button for when the
  page is in use (an inspector or a menu open keeps it waiting).
- The run options are the cockpit's, no longer each browser's: visible
  windows, a container, and the looks (accessibility, other languages,
  real time, changes, races, with its rounds and its languages). The same
  in every page, kept as they were left, and an agent reads and changes
  them as a person does: `qa-cockpit options` (`--languages ca,es`,
  `--chaos 5`, `--no-<option>`, `--off`...) or `/api/options`. Every open
  page sees a change at once, its boxes ticking themselves; one made by
  somebody else (an agent, another browser) lights the options button
  until the page opens it, which then says who changed what and marks
  those options. A page keeps the options it had before, given to the
  cockpit the first time. And the run button names the looks its run will
  take («Full run · accessibility · languages CA», «Full run · races ×3»):
  a search for races left on by a run days before showed nowhere.
- An option that cannot be taken now says why where it is found: the
  cockpit's own tooltip over the whole option, quick («Off while «Races
  between people» is on», then the long reason), and a small amber «i» at
  its end that shows there is a reason, which the keyboard reaches and
  screen readers read. It lived only in a native tooltip on a greyed
  option, which nobody hovered and no key reached: under the looks a
  search for races does without, and under «Visible windows» on a desktop
  nobody sees. In every language.
- With more than five suites, the suite picker orders them by name (by
  where they stand, as always) or by their last run, the most recent
  first, to find the ones just played among many; the choice is kept. A
  tag's suites keep the order its group plays them in.

## 0.10.2 (2026-10-15)

- The pill of a run the page follows no longer names the suite it shows:
  the page is on it, its title right above. It says who ran it, when it
  knows, and the way back («Run by Claude · back to «Chat»», or «Back to
  «Chat»»); its tooltip, why the page is there.
- An inspector opened during a run leaves its live view when the run ends:
  it goes to the person's last photo, and lets go of the live picture. It
  stayed «Live» beside «Run finished», and the person's card kept its own
  «Live» badge for as long as the inspector was open. That badge now shows
  only while a run goes.
- The languages look reads each screen's own language, instead of taking
  the suites' for every screen. A suite whose people use the app in
  another language (a demo filmed in English, in an app whose suites play
  in Catalan) had its English photos labelled as Catalan, its «English»
  photos were the same screen again, and the suites' own language was
  never photographed. A screen's language is its `<html lang>`, or what the
  config's new `languages.current({ page, person })` says; the screen is
  looked at in the asked languages but its own, and in the suites' own
  when it is another, then changed back to its own. `switchTo` is told
  `back: true` then: a config that took the suites' language to mean
  «back» should go where it is asked. The tab of a step's own photo names
  its language; `languages check` starts from the screen's own too.
- The README opens with the new presentation video (70 s), its poster the
  cockpit itself.

## 0.10.1 (2026-10-13)

- On Windows, a stack that is one process (`processStack`) no longer opens
  windows, and its output reaches `stack.log` again. It was started
  detached, so with no console, and every console program under it opened
  one of its own and wrote there: the shell that runs `python` or `npm`,
  then the stack's own children (an API, Vite), each in a window that
  stayed open while the stack lived, its output lost when it closed. Now a
  small launcher starts it with a console that has no window, which its
  children share, and writes what they all say into the log. Measured in a
  project with a Python stack on Windows 11; the skill says what can still
  open a window (the stack's own script).
- The pill of a run the page follows («Following …, run by … · back to …»)
  goes when that run ends; it stayed, and the next run elsewhere showed its
  own pill beside it. A group's run keeps it through all its suites.
- The suite picker's «Hide the ones with no setup» shows only while some
  suite has none; it comes back, as it was left, with the next one.
- With less motion asked for, the octopus waves twice as slow as usual
  instead of four times: at that pace it looked out of breath.

## 0.10.0 (2026-10-10)

- Tags: groups of suites, in one file beside them, `<suites>/tags.json`,
  each with what it is for and its suites in the order they play. Out of the
  suites' documents, so a tag never makes a recording look stale. The
  suite's panel puts its tags on and takes them off (a chip each, and «+
  tag» with the ones there are); the suite picker shows them; an agent edits
  the file, or runs `qa-cockpit tags` (every tag and what is wrong in the
  file), `tags add <tag> <suite>...`, `tags remove` and `tags about`.
- `replay --tag <tag>`: a tag's suites one after another, each as a full
  run (reset, setup, replay) with the looks asked for (`--changes`, `--a11y`,
  `--languages`...), a run of its own in the cockpit. The first that fails
  stops the rest, to look at it; `--keep-going` plays every one, to see how
  far a problem reaches. A suite that cannot play is passed over, and said;
  the end lists each one, and the cockpit shows it under each of the
  group's runs, a click from each. In the cockpit, the suite picker shows a
  tag's suites, numbered in the order they play, and plays its group,
  «Stop at the first failure» on unless taken off, and the page goes with
  each suite as it begins. The skill tells an agent how to propose a tag
  strategy for all the suites.
- A run that begins elsewhere (an agent's, from a terminal) is followed by
  the page while nobody is using it: a minute without a hand on it, or the
  page out of sight, and nothing open over it (an inspector, a note, a
  menu, a dialog). A pill says whose run it follows and takes the page
  back to the suite it was on. A person using the page sees the «is
  running» pill, as before.
- A run can be deleted by hand, from the run picker: a trash on the run
  under the pointer (or the Delete key), a word first on what goes with it
  (its photos, traces and notes, for good), never the run going now. A run
  with notes was kept forever, past `keepRuns`: a record of a moment, it
  goes when nobody needs it.
- The inspector's list reads in the filmstrip's order: a step's name heads
  its actions and goes to the first, each action with the window just
  before it, and last «When done», the step's own photo, at the step's
  time. The row lit moves down as the photos go forward; the step's row
  came first and showed its end, and its actions went back in time.
- `languages.names` in the config: what the cockpit calls a language no
  browser names (tlh, a house variant), `{ tlh: 'Klingon' }` or a name by
  the cockpit's language (`{ tlh: { en: 'Klingon', ca: 'klingonià' } }`).
  The run's options, a step's photo in each language, the run report and
  the CLI say the config's name, else the browser's, else the code; the
  page showed the bare code. `languages check` lists the codes the browser
  cannot name and the config does not.
- The languages a run looks at are one field under its option, folded to
  the codes chosen («CA DE ES + 2»); unfolded, every language of the app
  by its code, as the cockpit's own menu lists them, the suite's own
  first. The boxes in a row took a line each few languages, in the
  config's order.
- A page older than the cockpit that answers it (the cockpit restarted on
  a newer version while the page stayed open) reloads by itself as soon as
  nobody is using it, at the same suite and run; until then it asks to be
  reloaded, rather than to restart a cockpit already restarted. The
  «restart the cockpit» banner stayed after the restart until F5. A page
  opened before this version still keeps it: after upgrading, reload the
  open cockpit pages once.
- `--in-docker` says, before the container starts, when the lockfile takes
  a dependency from a file or a folder outside the repository (a package
  tried from a tarball elsewhere on the disk): the container sees only the
  repository, and its npm install failed on it deep in npm's words. A group
  says it once, before its first suite.
- The stack's badge says «restarting», in amber, while the run going now
  resets it, rather than «stopped» in red: a full run's reset read as an
  alarm.
- `stamp` writes its header in the recording's own line endings: on a
  CRLF recording it wrote it with LF, and left the file mixed.

## 0.9.0 (2026-10-09)

- The cockpit in fourteen languages: to Catalan, English and Spanish come
  Chinese (simplified), French, German, Hindi, Italian, Japanese, Polish,
  Portuguese (Brazil), Russian, Turkish and Ukrainian. The menu lists them
  by code, each by its own name and by its name in the one in use, and
  scrolls when the window is short. On the first visit the page speaks the
  first of the browser's languages it has (pt-PT finds pt-BR); a language
  picked in the menu stays.
- A sentence that counts takes its language's plural form (1, 2–4 and 5 or
  more in Russian, Ukrainian and Polish; 0 like 1 in French, Portuguese and
  Hindi), from the browser's own rules: every count on the page, photos,
  tests, requests, rounds and notes among them. A label the page quotes
  (what a click pressed, what an accessibility problem names) takes the
  language's own quotation marks, and a list of names its own «and».
- Each language is a file of its own (`src/server/public/i18n/`). A sentence
  a language does not have yet is said in English, and
  `scripts/i18n-check.mjs` lists what each one is missing, and any
  placeholder lost on the way.
- One run button, which does what the suite needs now and says it: a
  replay when the stack's data is as the suite's setup left it; the full
  run (reset, setup, replay) when it is not, with the reason in its
  tooltip (a replay spent it, somebody played by hand, another suite's
  setup, or nothing known); a reset and setup («Reset + Setup») for a suite
  played by hand. Its arrow holds the other runs, only those the suite can
  take: a replay only with a setup, a setup alone only right after a reset.
  A suite with no setup has no run button, and its panel says what to ask
  an agent. The four buttons, some always dead, are gone.
- The changes from an earlier run are a tag: green «No changes», or orange
  with what changed, a click away from the first step that changed in the
  inspector. The run to compare with is picked from a list like the run
  picker's, each run with its time, its tests and its status, by mouse or
  keyboard.
- `languages.ready({ page, person })`, optional in the config: before each
  step's look in other languages, whether its screen can be changed now. It
  may wait (for a «Saving…» to turn «Saved»), or return or throw why not (a
  dialog open, a field with the cursor), and that step is skipped with its
  screen untouched; the look goes on at the next one. Before, a refusal
  from `switchTo` counted as a change made, and a screen that moved by
  itself meanwhile stopped the look for the rest of the run.
- The look in other languages takes a step's screen once its words stand
  still a moment (up to 2 s; a clock that never stops is taken as it is),
  and `languages check` once the first page's requests are over and its
  words still for a second: a page still filling in no longer reads as one
  that did not come back the same.
- The end of a run lists the steps not looked at in other languages with
  their reason, the project's or the change's, no longer as «the control
  out of reach».
- A replay with `--changes` no longer ends red after a green run on
  Windows: Node aborted on its way out (libuv's `UV_HANDLE_CLOSING`
  assertion) when the CLI exited while the comparison's browser and
  sockets were still closing.
- The photos of sessions saved again in a run (`Sessions`) are no longer a
  change: they are the cockpit's own sign-in, in a run only when the saved
  sessions were old.
- The suite picker's list stays inside the window: with one run button the
  picker sits near its right edge, and the list moves left as far as it
  must.
- Runs of a suite started in the same minute are named to the second, in
  the run picker, the list of runs to compare with and the strip of
  changes; a run the cockpit no longer keeps, by its time rather than its
  id. In the list of runs to compare with, a run's own changes (from yet
  another run) are left out.

## 0.8.0 (2026-10-09)

- `replay --a11y`: each step's screen is looked at for accessibility as its
  photo is taken, in Chromium's own accessibility tree, as a screen reader
  reads it. Four rules, few and sure: a button, a link or a tab with no
  name; a field with no label; an image with no text alternative; a control
  the keyboard cannot reach. Each problem is told once a run, where it first
  shows. In the cockpit it is a box on that step's photo, numbered as in the
  list under it, with a badge on the step and a dot on its thumbnail, and a
  switch to hide them. At the end of the run it is a list in the terminal
  (the step, the person, the element as `button#close.icon
  [data-testid=close]`) and a section in the run report. In the cockpit, an
  option of the run. It needs the cockpit, and its time goes with the
  cockpit's own, said apart from the step's. Not a full audit: no
  contrast, no focus order.
- `replay --languages`: each step's screen in the app's other languages
  too, while the suite plays in its own (its recording finds things by
  their words). The project's agent writes in the config how a person
  changes the language, with the app's own control (`languages.switchTo`,
  as a recording would), and tries it with `languages check`: each
  language and back on one screen, whether the words change, whether the
  page loads again, whether it comes back the same, with photos. In a run
  the change is not the step's (no marks, no photos of its actions,
  nothing in the trace); against the suite's own language it finds the
  texts that no longer fit their box, the page grown wider than the
  window, and the translation keys left on the screen. In the cockpit, a
  tab per language over each step's photo (the `I` key goes through
  them), with those in fuchsia; at the end, a list in the terminal, and
  each language's photo in the run report. A step whose control is out
  of reach is skipped, and said; a screen that does not come back word for
  word stops the look for the rest of the run, which goes on in its own
  language. Only when asked, and in the languages asked for: the
  config's `priority` ones (every other one unless it names them), or
  `--languages fr,de`; in the cockpit, the run's option, with the
  languages to choose under it, kept in the browser. The example app
  speaks English, Catalan and Spanish now.
- `replay --realtime`: how long what one person does takes to reach
  another's screen. When a step ends for somebody who did nothing since
  another person acted (that step or the one before, in the same test),
  the hand-off is measured from that action, on the browser's own clock
  (Chromium's network events, the page's screen changes): sent (the first
  request or WebSocket message), received (the first message pushed to
  the other page by WebSocket or server-sent events that carries the words
  its steps quote, as «Hello, Bob!»; with none quoted, the first but a
  stream's own welcome; or its first answer), seen (the first words
  changed on its screen, the quoted ones when there are). Words seen that
  no pushed message carried say «not live», with the answer they likely
  came with: a person slowed by a round of `--chaos` no longer had their
  own stream's welcome taken for the other's message. In the cockpit, a teal
  badge on the step and a line under its photo; at the end, a list in the
  terminal, and each hand-off in the run report. An option of the run in
  the cockpit.
- `replay --chaos [N]`: races between people. The recording plays in
  round 0, as it is, then in N rounds (3 unless said), each from fresh
  data (reset, then the suite's setup), each person slowed in their own
  way by the round's seed: every
  request of theirs waits longer for its answer (Chromium's network
  conditions), what is pushed to their page reaches the app later and in
  order (WebSocket messages, server-sent events), their page runs slower
  (CPU). The rounds are compared step by step: a step that passes in some
  and fails in others is a race, and the terminal lists each with the
  rounds it failed in, how each person was slowed there and its error; a
  step that fails in every round is said apart, as not a race. Each
  round's log and what they found stay in `<out>/chaos/`; the command ends
  red when a round failed. `--chaos-seed <n>` plays one round again, from
  fresh data and slowed the same way, with any look (`--realtime`, say).
  `together`, a fixture like the cast, starts several people's actions at
  once; in a round, each at the offset its seed says. In the cockpit, an
  option of the run with the rounds to play; each round is a run of its
  own, with its seed in the run picker and each person's slowness in the
  inspector, and a strip under the run says what the rounds found, each
  round a way to its run and each failed one a button to play it again.
  The cockpit's history (`cockpit.keepRuns`) counts a search as one run,
  all its rounds together, so its failed round is not the first to go.
  If round 0, with nobody slowed, fails, the suite fails with no slowness
  and the search stops there. With the cockpit, each round is compared
  with round 0: a round that passed and still changed is a near miss,
  said in the terminal and marked in orange in the strip.
- `replay --changes [run]`: changes from an earlier run. When the run
  ends, each step is compared with the same step of the newest green run
  before it made the same way, or of the run named, aligned by test, step
  and person: its photos and its actions' (in the project's Chromium, small
  and with a tolerance; what changed is a box on this run's photo, what was
  taken out a line where it was, and what something above pushed down or
  up is said, not boxed), its requests by endpoint (new, gone, another
  status, more or fewer calls) and its page's errors. In the cockpit, an
  option of the run, kept on once switched on: a strip under the run says
  with which run and how much changed, and compares with another green one
  when picked; a changed step has an orange dot, its photo orange boxes and
  a line under it; the run picker counts them, and the run report has a
  section. `qa-cockpit changes [run]` says it in the terminal (`--against`,
  `--json`), kept in the run (`changes.json`). What changes by itself is
  left out with selectors (`changes.mask` in the config).
  Every step of a run notes its page's errors (console errors, what it
  threw), in the inspector and the run report.
- Reports from «Play as». The window a person plays in is followed as a
  run is: each of their actions (a click, a field typed in, Enter or
  Escape, an option picked) with the window just before it, from a
  screencast kept for a few seconds, so the window is never slowed; the
  page's requests and errors. A strip under the run says who plays, what
  they did since the last report and the errors their page met, with the
  window as it is now. «Make a report» asks what went wrong and turns it
  into a run of kind «play»: steps in a suite's words («4 · Bob: types
  «hola» in «Message»»), each with its photos, requests and page errors,
  then each window as it was when reported, with the note as its error.
  `qa-cockpit play` prints it for an agent (`--list`, every one kept).
  What is typed is kept, to be typed again, but never what went in a
  password's field, a card's, a code's or a token's.
  The strip's «×» drops what the windows did, with no report. A person's
  first action by hand notes the stack's data as played: the Replay button
  asks, and the CLI warns, as after a replay. A run of somebody who plays
  in a window asks first, the window being the run's very session.
- «Play as» is off for the people the run going now plays, and for
  everybody while a reset or a renewal of the saved sessions goes: the
  window would open from the very session the run is using, so what was
  done there the run's person would have done (a sign-out signed the run
  out), and the run, for its part, renewed or cleared the session under
  the window. The button says why, and `open <person>` refuses the same.
  Somebody the run does not play may still open a window, after the word
  of warning the cockpit already gave.
- The example chat lost a message sent while a person's live stream was
  still opening, their history already loaded: the race finder's first
  search found it, with Bob 800 ms behind. It opens the stream first now,
  loads the history once the stream is open, and puts each message in its
  place by its id, so everybody sees the server's order.
- The run's options are as tall as the window lets them, scrolled inside
  when they are more (each look added one), and the rounds of a search are
  a select under its option (3 unless chosen).
- A run started from the page is followed, even when an older run was on
  screen: whoever starts one is there to watch it.
- Tooltips wait for a hand that stays, a second, and the next one a moment:
  a pointer crossing the page showed one after another.
- A step's languages are labelled «Languages:» before their tabs, which
  lost the tooltip that showed between them; the run's option lists every
  language of the app, the suite's own first, always on (its recording
  finds the buttons by their words).
- A run says the looks it took, in the run picker, the line under it and
  the run report: «Full run · languages ca, es · real time». A look at the
  other languages is no second run, and nothing showed it had been taken.
- The run picker counts every test a run ran: a full run (reset, setup and
  the recording) said «5 of 3 tests pass», its setup's tests passed against
  its recording's count.

## 0.7.4 (2026-10-07)

- «Play as» opens on a device of the project's own. It named the device the
  person last played on, and looked that name up in Playwright's list only:
  a size a recording gave as an object (CritKeep's «Escriptori 1600 × 900»)
  was «No device named … in Playwright's list», and no window opened. A name
  is now looked up among the sizes the project's runs played too
  (`devices.json`), and a name that is nobody's opens the person's usual
  device instead of nothing.
- The octopus waves while a run goes even when the system asks for less
  motion (`prefers-reduced-motion`). Windows asks for it when its
  «Animation effects» are off, often a company's default and nobody's
  choice: there the logo stood still, and the cockpit looked idle in the
  middle of a run, while the favicon waved on. The wave is how the cockpit
  says a run is going, so it stays, gentler: four times as slow, the logo's
  legs half as high, the favicon at the same pace. The page's other
  movements (a tooltip's, a note's) still stop.
- The table's timeline no longer dances when it is dragged to its end
  during a run. «Back to live» had a column of its own: as it went, the
  timeline grew under the pointer, its knob fell back from the end, the
  button came back, and so on. It now shares the moment's half, and the
  timeline keeps its width.
- The run's progress says how many tests of how many, without the file
  they are in, which says nothing to whoever watches. Its bar is green
  while the run goes well, red from the first test that fails, and amber
  for a run stopped or lost before its end, as the run picker paints
  them. It was the brand's crimson, which read as an error.
- The table's timeline is neutral, as a player's: light behind its knob,
  dark ahead. It too was the brand's crimson. It is a way through the
  run's time, not its state, which is the progress bar's to say: painted
  red after a failure, it would be red at the moments before it too.

## 0.7.3 (2026-10-06)

- A video's sound is mixed by ffmpeg 4.2 and 4.3 too. Its mix used two
  options they do not have (`adelay`'s `all`, from 4.3; `amix`'s
  `normalize`, from 4.4), and now says the same with what 4.2 has: the
  sound is the same, sample for sample. With the 4.2.3 that ImageMagick
  brings to Windows as its only ffmpeg, a machine captured a whole suite
  and then could not mix its sound.
- `video check`, and `video` before it plays the suite, mix a few seconds
  of sound as a video does: an ffmpeg that cannot says so there, in its
  own words, and not after the capture. Its version said too little: 4.2.3
  passed the check.
- A video whose run was green and whose drawing failed says so, and how to
  draw its capture again without replaying (`video render <capture>`). It
  used to say «the run must be green».
- A step's time in the cockpit is the step's own again: since 0.7.0 it
  counted the photos taken before its actions. Their time is said apart,
  in the inspector («step took 0.2 s, and the cockpit's photos 0.1 s») and
  in the run report, each step's and the run's («the cockpit's photos took
  1.0 s of it»): what the cockpit costs a run is read, not guessed. A
  project that found its replays slower than with 0.3.0 could not tell
  how much of it was the cockpit's.
- Before an action's photo, the target is looked at with one call to the
  browser, not two: 1.6 ms instead of 5.7 here, 8 instead of 28 on a ledger
  of 1500 rows with the CPU slowed four times. A wait for a target not yet
  there is the app's time, and not counted as the photo's. A request the
  cockpit does not keep (a development server's modules) is no longer
  asked for its status, a call each.
- The log: the commands and the cockpit's own words are green, the errors
  red. Both were red, nearly the same.

## 0.7.2 (2026-10-06)

- A cockpit left running while the package is updated says so, and takes
  no run until it is restarted. npm replaces the files under it, and every
  run it starts or follows brings the new code, which it may read wrong:
  CritKeep's, started at 0.4.0 and never restarted, dropped every click of
  0.7.0's photos for a day. It shows a red band («QA Cockpit 0.7.2 is
  installed, but this cockpit still runs 0.4.0: restart it»), refuses its
  buttons' runs, and a run from a terminal is not handed to it and says
  why. A newer CLI tells an older cockpit apart too, back to 0.3.0: its
  run goes on alone, or, the cockpit's own, says so in its log.
- The photos of a run that no frame took (a worker cut short, or newer
  than the cockpit) are removed when the run ends.

## 0.7.1 (2026-10-05)

- A session is signed in on the device the suite gives the person, not on
  the cast's: the sign-in, and the cockpit's photo of it, are on the phone
  they play on. CritKeep's cast names no device (each suite gives its
  own), so Bernat was signed in at a laptop for a suite he plays on an
  iPhone, and his first photo of the run was a laptop's. The recording's
  `test.use({ devices })` says which: a device named in quotes is read as
  it is; a constant (a desk of the project's own size) as the suite's last
  run used it, noted in `<out>/devices.json`; a person it never names
  signs in on the cast's device, as before. No sign-in more than before
  (CritKeep's `/login` takes twenty a minute): the same ones, on the right
  device. `setup`, `replay` and `video` name the suite to their sessions.

## 0.7.0 (2026-10-05)

- A photo of each action. A step's photo comes once its checks pass, and
  the clicks of a modal opened and closed in between were drawn on what
  was left behind, over nothing (found in CritKeep: five clicks in three
  modals, floating over the list). Now each click, field filled and key
  pressed inside a step has a photo of its own: the window just before
  it, its target brought into view as the action would, its mark on it.
  The step's photo keeps the result. In the inspector, the step on screen
  lists its actions under it, the strip shows them small before the
  step's photo, and the arrows and «play» go through them all; a note can
  be pinned on one, and the run's report and `notes` say which action a
  photo was taken before. About 35 ms an action (50 when its target must
  be scrolled to); a key that marks nothing (Escape, Tab) keeps no photo.
  Runs from before show as they did.
- The cockpit's own calls on a page (these photos, the step's, where the
  page was scrolled) are Playwright's internal ones now: the trace and
  Playwright's report show the recording's actions alone, with no
  «Screenshot» or «Evaluate» between them.
- A label clicked is one mark, not two (it clicks its field too).
- The inspector names the device of the photo on screen, not of the
  person's last one. A session is saved on the cast's device (a laptop,
  unless the cast says), and a suite may then put the person on a phone:
  the session's photo, a laptop's, said «iPhone 15» (found in CritKeep).
- The suite picker's search box keeps its size under a long list (with
  CritKeep's twenty-odd suites it was squeezed to 21 px, its filter too),
  a little taller, and no longer takes the focus when the picker opens:
  the list has the keys (arrows, Enter, Escape), and typing goes to the
  box.
- The cockpit's scrollbars as macOS draws them: a thin pill over a track
  nobody sees, faint while the pointer is over its box, clearer while the
  box scrolls, a touch wider under the pointer, and gone a moment after;
  never Windows' arrows and grey gutters, anywhere: the steps, the photo,
  the strip, the post-its, the suite picker, the log. Light on the dark
  panels, dark on a post-it. Firefox gets a thin bar of the same colour.
- The inspector, watching somebody live while they act, shows one pulsing
  chip, «Live», instead of «Live» and «Acting now» side by side, which
  said one thing twice (as a card already did). «Waiting» still shows
  beside «Live», and «Acting now» beside a photo under review.

From CritKeep's first look at its own network with `replay --network`
(no secret in any HAR, a positive control included; the look costs about
5 %), what made noise:

- On a development server (Vite, webpack, Next, found in the HARs) the
  report says so at its top. A call asked twice at the same moment, as
  React's StrictMode does in development, is left out (91 of them in one
  run); a chain is not counted where code arrived between its calls (the
  parts of a page that mount as theirs arrive ask in waves: 51 chains
  became 24, the real ones kept). The comparison leaves chains out there.
- «On a timer» counts a steady call within one page: one made for each
  page a suite opens is none (three of three were that).
- «The same call again» counts within one page, with nothing done
  between: not a page opened again, not a page reading what an action
  changed. Asked twice at once is a finding of its own on a built front.
- Streams by address, a socket's ticket aside, and a development server's
  own reload left out; «opened again and again» within one page.
- Addresses read as the same call: `per_page=6` stays a number, a UUID
  inside a value is an `{id}` too, `%3A` reads `:`; findings show them so,
  never a raw id.
- `network --against previous` compares what the steps asked, not how
  many times by a moment's play: two alike runs say «None», where they
  showed 5 steps and 23 findings changed. It says when nearly every step
  took longer (a busier machine), and counts the calls «slow on the
  server» that came or went with it there, not among the findings. A
  test's own findings (a timer, a stream) are matched by test, whoever
  showed them most.
- With `--bodies`, an error says its code: «403 ACCOUNT_PAUSED».
- New config key `network.notSecret`: names that look like a secret's and
  are none in the app (a game's `session_id`), whose values stay. A JWT
  under one of them is still taken out.
- Shorter: no rows without a call, a place said once (`×2`), «the slowest
  of them» for «the longest alone».

## 0.6.0 (2026-10-05)

- `replay <suite> --network`: each person's requests in each test, kept
  as a HAR, each request placed in the step that made it, under
  `<out>/network/<suite>-<time>/`. Then `network` says what they show,
  step by step: calls made one after another (the page waiting for an
  answer to ask the next thing; a call the person caused, by pressing or
  typing in between, starts afresh), the same call again in one step, one
  call per item of a list, calls slow on the server, heavy responses,
  errors, calls on a timer, streams opened again and again; each finding as
  a pattern with the places it shows up. `network --against previous`
  measures a change: the steps whose calls changed, the findings gone and
  new. A request's time runs to its last byte: Playwright's HAR leaves out
  the time it waits for a connection, where calls sent together lose
  theirs (`timings.blocked` here), and counts a TLS handshake for plain
  HTTP. Asked for by a person who audited their endpoints by hand, from
  HARs exported in the browser.
- A HAR never keeps a secret. Playwright writes its own to the system's
  temporary files; only a clean one reaches the project, where the values
  of cookies, Authorization headers, and every header, query parameter,
  form field or JSON key named like a secret (a token, a password, an API
  key, a session id, a signature) are `REDACTED-<id>`, as are JWTs and
  bearer tokens anywhere, each of those values wherever else it shows, and
  this machine's own secrets (the environment's, the cast's passwords). One
  id per value within a run, from a key the run never writes down: a token
  on forty calls still reads as one. The text of the responses is kept only
  with `--bodies`, cleaned the same way.
- New config key `network.keep`: how many looks at a suite's network stay
  (5).
- The skill says when to look (a person asks), what to trust (the counts
  and the chains; the milliseconds are the copy's), and that what comes out
  is a report, cheap fixes first, with nothing changed until the person
  chooses.

From CritKeep's first `--motion` video, each checked there frame by frame:

- The config's `video.colors.background` was set where the stage never
  read it: every video came out on the default's. It is the video's
  background now.
- A screen's rounded corners no longer let a white notch through on a dark
  app: the screens have no background of their own, and an empty one is
  the video's.
- A person's screen shows their page from its first content (a text, an
  image). Before it, the screen showed the white about:blank a browser
  opens with, or the page's bare background (a dark app paints its html's
  colour first: an empty screen), whenever somebody came on screen before
  their page had painted; and so did the moment between two pages. The
  capture notes when each page first painted, and first painted content; a
  capture made before keeps every frame. In motion, a page's load until
  its content takes a quarter of a second, however long it took: the
  screen shows that content already, or the page before.
- A step of a video ends once the images on its screens have arrived and
  its fonts are ready (1.5 s at most): its last frame may stay on screen
  for seconds while a narration finishes, and a check that passed before
  the header's logo arrived held the page without it through a whole step.
- No more squashed screens: a screenshot of the whole page (the cockpit's
  photo of a step, a suite's own) made the screencast send the tall page
  squeezed into the screen's height for a moment, and the video stretched
  it back. A page's frames of another size than its own are left out, also
  in a capture made before.
- In motion, the cursor's long ways took 1.7 to 2.5 s: each move is a
  round trip to the browser, and the glide counted its steps instead of
  timing them. Now by the clock, under 0.7 s.
- In motion, a target out of view is scrolled to smoothly, as a person
  does: Playwright's own scroll jumped there in one frame, which read as
  the app's fault.
- `video script` and the render say when a recording's steps and its
  suite's rows part ways. A step's subtitle is the row with its number, so
  a recording that merged rows showed each step another step's words.
- A step's narration can start on one of its presses, or a number of
  seconds into it (the script's `voiceAt`): the step then lasts until the
  voice is done.
- The skill: one step per row; and two races a motion video shows and a
  replay hides (find by `data-testid` what a page repeats or translates;
  click a rich editor's editable area and wait for its focus before
  typing).
- The cover shows the moment the script's `cover` names, not only a step's
  end: `"T5/3 press 2"` (half a second after its second press, `+0.8` for
  longer), `"T5/3 2.4"` (seconds into the step), `"T5/3"` (its end, as
  before). The skill asks agents to choose it: the moment that, seen alone,
  tells what the video is about (in CritKeep, the burst of stars when a
  game resumes), and to look at it on the poster.
- A video ends on its last card, still, instead of fading to black: its
  last frame is what a player shows once it is over. New config key
  `video.fadeOut` (false) for the black.
- A video's run is a warm one. The files of the kinds the new config key
  `video.cache` names (by default the app's code, styles and fonts) are
  kept in memory from the first time any person's browser fetches them,
  and served from there to everybody after: on a development server, a
  page no longer fetches its hundreds of modules again for every person
  and every test, with an image waiting in line behind them. The run's
  own, filled from the server as it is: a video never films an earlier
  build's code. The first fetch of a file is the browser's own, and a copy
  of it is kept: fetched through Playwright instead, images made a run 20%
  slower in CritKeep; this way, within the noise, and the header's logo
  came 33 ms after its page's first content instead of 931. Images only
  when asked (`'image'`), for an app that never replaces one at the same
  address during a run. And the new `video.warm` names pages to open
  before the first test (ones whose opening changes nothing), so the first
  screen filmed loads warm too.
- The render says how long the captured pages took from their response to
  their first content («Pages: …»). The skill tells agents what a slow one
  means (over about 300 ms: most likely the app's development mode, its
  modules unbundled, evaluated again at every `goto`), how to measure it,
  and what to try before filming: the project's production build served
  at the same address for the recording only, asking the person first,
  and the development server back afterwards, also after a failure (in a
  compose stack, the front's own service recreated from a temporary
  override). In CritKeep, the render said 524 ms a page, and its warning;
  with the build, 173 ms, a static file in 5 ms instead of 600, and the
  recording in 1.9 minutes instead of 3.1.
- A new video of a suite no longer deletes the captures of another suite
  whose name begins with its own and a dash (`chat`, `chat-admin`): the
  captures kept (`video.keep`) are counted by the suite their capture
  names.

## 0.5.0 (2026-10-04)

- A video that shows only some tests of a suite plays every test through
  the last one it shows, since the earlier ones build the data it starts
  from. It played the ones shown alone, and one that needed an earlier
  test waited out its timeout with no video (found in CritKeep, whose
  suites chain their tests). Only the tests shown are captured and drawn;
  the others run at their own pace, uncaptured, with the config's
  `reducedMotion` even in `--motion`. A video script's new `run` says it
  otherwise: `"picked"` plays only the tests shown, a list plays its own.
  A script that names a test the suite lacks is refused before the stack
  is touched, and `video render` says when a capture lacks a test shown.
- When a step shows other screens than the step before (a laptop, then a
  phone), the new ones fade in over the old and settle into place, instead
  of a cut. The same screen changing still cuts: that is the app at work.
  Their labels take turns rather than overlap, and the step's first press
  waits for the swap, so the new screen is seen settled before a finger
  lands on it.
- `video script` no longer writes `"music": "generated"`: a script with no
  `music` plays the config's `video.music`, as it always should have. A
  project's own track there was hidden by every new script (found in
  CritKeep). A script that names its music still wins, and the render says
  so when that hides the config's.
- Every render says which music played and where it came from (the
  script, the config, the default). The skill asks agents to check it
  against the music the person expects, and to ask them to listen: an
  agent cannot hear the video.
- A video's sound is brought to −16 LUFS, the web's usual loudness, in
  two passes of loudnorm (true peak −2 dBTP in the mix, about −1.5 once
  encoded to AAC): a narration came out at
  −26. New config key `video.loudness` (LUFS, or `null` to leave the sound
  as mixed). A video of tics alone is left as it is.

- `.env` beside the config, for what differs from one machine to the
  next: `loadEnv(import.meta.url)`, exported by `qa-cockpit`, reads it into
  the environment, whose own values win (a CI sets its own). The template
  config reads `QA_APP_PORT` from it; `init` writes `.env.example` and
  ignores `.env`; docker compose, started by the CLI, sees the values too.
  `doctor` says what it read, or that a `.env` is there and ignored, and
  where a stack that is down will answer.
- `processStack` refuses to start when something else already answers on
  its port: its own process could not listen there, and the other app (a
  developer's own server, most often) answered the health check, so the
  suites ran against it.

## 0.4.0 (2026-10-03)

From the first project to use QA Cockpit outside CritKeep:

- Any package manager: npm, pnpm, yarn or bun, the one the project's
  lockfile (or `packageManager`) says, also a workspace's lockfile above
  the config. The dependency check and its healing use it, `doctor` names
  it, and the trace viewer is found where pnpm keeps Playwright.
  `--in-docker` still installs with npm, and says so to other projects.
- A person's own browser `context` in the cast: Playwright's options for
  them alone (a locale, a time zone, the headers a proxy would add), in
  their runs, their sessions and «Play as».
- The skill warns that the whole cast browses from one IP, so limits per
  IP count everybody together; that the QA copy's own ports may meet a CSP
  or a CORS written for the development ones; and that the photos and
  reports keep whatever the screens show, so made-up data beats a copy of
  production.
- The npm README opens with the demo video's poster, linking to it.
- `video <suite>`: a demo video of a green suite, from its real screens.
  Each person's page is captured by a CDP screencast of its own, at the
  page's size (the trace's is 800×450, Playwright's video 1 Mbit/s VP8,
  neither adjustable), then drawn in the project's Chromium: a macOS
  cursor gliding to each control, a ripple and a tic on each press, a
  subtitle per step from the suite, a card per test, generated music, and
  the narration a video script names (`video script <suite>`), the music
  ducking under it. `--motion` plays it in real time with the app's
  animations on and the people paced like people; `--clips` adds each step
  of each person as it played, at 60 fps, with the pointer's path as JSON.
  Every video comes with a contact sheet to check. `video render` draws a
  capture again; `video check` says what is missing (ffmpeg). In a video's
  run, the trace keeps its snapshots but not its screenshots, and the
  cockpit's live view shares the capture's frames: two screencasts on one
  page starve each other. New config keys: `video`, `paths.videos`. The
  skill tells agents to make one only when asked, after checking they can.
- A video's cover shows the app itself: the end of the step that shows most
  of it rises from the bottom in a flat browser, a phone beside it when
  somebody plays on one, and rests under the title. Whatever enters a card
  slides in and slows down to rest, one element after the other, and each
  subtitle rises into place: nothing stops dead. The first frame is the
  cover finished, so a player shows it before play instead of black; it is
  saved beside the video too, as `<suite>-poster.jpg`.
- `video voices <suite>`: a script's narration in the system's own voice
  (Windows' System.Speech, macOS's `say`, espeak-ng on Linux), offline,
  for when no voice service is at hand. The skill says the order: a voice
  service among the agent's tools, with the person's yes (it spends their
  credits); else the system's voice, as a draft; else subtitles alone.

## 0.3.0 (2026-09-27)

- `cockpit --detach`: the cockpit started for a person, so that it outlives
  whoever asked for it (an agent's session) and opens its windows on the
  person's desktop. One that answers already is reused, or replaced with
  `--restart` (never during a run). On Windows it starts in a window of its
  own; from a terminal on a desktop nobody sees (an agent's may be), through
  a Task Scheduler task that lives a few seconds; on macOS and Linux, in the
  background with a log. The skill tells agents to use it when somebody asks
  for the cockpit.
- The cockpit's state says its version and process.

## 0.2.0 (2026-09-27)

Built for agents, and now it says so first: the READMEs open with what QA
Cockpit is for, how it goes in three steps, and the cockpit's screens.

- Notes on the photos. In the inspector, a tack dragged onto a photo (or a
  click on the tack, then one on the photo) pins a note to the very point
  it is about and opens a post-it to write it on, saved as it is typed.
  Tacks move by dragging, post-its by their bar; a note is deleted after a
  question. Notes live with their run (`notes.json`), and a run with notes
  is kept past `keepRuns`. The run's report opens with them, and
  `qa-cockpit notes [run]` prints them for an agent: each pin's point in
  the page's own pixels, the action of the step it falls on, and a copy of
  the photo with the tacks drawn.
- A replay that would not find its setup's data is asked about first. The
  CLI writes what the stack's data is after every `reset`, `setup` and
  `replay` (`<out>/stack-data.json`); the cockpit's Replay then asks,
  with «Full run» as the answer Enter takes, and `replay` from a terminal
  warns. A Replay after a Full run whose last test deleted an account no
  longer waits four minutes for a person who is gone.
- The run's report names the suite's own recording file (`.mjs`, `.ts`
  or `.js`), not the first extension of the config.
- Every file of the package ends its lines with LF. 0.1.0 shipped 21 with
  CRLF (published from a Windows working copy): harmless to Node, but
  `init` wrote its templates into projects that way. A check before every
  publish (and in CI) now refuses it.

## 0.1.0 (2026-09-27)

The first version outside CritKeep: what CritKeep's functional tests used
every day, generalised behind one config file.

- The CLI: the stack (`up`, `down`, `purge`, `status`, `reset`), suites
  (`suites`, `setup`, `sessions`, `decide`, `replay`, `stamp`, `hash`,
  `pass`), `open`, `mcp`, `doctor`, `lock` / `unlock`, `init`, and commands
  of the project's own.
- The cockpit: the table of people and its timeline, live screens, the
  inspector (photos, clicks, requests), traces, the run report, runs from
  any terminal followed live, the lock in the header; English, Catalan and
  Spanish.
- The octopus waves its legs while a run goes: the favicon, so a tab in the
  background says so too, and the logo in the header. Still when nothing runs.
- `composeStack` and `processStack` for the two usual ways an app starts.
- Each person on their own device: a `device` per person in the cast, a
  default in `browser.device`, and `test.use({ devices })` per recording.
  The cockpit shows each card's device and fits each person's own window
  into the card; «Play as» opens at the device's size.
- `--in-docker` for a compose stack.
- `init`: a project folder with a commented config, fixtures, the suites'
  guide, an example suite and setup, the agents' skill and a section in
  `AGENTS.md`.
- The wordmark (the octopus and «QA Cockpit» in Sora), for dark and light
  pages, in `assets/`.
- An example project: a two-person chat with its suite, setup and recording,
  Alice at a laptop and Bob on a phone.
