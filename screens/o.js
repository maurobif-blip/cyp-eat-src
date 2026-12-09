/* beta 1.11 (Mauro, 26/11: "overview è orribile ... dovrebbe essere già tutto visibile"; "deve rispondere a quello che l'overview vuole vedere: se le mense
   stanno facendo un buon lavoro, come sta andando la gestione, se il cibo sparisce, quanto"). One page, no cover and no chapters: the canteens with a verdict,
   what to check, the food of the week (delivered, plan, taken out, a portion, the fridge), the portions, the last four weeks. A canteen opens its days. */
var DAYST = { done: ['Done', 'Menu, quantities, portions and leftovers written'], part: ['Part', 'Something not written'], none: ['Nothing', 'Nothing written'], skip: ['Not counted', 'Marked as not counted'], absent: ['Nobody there', 'Nobody of the team at the centre'], today: ['Today', 'Today, not finished yet'], future: ['', 'Still to come'], off: ['Weekend', 'No count on Saturday and Sunday'] };
/* beta 1.29 (Mauro, 1/12: "cliccare sul giorno (T) e si aprono le statistiche del giorno"): a day that has come opens that day of the canteen */
function dayDots(a, c) {
  return '<span class="dgrid">' + a.days.map(function (x) {
    var lab = dayName(x.date) + ': ' + DAYST[x.st][1], open = c && x.st !== 'future';
    return '<i class="dg dg--' + x.st + (open ? ' dg--go' : '') + '" title="' + esc(lab) + '"' + (open ? ' role="button" tabindex="0" aria-label="' + esc('Open ' + lab) + '" data-a="ovDay" data-id="' + c.id + '" data-d="' + x.date + '"' : ' role="img" aria-label="' + esc(lab) + '"') + '>' + WD[eatWeekday(x.date)].slice(0, 1) + '</i>';
  }).join('') + '</span>';
}
/* one day of one canteen: what was on the menu, the food taken out, the portions of each meal, then the facts of the Daily screen */
function ovDayBody(db, c, a, d) {
  var x = a.days.filter(function (y) { return y.date === d; })[0]; if (!x) return '';
  var nm = '<span class="' + placeClass(c.id) + ' ovname"><i class="cyp-swatch"></i>' + esc(shown(c.name)) + '</span>', head = title(nm + ' · ' + esc(dayName(d)));
  var sk = eatGet(db, 'dskip', c.id, d, '');
  if (x.st === 'absent') return head + banner('', 'Nobody of the team was at the centre' + (sk && sk.byName ? ' (' + esc(sk.byName) + ')' : '') + '. This day has no data.');
  var dm = eatDayMenu(db, c.id, d), b = eatGet(db, 'dbefore', c.id, d, ''), meals = [];
  c.meals.forEach(function (m) {
    var fx = eatFixed(db, c.id, m), pd = eatPlanDay(db, c.id, d), p = eatGet(db, 'people', c.id, d, m);
    if (fx != null) { var fd = eatFixedDay(db, c.id, d, m); meals.push(m + ' ' + fd.n + (fd.from === 'day' ? ' (written on the day)' : (fd.from === 'plan' ? ' (menu of the week)' : ' (fixed)'))); }
    else meals.push(m + ' ' + (p ? (p.data.skip ? 'not counted' : eatPlates(p) + (p.data.done ? '' : ' (counting not finished)')) : 'not counted'));
  });
  var kv = [['Written', DAYST[x.st][0] ? (x.st === 'done' ? tag('ok', 'Validated') : esc(DAYST[x.st][0])) : '–'],
    ['Menu', esc(dayMenuText(db, dm)) + (dm.saved ? '' : ' <span class="muted">(menu of the week, not written that day)</span>') + (dm.cook ? ' · head cook ' + esc(dm.cook) : '')],
    ['Food taken out', sk && sk.data.on ? 'Marked as not counted' : (b ? esc(qtyLine(db, b.data.q, b.data.u)) || '–' : 'Not counted')],
    ['Portions by meal', esc(meals.join(' · '))]];
  var gm = eatGuessMeals(db, c.id, d); if (gm) kv.push(['Meals, about', '<strong class="num">' + gm.n + '</strong> (not counted) ' + small(guessWhy(db, gm))]);
  return head + card('<dl class="cyp-kv">' + kv.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl>' + (sk && sk.data.on ? '' : dayFacts(db, c.id, d, true)), 'data-ovday');
}
/* beta 1.47: the fields the reader gets wrong most often, measured on the last notes saved from a photo */
var RFIELD = { no: 'the red number', date: 'the date', centre: 'the place', food: 'the food', qty: 'the quantities' };
function readerWeak() {
  var st = eatReaderStats(view(), 30), w = [];
  for (var k in st.f) { var x = st.f[k]; if (x.n >= 5 && x.ok / x.n < 0.8) w.push(RFIELD[k] + ' (wrong ' + (x.n - x.ok) + ' times in ' + x.n + ')'); }
  return w.length ? ' The reader often gets wrong ' + w.join(', ') + ': look at it first.' : '';
}
/* beta 1.47: how the meals of a day without a count were guessed */
function guessWhy(db, gm) {
  if (gm.from === 'pieces') return 'From the pieces the cook wrote, less the portions left.';
  return 'From the food taken out: ' + gm.by.map(function (b) { var it = eatItem(db, b.id), un = it ? (it.use || it.unit) : ''; var nm = it ? it.name.toLowerCase() : b.id; return nf2(b.v) + ' ' + esc(un) + (String(un).toLowerCase() === nm ? '' : ' of ' + esc(nm)) + ', ' + nf2(b.per) + ' ' + esc(un) + ' a portion in the 4 weeks before'; }).join('; ') + '.';
}
/* beta 1.30 (Mauro, 1/12: "che si aprano più schermate, e quindi vai avanti e indietro"): a canteen and a day of a canteen are pages of their own,
   with Back (and the Back of the phone) to the page before */
function ovName(c) { return '<span class="' + placeClass(c.id) + ' ovname"><i class="cyp-swatch"></i>' + esc(shown(c.name)) + '</span>'; }
SCREENS.ovcentre = function () {
  var db = view(), c = eatCentre(db, S.ovC); if (!c) return title('Overview') + '<p class="muted">This canteen is not in the list any more.</p>';
  var cs = canteens(db), wide = WIDE.matches, a = eatAccount(db, c.id, S.week, todayStr());
  var drows = a.days.map(function (x) { return [dayName(x.date), DAYST[x.st][0] ? (x.st === 'done' ? tag('ok', 'Validated') : (x.st === 'none' || x.st === 'part' ? tag('', DAYST[x.st][0]) : DAYST[x.st][0])) : '', x.eaten == null ? '–' : nf(x.eaten), x.plan == null ? '–' : nf(x.plan), x.cooked == null ? '–' : nf(x.cooked) + (x.why ? ' (' + esc(x.why) + ')' : ''), x.left == null ? '–' : nf(x.left), x.unacc == null ? '–' : (x.unacc ? (x.unaccBig ? tag('warn', sg(x.unacc)) : sg(x.unacc)) : '0')]; });
  /* beta 1.52: a day Done is validated (by who counts); the office does not validate any more */
  /* beta 1.47: a day without a count: the meals guessed from the food taken out */
  var gms = a.days.map(function (x) { return x.eaten == null && x.st !== 'future' ? eatGuessMeals(db, c.id, x.date) : null; });
  drows.forEach(function (r, i) { if (gms[i]) r[2] = '≈ ' + gms[i].n; });
  return title(ovName(c)) + weekBar() + '<p class="body-strong">' + verdictTag(a) + '</p>' +
    h2('Day by day') + small('Open a day to see what was eaten.') +
    (wide ? card(table([['Day'], ['Written'], ['Eaten', 1], ['Menu of the week', 1], ['Cooked', 1], ['Left', 1], ['Not accounted', 1]], drows, null, { dense: true, go: a.days.map(function (x) { return x.st === 'future' ? '' : 'data-a="ovDay" data-id="' + c.id + '" data-d="' + x.date + '"'; }) })) + small(UNACC_TXT)
      /* beta 1.41: on a phone one line for each day (the table of seven columns was cut at the third) */
      : '<div class="ovdays">' + list(a.days.map(function (x, i) {
        var r = drows[i], parts = [];
        if (x.eaten != null) parts.push('eaten ' + r[2]); else if (gms[i]) parts.push('about ' + gms[i].n + ' meals, not counted'); if (x.plan != null) parts.push('menu ' + r[3]); if (x.cooked != null) parts.push('cooked ' + r[4]); if (x.left != null) parts.push('left ' + r[5]); if (x.unacc != null) parts.push('not accounted ' + r[6]);
        return x.st === 'future' ? row('', dayName(x.date), 'Not yet') : linkRow('', dayName(x.date), parts.join(' · '), 'data-a="ovDay" data-id="' + c.id + '" data-d="' + x.date + '"', r[1]);
      }).join('')) + '</div>' + helpFold(small(UNACC_TXT), 'What the numbers mean')) +
    weekNotesCard(db, c, a) + phoneFold('plan', 'Menu of the week', '', planCard(db, cs, c.id, wide)) + h2('Fridge count') + checkCard(db, c.id, wide);
};
/* beta 1.34 (Mauro, 1/12: "che significa not accounted?"): the same words wherever the number is shown */
var UNACC_TXT = 'Not accounted: the portions cooked that are neither counted as eaten nor as left (cooked − eaten − left). Above 0: portions gone without a count. Below 0: more portions counted than cooked, so a count or the portions cooked are wrong.';
/* beta 1.39: the fridge of each canteen, this week and the week before: when it was counted and what it found */
function fridgeCell(a) { return a.fridge ? (a.missing.length ? shortTag(a) : tag('ok', 'Counted ' + WD[eatWeekday(a.fridge)])) : (a.ended ? tag('', 'Not counted') : 'Not yet'); }
function fridgeCard(db, cs, mon, t, wide) {
  var prev = eatAddDays(mon, -7), list = cs.map(function (c) { return { c: c, now: fridgeCell(eatAccount(db, c.id, mon, t)), before: fridgeCell(eatAccount(db, c.id, prev, t)) }; });
  var at = function (x) { return 'data-a="ovFridge" data-id="' + x.c.id + '" data-w="' + mon + '"'; };
  /* on a phone one line for each canteen, the two weeks under its name (a table of three columns did not fit) */
  var body = wide ? table([['Canteen'], ['This week'], ['Last week']], list.map(function (x) { return [ovName(x.c), x.now, x.before]; }), null, { go: list.map(at) })
    : list.map(function (x) { return '<a href="#" class="ovfr" ' + at(x) + '><span class="ovfr__name">' + ovName(x.c) + goIc() + '</span><span class="ovfr__wk"><span class="muted">This week</span> ' + x.now + '</span><span class="ovfr__wk"><span class="muted">Last week</span> ' + x.before + '</span></a>'; }).join('');
  return card(body) + small('A food short counts above 10% of what was expected (the canteens have no scale). Open a canteen to see each food.');
}
/* beta 1.32: the comments of the days of a canteen in the week shown */
function weekNotes(db, c, a) { return a.days.map(function (x) { return { date: x.date, t: dayNoteText(db, c.id, x.date) }; }).filter(function (n) { return n.t; }); }
function noteTag(db, c, a) { var n = weekNotes(db, c, a).length; return n ? ' ' + tag('warn', n === 1 ? '1 comment' : n + ' comments') : ''; }
function weekNotesCard(db, c, a) {
  var ns = weekNotes(db, c, a); if (!ns.length) return '';
  /* beta 1.41: one row for each comment, the whole row opens the day (the two columns left a narrow column for the words) */
  return h2('Comments of the days') + list(ns.map(function (n) { return linkRow('', esc(dayName(n.date)), esc(n.t), 'data-a="ovDay" data-id="' + c.id + '" data-d="' + n.date + '"'); }).join(''));
}
/* beta 1.45: the office corrects the day in the pages of who counts.
   beta 1.52 (Mauro, 8/12, comment from the Overview: "non capisco perché devo validare ogni giorno, no! Lasciamo a chi conta questa cosa ...
   valida automaticamente i giorni contati"): a day is validated by who counts it: complete (menu, quantities, portions, leftovers) is validated.
   No button of the office any more; the validations written in 1.45-1.51 (dvalid) stay in the data and are not shown */
function dayState(db, c, d) { var a = eatAccount(db, c.id, eatMonday(d), todayStr()); for (var i = 0; i < a.days.length; i++) if (a.days[i].date === d) return a.days[i].st; return 'none'; }
function officeCard(db, c, d) {
  var st = dayState(db, c, d), s = DAYST[st] || DAYST.none;
  return card(h3('The day') +
    '<p>' + (st === 'done' ? tag('ok', 'Validated') + ' <span class="small muted">complete, written by who counts</span>' : tag('', s[0] || 'Not complete') + ' <span class="small muted">' + esc(s[1]) + '</span>') + '</p>' +
    btn('Correct the data of this day', 'data-a="ovEdit"'), 'data-office');
}
/* beta 1.45 (Mauro, 4/12: "the app reads the comment of the day and puts what is valuable in the data"): read when the page opens; each number
   found is shown next to what is written, and goes in the data with one tap */
var NR_LABEL = { lunch: 'Portions at lunch', dinner: 'Dinner (sapa)', kitchen_staff: 'Kitchen staff who ate', cooked: 'Portions cooked', left: 'Portions left', given: 'Given away' };
function nrKey(c, d, t) { return c + '|' + d + '|' + t; }
function noteReadCard(db, c, d) {
  var n = eatGet(db, 'dnote', c.id, d, ''); if (!n || !n.data.t) return '';
  var k = nrKey(c.id, d, n.data.t); S.nr = S.nr || {}; var r = S.nr[k];
  if (!r && S.online && S.sess.mode === 'admin') { S.nr[k] = r = { busy: true }; post({ action: 'note_read', mode: S.sess.mode, cred: S.sess.cred, centre: c.id, date: d }, 90000).then(function (res) { S.nr[k] = res && res.ok ? res : { ok: false, error: res && res.error }; bgRender(); }, function () { S.nr[k] = { ok: false, error: 'net' }; bgRender(); }); }
  var now = eatNoteNow(db, c.id, d), body = '<p class="daynote">“' + esc(n.data.t) + '”' + (n.byName ? ' <span class="small muted">' + esc(n.byName) + '</span>' : '') + '</p>';
  if (!r) body += small('Read when there is internet.');
  else if (r.busy) body += '<p class="muted" aria-live="polite">Reading the comment…</p>';
  else if (!r.ok) body += small(r.error === 'no_reader' ? 'The reader is off (Settings > Photo reader).' : 'The comment could not be read now.') + btn('Read again', 'data-a="nrAgain" data-k="' + esc(k) + '"');
  else {
    var rows = (r.facts || []).map(function (f, i) {
      var it = f.item ? eatItem(db, f.item) : null, cur = f.field === 'food' ? (now.food[f.item] != null ? now.food[f.item] : null) : now[f.field], same = cur != null && Number(cur) === Number(f.value);
      return '<div class="nrrow"><div class="nrrow__t"><span class="body-strong">' + (it ? esc(it.name) + ' taken out' : NR_LABEL[f.field]) + ': ' + fmt(f.value) + (it ? ' ' + esc(it.use) : '') + '</span>' +
        '<span class="small muted">In the data: ' + (cur == null ? 'not written' : fmt(cur)) + (f.quote ? ' · “' + esc(f.quote) + '”' : '') + '</span></div>' +
        (same ? tag('ok', 'Already in the data') : btn('Put in the data', 'data-a="nrApply" data-i="' + i + '" data-k="' + esc(k) + '"')) + '</div>';
    });
    var todo = (r.facts || []).filter(function (f) { var cur = f.field === 'food' ? now.food[f.item] : now[f.field]; return !(cur != null && Number(cur) === Number(f.value)); }).length;
    body += (rows.length ? rows.join('') : '<p class="muted">No number for the data in this comment.</p>') + (r.summary ? small(esc(r.summary)) : '') + (todo > 1 ? btn('Put all in the data', 'data-a="nrApply" data-i="all" data-k="' + esc(k) + '"', 'primary') : '');
  }
  return card(h3('The comment of the day') + body, 'data-noteread');
}
function nrPut(c, d, f) {
  var db = view(), g = function (t, m) { return eatGet(db, t, c, d, m || ''); }, cp = function (e, base) { return e ? JSON.parse(JSON.stringify(e.data)) : base; };
  var put = function (type, meal, data) { queue({ kind: 'entry', e: { type: type, centre: c, date: d, meal: meal || '', data: data, by: S.sess.nid || '', byName: myName() || 'Overview', at: nowIso() } }); };
  if (f.field === 'lunch') { var p = cp(g('people', 'Lunch'), {}); p.n = f.value; p.done = true; delete p.skip; put('people', 'Lunch', p); }
  else if (f.field === 'dinner') put('people', 'Dinner', { n: f.value, done: true });
  else if (f.field === 'kitchen_staff') put('staff', '', { n: f.value });
  else if (f.field === 'cooked' || f.field === 'food') { var b = cp(g('dbefore'), { q: {}, nc: {}, u: {} }); b.q = b.q || {}; b.nc = b.nc || {}; if (f.field === 'cooked') b.pc = f.value; else { b.q[f.item] = f.value; delete b.nc[f.item]; } put('dbefore', '', b); }
  else if (f.field === 'left' || f.field === 'given') { var a = cp(g('dafter'), { q: {}, nc: {}, u: {} }); if (f.field === 'left') { a.pr = f.value; a.when = 'end'; } else a.gv = f.value; put('dafter', '', a); }
}
SCREENS.ovday = function () {
  var db = view(), c = eatCentre(db, S.ovC); if (!c || !S.ovD) return title('Overview');
  var a = eatAccount(db, c.id, eatMonday(S.ovD), todayStr()), body = ovDayBody(db, c, a, S.ovD);
  /* the day before and the day after, without going back */
  var prev = eatAddDays(S.ovD, -1), next = eatAddDays(S.ovD, 1), t = todayStr();
  return body + noteReadCard(db, c, S.ovD) + officeCard(db, c, S.ovD) + '<div class="two">' + btn(WD[eatWeekday(prev)] + ' ' + Number(prev.slice(8, 10)), 'data-a="ovDayStep" data-d="-1"', '', 'back') +
    (next <= t ? btn(WD[eatWeekday(next)] + ' ' + Number(next.slice(8, 10)), 'data-a="ovDayStep" data-d="1"', '', 'next') : '') + '</div>';
};
/* beta 1.12 (Mauro, 26/11: "there is always the warning, there's too much alarm"): red and yellow only for what the numbers say (food short in the
   fridge, portions not accounted, above the margin); what is not written yet is grey */
var VERDICT = { danger: ['danger', 'Food missing'], warn: ['warn', 'To check'], ok: ['ok', 'Good'], part: ['', 'Not complete'], none: ['', 'Nothing written'] };
function verdictTag(a) { var v = VERDICT[a.verdict] || VERDICT.none; return tag(v[0], v[1]); }
/* beta 1.50 (Mauro, 8/12: "una visione più generale: come le canteen gestiscono gli avanzi, media di pasti al giorno e picchi, percentuale di
   utilizzo del cibo ordinato (tracciabilità)"): each canteen since its first day, all the weeks together (eatOverall) */
function generalCard(db, cs, t) {
  var WDL = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], big = function (v) { return '<strong class="num ovbig">' + v + '</strong>'; };
  return cs.map(function (c) {
    var o = eatOverall(db, c.id, t), m = o.meals, l = o.left, rows = '';
    if (m.n) {
      rows += row('', 'Meals a day', plural(m.n, 'counted day', 'counted days') + ' · from ' + nf(m.min) + ' (' + WDL[eatWeekday(m.minDay)] + ' ' + dmy(m.minDay).slice(0, 5) + ') to ' + nf(m.max) + ' (' + WDL[eatWeekday(m.maxDay)] + ' ' + dmy(m.maxDay).slice(0, 5) + ')', big(nf(Math.round(m.mean))),
        m.wd.map(function (x, i) { if (!x) return ''; var r = x.mean / m.mean, v = WDL[i] + ' ' + nf(Math.round(x.mean)); return r >= 1.25 || r <= 0.75 ? tag('warn', v) : tag('', v); }).join(' '));
    } else rows += row('', 'Meals a day', 'No day counted yet', '');
    rows += l.days ? row('', 'Leftovers', 'of ' + nf(l.cooked) + ' portions cooked, on ' + plural(l.days, 'day', 'days') + ' · not accounted ' + Math.round(100 * l.unacc / l.cooked) + '%', big(Math.round(100 * l.left / l.cooked) + '%')) : row('', 'Leftovers', 'Not written yet', '');
    if (o.store) {
      db.items.forEach(function (it) { var f = o.food[it.id]; if (!f || !f.total || f.pct == null) return;
        var rest = Math.round((f.gap - f.maybe) * 100) / 100;
        rows += row('', esc(it.name) + ' traced', (f.pctMaybe > f.pct ? '+' + (f.pctMaybe - f.pct) + '% maybe on the days not written' : 'of ' + qtyUnit(Math.round(f.total * 100) / 100, it.unit)) + (f.pctMaybe < 90 && rest > 0 ? ' · ' + qtyUnit(rest, it.unit) + ' not traced' : ''), f.pctMaybe < 90 ? tag('warn', f.pct + '%') : big(f.pct + '%')); });
      rows += '<p class="small muted">Food traced, ' + dayName(o.store.startDate) + ' to ' + dayName(o.store.endDate) + ': taken out (written) + left in the fridge, out of the stock at the start + delivered.' + (o.store.noFood.length ? ' Days without the food written: ' + o.store.noFood.map(function (d) { return WDL[eatWeekday(d)] + ' ' + dmy(d).slice(0, 5); }).join(', ') + '.' : '') + '</p>';
    } else rows += row('', 'Food traced', 'Needs two fridge counts', '');
    return h3('<span class="' + placeClass(c.id) + ' ovname"><i class="cyp-swatch"></i>' + esc(shown(c.name)) + '</span>') + list(rows);
  }).join('') + small('Yellow: a day of the week a quarter above or below the mean; food traced under 90%.');
}
function shortTag(a) { return tag(a.sure ? 'danger' : 'warn', plural(a.missing.length, 'food', 'foods') + ' short'); }
function useWords(it, v) { return v == null ? '–' : (it.use === 'kg' ? Math.round(v * 1000) + ' g' : fmt(Math.round(v * 100) / 100) + ' ' + esc(it.use)); }
/* what to check: only what the numbers say, most serious first. Food short in the fridge (missing when every day has its daily count), then the portions
   cooked and not accounted for. Differences inside the margin are not listed */
