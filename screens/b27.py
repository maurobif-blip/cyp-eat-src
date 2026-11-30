# beta 1.17 (Mauro, 30/11: on the office phone of Seferino the Chrome menu has no way to put the app on the home screen). The screen with one
# button gets its own "Put CYP EAT on this phone": it opens the install window of Chrome where Chrome allows it, the steps otherwise.
# Shown until the app runs from the home screen: what the phone remembers ("Not now", "installed") does not hide it. Run after b26.
def b27(s):
    def rep(a, b, n=1):
        nonlocal s
        assert s.count(a) == n, (s.count(a), a[:90]); s = s.replace(a, b)
    # Chrome 150 (July 2026) renamed "Add to Home screen" to "Install and create shortcut" and moved it in the menu
    rep("if (k === 'android') return 'In Chrome: tap the three dots at the top, then <strong>Install app</strong> or <strong>Add to Home screen</strong>.';",
        "if (k === 'android') return 'In Chrome: tap the three dots at the top, then <strong>Install and create shortcut</strong> (on older phones: <strong>Install app</strong> or <strong>Add to Home screen</strong>). Not in the menu? Tap <strong>Share…</strong> and look for <strong>Add to Home screen</strong>.';")
    # the window says "already on this phone" only when the app runs from the home screen
    rep("var auto = S.instAuto, done = isInstalled() && !S.installEvt;", "var auto = S.instAuto, done = isStandalone() && !S.installEvt;")
    rep("    '<div class=\"snap-info\" id=\"snapinfo\">' + outState() + '</div></div>';",
        "    '<div class=\"snap-info\" id=\"snapinfo\">' + outState() + '</div>' +\n    (isStandalone() ? '' : (S.installEvt ? btn('Put CYP EAT on this phone', 'data-a=\"install\"', 'block', 'phone') : btn('Put CYP EAT on this phone', 'data-a=\"installOpen\"', 'block', 'phone'))) + '</div>';")
    return s
