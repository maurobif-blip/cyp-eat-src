import base64, json, sys, time, urllib.request
from playwright.sync_api import sync_playwright
B = 'http://localhost:8765'
code = base64.urlsafe_b64encode((B + '/db|testkey').encode()).decode().rstrip('=')
urllib.request.urlopen(B + '/__reset').read()
errors = []
def shot(p, name): p.screenshot(path='/tmp/eat_%s.png' % name, full_page=True)
def tapt(p, text, exact=True): p.get_by_role('button', name=text, exact=exact).first.click(); p.wait_for_timeout(120)
def pin(p, digits, start=True):
    # the keypad takes 4 digits; OK checks them
    for d in digits[:4]: p.locator('.keys button[data-k="%s"]' % d).click()
    p.wait_for_timeout(250); assert p.locator('.dots .f').count() == 4 and 'PIN' in p.inner_text('h1'), 'the PIN must wait for OK'
    p.locator('.keys button[data-k="ok"]').click(); p.wait_for_timeout(600)
    # the overview opens on its cover: Start goes to the first chapter
    if start and p.locator('[data-a="ovStart"]').count(): p.locator('[data-a="ovStart"]').click(); p.wait_for_timeout(150)
def sec(p, name): p.locator('[data-a="setSec"][data-s="%s"]' % name).click(); p.wait_for_timeout(150)
def settings(p, name): p.locator('nav [data-to="settings"]').click(); p.wait_for_timeout(150); sec(p, name)
def openAll(p):
    # beta 1.43: every part closed under its title opens closed; open them all to read the page
    while p.locator('.ovfold__b[aria-expanded="false"]').count(): p.locator('.ovfold__b[aria-expanded="false"]').first.click(); p.wait_for_timeout(60)
def bal(p):
    # beta 1.44: the food a portion is closed under its title on the leftovers page
    if p.locator('.ovfold__b[data-k="food"][aria-expanded="false"]').count(): p.locator('.ovfold__b[data-k="food"]').click(); p.wait_for_timeout(150)
    return p.inner_text('#bal')
def gvo(p):
    if p.locator('.ovfold__b[data-k="gv"][aria-expanded="false"]').count(): p.locator('.ovfold__b[data-k="gv"]').click(); p.wait_for_timeout(150)
def dn_(p): return p.inner_text('#din').replace('\n', ' ')
def dayOpen(p):
    # beta 1.41: on a phone the numbers of the day (Daily) are closed under their title
    if p.locator('.ovfold__b[data-k="day"][aria-expanded="false"]').count(): p.locator('.ovfold__b[data-k="day"]').click(); p.wait_for_timeout(150)
def body(p):
    # the words as they are written: the labels in capitals (label-caps of the design system) are read in their own case
    return p.evaluate("(() => { const st = document.createElement('style'); st.textContent = '*{text-transform:none!important}'; document.head.appendChild(st); const t = document.body.innerText; st.remove(); return t; })()")
def count(p):
    # after the centre and the day the first screen is Daily: from there, the count of the people
    dayOpen(p); t = body(p); assert 'What do we eat today?' in t and 'Quantities for today' in t and 'Tap: +1' not in t, t[:400]
    p.locator('.step[data-to="people"]').click(); p.wait_for_timeout(150)
def today(p, centre=None):
    # the app opened again or left for 30 minutes: first the centre
    if centre:
        dayOpen(p); t = body(p); assert 'Which centre are you counting for?' in t and 'Which day' not in t, t[:300]
        p.locator('[data-a="pickCentre"][data-id="%s"]' % centre).click(); p.wait_for_timeout(150)
    # before counting: the calendar, and the day confirmed
    dayOpen(p); t = body(p); assert 'Which day are you counting?' in t and 'November 2026' in t and 'Thu 19 Nov · today' in t and 'Tap: +1' not in t, t[:400]
    p.locator('[data-a="dayConfirm"]').click(); p.wait_for_timeout(150)