function accChecks(db, cs, accs) {
  var out = [];
  cs.forEach(function (c, i) {
    var a = accs[i], nm = esc(shown(c.name));
    a.missing.forEach(function (m) { var it = eatItem(db, m.id); out.push([a.sure ? 0 : 1, c, nm + ': ' + esc(qtyUnit(m.n, m.unit)) + (m.unit.toLowerCase().indexOf(it.name.toLowerCase().slice(0, 4)) === 0 ? '' : ' of ' + esc(it.name.toLowerCase())) + ' missing in the weekly stock count of ' + dayName(a.fridge) + (m.portions ? ', about ' + plural(m.portions, 'portion', 'portions') : '') + (m.about ? ' (counted "about")' : '') + '.' + (a.sure ? '' : ' The food taken out is not written on ' + a.noFood.filter(function (d) { var k = eatWeekday(d); return k !== 6 && k !== 0; }).map(dayName).join(', ') + '.')]); });
    if (a.unaccBig && a.unacc > 0) out.push([1, c, nm + ': ' + plural(a.unacc, 'portion', 'portions') + ' cooked and not accounted for (not eaten, not left) on ' + plural(a.unaccDays, 'day', 'days') + '.']);
    if (a.unaccBig && a.unacc < 0) out.push([1, c, nm + ': ' + plural(-a.unacc, 'portion', 'portions') + ' more eaten and left than cooked: the portions cooked or counted are not right.']);
  });
  return out.sort(function (x, y) { return x[0] - y[0]; });
}
/* what is not written yet, one line for each canteen, in grey: it is not a finding */
function accGaps(a) {
  var out = [], bad = a.days.filter(function (x) { return (x.st === 'none' || x.st === 'part') && x.date < todayStr(); });
  if (bad.length) out.push(plural(bad.length, 'day', 'days') + ' not complete (' + bad.map(function (x) { return WD[eatWeekday(x.date)]; }).join(', ') + ')');
  if (!a.plan) out.push('menu of the week');
  if (!a.fridge) out.push(a.ended ? 'fridge count' : 'fridge count (not yet this week)');
  /* beta 1.50: food not in the fridge that fits in the days without the food taken out, and notes that maybe came after the count */
  if ((a.maybe || []).length) { var dbm = view(); out.push(a.maybe.map(function (m) { var it = eatItem(dbm, m.id); return qtyUnit(m.n, it.unit) + (it.unit.toLowerCase().indexOf(it.name.toLowerCase().slice(0, 4)) === 0 ? '' : ' of ' + it.name.toLowerCase()); }).join(', ') + ' not in the fridge: about ' + plural(a.maybe.reduce(function (x, m) { return x + m.portions; }, 0), 'portion', 'portions') + ', they fit in ' + a.noFood.map(function (d) { return WD[eatWeekday(d)]; }).join(', ') + ', where the food taken out is not written'); }
  if ((a.late || []).length) { var dbl = view(); out.push(a.late.map(function (m) { return 'note ' + m.no + ' (' + qtyUnit(m.n, eatItem(dbl, m.id).unit) + ' of ' + eatItem(dbl, m.id).name.toLowerCase() + ', ' + WD[eatWeekday(m.date)] + ')'; }).join(', ') + ': maybe arrived after the fridge count'); }
  return out;
}
/* a tile with a text figure (a percentage, or – when there is nothing to compare): no counting animation */
/* beta 1.23 (review 1/12): the days of a week account that are over: before today, or today once complete (a lunch counted this
   morning does not give "1 of 0 open days"): open days (not absent, not marked not counted), days with portions counted, the portions eaten, and on the days
   with a menu of the week its portions and the portions eaten */
function doneDays(a, t) {
  var f = { open: 0, days: 0, eaten: 0, plan: 0, eatenPl: 0 };
  a.days.forEach(function (x) {
    if ((x.date >= t && x.st !== 'done') || x.st === 'absent' || x.st === 'skip') return;
    f.open++; if (x.eaten == null) return;
    f.days++; f.eaten += x.eaten; if (x.plan) { f.plan += x.plan; f.eatenPl += x.eaten; }
  });
  return f;
}
function statTxt(label, txt, note) { return '<div class="cyp-stat"><span class="cyp-stat__label label-caps">' + label + '</span><span class="cyp-stat__figure figure num">' + txt + '</span><span class="cyp-stat__note">' + note + '</span></div>'; }
/* beta 1.21 (Mauro, 1/12: "tutta sta cosa è interessante riportarla nell'overview"): what the counts say over the last 4 weeks up to the
   week shown, up to the last day that is over (today only once complete): eatUsage in core.js for each canteen; here only the table */
