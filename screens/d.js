/* the state of a count: none (not counted), count (counting), done (finished), skip (marked as not counted) */
var STLAB = { none: 'Not counted', count: 'Counting', done: 'Finished', skip: 'Portions not counted' }, STPILL = { none: 'danger', count: '', done: 'ok', skip: 'danger' };
function savedState(p) { return !p ? 'none' : (p.data.skip ? 'skip' : (p.data.done ? 'done' : 'count')); }
function curState() { var saved = eatGet(view(), 'people', S.sess.centre, S.date, S.meal); return S.f.skip ? 'skip' : (S.f.done ? 'done' : (saved || S.pPend || eatPlates({ data: pData() }) ? 'count' : 'none')); }
function peopleStatus() {
  var saved = eatGet(view(), 'people', S.sess.centre, S.date, S.meal), d = pData(), st = curState(), sv = S.pPend || !samePeople(saved, d) ? ' · saving…' : ' · saved';
  return peopleStatus0(d, st, sv);
}
function peopleStatus0(d, st, sv) {
  if (st === 'none') return tag('danger', 'Not counted');
  if (st === 'skip') return tag('danger', 'Portions not counted' + sv);
  return tag(STPILL[st], STLAB[st] + ': ' + plural(eatPlates({ data: d }), 'portion', 'portions') + sv) + (centreGroups().length ? '<span class="small muted">' + peopleLine(d) + '</span>' : '');
}
SCREENS.people = function () {
  var db = view(), c = S.sess.centre, n = curCount(), gs = centreGroups(), st = curState();
  var all = countMeals().map(function (m) {
    var p = eatGet(db, 'people', c, S.date, m), ms = m === S.meal ? st : savedState(p), pl = m === S.meal ? eatPlates({ data: pData() }) : (p ? eatPlates(p) : 0);
    return row('', m, ms === 'none' || ms === 'skip' ? '' : plural(pl, 'portion', 'portions'), tag(STPILL[ms], STLAB[ms]));
  }).join('') + fixedMeals().map(function (m) { var pf = planOrFixed(db, c, S.date, m); return linkRow('', m, pf[0] + (pf[1] ? ' portions in the menu of the week' : ' portions every day') + ' · not counted' + (m === 'Dinner' && eatDinLeft(db, c) ? ' · eats the leftovers of lunch' : '') + ' · change it in the menu of the week', 'data-a="planGo"'); }).join('') +
    othersOf(db, c, S.date).map(function (x) { return linkRow('', 'For ' + esc(x.name), x.n + ' portions in the menu of the week · cooked here, not counted', 'data-a="planGo"'); }).join('') +
    (fixedMeals().length ? linkRow('clip', 'Other places cooked for here', 'Chinika, Ukubalula: write them in the menu of the week', 'data-a="planGo"') : '');
  /* beta 1.21 (Mauro, 1/12: "lo staff lo contiamo direttamente nei pasti come tutti"): no choice for the kitchen staff, they are one tap each */
  var grp = !gs.length ? '' : choice('', [''].concat(gs).map(function (k) { return { l: esc(k || centreName(c)) + ' <b class="num">' + (k ? (S.f.g[k] || 0) : S.f.n) + '</b>', on: (S.f.grp || '') === k, at: 'data-a="grp" data-g="' + esc(k) + '"' }; }), { aria: 'Who eats', name: 'grp' }) +
    '';
  var pks = dayProteins(), pk = curProtein();
  var prot = pks.length > 1 ? choice('Protein of the portions you count now', pks.map(function (id) { return { l: esc(protName(db, id)) + ' <b class="num" data-pfn="' + id + '">' + ((S.f.pf || {})[id] || 0) + '</b>', on: id === pk, at: 'data-a="prot" data-id="' + id + '"' }; }), { name: 'prot' }) + small('Out of one protein? Switch here and go on counting: each portion counts for the protein chosen.') : '';
  return dayBar() + mealSeg() + grp + prot +
    '<div class="tapbox"><button class="tap s-' + st + '" data-a="tap" aria-label="Add one ' + 'portion' + (S.f.grp ? ' for ' + esc(S.f.grp) : '') + (pk && pks.length > 1 ? ', ' + esc(protName(db, pk).toLowerCase()) : '') + '"><span class="num big" id="cnt">' + n + '</span><span class="heading-2">' + (S.f.grp ? esc(S.f.grp) + ': +1' : (pk && pks.length > 1 ? esc(protName(db, pk)) + ': +1' : 'Tap: +1')) + '</span></button></div>' +
    (countMeals().length < 2 ? '<p class="heading-3 center">' + S.meal + ' · ' + esc(centreName(c)) + '</p>' : '') +
    '<div class="pst" id="pst" aria-live="polite">' + peopleStatus() + '</div>' +
    '<div class="three">' + btn('+5', 'data-a="add" data-n="5"') + btn('+10', 'data-a="add" data-n="10"') + btn('Other', 'data-a="adding"') + '</div>' +
    (S.f.adding ? card(field('How many more portions? (counted by hand)', 'an', '<input id="an" class="cyp-input num" type="number" inputmode="numeric" min="1" data-f="an" data-focus>') + btn('Add', 'data-a="addOk"')) : '') +
    btn('Undo the last one', 'data-a="undo"') +
    (st === 'skip' ? banner('danger', 'The people were not counted for ' + S.meal.toLowerCase() + ' on ' + dayName(S.date) + '. A tap on the big button opens the count again.') : '') +
    (st === 'skip' ? '' : st === 'done' ? banner('ok', S.meal + ' is finished: ' + peopleLine(pData()) + '. A new tap opens the count again.') + (eatLeft(db, c) ? btn('Next: leftovers', 'data-a="go" data-to="after"', 'primary block') : '')
      : btn('Finish ' + S.meal.toLowerCase(), 'data-a="finish"', 'primary block', 'check')) +
    (S.f.typing ? card(field('Number of portions in all' + (S.f.grp ? ' for ' + esc(S.f.grp) : ''), 'tn', '<input id="tn" class="cyp-input num" type="number" inputmode="numeric" min="0" value="' + n + '" data-f="tn" data-focus>') + btn('OK', 'data-a="typeOk"')) : btn('Type the number in all', 'data-a="typing"')) +
    '<p class="small muted center">Every change is saved by itself. Press Finish when the meal is over.</p>' + fixedCards(db, c) +
    phoneFold('meals', 'All meals, ' + dayName(S.date), '', list(all)) +
    /* at the bottom, in red: the meal was served but nobody counted */
    (st === 'skip' ? '' : (S.f.askSkip ? banner('danger', 'The count of ' + peopleLine(pData()) + ' will be removed.', 'alert') + '<div class="two">' + btn('Keep the count', 'data-a="noCountNo"') + btn('Yes, not counted', 'data-a="noCount"', 'danger') + '</div>'
      : btn('I didn\'t count the portions', 'data-a="noCount"', 'no')));
};

