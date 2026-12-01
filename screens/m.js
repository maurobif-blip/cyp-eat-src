function weekBar() {
  var mon = S.week, sun = eatAddDays(mon, 6), cur = eatMonday(todayStr()) === mon;
  return pager('Week of ' + dmy(mon), 'wk', -7, 7, cur) + '<p class="small muted center">' + dayName(mon) + ' – ' + dayName(sun) + ' · ' + (cur ? 'This week' : 'Another week') + '</p>';
}
function weekStats(db, c) {
  var out = { meals: {}, use: {}, base: {}, foodDays: 0, foodDone: 0, skipped: 0, others: {} }, cen = eatCentre(db, c), t = todayStr();
  cen.meals.forEach(function (m) { out.meals[m] = { plates: 0, days: 0, fixed: eatFixed(db, c, m) }; });
  for (var i = 0; i < 7; i++) {
    var d = eatAddDays(S.week, i); if (d > t) break;
    var pd = eatPlanDay(db, c, d); if (pd && pd.o) for (var ok in pd.o) if (pd.o[ok] > 0) out.others[ok] = (out.others[ok] || 0) + pd.o[ok];
    cen.meals.forEach(function (m) { var x = out.meals[m], p = x.fixed == null ? eatGet(db, 'people', c, d, m) : null; if (x.fixed != null) { var pn = pd && pd.p && pd.p[m] != null ? pd.p[m] : null; x.plates += pn != null ? pn : x.fixed; x.days++; if (pn != null) x.planned = (x.planned || 0) + 1; } else if (p && p.data.skip) x.skip = (x.skip || 0) + 1; else if (p) { x.plates += eatPlates(p); x.days++; } });
    var us = eatUsesOfDay(db, c, d); out.foodDays++;
    if (us.length && us.every(function (u) { return u.skipped; })) { out.skipped++; continue; }
    if (us.some(function (u) { return u.closed; })) out.foodDone++;
    us.forEach(function (u) { if (!u.closed || !u.base) return; for (var id in u.used) { if (u.used[id] == null) continue; out.use[id] = (out.use[id] || 0) + u.used[id]; out.base[id] = (out.base[id] || 0) + eatBaseOf(u, id); } });
  }
  return out;
}
