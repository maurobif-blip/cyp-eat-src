SCREENS.deliveries = function () {
  var db = view(), mon = S.week, notes = eatNotes(db, mon, eatAddDays(mon, 6)), gaps = eatNoteGaps(db);
  var out = (S.sess.mode === 'admin' ? backBtn('overview', 'Overview') : weekLink()) + title('Delivery notes') + '<p class="muted">Copy the delivery notes of Self Reliance, one by one, once a week.</p>' + weekBar() +
    btn('Add a delivery note', 'data-a="noteNew"', 'primary block') + inboxCard();
  /* beta 1.47 (Mauro, 7/12: "quelle che mi segnali come mancanti non le capisco") */
  if (gaps.length) out += banner('danger', 'Missing notes: ' + gapsText(gaps) + '. The notes before and after these numbers are saved, these are not. Find them in the booklet and save them, or ask for a photo. A note torn or cancelled on paper: write it in a comment.');
  var any = false;
  places(db).forEach(function (c) {
    var ns = notes.filter(function (n) { return eatNoteHas(n, c.id); }); if (!ns.length) return; any = true;
    var tot = {}; ns.forEach(function (n) { var nq = eatNoteQ(n, c.id); for (var k in nq) tot[k] = (tot[k] || 0) + nq[k]; });
    out += h2(esc(shown(c.name))) + list(ns.map(function (n) {
      return linkRow('truck', 'No. ' + esc(n.data.no) + ' · ' + dayName(n.date), esc(noteItems(db, eatNoteQ(n, c.id))) + (n.centre === c.id ? (n.data.parts ? ' · and ' + esc(partsText(db, n.data.parts)) : '') + (lastLine(n) ? ' · ' + esc(lastLine(n)) : '') + (n.data.remark ? ' · ' + esc(n.data.remark) : '') : ' · part of the note for ' + esc(centreName(n.centre))),
        'data-a="noteOpen" data-no="' + esc(n.data.no) + '"'); }).join('') +
      row('', 'Week', esc(noteItems(db, tot))));
  });
  if (!any) out += '<p class="muted">No delivery notes saved for this week.</p>';
  return out;
};
SCREENS.note = function () {
  var db = view(), f = S.f, t = todayStr(), dl = S.sess.mode === 'delivery', pl = places(db), stock = db.items.filter(function (it) { return it.stock; });
  var others = pl.filter(function (c) { return c.id !== f.centre; });
  return (dl ? backBtn('snap', L('Back')) : backBtn('deliveries', L('Delivery notes'))) + (f.orig ? '' : langCard()) +
    title(f.orig ? 'Delivery note ' + esc(f.orig) : L('New delivery note')) + rdBox(f) +
    (f.photo && !(S.rd && f.rdId === S.rd.id) ? '<a class="cyp-btn" target="_blank" rel="noopener" href="https://drive.google.com/file/d/' + esc(f.photo) + '/view">' + ic('camera') + L('See the photo of the note') + '</a>' : '') +
    card(field(L('Note number (the red number)'), 'nno', '<input id="nno" class="cyp-input num" type="text" inputmode="numeric" autocomplete="off" data-f="no" value="' + esc(f.no) + '"' + (f.orig ? '' : ' data-focus') + '>') +
      field(L('Date on the note'), 'ndt', '<input id="ndt" class="cyp-input" type="date" max="' + t + '" data-f="date" value="' + esc(f.date) + '">') + noteDateNote(db, f)) +
    card(pl.length > 3 ? selectField(L(dl ? 'Who is the note for?' : 'Centre'), 'ncen', (f.centre ? [] : [['', L('Choose')]]).concat(pl.map(function (c) { return [c.id, shown(c.name)]; })), f.centre, 'noteCentreSel')
      : choice(L(dl ? 'Who is the note for?' : 'Centre'), pl.map(function (c) { return { l: esc(shown(c.name)), on: c.id === f.centre, at: 'data-a="noteCentre" data-id="' + c.id + '"' }; }), { name: 'ncen' })) +
    card(h3(L('What is on the note')) + stock.map(function (it) { return qRow(it.id, foodName(it), it.unit, f.q[it.id], undefined, stepOf(it.unit)); }).join('') + noteOdd(db, f)) +
    /* beta 1.47 (Mauro, 7/12: "apart for another place non si capisce benissimo perché ogni tanto è già fillata"): closed until it is needed;
       the place and the food start empty; once both are chosen, the quantity is estimated from the last notes of the two places */
    fold('noteparts', L('A part for another place') + ((f.parts || []).length ? ': ' + esc(partsText(db, f.parts)) : ''), (f.parts || []).length ? '' : L('Only when the note says that some of it goes to another place.'),
      small(L('When the note says, for example, "02 chickens for Chinika House", or is for two places. The quantities above stay the whole note.')) +
      ((f.parts || []).length ? list(f.parts.map(function (pt, i) { return row('', esc(partsText(db, [pt])), pt.est ? L('Estimated from the last notes of the two places: check it.') : '', '<button class="cyp-btn" data-a="partOff" data-i="' + i + '">Remove</button>'); }).join('')) : '') +
      field(L('Place'), 'pto', '<select id="pto" class="cyp-input" data-a-change="partPick"><option value="">' + L('Choose') + '</option>' + others.map(function (c) { return '<option value="' + c.id + '"' + (f.pto === c.id ? ' selected' : '') + '>' + esc(shown(c.name)) + '</option>'; }).join('') + '</select>') +
      field(L('Food of the part'), 'pit', '<select id="pit" class="cyp-input" data-a-change="partPick"><option value="">' + L('Choose') + '</option>' + stock.filter(function (it) { return eatNum(f.q[it.id]) > 0; }).map(function (it) { return '<option value="' + it.id + '"' + (f.pit === it.id ? ' selected' : '') + '>' + esc(foodName(it)) + ' (' + esc(it.unit) + ')</option>'; }).join('') + '</select>') +
      field(L('Quantity of the part'), 'pqt', '<input id="pqt" class="cyp-input num" type="text" inputmode="decimal" value="' + esc(f.pqt || '') + '">', f.pqtGuess ? L('Estimated from the last notes') + ' (' + esc(centreName(f.centre)) + ' ' + (f.pqtGuess.a == null ? '–' : f.pqtGuess.a) + ', ' + esc(centreName(f.pto)) + ' ' + (f.pqtGuess.b == null ? '–' : f.pqtGuess.b) + ' ' + L('on average') + '): ' + L('check it.') : '') +
      btn(L('Add the part'), 'data-a="partAdd"'), true) +
    card(field(L('Remark on the note'), 'nrm', '<input id="nrm" class="cyp-input" type="text" data-f="remark" value="' + esc(f.remark) + '">', L('For two weeks, for Chinika House…')) +
      field(L('Received by'), 'nrc', '<input id="nrc" class="cyp-input" type="text" data-f="recv" value="' + esc(f.recv) + '">')) +
    btn(L('Save the note'), 'data-a="noteSave"', 'primary block') +
    (S.rd && S.rd.inbox && f.rdId === S.rd.id ? inboxDropBtn(f) : '') +
    (f.orig ? btn(L('Remove this note'), 'data-a="noteOff"', 'danger') : '');
};
/* beta 1.47: what was done with the date read on the photo, and a date before the note saved just before (a note written later) */
function noteDateNote(db, f) {
  var out = '', sd = function (d) { return d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : ''; };
  var how = f.dateFrom === 'swap' ? ' (day and month swapped)' : (f.dateFrom === 'order' ? ' (one digit changed, to fall between the notes saved before and after this number)' : (f.dateFrom === 'next' ? ' (the date of note ' + esc(f.dateNear) + ', saved just after)' : ' (the day of the photo)'));
  if (f.dateWas && f.date && f.dateWas !== f.date) out += banner('warn', 'The photo seems to say ' + sd(f.dateWas) + (f.dateWhy === 'after' ? ', after the day of the photo' : (f.dateWhy === 'order' ? ', long before the note saved just before' : ', too long ago')) + ': the date was set to ' + sd(f.date) + how + '. Check it with the picture.');
  else if (f.dateWhy === 'none' && S.rd && f.rdId === S.rd.id) out += banner('warn', 'The date could not be read: it was set to ' + sd(f.date) + how + '. Check it with the picture.');
  if (f.noGuess && f.no) out += banner('warn', 'The red number could not be read: ' + esc(f.no) + ' is the next number of the booklet used last. Check it with the picture.');
  var nr = f.no && f.date ? eatNoteNear(db, f.no) : null;
  if (nr && nr.prev && f.date < nr.prev.date) out += small('Note ' + esc(nr.prev.no) + ' is of ' + sd(nr.prev.date) + ': this date is earlier. Right if the note was written later (back dated); otherwise check it.');
  return out;
}
/* beta 1.47: a quantity well above the last notes of the place (63 kg of pork where Minsundu gets 30 to 34) */
function noteOdd(db, f) {
  if (!f.centre) return '';
  return eatNoteOdd(db, f.centre, f.q, f.orig || '').map(function (o) { var it = eatItem(db, o.id);
    return banner('warn', esc(nf2(o.v) + ' ' + it.unit + ' of ' + it.name.toLowerCase()) + ': much more than the last ' + o.n + ' notes for ' + esc(centreName(f.centre)) + ' (' + nf2(o.lo) + (o.hi !== o.lo ? ' to ' + nf2(o.hi) : '') + ' ' + esc(it.unit) + '). Check it with the paper.'); }).join('');
}
function nf2(n) { return String(Math.round(n * 100) / 100); }
function endPill(it, s) {
  var f = S.f, n = f.nc[it.id] ? null : eatNum(f.q[it.id]), d = n == null || s.expected == null ? null : Math.round((n - s.expected) * 100) / 100;
  return f.nc[it.id] ? tag('', 'Not counted') : (d == null ? '' : (d === 0 ? tag('ok', 'As expected') : (d < 0 ? tag('danger', d + ' ' + esc(it.unit) + ' missing') : tag('warn', '+' + d + ' ' + esc(it.unit) + ' more'))));
}
function countScreen() {
  var db = view(), f = S.f, start = f.kind === 'startweek', mon = eatMonday(f.date), t = todayStr();
  var rows = db.items.filter(function (it) { return it.stock; }).map(function (it) {
    /* the person only counts: what should be there, and the difference, are for the overview (comment of 20/11).
       beta 1.8 and 1.10 (Mauro, 26/11): no scale in the canteens, and they count as they see it: whole chickens and cut pieces
       (8 or 10 in a chicken), kg and bags of about so many kg, trays and loose eggs. All of it adds up; a food can be marked "about" */
    var nc = !!f.nc[it.id], alt = countAlt(it), tog = '';
    if (alt && !nc) {
      tog += qRow('x_' + it.id, alt.label, alt.unit, f.q['x_' + it.id], undefined, alt.step);
      if (alt.ask) tog += field(alt.ask, 'bk_' + it.id, '<input id="bk_' + it.id + '" class="cyp-input num" type="text" inputmode="decimal" autocomplete="off" placeholder="' + (alt.def || 0) + '" data-f="bk_' + it.id + '" value="' + esc(f['bk_' + it.id] == null ? '' : String(f['bk_' + it.id])) + '">', alt.hint);
      tog += '<p class="small muted" id="cv_' + it.id + '">' + countConvLine(it) + '</p>';
    }
    if (!nc) tog += choice('', [{ l: 'About: not weighed, not counted one by one', on: !!f.ab[it.id], at: 'data-a="about" data-k="' + it.id + '"' }], { many: true, aria: it.name + ': about' });
    return qRow(it.id, it.name, it.unit, f.q[it.id], nc, stepOf(it.unit), tog);
  }).join('');
  /* the days of a week a count can be on: Monday to Sunday, not after today */
  var days = [0, 1, 2, 3, 4, 5, 6].map(function (i) { var d = eatAddDays(mon, i); return [d, dayName(d), d > t]; });
  return weekLink() + title(start ? 'Start of the week' : 'Stock in the fridge') + '<p>' + (start ? 'What is in the store and in the cold room at the start of the week, before any food is taken out' : 'What is in the store and in the fridge, once a week') + ' · ' + esc(centreName(S.sess.centre)) + '</p>' +
    (start ? '' : helpFold(banner('', 'Choose one day of the week for this count and always count on that same day, every week, after the last meal. Then the weeks can be compared.'))) +
    card(selectField('Day of the count', 'cday', days, f.date, 'countDaySel', dayName(f.date) + (start ? ', morning' : (f.when === 'start' ? ', morning' : ', evening'))) +
      /* beta 1.50 (Mauro, 8/12: "il cibo non arriva immediatamente"): a count made in the morning is before the deliveries and the cooking of that day */
      (start ? '' : choice('When did you count?', [{ l: 'In the morning, before the deliveries and the cooking', on: f.when === 'start', at: 'data-a="countWhen" data-w="start"' }, { l: 'In the evening, after the last meal', on: f.when === 'end', at: 'data-a="countWhen" data-w="end"' }]))) +
    card(rows) +
    btn(start ? 'Save the start of the week' : 'Save and carry to next week', 'data-a="saveCount"', 'primary block');
}

