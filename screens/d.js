/* the state of a count: none (not counted), count (counting), done (finished), skip (marked as not counted) */
var STLAB = { none: 'Not counted', count: 'Counting', done: 'Finished', skip: 'People not counted' }, STPILL = { none: 'danger', count: '', done: 'ok', skip: 'danger' };
function savedState(p) { return !p ? 'none' : (p.data.skip ? 'skip' : (p.data.done ? 'done' : 'count')); }
function curState() { var saved = eatGet(view(), 'people', S.sess.centre, S.date, S.meal); return S.f.skip ? 'skip' : (S.f.done ? 'done' : (saved || S.pPend || eatPlates({ data: pData() }) ? 'count' : 'none')); }
function peopleStatus() {
  var saved = eatGet(view(), 'people', S.sess.centre, S.date, S.meal), d = pData(), st = curState(), sv = S.pPend || !samePeople(saved, d) ? ' · saving…' : ' · saved';
  return peopleStatus0(d, st, sv);
}
function peopleStatus0(d, st, sv) {
  if (st === 'none') return tag('danger', 'Not counted');
  if (st === 'skip') return tag('danger', 'People not counted' + sv);
  return tag(STPILL[st], STLAB[st] + ': ' + plural(eatPlates({ data: d }), 'plate', 'plates') + sv) + (centreGroups().length ? '<span class="small muted">' + peopleLine(d) + '</span>' : '');
}
/* beta 1.18 (Mauro, 30/11: the kitchen staff in the taps, not in a card apart): "Kitchen staff" is one more choice of who eats; the taps
   on it go to the staff entry of the day (one number for the whole day, all meals), saved 1.5 seconds after the last tap like the plates */