function usageCard(db, cs, accs, mon, today, wide) {
  var from = eatAddDays(mon, -21), wkEnd = eatAddDays(mon, 6), foods = {}, use = {}, shownTo = '';
  cs.forEach(function (c, i) {
    var over = accs[i].days.some(function (x) { return x.date === today && x.st === 'done'; }) ? today : eatAddDays(today, -1), to = wkEnd < over ? wkEnd : over;
    use[c.id] = eatUsage(db, c.id, from, to); if (use[c.id].days && to > shownTo) shownTo = to; for (var k in use[c.id].food) foods[k] = 1;
  });
  var port = use;
  var ids = Object.keys(foods), shownCs = cs.filter(function (c) { return port[c.id].days; });
  if (!shownCs.length) return '';
  function per(c, k) {
    var a = use[c.id].food[k]; if (!a) return '–';
    return useWords(eatItem(db, k), a.v / a.p) + ' <span class="small muted">' + plural(a.d, 'day', 'days') + '</span>';
  }
  function pct(n, of) { return of ? Math.round(100 * n / of) + '%' : '–'; }
  var head = [['']].concat(shownCs.map(function (c) { return [esc(shown(c.name)), 1]; }));
  var rows = [['Days counted'].concat(shownCs.map(function (c) { return String(port[c.id].days); }))]
    .concat([['Portions a day'].concat(shownCs.map(function (c) { return nf(Math.round(port[c.id].eaten / port[c.id].days)); }))])
    .concat(ids.map(function (k) { return [esc(eatItem(db, k).name) + ' a portion'].concat(shownCs.map(function (c) { return per(c, k); })); }))
    .concat([['Portions left'].concat(shownCs.map(function (c) { return pct(port[c.id].left, port[c.id].cooked); }))])
    .concat([['Not accounted'].concat(shownCs.map(function (c) { return pct(port[c.id].unacc, port[c.id].cooked); }))]);
  /* on a phone: one card for the portions, one for each food, the canteens one under the other */
  function kv(list) { return '<dl class="cyp-kv">' + list.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('') + '</dl>'; }
  var cards = card(h3('Portions') + kv(shownCs.map(function (c) { var P = port[c.id]; return [esc(shown(c.name)), nf(Math.round(P.eaten / P.days)) + ' a day, ' + plural(P.days, 'day', 'days') + (P.cooked ? ' · ' + pct(P.left, P.cooked) + ' left · ' + pct(P.unacc, P.cooked) + ' not accounted' : '')]; }))) +
    ids.map(function (k) { return card(h3(esc(eatItem(db, k).name) + ' a portion') + kv(shownCs.filter(function (c) { return use[c.id].food[k]; }).map(function (c) { return [esc(shown(c.name)), per(c, k)]; }))); }).join('');
  return (wide ? card(table(head, rows)) : cards) +
    small('The 4 weeks up to ' + dayName(shownTo) + ' (a day counts once it is over or complete). A portion: the food taken out ÷ the portions that ate it, on the days with both counted (a day with two proteins counts only when the portions of each are counted) (dinner and other places from the menu of the week when they are not counted). Portions left and not accounted: share of the portions cooked, on the days with the portions cooked and the leftovers written.');
}
SCREENS.overview = function () {
  var db = view(), cs = canteens(db), wide = WIDE.matches, t = todayStr(), mon = S.week;
  var accs = cs.map(function (c) { return eatAccount(db, c.id, mon, t); });
  var tot = { plan: 0, eatenPl: 0, eatenDays: 0, open: 0, past: 0, done: 0, miss: 0, missP: 0, notes: 0, unacc: 0 };
  var fin = accs.map(function (a) { return doneDays(a, t); });
  accs.forEach(function (a, i) { var f = fin[i]; tot.eatenDays += f.days; tot.open += f.open; tot.plan += f.plan; tot.eatenPl += f.eatenPl; tot.past += a.past; tot.done += a.done; tot.miss += a.missing.length; tot.unacc += a.unacc; a.missing.forEach(function (m) { tot.missP += m.portions || 0; }); tot.notes += a.notes; if (a.fridge) tot.fridges = (tot.fridges || 0) + 1; });
  var notes = eatNotes(db, mon, eatAddDays(mon, 6)), gaps = eatNoteGaps(db);
  var out = title('Overview') + weekBar();
  inboxLoad(); if (inboxCount()) out += '<div data-inboxline>' + banner('', plural(inboxCount(), 'photo', 'photos') + ' of delivery notes to check.', 'status', btn('Open', 'data-a="go" data-to="deliveries"')) + '</div>';
  /* beta 1.39 (Mauro, 2/12: "Days complete inutile", "togli eaten against the menu", "sui box ci deve essere il rimando corrispondente",
     "short in the fridge: voglio il conteggio frighi della settimana e di quella passata, canteen per canteen"): the delivery notes open the
     notes; the fridge is a table of this week and the week before, each canteen opening its page on that week */
  out += '<div class="cyp-tiles ovtiles">' +
    '<a href="#" class="cyp-stat ovlink" data-a="go" data-to="deliveries"><span class="cyp-stat__label label-caps">Delivery notes ' + goIc() + '</span><span class="cyp-stat__figure figure num" data-count="' + notes.length + '">' + nf(notes.length) + '</span><span class="cyp-stat__note">' + (gaps.length ? 'numbers not saved: ' + esc(gapsText(gaps)) : 'this week') + '</span></a>' +
    (inboxCount() ? '<a href="#" class="cyp-stat ovlink" data-a="go" data-to="deliveries"><span class="cyp-stat__label label-caps">Photos ' + goIc() + '</span><span class="cyp-stat__figure figure num" data-count="' + inboxCount() + '">' + nf(inboxCount()) + '</span><span class="cyp-stat__note">open the photos' + goIc() + '</span></a>' : '') + '</div>';
  /* the canteens: a verdict, the days, the portions, the fridge */
  var rows = [], go = [], cards = '';
  cs.forEach(function (c, i) {
    var a = accs[i], nm = '<span class="' + placeClass(c.id) + ' ovname"><i class="cyp-swatch"></i>' + esc(shown(c.name)) + '</span>';
    var f = fin[i], por = f.days ? nf(Math.round(f.eaten / f.days)) + ' a day, ' + plural(f.days, 'day', 'days') + (f.plan ? ' · ' + Math.round(100 * f.eatenPl / f.plan) + '% of the menu' : '') : '–', una = a.cookedDays ? (a.unacc ? (a.unaccBig ? tag('warn', sg(a.unacc)) : sg(a.unacc)) : '0') : '–';
    var fr = a.fridge ? (a.missing.length ? shortTag(a) : tag('ok', WD[eatWeekday(a.fridge)])) : (a.ended ? 'Not counted' : 'Not yet');
    rows.push([nm, verdictTag(a) + noteTag(db, c, a), dayDots(a, c), por, una, a.plan ? 'Yes' : 'No', fr]); go.push(openAt(c));
    cards += '<a href="#" class="cyp-card cyp-card--stack ovc ' + placeClass(c.id) + '" ' + openAt(c) + '><span class="ovc__head">' + nm + '<span class="ovc__tags">' + verdictTag(a) + noteTag(db, c, a) + '</span>' + goIc() + '</span>' + dayDots(a, c) +
      '<dl class="cyp-kv"><div><dt>Portions a day</dt><dd>' + por + '</dd></div><div><dt>Not accounted</dt><dd>' + una + '</dd></div><div><dt>Fridge</dt><dd>' + fr + '</dd></div></dl></a>';
  });
  out += h2('Canteens this week') + (wide ? card(table([['Canteen'], ['Verdict'], ['Days (Mon to Sun)'], ['Portions a day', 1], ['Not accounted', 1], ['Menu of the week'], ['Fridge']], rows, null, { go: go })) : cards) +
    helpFold(small('<i class="dg dg--done"></i> complete · <i class="dg dg--part"></i> part written · <i class="dg dg--none"></i> nothing written · <i class="dg dg--absent"></i> nobody there or not counted · <i class="dg dg--off"></i> Saturday or Sunday, no count. Portions a day: the average of the days counted (counted + dinner and other places of the menu of the week), and against the menu of the week on the same days. ' + UNACC_TXT + ' In colour only above the margin: food short in the fridge over 10% of what passed through the store (20% when counted "about"), portions not accounted over 5% of the portions cooked.'), 'What the signs and numbers mean');
  out += fold('general', 'All the weeks together', 'meals a day, leftovers, food traced', generalCard(db, cs, t));
  var shortN = accs.filter(function (a) { return a.fridge && a.missing.length; }).length, frNot = accs.filter(function (a) { return !a.fridge; }).length;
  out += fold('fridge', 'Fridge count', shortN ? tag('warn', plural(shortN, 'canteen', 'canteens') + ' short') : (frNot ? plural(frNot, 'canteen', 'canteens') + ' not counted' : tag('ok', 'Counted')), fridgeCard(db, cs, mon, t, wide));
  /* what to check: the findings; then, in grey, what is not written yet */
  var ck = accChecks(db, cs, accs);
  var byC = cs.map(function (c) { return ck.filter(function (x) { return x[1].id === c.id; }); });
  var ckHtml = (ck.length ? list(cs.map(function (c, i) {
    var xs = byC[i]; if (!xs.length) return '';
    var tg = xs[0][0] === 0 ? tag('danger', 'Food missing') : tag('warn', 'Check');
    return row('', '<span class="' + placeClass(c.id) + ' ovname"><i class="cyp-swatch"></i>' + esc(shown(c.name)) + '</span>', '<ul class="ovck">' + xs.map(function (x) { return '<li class="ovck--' + x[0] + '">' + x[2].replace(esc(shown(c.name)) + ': ', '').replace(esc(shown(c.name)) + ', ', '') + '</li>'; }).join('') + '</ul>', '', tg);
  }).join('')) : '<p class="muted" data-nock>Nothing to check in what is written so far.</p>');
  out += fold('check', 'To check', ck.length ? tag('warn', plural(byC.filter(function (x) { return x.length; }).length, 'canteen', 'canteens')) : 'Nothing', ckHtml);
  var gapRows = cs.map(function (c, i) { var g = accGaps(accs[i]); return g.length ? row('', '<span class="' + placeClass(c.id) + ' ovname"><i class="cyp-swatch"></i>' + esc(shown(c.name)) + '</span>', esc(g.join(' · '))) : ''; }).join('');
  var gapN = cs.filter(function (c, i) { return accGaps(accs[i]).length; }).length;
  if (gapRows) out += fold('gaps', 'Not written yet', plural(gapN, 'canteen', 'canteens'), '<div data-gaps>' + list(gapRows) + '</div>' + small('Not a finding: without these the canteen cannot be judged. Food taken out on a day not written is not explained.'));
  out += fold('usage', 'What the counts say', 'the last 4 weeks', usageCard(db, cs, accs, mon, t, wide));
  /* the food of the week, canteen by canteen: what came in, what the menu asked, what was taken out, a portion, the fridge */
  var frows = [], fgo = [], fphone = '';
  cs.forEach(function (c, i) {
    var a = accs[i], lines = '';
    db.items.forEach(function (it) {
      var f = a.food[it.id]; if (!f || (!f.inn && !f.plan && !f.out && f.counted == null)) return;
      var fr = f.counted === undefined ? (f.expected != null ? 'expected ' + fmt(f.expected) : '–') : (f.counted === null ? 'not counted' : (f.expected == null ? 'counted ' + fmt(f.counted) : fmt(f.expected) + ' → ' + fmt(f.counted) + (f.about ? ' (about)' : '')));
      var df = f.diff == null ? '' : (f.diff < 0 ? (f.big ? tag(a.sure ? 'danger' : 'warn', fmt(f.diff)) : fmt(f.diff)) : (f.diff > 0 ? '+' + fmt(f.diff) : tag('ok', '0')));
      frows.push([lines ? '' : '<span class="' + placeClass(c.id) + ' ovname"><i class="cyp-swatch"></i>' + esc(shown(c.name)) + '</span>', esc(it.name) + ' (' + esc(it.unit) + ')', f.inn ? fmt(f.inn) : '–', f.planDays ? fmt(f.plan) : '–', f.outDays ? fmt(f.out) : '–', useWords(it, f.per), fr, df]); fgo.push(openAt(c));
      lines += row('', esc(it.name) + ' (' + esc(it.unit) + ')', 'Delivered ' + (f.inn ? fmt(f.inn) : '0') + ' · menu ' + (f.planDays ? fmt(f.plan) : '–') + ' · taken out ' + (f.outDays ? fmt(f.out) : '–') + ' · a portion ' + useWords(it, f.per) + ' · fridge ' + fr, '', df);
    });
    if (lines) fphone += h3('<span class="' + placeClass(c.id) + ' ovname"><i class="cyp-swatch"></i>' + esc(shown(c.name)) + '</span>') + list(lines);
  });
  out += fold('food', 'Food this week', '', small('Delivered: the delivery notes. Menu: the menu of the week, on the days written so far. Taken out: the daily counts. Fridge: start + delivered − cooked = expected, then the count. A minus is food that is not there; it is in colour above the margin.') +
    (frows.length ? (wide ? card(table([['Canteen'], ['Food'], ['Delivered', 1], ['Menu', 1], ['Taken out', 1], ['A portion', 1], ['Fridge'], ['Difference', 1]], frows, null, { go: fgo, dense: true })) : card(fphone)) : '<p class="muted">No food delivered or counted this week.</p>'));
  /* a portion, canteen against canteen: the same food should give about the same portion */
  var prow3 = [];
  db.items.forEach(function (it) {
    var v = accs.map(function (a) { var f = a.food[it.id]; return f && f.per != null ? f.per : null; }), got = v.filter(function (x) { return x != null; });
    if (!got.length) return; var avg = got.reduce(function (s, x) { return s + x; }, 0) / got.length;
    prow3.push([esc(it.name)].concat(v.map(function (x) { return x == null ? '–' : (got.length > 1 && x > avg * 1.25 ? tag('warn', useWords(it, x)) : useWords(it, x)); })));
  });
  if (prow3.length) out += fold('portion', 'A portion, canteen by canteen', '', small('The food taken out for one portion this week. In yellow: a quarter or more above the other canteens.') + card(table([['Food']].concat(cs.map(function (c) { return [esc(shown(c.name)), 1]; })), prow3, null, { dense: true })));
  /* the last four weeks */
  var wk = [-21, -14, -7, 0].map(function (o) { return eatAddDays(mon, o); }), trows = [];
  cs.forEach(function (c) {
    trows.push(['<span class="' + placeClass(c.id) + ' ovname"><i class="cyp-swatch"></i>' + esc(shown(c.name)) + '</span>'].concat(wk.map(function (w) {
      if (w > t) return '–'; var a = eatAccount(db, c.id, w, t);
      if (!a.done && !a.part && !a.eaten && !a.fridge) return '<span class="muted">Nothing written' + (a.notes ? ' · ' + plural(a.notes, 'note', 'notes') : '') + '</span>';
      return a.done + '/' + a.past + ' days · ' + nf(a.eaten) + ' portions' + (a.missing.length ? ' · ' + shortTag(a) : (a.fridge ? ' · fridge ok' : ' · no fridge count'));
    })));
  });
  out += fold('weeks', 'Last four weeks', '', card(table([['Canteen']].concat(wk.map(function (w) { return ['Week of ' + dmy(w).slice(0, 5)]; })), trows, null, { dense: true })));
  return out + '<div class="two">' + btn('Open the delivery notes', 'data-a="go" data-to="deliveries"', '', 'truck') + btn('Export all data in Excel', 'data-a="export"', '', 'down') + '</div>' +
    '<p class="small muted center">CYP EAT ' + EAT_VERSION + (S.lastSync ? ' · updated ' + new Date(S.lastSync).toTimeString().slice(0, 5) : '') + '</p>';
};

/* ===================== entering a screen: fill the form from what is saved ===================== */
function enter(scr) {
  if (!S.sess) return;
  if (scr === 'plan') { planInit(); return; }
  var db = view(), c = S.sess.centre, d = S.date, m = S.meal, e;
  if (scr === 'people') {
    var dr = KV.get('draft', {})[draftKey()];
    e = eatGet(db, 'people', c, d, m);
    if (typeof dr === 'number') dr = { n: dr };
    var keepGrp = S.f && S.f.grp && centreGroups().indexOf(S.f.grp) >= 0 ? S.f.grp : '';
    var src = dr || (e ? e.data : { n: 0 });
    S.f = { n: src.n || 0, g: JSON.parse(JSON.stringify(src.g || {})), grp: keepGrp, hist: [], done: !!src.done, skip: !!src.skip, pf: JSON.parse(JSON.stringify(src.pf || {})), pk: S.f && S.f.pk ? S.f.pk : '', q: {} };
    S.f.fxa = {}; fixedMeals().forEach(function (fm) { var r = eatFixedDay(db, c, d, fm), pn = planN(db, c, d, fm); var dp = eatGet(db, 'people', c, d, fm), said = !!(dp && !dp.data.skip && dp.data.done); S.f.q['fx_' + fm] = r && (said || pn != null) ? r.n : ''; if (said && pn != null) S.f.fxa[fm] = r.n === pn ? 'yes' : 'no'; });
    if (dr && !samePeople(e, pData())) { S.pPend = { d: d, m: m, data: pData(), k: draftKey() }; clearTimeout(S.pTimer); S.pTimer = setTimeout(peopleFlush, 1500); }
  }
  if (scr === 'menu') {
    var dm = eatDayMenu(db, c, d); S.f = { meals: JSON.parse(JSON.stringify(dm.meals)), cook: dm.cook || '' };
    if (S.f.meals.Breakfast) S.f.meals.Breakfast.isOther = !S.f.meals.Breakfast.mm && !!S.f.meals.Breakfast.other;
    for (var om in S.f.meals) if (om !== 'Breakfast') S.f.meals[om].isOther = !!S.f.meals[om].other;
  }
  if (scr === 'before' || scr === 'after') {
    var b = eatGet(db, 'dbefore', c, d, ''), rows = eatDayRows(db, c, d), id;
    e = eatGet(db, scr === 'before' ? 'dbefore' : 'dafter', c, d, '');
    if (scr === 'before' && e) { for (id in e.data.q) if (id !== 'pcs' && rows.indexOf(id) < 0) rows.push(id); for (id in (e.data.nc || {})) if (id !== 'pcs' && rows.indexOf(id) < 0) rows.push(id); }
    if (scr === 'after' && b) { rows = []; for (id in b.data.q) if (id !== 'pcs') rows.push(id); for (id in (b.data.nc || {})) if (id !== 'pcs' && rows.indexOf(id) < 0) rows.push(id); }
    var vegs = []; var dmn = eatDayMenu(db, c, d).meals; for (var mk in dmn) if (dmn[mk].veg && vegs.indexOf(dmn[mk].veg) < 0) vegs.push(dmn[mk].veg);
    S.f = { rows: rows, q: e ? JSON.parse(JSON.stringify(e.data.q)) : {}, nc: e ? JSON.parse(JSON.stringify(e.data.nc || {})) : {}, vegName: vegs.length ? 'Vegetables (' + vegs.join(', ').toLowerCase() + ')' : '' };
    /* the unit of each row: as saved; at the end of the day = the unit of the morning; new rows start in the store unit (bags, trays) */
    var su = e && e.data.u ? e.data.u : null, bu = b && b.data.u ? b.data.u : {};
    if (scr === 'before') for (var akk in EAT_ALT) S.f['ak_' + akk] = e && e.data.ak && e.data.ak[akk] != null ? e.data.ak[akk] : lastBucketKg(db, c, akk);
    S.f.u = {}; rows.forEach(function (id) { var it = eatItem(db, id); if (!it || (it.unit === it.use && !EAT_ALT[id])) return; S.f.u[id] = scr === 'after' ? (bu[id] || 'use') : (e ? ((su && su[id]) || 'use') : 'unit'); });
    /* leftovers in portions: the size of one portion of each food; saved ones show again in portions */
    if (scr === 'before') { delete S.f.q.pc; S.f.q.pc = e && e.data.pc != null ? e.data.pc : null; S.f.pcw = e && e.data.pcw ? e.data.pcw : ''; Object.keys(S.f.q).forEach(function (k) { if (k.indexOf('pp_') === 0) delete S.f.q[k]; }); if (e && e.data.pp) for (var k10 in e.data.pp) S.f.q['pp_' + k10] = e.data.pp[k10]; }
    if (scr === 'after') { S.f.when = 'end'; S.f.dn = dayNoteText(db, c, d); S.f.q = { pr: e && e.data.pr != null ? e.data.pr : null, gv: e && e.data.gv ? e.data.gv : null }; S.f.nc = {}; S.f.byFood = !!(e && e.data.prf); if (e && e.data.prf) for (var fk in e.data.prf) S.f.q['pf_' + fk] = e.data.prf[fk]; if (e && e.data.gv) S.fo.gv = true; }
    if (false) {
      S.f.ps = {}; rows.forEach(function (id) {
        var size = e && e.data.ps && e.data.ps[id] > 0 ? e.data.ps[id] : eatPortionSize(db, c, d, id); if (!(size > 0)) return;
        S.f.ps[id] = size;
        if (e && e.data.pz && e.data.pz[id] != null) { S.f.u[id] = 'portion'; S.f.q[id] = e.data.pz[id]; }
        else if (!e || e.data.q[id] == null) S.f.u[id] = 'portion';
      });
    }
  }
  if (scr === 'note') {
    var nt = S.noteNo ? eatNote(db, S.noteNo) : null;
    S.f = nt ? { orig: nt.data.no, no: nt.data.no, date: nt.date, centre: nt.centre, q: JSON.parse(JSON.stringify(nt.data.q)), nc: {}, remark: nt.data.remark || '', recv: nt.data.recv || '', days: nt.data.days || null, photo: nt.data.photo || '', parts: JSON.parse(JSON.stringify(nt.data.parts || [])) }
      : { orig: '', no: '', date: todayStr(), centre: S.sess.mode === 'delivery' ? '' : (c || db.centres[0].id), q: {}, nc: {}, remark: '', recv: '', days: null, parts: [] };
    /* beta 1.38 (Mauro, 2/12: "sbaglia la canteen, mette sempre Minsundu"): the centre given by default is not a choice; the photo replaces it */
    if (!nt) S.f.centreDef = S.f.centre;
    /* a note read from a photo and corrected by hand starts with what the picture says */
    if (!nt && S.notePre) { var pr = S.notePre; S.f.no = pr.no || ''; S.f.date = pr.date || todayStr(); S.f.centre = pr.centre || ''; S.f.q = JSON.parse(JSON.stringify(pr.q || {})); S.f.parts = JSON.parse(JSON.stringify(pr.parts || [])); S.f.remark = pr.remark || ''; S.f.recv = pr.recv || ''; S.f.photo = pr.photo || ''; }
    S.notePre = null;
  }
  if (scr === 'startweek' || scr === 'endweek') {
    /* the count already saved this week, else Monday (start) or today, Sunday at most (end) */
    var sun = eatAddDays(S.week, 6), t = todayStr();
    e = eatWeekCount(db, c, S.week, scr);
    S.f = { kind: scr, date: e ? e.date : (scr === 'startweek' ? S.week : sameDay(db, c, S.week, sun < t ? sun : t)), q: e ? JSON.parse(JSON.stringify(e.data.q)) : {}, nc: e ? JSON.parse(JSON.stringify(e.data.nc || {})) : {} }; if (e && e.data.when) S.f.when = e.data.when;
    S.f.cu = {}; S.f.ab = e && e.data.ab ? JSON.parse(JSON.stringify(e.data.ab)) : {};
    db.items.forEach(function (it) { var a = e && e.data.alt ? e.data.alt[it.id] : null; if (a) { S.f.q[it.id] = a.w || 0; S.f.q['x_' + it.id] = a.n; if (a.k) S.f['bk_' + it.id] = a.k; } if (!S.f['bk_' + it.id] && countAlt(it) && countAlt(it).ask) { var lk = lastBagKg(db, c, it.id); if (lk) S.f['bk_' + it.id] = lk; } });
  }
}
function defaultMeal() {
  var ms = countMeals(), h = new Date(Date.now() + 2 * 3600000).getUTCHours();
  var want = h < 10 ? 'Breakfast' : (h < 16 ? 'Lunch' : 'Dinner');
  if (ms.indexOf(want) >= 0) return want;
  return ms.indexOf('Lunch') >= 0 ? 'Lunch' : ms[0];
}
function startSession() {
  S.fullNext = true; /* a new sign in reads everything again: the overview also gets the comments */
  S.ovOn = false; S.ovSec = 'plates'; S.ovC = ''; S.from = ''; S.keepF = null;
  S.date = todayStr(); S.today = S.date; S.week = eatMonday(S.date); askDay(false);
  if (S.sess.mode === 'admin') { S.scr = 'home'; }
  else if (S.sess.mode === 'delivery') { S.dv = { step: 'start' }; S.scr = 'snap'; }
  else if (!S.sess.nid) S.scr = 'name';
  else S.scr = 'centre'; /* every time the app is opened: which centre, then which day */
  enter(S.scr); render(); sync(); outFlush(); inboxDoneFlush();
  setTimeout(installAsk, 1500);
}
function signOut(msg) { S.hist = []; S.sess = null; KV.del('sess'); S.scr = 'signin'; S.pin = ''; S.msg = msg || ''; S.notice = msg || ''; render(); }

