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
        "    var keepGrp = S.f && S.f.grp && (centreGroups().indexOf(S.f.grp) >= 0 || S.f.grp === STAFFG) ? S.f.grp : '';")
    rep("pk: S.f && S.f.pk ? S.f.pk : '' };", "pk: S.f && S.f.pk ? S.f.pk : '', staff: staffNow(c, d) };")
    return s