var STAFFG = '#staff';
function grpName(k) { return k === STAFFG ? 'Kitchen staff' : k; }
function staffLine() { var n = S.f.staff; return '<span class="small muted">Kitchen staff today: ' + (n == null ? 'not counted yet' : n + (S.sPend ? ' · saving…' : ' · saved')) + '</span>'; }
function staffNow(c, d) { return S.sPend && S.sPend.c === c && S.sPend.d === d ? S.sPend.n : staffOf(view(), c, d); }
function staffChanged(inc) {
  if (inc) S.f.hist.push({ g: STAFFG, k: inc });
  S.sPend = { c: S.sess.centre, d: S.date, n: S.f.staff || 0 };
  clearTimeout(S.sTimer); S.sTimer = setTimeout(function () { staffFlush(); if (S.scr === 'people') bgRender(); }, 1500);
  var c = document.getElementById('cnt'), st = document.getElementById('pst'), sb = document.querySelector('[data-a="grp"]:checked + span .num');
  if (c) c.textContent = curCount(); if (st) st.innerHTML = peopleStatus(); if (sb) sb.textContent = curCount();
}
function staffFlush() {
  clearTimeout(S.sTimer); S.sTimer = null;
  var p = S.sPend; if (!p || !S.sess) return; S.sPend = null;
  if (staffOf(view(), p.c, p.d) !== p.n) queue({ kind: 'entry', e: { type: 'staff', centre: p.c, date: p.d, meal: '', data: { n: p.n }, by: S.sess.nid || '', byName: myName() || 'Overview', at: nowIso() } });
}
SCREENS.people = function () {
  var db = view(), c = S.sess.centre, n = curCount(), gs = centreGroups(), st = curState();
  var all = countMeals().map(function (m) {
    var p = eatGet(db, 'people', c, S.date, m), ms = m === S.meal ? st : savedState(p), pl = m === S.meal ? eatPlates({ data: pData() }) : (p ? eatPlates(p) : 0);
    return row('', m, ms === 'none' || ms === 'skip' ? '' : plural(pl, 'plate', 'plates'), tag(STPILL[ms], STLAB[ms]));
  }).join('') + fixedMeals().map(function (m) { var pf = planOrFixed(db, c, S.date, m); return linkRow('', m, pf[0] + (pf[1] ? ' plates in the plan of the week' : ' plates every day') + ' · not counted' + (m === 'Dinner' && eatDinLeft(db, c) ? ' · eats the leftovers of lunch' : '') + ' · change it in the plan', 'data-a="planGo"'); }).join('') +
    othersOf(db, c, S.date).map(function (x) { return linkRow('', 'For ' + esc(x.name), x.n + ' plates in the plan of the week · cooked here, not counted', 'data-a="planGo"'); }).join('') +
    (fixedMeals().length ? linkRow('clip', 'Other places cooked for here', 'Chinika, Ukubalula: write them in the plan of the week', 'data-a="planGo"') : '');
  var stf = S.f.grp === STAFFG;
  /* beta 1.21 (Mauro, 1/12: "lo staff lo contiamo direttamente nei pasti come tutti"): no choice for the kitchen staff, they are one tap each */
  stf = false;
  var grp = !gs.length ? '' : choice('', [''].concat(gs).map(function (k) { return { l: esc(k === STAFFG ? 'Kitchen staff' : (k || centreName(c))) + ' <b class="num">' + (k === STAFFG ? (S.f.staff || 0) : k ? (S.f.g[k] || 0) : S.f.n) + '</b>', on: (S.f.grp || '') === k, at: 'data-a="grp" data-g="' + esc(k) + '"' }; }), { aria: 'Who eats', name: 'grp' }) +
    '';
  var pks = dayProteins(), pk = curProtein();
  var prot = pks.length > 1 && !stf ? choice('Protein of the portions you count now', pks.map(function (id) { return { l: esc(protName(db, id)) + ' <b class="num" data-pfn="' + id + '">' + ((S.f.pf || {})[id] || 0) + '</b>', on: id === pk, at: 'data-a="prot" data-id="' + id + '"' }; }), { name: 'prot' }) + small('Out of one protein? Switch here and go on counting: each portion counts for the protein chosen.') : '';
  return dayBar() + mealSeg() + grp + prot +
    '<div class="tapbox"><button class="tap s-' + st + '" data-a="tap" aria-label="Add one ' + (stf ? 'person of the kitchen staff' : 'plate' + (S.f.grp ? ' for ' + esc(S.f.grp) : '')) + (pk && pks.length > 1 && !stf ? ', ' + esc(protName(db, pk).toLowerCase()) : '') + '"><span class="num big" id="cnt">' + n + '</span><span class="heading-2">' + (S.f.grp ? esc(grpName(S.f.grp)) + ': +1' : (pk && pks.length > 1 ? esc(protName(db, pk)) + ': +1' : 'Tap: +1')) + '</span></button></div>' +
    (countMeals().length < 2 ? '<p class="heading-3 center">' + S.meal + ' · ' + esc(centreName(c)) + '</p>' : '') +
    '<div class="pst" id="pst" aria-live="polite">' + peopleStatus() + '</div>' +
    '<div class="three">' + btn('+5', 'data-a="add" data-n="5"') + btn('+10', 'data-a="add" data-n="10"') + btn('Other', 'data-a="adding"') + '</div>' +
    (S.f.adding ? card(field('How many more plates? (counted by hand)', 'an', '<input id="an" class="cyp-input num" type="number" inputmode="numeric" min="1" data-f="an" data-focus>') + btn('Add', 'data-a="addOk"')) : '') +
    btn('Undo the last one', 'data-a="undo"') +
    (st === 'skip' ? banner('danger', 'The people were not counted for ' + S.meal.toLowerCase() + ' on ' + dayName(S.date) + '. A tap on the big button opens the count again.') : '') +
    (st === 'skip' ? '' : st === 'done' ? banner('ok', S.meal + ' is finished: ' + peopleLine(pData()) + '. A new tap opens the count again.') + (eatLeft(db, c) ? btn('Next: leftovers', 'data-a="go" data-to="after"', 'primary block') : '')
      : btn('Finish ' + S.meal.toLowerCase(), 'data-a="finish"', 'primary block', 'check')) +
    (S.f.typing ? card(field(stf ? 'Kitchen staff who ate today, in all' : 'Number of plates in all' + (S.f.grp ? ' for ' + esc(S.f.grp) : ''), 'tn', '<input id="tn" class="cyp-input num" type="number" inputmode="numeric" min="0" value="' + n + '" data-f="tn" data-focus>') + btn('OK', 'data-a="typeOk"')) : btn('Type the number in all', 'data-a="typing"')) +
    '<p class="small muted center">Every change is saved by itself. Press Finish when the meal is over.</p>' +
    h2('All meals, ' + dayName(S.date)) + list(all) +
    /* at the bottom, in red: the meal was served but nobody counted */
    (st === 'skip' ? '' : (S.f.askSkip ? banner('danger', 'The count of ' + peopleLine(pData()) + ' will be removed.', 'alert') + '<div class="two">' + btn('Keep the count', 'data-a="noCountNo"') + btn('Yes, not counted', 'data-a="noCount"', 'danger') + '</div>'
      : btn('I didn\'t count the people', 'data-a="noCount"', 'no')));
};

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
