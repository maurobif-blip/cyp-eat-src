SCREENS.before = function () {
  var db = view(), f = S.f, more = db.items.filter(function (it) { return f.rows.indexOf(it.id) < 0; });
  return backLink() + title('Quantities for today') + dayTitle() + skipNote('before') + helpFold('<p>Write the food taken out of the store and the cold room for the meals of today, in kg, bags or trays. A half or a quarter: tap ½ or ¼, or write 0.5 or 0.25.</p>' + (WIDE.matches ? '' : '<p>' + COOKED_HELP + '</p>')) +
    (othersOf(db, S.sess.centre, S.date).length ? banner('', 'Write all the food taken out today, also the food cooked here for ' + othersWords(db, S.sess.centre, S.date) + '.') : '') +
    cookedCard(db) +
    card(f.rows.length ? foodRowsHtml(f, false) : '<p class="muted">No food on the menu.</p>') +
    (more.length ? card(h3('Add another food') + '<div class="wrap">' + more.map(function (it) { return btn('+ ' + esc(it.name), 'data-a="addRow" data-id="' + it.id + '"'); }).join('') + '</div>') : '') +
    btn(peopleOpen() ? 'Save and count the portions' : 'Save', 'data-a="saveBefore"', 'primary block') + skipBtn('before');
};
SCREENS.after = function () {
  var db = view(), c = S.sess.centre, b = eatGet(db, 'dbefore', c, S.date, '');
  if (!b) return backLink() + title('Leftovers') + dayTitle() + skipNote('after') + '<p>First save the quantities for today.</p>' + btn('Quantities for today', 'data-a="go" data-to="before"', 'primary block') + skipBtn('after');
  var din = dinnerPlanned(db, c, S.date);
  /* beta 1.7 (Daniela, 26/11): no quantities of food here, only the portions remained. The weekly count of the cold room stays in Weekly */
  return backLink() + title('Leftovers') + dayTitle() + skipNote('after') +
    /* beta 1.42 (Mauro, 2/12: 6 remained after the dinner were read as remained after lunch, so 50 dinner portions went missing): with a dinner,
       the person says first when the portions were counted */
    (din != null ? choice('When do you count the portions remained?', [{ l: 'After lunch', on: S.f.when === 'lunch', at: 'data-a="afterWhen" data-w="lunch"' }, { l: 'After dinner (sapa)', on: S.f.when === 'end', at: 'data-a="afterWhen" data-w="end"' }], { name: 'when' }) +
        small(S.f.when === 'lunch' ? 'After lunch: the dinner food is still in the pot. Count it with the rest.' : (S.f.when === 'end' ? 'After dinner: count only what remained at the end of the day.' : 'Choose one.'))
      : '<p>Count the portions remained <strong>after the last meal</strong>: the food cooked and not served.</p>') +
    card(qRow('pr', din == null ? 'Portions remained' : (S.f.when === 'end' ? 'Portions remained after dinner' : (S.f.when === 'lunch' ? 'Portions remained after lunch' : 'Portions remained')), 'portions', S.f.q.pr, undefined, 1)) +
    /* beta 1.39 (Giovanni, Nkwazi 2/12: "not counted, just referred by the staff"; Mauro: no question, a space for comments): the comment of
       the day right under the portions remained */
    dayNoteCard() + byFoodCard(db, b) +
    /* beta 1.34 (Michelle, Luigi 1/12): the portions remained given to eat today are not wasted */
    card(qRow('gv', din != null && S.f.when !== 'end' ? 'Of the portions left after the dinner, given away today' : 'Of these, given away today', 'portions', S.f.q.gv, undefined, 1) +
      small('Given to eat today, for example to the children or the guard of the night. They count as eaten, not as left.')) +
    (din != null ? '<div id="din">' + dinnerSplit(din, eatNum(S.f.q.pr), eatNum(S.f.q.gv), S.f.when, dinWhere(db, c, S.date)) + '</div>' : '') +
    '<div class="cyp-card" id="bal">' + balanceHtml() + '</div>' +
    btn('Save', 'data-a="saveAfter"', 'primary block') + skipBtn('after');
};
/* beta 1.32 (Mauro, 2/12: "a comment section in the leftovers, so they comment anything unusual at the end of the day, for example
   Nkwazi didn't have enough to feed 144 people and had no leftovers"): one comment for the day of the centre, saved with the leftovers */