/* beta 1.41 (Mauro, 2/12: "104 at lunch at Minsundu, no menu of the week, the staff said 56 at dinner: I need a box for the people at
   dinner, added to the 104"): each meal nobody counts has a box on the count. A number written here counts for this day in place of the
   menu of the week; the total of the day is under it */
function planHas(db, c, d, m) { var pd = eatPlanDay(db, c, d); return !!(pd && pd.p && pd.p[m] != null); }
function planN(db, c, d, m) { var pd = eatPlanDay(db, c, d); return pd && pd.p && pd.p[m] != null ? pd.p[m] : null; }
/* beta 1.43 (Mauro, 2/12: "at Minsundu the dinner must be added to the count: ask if the dinner matches the plan; if there is no plan, ask
   directly the portions planned for dinner"): with a menu of the week, Yes / No; No (or no menu) opens the number to write */
function fixedCards(db, c) {
  var ms = fixedMeals(); if (!ms.length) return '';
  var counted = countMeals().map(function (m) { var p = m === S.meal ? { data: pData() } : eatGet(db, 'people', c, S.date, m); return [m, p && !p.data.skip ? eatPlates(p) : 0]; });
  return ms.map(function (m) {
    var r = eatFixedDay(db, c, S.date, m), k = 'fx_' + m, nm = m === 'Dinner' ? 'Dinner (sapa)' : m, mw = m === 'Dinner' ? 'dinner' : m.toLowerCase(), pn = planN(db, c, S.date, m), ans = (S.f.fxa || {})[m] || '';
    var open = pn == null || ans === 'no', typed = eatNum(S.f.q[k]), dp = eatGet(db, 'people', c, S.date, m), saved = !!(dp && !dp.data.skip && dp.data.done);
    var n = open && typed != null ? Math.round(typed) : (ans === 'yes' || (!open && pn != null) ? pn : r.n);
    var all = counted.map(function (x) { return x[0] + ' ' + x[1]; }).concat([mw + ' ' + n]), tot = counted.reduce(function (s, x) { return s + x[1]; }, 0) + n;
    var body = pn != null
      ? choice('Is the ' + mw + ' the same as the menu of the week (' + plural(pn, 'portion', 'portions') + ')?', [{ l: 'Yes', on: ans === 'yes', at: 'data-a="fxYes" data-m="' + m + '"' }, { l: 'No', on: ans === 'no', at: 'data-a="fxNo" data-m="' + m + '"' }], { name: 'fx' + m })
      : '<p class="body-strong">No menu of the week for ' + dayName(S.date) + '.</p>';
    if (open) body += qRow(k, (pn != null ? 'Portions for ' + mw + ' today' : 'How many portions are planned for ' + mw + '?'), 'portions', S.f.q[k], undefined, 1) + btn('Save ' + mw, 'data-a="fxSave" data-m="' + m + '"', '', 'check');
    if (saved) body += '<p>' + tag('ok', 'Saved: ' + mw + ' ' + plural(r.n, 'portion', 'portions')) + '</p>';
    return card(h3(esc(nm)) + body + '<p class="body-strong" data-fxtot>' + all.join(' + ') + ' = ' + plural(tot, 'portion', 'portions') + '</p>', 'data-fixed="' + m + '"');
  }).join('');
}
/* beta 1.11 (Letizia, 26/11: "they have not enough of one protein and they complete with another, ex: fish and eggs"): with two proteins or more
   in the menu of the day, the person chooses the protein and counts; each change of the count goes to the protein chosen (pf) */
