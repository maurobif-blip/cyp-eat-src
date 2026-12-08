// beta 1.23 (review 1/12/2026): the rules of the photo reader on the Google side, run in node with the built Code.gs and fake Google
// services. Run after build/build.py: node test/reader.test.js
const fs = require('fs'), vm = require('vm'), assert = require('assert'), path = require('path');
const code = fs.readFileSync(path.join(__dirname, '..', 'site', 'Code.gs'), 'utf8');
const props = { geminiKey: 'TESTKEY' }, calls = [];
let answers = [];
const g = {
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null) }) },
  UrlFetchApp: { fetch: (url, o) => { calls.push({ url, body: JSON.parse(o.payload) }); const a = answers.shift(); return { getResponseCode: () => a.code, getContentText: () => a.text }; } },
  Utilities: { formatDate: (d) => d.toISOString().slice(0, 10) }, DriveApp: {}, SpreadsheetApp: {}, LockService: {}, ScriptApp: {}, CacheService: {}, Logger: { log: () => {} }, ContentService: {}
};
vm.createContext(g); vm.runInContext(code, g);
const db = g.eatNewDb();
const note = (no, q, at) => ({ type: 'note', centre: 'LUI', date: at.slice(0, 10), meal: '', key: 'note|' + no, data: { no: String(no), q }, at });

// 1. the quantity as written: a leading zero is taken as written, other digits keep the reader's quantity in the unit of the app
assert.deepEqual(JSON.parse(JSON.stringify(g.readItems_([{ written: '06', item: 'egg', quantity: 36 }, { written: '03 ', item: 'mm', quantity: 63 }], db))), { egg: 6, mm: 3 });
assert.deepEqual(JSON.parse(JSON.stringify(g.readItems_([{ written: '30', item: 'egg', quantity: 1 }], db))), { egg: 1 });   // "30 EGGS": one tray
assert.deepEqual(JSON.parse(JSON.stringify(g.readItems_([{ written: '180', item: 'egg', quantity: 6 }, { item: 'chk', quantity: 2 }], db))), { egg: 6, chk: 2 });

// 1b. beta 1.47: the prompt gives the day the photo was taken, and says a note is never dated after it
assert.ok(/The photo was taken on 2026-12-02: a note is dated that day or earlier, never after/.test(g.readerPrompt_(db, '2026-12-02T10:00:00Z')));

// 1c. beta 1.47: the photos read wrong before go to the reader with their right answer, before the photo to read
{
  const d2 = g.eatNewDb(); g.DriveApp.getFileById = (id) => ({ getBlob: () => ({ getBytes: () => [1, 2, 3] }) }); g.Utilities.base64Encode = () => 'AAA';
  d2.entries.push({ type: 'note', centre: 'MIN', date: '2026-12-02', meal: '', key: 'note|29721', at: '2026-12-02T10:00:00Z', data: { no: '29721', q: { egg: 7 }, photo: 'PHOTOabcdefghij', read: { no: '29721', date: '2026-12-08', centre: 'MIN', q: { egg: 7 } } } });
  const ex = g.readerExamples_(d2, '', '');
  assert.equal(ex.length, 3); assert.ok(/"note_number":"29721","date":"2026-12-02"/.test(ex[0].text), ex[0].text); assert.equal(ex[1].inline_data.data, 'AAA');
  assert.equal(g.readerExamples_(d2, '29721', '').length, 0);   // the reader test does not get the note it is tested on
}

// 2. the booklets: the last number and the food of each, from the notes saved before the time, without the note itself
db.entries = [note(28314, { mm: 10 }, '2026-11-20T08:00:00Z'), note(28316, { mm: 2 }, '2026-11-26T08:00:00Z'), note(28317, { mm: 3 }, '2026-11-27T08:00:00Z'),
  note(29710, { chk: 32 }, '2026-11-27T09:00:00Z'), note(29711, { egg: 20, chk: 4 }, '2026-11-27T10:00:00Z')];
assert.deepEqual(Array.from(g.booklets_(db, '2026-11-27T12:00:00Z', '28317')), ['29711 (Chicken, Eggs)', '28316 (Mealie meal)']);
assert.deepEqual(Array.from(g.booklets_(db, '2026-11-26T12:00:00Z', '')), ['28316 (Mealie meal)']);

// 3. a one-food booklet corrects another food read on its notes, and says so; a mixed booklet or a new number does not
let n = g.bookletFood_({ no: '28318', q: { prk: 3 }, remark: '' }, db, '', '');
assert.deepEqual(JSON.parse(JSON.stringify(n.q)), { mm: 3 }); assert.ok(/Read as Pork; this booklet carries only Mealie meal/.test(n.remark), n.remark);
n = g.bookletFood_({ no: '29712', q: { prk: 3 }, remark: '' }, db, '', ''); assert.deepEqual(JSON.parse(JSON.stringify(n.q)), { prk: 3 });   // fewer than 3 notes, mixed
n = g.bookletFood_({ no: '40001', q: { prk: 3 }, remark: '' }, db, '', ''); assert.deepEqual(JSON.parse(JSON.stringify(n.q)), { prk: 3 });