/* ===================== actions ===================== */
var A = {};
/* beta 1.30: a part of Settings is a page: Back (and the Back of the phone) comes back to the list */
A.setSec = function (el) { var s2 = el.getAttribute('data-s'); if (!s2) return S.scr === 'setsec' && backTarget() ? A.histBack() : go('settings'); S.setSec = s2; go('setsec'); };
SCREENS.setsec = function () { return S.setSec ? SCREENS.settings() : title('Settings'); };
A.rmCentre = function (el) { S.f.rc = el.value; S.f.rt = {}; S.good = ''; S.keepScroll = true; render(); };
A.rmDay = function (el) { if (eatIsDate(el.value) && el.value <= todayStr()) { S.f.rd = el.value; S.f.rt = {}; } S.good = ''; S.keepScroll = true; render(); };
A.rmPick = function (el) { var g = el.getAttribute('data-g'); S.f.rt = S.f.rt || {}; S.f.rt[g] = !rmOn(g); S.keepScroll = true; render(); };
A.rmAsk = function () { if (rmPicked(view()).length) openModal(rmModal); };
A.rmDo = function () {
  var picked = rmPicked(view()), types = []; if (!picked.length) return closeModal();
  picked.forEach(function (g) { types = types.concat(g.types); });
  queue({ kind: 'day_clean', centre: S.f.rc, date: S.f.rd, types: types });
  closeModal(); S.f.rt = {}; S.notice = '';
  S.good = 'Removed from ' + centreName(S.f.rc) + ', ' + dayName(S.f.rd) + ': ' + listWords(picked.map(function (g) { return g.name.toLowerCase(); })) + '.';
  S.keepScroll = true; render();
};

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
function outDraw() { if (S.sess || S.scr === 'signin') bgRender(); }   /* beta 1.37: the bar and the sign-in count follow the photos on every screen */
/* a new picture: kept first, then sent. If the phone cannot keep it, it stays in the open app and the screen says so */
function outAdd(data, cb) {
  var rec = { id: uid(), at: nowIso(), mode: S.sess ? S.sess.mode : '', cred: S.sess ? S.sess.cred : '', db: S.cfg ? linkCode(S.cfg) : '' }; keepLink(S.cfg);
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
  if (OUT.busy || !OUT.list.length) return;
  /* beta 1.37: a photo goes with the access that took it, also when another access is signed in; an old photo without it waits for Deliveries */
  var rec = OUT.list[0], cfg = linkCfg(rec.db), mode = rec.cred ? rec.mode : (S.sess && S.sess.mode !== 'entry' ? S.sess.mode : ''), cred = rec.cred || (S.sess ? S.sess.cred : '');
  if (!cfg || !mode) return;
  OUT.busy = true;
  outData(rec.id, function (data) {
    /* the picture is not on the phone any more (it could not be kept and the app was closed): it has to be taken again */
    if (!data) { outDrop(rec.id); OUT.lost++; KV.set('outlost', OUT.lost); OUT.busy = false; outDraw(); return outFlush(); }
    outDraw();
    post({ action: 'photo_put', mode: mode, cred: cred, id: rec.id, at: rec.at, image: data }, 180000, cfg).then(function (res) {
      OUT.busy = false;
      if (res && res.ok) { outDrop(rec.id); S.online = true; S.inboxAt = 0; outDraw(); return outFlush(); }
      if (res && res.error === 'pin') return S.sess && S.sess.mode === mode ? signOut('The deliveries PIN has changed. Sign in again.') : outDraw();
      outDraw();
    })['catch'](function () { OUT.busy = false; outDraw(); });
  });
}
setInterval(function () { outFlush(); if (S.sess) inboxDoneFlush(); }, 30000);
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
  return '<div class="snap">' +
    '<label class="cyp-btn cyp-btn--primary snap-btn' + (S.snapBusy || S.camOpen ? ' is-busy' : '') + '" for="cam" aria-label="Take a picture of the note">' + ic(S.snapBusy ? 'sync' : 'camera') + '<span>' + (S.snapBusy ? 'Wait…' : (S.camOpen ? 'Opening…' : 'Picture')) + '</span></label>' +
    (S.snapBusy ? '<p class="snap-st" role="status">Keeping the picture…</p>' : (S.snapThumb ? '<div class="snap-last" role="status" aria-label="Picture kept"><img src="' + S.snapThumb + '" alt="">' + ic('okc') + '</div>' : '')) +
    btn('Write the note by hand', 'data-a="dvHand"', 'block snap-hand', 'pen') +
    snapMarks() +
    '<div class="snap-info" id="snapinfo">' + outState() + '</div>' +
    (isStandalone() ? '' : (S.installEvt ? btn('Put CYP EAT on this phone', 'data-a="install"', 'block', 'phone') : btn('Put CYP EAT on this phone', 'data-a="installOpen"', 'block', 'phone'))) +
    /* beta 1.27 (Mauro, 1/12): the notes saved today (to see or correct one, and the photos to check), at the bottom, well apart from the two choices */
    '<div class="snap-more">' + btn('Notes saved today', 'data-a="go" data-to="deliver"', 'block', 'truck') + '</div></div>';
};
A.snap = function (el) {
  var f = el.files && el.files[0]; S.camOpen = 0; if (!f) { if (S.scr === 'snap') render(); return; }
  S.snapBusy = true; S.snapOk = 0; S.notice = ''; render();
  shrinkPhoto(f, function (url) {
    try { el.value = ''; } catch (e) {}
    S.snapBusy = false;
    if (!url) { S.notice = 'This picture cannot be opened. Take the picture again.'; errSignal(); return render(); }
    outAdd(url.split(',')[1], function () { S.snapOk = Date.now(); S.snapThumb = url; okSignal(); render(); });
  });
};
/* one symbol for each picture of today: a green tick when sent, a clock while it waits for internet (no reading needed) */
function snapMarks() {
  var t = todayStr(), today = OUT.day.d === t ? OUT.day.n : 0, wait = Math.min(OUT.list.length, today), sent = today - wait, h = '';
  if (!today) return '';
  for (var i = 0; i < Math.min(today, 24); i++) h += '<span class="snap-mark ' + (i < sent ? 'is-sent' : 'is-wait') + '">' + ic(i < sent ? 'okc' : 'clock') + '</span>';
  return '<div class="snap-marks" aria-label="' + today + ' pictures today, ' + sent + ' sent">' + h + '</div>';
}
/* beta 1.28 (Mauro, 1/12): a sound for "done" and one for "not done", different from the click of a touch, so the result is known
   without reading. Done: two notes going up and a double vibration. Not done: one low note and a long vibration */
function tones(list, vol) {
  try { var a = S.audio; if (!a) return; if (a.state === 'suspended') a.resume(); var t0 = a.currentTime;
    list.forEach(function (n) { var o = a.createOscillator(), g = a.createGain(), t = t0 + n[1]; o.type = n[3] || 'sine'; o.frequency.value = n[0]; g.gain.setValueAtTime(0.0001, a.currentTime); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + n[2]); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + n[2] + 0.01); });
  } catch (e) {}
}
function okSignal() {
  try { if (navigator.vibrate) navigator.vibrate([90, 70, 90]); } catch (e) {}
  tones([[660, 0, 0.14], [990, 0.13, 0.3]], 0.2);
}
function errSignal() {
  try { if (navigator.vibrate) navigator.vibrate(400); } catch (e) {}
  tones([[200, 0, 0.45, 'triangle']], 0.3);
}
/* the phone lets a page make a sound only after a touch: the sound is made ready at the first touch */
document.addEventListener('pointerdown', function () { try { if (!S.audio) { var C = window.AudioContext || window.webkitAudioContext; if (C) S.audio = new C(); } else if (S.audio.state === 'suspended') S.audio.resume(); } catch (e) {} }, { passive: true });
/* beta 1.26 (Mauro, 1/12: "quando do un comando dovrebbe rispondere subito"): every touch on a button, a key or a choice gives a short
   vibration at once; on the Deliveries access (Seferino) also a short low sound */
function pressSignal(ev) {
  var t = ev.target && ev.target.closest ? ev.target.closest('button, a, label, [data-a]') : null;
  if (!t || t.disabled || t.getAttribute('aria-disabled') === 'true') return;
  try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
  /* the sound: on the Deliveries access, and before entering on a phone that used it last (or while its PIN is typed) (Mauro, 1/12) */
  if (!(S.sess ? S.sess.mode === 'delivery' : (S.pinMode === 'delivery' || KV.get('lastmode', '') === 'delivery'))) return;
  try { var a = S.audio; if (!a) return; if (a.state === 'suspended') a.resume(); var o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = 520; g.gain.setValueAtTime(0.12, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.08); o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + 0.09); } catch (e) {}
}
document.addEventListener('pointerdown', pressSignal, { passive: true });
/* the camera of an old phone takes a few seconds to open: the button says so at once and takes no second tap meanwhile. It comes back
   when the picture arrives, when the person comes back without a picture, or after 20 seconds */
S.camOpen = 0;
function camReset() { if (!S.camOpen) return; S.camOpen = 0; if (S.scr === 'snap' && !S.snapBusy) { S.keepScroll = true; render(); } }
document.addEventListener('click', function (ev) {
  var l = ev.target && ev.target.closest ? ev.target.closest('label[for="cam"]') : null; if (!l) return;
  if (S.camOpen && Date.now() - S.camOpen < 20000) { ev.preventDefault(); return; }
  S.camOpen = Date.now();
  setTimeout(function () { l.classList.add('is-busy'); var x = l.querySelector('span'); if (x) x.textContent = 'Opening…'; }, 0);
  setTimeout(camReset, 20000);
});
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && S.camOpen) setTimeout(function () { if (!S.snapBusy) camReset(); }, 1500); });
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
    if ((first || was !== n) && (S.scr === 'home' || S.scr === 'overview' || S.scr === 'deliveries' || S.scr === 'deliver')) bgRender();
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
    btn(S.inboxOpen ? 'Opening the photo…' : 'Check the next photo', 'data-a="inboxNext"', 'primary block', 'camera') + inboxList() + '</div>';
}
var RDWHY = { no_reader: 'the photo reader is not set up', reader_busy: 'the photo reader is busy', reader_key: 'the key of the photo reader is wrong' };
/* beta 1.47 (comments of Mauro, 7/12: "give me possibility to see next photo", "devo poter sfogliare le foto ricevute"): the photos to
   check can be browsed: Previous and Next on the photo, and the list of all of them on the page of the delivery notes */
