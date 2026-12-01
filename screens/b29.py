# beta 1.22 (Mauro, comment of 1/12 on the note form: "How long should this delivery last? Non si capisce. Togli per adesso"):
# the question how long a delivery should last is gone from the form, from the check at Save and from the lists. The days already
# saved stay in the database and still show where they were written. Run after b28.
def b29(s):
    def rep(a, b, n=1):
        nonlocal s
        assert s.count(a) == n, (s.count(a), a[:90]); s = s.replace(a, b)
    rep("""    (dl ? '' : card(selectField('How long should it last?', 'ndays', [['', 'Not written']].concat([1, 2, 3, 4, 5, 6, 7, 14].map(function (v) { return [v, v === 14 ? '2 weeks' : plural(v, 'day', 'days')]; })), f.days || '', 'daysSel',
      f.days ? 'From ' + dayName(f.date) + ' to ' + dayName(eatAddDays(f.date, f.days - 1)) : 'Days of food, from the date on the note.'))) +
""", "")
    rep("A.daysSel = function (el) { S.f.days = Number(el.value) || null; S.keepScroll = true; render(); };\n", "")
    rep("  if (!dl && !f.days && !f.daysOk) { f.daysOk = true; S.notice = 'How long should this delivery last? Choose the days, or press Save again to leave it empty.'; return render(); }\n", "")
    rep(": 'how long: not written'; }", ": ''; }")
    return s
