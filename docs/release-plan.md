# QA Cockpit 0.18.0 release plan

The starting point is `v0.17.1`. The test case is a chat in which the sender
sees a message and the receiver can miss it. Keep the product changes
small enough to check against that example.

Ship the changes together. Review them in order, starting with the
example and its dependencies, then the replay contract, the cockpit
and its reports, the regression suite and the public walkthrough.
An unattended replay of a stale recording should exit 2. A person or
agent reviewing one suite may opt in with `--allow-stale`.

## What to check before shipping

| Area | Acceptance check |
|---|---|
| Recording freshness | Add T4 to a copy of the suite with only T1–T3 recorded. Automation must be able to reject this run before it spends the setup. Keep a way to try a recording under review. A green run must never stamp it by itself. |
| Installation | A clean `npm ci` in the example leaves the next check satisfied, even after a local package version change. A missing registry dependency still needs repair. |
| Languages | Bob signs out. The sign-in page has no language menu, so the report gives the reason for skipping it without waiting for a timeout. Test the menu on signed-in screens. |
| Screens | Check the two cards at 1440 × 900, one participant, a larger cast and a narrow window. Keep each person's viewport and the inspector usable. |
| Timing | A passing and a failing round mark a possible race. Check the order of events before drawing a conclusion. Keep the seed and evidence available. |
| Regression tests | Exercise locks, notes carried to a later run, HAR handling, run comparisons, the CLI and the actual cockpit. Run the chat and the bilingual suite in CI. |
| First use | Try the tarball in a new project. Start the example from the README, follow one message, then replay the slow phone case. Check both the repository and npm instructions. |

## Local checks on the candidate

On 14 December 2026 the following checks passed on Windows. The
repository still carries version 0.17.1 and the [release notes](../packages/qa-cockpit/CHANGELOG.md)
are under 0.18.0 (unreleased).

- All eight Node tests on 20.20.2, 22.24.0 and 24.14.1. Module syntax,
  LF line endings and strict translation checks passed with all 428
  messages present in each language.
- Clean npm install, `doctor`, setup, all three chat tests and
  `decide chat` returning `REPLAY`. Rechecked with three private copies
  from failed tests still present to catch duplicate discovery.
- Chromium with Playwright 1.63.0 on Node 24. The test followed both
  suites, marked one draft as skipped, pinned a note, detected an
  intentional visual change and found the note on the next run. It
  tried both choices in the stale recording dialog. A missing T4
  blocked stamping. A reviewed wording change could be stamped.
- At 1440 × 900 two cards share the row. At 440 px they stack. A
  single card stayed within 840 px and five fit without overflow.
- [Slow phone walkthrough](lost-message.md) with the cockpit open.
  The original client passed normally and timed out at T1, step 3
  with seed 127. The current client passed with that seed. In this
  run the message appeared 501 ms after the click.
- A dry run of the npm package and a separate local install with the
  version set to 0.18.0 in a temporary copy. `init qa` wrote the skill,
  linked it from AGENTS.md and `suites` listed the example.
- With the example lockfile still at 0.17.1 and the local link at
  0.18.0, `doctor`, setup and replay passed without reinstalling.
  The baseline and two additional rounds of `replay chat --chaos 2 -g T1`
  passed with seeds 72596 and 81657 for the slowed rounds.

## Review with Claude and the maintainers

1. Review the CLI behaviour against existing project scripts and the
   instructions in the project's copy of `SKILL.md`. Pay particular
   attention to generating, checking and stamping a changed recording.
   A script that sees exit 2 must report the stale recording. Reserve
   `--allow-stale` for explicit reviews. The CLI's `stamp` still means
   the reviewer has checked the requirements. Matching test IDs alone
   cannot establish that the assertions are right.
2. Try a representative multi-person flow in an existing project's
   disposable QA environment. Include a human review of a visual change.
   Record the versions, the expected result and anything that broke.
3. Check the [CI workflow](../.github/workflows/ci.yml) on Linux and
   Windows. Review the migration note and make sure the walkthrough,
   GIF and feedback form are available on the default branch before
   releasing the npm README.
4. The maintainer sets the package version, refreshes the example lockfile,
   dates the changelog and makes the release commit. Recheck the packed
   version and the example before publishing, pushing and tagging.

If a project has to roll back, restore its previous dependency and
lockfile and revert the changes to its copy of the skill and any
scripts using the new flag. Preserve the project's suites, recordings
and notes. Check `decide` before replaying with the older CLI.

## Evidence for 1.0

Ask five independent teams to try one workflow they already check by hand.
Use the [workflow questions](../.github/ISSUE_TEMPLATE/workflow-feedback.md)
for a private conversation or a public issue with identifying details removed.
Include a live update, a permissions change and a mobile participant across
the trials. Record time to first useful replay, help needed, one issue the
team could reproduce and whether they used it again after changing the app.
An installation alone says little about continued use.

Before declaring a stable interface, review the trials, document supported
Node and Playwright versions, and agree on compatibility for CLI exit codes,
configuration, recordings, saved runs and notes. Exercise an upgrade with
existing data and keep a rollback path. Treat 1.0 as a separate decision.