function inboxAt() { var L = inboxLeft(), rd = S.rd; for (var i = 0; i < L.length; i++) if (rd && rd.inbox === L[i].photo) return i; return -1; }
A.inboxNext = function () { var L = inboxLeft(); if (!L.length) { inboxLoad(true); return; } inboxOpen(L[0]); };
A.inboxStep = function (el) {
  var L = inboxLeft(), i = inboxAt(), d = Number(el.getAttribute('data-d')) || 1; if (!L.length) return;
  inboxOpen(L[i < 0 ? 0 : (i + d + L.length) % L.length]);
};
A.inboxPick = function (el) { var p = el.getAttribute('data-p'), it = inboxLeft().filter(function (x) { return x.photo === p; })[0]; if (it) inboxOpen(it); };
function inboxShot(x) { var t = new Date(Date.parse(x.at) + 2 * 3600000).toISOString(); return dayName(t.slice(0, 10)) + ', ' + t.slice(11, 16); }
function inboxList() {
  var L = inboxLeft(); if (L.length < 2) return '';
  return fold('inboxall', 'All the photos to check (' + L.length + ')', 'Tap one to open it.', list(L.slice().reverse().map(function (x) {
    return '<button type="button" class="cyp-row inboxrow" data-a="inboxPick" data-p="' + esc(x.photo) + '">' +
      '<img class="inboxthumb" loading="lazy" alt="" src="https://drive.google.com/thumbnail?id=' + encodeURIComponent(x.photo) + '&amp;sz=w240" onerror="this.style.display=\'none\'">' +
      '<span class="cyp-row__main">Photo of ' + esc(inboxShot(x)) + '</span></button>';
  }).join('')));
}
/* beta 1.48 (Mauro, 7/12: "why it takes so long to open a photo"): the photo opens first, the reading comes after (the form says
   "Reading the photo…" and can be written meanwhile). While one photo is checked, the next is read on Google and its picture kept here,
   so Next opens it at once. An older script answers both at once, as before. */
S.inboxImg = {};
function inboxGet(photo, part, ms) { return post({ action: 'inbox_read', mode: S.sess.mode, cred: S.sess.cred, photo: photo, part: part }, ms); }
function inboxPrefetch() {
  var L = inboxLeft(), i = inboxAt(), nx = L.length > 1 && i >= 0 ? L[(i + 1) % L.length] : null; if (!nx || S.inboxImg[nx.photo]) return;
  var keep = {}; keep[nx.photo] = { pending: true }; if (S.rd && S.rd.inbox && S.inboxImg[S.rd.inbox]) keep[S.rd.inbox] = S.inboxImg[S.rd.inbox]; S.inboxImg = keep;
  inboxGet(nx.photo, 'reads', 120000).then(function (res) {
    if (!res || !res.ok || !S.inboxImg[nx.photo]) return;
    return inboxGet(nx.photo, 'image', 60000).then(function (r2) { if (r2 && r2.ok && r2.image && S.inboxImg[nx.photo]) S.inboxImg[nx.photo] = r2; });
  })['catch'](function () { delete S.inboxImg[nx.photo]; });
}
function inboxOpen(it) {
  if (S.inboxOpen || !it) return;
  S.inboxOpen = true; S.notice = ''; S.good = ''; S.keepScroll = true; render();
  var have = S.inboxImg[it.photo], first = have && have.image ? Promise.resolve(have) : inboxGet(it.photo, 'image', 60000);
  first.then(function (res) {
    S.inboxOpen = false;
    if (!res || !res.ok) {
      if (res && res.error === 'nofile') { S.inbox = (S.inbox || []).filter(function (x) { return x.photo !== it.photo; }); S.inboxAt = 0; }
      S.notice = res && res.error === 'nofile' ? 'This photo was already checked.' : 'The photo could not be opened. Try again.'; return render();
    }
    var known = res.read === undefined || res.read || (res.reads || []).length;
    var rd = S.rd = { img: 'data:image/jpeg;base64,' + res.image, data: res.image, state: 'reading', why: '', reads: [], cut: [], t0: Date.now(), id: uid(), i: 0, saved: [], photo: res.photo, inbox: res.photo, at: res.at || '' };
    S.dv = { step: 'start' }; S.dvBack = null; S.notePre = null; S.noteNo = ''; go('note'); S.f.rdId = rd.id; S.f.photo = rd.photo;
    if (rd.at) S.f.date = eatToday(rd.at);
    var done = function (r) {
      var rk = rdKeep(r && r.ok ? r.reads : []); rd.reads = rk.reads; rd.cut = rk.cut; rd.state = rd.reads.length ? 'read' : 'failed';
      rd.why = rd.reads.length ? '' : (RDWHY[r && r.why] || (r && r.why ? 'the photo reader gave an error' : (r && r.ok ? 'the photo is not clear' : 'no answer from the photo reader')));
      rdApply(rd); if (S.rd === rd && !S.modal) { S.keepScroll = true; render(); }
    };
    if (known) done(res);
    else {
      rdApply(rd); inboxGet(it.photo, 'reads', 120000).then(done)['catch'](function () { done(null); });
      clearInterval(S.rdTick); S.rdTick = setInterval(function () { var el = document.getElementById('rdsec'); if (el && S.rd === rd && rd.state === 'reading') el.textContent = Math.round((Date.now() - rd.t0) / 1000); else if (rd.state !== 'reading') clearInterval(S.rdTick); }, 1000);
    }
    inboxPrefetch();
  })['catch'](function () { S.inboxOpen = false; S.notice = 'The photo could not be opened. Try again.'; render(); });
}
/* beta 1.24 (comment of Mauro, 1/12: "quando c'è una foto da fare check, ma questa è una copia, dovrebbe esserci un opzione per
   rimuoverla in quanto già uppata"): when the number on the form is a note already saved, the form says the photo is probably a copy and
   the button to take it off the list says so */
function inboxDropBtn(f) {
  var no = String(f.no || '').trim(), o = no && no !== f.orig ? eatNote(view(), no) : null;
  return (o ? banner('warn', 'Note ' + esc(no) + ' is already saved (' + esc(centreName(o.centre)) + ', ' + dayName(o.date) + '): this photo is probably a copy.') : '') +
    btn(o ? 'Already saved: take this photo off the list' : 'Not needed (a copy, or not a note): take this photo off the list', 'data-a="inboxDrop"', 'danger');
}
A.inboxDrop = function () {
  var f = S.f, rd = S.rd; if (!rd || !rd.inbox || f.rdId !== rd.id) return;
  openModal(function () { return sheet('dropt', 'Take this photo off the list?', '<p>It stays on Drive, in the folder of the delivery photos. No note is saved from it.</p>',
    '<div class="two">' + btn('Keep it', 'data-a="modalClose"') + btn('Yes, take it off', 'data-a="inboxDropDo"', 'danger') + '</div>'); });
};
A.inboxDropDo = function () {
  var f = S.f, rd = S.rd; closeModal(); if (!rd || !rd.inbox || f.rdId !== rd.id) return;
  inboxDone(rd.inbox, true); S.rd = null;
  if (S.sess.mode === 'delivery') { S.dv = { step: 'start' }; go('deliver'); } else go('deliveries');
  S.good = 'Photo taken off the list. It stays on Drive.'; render();
};

/* ===== beta 1.16: the language of the delivery note written by hand (Mauro, 30/11: English and Bemba, with the flag of Zambia) =====
   Kept on the phone. The words in Bemba were written without a Bemba speaker: correct them here. */
S.lang = KV.get('lang', 'en');
var BEM = {
  'Delivery notes': 'Ama delivery note',
  'New delivery note': 'Delivery note iipya',
  'See the photo of the note': 'Moneni icikope ca delivery note',
  'Note number (the red number)': 'Inambala ya delivery note (inambala iyakashika)',
  'Date on the note': 'Ubushiku pa delivery note',
  'Who is the note for?': 'Ku ncende nshi?',
  'Centre': 'Incende',
  'Choose': 'Saleni',
  'What is on the note': 'Ifyalembwa pa delivery note',
  'A part for another place': 'Ifyakulya fimo fya ncende imbi',
  'When the note says, for example, "02 chickens for Chinika House". The quantities above stay the whole note.': 'Ica kumwenako: "02 chickens for Chinika House". Pa muulu lembeni ubwingi bwonse ubwa delivery note.',
  'Place': 'Incende',
  'Food of the part': 'Ifyakulya',
  'Quantity of the part': 'Ubwingi',
  'Add the part': 'Lundako',
  'Remark on the note': 'Ifyalembwa fimbi pa delivery note',
  'For two weeks, for Chinika House…': 'Ica kumwenako: fya milungu ibili, fya Chinika House…',
  'Received by': 'Uwapokelele',
  'Save the note': 'Sungeni delivery note',
  'Remove this note': 'Fumyapo delivery note',
  'Press again to remove note ': 'Tinikeni nakabili ukufumyapo note ',
  'Write the note number: the red number on the note.': 'Lembeni inambala ya delivery note: inambala iyakashika.',
  'Check the date: it cannot be after today.': 'Moneni ubushiku: bufwile ukuba lelo nangu kale.',
  'Choose who the note is for.': 'Saleni incende.',
  'Write at least one quantity.': 'Lembeni ubwingi bwa cakulya cimo.',
  'Press Save again to replace it.': 'Tinikeni Sungeni nakabili.',
  ' is already saved': ' yalisungwa kale'
};
var BEMFOOD = { mm: 'Ubunga', chk: 'Inkoko', egg: 'Amani', fsh: 'Isabi', bea: 'Cilemba', prk: 'Inama ya nkumba', sau: 'Soseji', brd: 'Umukate' };
function L(en) { return S.lang === 'bem' && BEM[en] ? BEM[en] : en; }
function foodName(it) { return S.lang === 'bem' && BEMFOOD[it.id] ? BEMFOOD[it.id] + ' · ' + it.name : it.name; }
/* the flag of Zambia: green, the orange eagle, and the red, black and orange stripes */
function flagZM() {
  return '<svg class="flag" viewBox="0 0 36 24" width="30" height="20" aria-hidden="true"><rect width="36" height="24" fill="#198A00"/>' +
    '<rect x="24" y="9" width="4" height="15" fill="#DE2010"/><rect x="28" y="9" width="4" height="15" fill="#000"/><rect x="32" y="9" width="4" height="15" fill="#EF7D00"/>' +
    '<path d="M25.5 4.2c1.6-.9 3.3-.3 4.3.6 1-.9 2.7-1.5 4.3-.6-1 .3-1.9 1-2.4 1.8l-1 .3-.9 1.6-.9-1.6-1-.3c-.5-.8-1.4-1.5-2.4-1.8z" fill="#EF7D00"/></svg>';
}
function langCard() {
  return '<div class="langpick">' + choice('', [{ l: 'English', on: S.lang !== 'bem', at: 'data-a="lang" data-v="en" lang="en"' }, { l: flagZM() + 'Icibemba', on: S.lang === 'bem', at: 'data-a="lang" data-v="bem" lang="bem"' }], { name: 'lang', cols: 2, aria: 'Language' }) + '</div>';
}
A.lang = function (el) { S.lang = el.getAttribute('data-v') === 'bem' ? 'bem' : 'en'; KV.set('lang', S.lang); S.notice = ''; S.keepScroll = true; render(); };
/* deliveries */
A.photo = function (el) {
  var f = el.files && el.files[0]; if (!f) return;
  S.dv = { step: 'reading' }; render();
  shrinkPhoto(f, function (url) {
    try { el.value = ''; } catch (e) {}
    if (!url) return dvError('Not read', 'This picture cannot be opened. Take the picture again.', false);
    var rd = S.rd = { img: url, data: url.split(',')[1], state: navigator.onLine ? 'reading' : 'offline', t0: Date.now(), id: uid(), i: 0, saved: [] };
    S.dv = { step: 'start' }; S.dvBack = null; S.notePre = null; S.noteNo = ''; go('note'); S.f.rdId = rd.id; render(); rdRead(rd);
  });
};
function rdRead(rd) {
  if (rd.state === 'offline') return;
  clearInterval(S.rdTick); S.rdTick = setInterval(function () { var el = document.getElementById('rdsec'); if (el && S.rd === rd && rd.state === 'reading') el.textContent = Math.round((Date.now() - rd.t0) / 1000); else if (rd.state !== 'reading') clearInterval(S.rdTick); }, 1000);
  post({ action: 'read', mode: S.sess.mode, cred: S.sess.cred, image: rd.data }, 90000).then(function (res) {
    if (res && res.error === 'pin') return signOut('The deliveries PIN has changed. Sign in again.');
    if (res && res.photo) rd.photo = res.photo;
    var all = res && res.ok ? (res.reads || [res.read || {}]) : [];
    var rk = rdKeep(all); rd.reads = rk.reads; rd.cut = rk.cut;
    rd.state = rd.reads.length ? 'read' : 'failed';
    rd.why = res && !res.ok ? ({ no_reader: 'the photo reader is not set up', reader_busy: 'the photo reader is busy', reader_key: 'the key of the photo reader is wrong' }[res.error] || 'the photo reader gave an error') : (rd.reads.length ? '' : 'the photo is not clear');
    rdApply(rd);
  }).catch(function (e) { rd.state = 'failed'; rd.why = e && e.message === 'timeout' ? 'it took more than 90 seconds' : 'no internet'; rdApply(rd); });
}
/* beta 1.48 (Mauro, 7/12: "le quantità erano chiarissime ma l'app ne portava zero", note 29723): the booklet open shows the next note cut at
   the edge (29724, no place, no quantities), read first. When a note of the photo has quantities, the notes without any are left out and named */
