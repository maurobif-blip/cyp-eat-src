function placesCard(db) {
  var pl = places(db).filter(function (c) { return c.place; });
  return small('The four centres, and other places without a canteen.') +
    (pl.length ? list(pl.map(function (c) { return row('truck', esc(shown(c.name)), '', '<button class="cyp-btn cyp-btn--danger" data-a="placeOff" data-id="' + c.id + '" aria-label="Remove ' + esc(shown(c.name)) + '">Remove</button>'); }).join('')) : '') +
    card(field('Add a place', 'np', '<input id="np" class="cyp-input" type="text" data-f="np" value="' + esc(S.f.np || '') + '">') + btn('Add', 'data-a="placeAdd"', 'primary'));
}
function readerCard() {
  return card('<p>' + (S.reader ? tag('ok', 'On') + ' The photos of the delivery notes are read by ' + esc(S.readerWho || 'the photo reader') + '.' : tag('warn', 'Not set') + ' Without it, the deliveries person cannot save the photos.') + '</p>' +
    small('A Claude key (console.anthropic.com, API keys; it starts with sk-ant-) or a Gemini key (aistudio.google.com, Get API key). With both, Claude reads and Gemini reads when Claude is busy. The key goes only to the Google script.') +
    field(S.reader ? 'New key' : 'Key', 'rk', '<input id="rk" class="cyp-input" type="password" autocomplete="off" data-f="rk" value="' + esc(S.f.rk || '') + '">') +
    btn('Save the key', 'data-a="readerKey"', 'primary'));
}
A.placeAdd = function () { var n = (S.f.np || '').trim(); if (!n) return; queue({ kind: 'place_add', name: n }); S.f.np = ''; S.keepScroll = true; render(); };
A.placeOff = function (el) { var c = eatCentre(view(), el.getAttribute('data-id')); if (!c || !confirm('Remove ' + shown(c.name) + '?')) return; queue({ kind: 'place_off', cid: c.id }); S.keepScroll = true; render(); };
A.readerKey = function () {
  var k = (S.f.rk || '').trim(); if (!k) { S.notice = 'Paste the key first.'; return render(); }
  post({ action: 'reader_key', mode: 'admin', cred: S.sess.cred, value: k }).then(function (res) {
    if (res && res.ok) { S.reader = !!res.reader; if (res.who) S.readerWho = res.who; S.f.rk = ''; S.good = 'Key saved. The photos are read by ' + (res.who || 'the photo reader') + '.'; } else S.notice = 'Not saved. Try again.';
    S.keepScroll = true; render();
  }).catch(function () { S.notice = 'Saving the key needs internet.'; render(); });
};
A.grpAdd = function (el) { var c = eatCentre(view(), el.getAttribute('data-id')), t = (S.f['grp_' + c.id] || '').trim(); if (!t) return; queue({ kind: 'centre_groups', cid: c.id, groups: (c.groups || []).concat([t]) }); S.f['grp_' + c.id] = ''; S.keepScroll = true; render(); };
A.grpOff = function (el) { var c = eatCentre(view(), el.getAttribute('data-id')), g = el.getAttribute('data-g'); if (!confirm('Remove ' + g + ' from ' + shown(c.name) + '?')) return; queue({ kind: 'centre_groups', cid: c.id, groups: (c.groups || []).filter(function (x) { return x !== g; }) }); S.keepScroll = true; render(); };
A.fixSave = function (el) {
  var c = eatCentre(view(), el.getAttribute('data-id')), m = el.getAttribute('data-m'), k = 'fx_' + c.id + '_' + m, raw = S.f[k] != null ? String(S.f[k]).trim() : String((c.fixed || {})[m] || ''), n = raw === '' ? 0 : Math.round(Number(raw));
  if (!isFinite(n) || n < 0 || n > 5000) { S.notice = 'Write a number of portions, or leave it empty.'; return render(); }
  queue({ kind: 'centre_fixed', cid: c.id, meal: m, n: n || '' }); delete S.f[k]; S.notice = ''; S.good = shown(c.name) + ', ' + m + ': ' + (n ? 'always ' + n + ' portions, not counted.' : 'counted by tapping.'); S.keepScroll = true; render();
};
A.saveStaff = function () { var v = eatNum(S.f.staffN); if (v == null || v < 0 || v > 200) { S.msg = 'Write a number from 0 to 200.'; render(); return; } queue({ kind: 'entry', e: { type: 'staff', centre: S.sess.centre, date: S.date, meal: '', data: { n: Math.round(v) }, by: S.sess.nid || '', byName: myName() || 'Overview', at: nowIso() } }); S.f.staffN = null; S.keepScroll = true; render(); };
A.cdinleft = function (el) { var c = eatCentre(view(), el.getAttribute('data-id')); queue({ kind: 'centre_dinleft', cid: c.id, on: !eatDinLeft(view(), c.id) }); S.keepScroll = true; render(); };
A.switchAsk = function () { peopleFlush(); signOut(''); };
A.undoAsk = function () { openModal(undoModal); };
A.undoDo = function () { queue({ kind: 'day_undo', centre: S.sess.centre, date: S.date, byName: myName() || '', at: nowIso() }); closeModal(); S.good = 'The data of today at ' + centreName(S.sess.centre) + ' was taken out. It can be written again.'; S.keepScroll = true; render(); };
A.absentAsk = function () { openModal(absentModal); };
A.absentDo = function () { saveEntry('dskip', '', { on: true, absent: true }); closeModal(); S.keepScroll = false; render(); };
function undoModal() {
  return sheet('undot', 'Undo the data of today?', '<p class="body-strong">' + esc(centreName(S.sess.centre)) + ', ' + dayName(S.date) + '</p><p>Portions, kitchen staff, menu, quantities and leftovers written today leave the app. The menu of the week and the stock in the fridge stay. Then the day can be written again.</p>', btn('Yes, undo', 'data-a="undoDo"', 'danger block'));
}
function absentModal() {
  return sheet('abst', 'Nobody at the centre?', '<p class="body-strong">' + esc(centreName(S.sess.centre)) + ', ' + dayName(S.date) + '</p><p>The day will have no data. It does not count as zero in the overview. It can be undone.</p>', btn('Yes, nobody was there', 'data-a="absentDo"', 'danger block'));
}
/* the count of the fridge on the same day of the week as the last count (Daniela, 26/11) */
function sameDay(db, c, mon, dflt) {
  var last = null; db.entries.forEach(function (e) { if (!e.del && e.type === 'endweek' && e.centre === c && e.date < mon && (!last || e.date > last.date)) last = e; });
  if (!last) return dflt; var d = eatAddDays(mon, (eatWeekday(last.date) + 6) % 7); return d <= todayStr() ? d : dflt;
}
A.cunit = function (el) { S.f.cu[el.getAttribute('data-k')] = el.getAttribute('data-v'); S.keepScroll = true; render(); };
A.about = function (el) { var k = el.getAttribute('data-k'); S.f.ab[k] = !S.f.ab[k]; S.keepScroll = true; render(); };
/* back: the screen before; on the first screen of the day, the choice of the day; then the centre, the name, the first page */
function backTarget() {
  var gate = needDay();
  if (gate) return 'centre';
  if (S.scr === 'name') return 'signin';
  /* the pages of the bar are the top: their back is the choice of the day (Enter data), not the page seen before */
  if (navItems().some(function (x) { return x[0] === S.scr; })) return S.sess.mode === 'entry' ? 'day' : '';
  if (S.sess.mode === 'delivery' && S.scr === 'snap') return '';
  if (S.sess.mode === 'delivery' && S.scr === 'deliver') return 'snap';   /* beta 1.27: the notes saved today, opened from the two choices */
  var h = (S.hist || []).filter(function (x) { return x !== S.scr && SCREENS[x] && ['pin', 'signin', 'name', 'centre'].indexOf(x) < 0; });
  if (h.length) return h[h.length - 1];
  if (S.sess.mode === 'entry' && DAYSCR[S.scr]) return 'day';
  return '';
}
/* the first page of each access: the overview, the two choices of the Deliveries access, the Daily page of the day chosen */
A.home = function () {
  if (!S.sess || S.modal) return;
  var m = S.sess.mode, to = m === 'admin' ? 'overview' : (m === 'delivery' ? 'snap' : (S.sess.centre ? 'today' : 'centre'));
  if (m === 'admin') { S.ovC = ''; S.ovD = ''; S.scrollAt = {}; }
  if (m === 'delivery') S.dv = { step: 'start' };
  S.hist = []; if (S.scr === to) render(); else go(to, true); try { window.scrollTo(0, 0); } catch (e) {}
};
/* beta 1.33: the Back of the page and the Back of the phone walk the same history. Before, the Back of the page left the step of the phone
   behind, and the phone then needed one press for nothing (S.depth counts the steps given to the phone; see topHistory) */
