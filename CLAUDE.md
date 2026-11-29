# Working on correspondence.lol

Standing rules for anyone (or any Claude session) changing this repository. The
README says what the app is and why it is the way it is; this is how changes
are made.

## The story

- What the story means (what the app is, what it is about, who Vee is, how
  a place says it, the shape of the adventure) is in the owner's living doc,
  "correspondence.lol — the story":
  https://claude.ai/artifact/Ducds4iaTSYyUefz14Amvu (the owner's choice, 26
  November 2026). Read it with the Docs tools before writing anything Vee is
  in; it changes without pull requests, so read it fresh, not from memory.
- A change to the story's meaning is written in the doc, with the owner's
  words and the date, never in the README. How the story is built stays in the
  README, beside the code. Without the Docs tools, say so and ask the owner;
  do not guess what the doc says.

## The cutting room

- The owner's script, and the videos and screenshots made to match it, are in
  a page apart from the app, "correspondence.lol Cutting Room":
  https://claude.ai/artifact/MHFHwnk7YjQaw4CbVqg4Ai (asked for by the owner,
  29 November 2026). It keeps everything in its own database and assets;
  nothing of it is in this repository or deployed with the app.
- The script (`script`) is the owner's alone. Read it; never write to it,
  though the tools would let you, since you act as the owner.
- To add a cut: upload the file with the Artifact tool (`url` of the page,
  `file_path`, `asset: true`), then write a row in `media` with ArtifactData:
  `{ part, kind: "video" | "image", asset, caption, by, at }`, where `part` is
  the id of the row in `script` it shows, `asset` the id the upload gave, `by`
  who made it and `at` an ISO time.
- Videos are small cuts: one beat of the script each, on an iPhone Pro (393 by
  852), mp4 (h264) or webm, well under the 20 MiB an asset may be. A long take
  is cut into its beats, each linked to its own part.
