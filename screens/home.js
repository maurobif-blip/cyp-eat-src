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
  if (gaps.length) out.push([2, null, tag('', 'Notes'), 'Some delivery note numbers were skipped: ' + esc(gapsText(gaps)) + '. Please check.', 'Find the paper notes and save them, or ask why the numbers were skipped.', 'data-a="go" data-to="deliveries"']);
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

/* the canteens, three numbers each, since they started.
   beta 1.55 (Mauro, 9/12): no "–" (the words say why there is no number); the column of the food traced is gone ("not helpful like it is
   now": the chart Food traced says it); "not accounted" says how many portions, of how many cooked, on how many days; the meals a day are
   those of the school term, the holidays apart */
function homeBoard(db, cs, sum) {
  var rows = cs.map(function (c) {
    var o = sum.c[c.id].o, m = o.meals, l = o.left, h = m.hol;
    var una = l.days ? 100 * l.unacc / l.cooked : null, lef = l.days ? 100 * l.left / l.cooked : null;
    function fig(v, lab, sub, bad) { return '<span class="hmfig' + (bad ? ' hmfig--warn' : '') + '">' + (v == null ? '<span class="hmfig__none">' + sub + '</span><span>' + lab + '</span>' : '<b class="num">' + v + (bad ? ic('alert') : '') + '</b><span class="hmfig__lab">' + lab + '</span>' + (sub ? '<span class="hmfig__sub">' + sub + '</span>' : '')) + '</span>'; }
    return '<a href="#" class="hmrow" ' + openAt(c) + '><span class="hmrow__head">' + hmName(c) + goIc() + '</span>' +
      '<span class="hmrow__figs">' +
      fig(m.n ? nf(m.mean) : null, 'meals a day', m.n ? 'term, ' + plural(m.n, 'day', 'days') + (h.n ? ' · holidays ' + nf(h.mean) : '') : (h.n ? 'term: no day yet; holidays ' + nf(h.mean) + ' (' + plural(h.n, 'day', 'days') + ')' : 'no day counted yet')) +
      fig(lef == null ? null : Math.round(lef) + '%', 'portions left over', l.days ? nf(l.left) + ' of ' + nf(l.cooked) + ' cooked' : 'leftovers not written yet') +
      fig(una == null ? null : (Math.round(una * 10) / 10) + '%', 'portions unexplained', l.days ? nf(l.unacc) + ' of ' + nf(l.cooked) + ', ' + plural(l.days, 'day', 'days') : 'not written yet', una > 5) +
      '</span></a>';
  }).join('');
  return '<div class="cyp-card hmboard" data-hmboard>' + rows + '</div>' +
    small('Since each canteen started. Meals a day: the mean of the days counted in the school term; the school holidays apart. Portions left over and unexplained: out of the portions cooked, on the days with the portions cooked, eaten and left all written. Unexplained = cooked − eaten − left: portions that nobody counted as eaten or left. A triangle: more than 5% unexplained.');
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
  return w.una > 5 ? shown(w.c.name) + ': ' + nf(w.l.unacc) + ' of ' + nf(w.l.cooked) + ' portions cooked are unexplained (' + r + '%), above the margin of 5%.' : 'Every canteen is under the margin of 5%: the most unexplained is at ' + shown(w.c.name) + ', ' + nf(w.l.unacc) + ' of ' + nf(w.l.cooked) + ' portions cooked (' + r + '%).';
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
  return hmChart('weekday', 'Meals a day, by day of the week', esc(findWeekday(cs, sum)), rows, 'The mean of the days counted on that day of the week, in the school term (the holidays are left out). Each canteen on its own scale; the dashed line is its mean.');
}
/* 3. leftovers: for each canteen two bars, left over and not accounted, in % of the portions cooked; the margin of 5% is the dashed line */
function chartLeft(cs, sum) {
  var vals = leftVals(cs, sum); if (!vals.length) return '';
  var top = Math.max(10, Math.ceil(Math.max.apply(null, vals.map(function (x) { return Math.max(x.left, Math.abs(x.una)); })) / 5) * 5);
  function bar(v, cls, lab, n) { var w = Math.max(0, Math.min(100, 100 * Math.abs(v) / top)); return '<span class="hmlb"><span class="hmlb__l">' + lab + '</span><span class="hmlb__t"><i class="hmlb__m" style="left:' + (500 / top) + '%"></i><i class="' + cls + '" style="width:' + w.toFixed(1) + '%"></i></span><b class="num">' + (Math.round(v * 10) / 10) + '%</b></span><span class="hmlb__n small muted">' + n + '</span>'; }
  /* beta 1.55 (Mauro, 9/12: "a cosa si riferisce questo 4%? è sparito del cibo? quanto, e in quale settimana?"): the portions, the days, the day with most */
  function days(l) {
    if (!l.list.length) return 'No portion unexplained.';
    var big = l.list.slice().sort(function (a, b) { return Math.abs(b.n) - Math.abs(a.n); })[0];
    return plural(l.list.length, 'day', 'days') + ' with portions unexplained' + (l.list.length > 1 ? '; most on ' + hmDay(big.d) + ': ' + big.n + ' of ' + big.cooked + ' cooked' : ': ' + hmDay(big.d) + ', ' + big.n + ' of ' + big.cooked + ' cooked') + '.';
  }
  return hmChart('left', 'Leftovers and portions unexplained', esc(findLeft(cs, sum)), vals.map(function (x) {
    return '<div class="hmlrow"><div class="hmwd__head">' + hmName(x.c) + '<span class="small muted">' + nf(x.l.cooked) + ' portions cooked · ' + plural(x.l.days, 'day', 'days') + '</span></div>' +
      bar(x.left, 'hmlb--left', 'Left over', nf(x.l.left) + ' portions, kept for another day') + bar(x.una, 'hmlb--una', 'Unexplained', nf(x.l.unacc) + ' portions. ' + days(x.l)) + '</div>';
  }).join('') + '<div class="hmleg"><span class="hmkey"><i class="hmlb--left"></i>Left over</span><span class="hmkey"><i class="hmlb--una"></i>Unexplained (cooked − eaten − left)</span><span class="hmkey"><i class="hmkey__m"></i>Margin 5%</span></div>',
    'Portions, not food. Only the days with the portions cooked, eaten and left all written: nothing here is estimated, the weekend and the days not written are left out. Unexplained: portions cooked that nobody counted as eaten or as left. The margin of 5%: the cook counts the portions cooked and the team counts the portions eaten one by one; a few portions in a hundred can be lost in counting. Above 5% is worth a question to the canteen.');
}
/* 4. food traced. beta 1.55 (Mauro, 9/12: "spiega quello che c'è nel grafico ... com'è stata fatta questa stima? quanto è affidabile? mettiamo
   pure le quantità: 1.5 kg di pesce non è tantissimo, ma 50 kg di maiale sì"): each food with its quantities, the estimate explained */
