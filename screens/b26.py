# beta 1.16 (Mauro, 30/11): the delivery note written by hand in English or Bemba, Bemba with the flag of Zambia. Run by assemble.py after b25.
# The Bemba words are in one table (BEM, BEMFOOD): a Bemba speaker corrects them there. Food names and units stay also in English,
# as they are written on the paper notes.
LANG = r'''
/* ===== beta 1.16: the language of the delivery note written by hand (Mauro, 30/11: English and Bemba, with the flag of Zambia) =====
   Kept on the phone. The words in Bemba were written without a Bemba speaker: correct them here. */
S.lang = KV.get('lang', 'en');
var BEM = {
  'Delivery notes': 'Ama delivery note',
  'New delivery note': 'Delivery note iipya',
  'See the photo of the note': 'Moneni icikope ca delivery note',
  'Note number (the red number)': 'Inambala ya delivery note (inambala iyakashika)',
  'Date on the note': 'Ubushiku pa delivery note',
  'Who is the note for?': 'Ku ncende nshi?',
  'Centre': 'Incende',
  'Choose': 'Saleni',
  'What is on the note': 'Ifyalembwa pa delivery note',
  'A part for another place': 'Ifyakulya fimo fya ncende imbi',
  'When the note says, for example, "02 chickens for Chinika House". The quantities above stay the whole note.': 'Ica kumwenako: "02 chickens for Chinika House". Pa muulu lembeni ubwingi bwonse ubwa delivery note.',
  'Place': 'Incende',
  'Food of the part': 'Ifyakulya',
  'Quantity of the part': 'Ubwingi',
  'Add the part': 'Lundako',
  'Remark on the note': 'Ifyalembwa fimbi pa delivery note',
  'For two weeks, for Chinika House…': 'Ica kumwenako: fya milungu ibili, fya Chinika House…',
  'Received by': 'Uwapokelele',
  'Save the note': 'Sungeni delivery note',
  'Remove this note': 'Fumyapo delivery note',
  'Press again to remove note ': 'Tinikeni nakabili ukufumyapo note ',
  'Write the note number: the red number on the note.': 'Lembeni inambala ya delivery note: inambala iyakashika.',
  'Check the date: it cannot be after today.': 'Moneni ubushiku: bufwile ukuba lelo nangu kale.',
  'Choose who the note is for.': 'Saleni incende.',
  'Write at least one quantity.': 'Lembeni ubwingi bwa cakulya cimo.',
  'Press Save again to replace it.': 'Tinikeni Sungeni nakabili.',
  ' is already saved': ' yalisungwa kale'
};
var BEMFOOD = { mm: 'Ubunga', chk: 'Inkoko', egg: 'Amani', fsh: 'Isabi', bea: 'Cilemba', prk: 'Inama ya nkumba', sau: 'Soseji', brd: 'Umukate' };
function L(en) { return S.lang === 'bem' && BEM[en] ? BEM[en] : en; }
function foodName(it) { return S.lang === 'bem' && BEMFOOD[it.id] ? BEMFOOD[it.id] + ' · ' + it.name : it.name; }
/* the flag of Zambia: green, the orange eagle, and the red, black and orange stripes */
function flagZM() {
  return '<svg class="flag" viewBox="0 0 36 24" width="30" height="20" aria-hidden="true"><rect width="36" height="24" fill="#198A00"/>' +
    '<rect x="24" y="9" width="4" height="15" fill="#DE2010"/><rect x="28" y="9" width="4" height="15" fill="#000"/><rect x="32" y="9" width="4" height="15" fill="#EF7D00"/>' +
    '<path d="M25.5 4.2c1.6-.9 3.3-.3 4.3.6 1-.9 2.7-1.5 4.3-.6-1 .3-1.9 1-2.4 1.8l-1 .3-.9 1.6-.9-1.6-1-.3c-.5-.8-1.4-1.5-2.4-1.8z" fill="#EF7D00"/></svg>';
}
function langCard() {
  return '<div class="langpick">' + choice('', [{ l: 'English', on: S.lang !== 'bem', at: 'data-a="lang" data-v="en" lang="en"' }, { l: flagZM() + 'Icibemba', on: S.lang === 'bem', at: 'data-a="lang" data-v="bem" lang="bem"' }], { name: 'lang', cols: 2, aria: 'Language' }) + '</div>';
}
A.lang = function (el) { S.lang = el.getAttribute('data-v') === 'bem' ? 'bem' : 'en'; KV.set('lang', S.lang); S.notice = ''; S.keepScroll = true; render(); };
'''
def b26(s):
    def rep(a, b, n=1):
        nonlocal s
        assert s.count(a) == n, (s.count(a), a[:90]); s = s.replace(a, b)
    rep("/* deliveries */\nA.photo = function (el) {", LANG + "/* deliveries */\nA.photo = function (el) {")
    # the form of the note
    i = s.index('SCREENS.note = function () {'); j = s.index('\n};\n', i) + 4; f = s[i:j]
    def fr(a, b, n=1):
        nonlocal f
        assert f.count(a) == n, ('note', f.count(a), a[:90]); f = f.replace(a, b)
    fr("backBtn(dl ? 'deliver' : 'deliveries', 'Delivery notes') +", "backBtn(dl ? 'deliver' : 'deliveries', L('Delivery notes')) + (f.orig ? '' : langCard()) +")
    fr("title(f.orig ? 'Delivery note ' + esc(f.orig) : 'New delivery note')", "title(f.orig ? 'Delivery note ' + esc(f.orig) : L('New delivery note'))")
    fr("ic('camera') + 'See the photo of the note</a>'", "ic('camera') + L('See the photo of the note') + '</a>'")
    fr("field('Note number (the red number)',", "field(L('Note number (the red number)'),")
    fr("field('Date on the note',", "field(L('Date on the note'),")
    fr("dl ? 'Who is the note for?' : 'Centre'", "L(dl ? 'Who is the note for?' : 'Centre')", 2)
    fr("[['', 'Choose']]", "[['', L('Choose')]]")
    fr("h3('What is on the note')", "h3(L('What is on the note'))")
    fr("qRow(it.id, it.name, it.unit,", "qRow(it.id, foodName(it), it.unit,")
    fr("h3('A part for another place') + small('When the note says, for example, \"02 chickens for Chinika House\". The quantities above stay the whole note.')",
       "h3(L('A part for another place')) + small(L('When the note says, for example, \"02 chickens for Chinika House\". The quantities above stay the whole note.'))")
    fr("field('Place', 'pto'", "field(L('Place'), 'pto'")
    fr("field('Food of the part', 'pit'", "field(L('Food of the part'), 'pit'")
    fr("'\">' + esc(it.name) + ' (' + esc(it.unit) + ')</option>'", "'\">' + esc(foodName(it)) + ' (' + esc(it.unit) + ')</option>'")
    fr("field('Quantity of the part', 'pqt'", "field(L('Quantity of the part'), 'pqt'")
    fr("btn('Add the part', 'data-a=\"partAdd\"')", "btn(L('Add the part'), 'data-a=\"partAdd\"')")
    fr("field('Remark on the note', 'nrm'", "field(L('Remark on the note'), 'nrm'")
    fr("'For two weeks, for Chinika House…')", "L('For two weeks, for Chinika House…'))")
    fr("field('Received by', 'nrc'", "field(L('Received by'), 'nrc'")
    fr("btn('Save the note', 'data-a=\"noteSave\"', 'primary block')", "btn(L('Save the note'), 'data-a=\"noteSave\"', 'primary block')")
    fr("'Press again to remove note ' + esc(f.orig) : 'Remove this note'", "L('Press again to remove note ') + esc(f.orig) : L('Remove this note')")
    s = s[:i] + f + s[j:]
    # what the save says when something is missing
    i = s.index('A.noteSave = function () {'); j = s.index('\n};\n', i) + 4; f = s[i:j]
    fr("S.notice = 'Write the note number: the red number on the note.';", "S.notice = L('Write the note number: the red number on the note.');")
    fr("S.notice = 'Check the date: it cannot be after today.';", "S.notice = L('Check the date: it cannot be after today.');")
    fr("S.notice = 'Choose who the note is for.';", "S.notice = L('Choose who the note is for.');")
    fr("S.notice = 'Write at least one quantity.';", "S.notice = L('Write at least one quantity.');")
    fr("S.notice = 'Note ' + no + ' is already saved (' + centreName(other.centre) + ', ' + dayName(other.date) + '). Press Save again to replace it.';",
       "S.notice = 'Note ' + no + L(' is already saved') + ' (' + centreName(other.centre) + ', ' + dayName(other.date) + '). ' + L('Press Save again to replace it.');")
    s = s[:i] + f + s[j:]
    return s