A.histBack = function () { if ((S.depth || 0) > 0 && backTarget()) { try { history.back(); return; } catch (e) {} } backStep(); };
function backStep() {
  var to = backTarget(); if (!to) return;
  if (to === 'signin') return signOut('');
  if (to === 'day') { askDay(true); S.hist = []; if (!DAYSCR[S.scr]) return go('today', true); return render(); }
  if (to === 'centre') { S.hist = []; return go('centre', true); }
  while (S.hist && S.hist.length && S.hist[S.hist.length - 1] !== to) S.hist.pop();
  if (S.hist) S.hist.pop();
  go(to, true);
};
window.addEventListener('popstate', function () { if (S.popSkip) { S.popSkip = false; return; } S.depth = Math.max(0, (S.depth || 0) - 1); if (S.sess && !S.modal && backTarget()) backStep(); });
A.cleft = function (el) { var c = eatCentre(view(), el.getAttribute('data-id')); queue({ kind: 'centre_left', cid: c.id, on: !c.left }); S.keepScroll = true; render(); };
A.cmeal = function (el) {
  var c = eatCentre(view(), el.getAttribute('data-id')), m = el.getAttribute('data-m'), ms = c.meals.slice(), i = ms.indexOf(m);
  if (i >= 0) { if (ms.length === 1) { S.notice = 'A centre needs at least one meal.'; return render(); } ms.splice(i, 1); } else ms.push(m);
  queue({ kind: 'centre_meals', cid: c.id, meals: ms }); S.keepScroll = true; render();
};
A.unitSel = function (el) { var id = el.getAttribute('data-id'); S.f['un_' + id] = el.value; delete S.f['pe_' + id]; S.keepScroll = true; render(); };
A.saveUnits = function () {
  var db = view(), n = 0, miss = [];
  db.items.forEach(function (it) {
    var un = S.f['un_' + it.id] || it.unit, pack = un !== it.use, raw = S.f['pe_' + it.id], per = pack ? (raw != null ? eatNum(raw) : (it.unit === un ? it.per : null)) : 1;
    if (pack && !per) { per = 0; miss.push(it.name.toLowerCase()); }
    if (un !== it.unit || (pack && per !== it.per)) { queue({ kind: 'item_unit', iid: it.id, unit: un, per: per }); n++; }
    var po = S.f['po_' + it.id]; if (po != null && (eatNum(po) || 0) !== (it.portion || 0)) { queue({ kind: 'item_portion', iid: it.id, v: String(po).trim() === '' ? '' : eatNum(po) }); n++; } delete S.f['po_' + it.id];
    delete S.f['un_' + it.id]; delete S.f['pe_' + it.id];
  });
  S.good = n ? 'Units saved.' : 'Nothing changed.'; S.notice = miss.length ? 'Still missing: how much is in one of ' + listWords(miss) + '.' : ''; S.keepScroll = true; render();
};
A.pinChange = function (el) { S.f.which = el.getAttribute('data-w'); S.f.np1 = ''; S.f.np2 = ''; S.msg = ''; openModal(pinModal); };
A.pinSave = function () {
  var p = S.f.np1 || '';
  if (!/^\d{4}$/.test(p)) { S.msg = '4 numbers.'; return drawModal(); }
  if (p !== S.f.np2) { S.msg = 'The two PINs are not the same.'; return drawModal(); }
  if (!S.online) { S.msg = 'Changing a PIN needs internet.'; return drawModal(); }
  var salt = uid() + uid(), cred = credOf(salt, p), w = S.f.which;
  queue({ kind: 'pin_set', which: w, salt: salt, cred: cred });
  if (w === 'admin') { S.sess.cred = cred; KV.set('sess', S.sess); S.verif.admin = sha256('v:' + cred); KV.set('verif', S.verif); }
  S.msg = ''; closeModal(); S.good = ({ entry: 'Data entry PIN', admin: 'Overview PIN', delivery: 'Deliveries PIN' }[w]) + ' saved.' + (w === 'entry' ? ' Send the new PIN to the people who count.' : (w === 'delivery' ? ' Send the link and this PIN to the person who brings the deliveries.' : '')); S.keepScroll = true; render();
};
A.copyLink = function () {
  var code = btoa(S.cfg.url + '|' + S.cfg.key).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  var link = location.origin + location.pathname + '?db=' + code;
  var done = function () { S.good = 'Link copied.'; S.keepScroll = true; render(); };
  if (navigator.clipboard) navigator.clipboard.writeText(link).then(done, function () { prompt('Copy the link', link); });
  else prompt('Copy the link', link);
};
/* the comments still to do: listed and copied; a comment marked done leaves the list (it stays in the database and in the export) */
function openComments(db) { return (db.comments || []).filter(function (c) { return !c.done; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }); }
function commentLine(c) { return (c.byName || '') + ' · ' + c.screen + ' · ' + localTime(c.at); }