function rdKeep(list) {
  var hasQ = function (r) { for (var k in (r.q || {})) if (r.q[k] > 0) return true; return false; };
  var all = (list || []).filter(function (r) { return r && (r.no || r.centre || hasQ(r)); }), full = all.filter(hasQ);
  if (!full.length) return { reads: all, cut: [] };
  return { reads: full, cut: all.filter(function (r) { return !hasQ(r) && r.no; }).map(function (r) { return String(r.no); }) };
}
function rdApply(rd) {
  /* the note was saved before the reading came back: the photo is added to it */
  if (rd.savedNo && rd.photo) { var n = eatNote(view(), rd.savedNo); if (n && !n.data.photo) { var d = JSON.parse(JSON.stringify(n.data)); d.photo = rd.photo; queueNote(n.centre, n.date, d); } rd.savedNo = ''; }
  var f = S.f;
  if (S.scr === 'note' && f && f.rdId === rd.id) { if (rd.photo) f.photo = rd.photo; if (rd.reads && rd.reads[rd.i]) rdFill(f, rd.reads[rd.i]);
    /* the form is redrawn at once, also while someone types in it: what was typed is in S.f, and the box keeps the focus */
    var ae = document.activeElement, aid = ae && ae.id && (ae.tagName === 'INPUT' || ae.tagName === 'SELECT') ? ae.id : ''; S.keepScroll = true; if (!S.modal) render(); if (aid) { var ne = document.getElementById(aid); if (ne) { try { ne.focus({ preventScroll: true }); } catch (x) {} } } }
}
/* what the photo says goes only where the form is still empty: what the person wrote stays */
function rdFill(f, r) {
  f.read = { no: r.no || '', date: r.date || '', centre: r.centre || '', q: r.q || {} };   /* beta 1.47: kept with the note, to teach the reader */
  var db = view(), shot = S.rd && S.rd.at ? eatToday(S.rd.at) : todayStr();
  if (!f.no && r.no) f.no = String(r.no);
  /* beta 1.47: a red number not read: the next number of the booklet used last, to check */
  if (!f.no) { f.no = eatNoteNoGuess(db, shot); f.noGuess = !!f.no; }
  /* beta 1.47: the date read is checked with the day the photo was taken and with the notes saved around this number */
  var nd = eatNoteDate(db, f.no, r.date || '', shot);
  if (!f.date || f.date === todayStr() || f.date === shot) { f.date = nd.date; f.dateWas = nd.was; f.dateWhy = nd.why; f.dateFrom = nd.from; f.dateNear = nd.near || ''; }
  if ((!f.centre || (f.centreDef && f.centre === f.centreDef)) && r.centre) { f.centre = r.centre; f.centreDef = ''; }
  var anyq = false; for (var k in (f.q || {})) if (eatNum(f.q[k]) != null) anyq = true;
  if (!anyq && r.q) f.q = JSON.parse(JSON.stringify(r.q));
  if (!(f.parts || []).length && r.parts) f.parts = JSON.parse(JSON.stringify(r.parts));
  /* beta 1.47: a note for two places ("Misundu and Luigi canteen") without the part of each: the part of the second, estimated from the
     last notes of the two places; a part read without its quantity: estimated the same way */
  var two = eatPlacesIn(db, r.placeText || '');
  if (!(f.parts || []).length && two.length >= 2) {
    if (!f.centre || f.centre === two[1]) f.centre = two[0];
    f.parts = []; for (var id in (f.q || {})) { var g = eatPartGuess(db, f.centre, two[1], id, f.q[id]); if (g) { var pq = {}; pq[id] = g.n; f.parts.push({ to: two[1], name: (eatCentre(db, two[1]) || {}).name || two[1], q: pq, est: true }); } }
  }
  (f.parts || []).forEach(function (pt) { for (var k2 in pt.q) if (!(pt.q[k2] > 0) && pt.to) { var g2 = eatPartGuess(db, f.centre, pt.to, k2, f.q[k2]); if (g2) { pt.q[k2] = g2.n; pt.est = true; } } });
  if (!f.remark && r.remark) f.remark = r.remark;
  if (!f.recv && r.recv) f.recv = r.recv;
}
function rdBox(f) {
  var rd = S.rd; if (!rd || f.rdId !== rd.id) return '';
  var nl = rd.inbox ? inboxLeft().length : 0;
  var img = '<img class="photo rdimg' + (rd.inbox ? ' rdbig' : '') + '" src="' + rd.img + '" alt="The photo of the delivery note">' + (rd.inbox && rd.at ? small('Picture taken on ' + dayName(eatToday(rd.at)) + '.') : '') +
    (rd.inbox && nl > 1 ? '<div class="inboxnav">' + btn('Previous', 'data-a="inboxStep" data-d="-1"' + (S.inboxOpen ? ' disabled' : '')) +
      '<span class="small num">' + (S.inboxOpen ? 'Opening…' : 'Photo ' + (inboxAt() + 1) + ' of ' + nl) + '</span>' +
      btn('Next', 'data-a="inboxStep" data-d="1"' + (S.inboxOpen ? ' disabled' : '')) + '</div>' : '');
  if (rd.state === 'reading') return img + '<p role="status" class="small">Reading the photo… <strong class="num" id="rdsec">' + Math.round((Date.now() - rd.t0) / 1000) + '</strong> s. You can write the note meanwhile.</p>';
  if (rd.state === 'offline') return img + banner('warn', 'No internet: write the note by hand. The photo is not sent.');
  if (rd.state === 'failed') return img + banner('warn', 'The photo could not be read (' + esc(rd.why) + '). Write the note here' + (rd.photo ? ': the photo is kept with it.' : '.'));
  return img + banner('warn', (rd.inbox ? 'Filled in from the photo: check every number with the picture.' : 'Filled in from the photo: check every number with the paper.') + readerWeak() + ((rd.cut || []).length ? ' The photo also shows note ' + rd.cut.map(esc).join(', ') + ', cut at the edge: it is left out. Save it from its own photo.' : '') + (rd.reads.length > rd.i + 1 ? ' The photo has ' + rd.reads.length + ' notes: the next one opens after you save this one.' : ''));
}
A.dvRetry = function () { if (S.dv && S.dv.data) dvRead(); };
A.say = function () { try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance('The picture says: ' + S.dv.sentence + ' Is this correct?'); u.lang = 'en-GB'; u.rate = 0.9; speechSynthesis.speak(u); } catch (e) {} };
/* by hand: an empty note, or the note the picture gave, to correct. Tapping a note saved today opens it */
A.dvHand = function () {
  var v = S.dv, r = v && v.step === 'check' ? v.reads[v.i] : null;
  S.dvBack = r ? v : null;
  S.notePre = r ? { no: r.no, date: r.date, centre: r.centre, q: r.q, parts: r.parts || [], remark: r.remark || '', recv: r.recv || '', photo: v.photo || '' } : (v && v.photo && v.step !== 'saved' ? { photo: v.photo } : null);
  S.noteNo = ''; go('note');
};
A.dvOpen = function (el) { S.dvBack = null; S.notePre = null; S.noteNo = el.getAttribute('data-no'); go('note'); };
A.dvYes = function () {
  var v = S.dv, r = v.reads[v.i];
  queueNote(r.centre, r.date, { no: r.no, q: r.q, parts: r.parts || [], days: null, remark: r.remark || '', recv: r.recv || '', photo: v.photo || '' });
  v.saved.push(r.no);
  if (v.i + 1 < v.reads.length) { v.i++; v.sentence = readSentence(view(), v.reads[v.i]); window.scrollTo(0, 0); return render(); }
  S.dv = { step: 'saved', nos: v.saved, unclear: v.unclear }; render();
};