function chartTraced(db, cs, sum) {
  var rows = '';
  cs.forEach(function (c) {
    var o = sum.c[c.id].o; if (!o.store) return; var r = '';
    db.items.forEach(function (it) {
      var f = o.food[it.id]; if (!f || !f.total || f.pct == null) return;
      var bad = f.pctMaybe < 90, q = function (v) { return qtyUnit(Math.round(v * 100) / 100, it.unit); }, rest = Math.max(0, f.total - f.traced - f.maybe);
      r += '<span class="hmmeter" title="' + esc(it.name) + ': ' + f.pct + '% written' + (f.pctMaybe > f.pct ? ', ' + (f.pctMaybe - f.pct) + '% maybe on the days not written' : '') + '"><span class="hmmeter__l">' + esc(it.name) + '</span><span class="hmmeter__t"><i class="hmmeter__90"></i><i class="hmmeter__a" style="width:' + f.pct + '%"></i><i class="hmmeter__b" style="width:' + (f.pctMaybe - f.pct) + '%"></i></span>' +
        '<b class="num' + (bad ? ' hmfig--warn' : '') + '">' + (bad ? ic('alert') : '') + f.pctMaybe + '%</b></span>' +
        '<span class="hmlb__n small' + (rest > 0.005 && bad ? '' : ' muted') + '">' + esc(q(f.total)) + ' in: ' + esc(q(f.traced)) + ' written' + (f.maybe > 0 ? ', ' + esc(q(f.maybe)) + ' maybe' : '') + (rest > 0.005 ? ', <b>' + esc(q(rest)) + ' not traced</b>' : '') + '</span>';
    });
    if (r) rows += '<div class="hmlrow"><div class="hmwd__head">' + hmName(c) + '<span class="small muted">' + hmDay(o.store.startDate) + ' to ' + hmDay(o.store.endDate) + '</span></div>' + r + '</div>';
  });
  if (!rows) return '';
  return hmChart('traced', 'Food traced: from the deliveries to the plates', esc(findTraced(db, cs, sum)), rows + '<div class="hmleg"><span class="hmkey"><i class="hmmeter__a"></i>Written: taken out for cooking, or still in the fridge</span><span class="hmkey"><i class="hmmeter__b"></i>Maybe used on the days not written (estimate)</span><span class="hmkey"><i class="hmkey__m"></i>90%</span></div>',
    'What it shows: of the food that came in (in the fridge at the first weekly stock count, plus the deliveries), how much is written as taken out for cooking each day, or is still in the fridge at the last count. The rest is not traced. ' +
    'The estimate (light part): on the days with nothing written (the weekend, a day not counted) the canteen served about its usual number of meals: the mean of the days counted, plus a margin of 1.645 standard deviations (95% of the days stay under it), and a quarter more for a second protein. That number of portions, times the food a portion of the canteen, is how much food those days could have used. ' +
    'How reliable: it is a ceiling, not a measure. It says the food could have gone on those days, not that it did; with few days counted it is wide. The numbers under each bar are what to look at: a small food (1.5 kg of fish) weighs less than a big one (50 kg of pork).');
}