function dayNoteCard() {
  return card(field('Anything unusual today? Why?', 'dn', '<textarea id="dn" class="cyp-input" data-f="dn" maxlength="600" rows="3" placeholder="For example: not counted, the staff told me; the food was not enough for everyone…">' + esc(S.f.dn || '') + '</textarea>') +
    small('The office reads it with the numbers of the day.'));
}
function dayNoteText(db, c, d) { var n = eatGet(db, 'dnote', c, d, ''); return n && n.data && n.data.t ? n.data.t : ''; }
/* saved only when it changed; an empty box takes a comment out */
function saveDayNote() {
  if (!S.f || S.f.dn == null) return;
  var t = String(S.f.dn).replace(/\s+/g, ' ').trim(), had = eatGet(view(), 'dnote', S.sess.centre, S.date, '');
  if (t === dayNoteText(view(), S.sess.centre, S.date) || (!t && !had)) return;
  saveEntry('dnote', '', { t: t });
}
/* beta 1.12 (Letizia, 26/11: "the person encoding has to have the option to encode each meal quantity in portions: ex: 10 nshima, 6 fish, 30 pork"):
   the portions remained of each food, when the foods did not remain the same. A food left empty follows the portions remained */
function foodWord(it) { return it.id === 'mm' ? 'Nshima' : it.name; }
/* the portions remained of each food, in words: nshima 10, fish 6, vegetables 3 */
function remFText(db, u, c, d) {
  if (!u.remF) return '';
  var dm = eatDayMenu(db, c || (S.sess ? S.sess.centre : ''), d || S.date), oth = (dm.meals.Lunch && dm.meals.Lunch.other) || (dm.meals.Dinner && dm.meals.Dinner.other) || 'other';
  return db.items.filter(function (it) { return u.remF[it.id] != null; }).map(function (it) { return esc(foodWord(it).toLowerCase()) + ' ' + u.remF[it.id]; })
    .concat(u.remF[EAT_OTHER] != null ? [esc(oth.toLowerCase()) + ' ' + u.remF[EAT_OTHER]] : []).join(', ');
}
/* beta 1.14 (Mauro, 27/11: at Luigi the quantities were "Not counted" and the option was not there): the foods of the menu of the day
   (nshima, proteins, Other) and the foods written in the quantities. The portions remained are counted even without the quantities */