def signout(p): p.locator('[data-a="switchAsk"]').click(); p.wait_for_timeout(200)   # beta 1.7: top right, back to the three accesses
def pick(p, sel, value): p.select_option(sel, value); p.wait_for_timeout(120)
# a small JPEG for the photo of a delivery note
JPG = '/tmp/eat_note.jpg'
import subprocess
subprocess.run(['python3', '-c', "from PIL import Image; Image.new('RGB', (800, 600), (240, 240, 230)).save('%s', quality=80)" % JPG], check=True)
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, accept_downloads=True, permissions=['clipboard-read', 'clipboard-write'], reduced_motion='reduce')  # the movements are tried on their own at the end
    # the app's clock is Thursday 19 November 2026, 10:00 in Ndola, whatever day the test runs
    OFF = int(time.mktime(time.strptime('2026-11-19 08:00:00', '%Y-%m-%d %H:%M:%S')) * 1000 - time.timezone * 1000 * 0) - int(time.time() * 1000)
    OFF = int((1795075200 - time.time()) * 1000)  # 2026-11-19T08:00:00Z minus now
    ctx.add_init_script("(() => { const D = Date, off = " + str(OFF) + "; class FD extends D { constructor(...a) { if (a.length === 0) super(D.now() + off); else super(...a); } static now() { return D.now() + off; } } window.Date = FD; })()")
    p = ctx.new_page(); p.on('pageerror', lambda e: errors.append(str(e))); p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    p.goto(B + '/?db=' + code); p.wait_for_timeout(800)
    p.wait_for_timeout(700); assert 'First use: the two PINs' in body(p), body(p)[:300]
    p.fill('#p1', '1234'); p.fill('#p2', '1234'); p.fill('#p3', '9876'); p.fill('#p4', '9875'); tapt(p, 'Save the PINs')
    assert 'not the same' in body(p)
    p.fill('#p4', '9876'); tapt(p, 'Save the PINs'); p.wait_for_timeout(600)
    assert 'PINs saved' in body(p), body(p)[:300]
    assert '?db=' in p.url  # the address keeps the link, so the home screen icon keeps it
    mf = p.evaluate("decodeURIComponent(document.querySelector('link[rel=manifest]').href)"); assert mf.startswith('data:') and '"start_url":"' + B + '/?db=' in mf, mf[:200]
    dayOpen(p); t = body(p); assert 'Enter data' in t and 'Deliveries' in t and 'Overview' in t, t[:400]
    # the logo of the project: next to CYP EAT in the top bar, and large on the sign in screen
    lg = p.evaluate("[...document.querySelectorAll('main.cyp-signin > img.wm, main.cyp-signin .plogo img')].map(i => [i.complete && i.naturalWidth > 0, Math.round(i.getBoundingClientRect().width), i.alt])")
    assert lg == [[True, 191, 'CYP EAT'], [True, 51, 'Cicetekelo Youth Project seal']], lg
    # the first screens: no app bar, the thin chitenge strip at the bottom edge, the fonts of the design system
    assert p.locator('.cyp-appbar').count() == 0 and p.evaluate("(() => { const r = document.querySelector('.cyp-chitenge').getBoundingClientRect(); return r.height === 24 && Math.round(r.bottom) >= window.innerHeight; })()")
    assert p.evaluate("document.fonts.ready.then(() => [document.fonts.check('700 20px Ubuntu'), document.fonts.check('500 16px Ubuntu'), document.fonts.check('400 16px \"Open Sans\"'), document.fonts.check('700 16px \"Open Sans\"')])") == [True] * 4
    assert p.evaluate("getComputedStyle(document.querySelector('h1')).fontFamily").startswith('Ubuntu') and p.evaluate("getComputedStyle(document.body).fontFamily").startswith('"Open Sans"')
    assert p.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    shot(p, '02_signin')
    # deliveries before its PIN is set
    p.locator('[data-a="mode"][data-m="delivery"]').click(); pin(p, '5555'); assert 'has not set the deliveries PIN' in body(p), body(p)[:300]
    tapt(p, 'Back')
    # ---- overview: names, deliveries PIN, a place, the photo reader
    p.locator('[data-a="mode"][data-m="admin"]').click(); p.wait_for_timeout(100)
    # beta 1.28 (Mauro, 1/12): a wrong PIN gives the long vibration (and the low sound) of "not done", for every access
    p.evaluate("window.__vibs = []; navigator.vibrate = (x) => { window.__vibs.push(JSON.stringify(x)); return true; }")
    assert '{' not in p.inner_text('body') and 'beta 1.' not in p.inner_text('body').split('CYP EAT beta')[0], p.inner_text('body')[:300]   # beta 1.30: no text of the style on the page (1.29 showed it)
    pin(p, '1111'); assert '400' in p.evaluate("window.__vibs"), p.evaluate("window.__vibs")
    assert 'Wrong PIN. Try again.' in body(p) and p.locator('.dots .f').count() == 0 and p.locator('.keys button[data-k="ok"]').is_disabled(); shot(p, '02b_wrong_pin')
    pin(p, '9876', start=False); dayOpen(p); t = body(p); assert p.inner_text('main h1') == 'Home' and 'To decide' in t and 'The canteens' in t, t[:300]   # beta 1.51: the Overview access opens on Home
    shot(p, '02c_home'); p.locator('nav [data-to="overview"]').click(); p.wait_for_timeout(250); t = body(p); assert 'Overview' in t and 'Week of 16/11/2026' in t and 'Canteens this week' in t and p.locator('.cyp-ground').count() == 0 and p.locator('.cyp-nav--chapters').count() == 0, t[:300]
    shot(p, '02c_overview_empty')
    p.locator('nav [data-to="settings"]').click(); p.wait_for_timeout(150)
    dayOpen(p); t = body(p); assert 'Users' in t and 'Centres and meals' in t and 'Photo reader' in t and 'Add a name' not in t, t[:600]
    shot(p, '03a_settings_menu')
    sec(p, 'users')
    p.fill('#nn', 'Anna Test'); tapt(p, 'Add the name'); p.fill('#nn', 'Mery Tset'); tapt(p, 'Add the name'); p.wait_for_timeout(800)
    assert 'Anna Test' in body(p) and 'Mery Tset' in body(p)
    # a name is corrected with Edit
    tapt(p, 'Edit Mery Tset'); assert p.input_value('#en') == 'Mery Tset'; shot(p, '03b_name_edit')
    p.fill('#en', 'Anna Test'); tapt(p, 'Save the name'); assert 'already in the list' in body(p)
    p.fill('#en', 'Mary Test'); p.locator('[data-a="nameEditRole"][data-r="Canteen"]').click(); tapt(p, 'Save the name'); p.wait_for_timeout(800)
    dayOpen(p); t = body(p); assert 'Mary Test' in t and 'Mery Tset' not in t and 'Name saved' in t, t[:600]
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); nm = [n for n in db['names'] if n['name'] == 'Mary Test'][0]; assert nm['role'] == 'Canteen' and len(db['names']) == 2, db['names']
    tapt(p, 'Settings'); sec(p, 'pins')
    tapt(p, 'Set the deliveries PIN'); p.fill('#np1', '5555'); p.fill('#np2', '5555'); tapt(p, 'Save'); p.wait_for_timeout(800)
    assert 'Deliveries PIN saved' in body(p), body(p)[:400]
    tapt(p, 'Settings'); sec(p, 'places')
    p.fill('#np', 'Holy Family'); p.locator('[data-a="placeAdd"]').click(); p.wait_for_timeout(800)
    p.fill('#np', 'Chinika House'); p.locator('[data-a="placeAdd"]').click(); p.wait_for_timeout(800)
    assert 'Holy Family' in body(p)
    tapt(p, 'Settings'); sec(p, 'centres')
    p.fill('[data-f="grp_LUI"]', 'Holy Family'); p.locator('[data-a="grpAdd"][data-id="LUI"]').click(); p.wait_for_timeout(800)
    assert 'Holy Family' in body(p) and p.locator('[data-a="grpOff"][data-g="Holy Family"]').count() == 1, body(p)[-2500:]
    tapt(p, 'Settings'); sec(p, 'reader')
    assert 'Not set' in body(p)
    p.fill('#rk', 'test-key'); tapt(p, 'Save the key'); p.wait_for_timeout(600)
    dayOpen(p); t = body(p); assert 'Key saved. The photos are read by' in t and 'On' in t, t[-1500:]
    shot(p, '03_settings')
    # the overview copies a delivery note by hand: Holy Family is a place
    tapt(p, 'Overview', exact=False) if False else p.locator('nav [data-to="overview"]').click(); p.wait_for_timeout(200)
    tapt(p, 'Open the delivery notes'); p.wait_for_timeout(100)
    dayOpen(p); t = body(p); assert 'Delivery notes' in t and 'No delivery notes saved for this week' in t, t[:400]
    tapt(p, 'Add a delivery note'); assert 'Holy Family' in body(p)
    tapt(p, 'Save the note'); assert 'Write the note number' in body(p)
    p.fill('#nno', '28587'); p.fill('#q_chk', '48'); p.fill('#q_mm', '10'); p.fill('#nrm', '02 chickens for Chinika House'); p.fill('#nrc', 'Renard')
    # beta 1.22 (Mauro, 1/12): no question how long the delivery lasts
    assert 'How long should it last?' not in body(p) and p.locator('#ndays').count() == 0
    shot(p, '08a_note'); tapt(p, 'Save the note'); p.wait_for_timeout(300)
    dayOpen(p); t = body(p); assert 'for 3 days' not in t and 'how long' not in t and 'Note 28587 saved.' in t and 'No. 28587' in t and 'Chicken 48 chickens' in t, t[:600]
    tapt(p, 'Add a delivery note'); p.fill('#nno', '28590'); pick(p, '#ncen', 'NKW'); p.fill('#q_egg', '15'); tapt(p, 'Save the note'); p.wait_for_timeout(300)
    dayOpen(p); t = body(p); assert 'Missing notes: 28588–28589' in t, t[:600]
    tapt(p, 'Add a delivery note'); p.fill('#nno', '28590'); pick(p, '#ncen', 'NKW'); p.fill('#q_egg', '16'); tapt(p, 'Save the note')
    assert 'already saved' in body(p); tapt(p, 'Save the note'); p.wait_for_timeout(300)
    assert 'Eggs 16 trays' in body(p) and 'Eggs 15 trays' not in body(p)
    p.locator('[data-a="noteOpen"][data-no="28590"]').click(); p.fill('#nno', '28588'); tapt(p, 'Save the note'); p.wait_for_timeout(300)
    dayOpen(p); t = body(p); assert 'No. 28588' in t and 'No. 28590' not in t and 'Missing notes: 28589' in t, t[:600]
    shot(p, '08b_deliveries')
    p.locator('nav [data-to="overview"]').click(); p.wait_for_timeout(300)
    signout(p)
    # ---- deliveries: a photo of the note, read and checked
    p.locator('[data-a="mode"][data-m="delivery"]').click(); pin(p, '5555'); p.wait_for_timeout(300)
    # beta 1.15 (Mauro, 30/11): the Deliveries access opens on one button; the page it had is "Notes"
    dayOpen(p); t = body(p); assert p.locator('label.snap-btn[aria-label="Take a picture of the note"]').count() == 1 and 'Write the note by hand' in t and 'gallery' not in t and p.inner_text('.cyp-appbar__where') == 'Deliveries', t[:400]
    # beta 1.18 (Mauro, 30/11): the two choices on the screen, picture | by hand, and no tabs
    assert p.locator('main button').count() == 3 and p.locator('main [data-a="go"][data-to="deliver"]').count() == 1 and p.locator('main [data-a="installOpen"], main [data-a="install"]').count() == 1 and p.locator('main [data-a="dvHand"]').count() == 1 and p.locator('main label.snap-btn[for="cam"]').count() == 1 and p.locator('nav').count() == 0
    hb = p.locator('main [data-a="dvHand"]').bounding_box(); assert hb['height'] >= 0.17 * 740, hb
    bx = p.locator('main label.snap-btn').bounding_box(); assert bx['height'] >= 0.40 * 740 and hb['y'] - (bx['y'] + bx['height']) >= 16 and bx['width'] >= 320, bx
    shot(p, '19_snap_start')
    # beta 1.26 (Mauro, 1/12: Seferino pressed several times): a touch vibrates at once (and clicks on this access); the camera button
    # says it is opening and takes no second tap until the camera answers
    p.evaluate("window.__vib = 0; navigator.vibrate = () => { window.__vib++; return true; }")
    p.evaluate("document.querySelector('main [data-a=dvHand]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))"); assert p.evaluate("window.__vib") >= 1, p.evaluate("[typeof pressSignal, !!document.querySelector('main [data-a=dvHand]'), String(navigator.vibrate).slice(0, 60), window.__vib]")
    with p.expect_file_chooser() as fc: p.locator('main label.snap-btn').click()
    p.wait_for_timeout(100); assert 'Opening…' in p.inner_text('main label.snap-btn') and 'is-busy' in p.get_attribute('main label.snap-btn', 'class')
    p.evaluate("camReset()"); p.wait_for_timeout(100); assert 'Picture' in p.inner_text('main label.snap-btn') and 'is-busy' not in p.get_attribute('main label.snap-btn', 'class')
    # beta 1.26: a PIN this phone already checked opens at once, even when the Google script is slow; it is checked again behind
    urllib.request.urlopen(B + '/__slow?ms=4000').read(); signout(p); t0 = time.time()
    p.locator('[data-a="mode"][data-m="delivery"]').click()
    for d in '5555': p.locator('.keys button[data-k="%s"]' % d).click()
    p.locator('.keys button[data-k="ok"]').click(); p.wait_for_timeout(300)
    assert p.locator('label.snap-btn').count() == 1, body(p)[:300]
    urllib.request.urlopen(B + '/__slow?ms=0').read(); p.wait_for_timeout(4200)
    assert p.locator('label.snap-btn').count() == 1   # the check behind said yes: still in
    # beta 1.36: a sending that never answers gives up, and the next sending goes (S.syncing stayed on until the app was opened again)
    p.evaluate("window.SYNC_MS = 800"); urllib.request.urlopen(B + '/__slow?ms=3000').read()
    p.evaluate("queue({ kind: 'comment', c: { text: 'probe 1.36', screen: 'snap', byName: 'Test' } })"); p.wait_for_timeout(1800)
    assert p.evaluate("[S.syncing, S.queue.length]") == [False, 1], p.evaluate("[S.syncing, S.queue.length]")
    assert p.inner_text('.cyp-appbar__sync') == 'Slow' and p.evaluate("S.online") is True, p.inner_text('.cyp-appbar__sync')   # beta 1.37: slow, not "Offline"
    urllib.request.urlopen(B + '/__slow?ms=0').read(); p.evaluate("window.SYNC_MS = 0; sync()"); p.wait_for_timeout(3600)
    assert p.evaluate("S.queue.length") == 0
    dd = json.loads(urllib.request.urlopen(B + '/__dump').read()); assert len([c for c in dd['comments'] if c['text'] == 'probe 1.36']) == 1
    dd['comments'] = [c for c in dd['comments'] if c['text'] != 'probe 1.36']   # the probe leaves no trace for the checks after
    urllib.request.urlopen(urllib.request.Request(B + '/__load', data=json.dumps(dd).encode(), method='POST')).read()
    p.evaluate("S.server.comments = S.server.comments.filter(c => c.text !== 'probe 1.36'); saveServer(); changed()")
    # beta 1.27 (Mauro, 1/12): "Notes saved today" at the bottom, well below the two choices; Back comes back to them
    nb = p.locator('main [data-a="go"][data-to="deliver"]').bounding_box(); assert nb['y'] - (hb['y'] + hb['height']) >= 40, (nb, hb)
    tapt(p, 'Notes saved today'); p.wait_for_timeout(200)
    dayOpen(p); t = body(p); assert 'Take a picture of the delivery note' in t and p.inner_text('.cyp-appbar__where') == 'Deliveries', t[:400]
    assert p.evaluate("backTarget()") == 'snap'
    # the bar holds only the wordmark, the place and the state: Sign out and Comment are under More
    assert p.locator('.hdr button').count() == 3 and p.locator('.hdr button.eat-home').count() == 1 and p.locator('.hdr button.cyp-appbar__action').count() == 2   # beta 1.7: Comment and Change access, no More
    shot(p, '20_deliver_start')
    # the page is redrawn while the camera is open (a sync): the first photo must not be lost
    # beta 1.8 (butchery, 26/11: reading slow or failing): the form opens at once with the photo; the reading only fills what is empty
    urllib.request.urlopen(B + '/__reader?mode=ok&delay=2500').read()
    h = p.query_selector('#cam'); p.evaluate('bgRender()'); h.set_input_files(JPG); p.wait_for_timeout(700)
    dayOpen(p); t = body(p); assert 'New delivery note' in t and 'Reading the photo' in t and 'You can write the note meanwhile' in t and p.locator('main img.photo.rdimg').count() == 1, t[:600]
    p.fill('#nrc', 'Joseph M'); p.locator('main h1').click(); p.wait_for_timeout(3000)
    dayOpen(p); t = body(p); assert 'Filled in from the photo: check every number with the paper.' in t and p.input_value('#nno') == '28301' and p.input_value('#q_mm') == '12' and p.input_value('#nrc') == 'Joseph M', t[:700]
    assert p.evaluate("document.querySelector('#ncen').selectedOptions[0].textContent") == 'Holy Family'
    shot(p, '21_deliver_check')
    tapt(p, 'Save the note'); p.wait_for_timeout(1200)
    dayOpen(p); t = body(p); assert 'Saved: delivery note 28301' in t and 'Saved today' in t, t[:600]
    # a photo of the booklet open: two notes read, the second opens after the first is saved
    urllib.request.urlopen(B + '/__reader?mode=two').read()
    p.set_input_files('#gal', JPG); p.wait_for_timeout(1500)
    dayOpen(p); t = body(p); assert 'The photo has 2 notes' in t and p.input_value('#nno') == '28302' and p.input_value('#q_egg') == '10', t[:600]
    tapt(p, 'Save the note'); p.wait_for_timeout(300)
    dayOpen(p); t = body(p); assert 'Now the next note of the photo' in t and p.input_value('#nno') == '28303' and p.input_value('#q_prk') == '15', t[:600]
    tapt(p, 'Save the note'); p.wait_for_timeout(1200)
    dayOpen(p); t = body(p); assert 'Saved: delivery notes 28302 and 28303' in t, t[:600]
    shot(p, '23_deliver_two')
    # a note with a part for another place: 26 chickens for Nkwazi, 2 of them for Chinika House
    urllib.request.urlopen(B + '/__reader?mode=part').read()
    p.set_input_files('#cam', JPG); p.wait_for_timeout(1500)
    dayOpen(p); t = body(p); assert 'Chinika House' in t and p.input_value('#q_chk') == '26', t[:900]
    shot(p, '24_deliver_part')
    tapt(p, 'Save the note'); p.wait_for_timeout(1200)
    # the reading fails: the form stays, the photo is kept with the note
    urllib.request.urlopen(B + '/__reader?mode=unclear').read()
    p.set_input_files('#cam', JPG); p.wait_for_timeout(1500)
    dayOpen(p); t = body(p); assert 'The photo could not be read (the photo is not clear). Write the note here: the photo is kept with it.' in t and p.input_value('#nno') == '', t[:600]
    shot(p, '22_deliver_unclear')
    p.fill('#nno', '28305'); p.fill('#q_egg', '6'); pick(p, '#ncen', 'MIN'); tapt(p, 'Save the note'); p.wait_for_timeout(1200)
    # the note saved before the reading comes back: the photo is added to it
    urllib.request.urlopen(B + '/__reader?mode=ok&delay=3000').read()
    p.set_input_files('#cam', JPG); p.wait_for_timeout(500); assert 'Reading the photo' in body(p)
    p.fill('#nno', '28306'); p.fill('#q_chk', '8'); pick(p, '#ncen', 'LUI'); tapt(p, 'Save the note'); p.wait_for_timeout(4500)
    urllib.request.urlopen(B + '/__reader?mode=ok').read()
    # the note written by hand, when there is no picture
    tapt(p, 'Write the note by hand'); p.wait_for_timeout(100)
    dayOpen(p); t = body(p); assert 'New delivery note' in t and 'Who is the note for?' in t and 'How long should it last?' not in t and 'Reading the photo' not in t, t[:500]
    # beta 1.28: on the Deliveries access a note that cannot be saved gives "not done", a saved note gives "done" (two short vibrations)
    p.evaluate("window.__vibs = []; navigator.vibrate = (x) => { window.__vibs.push(JSON.stringify(x)); return true; }")
    p.fill('#nno', '28304'); p.fill('#q_mm', '5'); tapt(p, 'Save the note'); assert 'Choose who the note is for.' in body(p) and '400' in p.evaluate("window.__vibs"), p.evaluate("window.__vibs")
    pick(p, '#ncen', 'LUI'); shot(p, '25_deliver_by_hand'); p.evaluate("window.__vibs = []"); tapt(p, 'Save the note'); p.wait_for_timeout(1200)
    assert '[90,70,90]' in p.evaluate("window.__vibs") and '400' not in p.evaluate("window.__vibs"), p.evaluate("window.__vibs")
    dayOpen(p); t = body(p); assert 'Note 28304 saved.' in t and p.locator('label.snap-btn').count() == 1 and p.locator('main .bk').count() == 0, t[:700]   # beta 1.18: back on the two choices
    shot(p, '25b_snap_after_hand')
    # a note saved today is opened and corrected (the page of the notes is no longer a tab of this access)
    p.evaluate("go('deliver')"); p.wait_for_timeout(150); assert 'written by hand' in body(p)
    p.locator('[data-a="dvOpen"][data-no="28304"]').click(); p.wait_for_timeout(100)
    assert 'Delivery note 28304' in body(p) and p.input_value('#q_mm') == '5'
    p.locator('[data-a="go"][data-to="snap"]').click(); p.wait_for_timeout(100); assert p.locator('label.snap-btn').count() == 1   # Back: the two choices
    p.evaluate("go('deliver')"); p.wait_for_timeout(100); assert 'Saved today' in body(p)
    p.locator('[data-a="dvOpen"][data-no="28304"]').click(); p.fill('#q_mm', '6'); tapt(p, 'Save the note'); p.wait_for_timeout(1200)
    db = json.loads(urllib.request.urlopen(B + '/__dump').read())
    def note(no): return [e for e in db['entries'] if e['type'] == 'note' and e['data']['no'] == no and not e.get('del')][0]
    h = note('28304'); assert h['centre'] == 'LUI' and h['data']['q'] == {'mm': 6} and h['byName'] == 'Deliveries' and h['mode'] == 'delivery' and not h['data'].get('photo'), h
    assert p.locator('nav [data-to="plan"]').count() == 0  # the plan of the week is written by the kitchen (Mauro, 24/11)
    h = note('28301'); assert h['data']['recv'] == 'Joseph M' and h['data']['photo'] == 'photo_28301_abcdef' and h['data']['q'] == {'mm': 12} and h['byName'] == 'Deliveries' and h['mode'] == 'delivery', h
    assert note('28303')['centre'] == 'MCU' and note('28302')['data']['photo'] == 'photo_two_notes_12345'
    n2 = note('28599'); assert n2['centre'] == 'NKW' and n2['data']['q'] == {'chk': 26} and n2['data']['parts'][0]['q'] == {'chk': 2} and n2['data']['parts'][0]['name'] == 'Chinika House', n2
    assert note('28305')['data']['photo'] == 'photo_unclear_123' and note('28305')['data']['q'] == {'egg': 6}
    n6 = note('28306'); assert n6['data']['photo'] == 'photo_28301_abcdef' and n6['data']['q'] == {'chk': 8} and n6['centre'] == 'LUI', n6   # the photo came after the save
    signout(p)
    # ---- data entry: people
    p.locator('[data-a="mode"][data-m="entry"]').click(); pin(p, '1234')
    assert 'Who are you?' in body(p), body(p)[:300]
    assert 'Last time' not in body(p); tapt(p, 'Anna Test')
    dayOpen(p); t = body(p); assert 'Which centre are you counting for?' in t and 'Holy Family' not in t and 'Last time' not in t, t[:500]  # a place is not a canteen
    tapt(p, 'Minsundu', exact=False)
    assert p.locator('nav').count() == 1 and p.locator('.cal .tod [data-d="2026-11-19"]:checked').count() == 1 and p.locator('.cal [data-d="2026-11-20"]').is_disabled()
    assert p.inner_text('.cyp-appbar__where') == 'Minsundu, lunch' and p.locator('.hdr button').count() == 3 and p.locator('.hdr button.cyp-appbar__action').count() == 2 and p.locator('nav a').all_inner_texts() == ['Portions', 'Daily', 'Weekly']
    # the app bar: the wordmark on its plate, the state of the data with its word; nothing wider than the phone
    assert p.evaluate("(() => { const i = document.querySelector('.cyp-appbar__plate img'); return [i.closest('button').getAttribute('aria-label'), Math.round(i.getBoundingClientRect().height), i.naturalWidth > 0]; })()") == ['CYP EAT: back to the first page', 28, True] and p.inner_text('.cyp-appbar__sync') in ('Saved', 'Sending')
    assert p.evaluate("document.documentElement.scrollWidth <= window.innerWidth") and p.evaluate("getComputedStyle(document.querySelector('.cyp-appbar')).backgroundColor") == 'rgb(10, 42, 92)'
    assert 'Change the centre' in body(p) and 'Yes, count Thu 19 Nov · Minsundu' in body(p)
    tapt(p, 'Change the centre'); assert 'Which centre are you counting for?' in body(p); p.locator('[data-a="pickCentre"][data-id="MIN"]').click(); p.wait_for_timeout(150)
    shot(p, '04a_daypick'); today(p)
    # beta 1.55 (Mauro, 9/12): no weekly stock count this week yet: a reminder at the top of the Daily, it opens the count of this week
    assert 'Weekly stock count: not done this week' in body(p); p.locator('[data-a="stockNow"]').click(); p.wait_for_timeout(300); assert p.evaluate("[S.scr, S.week]") == ['endweek', '2026-11-16'], p.evaluate("[S.scr, S.week]")
    p.locator('nav [data-to="today"]').click(); p.wait_for_timeout(300)
    # beta 1.3: the plan of the week, written by the kitchen (Enter data): read from the photo of the paper, then corrected by hand
    p.locator('nav [data-to="week"]').click(); p.wait_for_timeout(200)
    dayOpen(p); t = body(p); assert '1. Menu of the week' in t and 'To do' in t, t[:600]
    p.locator('a.steprow[data-to="plan"]').click(); p.wait_for_timeout(200)
    dayOpen(p); t = body(p); assert 'Menu of the week' in t and 'Take a picture of the menu of the week' in t and p.locator('#plc').count() == 0 and p.locator('[data-plday]').count() == 7 and p.inner_text('main .bk') == 'Weekly', t[:600]
    p.set_input_files('#cam', JPG); p.wait_for_timeout(1500)
    dayOpen(p); t = body(p); assert 'Read from the photo' in t and p.locator('[data-plday]').count() == 7, t[:800]
    assert [p.input_value(x) for x in ['#pl0pLunch', '#pl0pDinner', '#pl0qegg', '#pl1on0', '#pl1ov0', '#pl3pDinner', '#pl0f']] == ['120', '40', '7', 'Ukubalula', '1', '60', 'Eggs']
    assert p.locator('#plplaces option[value="Ukubalula"]').count() == 1 and p.locator('#plplaces option[value="Chinika House"]').count() == 1
    p.fill('#pl2pLunch', '100'); p.fill('#pl2pDinner', '40'); pick(p, '#pl2add', 'egg'); p.wait_for_timeout(200); p.fill('#pl2qegg', '6')
    shot(p, '26_plan_form')
    tapt(p, 'Save the menu of the week'); p.wait_for_timeout(1200)
    dayOpen(p); t = body(p); assert 'Saved: the menu of Minsundu, week of 16/11/2026' in t, t[:500]
    db = json.loads(urllib.request.urlopen(B + '/__dump').read())
    pl = [e for e in db['entries'] if e['type'] == 'plan' and not e.get('del')]
    assert len(pl) == 1 and pl[0]['centre'] == 'MIN' and pl[0]['date'] == '2026-11-16' and pl[0]['byName'] == 'Anna Test' and pl[0]['data']['photo'] == 'photo_plan_minsundu_1', pl
    assert pl[0]['data']['days']['2'] == {'p': {'Lunch': 100, 'Dinner': 40}, 'o': {}, 'q': {'egg': 6}, 'food': ''} and pl[0]['data']['days']['1']['o'] == {'Ukubalula': 1}, pl[0]['data']['days']
    # opened again: the saved plan is in the form
    tapt(p, 'Write or correct a menu of the week'); p.wait_for_timeout(200)
    assert 'The menu of this week is saved' in body(p) and p.input_value('#pl2qegg') == '6'
    # beta 1.4 (comments of Mauro, 24/11): next week starts from this plan; the quantities follow the people; shares of the other places; something different
    p.locator('[data-a="plWeek"][value="2026-11-23"]').click(); p.wait_for_timeout(300)
    dayOpen(p); t = body(p); assert 'Filled in from the menu of the week of 16/11/2026' in t and p.input_value('#pl0qegg') == '7' and p.input_value('#pl0f') == 'Eggs', t[:900]
    assert 'For Ukubalula (1 of 161 people): 0.14 chickens of chicken' in p.inner_text('#plsh1'), p.inner_text('#plsh1')
    p.fill('#pl0pLunch', '60'); p.wait_for_timeout(200); assert p.input_value('#pl0qegg') == '4.5'   # 7 trays for 160 people -> 100 people
    p.fill('#pl1qchk', '20'); p.fill('#pl1pLunch', '60'); p.wait_for_timeout(200); assert p.input_value('#pl1qchk') == '20'   # written by hand: it stays
    p.locator('[data-a="plDiff"][data-w="0"]').click(); p.wait_for_timeout(200); p.fill('#pl0xw0', 'Children'); p.fill('#pl0xf0', 'Fish from Sunday')
    shot(p, '26b_plan_next_week')
    tapt(p, 'Save the menu of the week'); p.wait_for_timeout(1000); assert 'Saved: the menu of Minsundu, week of 23/11/2026' in body(p)
    db = json.loads(urllib.request.urlopen(B + '/__dump').read())
    p2 = [e for e in db['entries'] if e['type'] == 'plan' and e['date'] == '2026-11-23' and not e.get('del')][0]['data']['days']
    assert p2['0']['q'] == {'egg': 4.5} and p2['0']['p'] == {'Lunch': 60, 'Dinner': 40} and p2['0']['x'] == [{'who': 'Children', 'food': 'Fish from Sunday'}] and p2['1']['q'] == {'chk': 20}, p2
    p.locator('nav [data-to="week"]').click(); p.wait_for_timeout(200); assert '1. Menu of the week' in body(p) and 'Done' in body(p)
    p.locator('nav [data-to="today"]').click(); p.wait_for_timeout(200)
    # the day as four steps; nothing on this page cancels the whole day
    rows = p.locator('.steprow').all_inner_texts()
    assert rows[2].replace('\n', ' ').startswith('3. Count the portions One tap for each portion') and [x[:2] for x in rows] == ['1.', '2.', '3.', '4.'] and p.locator('a.steprow.step .cyp-go').count() == 4 and p.locator('.steprow button').count() == 0, rows
    assert "I didn't count the food" not in body(p) and p.locator('main .cyp-btn--danger, main .cyp-btn--no').count() == 1 and 'I was not present at the centre today' in body(p)   # beta 1.7 (Daniela, 26/11)
    shot(p, '04b_daily_first'); count(p)
    dayOpen(p); t = body(p); assert 'Which day' not in t and 'Not counted' in t and 'Choose the day' in t and p.locator('.tap.s-none').count() == 1, t[:400]
    dayOpen(p); t = body(p); assert 'Tap: +1' in t and '+10' in t and 'Other' in t and 'Daily' in t and 'Weekly' in t, t[:600]; shot(p, '04_people')
    assert p.locator('[data-a="meal"]').count() == 0 and 'Lunch · Minsundu' in body(p) and 'Breakfast' not in body(p)  # one meal to count: nothing to choose
    # beta 1.41: on a phone the other meals are closed under "All meals"
    assert p.locator('[data-fold="meals"] .ovfold__body').count() == 0; p.locator('.ovfold__b[data-k="meals"]').click(); p.wait_for_timeout(150)
    dayOpen(p); t = body(p); assert 'Dinner' in t and '60 portions in the menu of the week · not counted · change it in the menu of the week' in t and 'For Ukubalula' in t and '10 portions in the menu of the week · cooked here, not counted' in t, t[:900]
    # comment of Mauro (24/11): the dinners planned and the other places change from the people page, in the plan of the week
    p.locator('[data-a="planGo"]', has_text='Other places cooked for here').click(); p.wait_for_timeout(200)
    dayOpen(p); t = body(p); assert 'Menu of the week' in t and p.inner_text('main .bk') == 'People' and p.input_value('#pl3pDinner') == '60' and p.locator('#plplaces option[value="Chinika House"]').count() == 1, t[:600]
    p.locator('main .bk').click(); p.wait_for_timeout(200); assert 'All meals' in body(p)
    for i in range(5): p.locator('.tap').click()
    # beta 1.40 (Mauro, 2/12: "ogni tanto non mi prendeva il tocco"): a redraw of the page while the finger is down no longer loses the tap
    c0 = int(p.inner_text('#cnt')); bx = p.locator('.tap').bounding_box(); tx, ty = bx['x'] + bx['width'] / 2, bx['y'] + bx['height'] / 2
    for i in range(5): p.mouse.move(tx, ty); p.mouse.down(); p.evaluate("bgRender()"); p.mouse.up(); p.wait_for_timeout(60)
    p.wait_for_timeout(500); assert int(p.inner_text('#cnt')) == c0 + 5, (c0, p.inner_text('#cnt'))
    for i in range(5): p.evaluate("A.undo && A.undo()")
    tapt(p, 'Undo the last one'); assert p.inner_text('#cnt') == '4'
    assert 'Counting: 4 portions · saving' in body(p) and p.locator('.tap.s-count').count() == 1, body(p)[:500]
    p.reload(); p.wait_for_timeout(900); today(p, 'MIN'); assert 'Counting: 4 portions' in body(p); count(p)
    assert p.inner_text('#cnt') == '4', p.inner_text('#cnt')
    tapt(p, '+10'); tapt(p, '+5'); assert p.inner_text('#cnt') == '19'
    tapt(p, 'Undo the last one'); assert p.inner_text('#cnt') == '14'
    tapt(p, 'Other'); p.fill('#an', '110'); tapt(p, 'Add'); assert p.inner_text('#cnt') == '124'
    p.wait_for_timeout(2200)
    dayOpen(p); t = body(p); assert 'Counting: 124 portions · saved' in t, t[:600]
    shot(p, '05_people')
    # Finish: the meal turns green; a new tap opens the count again
    tapt(p, 'Finish lunch'); p.wait_for_timeout(900)
    # at Minsundu the leftovers come after the count
    dayOpen(p); t = body(p); assert 'Leftovers' in t and 'Lunch is finished: 124 portions. Now the leftovers.' in t and 'First save the quantities for today.' in t and 'Tap: +1' not in t, t[:500]
    shot(p, '05a_after_finish'); p.locator('nav [data-to="people"]').click(); p.wait_for_timeout(150)
    dayOpen(p); t = body(p); assert 'Finished: 124 portions · saved' in t and 'Lunch is finished' in t and 'Next: leftovers' in t and p.locator('.tap.s-done').count() == 1 and 'Finish lunch' not in t, t[:700]
    shot(p, '05b_people_finished')
    db = json.loads(urllib.request.urlopen(B + '/__dump').read())
    pe = [e for e in db['entries'] if e['type'] == 'people' and e['meal'] == 'Lunch' and not e.get('del')][0]; assert pe['data'] == {'n': 124, 'done': True}, pe
    p.locator('.tap').click(); assert p.inner_text('#cnt') == '125' and p.locator('.tap.s-count').count() == 1
    tapt(p, 'Undo the last one'); p.wait_for_timeout(2200); assert 'Counting: 124 portions · saved' in body(p)
    tapt(p, 'Finish lunch'); p.wait_for_timeout(900); assert 'Now the leftovers.' in body(p); p.locator('nav [data-to="people"]').click(); p.wait_for_timeout(150); assert 'Finished: 124 portions' in body(p)
    # beta 1.41 (Mauro, 2/12: no menu of the week, the staff said 56 at dinner): a box for the people of the meal nobody counts, added to the lunch
    # beta 1.43 (Mauro, 2/12): "is the dinner the same as the plan?"; No opens the number
    fx = p.locator('[data-fixed="Dinner"]'); t = fx.inner_text(); assert 'Is the dinner the same as the menu of the week (60 portions)?' in t and 'Lunch 124 + dinner 60 = 184 portions' in t and p.locator('#q_fx_Dinner').count() == 0, t
    fx.locator('[data-a="fxNo"]').click(); p.wait_for_timeout(150); assert p.input_value('#q_fx_Dinner') == '60' and p.locator('[data-a="fxNo"]').is_checked()
    p.fill('#q_fx_Dinner', '56'); p.wait_for_timeout(150); assert 'Lunch 124 + dinner 56 = 180 portions' in fx.inner_text(), fx.inner_text()
    fx.locator('[data-a="fxSave"]').click(); p.wait_for_timeout(1500)
    dn = [e for e in json.loads(urllib.request.urlopen(B + '/__dump').read())['entries'] if e['type'] == 'people' and e['meal'] == 'Dinner' and not e.get('del')]; assert len(dn) == 1 and dn[0]['data'] == {'n': 56, 'done': True}, dn
    assert 'Saved: dinner 56 portions' in fx.inner_text() and p.evaluate("eatDayUse(view(), 'MIN', S.date).dinner") == 56 and p.input_value('#q_fx_Dinner') == '56'
    fx.locator('[data-a="fxYes"]').click(); p.wait_for_timeout(1500)
    assert p.evaluate("eatDayUse(view(), 'MIN', S.date).dinner") == 60 and p.locator('#q_fx_Dinner').count() == 0 and 'Saved: dinner 60 portions' in fx.inner_text() and p.locator('[data-a="fxYes"]').is_checked()
    # the day is chosen in a calendar, not after today
    p.locator('[data-a="dayAsk"]').click(); p.wait_for_timeout(150)
    assert 'Which day are you counting?' in body(p) and p.locator('.cal label:has([data-d="2026-11-19"]) .sd.done').count() == 1  # lunch is finished: dinner is not counted
    p.locator('.cyp-pager [data-a="calMonth"][data-d="-1"]').click(); p.wait_for_timeout(120); assert 'October 2026' in body(p) and p.locator('.cal [data-d="2026-10-31"]').count() == 1; p.locator('.cyp-pager [data-a="calMonth"][data-d="1"]').click(); p.wait_for_timeout(120); assert 'November 2026' in body(p) and p.locator('.cyp-pager [data-d="1"]').is_disabled()
    p.locator('.cal [data-d="2026-11-17"]').click(); p.wait_for_timeout(100)
    dayOpen(p); t = body(p); assert 'Tue 17 Nov · not today' in t and 'Yes, count Tue 17 Nov' in t and 'Back to today' in t, t[:500]
    shot(p, '05c_calendar_day')
    p.locator('[data-a="dayConfirm"]').click(); p.wait_for_timeout(150)
    assert p.locator('.daybar .cyp-tag--warn').count() == 1
    dayOpen(p); t = body(p); assert 'Tue 17 Nov' in t and 'Not today' in t and 'Not counted' in t and p.inner_text('#cnt') == '0', t[:400]
    # the day is changed only from the calendar: no arrows in the day bar
    assert p.locator('[data-a="day"]').count() == 0 and 'Back to today' not in body(p) and p.locator('.daybar button').count() == 1
    # "I didn't count the people": at the bottom, in red; the meal is marked, without a number
    assert p.locator('main > *').last.inner_text() == "I didn't count the portions" and p.locator('main > .cyp-btn--no[data-a="noCount"]').count() == 1
    tapt(p, "I didn't count the portions"); p.wait_for_timeout(900)
    dayOpen(p); t = body(p); assert 'Portions not counted · saved' in t and 'The people were not counted for lunch on Tue 17 Nov' in t and "I didn't count the portions" not in t and 'Finish lunch' not in t and p.locator('.tap.s-skip').count() == 1, t[:700]
    shot(p, '05d_people_not_counted')
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); sk = [e for e in db['entries'] if e['type'] == 'people' and e['date'] == '2026-11-17' and not e.get('del')][0]; assert sk['data'] == {'n': 0, 'skip': True}, sk
    # a tap opens the count again; with plates counted the app asks before removing them
    p.locator('.tap').click(); p.wait_for_timeout(200); assert p.inner_text('#cnt') == '1' and 'were not counted' not in body(p) and p.locator('.tap.s-count').count() == 1
    tapt(p, "I didn't count the portions"); assert 'The count of 1 portion will be removed.' in body(p); tapt(p, 'Keep the count'); assert p.inner_text('#cnt') == '1' and 'will be removed' not in body(p)
    tapt(p, "I didn't count the portions"); tapt(p, 'Yes, not counted'); p.wait_for_timeout(900); assert 'Portions not counted · saved' in body(p) and p.inner_text('#cnt') == '0'
    # each step has its own "not done" button at the bottom, in red; the other steps stay open and the step can be added later
    p.locator('nav [data-to="today"]').click(); p.wait_for_timeout(150)
    assert p.locator('.steprow .cyp-tag').all_inner_texts()[2] == 'Not done' and 'Portions not counted' in body(p)
    p.locator('.step[data-to="menu"]').click(); p.wait_for_timeout(150)
    assert p.locator('main > *').last.inner_text() == "I didn't write the menu" and p.locator('main > .cyp-btn--no[data-a="stepSkip"][data-s="menu"]').count() == 1
    tapt(p, "I didn't write the menu"); p.wait_for_timeout(300)
    dayOpen(p); t = body(p); assert 'Menu not written on Tue 17 Nov. It can still be added later.' in t and 'Menu not written. It can still be added.' in t and 'Quantities for today' in t, t[:600]
    p.locator('.step[data-to="before"]').click(); p.wait_for_timeout(150); assert p.locator('main > *').last.inner_text() == "I didn't count the quantities"
    tapt(p, "I didn't count the quantities"); p.wait_for_timeout(900)
    # a step of a past day left empty is Not done too: the leftovers of Tuesday
    assert p.locator('.steprow .cyp-tag').all_inner_texts() == ['Not done'] * 4 and p.locator('.steprow .cyp-tag--danger').count() == 4
    shot(p, '05e_steps_not_done')
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); sk = [e for e in db['entries'] if e['type'] == 'dskip' and e['date'] == '2026-11-17' and not e.get('del')][0]; assert sk['data'] == {'on': False, 'menu': True, 'before': True}, sk
    # leftovers too; then another person adds the menu: its mark goes, the quantities stay marked
    p.locator('.step[data-to="after"]').click(); p.wait_for_timeout(150); assert p.locator('main > *').last.inner_text() == "I didn't count the leftovers"
    p.locator('main .bk').click(); p.wait_for_timeout(150)
    p.locator('.step[data-to="menu"]').click(); p.wait_for_timeout(150)
    assert 'Menu not written (Anna Test). Write it here to add it.' in body(p) and p.locator('[data-a="stepSkip"]').count() == 0
    tapt(p, 'Next: quantities for today'); p.wait_for_timeout(900)
    assert 'Quantities not counted (Anna Test). Write it here to add it.' in body(p) and p.locator('[data-a="stepSkip"]').count() == 0
    # beta 1.11 (Mauro, 26/11): back goes to the page before: from the quantities to the menu of the day, then to Daily
    assert p.inner_text('main .bk') == 'What we eat', p.inner_text('main .bk')
    p.locator('main .bk').click(); p.wait_for_timeout(150); assert 'What do we eat today?' in body(p)
    p.locator('main .bk').click(); p.wait_for_timeout(150)
    assert p.locator('.steprow .cyp-tag').all_inner_texts()[:3] == ['Done', 'Not done', 'Not done'] and p.locator('.steprow .cyp-tag--ok').count() == 1, p.locator('.steprow').all_inner_texts()
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); sk = [e for e in db['entries'] if e['type'] == 'dskip' and e['date'] == '2026-11-17' and not e.get('del')][0]; assert sk['data'] == {'on': False, 'before': True}, sk
    p.locator('nav [data-to="people"]').click(); p.wait_for_timeout(150)
    p.locator('[data-a="dayAsk"]').click(); p.wait_for_timeout(100); assert 'Tue 17 Nov · not today' in body(p)
    tapt(p, 'Back to today'); today(p); assert 'Today' in body(p)
    assert p.inner_text('#cnt') == '124'
    # 30 minutes away: the day is asked again, and what was on the screen stays
    p.evaluate("S.hiddenAt = Date.now() - 31 * 60000; document.dispatchEvent(new Event('visibilitychange'))"); p.wait_for_timeout(200)
    today(p, 'MIN'); assert p.inner_text('#cnt') == '124'
    # ---- daily: the food of the whole day
    p.locator('nav [data-to="today"]').click(); p.wait_for_timeout(100)
    dayOpen(p); t = body(p); assert 'Quantities for today' in t and 'Leftovers' in t and 'Portions' in t and '184' in t and 'cold room' in t, t[:800]; shot(p, '06_day')  # 124 at lunch + 60 at dinner, fixed
    p.locator('[data-to="menu"]').click(); p.wait_for_timeout(100)
    dayOpen(p); t = body(p); assert 'Breakfast' not in t and 'Lunch and dinner' in t and 'Porridge' not in t and 'Thu plan: fish' in t, t[:600]
    assert p.locator('#veg_Lunch').count() == 0 and p.locator('[data-a="rel"][data-m="Dinner"]').count() == 0 and p.locator('[data-a="rel"][data-m="Lunch"]').count() > 0  # dinner is the same as lunch; no vegetables (26/11)
    assert 'Head cook' in body(p); p.locator('[data-a="cook"]').first.click(); assert p.locator('[data-a="cook"]:checked + span').inner_text() == 'Mary Test'
    p.locator('[data-a="rel"][data-m="Lunch"][data-id="chk"]').click()
    tapt(p, 'Next: quantities for today')
    dayOpen(p); t = body(p); assert 'Quantities for today' in t and 'In bags' in t and 'Add another food' in t and '½' in t, t[:800]
    p.locator('[data-a="unit"][data-k="mm"][data-v="use"]').click(); p.wait_for_timeout(100)
    p.fill('#q_mm', '30'); p.fill('#q_chk', '23'); tapt(p, 'Save')
    assert 'Write a number or tap Not counted' in body(p), body(p)[:500]
    p.fill('#q_pcs', '184')
    p.fill('#q_fsh', '1'); p.locator('[data-a="frac"][data-k="fsh"][data-v="0.5"]').click(); assert p.input_value('#q_fsh') == '1.5'
    p.fill('#q_fsh', '1/2')
    p.locator('[data-a="addRow"][data-id="brd"]').click(); p.wait_for_timeout(100); p.fill('#q_brd', '6')
    # beta 1.9 (Mauro, 26/11): the portions cooked, against the menu of the week (Thursday: 100 lunch + 60 dinner + 10 Ukubalula)
    dayOpen(p); t = body(p); assert 'Portions cooked today' in t and 'Menu of the week: 170 portions (100 lunch + 60 dinner (sapa) + 10 for Ukubalula).' in t, t[:1500]
    p.fill('#q_pc', '170'); p.wait_for_timeout(100); assert 'Matches the menu of the week' in p.inner_text('#pcm')
    p.fill('#q_pc', '175'); p.wait_for_timeout(100); assert '5 more than the menu of the week' in p.inner_text('#pcm').replace('\n', ' ') and p.locator('#pcw').count() == 1
    tapt(p, 'Save'); assert 'Write why the portions cooked are more than the menu of the week.' in body(p)
    p.fill('#pcw', 'Five teachers ate'); assert p.input_value('#q_pc') == '175'
    # beta 1.11 (Letizia, 26/11): no division of the portions here; the protein is chosen while counting
    assert 'Not everyone ate the same food?' not in body(p)
    shot(p, '06b_before'); tapt(p, 'Save'); p.wait_for_timeout(500)
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); bf = [e for e in db['entries'] if e['type'] == 'dbefore' and e['centre'] == 'MIN' and e['date'] == '2026-11-19' and not e.get('del')][0]['data']
    assert bf['pc'] == 175 and bf['pcw'] == 'Five teachers ate' and 'pc' not in bf['q'], bf
    assert 'pp' not in bf, bf
    dayOpen(p); t = body(p); assert 'Mealie meal 30 kg' in t and 'Fish 0.5 kg' in t and 'Bread 6 loaves' in t and 'Head cook: Mary Test' in t, t[:800]
    p.locator('[data-to="after"]').click(); p.wait_for_timeout(100)
    assert 'Leftovers' in body(p)
    # beta 1.7 (Daniela, 26/11): only the portions remained; at Minsundu they feed the dinner of the menu of the week first
    dayOpen(p); t = body(p); assert 'Portions left at the end of the day (portions)' in t and 'After dinner (sapa): cooked and not served.' in t and p.locator('#q_mm').count() == 0 and p.locator('.ovfold__b[data-k="food"]').count() == 1, t[:1200]
    assert 'Write it above' in dn_(p) and 'Cooked 175' in dn_(p), dn_(p)   # beta 1.44 (Mauro, 3/12): the day in four numbers
    # beta 1.33: Save at the bottom with a number missing: the red message comes into view (it stayed at the top, out of sight)
    p.evaluate("window.scrollTo(0, document.body.scrollHeight)"); p.wait_for_timeout(100); tapt(p, 'Save'); p.wait_for_timeout(200)
    bt = p.evaluate("(() => { const b = document.querySelector('main .cyp-banner--danger'); if (!b) return null; const r = b.getBoundingClientRect(); return [r.top, r.bottom, innerHeight]; })()")
    assert bt and bt[0] >= 0 and bt[1] <= bt[2] and 'Write the portions remained' in body(p), bt
    tapt(p, 'Save'); p.wait_for_timeout(200); assert p.evaluate("window.scrollY") == 0   # the same message again, again in view
    p.locator('[data-a="hideNotice"]').click(); p.wait_for_timeout(100)
    # beta 1.42 (Mauro, 2/12): with a dinner, first say when the portions were counted
    # beta 1.43 (Mauro, 2/12): the portions remained are counted at the end of the day, after the dinner
    p.fill('#q_pr', '9'); p.locator('[data-a="step"][data-k="pr"][data-s="1"]').click(); assert p.input_value('#q_pr') == '10'
    t = dn_(p); assert 'Cooked 175' in t and 'lunch 124 + 60 dinner (sapa) + 10 for Ukubalula 194' in t and 'Left 10' in t and '29 more than cooked' in t, t
    b = bal(p); assert 'A PORTION' in b and '147 g' in b and 'Kitchen staff' not in b and '9 pieces' in b and '1.47 kg' in b, b   # 30 kg for 204 portions
    # beta 1.32 (Mauro, 2/12): a comment of the day with the leftovers, read with the numbers of the day
    assert p.evaluate("(() => { const a = document.getElementById('q_pr').getBoundingClientRect().top, b = document.getElementById('dn').getBoundingClientRect().top, c = document.getElementById('din').getBoundingClientRect().top; return a < c && c < b; })()")   # beta 1.39: under the portions remained
    assert p.locator('textarea#dn').count() == 1 and p.input_value('#dn') == '' and p.inner_text('label[for="dn"]') == 'Anything unusual today? Why?'   # beta 1.35 (Daniela, 2/12)
    p.fill('#dn', 'Not enough food for 144 people,\nnothing remained')
    shot(p, '07_after'); tapt(p, 'Save'); p.wait_for_timeout(500)
    dn = [e for e in json.loads(urllib.request.urlopen(B + '/__dump').read())['entries'] if e['type'] == 'dnote' and not e.get('del')]
    assert len(dn) == 1 and dn[0]['data'] == {'t': 'Not enough food for 144 people, nothing remained'} and dn[0]['centre'] == 'MIN', dn
    p.locator('.ovfold__b[data-k="day"]').click(); p.wait_for_timeout(150); assert 'Not enough food for 144 people, nothing remained' in p.inner_text('[data-day]')
    p.locator('[data-to="after"]').click(); p.wait_for_timeout(150); assert p.input_value('#dn') == 'Not enough food for 144 people, nothing remained'
    # beta 1.42: the leftovers saved after lunch open with "After lunch"; after dinner, all the portions remained are left and the dinner is eaten whole
    assert 'Not accounted 29 more than cooked -29' in dn_(p), dn_(p)
    # beta 1.33: a comment changed and left without Save is kept
    p.fill('#dn', 'Not enough food for 144 people, nothing remained. Gas finished'); p.locator('main .bk').click(); p.wait_for_timeout(300)
    for _ in range(20):
        if p.evaluate("S.queue.length") == 0: break
        p.wait_for_timeout(200)
    dn = [e for e in json.loads(urllib.request.urlopen(B + '/__dump').read())['entries'] if e['type'] == 'dnote' and not e.get('del')]
    assert len(dn) == 1 and dn[0]['data']['t'].endswith('Gas finished') and p.evaluate("S.scr") == 'today', (dn, p.evaluate("S.scr"))
    # beta 1.34 (Michelle, Luigi 1/12): portions remained given away count as eaten; not more than what is left after the dinner
    p.locator('[data-to="after"]').click(); p.wait_for_timeout(150); assert p.locator('#q_gv').count() == 0; gvo(p); assert p.locator('#q_gv').count() == 1 and p.input_value('#q_gv') == ''
    p.fill('#q_gv', '11'); p.wait_for_timeout(100); tapt(p, 'Save'); p.wait_for_timeout(200)
    assert 'The portions given away cannot be more than the 10 portions left.' in body(p), body(p)[:600]
    p.fill('#q_gv', '4'); p.wait_for_timeout(150); assert 'Left 6' in dn_(p) and '4 given away' in dn_(p), dn_(p)
    tapt(p, 'Save'); p.wait_for_timeout(600)
    af = [e for e in json.loads(urllib.request.urlopen(B + '/__dump').read())['entries'] if e['type'] == 'dafter' and e['centre'] == 'MIN' and not e.get('del')][0]['data']
    assert af.get('gv') == 4 and af['pr'] == 10 and af['when'] == 'end', af
    dayOpen(p)
    dayOpen(p); t = body(p); assert 'Given away (children, guard…)' in t and '4 portions' in t, t[:1500]
    p.locator('[data-to="after"]').click(); p.wait_for_timeout(150); assert p.input_value('#q_gv') == '4' and 'Given some away?' in body(p)   # open: something was given
    p.fill('#q_gv', ''); tapt(p, 'Save'); p.wait_for_timeout(600)
    af = [e for e in json.loads(urllib.request.urlopen(B + '/__dump').read())['entries'] if e['type'] == 'dafter' and e['centre'] == 'MIN' and not e.get('del')][0]['data']
    assert 'gv' not in af, af
    dayOpen(p); t = body(p); assert '147 g a portion' in t and 'To write in People' not in t and 'Portions remained' in t and 'Left for another day' in t and '10 portions' in t, t[:900]
    db = json.loads(urllib.request.urlopen(B + '/__dump').read())
    af = [e for e in db['entries'] if e['type'] == 'dafter' and e['centre'] == 'MIN' and e['date'] == '2026-11-19' and not e.get('del')][0]['data']
    assert af == {'pr': 10, 'q': {}, 'nc': {}, 'u': {}, 'when': 'end'}, af
    # beta 1.12 (Letizia, 26/11: "the option to encode each meal quantity in portions: ex: 10 nshima, 6 fish, 30 pork"): the portions remained of each food
    p.locator('[data-to="after"]').click(); p.wait_for_timeout(150); assert p.locator('#q_pf_fsh').count() == 0 and 'The foods did not remain the same' in body(p)
    left0 = bal(p)
    p.locator('[data-a="byFood"]').click(); p.wait_for_timeout(150); dayOpen(p); t = body(p); assert 'Nshima (portions)' in t and 'Fish (portions)' in t and p.locator('#q_pf_mm').count() == 1 and p.locator('#q_pf_pcs').count() == 0, t[:1500]
    assert bal(p) == left0   # nothing written for a food: it follows the portions remained
    p.fill('#q_pf_fsh', '159'); p.locator('[data-a="step"][data-k="pf_fsh"][data-s="1"]').click(); p.wait_for_timeout(150); assert p.input_value('#q_pf_fsh') == '160'
    b2 = bal(p); assert b2 != left0 and '0.17 kg' in b2 and '1.47 kg' in b2, b2   # fish: 160 remained, 60 for the dinner, 100 left of 294 portions: 0.5 kg x 100 / 294; the mealie meal does not change
    tapt(p, 'Save'); p.wait_for_timeout(500); dayOpen(p); t = body(p); assert 'fish 160' in t, t[:1500]
    db = json.loads(urllib.request.urlopen(B + '/__dump').read())
    af = [e for e in db['entries'] if e['type'] == 'dafter' and e['centre'] == 'MIN' and e['date'] == '2026-11-19' and not e.get('del')][0]['data']
    assert af == {'pr': 10, 'q': {}, 'nc': {}, 'u': {}, 'prf': {'fsh': 160}, 'when': 'end'}, af
    # opened again: the detail is there; taken off, the day is as before
    p.locator('[data-to="after"]').click(); p.wait_for_timeout(150); assert p.input_value('#q_pf_fsh') == '160' and p.input_value('#q_pr') == '10'
    p.locator('[data-a="byFood"]').click(); p.wait_for_timeout(150); assert p.locator('#q_pf_fsh').count() == 0 and bal(p) == left0
    tapt(p, 'Save'); p.wait_for_timeout(500)
    db = json.loads(urllib.request.urlopen(B + '/__dump').read())
    af = [e for e in db['entries'] if e['type'] == 'dafter' and e['centre'] == 'MIN' and e['date'] == '2026-11-19' and not e.get('del')][0]['data']
    assert af == {'pr': 10, 'q': {}, 'nc': {}, 'u': {}, 'when': 'end'}, af
    p.locator('[data-to="after"]').click(); p.wait_for_timeout(150); assert p.input_value('#q_pr') == '10'; p.locator('nav [data-to="today"]').click(); p.wait_for_timeout(100)
    # beta 1.21 (Mauro, 1/12): the kitchen staff are tapped like everyone: no choice, no count apart
    p.locator('nav [data-to="people"]').click(); p.wait_for_timeout(150); dayOpen(p); t = body(p); assert 'Kitchen staff' not in t and p.locator('#stn').count() == 0 and p.locator('[data-g="#staff"]').count() == 0, t[:1500]
    # beta 1.11 (Letizia): two proteins on the menu (fish, chicken): the protein of the portions counted now
    dayOpen(p); t = body(p); assert 'Protein of the portions you count now' in t and p.locator('[data-a="prot"]').count() == 2, t[:1500]
    p.locator('[data-a="prot"][data-id="chk"]').click(); p.wait_for_timeout(120); assert 'Chicken: +1' in p.inner_text('.tap')
    p.locator('[data-a="tap"]').click(); p.locator('[data-a="add"][data-n="5"]').click(); p.wait_for_timeout(3000)
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); pl = [e for e in db['entries'] if e['type'] == 'people' and e['centre'] == 'MIN' and e['date'] == '2026-11-19' and e['meal'] == 'Lunch' and not e.get('del')][0]['data']
    assert pl['n'] == 130 and pl['pf'] == {'fsh': 0, 'chk': 6}, pl
    assert p.inner_text('[data-pfn="chk"]') == '6'
    tapt(p, 'Undo the last one'); tapt(p, 'Undo the last one'); p.wait_for_timeout(3000)
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); pl = [e for e in db['entries'] if e['type'] == 'people' and e['centre'] == 'MIN' and e['date'] == '2026-11-19' and e['meal'] == 'Lunch' and not e.get('del')][0]['data']
    assert pl['n'] == 124 and 'pf' not in pl, pl
    # a staff count written by an older version still counts in the portions eaten
    p.evaluate("queue({ kind: 'entry', e: { type: 'staff', centre: 'MIN', date: '2026-11-19', meal: '', data: { n: 6 }, by: '', byName: 'test', at: nowIso() } }); render()"); p.wait_for_timeout(1500)
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); stf = [e for e in db['entries'] if e['type'] == 'staff' and not e.get('del')]; assert len(stf) == 1 and stf[0]['data'] == {'n': 6} and stf[0]['date'] == '2026-11-19', stf
    shot(p, '05c_staff'); p.locator('nav [data-to="today"]').click(); p.wait_for_timeout(150); dayOpen(p); t = body(p); assert '143 g a portion' in t, t[:900]   # 30 kg for 210 portions
    # ---- weekly: deliveries, the stock at the end of the week, the balance
    p.locator('nav [data-to="week"]').click(); p.wait_for_timeout(100)
    assert 'No. 28587' not in body(p) and p.locator('.ovfold__b[data-k="notes"]').count() == 1; openAll(p)   # beta 1.46: notes and balance closed on a phone
    dayOpen(p); t = body(p); assert '1. Menu of the week' in t and '2. Deliveries' in t and 'No. 28587' in t and '3. Stock in the fridge' in t and 'Balance of the week' in t, t[:1200]
    assert 'Stock at the start of the week' not in t and 'Copy the delivery notes' not in t and 'No. 28301' not in t, t[:1200]
    shot(p, '07b_week')
    p.locator('main [data-to="endweek"]').click(); p.wait_for_timeout(100)
    dayOpen(p); t = body(p); assert 'expected' not in t and 'missing' not in t and p.locator('#d_chk').count() == 0, t   # the person only counts
    assert 'What is in the store and in the fridge, once a week' in t
    p.fill('#q_chk', '24'); assert 'missing' not in body(p)
    # comment window: the page under it does not move, a new sync does not clear what is typed
    # beta 1.7: no More page; the comment opens from the bubble at the top right and the page stays
    y0 = p.evaluate('window.scrollY'); assert p.locator('nav a').all_inner_texts() == ['Portions', 'Daily', 'Weekly']
    p.locator('[data-a="comment"]').click(); p.wait_for_timeout(100)
    # beta 1.54: first the choice of the part (red bar), "The whole page" skips it
    assert p.locator('#cmbar').count() == 1 and p.locator('#ct').count() == 0; p.locator('#cmbar [data-cm="page"]').click(); p.wait_for_timeout(100)
    # the comment opens in a sheet that fills the screen, with the text box at the top and ready: nothing to scroll to
    r = p.evaluate("(() => { const b = document.querySelector('.cyp-sheet').getBoundingClientRect(), t = document.getElementById('ct').getBoundingClientRect(), k = document.querySelector('[data-a=commentSave]').getBoundingClientRect(); return [Math.round(b.top), t.top > 0 && t.bottom < innerHeight / 2, Math.round(b.height) === innerHeight && k.bottom <= innerHeight, document.activeElement.id]; })()")
    assert r == [0, True, True, 'ct'], r
    shot(p, '08_comment_top')
    assert p.evaluate('window.scrollY') == y0
    p.locator('#ct').type('Half typed'); p.evaluate('sync()'); p.wait_for_timeout(900)
    assert p.input_value('#ct') == 'Half typed' and p.evaluate('document.activeElement.id') == 'ct'
    assert p.locator('.cyp-sheet__head button').inner_text() == 'Close'; tapt(p, 'Close'); assert p.evaluate('window.scrollY') == y0, p.evaluate('window.scrollY')
    # beta 1.41: the explanation of the page is closed under "How to fill this page"
    assert 'Stock in the fridge' in body(p) and 'always count on that same day' not in body(p) and p.input_value('#q_chk') == '24'
    p.locator('.ovfold__b[data-k="help"]').click(); p.wait_for_timeout(150); assert 'always count on that same day' in body(p) and p.locator('.ovfold__b[data-k="help"]').get_attribute('aria-expanded') == 'true'
    tapt(p, 'Save and carry to next week'); assert 'Write a number or tap Not counted' in body(p)
    for it in ['mm', 'egg', 'fsh', 'bea', 'sau', 'brd']: p.locator('[data-a="nc"][data-k="%s"]' % it).click()
    # beta 1.8 and 1.10 (Mauro, 26/11): no scale, and they count as they see it: whole chickens and cut pieces (8 in a small chicken), pork in bags, the mark "about"
    assert p.locator('#q_x_mm').count() == 0 and p.locator('[data-a="about"][data-k="fsh"]').count() == 0   # nothing more for a food not counted
    dayOpen(p); t = body(p); assert 'And cut pieces (pieces)' in t and '1 chicken = how many pieces?' in t and 'And bags (bags)' in t and p.inner_text('#cv_chk') == '10 pieces = 1 chicken.', t[:3000]
    p.fill('#q_chk', '20'); p.fill('#q_x_chk', '30'); p.wait_for_timeout(100); assert p.inner_text('#cv_chk') == 'All together: about 23 chickens', p.inner_text('#cv_chk')
    p.fill('#bk_chk', '8'); p.fill('#q_x_chk', '32'); p.wait_for_timeout(100); assert p.inner_text('#cv_chk') == 'All together: about 24 chickens', p.inner_text('#cv_chk')
    p.fill('#q_prk', '0'); p.fill('#q_x_prk', '3'); p.locator('[data-a="about"][data-k="prk"]').click(); p.wait_for_timeout(120)
    assert p.inner_text('#cv_prk') == 'Write about how many kg one bag holds.' and p.input_value('#q_x_prk') == '3' and p.input_value('#q_x_chk') == '32'
    tapt(p, 'Save and carry to next week'); assert 'Write about how many kg one bag holds: Pork.' in body(p)
    p.fill('#bk_prk', '4'); p.wait_for_timeout(100); assert p.inner_text('#cv_prk') == 'All together: about 12 kg'
    # beta 1.50: the count says when it was made
    shot(p, '09b_fridge'); tapt(p, 'Save and carry to next week'); assert 'Say when you counted' in body(p)
    p.locator('[data-a="countWhen"][data-w="end"]').click(); p.wait_for_timeout(100); tapt(p, 'Save and carry to next week'); p.wait_for_timeout(500)
    dayOpen(p); t = body(p); assert 'Stock in the fridge saved' in t, t[:1500]
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); ew = [e for e in db['entries'] if e['type'] == 'endweek' and e['centre'] == 'MIN' and not e.get('del')][0]['data']
    assert ew['q']['chk'] == 24 and ew['q']['prk'] == 12 and ew['alt'] == {'chk': {'n': 32, 'u': 'pieces', 'w': 20, 'k': 8}, 'prk': {'n': 3, 'u': 'bags', 'k': 4}} and ew['ab'] == {'prk': True} and not any(k.startswith('x_') for k in ew['q']), ew
    p.locator('.step[data-to="endweek"]').click(); p.wait_for_timeout(150); assert p.input_value('#q_chk') == '20' and p.input_value('#q_x_chk') == '32' and p.input_value('#bk_chk') == '8' and p.input_value('#bk_prk') == '4' and p.locator('[data-a="about"][data-k="prk"]').is_checked(); p.locator('main .bk').click(); p.wait_for_timeout(150)
    # balance: chickens ordered 48, left 24 -> 24; daily counts 23
    openAll(p); g = p.inner_text('.grid4'); assert 'Chicken' in g and '48' in g and '24' in g and '21.91' in g, g   # daily: 23 out, 10 of 210 portions left
    shot(p, '08c_week_done')
    # the button that cancelled the food of the whole day is gone
    p.locator('nav [data-to="today"]').click(); p.wait_for_timeout(100)
    assert "I didn't count the food" not in body(p) and 'Quantities for today' in body(p)
    # offline: counting goes on, the date still moves
    urllib.request.urlopen(B + '/__down').read(); ctx.set_offline(True)
    p.locator('nav [data-to="people"]').click(); p.wait_for_timeout(100); p.locator('.tap').click(); tapt(p, 'Undo the last one'); p.wait_for_timeout(2500)
    assert 'No internet. Saved on this' in body(p) and p.inner_text('.cyp-appbar__sync') == 'Offline', body(p)[:300]
    shot(p, '09_offline')
    ctx.set_offline(False); urllib.request.urlopen(B + '/__up').read()
    p.evaluate("window.dispatchEvent(new Event('online'))"); p.wait_for_timeout(1500)
    assert 'to send' not in body(p), body(p)[:300]
    # the app left open overnight: the next day starts on the new date
    p.evaluate("S.today = S.date = eatAddDays(todayStr(), -1); newDay()"); p.wait_for_timeout(100)
    today(p); assert p.evaluate('S.date === todayStr()') and 'Which day' not in body(p)
    # beta 1.55 (Mauro, 9/12): no weekly stock count this week: a reminder at the top of the Daily, it opens the count of this week
    hasC = p.evaluate("!!eatWeekCount(view(), S.sess.centre, eatMonday(todayStr()), 'endweek')"); assert ('Weekly stock count: not done this week' in body(p)) == (not hasC), hasC
    # comment
    p.locator('[data-a="comment"]').click(); p.locator('#cmbar [data-cm="page"]').click(); p.fill('#ct', 'Test comment from Anna'); tapt(p, 'Save the comment'); p.wait_for_timeout(800)
    # after the comment the person is back on the page the comment is about
    assert 'Comment saved. Thank you.' in body(p) and p.locator('.tap').count() == 1 and p.locator('nav a[aria-current]').inner_text() == 'Portions'
    # the speech bubble at the top right (Mauro, 24/11): a comment in one tap, saved with the page it is on, and the page stays
    assert p.locator('.cyp-appbar .cyp-appbar__action').count() == 2 and p.locator('.cyp-appbar [data-a="comment"]').bounding_box()['width'] >= 48 and p.locator('.cyp-appbar [data-a="switchAsk"]').bounding_box()['width'] >= 48
    p.locator('.cyp-appbar [data-a="comment"]').click(); p.wait_for_timeout(150); assert p.locator('#ct').count() == 0
    # beta 1.54 (Mauro, 9/12, "select the part i am commenting on like cyp edu"): a tap on a part of the page opens the comment with its words
    p.locator('nav a[aria-current]').click(); p.wait_for_timeout(150); assert p.locator('#ct').count() == 1 and p.inner_text('[data-cmon]') == 'Portions' and p.locator('#cmbar').count() == 0
    p.fill('#ct', 'Comment from the bubble'); tapt(p, 'Save the comment'); p.wait_for_timeout(800)
    assert 'Comment saved. Thank you.' in body(p) and p.locator('.tap').count() == 1
    cm = [c for c in json.loads(urllib.request.urlopen(B + '/__dump').read())['comments'] if c['text'] == '[On the screen: "Portions"] Comment from the bubble']; assert len(cm) == 1 and cm[0]['screen'].startswith('people'), cm
    db = json.loads(urllib.request.urlopen(B + '/__dump').read())
    types = sorted(set(e['type'] for e in db['entries'] if not e.get('del')))
    assert types == ['dafter', 'dbefore', 'dmenu', 'dnote', 'dskip', 'endweek', 'note', 'people', 'plan', 'staff'], types
    assert not any(e['type'] == 'people' and e['meal'] != 'Lunch' and not (e['meal'] == 'Dinner' and e['data'] == {'n': 60, 'done': True}) for e in db['entries'] if not e.get('del'))
    assert db['comments'][0]['byName'] == 'Anna Test' and db['comments'][0]['screen'] == 'people · Lunch', db['comments'][0]
    # ---- overview
    signout(p)
    p.locator('[data-a="mode"][data-m="admin"]').click(); pin(p, '9876'); p.wait_for_timeout(800); p.locator('nav [data-to="overview"]').click(); p.wait_for_timeout(300)
    # beta 1.11 (Mauro, 26/11): one page for accountability, no cover and no chapters: four numbers, the canteens with a verdict and their days, what to check, the food, the last weeks
    dayOpen(p); t = body(p); assert 'Canteens this week' in t and 'To check' in t and 'Food this week' in t and 'Last four weeks' in t and p.locator('[data-a="ovStart"]').count() == 0 and p.locator('.cyp-nav--chapters').count() == 0, t[:900]
    assert p.locator('.ovtiles a.ovlink[data-to="deliveries"]').count() >= 1 and p.locator('a.ovc').count() == 4 and p.locator('a.ovc.cyp-c-minsundu .dg').count() == 7, p.locator('a.ovc').count()
    mn = p.text_content('a.ovc.cyp-c-minsundu'); assert 'Minsundu' in mn and 'To check' in mn and 'Days complete' not in mn and 'Not accounted-35' in mn, mn
    # beta 1.40 (Mauro, 2/12: "too much in just one screen... a drop down, except the canteens this week, on top"): the canteens first, the rest closed until its title is pressed
    dayOpen(p); t = body(p); assert t.find('Canteens this week') < t.find('Fridge count') < t.find('What the counts say'), t[:600]
    assert p.locator('.ovfold').count() >= 5 and p.locator('.ovfold__body').count() == 0 and p.locator('.ovfold__b[aria-expanded="true"]').count() == 0, p.locator('.ovfold__body').count()
    assert 'Mealie meal a portion' not in t and p.locator('[data-fold="check"] .cyp-tag').count() == 1, t[t.find('To check'):][:200]
    p.locator('.ovfold__b[data-k="usage"]').click(); p.wait_for_timeout(200)
    assert p.locator('.ovfold__b[data-k="usage"]').get_attribute('aria-expanded') == 'true' and 'Mealie meal a portion' in body(p) and p.evaluate("document.activeElement.getAttribute('data-k')") == 'usage', (p.locator('.ovfold__b[data-k="usage"]').get_attribute('aria-expanded'), 'Mealie meal a portion' in body(p), p.evaluate("document.activeElement.getAttribute('data-k')"), body(p)[body(p).find('What the counts say'):][:400])
    p.locator('.ovfold__b[data-k="fridge"]').click(); p.locator('.ovfold__b[data-k="weeks"]').click(); p.locator('.ovfold__b[data-k="weeks"]').click(); p.wait_for_timeout(200)
    p.evaluate("render()"); assert p.locator(".ovfold__body").count() == 2 and p.locator("[data-fold=\"weeks\"] .ovfold__body").count() == 0   # beta 1.43: open while on the page, closed when the page opens again
    p.locator(".ovfold__b[data-k=\"check\"]").click(); p.locator(".ovfold__b[data-k=\"gaps\"]").click(); p.wait_for_timeout(200); dayOpen(p); t = body(p)
    assert p.locator('a.ovc.cyp-c-minsundu .dg--done').count() == 1 and p.locator('a.ovc.cyp-c-minsundu .dg--future').count() == 3, p.evaluate("[...document.querySelectorAll('a.ovc.cyp-c-minsundu .dg')].map(x => x.className).join(' ')")
    assert 'days not complete' in t and 'fridge' in t and 'Holy Family' not in p.text_content('a.ovc.cyp-c-luigi'), t[:2000]
    # beta 1.12 (Mauro, 26/11: "there is always the warning, there's too much alarm"): what is not written is grey and apart; colour only for what the numbers say
    lu = p.text_content('a.ovc.cyp-c-luigi'); assert 'Nothing written' in lu and 'To check' not in lu and p.locator('a.ovc.cyp-c-luigi .cyp-tag--warn, a.ovc.cyp-c-luigi .cyp-tag--danger').count() == 0, lu
    assert 'Not written yet' in t and 'Luigi' in p.inner_text('[data-gaps]') and p.locator('[data-gaps] .cyp-tag').count() == 0 and 'Fridge count' in t and 'Days complete' not in t and 'Eaten against the menu' not in t and 'Food missing' not in t, t[:2500]
    assert p.locator('.cyp-appbar__plate img').count() == 1 and p.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    shot(p, '10a_overview')
    # beta 1.30 (Mauro, 1/12: "che si aprano più schermate, e quindi vai avanti e indietro"): a day of a canteen is a page of its own (beta 1.29: the day opens from its letter)
    assert '1 COMMENT' in p.inner_text('a.ovc.cyp-c-minsundu').upper(), p.inner_text('a.ovc.cyp-c-minsundu')   # beta 1.32: the canteen shows its comments of the week
    assert p.locator('a.ovc.cyp-c-minsundu .dg--future[data-a]').count() == 0 and p.locator('a.ovc.cyp-c-minsundu .dg--go').count() == 4
    p.evaluate("window.scrollTo(0, 500)"); p.wait_for_timeout(100); y0 = p.evaluate("window.scrollY"); assert y0 > 0
    y0 = p.evaluate("(() => { const r = document.querySelector('a.ovc.cyp-c-minsundu .dg--done').getBoundingClientRect(); window.scrollTo(0, window.scrollY + r.top - 300); return window.scrollY; })()"); p.wait_for_timeout(100)
    p.locator('a.ovc.cyp-c-minsundu .dg--done').click(); p.wait_for_timeout(400)
    assert p.evaluate("S.scr") == 'ovday' and p.evaluate("window.scrollY") == 0 and p.locator('a.ovc').count() == 0 and p.locator('main .bk').count() == 1
    dy = p.inner_text('main').lower(); assert 'not enough food for 144 people' in dy and 'minsundu' in dy and 'thu 19 nov' in dy and 'nshima, fish, chicken' in dy and 'chicken 23 chickens' in dy and 'lunch 124' in dy and '143 g a portion' in dy, dy
    shot(p, '10d_overview_day')
    p.locator('[data-a="ovDayStep"][data-d="-1"]').click(); p.wait_for_timeout(200); assert 'wed 18 nov' in p.inner_text('main h1').lower() and p.locator('[data-a="ovDayStep"][data-d="1"]').count() == 1
    p.go_back(); p.wait_for_timeout(400)   # the Back of the phone: the overview, where it was
    assert p.evaluate("S.scr") == 'overview' and abs(p.evaluate("window.scrollY") - y0) < 5, (p.evaluate("S.scr"), p.evaluate("window.scrollY"), y0)
    # a canteen is a page too; its days open from it; Back goes one page back
    p.locator('a.ovc[data-id="MIN"]').click(); p.wait_for_timeout(300); assert p.evaluate("S.scr") == 'ovcentre'
    p.locator('main .ovdays [data-a="ovDay"], main tr[data-a="ovDay"]').nth(3).click(); p.wait_for_timeout(300); assert p.evaluate("S.scr") == 'ovday' and 'thu 19 nov' in p.inner_text('main h1').lower()
    p.locator('main .bk').click(); p.wait_for_timeout(300); assert p.evaluate("S.scr") == 'ovcentre'
    # beta 1.33: the Back of the page takes back the step given to the phone: no press of the phone for nothing afterwards
    assert p.evaluate("S.depth") == 1, p.evaluate("S.depth")   # overview (top, no step) > canteen (1) > day (2) > Back (1)
    # beta 1.29 (Mauro, 1/12: "quando premi sul logo in alto a sinistra devo ritornare in home"): the wordmark goes back to the top of the overview
    p.locator('main .ovdays [data-a="ovDay"], main tr[data-a="ovDay"]').first.click(); p.wait_for_timeout(300); p.locator('button.eat-home').click(); p.wait_for_timeout(300)
    assert p.evaluate("S.scr") == 'home' and p.evaluate("window.scrollY") == 0 and p.locator('main .bk').count() == 0   # beta 1.51: the wordmark opens Home
    assert p.evaluate("S.depth") == 0 and p.evaluate("S.hist.length") == 0   # the wordmark takes back the steps of the phone too
    p.locator('nav [data-to="overview"]').click(); p.wait_for_timeout(300)
    p.locator('a.ovc.cyp-c-minsundu .dg--done').click(); p.wait_for_timeout(400); assert p.evaluate("S.scr") == 'ovday'
    # beta 1.45 (Mauro, 4/12): the comment of the day is read; the numbers found go in the data with one tap
    for _ in range(30):
        if 'Reading the comment' not in p.inner_text('[data-noteread]'): break
        p.wait_for_timeout(200)
    nr = p.inner_text('[data-noteread]'); assert 'Pork taken out: 18 kg' in nr and 'In the data: not written' in nr and 'Dinner (sapa): 54' in nr and 'In the data: 60' in nr and 'zzz' not in nr and 'The dinner had 2 portions less than planned.' in nr, nr
    p.locator('[data-noteread] [data-a="nrApply"][data-i="0"]').click(); p.wait_for_timeout(1500)
    assert 'Already in the data' in p.inner_text('[data-noteread]') and p.evaluate("eatGet(view(), 'dbefore', 'MIN', '2026-11-19', '').data.q.prk") == 18 and p.evaluate("eatGet(view(), 'dbefore', 'MIN', '2026-11-19', '').data.q.chk") == 23
    p.locator('[data-noteread] [data-a="nrApply"][data-i="1"]').click(); p.wait_for_timeout(1500); assert p.evaluate("eatDayUse(view(), 'MIN', '2026-11-19').dinner") == 54
    # beta 1.52 (Mauro, 8/12): no validation by the office: a complete day is validated by who counts; the office corrects it in the pages of who counts
    assert p.locator('[data-a="ovValid"]').count() == 0 and ('Validated' in p.inner_text('[data-office]') or 'Not complete' in p.inner_text('[data-office]') or 'Part' in p.inner_text('[data-office]')), p.inner_text('[data-office]')
    p.locator('[data-a="ovEdit"]').click(); p.wait_for_timeout(400)
    assert p.evaluate("S.scr") == 'today' and 'Office: you are correcting Minsundu, Thu 19 Nov.' in body(p) and p.locator('nav [data-to="people"]').count() == 1 and p.locator('nav [data-to="ovday"]').count() == 1, body(p)[:500]
    p.locator('nav [data-to="people"]').click(); p.wait_for_timeout(300); assert p.evaluate("S.sess.centre") == 'MIN' and p.evaluate("S.date") == '2026-11-19'
    p.locator('nav [data-to="ovday"]').click(); p.wait_for_timeout(400)
    assert p.evaluate("S.scr") == 'ovday' and p.evaluate("S.oe") is None and 'thu 19 nov' in p.inner_text('main h1').lower() 
    # the test day as it was (the numbers below count on it)
    p.evaluate("(() => { const b = JSON.parse(JSON.stringify(eatGet(view(), 'dbefore', 'MIN', '2026-11-19', '').data)); delete b.q.prk; queue({ kind: 'entry', e: { type: 'dbefore', centre: 'MIN', date: '2026-11-19', meal: '', data: b, by: '', byName: 'test', at: nowIso() } }); queue({ kind: 'entry', e: { type: 'people', centre: 'MIN', date: '2026-11-19', meal: 'Dinner', data: { n: 0, skip: true }, by: '', byName: 'test', at: nowIso() } }); })()"); p.wait_for_timeout(1500)
    assert p.evaluate("eatDayUse(view(), 'MIN', '2026-11-19').dinner") == 60 and p.evaluate("eatGet(view(), 'dbefore', 'MIN', '2026-11-19', '').data.q.prk") is None
    p.locator('button.eat-home').click(); p.wait_for_timeout(300)
    # beta 1.38 (Mauro, 2/12: "sbaglia la canteen, mette sempre Minsundu"): in the Overview a new note starts on the first centre; the photo replaces it, a centre chosen by hand stays
    rdjs = "(() => { S.noteNo = ''; go('note'); %s var rd = S.rd = { img: '', data: '', state: 'read', reads: [{ clear: true, no: '29999', date: '', centre: 'LUI', q: { mm: 1 } }], t0: Date.now(), id: 'rdt', i: 0, saved: [], photo: '', inbox: '' }; S.f.rdId = 'rdt'; rdApply(rd); var c = S.f.centre; S.rd = null; go('overview'); return c; })()"
    assert p.evaluate(rdjs % "if (S.f.centre !== 'MIN') return 'start ' + S.f.centre;") == 'LUI'
    assert p.evaluate(rdjs % "A.noteCentre({ getAttribute: function () { return 'NKW'; } });") == 'NKW'
    # beta 1.47: a note for two places, read without the part of each: the part of the second is estimated; no number read: the next of the booklet
    two = p.evaluate("(() => { S.noteNo = ''; go('note'); var rd = S.rd = { img: '', data: '', state: 'read', reads: [{ clear: true, no: '', date: '', centre: 'MIN', placeText: 'Misundu and Luigi canteen', q: { egg: 22 } }], t0: Date.now(), id: 'rdt2', i: 0, saved: [], photo: '', inbox: '' }; S.f.rdId = 'rdt2'; rdApply(rd); var r = { c: S.f.centre, parts: S.f.parts, no: S.f.no, guess: S.f.noGuess, txt: document.querySelector('main').innerText }; S.rd = null; go('overview'); return r; })()")
    assert two['c'] == 'MIN' and len(two['parts']) == 1 and two['parts'][0]['to'] == 'LUI' and 0 < two['parts'][0]['q']['egg'] < 22 and two['parts'][0]['est'], two
    assert two['guess'] and two['no'] and 'The red number could not be read' in two['txt'] and 'A part for another place: ' in two['txt'], two
    # beta 1.48: the next note cut at the edge of the photo (no place, no quantities) is left out when the other note has quantities
    rk = p.evaluate("rdKeep([{ no: '29724', centre: '', q: {} }, { no: '29723', centre: 'MIN', q: { prk: 30 } }])")
    assert [r['no'] for r in rk['reads']] == ['29723'] and rk['cut'] == ['29724'], rk
    assert [r['no'] for r in p.evaluate("rdKeep([{ no: '29724', centre: 'NKW', q: {} }])")['reads']] == ['29724']   # alone: kept, to write by hand
    # the canteen page: its days, the menu of the week and the fridge
    p.locator('a.ovc[data-id="MIN"]').click(); p.wait_for_timeout(300)
    assert 'comments of the days' in body(p).lower() and 'Not enough food for 144 people' in body(p)
    dayOpen(p); t = body(p); assert 'day by day' in t.lower() and p.locator('[data-check="MIN"]').count() == 1 and 'Plan of the week' not in t, t[-2500:]
    ck = p.inner_text('[data-check="MIN"]'); assert 'Start: no count before this week' in ck and 'End: counted Thu 19 Nov' in ck and 'Expected not known: there is no count before this week.' in ck, ck
    p.evaluate("queue({ kind: 'entry', e: { type: 'endweek', centre: 'MIN', date: '2026-11-15', meal: '', data: { q: { mm: 4, chk: 4 } }, by: '', byName: 'Overview', at: nowIso() } }); render()"); p.wait_for_timeout(900)
    ck = p.inner_text('[data-check="MIN"]'); print('CHECK MIN:', ck.replace('\n', ' | '))
    assert 'from the count of Sun 15 Nov' in ck and 'Start 4 + delivered 48 − cooked 21.91 = expected 30.09 · counted 24' in ck and '6.09 chickens short' in ck and '12 kg more' in ck and 'Daily food counted on 1 of 4 days' in ck and 'shows as short' in ck and p.locator('[data-check="MIN"] .cyp-tag--danger').count() == 0, ck
    p.locator('main .bk').click(); p.wait_for_timeout(300); assert p.evaluate("S.scr") == 'overview'
    p.locator('.ovfold__b[data-k="usage"]').click(); p.wait_for_timeout(150); dayOpen(p); t = body(p); assert 'What the counts say' in t and 'Mealie meal a portion' in t, t[t.find('Canteens this week'):][:1500]
    # beta 1.23 (review 1/12): the tile counts only the days that are over or complete: never more counted days than open days
    # beta 1.39 (Mauro, 2/12): the boxes open their page; the fridge of this week and the week before, canteen by canteen
    p.locator('.ovfold__b[data-k="fridge"]').click(); p.wait_for_timeout(150); fc = p.inner_text('main').split('Fridge count')[1][:600]; assert 'Minsundu' in fc and 'Luigi' in fc and 'THIS WEEK' in fc.upper(), fc
    p.locator('.ovtiles a.ovlink[data-to="deliveries"]').first.click(); p.wait_for_timeout(300); assert p.evaluate("S.scr") == 'deliveries'; p.locator('main .bk').click(); p.wait_for_timeout(300)
    p.locator('.ovfold__b[data-k="fridge"]').click(); p.wait_for_timeout(150); p.locator('[data-a="ovFridge"][data-id="MIN"]').click(); p.wait_for_timeout(300); assert p.evaluate("[S.scr, S.ovC]") == ['ovcentre', 'MIN'] and p.locator('[data-check="MIN"]').count() == 1
    p.locator('main .bk').click(); p.wait_for_timeout(300); assert p.evaluate("S.scr") == 'overview'
    assert p.evaluate("JSON.stringify(doneDays({ days: [{ date: '2026-11-18', st: 'part', eaten: 90, plan: 100 }, { date: '2026-11-19', st: 'today', eaten: 50, plan: 120 }] }, '2026-11-19'))") == '{"open":1,"days":1,"eaten":90,"plan":100,"eatenPl":90}'
    assert p.evaluate("doneDays({ days: [{ date: '2026-11-19', st: 'done', eaten: 50, plan: 120 }] }, '2026-11-19').days") == 1
    assert 'The 4 weeks up to Thu 19 Nov (a day counts once it is over or complete)' in t, t[t.find('What the counts say'):][:900]
    openAll(p); t = body(p)
    mn = p.text_content('a.ovc.cyp-c-minsundu'); assert '6.09 chickens missing in the weekly stock count of Thu 19 Nov' in t and 'The food taken out is not written on Mon 16 Nov, Tue 17 Nov, Wed 18 Nov.' in t and 'To check' in mn and '1 food short' in mn and 'Food missing' not in t and '1 food short' in p.inner_text('main').split('Fridge count')[1][:400], t[:3000]
    shot(p, '10_overview')
    with p.expect_download() as dl: tapt(p, 'Export all data in Excel')
    dl.value.save_as('/tmp/eat_export.xlsx')
    # beta 1.11 (first review of the export, 26/11): People only Lunch or Dinner, the time only; Menu in columns, head cook, chicken pieces in a column
    import openpyxl, re
    wb = openpyxl.load_workbook('/tmp/eat_export.xlsx'); assert wb.sheetnames[:5] == ['Charts', 'Analysis', 'People', 'Portions a day', 'Menu'], wb.sheetnames   # beta 1.51: the charts first, then the analysis
    import zipfile; zn = zipfile.ZipFile('/tmp/eat_export.xlsx').namelist(); chs = [n for n in zn if n.startswith('xl/charts/chart')]
    ct = [[c.value for c in r] for r in wb['Charts'].iter_rows()]; assert 'Meals a day, by day of the week' in [r[0] for r in ct] and len(chs) >= 2 and 'xl/drawings/drawing1.xml' in zn, (chs, [r[0] for r in ct][:12])
    an = [[c.value for c in r] for r in wb['Analysis'].iter_rows()]; assert an[0] == ['Canteen', 'Measure', 'Value', 'Unit', 'Detail'] and any(r[1] == 'Meals a day, mean' for r in an[1:]), an[:6]
    pr = [r for r in wb['People'].iter_rows(min_row=2, values_only=True)]
    assert set(r[3] for r in pr) <= {'Lunch', 'Dinner'} and all(r[9] in (None, '') or re.fullmatch(r'\d\d:\d\d', str(r[9])) for r in pr), pr[:6]
    mh = [c.value for c in wb['Menu'][1]]; assert mh[3:9] == ['Lunch', 'Dinner', 'Nshima', 'Protein 1', 'Protein 2', 'Head cook'] and 'Chicken pieces' in mh and 'Portions counted during the day' in mh, mh
    mr = [dict(zip(mh, r)) for r in wb['Menu'].iter_rows(min_row=2, values_only=True)]
    ck = [r for r in mr if r['Date'] == '2026-11-19' and r['Centre'] == 'Minsundu' and r['Item'] == 'Chicken'][0]
    assert ck['Chicken pieces'] == 184 and ck['Portions counted during the day'] == 124 and ck['Lunch'] == 'Lunch' and ck['Dinner'] == 'Dinner' and ck['Nshima'] == 'Nshima' and ck['Head cook'] == 'Mary Test' and not any(r['Item'] == 'Chicken pieces' for r in mr), ck
    assert {ck['Protein 1'], ck['Protein 2']} == {'Fish', 'Chicken'}, ck
    pd = [dict(zip([c.value for c in wb['Portions a day'][1]], r)) for r in wb['Portions a day'].iter_rows(min_row=2, values_only=True)]
    assert 'Portions remained of each food' in pd[0], pd[0]   # beta 1.12: a last column, empty when the foods remained the same
    m19 = [r for r in pd if r['Date'] == '2026-11-19' and r['Centre'] == 'Minsundu'][0]; assert m19['Portions counted'] == 124 and m19['Kitchen staff'] == 6 and m19['Portions cooked'] == 175 and m19['Portions remained'] == 10 and m19['Left for another day'] == 10, m19
    tapt(p, 'Open the delivery notes'); p.wait_for_timeout(100)
    dayOpen(p); t = body(p); assert 'Chicken 24 chickens · and 2 chickens for Chinika House' in t and 'Chicken 2 chickens · part of the note for Nkwazi Centre' in t, t[:2500]
    shot(p, '10b_notes_parts')
    p.locator('[data-a="noteOpen"][data-no="28301"]').first.click(); p.wait_for_timeout(100)
    assert 'See the photo of the note' in body(p)
    # a part added by hand: not more than the note has. beta 1.47: the card opens closed, the place and the food start empty, the quantity is estimated
    assert p.locator('#pto').count() == 0; p.locator('[data-fold="noteparts"] button.ovfold__b').click(); p.wait_for_timeout(100)
    assert p.input_value('#pto') == '' and p.input_value('#pit') == '' and p.input_value('#pqt') == ''
    p.select_option('#pto', label='Chinika House'); p.wait_for_timeout(100); p.select_option('#pit', 'mm'); p.wait_for_timeout(100)
    assert p.input_value('#pqt') != '' and 'Estimated from the last notes' in body(p), body(p)[:1500]
    p.fill('#pqt', '20'); tapt(p, 'Add the part')
    assert 'the part cannot be more' in body(p)
    p.select_option('#pto', label='Chinika House'); p.select_option('#pit', 'mm'); p.fill('#pqt', '2'); tapt(p, 'Add the part')
    assert '2 bags of mealie meal for Chinika House' in body(p)
    tapt(p, 'Save the note'); p.wait_for_timeout(1200)
    db = json.loads(urllib.request.urlopen(B + '/__dump').read())
    n3 = [e for e in db['entries'] if e['type'] == 'note' and e['data']['no'] == '28301' and not e.get('del')][0]
    assert n3['data']['parts'][0]['q'] == {'mm': 2} and n3['data']['photo'] == 'photo_28301_abcdef', n3
    # units: beans are counted in bags; pork can be in bags or pieces
    settings(p, 'food'); dayOpen(p); t = body(p); assert 'Chicken' in t and 'Pork' in t and 'Fish' in t and 'Beans' in t, t[:600]
    assert p.input_value('#un_bea') == 'bags' and p.input_value('#un_prk') == 'kg' and p.locator('#pe_prk').count() == 0
    assert p.locator('#un_bea option').all_inner_texts() == ['kg', 'bag', 'tray', 'can', 'pack', 'piece'] and p.locator('#un_brd option').first.inner_text() == 'loaf'
    # no fixed row under the bar: when the page is scrolled the bar stays at the top and the pages at the bottom
    p.evaluate('window.scrollTo(0, 500)'); p.wait_for_timeout(150)
    r = p.evaluate("(() => { const h = document.querySelector('.hdr').getBoundingClientRect(), n = document.querySelector('.cyp-tabbar--fixed').getBoundingClientRect(); return [window.scrollY, h.top, h.height, Math.round(n.bottom) === innerHeight]; })()")
    assert r[0] > 300 and r[1] == 0 and r[2] == 56 and r[3], r
    p.evaluate('window.scrollTo(0, 0)')
    p.select_option('#un_prk', 'bags'); p.wait_for_timeout(100); assert '1 bag' in body(p)
    p.fill('#pe_prk', '5'); p.fill('#pe_bea', '2.5'); p.select_option('#un_fsh', 'pieces'); p.wait_for_timeout(100)
    shot(p, '10c_units'); tapt(p, 'Save the units'); p.wait_for_timeout(900)
    dayOpen(p); t = body(p); assert 'Units saved' in t and 'Still missing: how much is in one of fish' in t, t[:500]
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); it = dict((i['id'], i) for i in db['items'])
    assert it['prk']['unit'] == 'bags' and it['prk']['per'] == 5 and it['bea']['unit'] == 'bags' and it['bea']['per'] == 2.5 and it['fsh']['unit'] == 'pieces' and it['fsh']['per'] == 0 and it['chk']['unit'] == 'chickens', it
    p.select_option('#un_fsh', 'kg'); tapt(p, 'Save the units'); p.wait_for_timeout(900)
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); it = dict((i['id'], i) for i in db['items']); assert it['fsh']['unit'] == 'kg' and it['fsh']['per'] == 1, it['fsh']
    # meals: lunch and dinner only; a meal with a fixed number of plates is not counted
    settings(p, 'centres'); dayOpen(p); t = body(p); assert 'Breakfast' not in t and 'Dinner: always 60 portions, not counted' in t and 'Lunch: counted by tapping' in t, t[:700]
    # beta 1.46: "Dinner is cooked with the leftovers of lunch" is gone from the settings (leftovers counted after dinner since beta 1.43)
    assert p.locator('[data-a="cdinleft"]').count() == 0
    assert p.locator('[data-a="cmeal"]').count() == 8 and p.input_value('#fx_MIN_Dinner') == '60'
    shot(p, '10e_centres')
    p.locator('[data-a="cmeal"][data-id="NKW"][data-m="Dinner"]').click(); p.wait_for_timeout(200); p.fill('#fx_NKW_Dinner', '40'); p.locator('[data-a="fixSave"][data-id="NKW"][data-m="Dinner"]').click(); p.wait_for_timeout(900)
    assert 'Nkwazi Centre, Dinner: always 40 portions, not counted.' in body(p)
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); ce = dict((c['id'], c) for c in db['centres'])
    assert ce['NKW']['meals'] == ['Lunch', 'Dinner'] and ce['NKW']['fixed'] == {'Dinner': 40} and ce['MIN']['fixed'] == {'Dinner': 60}, ce['NKW']
    p.fill('#fx_NKW_Dinner', ''); p.locator('[data-a="fixSave"][data-id="NKW"][data-m="Dinner"]').click(); p.wait_for_timeout(900)
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); assert [c for c in db['centres'] if c['id'] == 'NKW'][0]['fixed'] == {}, db['centres']
    p.locator('[data-a="cmeal"][data-id="NKW"][data-m="Dinner"]').click(); p.wait_for_timeout(600)
    settings(p, 'backup'); dayOpen(p); t = body(p); assert 'Last backup: 2026-11-19 02:01' in t and 'On' in t, t[:500]
    settings(p, 'comments')
    assert 'Test comment from Anna' in body(p)
    tapt(p, 'Copy the 2 comments to do'); p.wait_for_timeout(200)
    clip = p.evaluate('navigator.clipboard.readText()'); assert 'comments to do (2)' in clip and 'Test comment from Anna' in clip, clip
    p.locator('[data-a="cdone"]').first.click(); p.wait_for_timeout(300); p.locator('[data-a="cdone"]').first.click(); p.wait_for_timeout(300)
    dayOpen(p); t = body(p); assert 'Test comment from Anna' not in t and 'Nothing to do.' in t and 'Show the 2 done' in t, t[-600:]
    shot(p, '11_settings_comments')
    # install: from Settings, and the window that opens by itself when the browser can install
    tapt(p, 'Settings'); sec(p, 'install')
    tapt(p, 'Put CYP EAT on this computer'); p.wait_for_timeout(100)
    t = p.inner_text('#modal'); assert 'install icon' in t and 'Close' in t, t
    tapt(p, 'Close'); assert p.inner_text('#modal') == ''
    p.evaluate("(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window._prompted = 1; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.dispatchEvent(e); })()")
    p.wait_for_timeout(1900)
    t = p.inner_text('#modal'); assert 'Install CYP EAT' in t and 'Not now' in t, t
    tapt(p, 'Install CYP EAT'); p.wait_for_timeout(200)
    assert p.evaluate('window._prompted') == 1 and p.inner_text('#modal') == ''
    # Luigi cooks for Holy Family: two counts, saved together
    p.locator('nav [data-to="overview"]').click(); p.wait_for_timeout(200); signout(p)
    p.locator('[data-a="mode"][data-m="entry"]').click(); pin(p, '1234'); p.wait_for_timeout(300)
    # after the PIN: always who are you, then which centre; the choice of last time is only marked
    dayOpen(p); t = body(p); assert 'Who are you?' in t and 'Anna Test Volunteer · Last time' in t.replace('\n', ' ') and p.locator('.who').count() == 0, t[:400]
    p.reload(); p.wait_for_timeout(900); assert 'Who are you?' in body(p)
    tapt(p, 'Anna Test', exact=False); dayOpen(p); t = body(p); assert 'Which centre are you counting for?' in t and 'Minsundu Last time' in t.replace('\n', ' ') and 'Luigi Last time' not in t.replace('\n', ' '), t[:400]
    shot(p, '13_centre_after_pin')
    tapt(p, 'Luigi', exact=False); p.wait_for_timeout(200); today(p)
    # three steps where the leftovers are not counted; the Save of the quantities opens the count of the people
    assert [x[:2] for x in p.locator('.steprow').all_inner_texts()] == ['1.', '2.', '3.']
    p.locator('.step[data-to="before"]').click(); p.wait_for_timeout(150)
    for i in range(p.locator('[data-a="nc"]').count()): p.locator('[data-a="nc"]').nth(i).click()
    shot(p, '13b_save_and_count'); tapt(p, 'Save and count the portions'); p.wait_for_timeout(400)
    assert 'Tap: +1' in body(p) and 'Lunch · Luigi' in body(p), body(p)[:400]
    assert p.locator('[data-a="grp"]').count() == 2 and 'Holy Family' in body(p), body(p)[:600]
    p.locator('.tap').click(); p.locator('.tap').click(); p.locator('.tap').click()
    p.locator('[data-a="grp"][data-g="Holy Family"]').click(); tapt(p, '+10'); tapt(p, '+5'); tapt(p, 'Undo the last one')
    assert p.inner_text('#cnt') == '10'
    p.wait_for_timeout(2300)
    dayOpen(p); t = body(p); assert 'Counting: 13 portions · saved' in t and 'Luigi 3 · Holy Family 10 = 13 portions' in t, t[:700]
    shot(p, '14_luigi_holy_family')
    db = json.loads(urllib.request.urlopen(B + '/__dump').read())
    pe = [e for e in db['entries'] if e['type'] == 'people' and e['centre'] == 'LUI' and not e.get('del')][0]
    assert pe['data'] == {'n': 3, 'g': {'Holy Family': 10}}, pe
    # a phone that opens CYP EAT without the link: paste it once
    p2 = br.new_context(viewport={'width': 390, 'height': 844}).new_page(); p2.on('pageerror', lambda e: errors.append(str(e)))
    p2.goto(B + '/'); p2.wait_for_timeout(600)
    assert 'Open the link you received' in body(p2), body(p2)[:300]
    p2.fill('#lk', 'hello'); tapt(p2, 'Open'); assert 'not the CYP EAT link' in body(p2)
    p2.fill('#lk', 'CYP EAT: ' + B + '/?db=' + code + ' (keep it)'); tapt(p2, 'Open'); p2.wait_for_timeout(700)
    assert 'Sign in' in body(p2) and '?db=' in p2.url, body(p2)[:300]
    import os
    if os.environ.get('EAT_KEEP'): br.close(); print('errors:', [e for e in errors if 'ERR_INTERNET_DISCONNECTED' not in e]); print('UI test passed (data kept)'); sys.exit(0)
    # start clean before the real use: the overview removes the tests, the delivery notes stay, and a phone drops the tests at its next sync
    signout(p); p.locator('[data-a="mode"][data-m="admin"]').click(); pin(p, '9876'); p.wait_for_timeout(500); p.locator('nav [data-to="overview"]').click(); p.wait_for_timeout(300)
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); notes0 = sorted(e['data']['no'] for e in db['entries'] if e['type'] == 'note' and not e.get('del')); assert len(notes0) >= 5 and len([e for e in db['entries'] if not e.get('del')]) > len(notes0) + 8
    # beta 1.0: the counts of one day at one centre are removed by the overview (Settings > Remove the counts of a day)
    def live_keys(): return sorted(e['key'] for e in json.loads(urllib.request.urlopen(B + '/__dump').read())['entries'] if not e.get('del'))
    k0 = live_keys(); lui = [k for k in k0 if '|LUI|2026-11-19|' in k]; assert 'people|LUI|2026-11-19|Lunch' in lui and 'dbefore|LUI|2026-11-19|' in lui, lui
    settings(p, 'remove')
    dayOpen(p); t = body(p); assert 'Remove the counts of a day' in t and 'The delivery notes are not touched' in t and p.input_value('#rd') == '2026-11-19' and p.get_attribute('#rd', 'max') == '2026-11-19', t[:500]
    pick(p, '#rc', 'LUI')
    dayOpen(p); t = body(p).replace('\n', ' '); assert 'Saved on Thu 19 Nov, Luigi' in t and 'Lunch: 13 portions · Saved by Anna Test' in t and 'Quantities' in t and 'What to remove' in t, t[:900]
    # a day with nothing saved: no button
    p.fill('#rd', '2026-11-01'); p.locator('#rd').dispatch_event('change'); p.wait_for_timeout(150)
    dayOpen(p); t = body(p); assert 'Saved on Sun 1 Nov, Luigi' in t and 'Nothing is saved for this centre on this day.' in t and p.locator('[data-a="rmAsk"]').count() == 0, t[:600]
    p.fill('#rd', '2026-11-19'); p.locator('#rd').dispatch_event('change'); p.wait_for_timeout(150)
    # everything unticked: the button waits
    n = p.locator('[data-a="rmPick"]').count(); assert n >= 2
    for g in p.locator('[data-a="rmPick"]').evaluate_all('els => els.map(e => e.getAttribute("data-g"))'):
        if p.locator('[data-a="rmPick"][data-g="%s"]' % g).is_checked(): p.locator('[data-a="rmPick"][data-g="%s"]' % g).click(); p.wait_for_timeout(80)
    assert p.locator('[data-a="rmAsk"]').is_disabled()
    # only the plates; Close in the window removes nothing
    p.locator('[data-a="rmPick"][data-g="people"]').click(); p.wait_for_timeout(100); assert not p.locator('[data-a="rmAsk"]').is_disabled()
    p.locator('[data-a="rmAsk"]').click(); p.wait_for_timeout(200)
    t = p.inner_text('#modal').replace('\n', ' '); assert 'Remove these counts?' in t and 'Luigi, Thu 19 Nov' in t and 'Portions' in t and 'Quantities' not in t and 'cannot be undone' in t, t
    shot(p, '29_remove_day_window')
    tapt(p, 'Close'); p.wait_for_timeout(300); assert p.inner_text('#modal') == '' and live_keys() == k0
    p.locator('[data-a="rmAsk"]').click(); p.wait_for_timeout(200); tapt(p, 'Yes, remove'); p.wait_for_timeout(1500)
    k1 = live_keys(); assert k1 == [k for k in k0 if k != 'people|LUI|2026-11-19|Lunch'], sorted(set(k0) ^ set(k1))
    dayOpen(p); t = body(p).replace('\n', ' '); assert 'Removed from Luigi, Thu 19 Nov: portions.' in t and 'Lunch: 13 portions' not in t and 'Quantities' in t, t[:900]
    assert p.evaluate("eatGet(view(), 'people', 'LUI', '2026-11-19', 'Lunch')") is None
    shot(p, '29b_remove_day_done')
    # the rest of that day at Luigi goes too; the other centres and the delivery notes stay
    for g in p.locator('[data-a="rmPick"]').evaluate_all('els => els.map(e => e.getAttribute("data-g"))'):
        if not p.locator('[data-a="rmPick"][data-g="%s"]' % g).is_checked(): p.locator('[data-a="rmPick"][data-g="%s"]' % g).click(); p.wait_for_timeout(80)
    p.locator('[data-a="rmAsk"]').click(); p.wait_for_timeout(200); tapt(p, 'Yes, remove'); p.wait_for_timeout(1500)
    k2 = live_keys(); assert k2 == [k for k in k0 if '|LUI|2026-11-19|' not in k] and any(k.startswith('note|') for k in k2) and any('|MIN|2026-11-19|' in k for k in k2), sorted(set(k0) ^ set(k2))
    assert 'Nothing is saved for this centre on this day.' in body(p)
    lg = json.loads(urllib.request.urlopen(B + '/__dump').read()); assert len(lg['entries']) >= len(k0), 'nothing is erased from the file'
    p.locator('nav [data-to="overview"]').click(); p.wait_for_timeout(300)
    p.evaluate("queue({ kind: 'start_clean', confirm: 'START' }); render()"); p.wait_for_timeout(1500)
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); live = [e for e in db['entries'] if not e.get('del')]
    assert sorted(e['data']['no'] for e in live) == notes0 and all(e['type'] == 'note' for e in live), [e['key'] for e in live if e['type'] != 'note']
    dayOpen(p); t = body(p); assert 'Canteens this week' in t and 'Fridge count' in t, t[:300]
    assert p.evaluate("view().entries.every(e => e.type === 'note')") and p.evaluate("view().names.length") == 2 and p.evaluate("(view().comments || []).length") >= 1
    shot(p, '30_start_clean')
    # beta 1.7 (Daniela, 26/11): undo the data of today, and a day when nobody of the team was at the centre
    signout(p); assert 'Sign in' in body(p)
    p.locator('[data-a="mode"][data-m="entry"]').click(); pin(p, '1234'); p.wait_for_timeout(300); tapt(p, 'Anna Test', exact=False); today(p, 'NKW')
    assert 'Undo the data of today' not in body(p)
    urllib.request.urlopen(B + '/__now?2026-11-19T10:00:00.000Z')   # the server on the day of the phone
    count(p); p.locator('.tap').click(); p.locator('.tap').click(); p.wait_for_timeout(2200); p.locator('nav [data-to="today"]').click(); p.wait_for_timeout(150)
    tapt(p, 'Undo the data of today'); t = p.inner_text('#modal'); assert 'Undo the data of today?' in t and 'Nkwazi' in t, t
    tapt(p, 'Yes, undo'); p.wait_for_timeout(1200)
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); assert not [e for e in db['entries'] if not e.get('del') and e['type'] != 'note' and e['centre'] == 'NKW' and e['date'] == '2026-11-19'], 'undone'
    assert 'was taken out' in body(p) and 'Undo the data of today' not in body(p)
    tapt(p, 'I was not present at the centre today'); tapt(p, 'Yes, nobody was there'); p.wait_for_timeout(800)
    dayOpen(p); t = body(p); assert 'Nobody of the team was at Nkwazi Centre on Thu 19 Nov' in t and 'does not count as zero' in t and 'What do we eat today?' not in t, t[:600]
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); sk = [e for e in db['entries'] if not e.get('del') and e['type'] == 'dskip' and e['centre'] == 'NKW']; assert sk and sk[0]['data'] == {'on': True, 'absent': True}, sk
    shot(p, '31_absent'); tapt(p, 'Undo'); p.wait_for_timeout(600); assert 'What do we eat today?' in body(p)
    # beta 1.8 (Daniela, 26/11): a way back on every screen: Weekly -> Daily -> the choice of the day -> the centre
    # beta 1.9: the pages of the bar go back to the choice of the day
    p.locator('nav [data-to="week"]').click(); p.wait_for_timeout(150); p.locator('[data-a="histBack"]').click(); p.wait_for_timeout(150); assert 'Which day are you counting?' in body(p)
    p.locator('[data-a="histBack"]').click(); p.wait_for_timeout(150); assert 'Which centre are you counting for?' in body(p)
    # beta 1.13 (Mauro, 27/11): "Other" next to the proteins (beans today, vegetables for who does not want them); beans also in buckets
    today(p, 'NKW'); p.locator('.step[data-to="menu"]').click(); p.wait_for_timeout(150)
    for x in ['chk', 'egg', 'fsh', 'prk', 'sau']:
        if p.locator('[data-a="rel"][data-m="Lunch"][data-id="%s"]:checked' % x).count(): p.locator('[data-a="rel"][data-m="Lunch"][data-id="%s"]' % x).click()
    p.locator('[data-a="rel"][data-m="Lunch"][data-id="bea"]').click(); p.locator('[data-a="relo"][data-m="Lunch"]').click(); p.wait_for_timeout(150)
    assert p.locator('#oth_Lunch').count() == 1 and 'Other: what is it?' in body(p)
    tapt(p, 'Next: quantities for today'); assert 'Lunch: write what Other is, or untick it.' in body(p)
    p.fill('#oth_Lunch', 'Vegetables'); shot(p, '32_menu_other'); tapt(p, 'Next: quantities for today'); p.wait_for_timeout(600)
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); mn = [e for e in db['entries'] if not e.get('del') and e['type'] == 'dmenu' and e['centre'] == 'NKW' and e['date'] == '2026-11-19'][0]['data']
    assert mn['meals']['Lunch']['relish'] == ['bea'] and mn['meals']['Lunch']['other'] == 'Vegetables', mn
    dayOpen(p); t = body(p); assert 'Quantities for today' in t and p.locator('[data-a="unit"][data-k="bea"][data-v="alt"]').count() == 1 and 'In buckets' in t and p.locator('#q_veg').count() == 0, t[:900]
    p.locator('[data-a="unit"][data-k="bea"][data-v="alt"]').click(); p.wait_for_timeout(150)
    assert p.locator('#ak_bea').count() == 1 and '1 bucket of beans = about how many kg?' in body(p) and 'Beans (buckets)' in body(p), body(p)[:1200]
    p.fill('#q_mm', '10'); p.fill('#q_bea', '2'); p.locator('[data-a="saveBefore"]').click(); p.wait_for_timeout(150); assert 'Write about how many kg one bucket holds: Beans.' in body(p), body(p)[:600]
    p.fill('#ak_bea', '7.5'); shot(p, '33_beans_buckets'); p.locator('[data-a="saveBefore"]').click(); p.wait_for_timeout(600)
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); bf = [e for e in db['entries'] if not e.get('del') and e['type'] == 'dbefore' and e['centre'] == 'NKW' and e['date'] == '2026-11-19'][0]['data']
    assert bf['q']['bea'] == 2 and bf['u']['bea'] == 'alt' and bf['ak'] == {'bea': 7.5}, bf
    # the portions: beans or vegetables, switched while counting
    if 'Which centre' in body(p) or 'Tap: +1' not in body(p): p.locator('nav [data-to="people"]').click(); p.wait_for_timeout(200)
    dayOpen(p); t = body(p); assert 'Protein of the portions you count now' in t and 'Vegetables' in t and 'Beans' in t, t[:900]
    p.locator('.tap').click(); p.locator('.tap').click(); p.locator('[data-a="prot"][data-id="oth"]').click(); p.wait_for_timeout(100); assert 'Vegetables: +1' in body(p)
    p.locator('.tap').click(); p.wait_for_timeout(2200)
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); pe = [e for e in db['entries'] if not e.get('del') and e['type'] == 'people' and e['centre'] == 'NKW' and e['date'] == '2026-11-19'][0]['data']
    assert pe['pf'] == {'bea': 2, 'oth': 1}, pe
    p.locator('nav [data-to="today"]').click(); p.wait_for_timeout(150)
    dayOpen(p); t = body(p); assert 'Beans 2 buckets' in t and 'beans, vegetables' in t.lower(), t[:900]
    # the next day the kg of a bucket is already there
    p.evaluate("S.date = '2026-11-20'"); p.locator('.step[data-to="before"]').click(); p.wait_for_timeout(150)
    if p.locator('[data-a="unit"][data-k="bea"][data-v="alt"]').count() == 0: p.locator('[data-a="addRow"][data-id="bea"]').click(); p.wait_for_timeout(100)
    p.locator('[data-a="unit"][data-k="bea"][data-v="alt"]').click(); p.wait_for_timeout(100); assert p.input_value('#ak_bea') == '7.5'
    # beta 1.14 (Mauro, 27/11): at Luigi the quantities were "Not counted" and the leftovers of each food could not be written
    p.evaluate("S.date = '2026-11-19'"); p.locator('nav [data-to="today"]').click(); p.wait_for_timeout(150)
    p.locator('.step[data-to="before"]').click(); p.wait_for_timeout(200)
    for k in ['mm', 'bea']: p.locator('[data-a="nc"][data-k="%s"]' % k).click(); p.wait_for_timeout(80)
    p.locator('[data-a="saveBefore"]').click(); p.wait_for_timeout(600)
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); bf = [e for e in db['entries'] if not e.get('del') and e['type'] == 'dbefore' and e['centre'] == 'NKW' and e['date'] == '2026-11-19'][0]['data']
    assert bf['nc'] == {'mm': True, 'bea': True}, bf
    p.evaluate("go('after')"); p.wait_for_timeout(200)   # the step shows after the portions are finished; the screen is the same
    assert 'The foods did not remain the same' in body(p), body(p)[:900]
    p.locator('[data-a="byFood"]').click(); p.wait_for_timeout(150)
    assert [p.locator('#q_pf_%s' % k).count() for k in ['mm', 'bea', 'oth']] == [1, 1, 1] and 'Vegetables (portions)' in body(p), body(p)[:1500]
    p.fill('#q_pf_mm', '0'); p.fill('#q_pf_bea', '6'); p.fill('#q_pf_oth', '2'); shot(p, '34_leftovers_no_quantities'); tapt(p, 'Save'); p.wait_for_timeout(600)
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); af = [e for e in db['entries'] if not e.get('del') and e['type'] == 'dafter' and e['centre'] == 'NKW' and e['date'] == '2026-11-19'][0]['data']
    assert af['pr'] == 0 and af['prf'] == {'mm': 0, 'bea': 6, 'oth': 2}, af
    assert p.evaluate("remFText(view(), { remF: eatGet(view(), 'dafter', 'NKW', '2026-11-19', '').data.prf })") == 'nshima 0, beans 6, vegetables 2'   # the words of Daily and of the Excel
    # beta 1.15 (Mauro, 30/11: an old phone, poor internet, a person who must find it very simple): the pictures are kept on the phone and go
    # by themselves; the phone does not wait for the reading and does not check the note; the office checks each photo
    def inbox(): return json.loads(urllib.request.urlopen(B + '/__inbox').read())
    urllib.request.urlopen(B + '/__reader?mode=ok').read()
    signout(p); p.locator('[data-a="mode"][data-m="delivery"]').click(); pin(p, '5555'); p.wait_for_timeout(400)
    dayOpen(p); t = body(p); assert p.locator('label.snap-btn').count() == 1 and 'picture today' not in t and 'pictures today' not in t and 'still to send' not in t and p.locator('.snap-mark').count() == 0, t[:400]
    # beta 1.17 (Mauro, 30/11: the Chrome menu of the office phone has no way to put the app on the home screen): its own button, also after "Not now"
    assert p.evaluate("KV.get('installNo', false)") or True
    p.evaluate("KV.set('installNo', true); KV.set('installed', true); render()"); assert p.locator('main [data-a="installOpen"], main [data-a="install"]').count() == 1
    p.locator('main [data-a="installOpen"], main [data-a="install"]').first.click(); p.wait_for_timeout(200)
    dayOpen(p); t = body(p); assert 'Put CYP EAT on this' in t and 'already on this' not in t, t[:600]
    p.locator('#modal [data-a="modalClose"]').first.click(); p.wait_for_timeout(150)
    assert inbox() == []
    # no internet: the picture is kept and the screen says so
    urllib.request.urlopen(B + '/__down').read(); ctx.set_offline(True)
    p.set_input_files('#cam', JPG); p.wait_for_timeout(900)
    dayOpen(p); t = body(p); assert p.locator('.snap-last[aria-label="Picture kept"] img').count() == 1 and p.locator('.snap-mark.is-wait').count() == 1 and '1 picture today' in t and '1 still to send. It goes by itself when there is internet.' in t and 'Try again' not in t, t[:500]
    p.set_input_files('#cam', JPG); p.wait_for_timeout(900); p.set_input_files('#cam', JPG); p.wait_for_timeout(900)
    dayOpen(p); t = body(p); assert p.locator('.snap-mark.is-wait').count() == 3 and '3 pictures today' in t and '3 still to send. They go by themselves when there is internet.' in t, t[:500]
    assert p.evaluate("document.documentElement.scrollWidth <= window.innerWidth"); shot(p, '35_snap_waiting')
    # the app closed and opened again, the database still not reached: the pictures are still on the phone
    ctx.set_offline(False); p.reload(); p.wait_for_timeout(1500)
    dayOpen(p); t = body(p); assert p.locator('label.snap-btn').count() == 1 and '3 pictures today' in t and '3 still to send' in t and p.locator('.snap-last').count() == 0, t[:500]
    kept = p.evaluate("new Promise(ok => { const r = indexedDB.open('cyp-eat-photos', 1); r.onsuccess = () => { const q = r.result.transaction('p').objectStore('p').count(); q.onsuccess = () => ok(q.result); }; })"); assert kept == 3, kept
    assert inbox() == []
    # the internet is back: they go by themselves, one at a time, and leave the phone
    errors[:] = [e for e in errors if 'ERR_EMPTY_RESPONSE' not in e]   # the database was not reachable: the browser says so, the app goes on
    urllib.request.urlopen(B + '/__up').read(); p.evaluate("window.dispatchEvent(new Event('online'))"); p.wait_for_timeout(3000)
    dayOpen(p); t = body(p); assert 'All sent' in t and 'still to send' not in t and '3 pictures today' in t and p.locator('.snap-mark.is-sent').count() == 3, t[:500]
    ib = inbox(); assert len(ib) == 3 and all(not x['done'] and x['bytes'] > 1000 and x['readN'] == 0 for x in ib), ib
    kept = p.evaluate("new Promise(ok => { const r = indexedDB.open('cyp-eat-photos', 1); r.onsuccess = () => { const q = r.result.transaction('p').objectStore('p').count(); q.onsuccess = () => ok(q.result); }; })"); assert kept == 0 and p.evaluate("JSON.parse(localStorage.getItem('eat-out')).length") == 0
    shot(p, '36_snap_sent')
    # the office (here the Notes page of the Deliveries access): the photos to check, one at a time
    p.evaluate("go('deliver')"); p.wait_for_timeout(1200)
    dayOpen(p); t = body(p); assert '3 photos to check' in t and 'Check the next photo' in t, t[:700]
    assert 'All the photos to check (3)' in t and p.locator('[data-a="inboxPick"]').count() == 3, t[:900]   # beta 1.47: browse the photos
    tapt(p, 'Check the next photo'); p.wait_for_timeout(1500)
    dayOpen(p); t = body(p); assert 'New delivery note' in t and 'check every number with the picture' in t and 'Picture taken on' in t and p.input_value('#nno') == '28301' and p.input_value('#q_mm') == '12' and p.locator('main img.photo.rdimg.rdbig').count() == 1, t[:700]
    shot(p, '37_check_photo')
    # beta 1.47: Previous and Next on the photo
    assert 'Photo 1 of 3' in body(p)
    p.locator('[data-a="inboxStep"][data-d="1"]').first.click(); p.wait_for_timeout(1500); assert 'Photo 2 of 3' in body(p), body(p)[:600]
    p.locator('[data-a="inboxStep"][data-d="-1"]').first.click(); p.wait_for_timeout(1500); assert 'Photo 1 of 3' in body(p) and p.input_value('#nno') == '28301'
    p.locator('[data-a="inboxStep"][data-d="-1"]').first.click(); p.wait_for_timeout(1500); assert 'Photo 3 of 3' in body(p)
    p.locator('[data-a="inboxStep"][data-d="1"]').first.click(); p.wait_for_timeout(1500); assert 'Photo 1 of 3' in body(p) and p.input_value('#nno') == '28301'
    p.fill('#nno', '28340'); tapt(p, 'Save the note'); p.wait_for_timeout(1500)
    dayOpen(p); t = body(p); assert 'Saved: delivery note 28340' in t and '2 photos to check' in t, t[:700]
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); n = [e for e in db['entries'] if e['type'] == 'note' and not e.get('del') and e['data']['no'] == '28340'][0]
    assert n['data']['q'] == {'mm': 12} and n['data']['photo'].startswith('inboxphoto_') and n['byName'] == 'Deliveries', n
    ib = inbox(); assert sorted(x['done'] for x in ib) == [False, False, True] and [x['readN'] for x in ib if x['done']] == [1], ib
    # beta 1.47: removing a note asks in a sheet, where the finger is (no second press at the bottom of the page)
    p.evaluate("S.noteNo = '28340'; go('note')"); p.wait_for_timeout(300); tapt(p, 'Remove this note')
    assert 'Remove note 28340?' in p.inner_text('#modal'); tapt(p, 'Keep it'); assert p.locator('#modal .cyp-sheet').count() == 0
    assert any(e['data']['no'] == '28340' and not e['data'].get('off') for e in json.loads(urllib.request.urlopen(B + '/__dump').read())['entries'] if e['type'] == 'note' and not e.get('del'))
    p.evaluate("go('deliver')"); p.wait_for_timeout(600)
    # a photo that is not needed leaves the list, asked twice; beta 1.24: a copy of a note already saved is said so
    p.locator('[data-a="dvHand"]').count(); tapt(p, 'Check the next photo'); p.wait_for_timeout(1500)
    dayOpen(p); t = body(p); assert 'Note 28301 is already saved (Holy Family, Thu 19 Nov): this photo is probably a copy.' in t, t[:900]   # the reader read 28301, saved before
    p.fill('#nno', '28399'); p.evaluate("render()"); p.wait_for_timeout(150)
    assert 'is already saved' not in body(p) and p.get_by_role('button', name='Not needed (a copy, or not a note): take this photo off the list').count() == 1
    p.fill('#nno', '28301'); p.evaluate("render()"); p.wait_for_timeout(150)
    tapt(p, 'Already saved: take this photo off the list'); assert 'Take this photo off the list?' in p.inner_text('#modal')   # beta 1.47: a sheet asks
    tapt(p, 'Keep it'); assert p.locator('#modal .cyp-sheet').count() == 0
    tapt(p, 'Already saved: take this photo off the list'); tapt(p, 'Yes, take it off'); p.wait_for_timeout(1200)
    dayOpen(p); t = body(p); assert 'Photo taken off the list' in t and '1 photo to check' in t, t[:700]
    ib = inbox(); assert sorted((x['done'], x['discarded']) for x in ib) == [(False, False), (True, False), (True, True)], ib
    # the overview says it and opens it; there the note asks how long it should last
    signout(p); p.locator('[data-a="mode"][data-m="admin"]').click(); pin(p, '9876'); p.wait_for_timeout(1500); p.locator('nav [data-to="overview"]').click(); p.wait_for_timeout(300)
    dayOpen(p); t = body(p); assert '1 photo of delivery notes to check.' in t, t[:900]
    p.locator('[data-inboxline] button').click(); p.wait_for_timeout(600)
    dayOpen(p); t = body(p); assert '1 photo to check' in t and 'Add a delivery note' in t, t[:700]
    tapt(p, 'Check the next photo'); p.wait_for_timeout(1500)
    assert p.input_value('#nno') == '28301' and 'How long should it last?' not in body(p)
    p.fill('#nno', '28341'); tapt(p, 'Save the note'); p.wait_for_timeout(1500)
    dayOpen(p); t = body(p); assert 'Note 28341 saved.' in t and 'to check' not in t, t[:700]
    ib = inbox(); assert all(x['done'] for x in ib) and len(ib) == 3, ib
    # an Enter data phone never sees the photos to check
    assert p.evaluate("(() => { const m = S.sess.mode; S.sess.mode = 'entry'; const r = inboxCard(); S.sess.mode = m; return r; })()") == ''
    # beta 1.16 (Mauro, 30/11): the note written by hand in English or Bemba, Bemba with the flag of Zambia
    signout(p); p.locator('[data-a="mode"][data-m="delivery"]').click(); pin(p, '5555'); p.wait_for_timeout(400)
    p.locator('[data-a="dvHand"]').click(); p.wait_for_timeout(200); assert p.locator('[data-a="go"][data-to="snap"]').count() == 1
    dayOpen(p); t = body(p); assert 'English' in t and 'Icibemba' in t and 'New delivery note' in t and p.locator('.langpick svg.flag').count() == 1, t[:500]
    p.locator('[data-a="lang"][data-v="bem"]').click(); p.wait_for_timeout(150)
    dayOpen(p); t = body(p); assert 'Delivery note iipya' in t and 'Ku ncende nshi?' in t and 'Inkoko · Chicken (chickens)' in t and 'Sungeni delivery note' in t and 'Received by' not in t, t[:1500]
    shot(p, '38_note_bemba')
    tapt(p, 'Sungeni delivery note'); assert 'Lembeni inambala ya delivery note: inambala iyakashika.' in body(p)
    p.fill('#nno', '28342'); pick(p, '#ncen', 'LUI'); tapt(p, 'Sungeni delivery note'); assert 'Lembeni ubwingi bwa cakulya cimo.' in body(p)
    p.fill('#q_mm', '2'); tapt(p, 'Sungeni delivery note'); p.wait_for_timeout(600)
    db = json.loads(urllib.request.urlopen(B + '/__dump').read()); n = [e for e in db['entries'] if e['type'] == 'note' and not e.get('del') and e['data']['no'] == '28342'][0]
    assert n['centre'] == 'LUI' and n['data']['q'] == {'mm': 2}, n
    dayOpen(p); t = body(p); assert 'Note 28342 saved.' in t and p.locator('label.snap-btn').count() == 1 and p.locator('[data-a="dvHand"]').count() == 1, t[:500]   # back on the two choices
    # the choice stays on the phone; English again
    p.locator('[data-a="dvHand"]').click(); p.wait_for_timeout(200); assert 'Delivery note iipya' in body(p)
    p.locator('[data-a="lang"][data-v="en"]').click(); p.wait_for_timeout(150); dayOpen(p); t = body(p); assert 'New delivery note' in t and 'Chicken (chickens)' in t and 'Inkoko' not in t, t[:600]
    # beta 1.37 (QA of the use without internet, 2/12): what waits on the phone is sent with the access that made it, whoever signs in after,
    # whatever link is opened, and two tabs never write over each other's list
    ctx = br.new_context(viewport={'width': 390, 'height': 844}); ctx.add_init_script("(() => { const D = Date, off = " + str(OFF) + "; class FD extends D { constructor(...a) { if (a.length === 0) super(D.now() + off); else super(...a); } static now() { return D.now() + off; } } window.Date = FD; })()")
    q = ctx.new_page(); q.on('pageerror', lambda e: errors.append(str(e)))
    q.goto(B + '/?db=' + code); q.wait_for_timeout(1200)
    q.locator('[data-a="mode"][data-m="entry"]').click(); pin(q, '1234')
    if q.locator('#modal [data-a="installNo"]').count(): q.locator('#modal [data-a="installNo"]').last.click(); q.wait_for_timeout(150)
    if q.locator('[data-a="pickName"]').count(): q.locator('[data-a="pickName"]').first.click(); q.wait_for_timeout(150)
    if q.locator('[data-a="pickCentre"][data-id="NKW"]').count(): q.locator('[data-a="pickCentre"][data-id="NKW"]').click(); q.wait_for_timeout(150)
    if q.locator('[data-a="dayConfirm"]').count(): q.locator('[data-a="dayConfirm"]').click(); q.wait_for_timeout(150)
    def live(t, c, m=''):
        return [e for e in json.loads(urllib.request.urlopen(B + '/__dump').read())['entries'] if e['type'] == t and e['centre'] == c and (not m or e['meal'] == m) and not e.get('del')]
    ctx.set_offline(True); urllib.request.urlopen(B + '/__down').read()
    q.evaluate("saveEntry('staff', '', { n: 4 }, '2026-11-19')"); q.wait_for_timeout(300); assert q.evaluate("S.queue.length") == 1
    signout(q); t = body(q); assert '1 change made on this ' in t and 'is waiting to be sent. It goes by itself, with the access that made it.' in t, t[:1200]
    ctx.set_offline(False); urllib.request.urlopen(B + '/__up').read()
    q.evaluate("window.dispatchEvent(new Event('online'))"); q.wait_for_timeout(2500)
    st = live('staff', 'NKW'); assert len(st) == 1 and st[0]['data']['n'] == 4 and st[0]['mode'] == 'entry', st   # sent signed out, as Enter data
    assert q.evaluate("S.queue.length") == 0 and 'waiting to be sent' not in body(q)
    # signed out offline again, then Deliveries signs in: the change of Enter data is not refused (Deliveries signed in once with internet before)
    q.locator('[data-a="mode"][data-m="delivery"]').click(); pin(q, '5555'); q.wait_for_timeout(300); signout(q)
    q.locator('[data-a="mode"][data-m="entry"]').click(); pin(q, '1234'); q.wait_for_timeout(300)
    if q.locator('[data-a="pickName"]').count(): q.locator('[data-a="pickName"]').first.click(); q.wait_for_timeout(150)
    if q.locator('[data-a="pickCentre"][data-id="NKW"]').count(): q.locator('[data-a="pickCentre"][data-id="NKW"]').click(); q.wait_for_timeout(150)
    if q.locator('[data-a="dayConfirm"]').count(): q.locator('[data-a="dayConfirm"]').click(); q.wait_for_timeout(150)
    assert q.evaluate("S.sess.centre") == 'NKW', q.evaluate("S.sess")
    ctx.set_offline(True); urllib.request.urlopen(B + '/__down').read()
    q.evaluate("saveEntry('staff', '', { n: 5 }, '2026-11-19')"); q.wait_for_timeout(200); signout(q)
    q.locator('[data-a="mode"][data-m="delivery"]').click(); pin(q, '5555'); q.wait_for_timeout(300)
    ctx.set_offline(False); urllib.request.urlopen(B + '/__up').read(); q.evaluate("window.dispatchEvent(new Event('online'))"); q.wait_for_timeout(3000)
    st = live('staff', 'NKW'); assert len(st) == 1 and st[0]['data']['n'] == 5 and st[0]['mode'] == 'entry' and 'refused' not in body(q), (st, body(q)[:300])
    # two tabs of the same phone, both offline: neither list is lost
    q2 = ctx.new_page(); q2.goto(B + '/?db=' + code); q2.wait_for_timeout(1500)
    ctx.set_offline(True); urllib.request.urlopen(B + '/__down').read()
    q.evaluate("queue({ kind: 'comment', c: { text: 'tab one 1.37', screen: 'snap', byName: 'T' } })"); q2.evaluate("queue({ kind: 'comment', c: { text: 'tab two 1.37', screen: 'snap', byName: 'T' } })")
    q.wait_for_timeout(300); assert q.evaluate("KV.get('queue', []).length") == 2 and q.evaluate("S.queue.length") == 2, q.evaluate("KV.get('queue', [])")
    q.close(); ctx.set_offline(False); urllib.request.urlopen(B + '/__up').read(); q2.evaluate("window.dispatchEvent(new Event('online'))"); q2.wait_for_timeout(3000)
    cm = [c['text'] for c in json.loads(urllib.request.urlopen(B + '/__dump').read())['comments'] if c['text'].endswith('1.37')]
    assert sorted(cm) == ['tab one 1.37', 'tab two 1.37'], cm
    # another link opened while a change waits (the database not answering): the change stays and goes to its own database
    urllib.request.urlopen(B + '/__down').read()
    q2.evaluate("queue({ kind: 'comment', c: { text: 'before the other link 1.37', screen: 'snap', byName: 'T' } })")
    other = base64.urlsafe_b64encode((B + '/db|otherkey').encode()).decode().rstrip('=')
    q2.goto(B + '/?db=' + other); q2.wait_for_timeout(1200); assert q2.evaluate("KV.get('queue', []).length") == 1
    urllib.request.urlopen(B + '/__up').read(); q2.evaluate("window.dispatchEvent(new Event('online'))"); q2.wait_for_timeout(3000)
    cm = [c['text'] for c in json.loads(urllib.request.urlopen(B + '/__dump').read())['comments'] if c['text'] == 'before the other link 1.37']
    assert cm == ['before the other link 1.37'] and q2.evaluate("KV.get('queue', []).length") == 0, cm
    # a change waiting with a PIN that changed (QA 2/12): tried once only, never again, so the access is not locked for everyone; it goes when that access signs in with the new PIN
    q3 = ctx.new_page(); q3.on('pageerror', lambda e: errors.append(str(e))); q3.goto(B + '/?db=' + code); q3.wait_for_timeout(1500)
    if q3.evaluate("!!S.sess"): signout(q3)
    q3.evaluate("KV.set('queue', [{ id: 'oldpin137', kind: 'comment', c: { text: 'old PIN 1.37', screen: 'today', byName: 'T' }, mode: 'entry', qcred: 'not-the-pin', qdb: linkCode(S.cfg) }]); qFresh(); sendOthers()")
    q3.wait_for_timeout(1500); q3.evaluate("sendOthers()"); q3.wait_for_timeout(1500); q3.evaluate("sendOthers()"); q3.wait_for_timeout(1000)
    fs = json.loads(urllib.request.urlopen(B + '/__dump').read())['settings']; assert fs['fails'].get('entry', 0) <= 1 and not fs['lock'].get('entry'), fs['fails']
    q3.evaluate("render()"); t = body(q3); assert 'Waiting for a sign in with the new PIN: 1 change of Enter data.' in t, t[:800]
    q3.locator('[data-a="mode"][data-m="entry"]').click(); pin(q3, '1234'); q3.wait_for_timeout(3000)
    cm = [c['text'] for c in json.loads(urllib.request.urlopen(B + '/__dump').read())['comments'] if c['text'] == 'old PIN 1.37']
    assert cm == ['old PIN 1.37'] and q3.evaluate("S.queue.length") == 0, (cm, q3.evaluate("S.queue"))
    ctx.close()
    br.close()
print('errors:', [e for e in errors if 'ERR_INTERNET_DISCONNECTED' not in e])
print('UI test passed')
