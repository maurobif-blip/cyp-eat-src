

/* ===== Google side: the Google Sheet shows the counts; Drive holds the database file and a daily copy =====
   How to install: open the Google Sheet "CYP EAT database" > Extensions > Apps Script > paste this whole file > Save.
   Run "setup" once. Then Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone.
   Write the web app URL in WEB_APP_URL (near the end of this file) and run "link": the link for the staff appears in the sheet "link". */
var SHEET_ID = ''; /* leave empty when the script is opened from inside the Sheet */
var DB_FILE = 'cyp-eat-database.json';
var PEOPLE_HEAD = ['Date', 'Centre', 'Meal', 'Plates', 'Counted by', 'Saved', 'Key'];
var FOOD_HEAD = ['Date', 'Centre', 'Meal', 'Step', 'Details', 'By', 'Saved', 'Key'];
var STOCK_HEAD = ['Date', 'Centre', 'What', 'Details', 'By', 'Saved', 'Key'];
var PLAN_HEAD = ['Week of', 'Centre', 'Plan', 'Remark', 'By', 'Saved', 'Key'];
var NOTE_HEAD = ['Note no.', 'Date', 'Centre', 'Items', 'Remark', 'Received by', 'Copied by', 'Saved', 'Key'];
var LOG_HEAD = ['Time', 'Who', 'Action', 'Detail'];
var COM_HEAD = ['Time', 'Who', 'Centre', 'Screen', 'Comment', 'Version', 'Done', 'Id'];
var BOOK_ = null;
function props_() { return PropertiesService.getScriptProperties(); }
function book_() { if (!BOOK_) BOOK_ = SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet(); return BOOK_; }
function sheet_(name, head) {
  var sh = book_().getSheetByName(name);
  if (!sh) { sh = book_().insertSheet(name); sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold'); sh.setFrozenRows(1); }
  return sh;
}
function folder_() { var it = DriveApp.getFileById(book_().getId()).getParents(); return it.hasNext() ? it.next() : DriveApp.getRootFolder(); }
function when_(iso) { return iso ? Utilities.formatDate(new Date(iso), 'Africa/Lusaka', 'yyyy-MM-dd HH:mm') : ''; }
function safe_(t) { t = String(t == null ? '' : t); return /^[=+\-@]/.test(t) ? "'" + t : t; }
/* one row for each key: a new save of the same meal replaces its row */
function upsert_(sh, head, key, values) {
  var col = head.length, last = sh.getLastRow(), row = 0;
  if (last > 1) { var hit = sh.getRange(2, col, last - 1, 1).createTextFinder(key).matchEntireCell(true).findNext(); if (hit) row = hit.getRow(); }
  if (!row) row = last + 1;
  sh.getRange(row, 1, 1, head.length).setValues([values]);
}
/* the count of the fridge as written (beta 1.8 and 1.10): whole units and pieces, bags or loose */
function altWords_(it, a) {
  var u = a.u === 'loose' ? 'loose ' + it.use : a.u, k = a.u === 'bags' && a.k ? ' of about ' + a.k + ' kg' : (a.u === 'pieces' && a.k ? ' (' + a.k + ' in a chicken)' : '');
  return (a.w ? a.w + ' ' + it.unit + ' + ' : '') + a.n + ' ' + u + k;
}
function details_(db, e) {
  var d = e.data || {}, parts = [], id, it;
  if (e.type === 'dnote') return d.t || '(comment taken out)';
  if (e.type === 'dvalid') return d.ok ? 'Validated by the office' : 'Validation taken back';
  if (e.type === 'menu') {
    if (d.mm) parts.push(e.meal === 'Breakfast' ? 'Porridge' : 'Nshima');
    if (d.bread) parts.push('Bread');
    for (var i = 0; i < (d.relish || []).length; i++) { it = eatItem(db, d.relish[i]); if (it) parts.push(it.name); }
    if (d.veg) parts.push(d.veg);
    return parts.join(', ');
  }
  if (e.type === 'skip' || e.type === 'dskip') return d.on ? 'Food not counted' : 'Food counted again';
  if (e.type === 'dmenu') {
    for (var m in (d.meals || {})) {
      var x = d.meals[m], p2 = [];
      if (x.mm) p2.push(m === 'Breakfast' ? 'Porridge' : 'Nshima');
      if (x.other) p2.push(x.other);
      for (var j = 0; j < (x.relish || []).length; j++) { it = eatItem(db, x.relish[j]); if (it) p2.push(it.name); }
      if (x.veg) p2.push(x.veg);
      parts.push(m + ': ' + p2.join(', '));
    }
    if (d.cook) parts.push('Head cook: ' + d.cook);
    return parts.join(' | ');
  }
  var q = d.q || {}, nc = d.nc || {};
  for (id in q) {
    if (id === 'pcs') { parts.push('Chicken pieces ' + (nc.pcs ? 'not counted' : q[id])); continue; }
    it = eatItem(db, id); if (!it) continue;
    var unit = e.type === 'received' || e.type === 'endweek' || e.type === 'startweek' || e.type === 'note' || (d.u && d.u[id] === 'unit') ? it.unit : (d.u && d.u[id] === 'alt' && EAT_ALT[id] ? EAT_ALT[id].unit + (d.ak && d.ak[id] ? ' (1 = ' + d.ak[id] + ' kg)' : '') : it.use);
    var alt = d.alt && d.alt[id], how = alt ? ' (written: ' + altWords_(it, alt) + ')' : '';
    parts.push(it.name + ' ' + (nc[id] || q[id] == null ? 'not counted' : (d.ab && d.ab[id] ? 'about ' : '') + q[id] + ' ' + unit + how));
  }
  if (e.type === 'dbefore' && d.pc != null) parts.push('Portions cooked ' + d.pc + (d.pcw ? ' (why different from the menu of the week: ' + d.pcw + ')' : ''));
  if (e.type === 'dbefore' && d.pp) for (var ppk in d.pp) { var ppi = eatItem(db, ppk); if (ppi) parts.push(ppi.name + ' for ' + d.pp[ppk] + ' portions'); }
  if (e.type === 'note') (d.parts || []).forEach(function (pt) { var w = []; for (var k in pt.q) { var pit = eatItem(db, k); if (pit) w.push(pt.q[k] + ' ' + pit.unit + ' of ' + pit.name.toLowerCase()); } parts.push('Of which for ' + pt.name + ': ' + w.join(', ')); });
  if (e.type === 'note' && d.days) parts.push('Should last ' + d.days + (d.days === 1 ? ' day' : ' days'));
  if (e.type === 'after' && (d.kept != null || d.keptNc)) parts.push('Meals kept for later: ' + (d.keptNc ? 'not counted' : d.kept));
  return parts.join('; ');
}
var STEP_ = { menu: 'What we eat', before: 'Quantities before', after: 'Quantities after', skip: 'Food not counted', received: 'Food delivered', endweek: 'End of the week', startweek: 'Start of the week', dmenu: 'What we eat today', dbefore: 'Quantities for today', dafter: 'Leftovers', dskip: 'Food not counted', dnote: 'Comment of the day' , dvalid: 'Validated by the office' };
/* after "start clean": the rows of the tests leave the sheets people, food and stock (the header stays; deliveries, log and comments stay) */
function cleanSheets_() {
  ['people', 'food', 'stock'].forEach(function (name) {
    var sh = book_().getSheetByName(name); if (!sh) return;
    var rows = sh.getLastRow() - 1; if (rows > 0) sh.getRange(2, 1, rows, Math.max(1, sh.getLastColumn())).clearContent();
  });
}
/* after "remove the counts of a day": the rows of those entries leave their sheet (found by the key in the last column) */
function unmirror_(list) {
  for (var i = 0; i < list.length; i++) {
    var e = list[i], st = e.type === 'received' || e.type === 'endweek' || e.type === 'startweek';
    var pp = e.type === 'people' || e.type === 'staff' || (e.type === 'dafter' && e.data && e.data.pr != null);
    var name = pp ? 'people' : (st ? 'stock' : 'food'), head = pp ? PEOPLE_HEAD : (st ? STOCK_HEAD : FOOD_HEAD);
    var sh = book_().getSheetByName(name); if (!sh || e.type === 'note') continue;
    var last = sh.getLastRow(); if (last < 2) continue;
    var hit = sh.getRange(2, head.length, last - 1, 1).createTextFinder(e.key).matchEntireCell(true).findNext();
    if (hit) sh.deleteRow(hit.getRow());
  }
}
/* the plan of a week in words, one day after the other: "Mon: Lunch 120, Dinner 40, Ukubalula 1 · eggs 7 trays" */
function planText_(db, e) {
  var WDN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], out = [], days = (e.data || {}).days || {};
  for (var w = 0; w < 7; w++) {
    var d = days[String(w)]; if (!d) continue; var ppl = [], food = [], k;
    for (k in (d.p || {})) ppl.push(k + ' ' + d.p[k]);
    for (k in (d.o || {})) ppl.push(k + ' ' + d.o[k]);
    for (k in (d.q || {})) { var it = eatItem(db, k); if (it) food.push(it.name.toLowerCase() + ' ' + d.q[k] + ' ' + it.unit); }
    out.push(WDN[w] + ': ' + (d.food ? d.food + ' · ' : '') + ppl.join(', ') + (food.length ? ' · ' + food.join(', ') : '') + (d.x || []).map(function (y) { return ' · different for ' + y.who + ': ' + y.food; }).join(''));
  }
  return out.join('\n');
}
function mirror_(db, list) {
  if (!list.length) return;
  for (var i = 0; i < list.length; i++) {
    var e = list[i], c = eatCentre(db, e.centre), cn = c ? c.name : e.centre;
    if (e.type === 'note') upsert_(sheet_('deliveries', NOTE_HEAD), NOTE_HEAD, e.key, [Number(e.data.no), e.date, cn, e.data.off ? 'Removed' : safe_(details_(db, e)), safe_(e.data.remark + (e.data.photo ? (e.data.remark ? ' · ' : '') + 'photo: https://drive.google.com/file/d/' + e.data.photo + '/view' : '')), safe_(e.data.recv), safe_(e.byName), when_(e.saved), e.key]);
    else if (e.type === 'plan') upsert_(sheet_('plans', PLAN_HEAD), PLAN_HEAD, e.key, [e.date, cn, safe_(planText_(db, e)), safe_(e.data.remark + (e.data.photo ? (e.data.remark ? ' · ' : '') + 'photo: https://drive.google.com/file/d/' + e.data.photo + '/view' : '')), safe_(e.byName), when_(e.saved), e.key]);
    else if (e.type === 'people') upsert_(sheet_('people', PEOPLE_HEAD), PEOPLE_HEAD, e.key, [e.date, cn, e.meal, e.data.g ? eatPlates(e) + ' (' + e.data.n + ' ' + cn + Object.keys(e.data.g).map(function (k) { return ', ' + e.data.g[k] + ' ' + k; }).join('') + ')' : e.data.n, safe_(e.byName), when_(e.saved), e.key]);
    else if (e.type === 'dafter' && e.data.pr != null) upsert_(sheet_('people', PEOPLE_HEAD), PEOPLE_HEAD, e.key, [e.date, cn, 'Portions remained' + (e.data.gv ? ' (' + e.data.gv + ' given away)' : ''), e.data.pr, safe_(e.byName), when_(e.saved), e.key]);
    else if (e.type === 'staff') upsert_(sheet_('people', PEOPLE_HEAD), PEOPLE_HEAD, e.key, [e.date, cn, 'Kitchen staff', e.data.n, safe_(e.byName), when_(e.saved), e.key]);
    else if (e.type === 'received' || e.type === 'endweek' || e.type === 'startweek') upsert_(sheet_('stock', STOCK_HEAD), STOCK_HEAD, e.key, [e.date, cn, STEP_[e.type], safe_(details_(db, e)), safe_(e.byName), when_(e.saved), e.key]);
    else upsert_(sheet_('food', FOOD_HEAD), FOOD_HEAD, e.key, [e.date, cn, e.meal || 'Whole day', STEP_[e.type], safe_(details_(db, e)), safe_(e.byName), when_(e.saved), e.key]);
  }
}
function comments_(list) {
  if (!list.length) return;
  var sh = sheet_('comments', COM_HEAD);
  for (var i = 0; i < list.length; i++) {
    var c = list[i];
    upsert_(sh, COM_HEAD, c.id, [when_(c.at), safe_(c.byName), c.centre, safe_(c.screen), safe_(c.text), c.version, c.done ? 'Done' : '', c.id]);
  }
}
function audit_(list) {
  if (!list.length) return;
  var sh = sheet_('log', LOG_HEAD), rows = [];
  for (var i = 0; i < list.length; i++) rows.push([when_(list[i].time), safe_(list[i].who), list[i].action, safe_(list[i].detail)]);
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, LOG_HEAD.length).setValues(rows);
}
function store_() {
  var P = props_();
  return {
    key: function () { return P.getProperty('key') || ''; },
    now: function () { return new Date().toISOString(); },
    load: function () { var id = P.getProperty('dbId'); return id ? JSON.parse(DriveApp.getFileById(id).getBlob().getDataAsString('UTF-8')) : null; },
    readerOn: readerOn_,
    /* beta 1.49 (Mauro, 8/12: "usiamo la api di Claude con i crediti mensili"): a key that starts with sk-ant- is a Claude key, kept apart from
       the Gemini key; with both, Claude reads and Gemini reads when Claude is busy */
    setReaderKey: function (v) { var k = /^sk-ant-/.test(v) ? 'claudeKey' : 'geminiKey'; if (v) props_().setProperty(k, v); else props_().deleteProperty('geminiKey'); },
    readerWho: function () { return props_().getProperty('claudeKey') ? 'Claude' + (props_().getProperty('geminiKey') ? ' (Gemini when Claude is busy)' : '') : (props_().getProperty('geminiKey') ? 'Gemini' : ''); },
    read: readNote_,
    readPlan: readPlan_,
    /* beta 1.45: the comment of the day, read by the fast reader (text only) */
    readText: function (text) { return gemini_(text, null, READ_FAST); },
    inbox: inbox_,
    backupInfo: backupInfo_,
    save: function (db, info) {
      var text = JSON.stringify(db), id = P.getProperty('dbId'), f = folder_();
      if (id) DriveApp.getFileById(id).setContent(text); else P.setProperty('dbId', f.createFile(DB_FILE, text, 'application/json').getId());
      var day = new Date().toISOString().slice(0, 10);
      if (P.getProperty('backupDay') !== day) { f.createFile('cyp-eat-backup-' + day + '.json', text, 'application/json'); P.setProperty('backupDay', day); }
      if (info && info.clean) cleanSheets_();
      /* the database is already saved: a sheet that cannot be changed must not stop the answer to the phone */
      if (info && info.gone && info.gone.length) { try { unmirror_(info.gone); } catch (err) {} }
      if (info) { mirror_(db, info.entries || []); audit_(info.audit || []); comments_(info.comments || []); }
    }
  };
}
/* ===== the photo reader: a photo of a delivery note, saved on Drive and read by Gemini =====
   The key is written from the app (Overview > Settings > Photo reader) and kept in the script properties, never in the database. */
