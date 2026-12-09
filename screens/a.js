/* ===================== screens ===================== */
/* The screens are made of the pieces of the CYP design system (ds/bundle.css): Button, StatusTag, SyncBanner, Field, Choice, ListRow, Card. */
function btn(label, at, kind, icon) { return '<button class="cyp-btn' + (kind ? ' cyp-btn--' + kind.split(' ').join(' cyp-btn--') : '') + '"' + (at ? ' ' + at : '') + '>' + (icon ? ic(icon) : '') + label + '</button>'; }
function backBtn(to, label) { return '<button class="cyp-btn start bk" data-a="go" data-to="' + to + '">' + ic('back') + label + '</button>'; }
/* a state in one or two words: ok with a check, warn with a triangle, danger with a cross, or plain */
var TAGIC = { ok: 'check', warn: 'alert', danger: 'x' };
function tag(tone, text) { return '<span class="cyp-tag' + (tone ? ' cyp-tag--' + tone : '') + '">' + (tone ? ic(TAGIC[tone]) : '') + text + '</span>'; }
var BANIC = { ok: 'okc', warn: 'alert', danger: 'alert' };
function banner(tone, html, role, end) { return '<div class="cyp-banner' + (tone ? ' cyp-banner--' + tone : '') + '" role="' + (role || 'status') + '">' + ic(BANIC[tone] || 'info') + '<span>' + html + '</span>' + (end || '') + '</div>'; }
/* beta 1.40 (overview) and 1.41 (every page, the rule of CYP EDU 1.15: a page starts with the line the person works on; the rest is one
   tap away): a part closed under its title; a line in the title says what is inside. page: open until the person leaves the page;
   otherwise (the overview) what is open is kept on this phone */
