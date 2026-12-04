/* one quantity, as a Stepper of the design system: the number can be typed (also 0.5 or 1/2, so the box takes text), minus and plus correct it. id, label, unit, value, not counted */
function qRow(key, label, unit, val, nc, step, tog) {
  var dis = nc ? ' disabled' : '';
  return '<div class="cyp-field qrow"><label for="q_' + key + '">' + esc(label) + ' (' + esc(unit) + ')</label>' +
    '<div class="cyp-stepper"><button class="cyp-btn" data-a="step" data-k="' + key + '" data-s="-' + step + '" aria-label="Less"' + dis + '>' + ic('minus') + '</button>' +
    '<input id="q_' + key + '" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="' + (nc || val == null ? '' : esc(String(val))) + '" data-q="' + key + '"' + dis + '>' +
    '<button class="cyp-btn cyp-btn--primary" data-a="step" data-k="' + key + '" data-s="' + step + '" aria-label="More"' + dis + '>' + ic('plus') + '</button></div>' +
    (key === 'pcs' || key.indexOf('fx_') === 0 || key === 'pr' || key === 'gv' || key === 'pc' || key.indexOf('pp_') === 0 || key.indexOf('pf_') === 0 || key === 'x_chk' || nc || (S.f.u && S.f.u[key] === 'portion') || (S.f.cu && S.f.cu[key] === 'pieces') ? '' : '<div class="four">' + [[0, '0'], [0.25, '¼'], [0.5, '½'], [0.75, '¾']].map(function (x) { return btn(x[0] ? '+' + x[1] : '.0', 'data-a="frac" data-k="' + key + '" data-v="' + x[0] + '" aria-label="' + (x[0] ? 'And ' + x[1] : 'Whole number') + '"'); }).join('') + '</div>') +
    (nc === undefined ? '' : choice('', [{ l: 'Not counted', on: !!nc, at: 'data-a="nc" data-k="' + key + '"' }], { many: true, quiet: true, aria: label + ': not counted' })) + (tog || '') + '</div>';
}
/* halves and quarters for what is weighed or comes in bags and trays; whole numbers for chickens, eggs, loaves */
function stepOf(unit) { return unit === 'kg' || unit === 'bags' || unit === 'trays' || unit === 'buckets' ? 0.25 : 1; }
/* the kg in one bucket at a centre: from the last quantities of the day that wrote it */
function lastBucketKg(db, c, id) { var last = null; db.entries.forEach(function (e) { if (e.del || e.type !== 'dbefore' || e.centre !== c || !e.data.ak || !e.data.ak[id]) return; if (!last || e.date > last.date) last = e; }); return last ? last.data.ak[id] : null; }
function unitName(it, u) { return u === 'unit' ? it.unit : (u === 'alt' && EAT_ALT[it.id] ? EAT_ALT[it.id].unit : it.use); }
function rowUnit(it, u) { return u === 'portion' ? 'portion' : (u === 'alt' && EAT_ALT[it.id] ? 'alt' : (it.unit !== it.use && u === 'unit' ? 'unit' : 'use')); }
/* a quantity in the unit of the row: portions become the unit of the item with the size of one portion */
function convRow(it, q, u, size) { if (u !== 'portion') return eatConv(it, q, u); if (!(size > 0)) return { use: null, unit: null }; var use = Math.round(q * size * 1000) / 1000; return { use: use, unit: it.unit === it.use ? use : (it.per > 0 ? Math.round(use / it.per * 1000) / 1000 : null) }; }
/* leftovers: in portions when the size of a portion is known, else in kg, bags or trays */
function afterTog(it, u, size) {
  var cur = rowUnit(it, u), opts = (size > 0 ? ['portion'] : []).concat(it.unit === it.use ? ['use'] : ['unit', 'use']);
  return (size > 0 && cur === 'portion' ? '<p class="small muted">1 portion = ' + fmt(size) + ' ' + esc(it.use) + (it.id === 'chk' ? ' (a chicken is cut in 10)' : '') + '</p>' : '') +
    (size > 0 ? '' : '<p class="small muted">To write it in portions: its quantity in the menu of the week, or the size of a portion in Overview, Settings, Food and units.</p>') +
    (opts.length > 1 ? choice('', opts.map(function (x) { return { l: x === 'portion' ? 'In portions' : 'In ' + esc(x === 'unit' ? it.unit : it.use), on: x === cur, at: 'data-a="unit" data-k="' + it.id + '" data-v="' + x + '"' }; }), { name: 'au_' + it.id }) : '');
}