var PHOTO_DIR = 'CYP EAT delivery photos';
function photoFolder_() { var f = folder_(), it = f.getFoldersByName(PHOTO_DIR); return it.hasNext() ? it.next() : f.createFolder(PHOTO_DIR); }
function readerOn_() { return !!(props_().getProperty('claudeKey') || props_().getProperty('geminiKey')); }
function readerPrompt_(db, shot) {
  var places = eatPlaces(db).map(function (c) { return c.name; }).join('; ');
  var items = db.items.map(function (it) { return it.id + ' = ' + it.name + ' (in ' + it.unit + ')'; }).join('; ');
  return 'You read a photo of a paper delivery note of Self Reliance, the farm and butchery of the Pope John XXIII Association in Ndola, Zambia. ' +
    'The note has a printed red number, a date, the place the food goes to, lines with a quantity and an item, and "received by". ' +
    'The photo often shows the booklet open, with two notes side by side: read every note in the photo. ' +
    'Return only this JSON: {"notes": [{"readable": true or false, "note_number": "the digits of the red number, or empty", "date": "YYYY-MM-DD, or empty", ' +
    '"place": "the place the food goes to (after M/s): one of ' + places + ', or the name as written", "items": [{"written": "the quantity exactly as written, digit by digit, for example 06", "item": "item id", "quantity": number}], ' +
    '"for_others": [{"place": "the other place", "items": [{"written": "as written", "item": "item id", "quantity": number}]}], ' +
    '"received_by": "the name, or empty", "remark": "anything else written, short"}]}. ' +
    '"for_others": only when the note says that a part of the food is for another place, for example "02 chickens for Chinika House" written or circled on a note for Minsundu: ' +
    'then "items" keeps the whole quantity of the line (26 chickens) and "for_others" has the part (2 chickens for Chinika House). Otherwise leave it empty. ' +
    'Item ids: ' + items + '. Give each quantity in the unit in brackets: mealie meal in bags (packs or bags of mealie meal are bags), eggs in trays, chickens as whole chickens, pork and fish in kg. ' +
    'The clerk writes small quantities with a leading zero: 06 is six, 03 is three, 02 is two; the 0 is never another digit. Halves and quarters as 0.5 and 0.25. Dates are written day/month/year; the year is 20' + new Date().getFullYear().toString().slice(2) + ' if not written. ' +
    (shot ? 'The photo was taken on ' + Utilities.formatDate(new Date(shot), 'Africa/Lusaka', 'EEEE d MMMM yyyy') + ': a note is dated that day or earlier, never after. Read the day digit by digit: 02 and 08, 01 and 07 look alike in this handwriting; choose the one that is not after the day of the photo. ' : '') +
    'If a note is empty, cut, or its number or quantities cannot be read, set its "readable" to false. If the photo shows no delivery note, return {"notes": []}.';
}
/* beta 1.19: two readers, measured on the notes already saved (readerTestFast, readerTestGood, 30/11/2026).
   FAST: Flash-Lite, 2 to 25 seconds; on 7 saved notes it read every number and place, but 2 to 3 notes had a wrong quantity (3 bags of
   mealie meal read as 63 of beans or pork, 6 trays of eggs as 36). GOOD: Flash 3.5 with the photo at high resolution read the mealie meal
   right once in 238 seconds and, at high resolution, read it as bread in 20 seconds; the newer Flash models answered "high demand". So a person who waits gets FAST,
   and the photos to check are read again by GOOD in the background (readInbox, every 10 minutes), before the office opens them.
   With a paid key, readerCfg = good in the script properties gives GOOD to everyone. Both get the last note numbers of each booklet. */