SCREENS.home = function () {
  var db = view(), cs = canteens(db), t = todayStr();
  inboxLoad();
  var sum = eatSummary(db, cs.map(function (c) { return c.id; }), t);
  var out = '<div class="pagehead"><h1 class="heading-2">Home</h1><span class="muted">' + dayName(t) + '</span></div>';
  /* beta 1.55: the school holidays (the term calendar of Zambia): fewer meals are normal, the means use the term days */
  var hol = eatHoliday(t);
  if (hol) out += banner('', '<b>' + esc(hol.name) + ' until ' + hmDay(hol.to) + '.</b> The special school and Nkwazi community school are closed, some children of Minsundu are at home, few children come to Mary Christine; Luigi and Nkwazi centre stay open. Fewer meals than in the term are normal: the means of the meals use the days of the school term, the holidays are shown apart.');
  out += h2('To decide') + homeTodoHtml(db, cs, t);
  out += h2('The canteens') + homeBoard(db, cs, sum);
  var ch = chartWeekday(cs, sum) + chartLeft(cs, sum) + chartTraced(db, cs, sum);
  if (ch) out += h2('Charts') + '<div class="hmcharts">' + ch + '</div>';
  return out + '<div class="two">' + btn('This week, canteen by canteen', 'data-a="go" data-to="overview"', '', 'cal') + btn('Export all data in Excel', 'data-a="export"', '', 'down') + '</div>' +
    '<p class="small muted center">CYP EAT ' + EAT_VERSION + (S.lastSync ? ' · updated ' + new Date(S.lastSync).toTimeString().slice(0, 5) : '') + '</p>';
};
