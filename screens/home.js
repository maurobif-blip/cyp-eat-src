/* ===================== Home (beta 1.51) =====================
   Mauro, 8/12: "una nuova home... il cervello umano è stupido: deve essere facilissimo prendere una decisione, senza chiedersi ma questo cos'è".
   The first page of the Overview access, in three parts:
   1. To decide: what the numbers ask the office to do, most serious first, each with the canteen, one sentence and what to do; the whole card opens it.
   2. The canteens: four numbers each, since the canteen started (eatOverall): meals a day, left over, not accounted, the food traced least.
   3. Charts: the same three charts as the Charts sheet of the Excel (eatSummary), each with its answer in one sentence above it.
   Mauro, 8/12: the chart week by week is gone ("settimana in settimana non ha senso": three weeks, the last never over); its code is removed.
   The detail stays in Overview (this week). */
var WD3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function hmName(c) { return '<span class="' + placeClass(c.id) + ' ovname"><i class="cyp-swatch"></i>' + esc(shown(c.name)) + '</span>'; }
function hmDay(d) { return WD3[eatWeekday(d)] + ' ' + Number(d.slice(8, 10)) + ' ' + MO[Number(d.slice(5, 7)) - 1]; }
function hmWeek(w) { return Number(w.slice(8, 10)) + ' ' + MO[Number(w.slice(5, 7)) - 1]; }
function hmFood(db, id, n) { var it = eatItem(db, id); return it.unit.toLowerCase().indexOf(it.name.toLowerCase().slice(0, 4)) === 0 ? qtyUnit(n, it.unit) : qtyUnit(n, it.unit) + ' of ' + it.name.toLowerCase(); }
function hmPct(n, of) { return of ? Math.round(100 * n / of) : null; }

/* what the office has to decide: [level, canteen or null, tag, sentence, what to do, data-a of the card]. 0 food missing, 1 to check, 2 to ask, 3 to know */
function homeTodo(db, cs, t) {
  var mon = eatMonday(t), weeks = [eatAddDays(mon, -7), mon], out = [];
  cs.forEach(function (c) {
    weeks.forEach(function (w) {
      var a = eatAccount(db, c.id, w, t), at = 'data-a="ovFridge" data-id="' + c.id + '" data-w="' + w + '"', wk = 'Week of ' + hmWeek(w) + ': ';
      /* beta 1.54 (Mauro, 9/12): "1.5 kg of fish missing in the weekly stock count of ..."; Saturday and Sunday are never counted, so they are not
         asked for: only a weekday with nothing written is (the weekend is estimated, beta 1.50) */
      var wd = (a.noFood || []).filter(function (d) { var k = eatWeekday(d); return k !== 6 && k !== 0; }), wdTxt = wd.map(hmDay).join(' and ');
      a.missing.forEach(function (m) {
        var what = esc(hmFood(db, m.id, m.n)) + ' missing in the weekly stock count of ' + hmDay(a.fridge) + (m.portions ? ', about ' + plural(m.portions, 'portion', 'portions') : '') + '.';
        out.push(a.sure ? [0, c, tag('danger', 'Food missing'), what, 'Ask the head cook where it went.', at]
          : [1, c, tag('warn', 'To check'), what + ' The food taken out is not written on ' + wdTxt + '.', 'Ask them to write the food of ' + (wd.length > 1 ? 'those days' : 'that day') + '.', at]);
      });
      if (a.unaccBig && a.unacc > 0) out.push([1, c, tag('warn', 'To check'), wk + plural(a.unacc, 'portion', 'portions') + ' cooked and not eaten, not left.', 'Ask where these portions went.', at]);
      if (a.unaccBig && a.unacc < 0) out.push([1, c, tag('warn', 'To check'), wk + plural(-a.unacc, 'portion', 'portions') + ' more eaten and left than cooked.', 'Ask them to check the portions cooked.', at]);
      if ((a.maybe || []).length && wd.length && !a.missing.length) out.push([2, c, tag('', 'Not written'), 'Nothing is written on ' + wdTxt + ': the food taken out and the portions of ' + (wd.length > 1 ? 'those days are' : 'that day are') + ' not known.', 'Ask them to write the food and the portions of ' + (wd.length > 1 ? 'those days' : 'that day') + '.', at]);
      (a.late || []).forEach(function (m) { out.push([3, c, tag('', 'Note'), wk + 'note ' + m.no + ' (' + esc(hmFood(db, m.id, m.n)) + ', ' + hmDay(m.date) + ') may have come after the weekly stock count.', 'Check the date on the paper note.', at]); });
    });
  });
  if (inboxCount()) out.push([1, null, tag('warn', 'Photos'), plural(inboxCount(), 'photo', 'photos') + ' of delivery notes to check.', 'Open them and save the notes.', 'data-a="go" data-to="deliveries"']);
  var gaps = eatNoteGaps(db);
  if (gaps.length) out.push([2, null, tag('', 'Notes'), 'Delivery note numbers not saved: ' + esc(gapsText(gaps)) + '.', 'Find the paper notes and save them.', 'data-a="go" data-to="deliveries"']);
  return out.sort(function (x, y) { return x[0] - y[0]; });
}
function homeTodoHtml(db, cs, t) {
  var L = homeTodo(db, cs, t);
  if (!L.length) return '<div class="hmcalm" data-hmcalm>' + ic('okc') + '<span><b>Nothing to decide.</b> The numbers written so far are in order.</span></div>';
  return '<div class="hmtodo" data-hmtodo>' + L.map(function (x) {
    return '<a href="#" class="cyp-card hmtodo__card hmtodo--' + x[0] + '" ' + x[5] + '><span class="hmtodo__top">' + x[2] + (x[1] ? hmName(x[1]) : '') + goIc() + '</span>' +
      '<span class="hmtodo__text">' + x[3] + '</span><span class="hmtodo__do">' + ic('next') + x[4] + '</span></a>';
  }).join('') + '</div>';
}