var READ_FAST = { name: 'fast', models: ['gemini-flash-lite-latest', 'gemini-flash-latest'], high: false, prior: true };
var READ_GOOD = { name: 'good', models: ['gemini-3.5-flash', 'gemini-3.8-flash', 'gemini-flash-latest'], high: false, prior: true };
/* the script property geminiModel, when set, is tried first by both readers (as the menu of the week always did) */
function readCfg_() {
  var cfg = props_().getProperty('readerCfg') === 'good' ? READ_GOOD : READ_FAST, m = props_().getProperty('geminiModel');
  return m ? { name: cfg.name, models: [m].concat(cfg.models.filter(function (x) { return x !== m; })), high: cfg.high, prior: cfg.prior } : cfg;
}
/* the booklets in use before a time (numbers less than 50 apart are one booklet): the last number saved and the food its notes carry.
   Each booklet is kept for one kind of food (the 283xx notes are mealie meal only), so this tells the reader what the item on a new note
   of that booklet most likely is (30/11/2026: Flash-Lite read 3 bags of mealie meal on note 28317 as 63 of beans, and as pork). */
/* the notes saved before a time (all when before is empty), without the note numbered skip: the history the reader may use. A test
   reading of a saved note must not see the note itself */
function notesBefore_(db, before, skip) { return db.entries.filter(function (e) { return e.type === 'note' && !e.del && e.data && e.data.no && !e.data.off && (!before || e.at < before) && e.data.no !== skip; }); }
function booklets_(db, before, skip) {
  var notes = notesBefore_(db, before, skip)
    .sort(function (a, b) { return Number(b.data.no) - Number(a.data.no); }), out = [];
  notes.forEach(function (e) {
    var n = Number(e.data.no), bk = out.filter(function (x) { return Math.abs(x.last - n) < 50; })[0];
    if (!bk) { if (out.length >= 8) return; bk = { last: n, n: 0, items: {} }; out.push(bk); }
    bk.n++; for (var k in e.data.q) bk.items[k] = (bk.items[k] || 0) + 1;
  });
  return out.map(function (bk) {
    var ids = Object.keys(bk.items).filter(function (k) { return bk.items[k] * 10 >= bk.n * 3; }).sort(function (a, b) { return bk.items[b] - bk.items[a]; });
    return bk.last + (ids.length ? ' (' + ids.map(function (k) { var it = eatItem(db, k); return it ? it.name : k; }).join(', ') + ')' : '');
  });
}
/* a booklet kept for one food (every one of at least 3 saved notes near its number has only that food): a reading of one other food on a
   note of that booklet takes the food of the booklet, and the remark says so; the office checks the form as always. 30/11/2026: on note
   28317 (a mealie meal booklet) Flash-Lite read the 3 bags right but called them pork, in 3 readings out of 3. */
