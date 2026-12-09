# CYP EAT: sources (private)

CYP EAT is the canteen app of the Cicetekelo Youth Project (APJ23, Ndola). This private repository holds the sources. The public repository `maurobif-blip/cyp-eat` holds only what is published (GitHub Pages: https://maurobif-blip.github.io/cyp-eat/) and `Code.gs`. Project notes, in Italian, are in the claude.ai project "Evaluation Cicetekelo": `piattaforma/CYP-EAT_stato-attuale.md` (state, versions, decisions) and `piattaforma/CYP-EAT_storia-alpha.md`.

## Rules
- Never write the staff link, the database key, PINs or the Gemini key in this repository, in chat or in documents. The PINs are typed by Mauro, never by Claude.
- Nothing may touch or reset the data. Test data are removed only from the Overview session, with Mauro's ok.
- Publish (push to `cyp-eat`, new deployment of the script) only with Mauro's explicit ok. Script first, then the app.
- Before a push: pull both repositories and read the last commit. If it is not from this chat, port its changes first.
- Commit messages end with the attribution lines given by the session.
- App text in English; project notes in Italian; no em or en dashes in prose.

## Layout
- `core.js`: the rules (shared database, entries, sums, `eatDayUse`, `eatAccount`...). Runs in the app, in the Google script and in the tests (plain ES5).
- `src/google-side.gs`: the Google side (sheet mirror, Drive file, photo reader, nightly backup). `Code.gs` = `core.js` without its last line + this file.
- `screens/`: the page, as it runs. `page.html` (head and body, with `<!--STYLE-->` and `<!--SCRIPT-->`), `style.css`, and the script in pieces, in the order of `ORDER` in `screens/assemble.py`: `base.js` (state, storage, PIN hash), `icons.js`, then one file for each group of screens (`a.js` ... `o.js`, `places.js`, `comments.js`). `assemble.py` only joins them into `src/index.html` (not in git). Since beta 1.24 there is no old page cut by line numbers and no replacement pass (`b17.py` ... `b29.py` were folded in): change the piece itself.
- Navigation (beta 1.33): `go()` keeps `S.hist` and the steps given to the Back of the phone (`S.depth`) together. A page of the bar is the top (`isTop`, `topHistory`): no step there (one with Enter data, for the choice of the day). The Back of the page calls `history.back()`, so both Backs walk the same history; `history.scrollRestoration` is manual.
- Phone pages (beta 1.41, rule of CYP EDU 1.15): a page starts with the line the person works on. Explanations go in `helpFold` ("How to fill this page"), secondary parts in `phoneFold` (closed on a phone, as before on a computer), both from `fold()` in `a.js`. Since beta 1.43 every part opens closed, on a phone and on a computer, and stays open only until the page changes (`S.fo`; the overview too). Back and the place share one row (`.pagehead`).
- A meal nobody counts (dinner, only at Minsundu): on the count page "Is the dinner the same as the menu of the week (N portions)?" Yes / No; No, or no menu of the week, opens the number. `eatFixedDay` takes the number written on the day (a finished `people` entry of that meal), else the menu of the week, else the fixed number.
- Leftovers (beta 1.43): the portions remained are counted at the end of the day, after the dinner (`dafter.data.when = 'end'`, and every `dafter` from 2026-12-02). Before that date, without `when`, they were counted after lunch and the dinner ate from them. The page writes out "cooked − eaten − left = not accounted".
- Office (beta 1.45): on the page of a day in the Overview, "The day" says Validated when the day is complete (beta 1.52, Mauro 8/12: who counts validates; the `dvalid` entries of 1.45-1.51 stay in the data, not shown) and "Correct the data of this day" opens the pages of who counts for that centre and day (`S.oe`; Overview in the bar brings back). "The comment of the day" is read by the photo reader when the page opens (`note_read`: `eatNotePrompt` > `store.readText` > `eatNoteFacts`, nothing written); each number found goes in the data with "Put in the data" (`nrPut`). `noteReadTest()` in the editor shows what the reader finds in the last comments.
- Home (beta 1.51): the Overview access opens on Home (`screens/home.js`, bar: Home, Overview, Settings). To decide: the findings of this week and the week before (`eatAccount`), photos and note numbers to save, each card with the canteen, one sentence and what to do. The canteens: four numbers since each started. Three charts (`eatSummary` in `core.js`): meals a day by day of the week, leftovers, food traced, each with its answer in one sentence (`findWeekday`, `findLeft`, `findTraced`); the chart week by week was removed (Mauro, 8/12). The Excel opens on the sheet Charts: the same answers, tables and charts (DrawingML, `chartXml` and `drawingXml` in `comments.js`).
- Weekend (beta 1.54, Mauro 9/12: no count on Saturday and Sunday): a Sat or Sun with nothing written is `off` in `eatAccount` (not a gap); `sure` ignores weekend days without the food taken out. Home and Overview say "missing in the weekly stock count of".
- School holidays (beta 1.55, Mauro 9/12): `EAT_HOLIDAYS` and `eatHoliday(d)` in `core.js` (Christmas 2026 from the centres, 2027 from the Ministry calendar 2026-2030, partly worked out: to confirm). `eatOverall` meals = school term days, `meals.hol` apart; the Home shows a banner in the holidays. The Daily of who counts reminds the weekly stock count when this week has none (`A.stockNow`).
- Comment on a part (beta 1.54, as CYP EDU): the comment button starts a choice (red bar `#cmbar`, "The whole page", Cancel); a tap opens the comment with the words tapped, saved as `[On the screen: "..."] text` (the database keeps one text).
- Comment on a computer (beta 1.53): a panel on the right (`cmdock`, `cmDock()`), the page stays usable beside it and the comment is saved with the page shown; on a phone the window over the page.
- Photos (beta 1.15): a picture taken on the one-button screen of the Deliveries access is kept on the phone (IndexedDB `cyp-eat-photos`, list in `eat-out`) and sent with `photo_put`; the Google side keeps it in the Drive folder "CYP EAT photos to check"; the office opens it (`inbox_list`, `inbox_read`, `inbox_done`), saves the note with the usual form, and the photo moves to "CYP EAT delivery photos". These actions never write the database.
- Photo reader (beta 1.19): free Gemini key only, Flash-Lite (`READ_FAST`). The prompt gets each booklet's last number and food (`booklets_`); a quantity written with a leading zero is taken as written (`written`: 06 is six; other digits keep the reader's quantity, in the app's unit); a one-food booklet corrects the food (`bookletFood_`). To measure a change, run `readerTestFast` (or `readerTestGood`) from the Apps Script editor: it reads the last 7 saved notes with a photo and compares, writing nothing. On the free key Flash 3.x is busy (503) or takes minutes; the background reader (`installReader`) is off (`stopReader`); when on, it never takes the script lock. Both readers go through `gemini_`.
- `build/build.py`: makes `site/` (not in git): page with wordmark and logo inside, `core.js`, `Code.gs`, service worker, icons, fonts and the CYP design system (`build/ds/bundle.css`, `tokens.css`, checked by sha256).
- `test/`: `core.test.js` (node), `reader.test.js` (node: the photo reader of `Code.gs` with fake Google services; run after the build), `sw.test.js` (node: the service worker of `site/`, run after the build), `server.js` (fake Google script on port 8765, fake photo reader, `/__now`, `/__dump`, `/__load`), `ui_test.py` (Playwright, clock fixed on Thu 19/11/2026), `look.py` (22 screens at 360 px and the overview at 1280 px).

## Build and test
```
python3 screens/assemble.py && python3 build/build.py
node test/core.test.js
node test/reader.test.js
node test/sw.test.js              # the service worker of site/: opens from the phone after 3 s when the network hangs
node test/server.js 8765 &        # restart it before each UI run
EAT_KEEP=1 python3 test/ui_test.py  # leaves the test database full for look.py
sed "s/wait_for_timeout(120)/wait_for_timeout(20)/" test/look.py > /tmp/look_fast.py && python3 /tmp/look_fast.py
```
`ui_test.py` uses `/usr/bin/google-chrome`; change `executable_path` if the machine has another Chrome. The animation check of `look.py` depends on the speed of the machine.

## Publish (only with Mauro's ok)
1. Version: `EAT_VERSION` in `core.js` (beta 1.x). Build, run the tests.
2. Script: copy `site/Code.gs` into a clone of `maurobif-blip/cyp-eat`, commit, push. In Mauro's Chrome (Claude in Chrome, his Mac): open the Apps Script editor of the project "CYP EAT database" (`https://script.google.com/home/projects/1KtLji0AXfEiMBUFKQzX_KcCpi_-nFJCqdhfhhzEamWKFfTca_lVzhOaC/edit`), check that the account is maurobif@gmail.com, replace the text of the Monaco model with `raw.githubusercontent.com/maurobif-blip/cyp-eat/<commit>/Code.gs` keeping the lines `var SHEET_ID = ...` and `var WEB_APP_URL = ...` of the editor, save, then Esegui il deployment > Gestisci deployment > edit > Versione: Nuova versione > description "beta 1.x" > Esegui il deployment. A new Google service needs Mauro's consent window before the deployment.
3. App: copy `site/` (without `Code.gs`) into the clone of `cyp-eat`, commit, push. GitHub Pages serves it about a minute later; check `core.js?x=<n>` online.
4. Update `piattaforma/CYP-EAT_stato-attuale.md` in the project.

## Live data
The database is the Drive file `cyp-eat-database.json` (id `1QJhVXUmbvo8ReS0ARC8PZqNJbsm7edYI`), readable with the Google Drive connector (the text comes markdown-escaped: unescape `\\` and punctuation before `json.loads`). Comments of the users are in `comments`; when they are addressed, Claude marks them done from the Overview session (`comment_done`). To look at the overview with the real data: load a copy into the test server with `/__load`, after replacing `settings` with test PINs.