/* the canteens, four numbers each, since they started */
function homeBoard(db, cs, sum) {
  var rows = cs.map(function (c) {
    var o = sum.c[c.id].o, m = o.meals, l = o.left, low = null;
    if (o.store) db.items.forEach(function (it) { var f = o.food[it.id]; if (f && f.total && f.pct != null && (!low || f.pctMaybe < low.p)) low = { p: f.pctMaybe, n: it.name.toLowerCase() }; });
    var una = l.days ? hmPct(l.unacc, l.cooked) : null, lef = l.days ? hmPct(l.left, l.cooked) : null;
    function fig(v, lab, bad) { return '<span class="hmfig' + (bad ? ' hmfig--warn' : '') + '"><b class="num">' + (v == null ? '–' : v) + (bad ? ic('alert') : '') + '</b><span>' + lab + '</span></span>'; }
    return '<a href="#" class="hmrow" ' + openAt(c) + '><span class="hmrow__head">' + hmName(c) + '<span class="small muted">' + (m.n ? plural(m.n, 'day', 'days') + ' counted' : 'no day counted') + '</span>' + goIc() + '</span>' +
      '<span class="hmrow__figs">' + fig(m.n ? nf(m.mean) : null, 'meals a day') + fig(lef == null ? null : lef + '%', 'left over') + fig(una == null ? null : una + '%', 'not accounted', una > 5) +
      fig(low ? low.p + '%' : null, low ? low.n + ' traced' : 'food traced', low && low.p < 90) + '</span></a>';
  }).join('');
  return '<div class="cyp-card hmboard" data-hmboard>' + rows + '</div>' +
    small('Since each canteen started. Left over and not accounted: share of the portions cooked. Food traced: the food that is written (taken out, or still in the fridge) out of the food that came in; the food traced least is shown. A triangle: not accounted above 5%, food traced under 90%.');
}