function bookletFood_(n, db, before, skip) {
  var no = Number(n.no), ids = Object.keys(n.q || {}); if (!no || ids.length !== 1) return n;
  var near = notesBefore_(db, before, skip).filter(function (e) { return Math.abs(Number(e.data.no) - no) < 50; });
  if (near.length < 3) return n;
  var only = null;
  for (var i = 0; i < near.length; i++) { var k = Object.keys(near[i].data.q || {}); if (k.length !== 1 || (only && k[0] !== only)) return n; only = k[0]; }
  if (!only || only === ids[0] || !eatItem(db, only)) return n;
  var q = {}; q[only] = n.q[ids[0]];
  var was = eatItem(db, ids[0]), it = eatItem(db, only);
  n.q = q; n.remark = eatText((n.remark ? n.remark + ' · ' : '') + 'Read as ' + (was ? was.name : ids[0]) + '; this booklet carries only ' + it.name + ': check the food.', 200);
  return n;
}
function readCall_(img, db, cfg, before, skip, shot) {
  var text = readerPrompt_(db, shot || before || new Date().toISOString()) + ' ' + eatReaderKnow(db), bks = cfg.prior ? booklets_(db, before, skip) : [];
  if (bks.length) text += ' The booklets in use, each with the last note number saved and the food its notes carry: ' + bks.join('; ') + '. A new note usually has a number a little after one of these and carries the same food as the other notes of its booklet. Read each digit and each item carefully; where the writing is not clear, take the number and the food of its booklet.';
  /* beta 1.47: the photos read wrong before come with the right answer, as examples (the same hand, the same booklets) */
  var ex = cfg.prior ? readerExamples_(db, skip, before) : [];
  var r = gemini_(text, img, cfg, ex); if (!r.ok) return r;
  var notes = (r.json.notes || (r.json.note_number !== undefined ? [r.json] : [])).map(function (n) { return bookletFood_(readOne_(n, db), db, before, skip); });
  return { ok: true, notes: notes, model: r.model, ms: r.ms };
}
/* beta 1.23 (review 1/12): one call to Gemini for the two readers (delivery notes, menu of the week): the models in turn, the JSON answer.
   404: the model name is gone (or not open to this key); 500/503: the model is busy ("high demand", 24/11); 400 on the high resolution
   of an older model: try the next model */