- Follow the script as faithfully as possible (the owner, 29 November 2026:
  "You can leave suggestions as notes. Otherwise, follow the script as
  faithfully as possible."). Build what it says, and nothing it does not say.
  An idea of your own, or a doubt about a line, is a note on the part, never
  a change to the build. Where the script is silent and something must be
  chosen to build it at all, choose the plainest thing and say so in a note.
- After building or changing a scene, have it reviewed against the script by
  the `script-review` agent (`.claude/agents/script-review.md`), and put
  right what it finds before handing cuts back. It reads the script fresh,
  watches the scene, and leaves its findings as a note on the part.
- To comment, on a part or on a cut: a row in `notes`,
  `{ on: "script/<id>" | "media/<id>", text, from: "agent", name, at }`. The
  owner's notes are there too (`from: "person"`): read them before making a
  cut again.

## Phones

- The interface is designed for an iPhone Pro: 393 by 852 installed to the Home
  Screen, 393 by 659 inside Safari. It must go on working on a Pro Max and on a
  mini.
- `npm run e2e:mini` puts every screen on an iPhone mini and holds it to the
  rules at the top of `tests/browser/mini.e2e.cjs`. Keep it up: a new screen,
  or a new state of one (a sheet, a list that can grow, a step of a lesson),
  gets a test screen in `states()` in the same change that adds it.
- Before shipping a change to the interface, run it on the largest phone too:
  `PHONES=all npm run e2e:mini`, which is the mini in Safari and installed,
  and the Pro Max installed (the owner's choice, 26 November 2026). Any other
  can be asked for by name (`PHONES=pro-app`).

## Look and words

- Soothing first. The app should feel soothing: soft, low-contrast colour,
  warm in the dark theme; generous space; soft shapes; slow, eased motion or
  none. Nothing is urgent unless it is truly yours to do, and even that is said
  gently. Soothing must not cost clarity: a person still sees what needs them.
  The story may turn from soothing to wrestling with the dark (the story
  doc, below); that is the writing's choice, made on purpose in a scene, never a
  screen that happens to be harsh.
- A cute video game, not a website (the owner, 29 November 2026: every
  element should be a cute video game element, rather than a website; "as an
  example, Stamp's dialogue box could look more like a video game"). What is
  on a scene's screen is staged like a game: a dialogue box with a frame and
  a speaker, a title card, a button that is an object in the world. Not a
  tooltip, a toast, a flat icon button or a page of headings. It stays
  soothing. The `script-review` agent checks every element for it.
- Coherent, and either dark or comedic (the owner, 29 November 2026: the
  review "should also check for coherence and either dark or comedic in
  vibe"). A scene hangs together: what happens has a cause that can be seen,
  characters act as themselves, and it joins the scenes beside it. And each
  beat is funny, or has something wrong at its edges; a beat that is only
  pleasant is neither. The `script-review` agent checks both.
- Few words. Words are allowed on a screen (the owner's choice, 26 November
  2026, in place of the rule against them), and kept to the fewest: a short
  label, a short line. No paragraphs, no heavy instructions, no descriptions
  of what a screen already shows by its form (an icon, a shape, a mark, a
  state of the drawing, a behaviour). Where a form says it, prefer the form;
  where a word or two says it better, use them. What is not written stays
  for screen readers (`aria-label`, `.sr-only`).
- An error is a short line of its words beside what was tried, for as long as
  it stands, with a gentle shake of what was tried, in `role="alert"`; never
  behind a mark to press (the owner's choice, 25 November 2026).
- An error line takes its own room: what is below it moves down for it, and
  nothing above it moves (allowed by the owner, 25 November 2026).
- Screens made under the old rule against words say things by form alone, and
  some checks hold them to that; they are not rewritten for the sake of it. A
  word is added where a screen is next worked on and is unclear without it,
  and the check is changed with it.

## Every pull request

- The control (`tests/pr-control.cjs`, run by GitHub once for each push to a
  pull request) wants `npm test`, `npm run e2e` and `npm run e2e:mini` all
  passing, and, of a pull request that changes a page or a stylesheet of the
  app (a `.html` or `.css` file outside `tests/`), a new test screen in the
  suite for the mini. A fix to a check or to a rule of the app goes in on its
  passing runs alone (the owner's choice, 25 November 2026). Run it before
  opening one: `node tests/pr-control.cjs --base origin/main`.
- An exception is the owner's to give, never yours. If a change really has no
  test screen to add, or a run cannot pass, stop and ask the owner. Do not put
  the `test-exception` label on a pull request yourself, and do not write an
  `Exception (...)` line they have not agreed to.
- After opening a pull request, wait for the check "New test screens and
  passing runs" to pass before merging. Merge only when the owner has said to
  deploy.

## Cloud sessions

- A cloud session's machine has 4 cores. Run at most two or three agents that
  run browser suites at the same time; past that, builds crawl and timing
  checks fail for reasons that have nothing to do with the change (#92).
- Work in order of how near it is to deploying: finish and ship before starting
  new explorations.
- One session for one feature or release. A session that goes on for days is
  summarised over and over and loses what it knew; start a new one for the
  next piece of work.

## Checks that fail now and then

- Find the root cause of a check that has failed on GitHub: never call it a
  flake, never skip it, and never just wait longer. Do not go looking for
  failures that only appear on a machine loaded past what GitHub's is: each
  hunt costs hours (the owner's choice, 25 November 2026).
- `npm run e2e` runs 8 checks at a time (`AT_ONCE`). A check sends its taps as
  separate messages, and with thirty windows open they arrived late; where the
  timing of a hand matters, ask the page what it was given (`twice`,
  `doubleTap` and the rush of scene two in `tests/browser/vee.e2e.cjs`).
- No checks while a scene is being written (the owner, 29 November 2026:
  "Don't run the checks during authoring. Keep it more interactive and run
  the checks only before a candidate release."). While authoring, build, look
  at it in a browser, put cuts in the cutting room and hand it back quickly;
  the suites, and new checks for the scene, wait until the owner calls it a
  candidate for release.
- Before a pull request, run the checks for what was changed (`ONLY=<regex>`),
  not the whole control: GitHub runs all of it once, side by side, in about
  the time of its longest suite.
- The suites reach no network. The server's functions are answered by each
  check, and the live socket by `tests/browser/socket.cjs`.

## Things that have gone wrong before

- `version.js` names the offline cache and is shown on the home page. Bump it
  with an edit in place (`sed -i`), never by rewriting the file: it was once
  emptied that way, and five releases went out with no version.
- `index.html` is served at four addresses. After editing it, run
  `npm run shell` to copy it to `room/`, `postmarks/` and `jam/`.
- A new file the app loads has to be added to `PRECACHE` in `sw.js`.
- `.screen` is the class of a whole page of the app. Do not use it for anything else.
