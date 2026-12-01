# beta 1.22 (Mauro, comment of 1/12 on the note form: "How long should this delivery last? Non si capisce. Togli per adesso"):
# the question how long a delivery should last is gone from the form, from the check at Save and from the lists. The days already
# saved stay in the database and still show where they were written. Run after b28.
def b29(s):
    def rep(a, b, n=1):
        nonlocal s
        assert s.count(a) == n, (s.count(a), a[:90]); s = s.replace(a, b)
    rep("    (dl ? '' : card(selectField('How long should it last?',", "    (true ? '' : card(selectField('How long should it last?',")
    rep("  if (!dl && !f.days && !f.daysOk) { f.daysOk = true; S.notice = 'How long should this delivery last? Choose the days, or press Save again to leave it empty.'; return render(); }\n", "")
    rep(": 'how long: not written'; }", ": ''; }")
    return s