function readerExamples_(db, skipNo, before) {
  var skipPhoto = '', n = skipNo ? eatNote(db, skipNo) : null; if (n) skipPhoto = n.data.photo || '';
  var out = [];
  eatReaderExamples(db, 2, skipPhoto, before).forEach(function (x) {
    try { var b = DriveApp.getFileById(x.photo).getBlob(), by = b.getBytes(); if (by.length > 2500000) return;
      out.push({ text: 'An earlier photo of the same booklets, read wrong before. Its right reading, as the office saved it: ' + JSON.stringify({ notes: x.notes }) + '.' });
      out.push({ inline_data: { mime_type: 'image/jpeg', data: Utilities.base64Encode(by) } });
    } catch (e) {}
  });
  if (out.length) out.push({ text: 'Now read this photo the same way:' });
  return out;
}
function gemini_(text, img, cfg, ex) {
  /* beta 1.49: with a Claude key, Claude reads first; when it is busy or fails, Gemini (if it has a key) */
  if (props_().getProperty('claudeKey')) { var rc = claude_(text, img, ex); if (rc.ok || rc.error === 'reader_key' || !props_().getProperty('geminiKey')) return rc; }
  var key = props_().getProperty('geminiKey'); if (!key) return { ok: false, error: 'no_reader' };
  var gc = { responseMimeType: 'application/json' }; if (cfg.high) gc.mediaResolution = 'MEDIA_RESOLUTION_HIGH';
  var body = { contents: [{ parts: img ? [{ text: text }].concat(ex || []).concat([{ inline_data: { mime_type: 'image/jpeg', data: img } }]) : [{ text: text }] }], generationConfig: gc }, last = '', busy = false, t0 = Date.now();
  for (var i = 0; i < cfg.models.length; i++) {
    var res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + cfg.models[i] + ':generateContent', { method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, payload: JSON.stringify(body), muteHttpExceptions: true });
    var code = res.getResponseCode(); last = cfg.models[i] + ' ' + code + ' ' + res.getContentText().slice(0, 160);
    if (code === 500 || code === 503) { busy = true; continue; }
    if (code === 404 || (code === 400 && i < cfg.models.length - 1 && !/API key/i.test(last))) continue;
    if (code !== 200) return { ok: false, error: code === 400 || code === 403 ? 'reader_key' : (code === 429 ? 'reader_busy' : 'reader'), detail: last };
    var out = JSON.parse(res.getContentText()), parts = (((out.candidates || [])[0] || {}).content || {}).parts || [], tx = '';
    for (var j = 0; j < parts.length; j++) if (parts[j].text && !parts[j].thought) tx += parts[j].text;
    try { return { ok: true, json: JSON.parse(tx.replace(/^\s*```(?:json)?/, '').replace(/```\s*$/, '')), model: cfg.models[i], ms: Date.now() - t0 }; }
    catch (e) { return { ok: false, error: 'reader', detail: 'not json' }; }
  }
  return { ok: false, error: busy ? 'reader_busy' : 'reader', detail: last };
}
/* beta 1.49: the same reading with Claude (Messages API). The Gemini parts of the examples ({ text } and { inline_data }) become Claude blocks.
   Model: script property claudeModel, else Claude Haiku 5.5 (quick and cheap, paid with the monthly API credits of the Max plan). */