/* ---------- the three charts (the same as the Charts sheet of the Excel) ---------- */
function hmChart(id, t, finding, body, how) { return '<figure class="cyp-card hmchart" data-chart="' + id + '"><h3 class="hmchart__t label-caps">' + t + '</h3>' + (finding ? '<p class="hmfind">' + finding + '</p>' : '') + body + (how ? '<figcaption class="small muted">' + how + '</figcaption>' : '') + '</figure>'; }
/* 1. meals a day by day of the week, one row of bars for each canteen, each on its own scale; the dashed line is its mean */
/* the answers of the three charts, in words (the Home and the Charts sheet of the Excel say the same) */
function findWeekday(cs, sum) {
  var best = null;
  cs.forEach(function (c) { var m = sum.c[c.id].o.meals; if (m.n < 3) return; m.wd.forEach(function (x, i) { if (!x || x.n < 2) return; var r = x.mean / m.mean; if (!best || Math.abs(r - 1) > Math.abs(best.r - 1)) best = { c: c, i: i, v: x.mean, r: r, mean: m.mean }; }); });
  return best && Math.abs(best.r - 1) >= 0.15 ? shown(best.c.name) + ' on ' + WD[best.i] + ': ' + nf(best.v) + ' meals, ' + Math.round(Math.abs(best.r - 1) * 100) + '% ' + (best.r < 1 ? 'fewer' : 'more') + ' than its usual ' + nf(best.mean) + '.' : 'No day of the week stands out.';
}
function leftVals(cs, sum) { return cs.filter(function (c) { return sum.c[c.id].o.left.days; }).map(function (c) { var l = sum.c[c.id].o.left; return { c: c, l: l, left: 100 * l.left / l.cooked, una: 100 * l.unacc / l.cooked }; }); }
function findLeft(cs, sum) {
  var v = leftVals(cs, sum); if (!v.length) return '';
  var w = v.slice().sort(function (a, b) { return b.una - a.una; })[0], r = Math.round(w.una * 10) / 10;
  return w.una > 5 ? shown(w.c.name) + ': ' + r + '% of the portions cooked are not accounted, above the margin of 5%.' : 'Every canteen is under the margin of 5%: the most not accounted is ' + r + '% of the portions cooked, at ' + shown(w.c.name) + '.';
}
function tracedLow(db, cs, sum) {
  var low = null;
  cs.forEach(function (c) { var o = sum.c[c.id].o; if (!o.store) return; db.items.forEach(function (it) { var f = o.food[it.id]; if (!f || !f.total || f.pct == null) return; if (!low || f.pctMaybe < low.p) low = { c: c, it: it, p: f.pctMaybe, rest: Math.round((f.gap - f.maybe) * 100) / 100, total: Math.round(f.total * 100) / 100 }; }); });
  return low;
}
function findTraced(db, cs, sum) {
  var low = tracedLow(db, cs, sum); if (!low) return '';
  return low.p < 90 ? low.it.name + ' at ' + shown(low.c.name) + ': ' + low.p + '% traced. ' + qtyUnit(low.rest, low.it.unit) + ' of ' + qtyUnit(low.total, low.it.unit) + ' are not written anywhere.' : 'Every food is traced at 90% or more.';
}
function chartWeekday(cs, sum) {
  var rows = '';
  cs.forEach(function (c) {
    var m = sum.c[c.id].o.meals; if (!m.n) return;
    var top = Math.max.apply(null, m.wd.map(function (x) { return x ? x.mean : 0; })) * 1.15, order = [1, 2, 3, 4, 5, 6, 0];
    rows += '<div class="hmwd"><div class="hmwd__head">' + hmName(c) + '<span class="small muted">mean ' + nf(m.mean) + ' · ' + plural(m.n, 'day', 'days') + '</span></div><div class="hmwd__bars ' + placeClass(c.id) + '" role="img" aria-label="' + esc(shown(c.name)) + ': ' + order.filter(function (i) { return m.wd[i]; }).map(function (i) { return WD3[i] + ' ' + nf(m.wd[i].mean); }).join(', ') + '">' +
      '<i class="hmwd__mean" style="bottom:' + (20 + 74 * m.mean / top).toFixed(1) + 'px"></i>' +
      order.map(function (i) { var x = m.wd[i]; return '<span class="hmwd__col" title="' + WD3[i] + (x ? ': ' + nf(x.mean) + ' meals, ' + plural(x.n, 'day', 'days') : ': no day counted') + '"><span class="hmwd__v num">' + (x ? nf(x.mean) : '') + '</span><i style="height:' + (x ? (100 * x.mean / top).toFixed(1) : 0) + '%"></i><span class="hmwd__d">' + WD3[i].slice(0, 2) + '</span></span>'; }).join('') + '</div></div>';
  });
  if (!rows) return '';
  return hmChart('weekday', 'Meals a day, by day of the week', esc(findWeekday(cs, sum)), rows, 'The mean of the days counted on that day of the week. Each canteen on its own scale; the dashed line is its mean.');
}
/* 3. leftovers: for each canteen two bars, left over and not accounted, in % of the portions cooked; the margin of 5% is the dashed line */
function chartLeft(cs, sum) {
  var vals = leftVals(cs, sum); if (!vals.length) return '';
  var top = Math.max(10, Math.ceil(Math.max.apply(null, vals.map(function (x) { return Math.max(x.left, Math.abs(x.una)); })) / 5) * 5);
  function bar(v, cls, lab) { var w = Math.max(0, Math.min(100, 100 * Math.abs(v) / top)); return '<span class="hmlb"><span class="hmlb__l">' + lab + '</span><span class="hmlb__t"><i class="hmlb__m" style="left:' + (500 / top) + '%"></i><i class="' + cls + '" style="width:' + w.toFixed(1) + '%"></i></span><b class="num">' + (Math.round(v * 10) / 10) + '%</b></span>'; }
  return hmChart('left', 'Leftovers and portions not accounted', esc(findLeft(cs, sum)), vals.map(function (x) {
    return '<div class="hmlrow"><div class="hmwd__head">' + hmName(x.c) + '<span class="small muted">' + nf(x.l.cooked) + ' portions cooked · ' + plural(x.l.days, 'day', 'days') + '</span></div>' + bar(x.left, 'hmlb--left', 'Left over') + bar(x.una, 'hmlb--una', 'Not accounted') + '</div>';
  }).join('') + '<div class="hmleg"><span class="hmkey"><i class="hmlb--left"></i>Left over (kept for another day)</span><span class="hmkey"><i class="hmlb--una"></i>Not accounted (cooked − eaten − left)</span><span class="hmkey"><i class="hmkey__m"></i>Margin 5%</span></div>', 'Only the days with the portions cooked, eaten and left written.');
}
/* 4. food traced: for each canteen and food the share of the food that came in that is written; the light part fits in days not written */
function chartTraced(db, cs, sum) {
  var rows = '';
  cs.forEach(function (c) {
    var o = sum.c[c.id].o; if (!o.store) return; var r = '';
    db.items.forEach(function (it) {
      var f = o.food[it.id]; if (!f || !f.total || f.pct == null) return;
      var bad = f.pctMaybe < 90;
      r += '<span class="hmmeter" title="' + esc(it.name) + ': ' + f.pct + '% written' + (f.pctMaybe > f.pct ? ', ' + (f.pctMaybe - f.pct) + '% maybe on the days not written' : '') + '"><span class="hmmeter__l">' + esc(it.name) + '</span><span class="hmmeter__t"><i class="hmmeter__90"></i><i class="hmmeter__a" style="width:' + f.pct + '%"></i><i class="hmmeter__b" style="width:' + (f.pctMaybe - f.pct) + '%"></i></span>' +
        '<b class="num' + (bad ? ' hmfig--warn' : '') + '">' + (bad ? ic('alert') : '') + f.pctMaybe + '%</b></span>';
    });
    if (r) rows += '<div class="hmlrow"><div class="hmwd__head">' + hmName(c) + '<span class="small muted">' + hmDay(o.store.startDate) + ' to ' + hmDay(o.store.endDate) + '</span></div>' + r + '</div>';
  });
  if (!rows) return '';
  return hmChart('traced', 'Food traced', esc(findTraced(db, cs, sum)), rows + '<div class="hmleg"><span class="hmkey"><i class="hmmeter__a"></i>Written: taken out, or in the fridge</span><span class="hmkey"><i class="hmmeter__b"></i>Maybe used on days not written</span><span class="hmkey"><i class="hmkey__m"></i>90%</span></div>',
    'Between the first and the last fridge count: the food taken out (written each day) plus the food left in the fridge, out of the food in the fridge at the start plus the food delivered.');
}

SCREENS.home = function () {
  var db = view(), cs = canteens(db), t = todayStr();
  inboxLoad();
  var sum = eatSummary(db, cs.map(function (c) { return c.id; }), t);
  var out = '<div class="pagehead"><h1 class="heading-2">Home</h1><span class="muted">' + dayName(t) + '</span></div>';
  out += h2('To decide') + homeTodoHtml(db, cs, t);
  out += h2('The canteens') + homeBoard(db, cs, sum);
  var ch = chartWeekday(cs, sum) + chartLeft(cs, sum) + chartTraced(db, cs, sum);
  if (ch) out += h2('Charts') + '<div class="hmcharts">' + ch + '</div>';
  return out + '<div class="two">' + btn('This week, canteen by canteen', 'data-a="go" data-to="overview"', '', 'cal') + btn('Export all data in Excel', 'data-a="export"', '', 'down') + '</div>' +
    '<p class="small muted center">CYP EAT ' + EAT_VERSION + (S.lastSync ? ' · updated ' + new Date(S.lastSync).toTimeString().slice(0, 5) : '') + '</p>';
};
