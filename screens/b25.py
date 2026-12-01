# beta 1.15 (Mauro, 30/11): the pictures of the delivery notes are kept on the phone and go by themselves when there is internet, as the
# documents of CYP EDU do; the person who takes them has one screen with one button; the office checks each photo and saves the note.
# Run by assemble.py after b24.
OUTBOX = r'''
/* ===== beta 1.15: the pictures kept on the phone =====
   Mauro, 30/11: "the photo must be uploaded, but on an old phone with poor internet it is a problem"; the person who takes the pictures "must
   find it very simple". A picture is never refused for lack of internet: it is kept on the phone (IndexedDB) and sent when the internet is
   there, one at a time, tried again every 30 seconds, when the phone comes back online and when the app is opened again. The phone does not
   wait for the reading and does not check the note: the office does (Photos to check). */
var OUT = { list: KV.get('out', []), busy: false, mem: {}, day: KV.get('outday', { d: '', n: 0 }), lost: KV.get('outlost', 0), noKeep: false };
function outStore(mode, fn, done) {
  var over = false; function end(v, fail) { if (over) return; over = true; done(v, fail); }
  try {
    var rq0 = indexedDB.open('cyp-eat-photos', 1);
    rq0.onupgradeneeded = function () { rq0.result.createObjectStore('p'); };
    rq0.onerror = function () { end(null, true); };
    rq0.onsuccess = function () {
      var db = rq0.result;
      try {
        var tx = db.transaction('p', mode), rq = fn(tx.objectStore('p'));
        tx.oncomplete = function () { end(rq && rq.result, false); try { db.close(); } catch (e) {} };
        tx.onerror = tx.onabort = function () { end(null, true); try { db.close(); } catch (e) {} };
      } catch (e) { end(null, true); }
    };
  } catch (e) { end(null, true); }
}
function outDraw() { if (S.sess && (S.scr === 'snap' || S.scr === 'deliver')) bgRender(); }
/* a new picture: kept first, then sent. If the phone cannot keep it, it stays in the open app and the screen says so */
function outAdd(data, cb) {
  var rec = { id: uid(), at: nowIso() };
  outStore('readwrite', function (st) { return st.put(data, rec.id); }, function (res, fail) {
    if (fail) { OUT.mem[rec.id] = data; OUT.noKeep = true; }
    OUT.list.push(rec); KV.set('out', OUT.list);
    var t = todayStr(); if (OUT.day.d !== t) OUT.day = { d: t, n: 0 }; OUT.day.n++; KV.set('outday', OUT.day);
    cb(rec); outFlush();
  });
}
function outData(id, cb) { if (OUT.mem[id]) return cb(OUT.mem[id]); outStore('readonly', function (st) { return st.get(id); }, function (res) { cb(res || null); }); }
function outDrop(id) { delete OUT.mem[id]; OUT.list = OUT.list.filter(function (x) { return x.id !== id; }); KV.set('out', OUT.list); outStore('readwrite', function (st) { return st['delete'](id); }, function () {}); }
function outFlush() {
  if (OUT.busy || !OUT.list.length || !S.cfg || !S.sess || S.sess.mode === 'entry') return;
  OUT.busy = true; var rec = OUT.list[0];
  outData(rec.id, function (data) {
    /* the picture is not on the phone any more (it could not be kept and the app was closed): it has to be taken again */
    if (!data) { outDrop(rec.id); OUT.lost++; KV.set('outlost', OUT.lost); OUT.busy = false; outDraw(); return outFlush(); }
    outDraw();
    post({ action: 'photo_put', mode: S.sess.mode, cred: S.sess.cred, id: rec.id, at: rec.at, image: data }, 180000).then(function (res) {
      OUT.busy = false;
      if (res && res.ok) { outDrop(rec.id); S.online = true; S.inboxAt = 0; outDraw(); return outFlush(); }
      if (res && res.error === 'pin') return signOut('The deliveries PIN has changed. Sign in again.');
      outDraw();
    })['catch'](function () { OUT.busy = false; outDraw(); });
  });
}
setInterval(function () { if (S.sess) { outFlush(); inboxDoneFlush(); } }, 30000);
window.addEventListener('online', function () { outFlush(); inboxDoneFlush(); });
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && S.sess) { outFlush(); inboxDoneFlush(); } });
/* the screen of the person who takes the pictures: one button, and what happened to the pictures (W3C, Making Content Usable for People with
   Cognitive and Learning Disabilities: a short critical path, no content that is not needed, feedback, no data lost, nothing to remember) */
function outState() {
  var n = OUT.list.length, t = todayStr(), today = OUT.day.d === t ? OUT.day.n : 0;
  return (today ? '<p class="snap-line"><span><strong class="num">' + today + '</strong> ' + (today === 1 ? 'picture' : 'pictures') + ' today</span></p>' : '') +
    (n ? '<p class="snap-line snap-wait" data-out="' + n + '">' + ic(OUT.busy ? 'sync' : 'wifioff') + '<span><strong class="num">' + n + '</strong> still to send. ' + (n === 1 ? 'It goes' : 'They go') + ' by ' + (n === 1 ? 'itself' : 'themselves') + ' when there is internet.</span></p>'
      : (today ? '<p class="snap-line snap-sent" data-out="0">' + ic('okc') + '<span>All sent</span></p>' : '')) +
    (OUT.noKeep && n ? banner('warn', 'This phone cannot keep the pictures: leave the app open until they are sent.') : '') +
    (OUT.lost ? banner('danger', plural(OUT.lost, 'picture was', 'pictures were') + ' not kept by this phone. Take ' + (OUT.lost === 1 ? 'it' : 'them') + ' again.', 'alert', btn('Close', 'data-a="outLostOk"')) : '');
}
SCREENS.snap = function () {
  var just = S.snapOk && Date.now() - S.snapOk < 5000;
  return '<div class="snap">' +
    '<label class="cyp-btn cyp-btn--primary snap-btn" for="cam">' + ic('camera') + '<span>Take a picture of the note</span></label>' +
    (S.snapBusy ? '<p class="snap-st" role="status">Keeping the picture…</p>' : (just ? '<p class="snap-st snap-ok" role="status">' + ic('okc') + 'Picture kept</p>' : '')) +
    '<div class="snap-info" id="snapinfo">' + outState() + '</div></div>';
};
A.snap = function (el) {
  var f = el.files && el.files[0]; if (!f) return;
  S.snapBusy = true; S.snapOk = 0; S.notice = ''; render();
  shrinkPhoto(f, function (url) {
    try { el.value = ''; } catch (e) {}
    S.snapBusy = false;
    if (!url) { S.notice = 'This picture cannot be opened. Take the picture again.'; return render(); }
    outAdd(url.split(',')[1], function () { S.snapOk = Date.now(); vibrate(); render(); setTimeout(function () { if (S.scr === 'snap') bgRender(); }, 5200); });
  });
};
A.outLostOk = function () { OUT.lost = 0; KV.set('outlost', 0); render(); };
/* ===== the photos to check: the office opens each photo, the photo reader fills the form, the person checks it with the picture and saves ===== */
S.inboxEnd = KV.get('inboxend', []);
function inboxOn() { return !!S.sess && S.sess.mode !== 'entry' && !!S.cfg; }
function inboxLoad(force) {
  if (!inboxOn() || S.inboxBusy || (!force && S.inboxAt && Date.now() - S.inboxAt < 20000)) return;
  S.inboxBusy = true;
  post({ action: 'inbox_list', mode: S.sess.mode, cred: S.sess.cred }, 30000).then(function (res) {
    S.inboxBusy = false; S.inboxAt = Date.now();
    if (!res || !res.ok) return;
    var was = inboxLeft().length, first = !S.inbox; S.inbox = res.items || [];
    var n = inboxLeft().length; KV.set('inboxn', n);
    if ((first || was !== n) && (S.scr === 'overview' || S.scr === 'deliveries' || S.scr === 'deliver')) bgRender();
  })['catch'](function () { S.inboxBusy = false; S.inboxAt = Date.now(); });
}
/* the photos still to check: without the ones just done, whose "done" is still on its way */
function inboxLeft() { return (S.inbox || []).filter(function (x) { return !S.inboxEnd.some(function (d) { return d.photo === x.photo; }); }); }
function inboxCount() { return S.inbox ? inboxLeft().length : KV.get('inboxn', 0); }
function inboxDone(photo, discard) {
  S.inboxEnd.push({ photo: photo, discard: !!discard }); KV.set('inboxend', S.inboxEnd); KV.set('inboxn', inboxLeft().length); inboxDoneFlush();
}
function inboxDoneFlush() {
  if (!inboxOn() || S.inboxEndBusy || !S.inboxEnd.length) return;
  S.inboxEndBusy = true; var d = S.inboxEnd[0];
  post({ action: 'inbox_done', mode: S.sess.mode, cred: S.sess.cred, photo: d.photo, discard: d.discard }, 30000).then(function (res) {
    S.inboxEndBusy = false; if (!res || !res.ok) return;
    S.inbox = (S.inbox || []).filter(function (x) { return x.photo !== d.photo; });
    S.inboxEnd = S.inboxEnd.filter(function (x) { return x.photo !== d.photo; }); KV.set('inboxend', S.inboxEnd); inboxDoneFlush();
  })['catch'](function () { S.inboxEndBusy = false; });
}
function inboxCard() {
  if (!inboxOn()) return '';
  inboxLoad();
  var n = inboxCount(); if (!n) return '';
  return '<div class="cyp-card cyp-card--stack" data-inbox="' + n + '">' + h3(plural(n, 'photo', 'photos') + ' to check') +
    '<p>Pictures of delivery notes taken on a phone. Open each one, check the numbers with the picture and save the note.</p>' +
    btn(S.inboxOpen ? 'Opening the photo…' : 'Check the next photo', 'data-a="inboxNext"', 'primary block', 'camera') + '</div>';
}
var RDWHY = { no_reader: 'the photo reader is not set up', reader_busy: 'the photo reader is busy', reader_key: 'the key of the photo reader is wrong' };
A.inboxNext = function () {
  if (S.inboxOpen) return;
  var it = inboxLeft()[0]; if (!it) { inboxLoad(true); return; }
  S.inboxOpen = true; S.notice = ''; S.good = ''; S.keepScroll = true; render();
  post({ action: 'inbox_read', mode: S.sess.mode, cred: S.sess.cred, photo: it.photo }, 120000).then(function (res) {
    S.inboxOpen = false;
    if (!res || !res.ok) {
      if (res && res.error === 'nofile') { S.inbox = (S.inbox || []).filter(function (x) { return x.photo !== it.photo; }); S.inboxAt = 0; }
      S.notice = res && res.error === 'nofile' ? 'This photo was already checked.' : 'The photo could not be opened. Try again.'; return render();
    }
    var reads = (res.reads || []).filter(function (r) { var hq = false; for (var k in (r.q || {})) hq = true; return r.no || r.centre || hq; });
    var rd = S.rd = { img: 'data:image/jpeg;base64,' + res.image, data: res.image, state: reads.length ? 'read' : 'failed', why: reads.length ? '' : (RDWHY[res.why] || (res.why ? 'the photo reader gave an error' : 'the photo is not clear')),
      reads: reads, t0: Date.now(), id: uid(), i: 0, saved: [], photo: res.photo, inbox: res.photo, at: res.at || '' };
    S.dv = { step: 'start' }; S.dvBack = null; S.notePre = null; S.noteNo = ''; go('note'); S.f.rdId = rd.id; S.f.photo = rd.photo;
    /* a note without a date that can be read: the day the picture was taken */
    if (rd.at && !(reads[0] && reads[0].date)) S.f.date = eatToday(rd.at);
    rdApply(rd);
  })['catch'](function () { S.inboxOpen = false; S.notice = 'The photo could not be opened. Try again.'; render(); });
};
/* beta 1.24 (comment of Mauro, 1/12: "quando c'è una foto da fare check, ma questa è una copia, dovrebbe esserci un opzione per
   rimuoverla in quanto già uppata"): when the number on the form is a note already saved, the form says the photo is probably a copy and
   the button to take it off the list says so */
function inboxDropBtn(f) {
  var no = String(f.no || '').trim(), o = no && no !== f.orig ? eatNote(view(), no) : null;
  return (o ? banner('warn', 'Note ' + esc(no) + ' is already saved (' + esc(centreName(o.centre)) + ', ' + dayName(o.date) + '): this photo is probably a copy.') : '') +
    btn(f.dropAsk ? 'Press again to take this photo off the list' : (o ? 'Already saved: take this photo off the list' : 'Not needed (a copy, or not a note): take this photo off the list'), 'data-a="inboxDrop"', 'danger');
}
A.inboxDrop = function () {
  var f = S.f, rd = S.rd; if (!rd || !rd.inbox || f.rdId !== rd.id) return;
  if (!f.dropAsk) { f.dropAsk = true; S.keepScroll = true; return render(); }
  inboxDone(rd.inbox, true); S.rd = null;
  if (S.sess.mode === 'delivery') { S.dv = { step: 'start' }; go('deliver'); } else go('deliveries');
  S.good = 'Photo taken off the list. It stays on Drive.'; render();
};
'''
def b25(s):
    def rep(a, b, n=1):
        nonlocal s
        assert s.count(a) == n, (s.count(a), a[:90]); s = s.replace(a, b)
    rep("/* deliveries */\nA.photo = function (el) {", OUTBOX + "/* deliveries */\nA.photo = function (el) {")
    # the camera on the screen with one button
    rep("else if (S.sess && S.scr === 'deliver') A.photo(this); else this.value = '';", "else if (S.sess && S.scr === 'deliver') A.photo(this); else if (S.sess && S.scr === 'snap') A.snap(this); else this.value = '';")
    # the Deliveries access opens on that screen; the page it had (picture checked at once, note by hand, saved today) is "Notes"
    rep("else if (S.sess.mode === 'delivery') { S.dv = { step: 'start' }; S.scr = 'deliver'; }", "else if (S.sess.mode === 'delivery') { S.dv = { step: 'start' }; S.scr = 'snap'; }")
    rep("(m === 'delivery' ? [['deliver', 'Deliveries', 'truck']]", "(m === 'delivery' ? [['snap', 'Pictures', 'camera'], ['deliver', 'Notes', 'truck']]")
    rep("deliver: 'deliver', more: 'more' };", "deliver: 'deliver', snap: 'snap', more: 'more' };")
    rep("if (m === 'delivery') return 'deliver'; return NAV[s];", "if (m === 'delivery') return s === 'snap' ? 'snap' : 'deliver'; return NAV[s];")
    rep("enter(S.scr); render(); sync();\n  setTimeout(installAsk, 1500);", "enter(S.scr); render(); sync(); outFlush(); inboxDoneFlush();\n  setTimeout(installAsk, 1500);")
    # the photos to check: on the page of the notes of the Deliveries access, on the delivery notes of the overview, and a line on the overview
    rep("camButton('Take a picture of the delivery note', true) + today;", "camButton('Take a picture of the delivery note', true) + inboxCard() + (OUT.list.length ? '<div class=\"snap-info\">' + outState() + '</div>' : '') + today;")
    rep("    camButton('Take a picture of the next delivery note', true) + today;", "    inboxCard() + camButton('Take a picture of the next delivery note', true) + today;")
    rep("    btn('Add a delivery note', 'data-a=\"noteNew\"', 'primary block');\n  if (gaps.length) out += banner('danger', 'Numbers not saved: '", "    btn('Add a delivery note', 'data-a=\"noteNew\"', 'primary block') + inboxCard();\n  if (gaps.length) out += banner('danger', 'Numbers not saved: '")
    rep("  var out = title('Overview') + weekBar();", "  var out = title('Overview') + weekBar();\n  inboxLoad(); if (inboxCount()) out += '<div data-inboxline>' + banner('', plural(inboxCount(), 'photo', 'photos') + ' of delivery notes to check.', 'status', btn('Open', 'data-a=\"go\" data-to=\"deliveries\"')) + '</div>';")
    # the form of the note opened from a photo to check
    rep("  var img = '<img class=\"photo rdimg\" src=\"' + rd.img + '\" alt=\"The photo of the delivery note\">';",
        "  var img = '<img class=\"photo rdimg' + (rd.inbox ? ' rdbig' : '') + '\" src=\"' + rd.img + '\" alt=\"The photo of the delivery note\">' + (rd.inbox && rd.at ? small('Picture taken on ' + dayName(eatToday(rd.at)) + '.') : '');")
    rep("return img + banner('warn', 'Filled in from the photo: check every number with the paper.' +", "return img + banner('warn', (rd.inbox ? 'Filled in from the photo: check every number with the picture.' : 'Filled in from the photo: check every number with the paper.') +")
    rep("    btn('Save the note', 'data-a=\"noteSave\"', 'primary block') +\n    (f.orig ?", "    btn('Save the note', 'data-a=\"noteSave\"', 'primary block') +\n    (S.rd && S.rd.inbox && f.rdId === S.rd.id ? inboxDropBtn(f) : '') +\n    (f.orig ?")
    rep("    if (dl) { S.dv = { step: 'saved', nos: rd.saved, unclear: 0 }; return go('deliver'); }\n  }", "    if (rd.inbox) { inboxDone(rd.inbox, false); S.rd = null; }\n    if (dl) { S.dv = { step: 'saved', nos: rd.saved, unclear: 0 }; return go('deliver'); }\n  }")
    return s