function claude_(text, img, ex) {
  var key = props_().getProperty('claudeKey'); if (!key) return { ok: false, error: 'no_reader' };
  var model = props_().getProperty('claudeModel') || 'claude-haiku-5-5', t0 = Date.now();
  var blk = function (p) { return p.inline_data ? { type: 'image', source: { type: 'base64', media_type: p.inline_data.mime_type, data: p.inline_data.data } } : { type: 'text', text: p.text }; };
  var content = [{ type: 'text', text: text + ' Answer with the JSON only, no other words.' }].concat((img ? ex || [] : []).map(blk));
  if (img) content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: img } });
  var res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' }, payload: JSON.stringify({ model: model, max_tokens: 2000, messages: [{ role: 'user', content: content }] }) });
  var code = res.getResponseCode(), body = res.getContentText(), last = model + ' ' + code + ' ' + body.slice(0, 160);
  if (code !== 200) return { ok: false, error: code === 401 || code === 403 ? 'reader_key' : (code === 429 || code === 529 || code >= 500 ? 'reader_busy' : 'reader'), detail: last };
  var out = JSON.parse(body), tx = (out.content || []).filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('');
  var m = tx.replace(/^[\s\S]*?```(?:json)?/, '').replace(/```[\s\S]*$/, ''); if (!/```/.test(tx)) m = tx.slice(tx.indexOf('{'), tx.lastIndexOf('}') + 1);
  try { return { ok: true, json: JSON.parse(m), model: model, ms: Date.now() - t0 }; } catch (e) { return { ok: false, error: 'reader', detail: 'not json: ' + tx.slice(0, 120) }; }
}
/* have: the id of the photo when it is already on Drive (a photo to check): it is not saved again */
function readNote_(img, db, have, shot) {
  if (!readerOn_()) return { ok: false, error: 'no_reader' };
  var name = 'delivery-' + Utilities.formatDate(new Date(), 'Africa/Lusaka', 'yyyy-MM-dd_HHmmss') + '.jpg';
  var file = have ? { getId: function () { return have; } } : photoFolder_().createFile(Utilities.newBlob(Utilities.base64Decode(img), 'image/jpeg', name));
  var r = readCall_(img, db, readCfg_(), undefined, undefined, shot);
  if (!r.ok) return { ok: false, error: r.error, detail: r.detail, photo: file.getId() };
  return { ok: true, photo: file.getId(), reads: r.notes, read: r.notes[0] || { clear: false, no: '', date: '', centre: '', q: {} }, model: r.model };
}
/* Run from the editor (it reads only, it writes nothing): the reader on the last notes saved with a photo, compared with what the
   office saved. The log gives, for each note, whether the number, the place and every quantity were read right, and the time. */
function readerTestFast() { readerTest_(READ_FAST); }
function readerTestGood() { readerTest_(READ_GOOD); }
/* beta 1.45: run from the editor to see what the reader finds in the last comments of the day; writes nothing */
function noteReadTest() {
  var db = store_().load(), list = db.entries.filter(function (e) { return e.type === 'dnote' && !e.del && e.data && e.data.t; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }).slice(0, 6);
  for (var i = 0; i < list.length; i++) {
    var e = list[i], r = gemini_(eatNotePrompt(db, e.centre, e.date), null, READ_FAST);
    Logger.log(e.centre + ' ' + e.date + ': ' + e.data.t.slice(0, 120) + '\n  -> ' + (r.ok ? JSON.stringify(eatNoteFacts(db, e.centre, r.json)) + ' (' + r.ms + ' ms)' : r.error + ' ' + (r.detail || '')));
  }
}
function readerTest_(cfg) {
  var db = store_().load(), t0 = Date.now(), seen = {}, list = [], tot = { n: 0, no: 0, place: 0, items: 0, all: 0, ms: 0, fail: 0 };
  db.entries.filter(function (e) { return e.type === 'note' && !e.del && e.data && e.data.photo && !e.data.off; })
    .sort(function (a, b) { return a.at < b.at ? 1 : -1; })
    .forEach(function (e) { if (!seen[e.data.photo] && list.length < 8) { seen[e.data.photo] = 1; list.push(e); } });
  Logger.log('Reader ' + cfg.name + ' (' + cfg.models[0] + (cfg.high ? ', high resolution' : '') + (cfg.prior ? ', last numbers' : '') + '): ' + list.length + ' notes');
  for (var i = 0; i < list.length; i++) {
    if (Date.now() - t0 > 290000) { Logger.log('Stopped: 5 minutes.'); break; }
    var e = list[i], img; try { img = Utilities.base64Encode(DriveApp.getFileById(e.data.photo).getBlob().getBytes()); } catch (x) { Logger.log(e.data.no + ': photo not found'); continue; }
    var r = readCall_(img, db, cfg, e.at, e.data.no); tot.n++;
    if (!r.ok) { tot.fail++; Logger.log(e.data.no + ': ' + r.error + ' ' + (r.detail || '')); continue; }
    tot.ms += r.ms;
    var best = r.notes.filter(function (n) { return n.no === e.data.no; })[0] || r.notes.filter(function (n) { return n.centre === e.centre; })[0] || r.notes[0] || { no: '', centre: '', q: {} };
    var ids = {}, k, ok = 0, all = 0; for (k in e.data.q) ids[k] = 1; for (k in best.q) ids[k] = 1;
    for (k in ids) { all++; if (Number(best.q[k] || 0) === Number(e.data.q[k] || 0)) ok++; }
    var gN = best.no === e.data.no, gP = best.centre === e.centre, gI = ok === all;
    tot.no += gN ? 1 : 0; tot.place += gP ? 1 : 0; tot.items += gI ? 1 : 0; tot.all += gN && gP && gI ? 1 : 0;
    Logger.log(e.data.no + ' ' + e.centre + ': number ' + (gN ? 'right' : 'read ' + best.no) + ', place ' + (gP ? 'right' : 'read ' + (best.centre || best.placeText)) +
      ', quantities ' + ok + '/' + all + (gI ? '' : ' (saved ' + JSON.stringify(e.data.q) + ', read ' + JSON.stringify(best.q) + ')') + ' · ' + r.model + ' ' + Math.round(r.ms / 1000) + ' s');
  }
  Logger.log('Total ' + cfg.name + ': ' + tot.n + ' read, ' + tot.fail + ' failed. Number right ' + tot.no + ', place right ' + tot.place + ', all quantities right ' + tot.items + ', the whole note right ' + tot.all + '. Average ' + Math.round(tot.ms / Math.max(1, tot.n - tot.fail) / 1000) + ' s.');
}
/* ===== beta 1.15: the photos to check. A phone sends a picture of a delivery note and nothing else: it is saved in its own folder.
   The office opens it, the photo reader reads it then (once: what it read is kept in the description of the file), and when the note
   is saved the photo moves to the folder of the delivery photos. A photo that is not a note is marked and moved too: nothing is deleted. ===== */
var INBOX_DIR = 'CYP EAT photos to check';
function inboxFolder_() {
  var P = props_(), id = P.getProperty('inboxDir');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = folder_(), it = f.getFoldersByName(INBOX_DIR), d = it.hasNext() ? it.next() : f.createFolder(INBOX_DIR);
  P.setProperty('inboxDir', d.getId()); return d;
}
function inboxMeta_(f) { try { return JSON.parse(f.getDescription() || '{}') || {}; } catch (e) { return {}; } }
/* only a file that is in the folder of the photos to check */
function inboxFile_(id) {
  if (!/^[A-Za-z0-9_-]{10,80}$/.test(id)) return null;
  var f = DriveApp.getFileById(id), ps = f.getParents(), want = inboxFolder_().getId();
  while (ps.hasNext()) if (ps.next().getId() === want) return f;
  return null;
}
var inbox_ = {
  /* the same picture sent twice (the phone did not get the answer) is kept once */
  put: function (id, img, at) {
    var name = 'photo-' + id + '.jpg', a = inboxFolder_().getFilesByName(name); if (a.hasNext()) return { ok: true, photo: a.next().getId(), again: true };
    var b = photoFolder_().getFilesByName(name); if (b.hasNext()) return { ok: true, photo: b.next().getId(), again: true };
    var f = inboxFolder_().createFile(Utilities.newBlob(Utilities.base64Decode(img), 'image/jpeg', name));
    f.setDescription(JSON.stringify({ at: at }));
    return { ok: true, photo: f.getId() };
  },
  list: function () {
    var it = inboxFolder_().getFiles(), out = [];
    while (it.hasNext()) { var f = it.next(), m = inboxMeta_(f); out.push({ photo: f.getId(), at: m.at || f.getDateCreated().toISOString() }); }
    out.sort(function (x, y) { return x.at < y.at ? -1 : (x.at > y.at ? 1 : 0); });
    return out;
  },
  /* beta 1.48 (Mauro, 7/12: "why it takes so long to open a photo"): part 'image' gives the photo at once, with a reading already kept;
     part 'reads' reads it (when not read yet) and gives only the reading; no part: both, as before */
  read: function (id, db, part) {
    var f = inboxFile_(id); if (!f) return { ok: false, error: 'nofile' };
    var m = inboxMeta_(f), why = '';
    if (part === 'image') return { ok: true, photo: id, image: Utilities.base64Encode(f.getBlob().getBytes()), at: m.at || '', reads: m.reads || [], read: !!m.reads };
    var img = Utilities.base64Encode(f.getBlob().getBytes());
    if (!m.reads) {
      var r = readerOn_() ? readNote_(img, db, id, m.at || f.getDateCreated().toISOString()) : { ok: false, error: 'no_reader' };
      if (r.ok) { m.reads = r.reads || []; m.fast = r.model; try { f.setDescription(JSON.stringify(m)); } catch (e) {} } else why = r.error || 'reader';
    }
    return part === 'reads' ? { ok: true, photo: id, at: m.at || '', reads: m.reads || [], why: why, read: !!m.reads } : { ok: true, photo: id, image: img, at: m.at || '', reads: m.reads || [], why: why };
  },
  done: function (id, discard) {
    var f = inboxFile_(id); if (!f) return { ok: true, gone: true };
    if (discard) { var m = inboxMeta_(f); m.discarded = true; try { f.setDescription(JSON.stringify(m)); } catch (e) {} }
    f.moveTo(photoFolder_()); return { ok: true };
  }
};
/* beta 1.19: every 10 minutes Google runs readInbox: the photos to check that the better reader has not read yet are read by it, one
   after the other, for about a minute of starting time (one reading can take 4 minutes on the free key). Its reading replaces the fast
   one in the description of the file, so the office gets it when it opens the photo. A photo the better reader cannot read after 6
   tries keeps the fast reading. installReader() is run once from the editor. */
function readInbox() {
  if (!readerOn_()) return;
  /* not the script lock: the saves of the phones wait for it only 25 seconds, and one reading can take 4 minutes (review 1/12). A flag
     in the cache keeps two runs apart; it expires by itself if a run is stopped */
  var cache = CacheService.getScriptCache(); if (cache.get('readInbox')) return; cache.put('readInbox', '1', 420);
  try {
    var t0 = Date.now(), db = null, it = inboxFolder_().getFiles();
    while (it.hasNext() && Date.now() - t0 < 60000) {
      var f = it.next(), m = inboxMeta_(f);
      if (m.good || m.discarded || (m.goodTries || 0) >= 6) continue;
      db = db || store_().load();
      /* the try is counted before the reading: a run stopped during it does not retry the same photo for ever */
      m.goodTries = (m.goodTries || 0) + 1; try { f.setDescription(JSON.stringify(m)); } catch (e) {}
      var r = readCall_(Utilities.base64Encode(f.getBlob().getBytes()), db, READ_GOOD);
      if (r.ok) { m = inboxMeta_(f); m.reads = r.notes; m.good = r.model; try { f.setDescription(JSON.stringify(m)); } catch (e) {} }
    }
  } finally { cache.remove('readInbox'); }
}
function dropReader_() { ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'readInbox') ScriptApp.deleteTrigger(t); }); }
function installReader() {
  dropReader_();
  ScriptApp.newTrigger('readInbox').timeBased().everyMinutes(10).create();
  Logger.log('Done: the photos to check are read again by the better reader every 10 minutes.');
}
/* off (30/11/2026: on the free key the better reader is slow or busy, and it was not shown to read better): run stopReader() */
function stopReader() {
  dropReader_();
  Logger.log('Done: the background reader is off.');
}
/* the photo of the plan of the week a kitchen writes on paper ("Weekly food quantities"), saved on Drive and read by Gemini.
   Sapa is supper: the dinner. Every number changes from week to week. */
function readPlanPrompt_(db) {
  var places = eatPlaces(db).map(function (c) { return c.name; }).join('; ');
  var items = db.items.map(function (it) { return it.id + ' = ' + it.name + ' (in ' + it.unit + ')'; }).join('; ');
  return 'You read a photo of the weekly food plan of a canteen of the Pope John XXIII Association in Ndola, Zambia, often titled "Weekly food quantities", with the dates of the week and the name of the kitchen. ' +
    'For each day it gives the food of the day, the number of people for each meal and the quantities. "Sapa" is supper: the dinner. "Skills are included" means nothing for you. ' +
    'Some days give people for another place the kitchen cooks for, such as Ukubalula or Chinika: those are other places, not meals. ' +
    'Return only this JSON: {"readable": true or false, "kitchen": "the kitchen: one of ' + places + ', or the name as written", "week_start": "YYYY-MM-DD of the first day, or empty", "remark": "anything else written, short", ' +
    '"days": [{"day": "Monday" to "Sunday", "food": "the food of the day, short", "lunch": number of people or null, "dinner": number of people for sapa or supper or null, ' +
    '"other_places": [{"place": "the name", "people": number}], "items": [{"item": "item id", "quantity": number}]}]}. ' +
    'Item ids: ' + items + '. Give each quantity in the unit in brackets: eggs in trays (30 eggs a tray), mealie meal in bags (packs of mealie meal are bags), chickens as whole chickens, pork and fish in kg, mealie meal in bags. ' +
    'Give the total of the day for each item: when a total is written ("Tot", "Total"), give that number exactly; otherwise add up the lines. A balance or a remainder carried from another day is already counted in the total: never add it again. Leave out an item with no quantity. ' +
    'Pieces of pork or a number of people are not quantities. Dates are written day/month/year; the year is 20' + new Date().getFullYear().toString().slice(2) + ' if not written. ' +
    (shot ? 'The photo was taken on ' + Utilities.formatDate(new Date(shot), 'Africa/Lusaka', 'EEEE d MMMM yyyy') + ': a note is dated that day or earlier, never after. Read the day digit by digit: 02 and 08, 01 and 07 look alike in this handwriting; choose the one that is not after the day of the photo. ' : '') +
    'If the photo shows no plan, or it cannot be read, set "readable" to false.';
}
function readPlan_(img, db) {
  if (!readerOn_()) return { ok: false, error: 'no_reader' };
  var name = 'plan-' + Utilities.formatDate(new Date(), 'Africa/Lusaka', 'yyyy-MM-dd_HHmmss') + '.jpg';
  var file = photoFolder_().createFile(Utilities.newBlob(Utilities.base64Decode(img), 'image/jpeg', name));
  var r = gemini_(readPlanPrompt_(db), img, { models: [props_().getProperty('geminiModel') || 'gemini-flash-lite-latest', 'gemini-flash-latest'] });
  if (!r.ok) { r.photo = file.getId(); return r; }
  return { ok: true, photo: file.getId(), plan: eatPlanRead(db, r.json), model: r.model };
}
function placeId_(text, db) { return eatPlaceMatch(db, text); }
/* beta 1.19: the clerk writes "06 TRAYS EGGS", "03" bags, and Flash-Lite turned the leading 0 into 3, 6 or 8 (36 and 86 trays of eggs,
   63 bags, on the notes 29712 and 28317, 30/11/2026): a quantity written with a leading zero is taken as written. Only then: "30 EGGS"
   (written 30, one tray) keeps the quantity of the reader, which is in the unit of the app (beta 1.23, review 1/12) */
function readItems_(list, db) { var q = {}; (list || []).forEach(function (x) { var it = eatItem(db, String(x.item || '')), w = String(x.written == null ? '' : x.written).replace(/\s/g, ''); var n = /^0\d{1,2}$/.test(w) ? Number(w) : eatNum(x.quantity); if (it && n) q[it.id] = (q[it.id] || 0) + n; }); return q; }
function readOne_(r, db) {
  var centre = placeId_(r.place, db), q = readItems_(r.items, db), parts = [];
  /* a part for another place: only for items on the note, and not more than the note has */
  (r.for_others || []).forEach(function (o) {
    var pq = readItems_(o.items, db), ok = {}, any = false, to = placeId_(o.place, db), name = eatText(o.place, 60);
    for (var id in pq) if (q[id]) { ok[id] = Math.min(pq[id], q[id]); any = true; }
    if (any && name && to !== centre) parts.push({ to: to, name: to ? eatCentre(db, to).name : name, q: ok });
  });
  return { clear: r.readable !== false, no: eatNoteNo(r.note_number), date: eatIsDate(r.date) ? r.date : '', centre: centre, placeText: eatText(r.place, 60), q: q, parts: parts, recv: eatText(r.received_by, 60), remark: eatText(r.remark, 200) };
}
/* Run once from the editor after this update: Google asks Mauro to allow the photo reader (internet calls and the photo folder). */
function authorize() { UrlFetchApp.fetch('https://generativelanguage.googleapis.com/', { muteHttpExceptions: true }); photoFolder_(); Logger.log('Done: the photo reader is allowed. The key is written in the app: Overview > Settings > Photo reader.'); }
/* ===== the backup of every night: a copy of the database file in the folder "CYP EAT backups", at 2:00 (Ndola time) =====
   installBackup() is run once from the editor; Google then runs nightlyBackup() by itself every night. */
var BACKUP_DIR = 'CYP EAT backups';
function backupFolder_() { var f = folder_(), it = f.getFoldersByName(BACKUP_DIR); return it.hasNext() ? it.next() : f.createFolder(BACKUP_DIR); }
function nightlyBackup() {
  var id = props_().getProperty('dbId'); if (!id) return;
  var text = DriveApp.getFileById(id).getBlob().getDataAsString('UTF-8'), db = JSON.parse(text);
  var name = 'cyp-eat-backup-' + Utilities.formatDate(new Date(), 'Africa/Lusaka', 'yyyy-MM-dd_HHmm') + '.json';
  backupFolder_().createFile(name, text, 'application/json');
  props_().setProperty('backupLast', new Date().toISOString());
  Logger.log('Backup saved: ' + name + ' (' + db.entries.length + ' entries, ' + Math.round(text.length / 1024) + ' KB)');
}
function installBackup() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'nightlyBackup') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('nightlyBackup').timeBased().everyDays(1).atHour(2).nearMinute(0).inTimezone('Africa/Lusaka').create();
  props_().setProperty('backupOn', '1');
  nightlyBackup();
  Logger.log('Done: a backup is saved every night at about 2:00 (Ndola time), in the folder "' + BACKUP_DIR + '". One was saved now.');
}
function backupInfo_() { return { on: props_().getProperty('backupOn') === '1', last: props_().getProperty('backupLast') || '' }; }
function reply_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
/* the store for a request that should only read: a save stops the request, which is then run again with the lock */
function readOnly_(st) { var o = {}; for (var k in st) o[k] = st[k]; o.save = function () { throw new Error('needs_lock'); }; return o; }
function doPost(e) {
  var lock = null;
  try {
    var req = JSON.parse(e.postData.contents);
    /* one phone at a time, so two saves never overwrite each other */
    /* reading a photo takes several seconds and writes nothing in the database: it does not wait for the others */
    /* beta 1.15: the photos to check are files on Drive, not the database: they do not wait either */
    /* beta 1.26 (Mauro, 1/12: the sign in had become slow): a sign in only reads, so it does not wait behind the saves of the other
       phones; only when it has to write (a wrong PIN counted, a lock lifted) it is run again with the lock */
    if (req.action === 'login') {
      try { return reply_(eatHandle(req, readOnly_(store_()))); } catch (ro) { if (String(ro).indexOf('needs_lock') < 0) throw ro; }
      lock = LockService.getScriptLock(); lock.waitLock(25000);
      return reply_(eatHandle(req, store_()));
    }
    if (['hello', 'read', 'note_read', 'photo_put', 'inbox_list', 'inbox_read', 'inbox_done'].indexOf(req.action) < 0) { lock = LockService.getScriptLock(); lock.waitLock(25000); }
    return reply_(eatHandle(req, store_()));
  } catch (err) { return reply_({ ok: false, error: 'server', detail: String(err) }); }
  finally { if (lock) { try { lock.releaseLock(); } catch (x) {} } }
}
function doGet(e) { return ContentService.createTextOutput('CYP EAT shared database'); }
/* Run once from the editor: prepares the sheets and the key. */
function setup() {
  sheet_('people', PEOPLE_HEAD); sheet_('food', FOOD_HEAD); sheet_('stock', STOCK_HEAD); sheet_('deliveries', NOTE_HEAD); sheet_('log', LOG_HEAD); sheet_('comments', COM_HEAD);
  if (!props_().getProperty('key')) props_().setProperty('key', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  Logger.log('Ready. Now: Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone. Then write the web app URL in WEB_APP_URL and run the function "link".');
}
/* Run after the deployment: writes the link for the staff in the sheet "link". */
var WEB_APP_URL = '';
var APP_URL = 'https://maurobif-blip.github.io/cyp-eat/';
function link() {
  if (!WEB_APP_URL) { Logger.log('Write the web app URL (it ends with /exec) in WEB_APP_URL, then run "link" again.'); return; }
  var code = Utilities.base64EncodeWebSafe(WEB_APP_URL + '|' + props_().getProperty('key')).replace(/=+$/, '');
  var sh = sheet_('link', ['CYP EAT: link for the people who count. Keep it inside the team. They also need the data entry PIN.']);
  sh.getRange(2, 1).setValue(APP_URL + '?db=' + code);
  sh.setColumnWidth(1, 900);
  Logger.log('Done. The link is in the sheet "link", cell A2.');
}