function dayProteins() {
  var dm = eatDayMenu(view(), S.sess.centre, S.date), x = dm.saved ? dm.meals[S.meal] || dm.meals.Lunch : null;
  /* beta 1.13: "Other" of the menu of the day counts its portions apart too */
  return x && x.relish ? x.relish.filter(function (id) { var it = eatItem(view(), id); return it && it.relish; }).concat(x.other ? [EAT_OTHER] : []) : [];
}
/* the name of a protein of the day: the food, or what "Other" is */
function protName(db, id) {
  if (id !== EAT_OTHER) { var it = eatItem(db, id); return it ? it.name : id; }
  var dm = eatDayMenu(db, S.sess.centre, S.date), x = dm.meals[S.meal] || dm.meals.Lunch; return x && x.other ? x.other.replace(/^./, function (c) { return c.toUpperCase(); }) : 'Other';
}
function curProtein() { var pks = dayProteins(); return pks.length ? (pks.indexOf(S.f.pk) >= 0 ? S.f.pk : pks[0]) : ''; }
function protAdd(k, id) { var pk = id || curProtein(); if (dayProteins().length < 2 || !pk) return; S.f.pf = S.f.pf || {}; S.f.pf[pk] = Math.max(0, (S.f.pf[pk] || 0) + k); var b = document.querySelector('[data-pfn="' + pk + '"]'); if (b) b.textContent = S.f.pf[pk]; }

/* ---------- daily: the food of the whole day ---------- */
/* is there still a meal to count today (not finished, not marked "not counted")? */
function peopleOpen() { var db = view(); return countMeals().some(function (m) { var p = eatGet(db, 'people', S.sess.centre, S.date, m); return !(p && (p.data.done || p.data.skip)); }); }
/* a step of the day marked as not done (menu, before, after). Filling the step in later takes the mark away */
var SKIPTXT = { menu: ['I didn\'t write the menu', 'Menu not written'], before: ['I didn\'t count the quantities', 'Quantities not counted'], after: ['I didn\'t count the leftovers', 'Leftovers not counted'] };
function daySkip() { var e = eatGet(view(), 'dskip', S.sess.centre, S.date, ''); return e ? e.data : {}; }
function stepSkipped(step) { var e = eatGet(view(), 'dskip', S.sess.centre, S.date, ''); return e && e.data[step] ? e : null; }
function setStepSkip(step, on) { var d = daySkip(), nd = { on: !!d.on, menu: !!d.menu, before: !!d.before, after: !!d.after }; if (nd[step] === on) return; nd[step] = on; saveEntry('dskip', '', nd); }
/* on the page of a step: the note that it was marked, or at the bottom, in red, the button to mark it */