var OVOPEN = KV.get('ovopen', {});
function fold(k, t, note, body, page) {
  /* beta 1.43 (Mauro, 2/12: "the dropdowns are already open by default"): every part opens closed, on a phone and on a computer, and stays open
     only while the person is on the page */
  var open = !!(S.fo || {})[k]; page = true;
  return '<section class="ovfold' + (open ? ' is-open' : '') + '" data-fold="' + k + '"><h2 class="heading-3 ovfold__h"><button type="button" class="ovfold__b" data-a="ovFold" data-k="' + k + '"' + (page ? ' data-p="1"' : '') + ' aria-expanded="' + open + '"' + (open ? ' aria-controls="fold-' + k + '"' : '') + '>' +
    '<span class="ovfold__t">' + t + '</span>' + (note ? '<span class="ovfold__n">' + note + '</span>' : '') + '<svg class="cyp-icon ovfold__ic" viewBox="0 0 24 24" aria-hidden="true">' + IC.next + '</svg></button></h2>' +
    (open ? '<div class="ovfold__body" id="fold-' + k + '">' + body + '</div>' : '') + '</section>';
}
/* the explanations of a form, closed under "How to fill this page": the first line of the page is the first number to write */
function helpFold(html, t) { return !html ? '' : (WIDE.matches ? html : fold('help', ic('info') + (t || 'How to fill this page'), '', html, true)); }
/* on a phone a part closed under its title; on a computer (900 px and more) the title and the part, as before */
function phoneFold(k, t, note, body) { return fold(k, t, note, body, true); }
function title(t) { return '<h1 class="heading-2">' + t + '</h1>'; }
function h2(t) { return '<h2 class="heading-3">' + t + '</h2>'; }
function h3(t) { return '<h3 class="heading-3">' + t + '</h3>'; }
function card(inner, at) { return '<div class="cyp-card cyp-card--stack"' + (at ? ' ' + at : '') + '>' + inner + '</div>'; }
function field(label, id, input, help) { return '<div class="cyp-field"><label for="' + id + '">' + label + '</label>' + input + (help ? '<span class="cyp-field__help">' + help + '</span>' : '') + '</div>'; }
function small(t) { return '<p class="small muted">' + t + '</p>'; }
/* one record of a list: disc, title, one line of detail, then a tag under the text and one labelled button at the end */
function row(icon, head, detail, end, under, cls) {
  return '<div class="cyp-row' + (cls ? ' ' + cls : '') + '">' + (icon ? '<span class="cyp-disc cyp-disc--sm cyp-c-blue">' + ic(icon) + '</span>' : '') +
    '<div class="cyp-row__text"><b>' + head + '</b>' + (detail ? '<span>' + detail + '</span>' : '') + (under ? '<div class="cyp-row__tags">' + under + '</div>' : '') + '</div>' + (end || '') + '</div>';
}
/* a row that opens a record: the whole row is the tap target, from edge to edge, and ends with chevron-right (ListRow). No Open button */
function goIc() { return '<svg class="cyp-icon cyp-go" viewBox="0 0 24 24" aria-hidden="true">' + IC.next + '</svg>'; }
function linkRow(icon, head, detail, at, under, cls) {
  return '<a href="#" class="cyp-row cyp-row--link' + (cls ? ' ' + cls : '') + '" ' + at + '>' + (icon ? '<span class="cyp-disc cyp-disc--sm cyp-c-blue">' + ic(icon) + '</span>' : '') +
    '<span class="cyp-row__text"><b>' + head + '</b>' + (detail ? '<span>' + detail + '</span>' : '') + (under ? '<span class="cyp-row__tags">' + under + '</span>' : '') + '</span>' + goIc() + '</a>';
}
/* the places this kitchen also cooks for on a day, from the plan of the week: "Chinika and Ukubalula" */
function othersOf(db, c, d) { var day = eatPlanDay(db, c, d), o = day && day.o ? day.o : {}, out = []; for (var k in o) if (o[k] > 0) out.push({ name: k, n: o[k] }); return out; }
function othersWords(db, c, d) { return listWords(othersOf(db, c, d).map(function (x) { return esc(x.name); })); }
/* the plates of a meal nobody counts: the number of the plan of the week, or the fixed number */
/* the kitchen staff who ate on a day (beta 1.6): a number or null */
function staffOf(db, c, d) { var e = eatGet(db, 'staff', c, d, ''); return e ? e.data.n : null; }
/* who ate the food taken out on a day, in words: counted, from the plan, cooked for other places, kitchen staff */
function ateWords(db, c, d, u) {
  var fx = 0, parts = [], cm = eatCentre(db, c), ms = cm ? cm.meals : [];
  ms.forEach(function (m) { if (eatFixed(db, c, m) != null) { var pf = planOrFixed(db, c, d, m); if (pf[0]) { fx += pf[0]; parts.push(pf[0] + ' ' + (m === 'Dinner' ? 'dinner (sapa)' : m.toLowerCase()) + (pf[2] ? ' written on the day' : (pf[1] ? ' in the menu of the week' : ''))); } } });
  if (u.plates - fx > 0) parts.unshift((u.plates - fx) + ' counted');
  if (u.cooked) parts.push(u.cooked + ' for ' + othersWords(db, c, d));
  if (u.staff) parts.push(u.staff + ' kitchen staff');
  if (u.given) parts.push(u.given + ' given away');
  return parts.join(' + ');
}
/* the leftovers of one food in words: in the unit of use, and in portions of the plan of the day; chicken in pieces */
function leftWords(db, c, d, it, use, pieces) {
  if (it.id === 'chk' && pieces != null) return fmt(pieces) + ' pieces';
  if (use == null) return '';
  var ps = eatPortionSize(db, c, d, it.id), pz = ps ? Math.round(use / ps) : null;
  return fmt(use) + ' ' + esc(it.use) + (pz != null && it.id !== 'chk' ? ' = ' + plural(pz, 'portion', 'portions') : '');
}
/* [the number, from the menu of the week, written on the day] */
function planOrFixed(db, c, d, m) { var r = eatFixedDay(db, c, d, m); return r ? [r.n, r.from === 'plan', r.from === 'day'] : [null, false, false]; }
function list(rows) { return '<div class="cyp-rows">' + rows + '</div>'; }
/* one answer out of two or three, all on the screen (Choice). many: several answers can be on. No span inside a label: the stylesheet draws every span as an option */
var CHN = 0;
function choice(legend, opts, o) {
  o = o || {}; var nm = o.name || ('ch' + (CHN++));
  return '<fieldset class="cyp-choice' + (o.cols === 2 ? ' cyp-choice--two' : '') + (o.quiet ? ' cyp-choice--quiet' : '') + '"' + (legend ? '' : ' aria-label="' + esc(o.aria || '') + '"') + '>' + (legend ? '<legend>' + legend + '</legend>' : '') +
    '<div class="cyp-choice__row">' + opts.map(function (x) {
      return '<label><input type="' + (o.many ? 'checkbox' : 'radio') + '" name="' + nm + '" ' + x.at + (x.on ? ' checked' : '') + (x.dis ? ' disabled' : '') + '><span>' + x.l + '</span></label>';
    }).join('') + '</div></fieldset>';
}
/* four options or more: a select inside a Field */
function selectField(label, id, opts, cur, act, help) {
  return field(label, id, '<select id="' + id + '" class="cyp-input" data-a-change="' + act + '">' + opts.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(cur == null ? '' : cur) ? ' selected' : '') + (x[2] ? ' disabled' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select>', help);
}
/* one step back or forward in time (Pager): Before, the period written in full, After */
function pager(now, act, before, after, last) {
  return '<div class="cyp-pager"><button class="cyp-btn" data-a="' + act + '" data-d="' + before + '">' + ic('back') + 'Before</button><span class="cyp-pager__now">' + now + '</span><button class="cyp-btn" data-a="' + act + '" data-d="' + after + '"' + (last ? ' disabled' : '') + '>After' + ic('next') + '</button></div>';
}
function dmy(s) { return s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4); }
/* the window over a screen for one task (Sheet): title and Close at the top, the fields, one primary button at the bottom. Close never saves */
function sheet(id, name, body, foot) {
  return '<div class="cyp-sheet-layer" role="dialog" aria-modal="true" aria-labelledby="' + id + '"><div class="cyp-sheet"><div class="cyp-sheet__head"><h2 id="' + id + '" class="heading-2">' + name + '</h2>' + btn('Close', 'data-a="modalClose"', '', 'x') + '</div>' +
    '<div class="cyp-sheet__body">' + body + '</div>' + (foot ? '<div class="cyp-sheet__foot">' + foot + '</div>' : '') + '</div></div>';
}
/* a list of figures (DataTable). A wide table scrolls inside its own box, the page never does */
/* o.go: for each row the attributes that open its record (the whole row opens, with chevron-right in a last narrow column); o.dense: smaller cells, for a wide table on a computer */
function table(head, rows, foot, o) {
  o = o || {}; var go = o.go;
  function tr(r, tg, at, last) { return '<tr' + (at ? ' class="cyp-tr--link" tabindex="0" ' + at : '') + '>' + r.map(function (x, i) { var n = head[i] && head[i][1]; return '<' + tg + (n ? ' class="num"' : '') + '>' + x + '</' + tg + '>'; }).join('') + (go ? last : '') + '</tr>'; }
  var named = head.some(function (h) { return h[0]; });
  return '<div class="cyp-scroll"><table class="cyp-table' + (o.dense ? ' cyp-table--dense' : '') + '">' + (named ? '<thead>' + tr(head.map(function (h) { return h[0]; }), 'th', '', '<th class="cyp-table__go"></th>') + '</thead>' : '') + '<tbody>' + rows.map(function (r, i) { return tr(r, 'td', go && go[i], go && go[i] ? '<td class="cyp-table__go">' + goIc() + '</td>' : '<td></td>'); }).join('') + '</tbody>' + (foot ? '<tfoot>' + tr(foot, 'td', '', '<td></td>') + '</tfoot>' : '') + '</table></div>';
}
/* the numbers of the tiles count up when a screen or a subject is new */
function calm() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
function countUp(root) {
  if (calm() || !window.requestAnimationFrame) return;
  [].forEach.call(root.querySelectorAll('[data-count]'), function (el) {
    var to = Number(el.getAttribute('data-count')), t0 = 0; if (!to) return;
    function step(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / 600), e = 1 - Math.pow(1 - k, 3); el.textContent = nf(to * e); if (k < 1 && el.isConnected) requestAnimationFrame(step); else el.textContent = nf(to); }
    el.textContent = '0'; requestAnimationFrame(step);
  });
}
function nf(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

/* The names of the places as the design system writes them. The database keeps its own spelling (Nkwazi): the screens and the exports show these. */
var PLACE_NAME = { 'Nkwazi': 'Nkwazi Centre', 'Luigi Centre': 'Luigi', 'Minsundu Centre': 'Minsundu' };
function shown(name) { return PLACE_NAME[name] || name; }
/* The fixed order and colours of the places (ColourKey): Luigi, Minsundu, Nkwazi Centre, then the others.
   Mary Christine and Ukubalula are two places since beta 1.3 (Mauro, 24/11): Ukubalula has no canteen, its meals are cooked at Minsundu. The plates of Holy Family are counted at Luigi and stay in its colour. */
var PLACE_ORDER = ['LUI', 'MIN', 'NKW', 'MCU', 'UKU'], PLACE_CLASS = { LUI: 'cyp-c-luigi', MIN: 'cyp-c-minsundu', NKW: 'cyp-c-nkwazi', MCU: 'cyp-c-mary-christine', UKU: 'cyp-c-ukubalula' };
function placeSort(a) { return a.map(function (c, i) { var k = PLACE_ORDER.indexOf(c.id); return [k < 0 ? 100 + i : k, c]; }).sort(function (x, y) { return x[0] - y[0]; }).map(function (x) { return x[1]; }); }
function canteens(db) { return placeSort(eatCanteens(db)); }
function places(db) { return placeSort(eatPlaces(db)); }
function placeClass(id) { return PLACE_CLASS[id] || 'cyp-c-other'; }

/* the pages go at the bottom on a phone and in a second row of the bar on a computer */
var WIDE = window.matchMedia ? window.matchMedia('(min-width: 900px)') : { matches: false }; /* screen-computer of the design system */
/* what waits on this phone, in words: "2 changes and 1 photo" */
function waitWords() { var n = S.queue.length, ph = (typeof OUT !== 'undefined' && OUT.list) ? OUT.list.length : 0; return [n ? plural(n, 'change', 'changes') : '', ph ? plural(ph, 'photo', 'photos') : ''].filter(Boolean).join(' and '); }
/* the changes waiting for an access whose PIN changed: they go when that access signs in again here */
function stuckWords() {
  var st = KV.get('qstuck', {}), by = {}; S.queue.forEach(function (o) { if (o.qcred && st[(o.qdb || '') + '|' + o.mode + '|' + o.qcred]) by[o.mode] = (by[o.mode] || 0) + 1; });
  return Object.keys(by).map(function (m) { return plural(by[m], 'change', 'changes') + ' of ' + ({ entry: 'Enter data', delivery: 'Deliveries', admin: 'Overview' }[m] || m); }).join(', ');
}
/* the changes and the photos still on this phone, of every access */
function waitingCount() { return S.queue.length + ((typeof OUT !== 'undefined' && OUT.list) ? OUT.list.length : 0); }
function hasNav() { return !!(S.sess && NAV[S.scr]); }
/* The app bar: wordmark, where the person is, and the state of the data with its word. Nothing else: Comment, Change and Sign out are under More.
   Without internet the banner stays under the bar. The first screens have no bar. */
function whereText() { var m = S.sess.mode; return m === 'admin' ? 'Overview' : (m === 'delivery' ? 'Deliveries' : (S.sess.centre ? centreName(S.sess.centre) + ', ' + (S.meal || countMeals()[0] || 'Lunch').toLowerCase() : 'Enter data')); }
function topBar() {
  if (!S.sess) return '';
  /* beta 1.37: the photos waiting count too; a slow connection and an answer of the database that is not yes are said */
  var wait = waitingCount(), st = !S.online ? ['wifioff', 'Offline'] : (S.syncErr && wait ? ['alert', 'Not sent'] : (wait ? ['sync', S.slowNet ? 'Slow' : 'Sending'] : ['okc', 'Saved']));
  return '<header class="hdr"><div class="cyp-appbar cyp-appbar--fixed">' +
    /* beta 1.29 (Mauro, 1/12: "quando premi sul logo in alto a sinistra devo ritornare in home"): the wordmark opens the first page of the access */
    '<button class="eat-home" data-a="home" aria-label="CYP EAT: back to the first page"><span class="cyp-appbar__plate"><img src="' + LOGO + '" alt="" width="133" height="28"></span></button><span class="cyp-appbar__where">' + esc(whereText()) + '</span>' +
    /* Comment: the only button of the bar, before the sync state, one tap from any page (AppBar, 24/11). More > Comment does the same */
    '<button class="cyp-appbar__action" data-a="comment" aria-label="Comment">' + ic('msg') + '</button>' +
    /* beta 1.7 (comment of 26/11 from the overview): back to the page with the three accesses, top right; the More page is gone */
    '<button class="cyp-appbar__action" data-a="switchAsk" aria-label="Change access: back to the first page">' + ic('logout') + '</button>' +
    (S.cfg ? '<span class="cyp-appbar__sync" role="status">' + ic(st[0]) + '<span class="synct">' + st[1] + '</span></span>' : '') + '</div>' + (WIDE.matches && hasNav() ? navBar(true) : '') + '' +
    (S.cfg && !S.online ? banner('warn', 'No internet. Saved on this ' + deviceWord() + '. It will send by itself.' + (wait ? ' ' + wait + ' to send.' : '')) : '') +
    (S.cfg && S.online && S.syncErr && wait ? banner('danger', wait + ' not sent: the database answered "' + esc(S.syncErr) + '". It tries again by itself. If it stays, tell the office.') : '') + '</header>';
}
function centreName(id) { var c = eatCentre(view(), id); return c ? shown(c.name) : id; }
function centreMeals() { var c = eatCentre(view(), S.sess.centre); return c ? c.meals : ['Lunch']; }
/* the meals someone counts: without the meals that always have the same number of plates (dinner at Minsundu) */
function countMeals() { var ms = centreMeals().filter(function (m) { return eatFixed(view(), S.sess.centre, m) == null; }); return ms.length ? ms : centreMeals().slice(0, 1); }
function fixedMeals() { return centreMeals().filter(function (m) { return countMeals().indexOf(m) < 0; }); }
/* the main pages, then More: the tools that are not a page (Comment, Change, Sign out) */
function navItems() {
  var m = S.sess.mode;
  /* beta 1.45: the office correcting a day has the pages of who counts, and Overview to go back */
  if (m === 'admin' && S.oe) return [['people', 'Portions', 'people'], ['today', 'Daily', 'food'], ['ovday', 'Overview', 'chart']];
  return (m === 'admin' ? [['home', 'Home', 'home'], ['overview', 'Overview', 'chart'], ['settings', 'Settings', 'gear']] : (m === 'delivery' ? [] : [['people', 'Portions', 'people'], ['today', 'Daily', 'food'], ['week', 'Weekly', 'week']]));
}
function navOn() { var s = S.scr, m = S.sess.mode; if (m === 'admin' && S.oe) return NAV[s] === 'people' || NAV[s] === 'today' ? NAV[s] : 'ovday'; if (m === 'admin') return s === 'settings' || s === 'setsec' ? 'settings' : (s === 'home' ? 'home' : 'overview'); if (m === 'delivery') return s === 'snap' ? 'snap' : 'deliver'; return NAV[s]; }
function navBar(wide) {
  if (!navItems().length) return '';
  var on = navOn(), links = navItems().map(function (x) { return '<a href="#" class="navi' + (wide ? ' label-caps' : '') + '" data-a="go" data-to="' + x[0] + '"' + (x[0] === on ? ' aria-current="page"' : '') + '>' + (wide ? '' : ic(x[2])) + x[1] + '</a>'; }).join('');
  return wide ? '<nav class="cyp-nav" aria-label="Main">' + links + '</nav>' : '<nav class="cyp-tabbar cyp-tabbar--fixed" aria-label="Main">' + links + '</nav>';
}
/* what went wrong or is missing (danger), and what was saved (ok) */
function noticeHtml() {
  return (S.oe && S.sess && S.sess.mode === 'admin' && S.scr !== 'ovday' ? banner('', 'Office: you are correcting ' + esc(shown((eatCentre(view(), S.oe.c) || {}).name || '')) + ', ' + esc(dayName(S.oe.d)) + '.', 'status', btn('Back to the overview', 'data-a="go" data-to="ovday"')) : '') + (S.notice ? banner('danger', esc(S.notice), 'alert', btn('Close', 'data-a="hideNotice"')) : '') + (S.good ? banner('ok', esc(S.good)) : '');
}
function render() {
  var app = document.getElementById('app'), h = '';
  var scr = S.scr;
  var gate = needDay(); if (gate) scr = 'daypick';
  var fn = gate ? dayPickScreen : (SCREENS[scr] || SCREENS.signin);
  CHN = 0;
  var body = fn();
  /* a new screen comes in with a short movement; the same screen redrawn (a sync, a tap) does not move */
  var fresh = S.shown !== scr;
  var tabs = hasNav() && !WIDE.matches;
  /* forms and lists are narrow on a computer, the overview is wide; the first screens are centred and end with the thin chitenge strip */
  h = topBar() + '<main class="cyp-content' + (S.sess && S.sess.mode === 'admin' && (NAV[scr] === 'overview' || scr === 'home') ? ' cyp-content--wide' : '') + (S.sess ? '' : ' cyp-signin') + (fresh ? ' cyp-enter' : '') + '">' + noticeHtml() + body + '</main>';
  if (tabs) h += navBar(false);
  if (!S.sess) h += '<div class="cyp-chitenge"></div>';
  var y = window.scrollY, same = S.shown === scr;
  app.className = tabs ? 'cyp-has-tabbar' : '';
  app.innerHTML = h;
  /* a place too long for the bar is cut short there (AppBar): the first line of the page carries it in full */
  var w = app.querySelector('.cyp-appbar__where');
  if (w && w.textContent && w.scrollWidth > w.clientWidth + 1) app.querySelector('main').insertAdjacentHTML('afterbegin', '<p class="heading-3 place">' + w.innerHTML + '</p>');
  /* a new screen starts at the top; the same screen stays where the person is */
  if (S.backY != null) window.scrollTo(0, S.backY); else if (S.keepScroll || same) window.scrollTo(0, y); else window.scrollTo(0, 0);
  /* beta 1.33: a new red message is at the top of the page; after Save at the bottom it was out of sight and the press seemed lost */
  if (S.notice && S.notice !== S.noticeSeen) { var nb = app.querySelector('main .cyp-banner--danger'); if (nb && nb.getBoundingClientRect().top < 64) window.scrollTo(0, 0); else if (nb && nb.getBoundingClientRect().bottom > window.innerHeight) window.scrollTo(0, 0); }
  S.noticeSeen = S.notice;
  S.backY = null;
  /* numbers count once, when their page or chapter comes in */
  if (fresh || S.anim) countUp(app); S.anim = '';
  S.keepScroll = false; S.shown = scr; S.waiting = false;
  if (S.sess && !app.querySelector('main .bk, main [data-a="ovBack"]') && backTarget()) app.querySelector('main').insertAdjacentHTML('afterbegin', '<button class="cyp-btn start bk" data-a="histBack">' + ic('back') + 'Back</button>');
  /* beta 1.41: Back and the place on one line, so the work of the page starts higher */
  var mn = app.querySelector('main'), pl = mn && mn.querySelector(':scope > p.place'), bk = mn && mn.querySelector(':scope > .bk');
  if (pl && bk && (pl.nextElementSibling === bk || bk.nextElementSibling === pl)) { var ph = document.createElement('div'); ph.className = 'pagehead'; mn.insertBefore(ph, pl.nextElementSibling === bk ? pl : bk); ph.appendChild(bk); ph.appendChild(pl); }
  if (!S.modal) { var af = app.querySelector('[data-focus]'); if (af) { try { af.focus({ preventScroll: true }); } catch (e) {} } }
}
/* new data from the database: do not redraw under someone who is typing */
function bgRender() {
  var ae = document.activeElement;
  /* beta 1.40 (Mauro, 2/12: "ogni tanto non mi prendeva il tocco" on the counting circle): a redraw while a finger is on the screen
     replaced the button under it, and the touch was lost (10 of 10 in the test). It waits until the finger is up */
  if ((S.modal && !cmDock()) || S.pressing || (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA'))) { S.waiting = true; return; }
  /* beta 1.51: a redraw from behind (the photos, the data) keeps the focus on the same button (a part just opened, a canteen) */
  var sel = ae && ae.getAttribute && ae.getAttribute('data-a') ? '[data-a="' + ae.getAttribute('data-a') + '"]' + ['data-k', 'data-id', 'data-to', 'data-w'].map(function (k) { var v = ae.getAttribute(k); return v == null ? '' : '[' + k + '="' + String(v).replace(/"/g, '') + '"]'; }).join('') : '';
  render();
  if (sel) { var el = document.querySelector(sel); if (el && document.activeElement !== el) try { el.focus({ preventScroll: true }); } catch (e) {} }
}
/* the comment and PIN windows live outside the page, so the page under them never moves */
function drawModal() {
  var box = document.getElementById('modal'), had = box.innerHTML !== '';
  box.innerHTML = S.modal ? S.modal() : '';
  var dock = typeof cmDock === 'function' && cmDock();
  document.body.style.overflow = S.modal && !dock ? 'hidden' : '';
  document.body.classList.toggle('has-cmdock', !!dock);
  if (S.modal && !had) { var af = box.querySelector('[data-focus]'); if (af) { try { af.focus({ preventScroll: true }); } catch (e) {} } }
}
function openModal(fn) { S.modal = fn; drawModal(); }
/* the part of the screen that is really visible (the keyboard takes the rest): the window fits inside it */
function vvSet() { var v = window.visualViewport; if (!v) return; document.documentElement.style.setProperty('--vvh', Math.round(v.height) + 'px'); document.documentElement.style.setProperty('--vvt', Math.round(v.offsetTop) + 'px'); }
if (window.visualViewport) { window.visualViewport.addEventListener('resize', vvSet); window.visualViewport.addEventListener('scroll', vvSet); vvSet(); }
function closeModal() { S.modal = null; drawModal(); if (S.waiting) render(); }
var NAV = { plan: 'week', today: 'today', people: 'people', menu: 'today', before: 'today', after: 'today', week: 'week', startweek: 'week', endweek: 'week', deliveries: 'week', note: 'week', home: 'home', overview: 'overview', ovcentre: 'overview', ovday: 'overview', settings: 'settings', setsec: 'settings', deliver: 'deliver', snap: 'snap', more: 'more' };
/* More remembers the page the person came from and what was written on it: a comment is about that page, and Back returns to it with nothing lost */
/* beta 1.33: the steps given to the Back of the phone. A page of the bar (and the two choices of Deliveries) is the top: the phone keeps no
   step there, so its Back closes the app, except with Enter data, where one step goes back to the choice of the day. Before, every page
   opened from the bar left a step, and the phone needed one press for nothing for each */
function isTop(scr) { return !!S.sess && (navItems().some(function (x) { return x[0] === scr; }) || (S.sess.mode === 'delivery' && scr === 'snap')); }
function topHistory() {
  S.hist = []; var t = S.sess.mode === 'entry' ? 1 : 0, d = S.depth || 0;
  try { if (d > t) { S.popSkip = true; history.go(t - d); } else if (d < t) history.pushState({ eat: 1 }, ''); S.depth = t; } catch (e) { S.popSkip = false; }
}
/* beta 1.30: the place on the page is kept when another page opens over it, and found again with Back */
function go(scr, back) { S.scrollAt = S.scrollAt || {}; if (S.scr) S.scrollAt[S.scr] = window.scrollY; S.backY = back && S.scrollAt[scr] != null ? S.scrollAt[scr] : null; if (S.sess && S.scr && S.scr !== scr) { if (isTop(scr)) topHistory(); else if (!back) { S.hist = (S.hist || []).concat([S.scr]).slice(-20); try { history.pushState({ eat: 1 }, ''); S.depth = (S.depth || 0) + 1; } catch (e) {} } }
  peopleFlush(); if (S.scr === 'after' && scr !== 'after' && typeof saveDayNote === 'function') saveDayNote(); if (scr === 'settings') S.setSec = ''; if (scr === 'more' && S.scr !== 'more') { S.from = S.scr; S.keepF = S.f; } if (S.oe && (scr === 'ovday' || scr === 'home' || scr === 'overview' || scr === 'ovcentre' || scr === 'settings')) { S.sess.centre = S.oe.back; S.ovC = S.oe.c; S.ovD = S.oe.d; S.oe = null; } S.scr = scr; S.f = {}; S.fo = {}; S.msg = ''; S.notice = ''; S.good = ''; enter(scr); render(); }

function backFromMore(msg) {
  var to = S.from && SCREENS[S.from] ? S.from : (S.sess.mode === 'admin' ? 'home' : (S.sess.mode === 'delivery' ? 'deliver' : 'today'));
  S.scr = to; S.msg = ''; S.notice = ''; S.good = msg || '';
  if (to === 'people' || !S.keepF) enter(to); else S.f = S.keepF;
  S.keepF = null; render();
}

/* ---------- first steps ---------- */
/* ---------- putting the app on the phone or computer ---------- */
function isInstalled() { return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true || KV.get('installed', false); }
function installKind() {
  var ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  if (/Firefox/.test(ua)) return 'firefox';
  if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua)) return 'safari';
  return 'chromium';
}
function deviceWord() { var k = installKind(); return k === 'ios' || k === 'android' ? 'phone' : 'computer'; }
function installHow() {
  var k = installKind();
  if (k === 'ios') return 'In Safari: tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>.';
  if (k === 'android' && /Firefox/.test(navigator.userAgent || '')) return 'In Firefox: tap the three dots, then <strong>Add app to Home screen</strong> (or <strong>Install</strong>). Nothing on the home screen after that? In the phone <strong>Settings</strong>, open <strong>Apps</strong>, then Firefox, and allow <strong>Home screen shortcuts</strong>.';
  if (k === 'android') return 'In Chrome: tap the three dots at the top, then <strong>Install and create shortcut</strong> (on older phones: <strong>Install app</strong> or <strong>Add to Home screen</strong>). Not in the menu? Tap <strong>Share…</strong> and look for <strong>Add to Home screen</strong>. Nothing on the home screen after that? In the phone <strong>Settings</strong>, open <strong>Apps</strong>, then Chrome, and allow <strong>Home screen shortcuts</strong>.';
  if (k === 'firefox') return 'Firefox cannot install it. Open this page in Chrome or Edge.';
  if (k === 'safari') return 'In Safari: <strong>File</strong>, then <strong>Add to Dock</strong>.';
  return 'In Chrome or Edge: click the install icon at the right of the address bar, then <strong>Install</strong>.';
}