/* the count of the fridge as the cook sees it: next to the store unit, chicken also in cut pieces, kg foods also in bags,
   foods kept in bags or trays also loose (kg of mealie meal, eggs). k: pieces in a chicken (10 if not written) or kg in a bag (must be written) */
var PIECES_IN_CHICKEN = 10;
function countAlt(it) {
  if (it.id === 'chk') return { u: 'pieces', label: 'And cut pieces', unit: 'pieces', step: 1, ask: '1 chicken = how many pieces?', def: PIECES_IN_CHICKEN, hint: 'Small chickens are cut in 8. The app keeps it for next week.' };
  if (it.unit === 'kg') return { u: 'bags', label: 'And bags', unit: 'bags', step: 1, ask: '1 bag of ' + esc(it.name.toLowerCase()) + ' = about how many kg?', hint: 'Ask the cook, or lift one bag. The app keeps it for next week.' };
  if (it.unit !== it.use && it.per > 0) return { u: 'loose', label: 'And loose ' + it.use, unit: it.use, step: stepOf(it.use), per: it.per };
  return null;
}
/* what was written in the count of the fridge, in words */
function altWords(it, a) {
  var u = a.u === 'loose' ? 'loose ' + it.use : a.u, k = a.u === 'bags' && a.k ? ' of about ' + a.k + ' kg' : (a.u === 'pieces' && a.k ? ' (' + a.k + ' in a chicken)' : '');
  return (a.w ? fmt(a.w) + ' ' + it.unit + ' + ' : '') + fmt(a.n) + ' ' + u + k;
}
/* the whole count in the unit of the store; null when it cannot be worked out yet */
function countTotal(it, w, n, k) {
  var a = countAlt(it); if (!a || n == null || n === 0) return w;
  var x = a.u === 'pieces' ? n / (k > 0 ? k : PIECES_IN_CHICKEN) : (a.u === 'bags' ? (k > 0 ? n * k : null) : n / a.per);
  return x == null ? null : Math.round(((w || 0) + x) * 1000) / 1000;
}
function countConvLine(it) {
  var a = countAlt(it), w = eatNum(S.f.q[it.id]), n = eatNum(S.f.q['x_' + it.id]), k = eatNum(S.f['bk_' + it.id]);
  if (a.u === 'bags' && n && !(k > 0)) return 'Write about how many kg one bag holds.';
  if (!n) return a.u === 'pieces' ? (k > 0 ? k : PIECES_IN_CHICKEN) + ' pieces = 1 chicken.' : (a.u === 'loose' ? a.per + ' ' + esc(it.use) + ' = 1 ' + esc(it.unit.replace(/s$/, '')) + '.' : '');
  var v = countTotal(it, w, n, k); return v == null ? '' : 'All together: about ' + fmt(v) + ' ' + esc(it.unit);
}
/* the kg of one bag, or the pieces of one chicken, at a centre: from its last count that wrote it */
function lastBagKg(db, c, id) {
  var last = null; db.entries.forEach(function (e) { if (e.del || (e.type !== 'endweek' && e.type !== 'startweek') || e.centre !== c || !e.data.alt || !e.data.alt[id] || !e.data.alt[id].k) return; if (!last || e.date > last.date) last = e; });
  return last ? last.data.alt[id].k : null;
}
SCREENS.startweek = countScreen;
SCREENS.endweek = countScreen;

/* ---------- the week of one centre: stock at the start, deliveries, stock at the end ---------- */
function lastLine(n) { var d = n.data.days; return d ? 'for ' + plural(d, 'day', 'days') + (d > 1 ? ', to ' + dayName(eatNoteUntil(n)) : '') : ''; }
/* the week of one centre: the deliveries (saved by the deliveries person), the stock at the end of the week, the balance */
