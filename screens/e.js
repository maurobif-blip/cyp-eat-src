/* on the page of a step: the note that it was marked, or at the bottom, with a red border, the button to mark it */
function skipNote(step) { var e = stepSkipped(step); return e ? banner('danger', SKIPTXT[step][1] + (e.byName ? ' (' + esc(e.byName) + ')' : '') + '. Write it here to add it.') : ''; }
function skipBtn(step) { return stepSkipped(step) ? '' : btn(SKIPTXT[step][0], 'data-a="stepSkip" data-s="' + step + '"', 'no'); }
var STEPIC = { menu: 'food', before: 'scale', people: 'people', after: 'box', endweek: 'week' };
/* the state of a step: Done, To do, or Not done (a step marked as not done, or a step of a past day or week left empty) */
var STEPTAG = { ok: ['ok', 'Done'], todo: ['', 'To do'], no: ['danger', 'Not done'] };
function stepRow(n, name, sub, to, state) {
  var tg = STEPTAG[state];
  return linkRow(STEPIC[to], n + '. ' + name, sub, 'data-a="go" data-to="' + to + '"', tag(tg[0], tg[1]), 'steprow step');
}
/* one meal of a menu in words */
function menuText(db, mn, meal) {
  var p = [];
  if (meal === 'Breakfast') { if (mn.mm) p.push('Porridge'); if (mn.other) p.push(mn.other); if (mn.bread) p.push('Bread'); }
  else if (mn.mm) p.push('Nshima');
  (mn.relish || []).forEach(function (r) { var it = eatItem(db, r); if (it) p.push(it.name.toLowerCase()); });
  if (meal !== 'Breakfast' && mn.other) p.push(mn.other.toLowerCase());
  if (mn.veg) p.push(mn.veg.toLowerCase());
  return p.join(', ').replace(/^./, function (x) { return x.toUpperCase(); });
}
/* dinner is the same food as lunch (comment of 20/11): one card on the menu page, one line in the texts */
function sameDinner(meals) { return !!(meals.Lunch && meals.Dinner); }
function dayMenuText(db, dm) {
  var p = [], one = sameDinner(dm.meals) && menuText(db, dm.meals.Lunch, 'Lunch') === menuText(db, dm.meals.Dinner, 'Dinner');
  for (var m in dm.meals) { if (one && m === 'Dinner') continue; p.push((one && m === 'Lunch' ? 'Lunch and dinner' : m) + ': ' + (menuText(db, dm.meals[m], m) || '–')); }
  return p.join(' · ');
}
function qtyLine(db, q, unitOf) {
  var parts = []; for (var id in q) { if (q[id] == null) continue; var it = eatItem(db, id); if (id === 'pcs') parts.push(q[id] + ' pieces'); else if (it) parts.push(it.name + ' ' + fmt(q[id]) + ' ' + unitName(it, unitOf && unitOf[id])); }
  return parts.join(' · ');
}
function perTxt(it, per) { return per == null ? '–' : (it.use === 'kg' ? Math.round(per * 1000) + ' g a portion' : fmt(per) + ' ' + it.use + ' a portion'); }