function leftFoods(db, b) {
  var ids = [], dm = eatDayMenu(db, S.sess.centre, S.date), oth = '';
  function add(id) { var it = eatItem(db, id); if (it && it.stock !== false && ids.indexOf(id) < 0) ids.push(id); }
  ['Breakfast', 'Lunch', 'Dinner'].forEach(function (m) { var x = dm.meals[m]; if (!x || m === 'Breakfast') return; if (x.mm) add('mm'); (x.relish || []).forEach(add); if (x.other && !oth) oth = x.other; });
  for (var k in (b.data.q || {})) if (k !== 'pcs' && b.data.q[k] != null && !(b.data.nc && b.data.nc[k])) add(k);
  var its = db.items.filter(function (it) { return ids.indexOf(it.id) >= 0; });
  if (oth) its.push({ id: EAT_OTHER, name: oth.replace(/^./, function (ch) { return ch.toUpperCase(); }) });
  return its;
}
function byFoodCard(db, b) {
  var its = leftFoods(db, b); if (its.length < 2) return '';
  return card(choice('', [{ l: 'The foods did not remain the same: write each food', on: !!S.f.byFood, at: 'data-a="byFood"' }], { many: true, aria: 'Portions remained of each food' }) +
    (S.f.byFood ? its.map(function (it) { return qRow('pf_' + it.id, foodWord(it), 'portions', S.f.q['pf_' + it.id], undefined, 1).replace('placeholder="0"', 'placeholder="' + (eatNum(S.f.q.pr) == null ? 0 : Math.round(eatNum(S.f.q.pr))) + '"'); }).join('') +
      small('Example: 10 nshima, 6 fish, 30 pork. A food left empty (in grey) follows the portions remained above.') : ''));
}
/* the portions remained of each food as they would be saved, or null */
function afterPrf() {
  var db = view(), b = eatGet(db, 'dbefore', S.sess.centre, S.date, ''), out = {}, any = false; if (!S.f.byFood || !b) return null;
  leftFoods(db, b).forEach(function (it) { var v = eatNum(S.f.q['pf_' + it.id]); if (v != null && v >= 0) { out[it.id] = Math.round(v); any = true; } });
  return any ? out : null;
}
/* the portions remained when only the foods are written: the nshima, or the food with the most */
function afterPr() {
  var pr = eatNum(S.f.q.pr), prf = afterPrf(); if (pr != null || !prf) return pr;
  if (prf.mm != null) return prf.mm; var mx = 0; for (var k in prf) if (prf[k] > mx) mx = prf[k]; return mx;
}
/* Minsundu: the dinner of the menu of the week, or null where there is no dinner from the plan */
function dinnerPlanned(db, c, d) {
  if (fixedMeals().indexOf('Dinner') < 0 || eatDinLeft(db, c)) return null;
  var pf = planOrFixed(db, c, d, 'Dinner'); return pf[0] == null ? null : pf[0];
}
/* Daniela, 26/11: "for Minsundu please spotlight with a nice visual the portions counted for the dinner" */
function dinWhere(db, c, d) { var pf = planOrFixed(db, c, d, 'Dinner'); return pf[2] ? 'portions written today' : (pf[1] ? 'portions of the menu of the week' : 'portions, usual number'); }
function dinnerSplit(din, pr, gv, when, where) {
  var end = when === 'end', eat = pr == null ? null : (end ? din : Math.min(din, pr)), left = pr == null ? null : (end ? pr : pr - eat); if (left != null && gv > 0) left -= Math.min(gv, left);
  return '<div class="dinsplit" aria-label="The portions remained ' + (end ? 'after dinner' : 'after lunch') + '">' +
    '<div class="cyp-stat"><span class="cyp-stat__label label-caps">' + (end ? 'Remained after dinner' : 'Remained after lunch') + '</span><span class="cyp-stat__figure figure num">' + (pr == null ? '–' : pr) + '</span><span class="cyp-stat__note">portions counted</span></div>' +
    '<div class="cyp-stat din"><span class="cyp-stat__label label-caps">Dinner (sapa)</span><span class="cyp-stat__figure figure num">' + din + '</span><span class="cyp-stat__note">' + (where || 'portions of the menu of the week') + '</span></div>' +
    '<div class="cyp-stat"><span class="cyp-stat__label label-caps">Left for another day</span><span class="cyp-stat__figure figure num">' + (left == null ? '–' : left) + '</span><span class="cyp-stat__note">portions</span></div></div>' +
    (!end && pr != null && pr < din ? banner('warn', 'Only ' + plural(pr, 'portion', 'portions') + ' remained for a dinner of ' + din + ': ' + (din - pr) + ' missing.') : '');
}
/* the balance of the day while the portions are written: the day as it would be saved */
function balanceHtml() {
  var db = view(), c = S.sess.centre, b = eatGet(db, 'dbefore', c, S.date, ''); if (!b) return '';
  var pr = afterPr(), prf = afterPrf(), u;
  if (pr == null) u = eatDayUse(db, c, S.date);
  else {
    var fake = { type: 'dafter', centre: c, date: S.date, meal: '', key: eatKey('dafter', c, S.date, ''), data: { pr: Math.max(0, Math.round(pr)), q: {}, nc: {}, u: {} } };
    if (prf) fake.data.prf = prf; var gv0 = eatNum(S.f.q.gv); if (gv0 > 0) fake.data.gv = Math.round(gv0); if (S.f.when === 'end') fake.data.when = 'end';
    u = eatDayUse({ rev: db.rev, settings: db.settings, names: db.names, centres: db.centres, items: db.items, entries: db.entries.concat([fake]) }, c, S.date);
  }
  if (u.remained == null) return h3('Balance of the day') + small('Write the portions remained to see the food a portion and the food left.');
  var rows = [];
  db.items.forEach(function (it) {
    if (u.used[it.id] === undefined) return;
    var own = u.base && eatBaseOf(u, it.id) !== u.base ? eatBaseOf(u, it.id) : 0;
    var a = u.used[it.id] != null && u.portions ? (b.data.q[it.id] != null ? (own ? u.used[it.id] / own : (u.used[it.id] + (u.left[it.id] || 0)) / u.portions) : null) : null;
    var pt = it.id === 'chk' && u.pieces != null && u.portions ? fmt(own ? u.pieces / own : (u.pieces + (u.leftPieces || 0)) / u.portions) + ' pieces' : perTxt(it, a).replace(' a portion', '');
    if (own) pt += ' (' + own + ' portions with ' + esc(it.name.toLowerCase()) + ')';
    var lw = u.left[it.id] == null ? 'Not counted' : (it.id === 'chk' && u.leftPieces != null ? fmt(u.leftPieces) + ' pieces' : fmt(u.left[it.id]) + ' ' + esc(it.use));
    rows.push([esc(it.name), u.used[it.id] == null ? 'Not counted' : pt, lw]);
  });
  return h3('Balance of the day') + table([['Food'], ['A portion'], ['Left', 1]], rows) +
    small(u.portions ? plural(u.base, 'portion', 'portions') + ' eaten (' + ateWords(db, c, S.date, u) + ') + ' + plural(u.leftPortions, 'portion', 'portions') + ' left = ' + plural(u.portions, 'portion', 'portions') + '.' : 'Count the portions served today to see the food a portion.') +
    /* beta 1.42: the sum that gives "not accounted", written out */
    (eatUnacc(u) != null ? '<p class="body-strong" data-unacc>' + u.cookedP + ' cooked − ' + u.base + ' eaten − ' + u.leftPortions + ' left = ' + (eatUnacc(u) === 0 ? '0: every portion is accounted for' : (eatUnacc(u) > 0 ? eatUnacc(u) + ' not accounted' : eatUnacc(u) + ': ' + (-eatUnacc(u)) + ' more portions than cooked')) + '</p>' : '');
}
function pb0(f, b, au, back) { if (f.nc.pcs) return null; return au === 'portion' ? back : eatNum(f.q.pcs); }

