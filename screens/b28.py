# beta 1.18 (Mauro, 30/11: "il conteggio dello staff mettiamolo direttamente nei tap, non separato"). The kitchen staff is one more choice of
# who eats on the people screen (STAFFG, in d.js): the big button, +5, +10, Other, Undo and "Type the number" count the staff of the day
# there, saved as the usual staff entry (one a day). The card apart is gone. Run after b27.
def b28(s):
    def rep(a, b, n=1):
        nonlocal s
        assert s.count(a) == n, (s.count(a), a[:90]); s = s.replace(a, b)
    rep("function curCount() { return S.f.grp ? (S.f.g[S.f.grp] || 0) : S.f.n; }\nfunction setCount(v) { if (S.f.grp) S.f.g[S.f.grp] = v; else S.f.n = v; }",
        "function curCount() { return S.f.grp === STAFFG ? (S.f.staff || 0) : S.f.grp ? (S.f.g[S.f.grp] || 0) : S.f.n; }\nfunction setCount(v) { if (S.f.grp === STAFFG) S.f.staff = Math.min(200, v); else if (S.f.grp) S.f.g[S.f.grp] = v; else S.f.n = v; }")
    rep("function peopleChanged(inc) {\n", "function peopleChanged(inc) {\n  if (S.f.grp === STAFFG) { staffChanged(inc); return; }\n")
    rep("function peopleFlush() {\n", "function peopleFlush() {\n  staffFlush();\n")
    rep("    var keepGrp = S.f && S.f.grp && centreGroups().indexOf(S.f.grp) >= 0 ? S.f.grp : '';",
        "    var keepGrp = S.f && S.f.grp && centreGroups().indexOf(S.f.grp) >= 0 ? S.f.grp : '';")   # beta 1.21: the staff choice is gone
    rep("pk: S.f && S.f.pk ? S.f.pk : '' };", "pk: S.f && S.f.pk ? S.f.pk : '', staff: staffNow(c, d) };")
    # ---- the one-button screen for Seferino (Mauro, 30/11: his hands and movements are difficult, and he reads little). Everything can be
    # understood without reading: one huge target, a sound and a long vibration when the picture is kept, the picture itself on the screen
    # with a big green tick, and one symbol for each picture of today (green tick = sent, clock = waiting for internet).
    rep("""SCREENS.snap = function () {
  var just = S.snapOk && Date.now() - S.snapOk < 5000;
  return '<div class="snap">' +
    '<label class="cyp-btn cyp-btn--primary snap-btn" for="cam">' + ic('camera') + '<span>Take a picture of the note</span></label>' +
    (S.snapBusy ? '<p class="snap-st" role="status">Keeping the picture…</p>' : (just ? '<p class="snap-st snap-ok" role="status">' + ic('okc') + 'Picture kept</p>' : '')) +""",
    """SCREENS.snap = function () {
  return '<div class="snap">' +
    '<label class="cyp-btn cyp-btn--primary snap-btn' + (S.snapBusy ? ' is-busy' : '') + '" for="cam" aria-label="Take a picture of the note">' + ic(S.snapBusy ? 'sync' : 'camera') + '<span>' + (S.snapBusy ? 'Wait…' : 'Picture') + '</span></label>' +
    (S.snapBusy ? '<p class="snap-st" role="status">Keeping the picture…</p>' : (S.snapThumb ? '<div class="snap-last" role="status" aria-label="Picture kept"><img src="' + S.snapThumb + '" alt="">' + ic('okc') + '</div>' : '')) +
    snapMarks() +""")
    rep("""    outAdd(url.split(',')[1], function () { S.snapOk = Date.now(); vibrate(); render(); setTimeout(function () { if (S.scr === 'snap') bgRender(); }, 5200); });""",
        """    outAdd(url.split(',')[1], function () { S.snapOk = Date.now(); S.snapThumb = url; okSignal(); render(); });""")
    rep("""A.outLostOk = function () {""", """/* one symbol for each picture of today: a green tick when sent, a clock while it waits for internet (no reading needed) */
function snapMarks() {
  var t = todayStr(), today = OUT.day.d === t ? OUT.day.n : 0, wait = Math.min(OUT.list.length, today), sent = today - wait, h = '';
  if (!today) return '';
  for (var i = 0; i < Math.min(today, 24); i++) h += '<span class="snap-mark ' + (i < sent ? 'is-sent' : 'is-wait') + '">' + ic(i < sent ? 'okc' : 'clock') + '</span>';
  return '<div class="snap-marks" aria-label="' + today + ' pictures today, ' + sent + ' sent">' + h + '</div>';
}
/* a short high sound and a long vibration: the picture is kept */
function okSignal() {
  try { if (navigator.vibrate) navigator.vibrate([90, 70, 90]); } catch (e) {}
  try { var a = S.audio; if (!a) return; if (a.state === 'suspended') a.resume(); var o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = 880; g.gain.setValueAtTime(0.2, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.35); o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + 0.36); } catch (e) {}
}
/* the phone lets a page make a sound only after a touch: the sound is made ready at the first touch */
document.addEventListener('pointerdown', function () { try { if (!S.audio) { var C = window.AudioContext || window.webkitAudioContext; if (C) S.audio = new C(); } else if (S.audio.state === 'suspended') S.audio.resume(); } catch (e) {} }, { passive: true });
A.outLostOk = function () {""")
    # Firefox on Android can put the app on the phone (the old text said it cannot); some phones also block the shortcuts of an app
    rep("""  if (k === 'android') return 'In Chrome:""", """  if (k === 'android' && /Firefox/.test(navigator.userAgent || '')) return 'In Firefox: tap the three dots, then <strong>Add app to Home screen</strong> (or <strong>Install</strong>). Nothing on the home screen after that? In the phone <strong>Settings</strong>, open <strong>Apps</strong>, then Firefox, and allow <strong>Home screen shortcuts</strong>.';
  if (k === 'android') return 'In Chrome:""")
    rep("""Not in the menu? Tap <strong>Share…</strong> and look for <strong>Add to Home screen</strong>.';""",
        """Not in the menu? Tap <strong>Share…</strong> and look for <strong>Add to Home screen</strong>. Nothing on the home screen after that? In the phone <strong>Settings</strong>, open <strong>Apps</strong>, then Chrome, and allow <strong>Home screen shortcuts</strong>.';""")
    # ---- Mauro, 30/11 13:00: the Deliveries access opens straight on the two choices, "take a picture" | "write by hand"; no tabs at the
    # bottom (a wrong tap there took Seferino away). The note written by hand comes back to the two choices when it is saved or left.
    rep("(m === 'delivery' ? [['snap', 'Pictures', 'camera'], ['deliver', 'Notes', 'truck']]", "(m === 'delivery' ? []")
    rep("""function navBar(wide) {
  var on""", """function navBar(wide) {
  if (!navItems().length) return '';
  var on""")
    rep("""    snapMarks() +""", """    btn('Write the note by hand', 'data-a="dvHand"', 'block snap-hand', 'pen') +
    snapMarks() +""")
    rep("return backBtn(dl ? 'deliver' : 'deliveries', L('Delivery notes'))", "return (dl ? backBtn('snap', L('Back')) : backBtn('deliveries', L('Delivery notes')))")
    rep("""    else S.dv = { step: 'saved', nos: [no], unclear: 0 };
    return go('deliver');""", """    else { S.dv = { step: 'start' }; go('snap'); S.good = 'Note ' + no + ' saved.'; okSignal(); return render(); }
    return go('deliver');""")
    # the two choices are the top of the Deliveries access: no automatic Back there
    rep("""  if (navItems().some(function (x) { return x[0] === S.scr; })) return S.sess.mode === 'entry' ? 'day' : '';""",
        """  if (navItems().some(function (x) { return x[0] === S.scr; })) return S.sess.mode === 'entry' ? 'day' : '';
  if (S.sess.mode === 'delivery' && S.scr === 'snap') return '';""")
    # beta 1.19: the photos are sent sharper (1800 px, quality 0.8) for the photo reader
    rep("var k = Math.min(1, 1400 / Math.max(im.width, im.height)), cv = document.createElement('canvas');", "var k = Math.min(1, 1800 / Math.max(im.width, im.height)), cv = document.createElement('canvas');")
    rep("cb(cv.toDataURL('image/jpeg', 0.72));", "cb(cv.toDataURL('image/jpeg', 0.8));")
    return s