// 4. one call to Gemini: a busy model is skipped, the answer is the JSON of the text parts (thoughts left out)
const ok = (obj) => ({ code: 200, text: JSON.stringify({ candidates: [{ content: { parts: [{ text: 'thinking', thought: true }, { text: '```json\n' + JSON.stringify(obj) + '\n```' }] } }] }) });
answers = [{ code: 503, text: 'high demand' }, ok({ a: 1 })];
let r = g.gemini_('read', 'QUJD', { models: ['m1', 'm2'] });
assert.ok(r.ok, JSON.stringify(r)); assert.equal(r.model, 'm2'); assert.deepEqual(JSON.parse(JSON.stringify(r.json)), { a: 1 });
assert.ok(/models\/m1:generateContent/.test(calls[0].url) && /models\/m2:generateContent/.test(calls[1].url));
assert.equal(calls[1].body.generationConfig.mediaResolution, undefined);
answers = [{ code: 503, text: 'busy' }, { code: 503, text: 'busy' }];
assert.equal(g.gemini_('read', 'QUJD', { models: ['m1', 'm2'] }).error, 'reader_busy');
answers = [{ code: 403, text: 'API key not valid' }];
assert.equal(g.gemini_('read', 'QUJD', { models: ['m1', 'm2'] }).error, 'reader_key');
answers = [{ code: 200, text: JSON.stringify({ candidates: [{ content: { parts: [{ text: 'no json here' }] } }] }) }];
assert.equal(g.gemini_('read', 'QUJD', { models: ['m1'] }).detail, 'not json');

// 5. the script property geminiModel is tried first by the reader of the notes too
props.geminiModel = 'gemini-x'; assert.deepEqual(Array.from(g.readCfg_().models), ['gemini-x', 'gemini-flash-lite-latest', 'gemini-flash-latest']);
delete props.geminiModel; assert.deepEqual(Array.from(g.readCfg_().models), ['gemini-flash-lite-latest', 'gemini-flash-latest']);

// 6. a reading of a note through readCall_: the prompt carries the booklets, the food of a one-food booklet is corrected
calls.length = 0;
answers = [ok({ notes: [{ note_number: '28318', place: 'Luigi', date: '2026-11-30', items: [{ written: '03', item: 'prk', quantity: 63 }] }] })];
r = g.readCall_('QUJD', db, g.READ_FAST, '', '');
assert.ok(r.ok, JSON.stringify(r)); assert.deepEqual(JSON.parse(JSON.stringify(r.notes[0].q)), { mm: 3 });
assert.ok(calls[0].body.contents[0].parts[0].text.indexOf('28317 (Mealie meal)') >= 0);
// 7. beta 1.26: a sign in does not wait for the lock, unless it has to write; the other writes still take it
{
  let locks = 0, saves = 0, mustSave = false;
  g.LockService = { getScriptLock: () => ({ waitLock: () => { locks++; }, releaseLock: () => {} }) };
  g.store_ = () => ({ key: () => 'K', load: () => ({}), save: () => { saves++; } });
  g.reply_ = (x) => x;
  g.eatHandle = (req, st) => { if (mustSave) st.save({}, null); return { ok: true, action: req.action }; };
  const post = (action) => g.doPost({ postData: { contents: JSON.stringify({ action, key: 'K' }) } });
  assert.deepEqual(JSON.parse(JSON.stringify(post('login'))), { ok: true, action: 'login' }); assert.equal(locks, 0); assert.equal(saves, 0);
  mustSave = true; assert.ok(post('login').ok); assert.equal(locks, 1); assert.equal(saves, 1);   // run again with the lock, saved once
  mustSave = false; post('entry'); assert.equal(locks, 2);
  assert.throws(() => g.readOnly_({ save: () => {} }).save(), /needs_lock/);
}
// 1d. beta 1.49: a Claude key reads first; Claude busy: Gemini reads
{
  props.claudeKey = 'sk-ant-TEST';
  answers.length = 0, answers.push({ code: 200, text: JSON.stringify({ content: [{ type: 'text', text: '```json\n{"a": 1}\n```' }] }) });
  const n0 = calls.length, r = g.gemini_('read', 'IMG', g.readCfg_(), [{ text: 'example' }, { inline_data: { mime_type: 'image/jpeg', data: 'EX' } }]);
  assert.ok(r.ok && r.json.a === 1 && r.model === 'claude-haiku-5-5', JSON.stringify(r));
  const c = calls[n0]; assert.equal(c.url, 'https://api.anthropic.com/v1/messages');
  assert.deepEqual(c.body.messages[0].content.map(b => b.type), ['text', 'text', 'image', 'image']); assert.equal(c.body.messages[0].content[3].source.data, 'IMG');
  answers.push({ code: 529, text: 'overloaded' }); answers.push({ code: 200, text: JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"b": 2}' }] } }] }) });
  const r2 = g.gemini_('read', 'IMG', g.readCfg_()); assert.ok(r2.ok && r2.json.b === 2 && /gemini/.test(r2.model), JSON.stringify(r2));
  answers.push({ code: 401, text: 'bad key' }); assert.equal(g.gemini_('read', 'IMG', g.readCfg_()).error, 'reader_key');
  delete props.claudeKey;
}

console.log('reader tests 1.26: all passed');