A.go = function (el) { if (el.getAttribute('data-to') === 'plan') S.plFrom = S.scr === 'people' ? 'people' : 'week'; go(el.getAttribute('data-to')); };
/* the plan of the week */
function plSet(id, v) {
  if (id === 'plr') { S.f.plr = v; return; }
  var m = /^pl(\d)(f|p|on|ov|q|xw|xf)(.*)$/.exec(id); if (!m || !S.f.pld) return; var w = Number(m[1]), d = S.f.pld[w];
  if (m[2] === 'f') d.food = v;
  else if (m[2] === 'p') { d.p[m[3]] = v; plAuto(w); }
  else if (m[2] === 'q') { d.q[m[3]] = v; d.man[m[3]] = 1; var sh = document.getElementById('plsh' + w); if (sh) sh.innerHTML = plShares(view(), w); }
  else if (m[2] === 'xw' || m[2] === 'xf') d.x[Number(m[3])][m[2] === 'xw' ? 0 : 1] = v;
  else { d.o[Number(m[3])][m[2] === 'on' ? 0 : 1] = v; plAuto(w); }
}
A.planGo = function () { var from = S.scr; go('plan'); S.plFrom = from === 'people' ? 'people' : 'week'; render(); };
A.plCentre = function (el) { S.f.plc = el.value; plLoad(); S.keepScroll = true; render(); };
A.plWeek = function (el) { S.f.plw = el.value; plLoad(); S.keepScroll = true; render(); };
A.plDiff = function (el) { S.f.pld[Number(el.getAttribute('data-w'))].x.push(['', '']); S.keepScroll = true; render(); };
A.plOther = function (el) { S.f.pld[Number(el.getAttribute('data-w'))].o.push(['', '']); S.keepScroll = true; render(); };
A.plAddFood = function (el) {
  if (!el.value) return; var w = Number(el.id.charAt(2)), d = S.f.pld[w], it = eatItem(view(), el.value), r = plRation(plCentre(), el.value), tot = plTotal(d);
  d.q[el.value] = r != null && tot ? String(plRound(it, r * tot)) : ''; S.keepScroll = true; render();
};
A.plAgain = function () { S.f = {}; planInit(); render(); };
A.plSave = function () {
  var c = plCentre(), data = plData();
  if (!c) { S.notice = 'Choose the kitchen.'; return render(); }
  if (!data) { S.notice = 'Write at least one number of the menu of the week.'; return render(); }
  queue({ kind: 'entry', e: { type: 'plan', centre: c, date: S.f.plw, meal: '', data: data, by: S.sess.nid || '', byName: myName() || (S.sess.mode === 'delivery' ? 'Deliveries' : 'Overview'), at: nowIso() } });
  S.pl = { step: 'saved', c: c, w: S.f.plw }; S.notice = ''; window.scrollTo(0, 0); render();
};
A.planPhoto = function (el) {
  var f = el.files && el.files[0]; if (!f) return;
  S.pl = { step: 'reading' }; render();
  shrinkPhoto(f, function (url) {
    try { el.value = ''; } catch (e) {}
    if (!url) { S.pl = { step: 'error', msg: 'This picture cannot be opened. Take the picture again.' }; return render(); }
    S.pl = { step: 'reading', img: url, t0: Date.now() }; render(); plRead(url.split(',')[1]);
  });
};
function plRead(data) {
  var img = S.pl.img;
  function fail(msg) { S.pl = { step: 'error', msg: msg, img: img }; render(); }
  if (!navigator.onLine) return fail('The picture is read on the internet. Try again when there is internet, or write the menu of the week here.');
  clearInterval(S.dvTick); S.dvTick = setInterval(function () { var el = document.getElementById('rsec'); if (el && S.pl && S.pl.t0) el.textContent = Math.round((Date.now() - S.pl.t0) / 1000); else clearInterval(S.dvTick); }, 1000);
  post({ action: 'read', kind: 'plan', mode: S.sess.mode, cred: S.sess.cred, image: data }, 90000).then(function (res) {
    if (!res || !res.ok) {
      var e = res && res.error; S.f.plPhoto = res && res.photo || S.f.plPhoto;
      if (e === 'pin') return signOut('The PIN has changed. Sign in again.');
      return fail(e === 'no_reader' || e === 'reader_key' ? 'The photo reader is not set up. Write the menu of the week here, or tell the office.' : (e === 'reader_busy' ? 'The photo reader is busy. Wait one minute and try again, or write the menu of the week here.' : 'The picture could not be read. Take it again, flat, with the whole paper, or write the menu of the week here.') + (res && res.detail ? ' (' + String(res.detail).slice(0, 80) + ')' : ''));
    }
    var r = res.plan || {};
    if (!r.clear) return fail('No menu of the week could be read in the picture. Take it again, flat, with the whole paper, or write the menu of the week here.');
    var mon = eatMonday(todayStr());
    if (S.sess.mode !== 'entry' && r.centre) S.f.plc = r.centre;
    if (r.week && r.week >= eatAddDays(mon, -7) && r.week <= eatAddDays(mon, 7)) S.f.plw = r.week;
    var c = plCentre(), old = c ? eatGet(view(), 'plan', c, S.f.plw, '') : null;
    plFill(r); S.f.plPhoto = res.photo || ''; S.f.plOld = !!old;
    S.pl = { step: 'form', read: true, img: img }; render();
  }).catch(function (err) { fail(String(err && err.message) === 'timeout' ? 'The photo reader took too long. Try again, or write the menu of the week here.' : 'The picture could not be sent. Try again, or write the menu of the week here.'); });
}
A.hideNotice = function () { S.notice = ''; render(); };
function openWithLink(text) {
  var cfg = parseLink(text);
  if (!cfg) { S.msg = 'This is not the CYP EAT link. Copy the whole link from the message.'; return render(); }
  useLink(cfg); S.msg = ''; S.f = {}; readLink(); S.scr = 'signin'; render();
  hello().then(function (res) { if (res && res.empty) { S.scr = 'setup'; S.f = {}; } render(); });
}
A.linkOpen = function () { openWithLink(S.f.lk); };
A.linkClip = function () { navigator.clipboard.readText().then(function (t) { S.f.lk = t; openWithLink(t); }, function () { S.msg = 'The phone did not let CYP EAT read the copied link. Paste it in the box.'; render(); }); };
A.install = function () { if (!S.installEvt) return; var ev = S.installEvt; ev.prompt(); S.installEvt = null; if (S.modal) closeModal(); ev.userChoice.then(function (r) { if (r && r.outcome === 'accepted') KV.set('installed', true); render(); }, function () {}); };
A.installNo = function () { KV.set('installNo', true); if (S.modal) closeModal(); render(); };
A.installOpen = function () { S.instAuto = false; openModal(installModal); };
A.setupSave = function () {
  var f = S.f, ok = function (p) { return /^\d{4}$/.test(p || ''); };
  if (!ok(f.p1) || !ok(f.p3)) { S.msg = 'Each PIN: 4 numbers.'; return render(); }
  if (f.p1 !== f.p2 || f.p3 !== f.p4) { S.msg = 'The two PINs written twice are not the same.'; return render(); }
  if (f.p1 === f.p3) { S.msg = 'The two PINs must be different.'; return render(); }
  var es = uid() + uid(), as = uid() + uid();
  S.busy = true; render();
  post({ action: 'setup', entry: { salt: es, cred: credOf(es, f.p1) }, admin: { salt: as, cred: credOf(as, f.p3) } }).then(function (res) {
    S.busy = false;
    if (!res || !res.ok) { S.msg = res && res.error === 'not_empty' ? 'The PINs are already set.' : 'Not saved. Try again.'; return render(); }
    return hello().then(function () { S.f = {}; S.msg = ''; S.good = 'PINs saved. Now sign in with the overview PIN and add the names.'; S.scr = 'signin'; render(); });
  }).catch(function () { S.busy = false; S.msg = 'No internet. The first use needs internet.'; render(); });
};
A.mode = function (el) { S.pinMode = el.getAttribute('data-m'); S.pin = ''; S.msg = ''; S.scr = 'pin'; render(); };
A.key = function (el) {
  var k = el.getAttribute('data-k');
  if (k === 'del') { S.pin = S.pin.slice(0, -1); S.msg = ''; return render(); }
  if (k !== 'ok') { if (S.pin.length >= 4) return; S.pin += k; S.msg = ''; return render(); }
  if (S.pin.length !== 4) return;
  var mode = S.pinMode, st = (view().settings || {})[mode];
  if (!st || !st.salt) { S.msg = mode === 'delivery' && view().settings && view().settings.entry ? 'The overview has not set the deliveries PIN yet.' : 'Open CYP EAT once with internet.'; errSignal(); return render(); }
  var cred = credOf(st.salt, S.pin), pin = S.pin;
  function enterAs() { S.verif[mode] = sha256('v:' + cred); KV.set('verif', S.verif); KV.set('lastmode', mode); S.sess = { mode: mode, cred: cred, nid: '', name: mode === 'delivery' ? 'Deliveries' : '', centre: '' }; KV.set('sess', S.sess); S.pin = ''; S.good = ''; startSession(); }
  /* beta 1.26 (Mauro, 1/12: "il tempo di accesso dopo il login è aumentato", Seferino pressed several times): a PIN this phone has
     already checked with the server opens at once; the server checks it again behind, and a PIN changed in the meantime signs out */
  if (S.verif[mode] && S.verif[mode] === sha256('v:' + cred)) {
    enterAs();
    post({ action: 'login', mode: mode, cred: cred }).then(function (res) {
      S.online = true;
      if (res && !res.ok && res.error === 'pin' && S.sess && S.sess.cred === cred) { delete S.verif[mode]; KV.set('verif', S.verif); signOut('This PIN has changed. Type the new PIN.'); }
    })['catch'](function () { S.online = false; });
    return;
  }
  S.busy = true; render();
  post({ action: 'login', mode: mode, cred: cred }).then(function (res) {
    S.busy = false; S.online = true;
    if (res && res.ok) return enterAs();
    S.pin = ''; S.msg = res && res.error === 'locked' ? 'Too many wrong PINs. Wait one minute.' : 'Wrong PIN. Try again.'; errSignal(); render();
  }).catch(function () {
    S.busy = false; S.online = false;
    if (S.verif[mode] && S.verif[mode] === sha256('v:' + cred)) return enterAs();
    S.pin = ''; S.msg = S.verif[mode] ? 'Wrong PIN. Try again.' : 'No internet. The first time on this phone needs internet.'; errSignal(); render();
  });
};
function remember() { KV.set('sess', S.sess); KV.set('me', { nid: S.sess.nid, name: S.sess.name, centre: S.sess.centre }); }
A.pickName = function (el) { var n = eatFind(view().names, el.getAttribute('data-id')); S.sess.nid = n.id; S.sess.name = n.name; S.sess.centre = ''; KV.set('sess', S.sess); S.scr = 'centre'; render(); };
A.pickCentre = function (el) { S.hist = []; S.sess.centre = el.getAttribute('data-id'); remember(); S.meal = defaultMeal(); var to = S.afterCentre || 'today'; S.afterCentre = ''; go(to); };
A.who = function () { peopleFlush(); S.afterCentre = ''; S.scr = 'name'; render(); };
A.signout = function () { signOut(''); };
A.centreAsk = function () { peopleFlush(); S.afterCentre = S.scr === 'people' ? 'people' : 'today'; S.scr = 'centre'; S.f = {}; render(); };
A.dayAsk = function () { peopleFlush(); askDay(true); render(); };
A.calDay = function (el) { var d = el.getAttribute('data-d'); if (!eatIsDate(d) || d > todayStr()) return; S.pick = d; S.keepScroll = true; render(); };
A.calMonth = function (el) { var y = Number(S.calM.slice(0, 4)), m = Number(S.calM.slice(5, 7)) - 1 + Number(el.getAttribute('data-d')); var dt = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 8) + '01'; if (dt > todayStr()) return; S.calM = dt; S.keepScroll = true; render(); };
A.calToday = function () { S.pick = todayStr(); S.calM = S.pick.slice(0, 8) + '01'; S.keepScroll = true; render(); };
A.dayConfirm = function () { S.hist = [];
  var d = S.pick || todayStr(); S.dayOk = true;
  /* the same day: what the person was writing stays; another day: its numbers are read */
  if (d !== S.date) { peopleFlush(); S.date = d; S.week = eatMonday(d); fixMeal(); enter(S.scr); }
  render();
};
A.day = function (el) { peopleFlush(); var d = Number(el.getAttribute('data-d')); S.date = d === 0 ? todayStr() : eatAddDays(S.date, d); if (S.date > todayStr()) S.date = todayStr(); fixMeal(); enter(S.scr); render(); };
function fixMeal() { if (countMeals().indexOf(S.meal) < 0) S.meal = defaultMeal(); }
A.meal = function (el) { peopleFlush(); S.meal = el.getAttribute('data-m'); enter(S.scr); S.keepScroll = true; render(); };
/* people: every change is kept on the phone at once and saved 1.5 seconds after the last tap (or on leaving the screen) */
function peopleChanged(inc) {
  var wasSkip = S.f.skip || S.f.askSkip;
  S.f.done = false; S.f.skip = false; S.f.askSkip = false; /* a change after Finish, or after "not counted", opens the count again */
  if (inc) { S.f.hist.push({ g: S.f.grp || '', k: inc, p: curProtein() }); protAdd(inc); }
  var d = pData(), dr = KV.get('draft', {}); dr[draftKey()] = d; KV.set('draft', dr);
  S.pPend = { d: S.date, m: S.meal, data: d, k: draftKey() };
  clearTimeout(S.pTimer); S.pTimer = setTimeout(peopleFlush, 1500);
  var c = document.getElementById('cnt'), st = document.getElementById('pst');
  if (c) c.textContent = curCount(); if (st) st.innerHTML = peopleStatus();
  var sb = document.querySelector('[data-a="grp"]:checked + span .num'); if (sb) sb.textContent = curCount();
  var tb = document.querySelector('.tap'); if (tb) { tb.classList.remove('s-none', 's-done', 's-skip'); tb.classList.add('s-count'); }
  if (wasSkip) { S.keepScroll = true; render(); } /* the boxes of "not counted" go away */
}
function peopleFlush() {
  clearTimeout(S.pTimer); S.pTimer = null;
  var p = S.pPend; if (!p || !S.sess) return; S.pPend = null;
  var saved = eatGet(view(), 'people', S.sess.centre, p.d, p.m);
  if (!samePeople(saved, p.data)) saveEntry('people', p.m, p.data, p.d);
  var dr = KV.get('draft', {}); delete dr[p.k]; KV.set('draft', dr);
  if (S.scr === 'people') bgRender();
}
function ringTap() { var b = document.querySelector('.tap'); if (!b) return; b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); }
A.tap = function () { vibrate(); ringTap(); setCount(curCount() + 1); peopleChanged(1); };
A.grp = function (el) { S.f.grp = el.getAttribute('data-g'); S.keepScroll = true; render(); };
A.prot = function (el) { S.f.pk = el.getAttribute('data-id'); S.keepScroll = true; render(); };
A.add = function (el) { var k = Number(el.getAttribute('data-n')); vibrate(); ringTap(); setCount(curCount() + k); peopleChanged(k); };
A.noCount = function () {
  if (eatPlates({ data: pData() }) > 0 && !S.f.askSkip) { S.f.askSkip = true; S.keepScroll = true; return render(); }
  S.f.skip = true; S.f.done = false; S.f.askSkip = false; S.f.n = 0; for (var k in S.f.g) S.f.g[k] = 0; S.f.hist = [];
  S.pPend = { d: S.date, m: S.meal, data: pData(), k: draftKey() }; peopleFlush(); render();
};
A.noCountNo = function () { S.f.askSkip = false; S.keepScroll = true; render(); };
A.finish = function () {
  S.f.done = true; S.pPend = { d: S.date, m: S.meal, data: pData(), k: draftKey() }; peopleFlush();
  /* where the leftovers are counted, they come next, once every meal to count is finished (Mauro, 20/11) */
  var db = view(), c = S.sess.centre, allDone = countMeals().every(function (m) { var p = eatGet(db, 'people', c, S.date, m); return p && p.data.done; });
  if (eatLeft(db, c) && allDone) { var line = S.meal + ' is finished: ' + peopleLine(pData()) + '. Now the leftovers.'; go('after'); S.good = line; return render(); }
  S.keepScroll = true; render();
};
A.adding = function () { S.f.adding = !S.f.adding; S.f.an = ''; S.keepScroll = true; render(); };
A.addOk = function () { var k = Math.round(Number(S.f.an)); if (isFinite(k) && k > 0 && k < 2000) { setCount(curCount() + k); S.f.adding = false; peopleChanged(k); } S.keepScroll = true; render(); };
A.undo = function () { var h = S.f.hist.length ? S.f.hist.pop() : { g: S.f.grp || '', k: 1 }; var keep = S.f.grp; S.f.grp = h.g; setCount(Math.max(0, curCount() - h.k)); if (h.p) protAdd(-h.k, h.p); peopleChanged(0); S.f.grp = keep; S.keepScroll = true; render(); };
A.typing = function () { S.f.typing = true; S.keepScroll = true; render(); };
A.typeOk = function () { var n = Math.round(Number(S.f.tn)); if (isFinite(n) && n >= 0) { S.f.hist = []; setCount(n); peopleChanged(0); } S.f.typing = false; S.keepScroll = true; render(); };
A.stepSkip = function (el) { var st = el.getAttribute('data-s'); if (!SKIPTXT[st]) return; if (st === 'after' && S.scr === 'after') saveDayNote(); setStepSkip(st, true); S.notice = ''; go('today'); S.good = SKIPTXT[st][1] + ' on ' + dayName(S.date) + '. It can still be added later.'; render(); };
A.skip = function (el) { saveEntry('dskip', '', { on: el.getAttribute('data-on') === '1' }); S.keepScroll = true; render(); };
A.bfm = function (el) { var x = S.f.meals.Breakfast, v = el.getAttribute('data-v'); x.mm = v === 'mm'; x.isOther = v === 'other'; S.keepScroll = true; render(); };
A.cook = function (el) { var n = el.getAttribute('data-n'); S.f.cook = S.f.cook === n ? '' : n; S.keepScroll = true; render(); };
A.mmm = function (el) { var x = S.f.meals[el.getAttribute('data-m')]; x.mm = !x.mm; S.keepScroll = true; render(); };
A.rel = function (el) { var x = S.f.meals[el.getAttribute('data-m')], id = el.getAttribute('data-id'), i = x.relish.indexOf(id); if (i >= 0) x.relish.splice(i, 1); else x.relish.push(id); S.keepScroll = true; render(); };
A.relo = function (el) { var x = S.f.meals[el.getAttribute('data-m')]; x.isOther = !x.isOther; S.keepScroll = true; render(); var oi = x.isOther && document.getElementById('oth_' + el.getAttribute('data-m')); if (oi && !oi.value) oi.focus(); };
A.addRow = function (el) { var id = el.getAttribute('data-id'), it = eatItem(view(), id); if (S.f.rows.indexOf(id) < 0) S.f.rows.push(id); if (it && it.unit !== it.use) S.f.u[id] = 'unit'; S.keepScroll = true; render(); };
A.mm = function () { S.f.mm = !S.f.mm; S.keepScroll = true; render(); };
A.relish = function (el) { var id = el.getAttribute('data-id'), i = S.f.relish.indexOf(id); if (i >= 0) S.f.relish.splice(i, 1); else S.f.relish.push(id); S.keepScroll = true; render(); };
A.bf = function (el) { var v = el.getAttribute('data-v'); S.f.mm = v === 'mm'; S.f.bread = v === 'bread'; S.keepScroll = true; render(); };
A.saveMenu = function () {
  var ms = {}, f = S.f;
  for (var m in f.meals) {
    var x = f.meals[m];
    if (m === 'Breakfast') {
      var other = x.isOther ? (x.other || '').trim() : '';
      if (x.isOther && !other) { S.notice = 'Breakfast: write what it is, or choose porridge.'; return render(); }
      ms[m] = { mm: !!x.mm, other: other };
    } else {
      var oth = x.isOther ? (x.other || '').trim() : '';
      if (x.isOther && !oth) { S.notice = (sameDinner(f.meals) && m === 'Lunch' ? 'Lunch and dinner' : m) + ': write what Other is, or untick it.'; return render(); }
      ms[m] = { mm: !!x.mm, relish: x.relish.slice(), veg: (x.veg || '').trim() }; if (oth) ms[m].other = oth;
    }
  }
  /* dinner is not asked: it is the same as lunch */
  if (ms.Lunch && ms.Dinner) { ms.Dinner = { mm: ms.Lunch.mm, relish: ms.Lunch.relish.slice(), veg: ms.Lunch.veg }; if (ms.Lunch.other) ms.Dinner.other = ms.Lunch.other; }
  saveEntry('dmenu', '', { meals: ms, cook: (f.cook || '').trim() }); setStepSkip('menu', false); go('before');
};
A.unit = function (el) { var k = el.getAttribute('data-k'); S.f.u[k] = el.getAttribute('data-v'); S.keepScroll = true; render(); };
A.nc = function (el) {
  var k = el.getAttribute('data-k');
  if (k === 'kept') S.f.keptNc = !S.f.keptNc; else S.f.nc[k] = !S.f.nc[k];
  S.keepScroll = true; render();
};
/* ¼ ½ ¾: the whole number written, and that part; .0: the whole number only */
A.frac = function (el) {
  var k = el.getAttribute('data-k'), v = Number(el.getAttribute('data-v')), cur = eatNum(S.f.q[k]) || 0;
  var nv = v ? Math.round((cur + v) * 1000) / 1000 : Math.floor(cur); S.f.q[k] = nv;
  var inp = document.getElementById('q_' + k); if (inp) inp.value = nv;
  liveUpdate();
};
A.fxYes = function (el) { var m = el.getAttribute('data-m'), pn = planN(view(), S.sess.centre, S.date, m); if (pn == null) return; saveEntry('people', m, { n: pn, done: true }); S.f.fxa = S.f.fxa || {}; S.f.fxa[m] = 'yes'; S.f.q['fx_' + m] = pn; okSignal(); S.keepScroll = true; render(); };
A.fxNo = function (el) { var m = el.getAttribute('data-m'); S.f.fxa = S.f.fxa || {}; S.f.fxa[m] = 'no'; S.keepScroll = true; render(); var i = document.getElementById('q_fx_' + m); if (i) try { i.focus({ preventScroll: true }); } catch (e) {} };
A.fxSave = function (el) {
  var m = el.getAttribute('data-m'), n = eatNum(S.f.q['fx_' + m]);
  if (n == null) { errSignal(); S.notice = 'Write the portions for ' + (m === 'Dinner' ? 'dinner' : m.toLowerCase()) + ', then press Save.'; render(); return; }
  saveEntry('people', m, { n: Math.round(n), done: true }); S.f.q['fx_' + m] = Math.round(n); var pn = planN(view(), S.sess.centre, S.date, m); if (pn != null) { S.f.fxa = S.f.fxa || {}; S.f.fxa[m] = Math.round(n) === pn ? 'yes' : 'no'; } okSignal(); S.keepScroll = true; render();
};
A.fxClear = function (el) { var m = el.getAttribute('data-m'); saveEntry('people', m, { n: 0, skip: true }); var r = eatFixedDay(view(), S.sess.centre, S.date, m); S.f.q['fx_' + m] = r ? r.n : ''; S.keepScroll = true; render(); };
A.step = function (el) {
  var k = el.getAttribute('data-k'), s = Number(el.getAttribute('data-s'));
  var cur = k === 'kept' ? eatNum(S.f.kept) : eatNum(S.f.q[k]);
  var nv = Math.max(0, Math.round(((cur || 0) + s) * 1000) / 1000);
  if (k === 'kept') S.f.kept = nv; else S.f.q[k] = nv;
  var inp = document.getElementById('q_' + k); if (inp) inp.value = nv;
  liveUpdate();
};
function liveUpdate() {
  var fxt = document.querySelector('[data-fxtot]'); if (fxt && S.scr === 'people') { var fc = document.createElement('div'); fc.innerHTML = fixedCards(view(), S.sess.centre); var nt = fc.querySelectorAll('[data-fxtot]'), ot = document.querySelectorAll('[data-fxtot]'); for (var fi = 0; fi < ot.length && fi < nt.length; fi++) ot[fi].innerHTML = nt[fi].innerHTML; }
  var pcm = document.getElementById('pcm'); if (pcm && S.scr === 'before') { var hadW = document.activeElement && document.activeElement.id === 'pcw'; pcm.innerHTML = cookedMatch(view()); if (hadW) { var w9 = document.getElementById('pcw'); if (w9) w9.focus(); } }
  if (S.scr === 'endweek' || S.scr === 'startweek') view().items.forEach(function (it) { var cv = document.getElementById('cv_' + it.id); if (cv) cv.innerHTML = countConvLine(it); });
  var bal = document.getElementById('bal'); if (bal && S.scr === 'after') { bal.innerHTML = balanceHtml(); var prn = eatNum(S.f.q.pr), pfs = document.querySelectorAll('[data-q^="pf_"]'); for (var pi = 0; pi < pfs.length; pi++) pfs[pi].placeholder = prn == null ? 0 : Math.round(prn); }
  var dn = document.getElementById('din'); if (dn && S.scr === 'after') dn.innerHTML = dayNumbers();
  if (S.scr === 'endweek' || S.scr === 'startweek') { var st = eatStock(view(), S.sess.centre, S.f.date, S.scr === 'startweek'); view().items.forEach(function (it) { var box = document.getElementById('d_' + it.id); if (box && st[it.id]) box.innerHTML = endPill(it, st[it.id]); }); }
}
function qData() { var q = {}, nc = {}; for (var k in S.f.q) q[k] = eatNum(S.f.q[k]); for (k in S.f.nc) if (S.f.nc[k]) { nc[k] = true; q[k] = null; } return { q: q, nc: nc }; }
function missingRows() {
  var miss = [];
  S.f.rows.forEach(function (id) { if (!S.f.nc[id] && eatNum(S.f.q[id]) == null) miss.push(eatItem(view(), id).name); });
  if (S.f.rows.indexOf('chk') >= 0 && !S.f.nc.pcs && eatNum(S.f.q.pcs) == null) miss.push('Chicken pieces');
  return miss;
}
A.saveBefore = function () {
  var miss = missingRows();
  if (miss.length) { S.notice = 'Write a number or tap Not counted: ' + miss.join(', ') + '.'; return render(); }
  var pc = eatNum(S.f.q.pc), pp = planPortions(view(), S.sess.centre, S.date);
  if (pc != null && pp && Math.round(pc) !== pp.tot && !(S.f.pcw || '').trim()) { S.notice = 'Write why the portions cooked are ' + (Math.round(pc) > pp.tot ? 'more' : 'fewer') + ' than the menu of the week.'; return render(); }
  var d = qData(); delete d.q.pc; var pp10 = {}, any10 = false; for (var k10 in d.q) if (k10.indexOf('pp_') === 0) { if (d.q[k10] != null && d.q[k10] > 0 && S.f.rows.indexOf(k10.slice(3)) >= 0) { pp10[k10.slice(3)] = Math.round(d.q[k10]); any10 = true; } delete d.q[k10]; } if (any10) d.pp = pp10; S.f.rows.forEach(function (id) { if (!(id in d.q)) d.q[id] = null; });
  if (pc != null) { d.pc = Math.round(pc); if (pp && d.pc !== pp.tot) d.pcw = (S.f.pcw || '').trim(); }
  if (S.f.rows.indexOf('chk') >= 0 && !('pcs' in d.q)) d.q.pcs = null;
  d.u = S.f.u || {};
  var ak = {}, anyAk = false, noAk = [];
  S.f.rows.forEach(function (id) { if (d.u[id] !== 'alt' || !EAT_ALT[id] || S.f.nc[id]) return; var k = eatNum(S.f['ak_' + id]); if (k > 0) { ak[id] = k; anyAk = true; } else if (d.q[id]) noAk.push(eatItem(view(), id).name); });
  if (noAk.length) { S.notice = 'Write about how many kg one bucket holds: ' + noAk.join(', ') + '.'; return render(); }
  if (anyAk) d.ak = ak;
  var toPeople = peopleOpen(); saveEntry('dbefore', '', d); setStepSkip('before', false); S.notice = ''; go(toPeople ? 'people' : 'today');
};
A.byFood = function () { S.f.byFood = !S.f.byFood; S.keepScroll = true; render(); };
A.saveAfter = function () {
  var pr = afterPr(), prf = afterPrf();
  if (pr == null || pr < 0) { S.notice = 'Write the portions remained (0 if nothing remained).'; render(); return; }
  var da = { pr: Math.round(pr) }; if (prf) da.prf = prf;
  /* beta 1.43: the portions remained are always counted at the end of the day, after the last meal (the dinner included) */
  da.when = 'end'; var gv = eatNum(S.f.q.gv), room = Math.round(pr);
  if (gv != null && gv > room) { S.notice = 'The portions given away cannot be more than the ' + plural(room, 'portion', 'portions') + ' left.'; render(); return; }
  if (gv > 0) da.gv = Math.round(gv);
  saveEntry('dafter', '', da); saveDayNote(); setStepSkip('after', false); go('today');
};
function queueNote(centre, date, data) { queue({ kind: 'entry', e: { type: 'note', centre: centre, date: date, meal: '', data: data, by: S.sess.nid || '', byName: myName() || 'Overview', at: nowIso() } }); }
A.noteNew = function () { S.noteNo = ''; go('note'); };
A.noteOpen = function (el) { S.noteNo = el.getAttribute('data-no'); go('note'); };
A.partAdd = function () {
  var db = view(), f = S.f, to = (document.getElementById('pto') || {}).value, id = (document.getElementById('pit') || {}).value, n = eatNum((document.getElementById('pqt') || {}).value), it = eatItem(db, id), have = eatNum(f.q[id]) || 0;
  if (!to || !it || !n) { S.notice = 'Choose the place and the food, and write the quantity of the part.'; return render(); }
  if (n > have) { S.notice = 'The note has ' + fmt(have) + ' ' + it.unit + ' of ' + it.name.toLowerCase() + ': the part cannot be more.'; return render(); }
  var q = {}; q[id] = n; f.parts = (f.parts || []).concat([{ to: to, name: (eatCentre(db, to) || {}).name || to, q: q }]); f.pto = ''; f.pit = ''; f.pqt = ''; f.pqtGuess = null; S.notice = ''; S.keepScroll = true; render();
};
A.partPick = function () {
  var db = view(), f = S.f; f.pto = (document.getElementById('pto') || {}).value || ''; f.pit = (document.getElementById('pit') || {}).value || '';
  var g = f.pto && f.pit && f.centre ? eatPartGuess(db, f.centre, f.pto, f.pit, f.q[f.pit]) : null; f.pqt = g ? String(g.n) : ''; f.pqtGuess = g; S.keepScroll = true; render();
};
A.partOff = function (el) { S.f.parts.splice(Number(el.getAttribute('data-i')), 1); S.keepScroll = true; render(); };
A.noteCentre = function (el) { S.f.centre = el.getAttribute('data-id'); S.f.centreDef = ''; S.keepScroll = true; render(); };
A.noteCentreSel = function (el) { S.f.centre = el.value; S.f.centreDef = ''; S.keepScroll = true; render(); };
A.noteSave = function () {
  var f = S.f, db = view(), no = eatNoteNo(f.no), q = {}, any = false, dl = S.sess.mode === 'delivery';
  function bad(m) { S.notice = m; if (dl) errSignal(); return render(); }
  if (!no) return bad(L('Write the note number: the red number on the note.'));
  if (!eatIsDate(f.date) || f.date > todayStr()) return bad(L('Check the date: it cannot be after today.'));
  if (!eatCentre(db, f.centre)) return bad(L('Choose who the note is for.'));
  for (var k in f.q) { var n = eatNum(f.q[k]); if (n != null && n > 0) { q[k] = n; any = true; } }
  if (!any) return bad(L('Write at least one quantity.'));
  var other = eatNote(db, no);
  if (other && no !== f.orig && f.dupOk !== no) { f.dupOk = no; return bad('Note ' + no + L(' is already saved') + ' (' + centreName(other.centre) + ', ' + dayName(other.date) + '). ' + L('Press Save again to replace it.')); }
  /* a new number for the same paper note: the old number is removed */
  if (f.orig && f.orig !== no) { var old = eatNote(db, f.orig); if (old) queueNote(old.centre, old.date, { no: old.data.no, q: old.data.q, days: old.data.days, remark: old.data.remark, recv: old.data.recv, off: true }); }
  queueNote(f.centre, f.date, { no: no, q: q, parts: (f.parts || []).filter(function (pt) { return pt.to !== f.centre; }), days: f.days || null, remark: (f.remark || '').trim(), recv: (f.recv || '').trim(), photo: f.photo || '', read: f.read && f.rdId ? f.read : null });
  if (dl) okSignal();
  var rd = f.rdId && S.rd && S.rd.id === f.rdId ? S.rd : null;
  if (rd) {
    rd.saved.push(no); if (!f.photo) rd.savedNo = no; rd.i++;
    if (rd.reads && rd.i < rd.reads.length) { S.noteNo = ''; S.notePre = null; go('note'); S.f.rdId = rd.id; if (rd.photo) S.f.photo = rd.photo; rdFill(S.f, rd.reads[rd.i]); S.good = 'Note ' + no + ' saved. Now the next note of the photo.'; return render(); }
    if (rd.inbox) { inboxDone(rd.inbox, false); S.rd = null; }
    if (dl) { S.dv = { step: 'saved', nos: rd.saved, unclear: 0 }; return go('deliver'); }
  }
  if (dl) {
    /* back to the photos: the next note of the same picture, or the thank you */
    var v = S.dvBack; S.dvBack = null;
    if (v && v.reads) { v.saved.push(no); if (v.i + 1 < v.reads.length) { v.i++; v.sentence = readSentence(view(), v.reads[v.i]); S.dv = v; } else S.dv = { step: 'saved', nos: v.saved, unclear: v.unclear }; }
    else { S.dv = { step: 'start' }; go('snap'); S.good = 'Note ' + no + ' saved.'; return render(); }
    return go('deliver');
  }
  S.week = eatMonday(f.date); go('deliveries'); S.good = 'Note ' + no + ' saved.'; render();
};
/* beta 1.47 (Mauro, 7/12: "mi riporta in alto e devo tornare giù e premere una seconda volta: dovrebbe uscire un prompt"): a sheet asks */
A.noteOff = function () {
  var no = S.f.orig; openModal(function () {
    return sheet('offt', L('Remove note ') + esc(no) + '?', '<p>' + L('The note leaves the app, with its quantities. The paper note does not change.') + '</p>',
      '<div class="two">' + btn(L('Keep it'), 'data-a="modalClose"') + btn(L('Yes, remove it'), 'data-a="noteOffDo"', 'danger') + '</div>'); });
};
A.noteOffDo = function () {
  closeModal();
  var old = eatNote(view(), S.f.orig);
  if (old) queueNote(old.centre, old.date, { no: old.data.no, q: old.data.q, days: old.data.days, remark: old.data.remark, recv: old.data.recv, off: true });
  var no = S.f.orig; if (S.sess.mode === 'delivery') { S.dv = { step: 'start' }; go('deliver'); } else go('deliveries'); S.good = 'Note ' + no + ' removed.'; render();
};
A.countWhen = function (el) { S.f.when = el.getAttribute('data-w'); S.keepScroll = true; render(); };
A.saveCount = function () {
  var db = view(), f = S.f, miss = db.items.filter(function (it) { return it.stock && !f.nc[it.id] && eatNum(f.q[it.id]) == null && !eatNum(f.q['x_' + it.id]); }).map(function (it) { return it.name; });
  if (miss.length) { S.notice = 'Write a number or tap Not counted: ' + miss.join(', ') + '.'; return render(); }
  var d = qData(), alt = {}, ab = {}, anyAlt = false, anyAb = false, bad = [];
  db.items.forEach(function (it) {
    if (!it.stock || f.nc[it.id]) return;
    if (f.ab[it.id]) { ab[it.id] = true; anyAb = true; }
    var ca = countAlt(it), w = eatNum(f.q[it.id]), n = eatNum(f.q['x_' + it.id]), k = eatNum(f['bk_' + it.id]);
    if (!ca || !n) { d.q[it.id] = w == null ? 0 : w; return; }
    if (ca.u === 'bags' && !(k > 0)) { bad.push(it.name); return; }
    alt[it.id] = { n: n, u: ca.u }; if (w) alt[it.id].w = w; if (ca.u !== 'loose') alt[it.id].k = k > 0 ? k : PIECES_IN_CHICKEN; anyAlt = true; d.q[it.id] = countTotal(it, w, n, k);
  });
  if (bad.length) { S.notice = 'Write about how many kg one bag holds: ' + bad.join(', ') + '.'; return render(); }
  for (var kx in d.q) if (kx.indexOf('x_') === 0) delete d.q[kx];
  if (anyAb) d.ab = ab; if (anyAlt) d.alt = alt;
  if (f.kind === 'endweek') { if (!f.when) { S.notice = 'Say when you counted: in the morning or in the evening.'; return render(); } d.when = f.when; }
  saveEntry(f.kind, '', d, f.date); S.notice = ''; go('week');
  S.good = (f.kind === 'startweek' ? 'Start of the week' : 'Stock in the fridge') + ' saved, ' + dayName(f.date) + '.'; render();
};
A.countDaySel = function (el) { if (eatIsDate(el.value) && el.value <= todayStr()) S.f.date = el.value; S.keepScroll = true; render(); };
A.wk = function (el) { S.week = eatAddDays(S.week, Number(el.getAttribute('data-d'))); S.keepScroll = true; render(); };
A.itemSel = function (el) { S.item = el.value; S.keepScroll = true; render(); };
/* overview: the cover, the chapter on the screen, and the centre that is open. A chapter comes in from the side it is on; choosing a centre, a food or a week moves nothing */
A.ovStart = function () { S.ovOn = true; S.anim = 'next'; render(); window.scrollTo(0, 0); };
A.ovSec = function (el) { var ids = OVSECS.map(function (x) { return x[0]; }), to = el.getAttribute('data-s'), was = ids.indexOf(S.ovSec || 'plates'); if (ids.indexOf(to) < 0 || ids.indexOf(to) === was) return; S.anim = ids.indexOf(to) < was ? 'prev' : 'next'; S.ovSec = to; render(); window.scrollTo(0, 0); };
A.ovBack = function () { var ids = OVSECS.map(function (x) { return x[0]; }), was = ids.indexOf(S.ovSec || 'plates'); if (was > 0) { S.ovSec = ids[was - 1]; S.anim = 'prev'; } else S.ovOn = false; render(); window.scrollTo(0, 0); };
A.ovCentreSel = function (el) { S.ovC = el.value; S.keepScroll = true; render(); };
A.ovOpen = function (el) { S.ovC = el.getAttribute('data-id'); go('ovcentre'); };
A.ovAll = function () { S.ovC = ''; go('overview'); };
A.stockNow = function () { S.week = eatMonday(todayStr()); go('endweek'); };   /* beta 1.55: the reminder of the weekly stock count on the Daily */
A.ovValid = function () { queue({ kind: 'entry', e: { type: 'dvalid', centre: S.ovC, date: S.ovD, meal: '', data: { ok: true }, by: S.sess.nid || '', byName: myName() || 'Overview', at: nowIso() } }); okSignal(); S.keepScroll = true; render(); };
A.ovUnvalid = function () { queue({ kind: 'entry', e: { type: 'dvalid', centre: S.ovC, date: S.ovD, meal: '', data: { ok: false }, by: S.sess.nid || '', byName: myName() || 'Overview', at: nowIso() } }); S.keepScroll = true; render(); };
/* the office opens the pages of who counts for this centre and this day; Overview in the bar brings it back */
A.ovEdit = function () { S.oe = { c: S.ovC, d: S.ovD, back: S.sess.centre || '' }; S.sess.centre = S.ovC; S.date = S.ovD; S.dayOk = true; go('today'); };
A.nrAgain = function (el) { if (S.nr) delete S.nr[el.getAttribute('data-k')]; render(); };
A.nrApply = function (el) {
  var r = (S.nr || {})[el.getAttribute('data-k')], i = el.getAttribute('data-i'); if (!r || !r.facts) return;
  var now = eatNoteNow(view(), S.ovC, S.ovD), fs = i === 'all' ? r.facts.filter(function (f) { var cur = f.field === 'food' ? now.food[f.item] : now[f.field]; return !(cur != null && Number(cur) === Number(f.value)); }) : [r.facts[Number(i)]];
  fs.forEach(function (f) { if (f) nrPut(S.ovC, S.ovD, f); }); okSignal(); S.keepScroll = true; render();
};
A.ovDay = function (el) { S.ovC = el.getAttribute('data-id'); S.ovD = el.getAttribute('data-d'); go('ovday'); };
A.ovFold = function (el) {
  var k = el.getAttribute('data-k'), st = (S.fo = S.fo || {}); st[k] = !st[k]; S.keepScroll = true; render();
  var b = document.querySelector('.ovfold__b[data-k="' + k + '"]'); if (b) try { b.focus({ preventScroll: true }); } catch (e) {}
};
A.ovFridge = function (el) { S.ovC = el.getAttribute('data-id'); S.week = el.getAttribute('data-w'); go('ovcentre'); };
A.ovDayStep = function (el) { S.ovD = eatAddDays(S.ovD, Number(el.getAttribute('data-d'))); render(); window.scrollTo(0, 0); };
A.role = function (el) { S.f.role = el.getAttribute('data-r'); S.keepScroll = true; render(); };
A.nameAdd = function () {
  var nm = (S.f.nn || '').trim(); if (!nm) { S.notice = 'Write the name.'; return render(); }
  queue({ kind: 'name_add', name: nm, role: S.f.role || 'Volunteer', nid: 'n' + uid() }); S.f.nn = ''; S.keepScroll = true; render();
};
A.nameEdit = function (el) { var n = eatFind(view().names, el.getAttribute('data-id')); if (!n) return; S.f.editId = n.id; S.f.en = n.name; S.f.er = n.role; S.keepScroll = true; render(); };
A.nameEditRole = function (el) { S.f.er = el.getAttribute('data-r'); S.keepScroll = true; render(); };
A.nameEditCancel = function () { S.f.editId = ''; S.keepScroll = true; render(); };
A.nameEditSave = function () {
  var nm = (S.f.en || '').trim(), db = view(); if (!nm) { S.notice = 'Write the name.'; return render(); }
  if (db.names.some(function (x) { return x.active && x.id !== S.f.editId && x.name.toLowerCase() === nm.toLowerCase(); })) { S.notice = 'This name is already in the list.'; return render(); }
  queue({ kind: 'name_edit', nid: S.f.editId, name: nm, role: S.f.er }); S.f.editId = ''; S.notice = ''; S.good = 'Name saved.'; S.keepScroll = true; render();
};
A.nameOff = function (el) { var n = eatFind(view().names, el.getAttribute('data-id')); if (!n || !confirm('Remove ' + n.name + '?')) return; queue({ kind: 'name_off', nid: n.id }); S.f.editId = ''; S.keepScroll = true; render(); };