/* beta 1.9 (Mauro, 26/11): the portions cooked today, when the quantities are not known (fish without a scale) and as a check against the
   menu of the week: all its meals (dinner too) and the places cooked for here (Ukubalula). More or fewer than the plan: the cook writes why */
function planPortions(db, c, d) {
  var pd = eatPlanDay(db, c, d); if (!pd) return null;
  var tot = 0, w = [], k; for (k in (pd.p || {})) if (pd.p[k]) { tot += pd.p[k]; w.push(pd.p[k] + ' ' + (k === 'Dinner' ? 'dinner (sapa)' : k.toLowerCase())); }
  for (k in (pd.o || {})) if (pd.o[k]) { tot += pd.o[k]; w.push(pd.o[k] + ' for ' + shown(k)); }
  return tot ? { tot: tot, words: w.join(' + ') } : null;
}
/* beta 1.10 (Daniela, 26/11: "today we eat pork, but there are pieces of chicken for who does not eat pork"): the portions that had each food.
   Only with two foods or more on the day; a food left empty was eaten by all the portions */
function ppCard(db) {
  var ids = S.f.rows.filter(function (id) { var it = eatItem(db, id); return it && it.relish; });
  if (ids.length < 2) return '';
  return card(h3('Not everyone ate the same food?') + '<p class="small muted">If some had one food and some another (pork, and chicken for who does not eat pork), write how many portions had each food. Leave it empty for a food that every portion had.</p>' +
    ids.map(function (id) { return qRow('pp_' + id, 'Portions with ' + eatItem(db, id).name.toLowerCase(), 'portions', S.f.q['pp_' + id], undefined, 1); }).join(''));
}
var COOKED_HELP = 'Portions cooked: count all the portions cooked today, every meal, supper and the kitchen staff included, and any food cooked for others. If the cook does not know how many, leave it empty: the portions eaten and left still count.';
function cookedCard(db) {
  return card(h3('Portions cooked today') + (WIDE.matches ? '<p class="small muted">' + COOKED_HELP + '</p>' : '') +
    qRow('pc', 'Portions cooked', 'portions', S.f.q.pc, undefined, 1) + '<div id="pcm">' + cookedMatch(db) + '</div>');
}
function cookedMatch(db) {
  var pp = planPortions(db, S.sess.centre, S.date), n = eatNum(S.f.q.pc);
  if (!pp) return small('No menu of the week for today: nothing to compare with.');
  var line = 'Menu of the week: ' + plural(pp.tot, 'portion', 'portions') + ' (' + esc(pp.words) + ').';
  if (n == null) return small(line);
  var d = Math.round(n) - pp.tot;
  if (!d) return small(line) + '<p>' + tag('ok', 'Matches the menu of the week') + '</p>';
  return small(line) + '<p>' + tag('warn', Math.abs(d) + (d > 0 ? ' more' : ' fewer') + ' than the menu of the week') + '</p>' +
    field(d > 0 ? 'Why more portions than the menu of the week?' : 'Why fewer portions than the menu of the week?', 'pcw', '<input id="pcw" class="cyp-input" type="text" maxlength="300" data-f="pcw" value="' + esc(S.f.pcw || '') + '">');
}
/* ---------- delivery notes: one person copies the Self Reliance notes once a week ---------- */
function noteItems(db, q) { var p = []; db.items.forEach(function (it) { if (q[it.id] != null) p.push(it.name + ' ' + fmt(q[it.id]) + ' ' + it.unit); }); return p.join(' · '); }
function gapsText(gaps) { return gaps.map(function (g) { return g.from === g.to ? g.from : g.from + '–' + g.to; }).join(', '); }
