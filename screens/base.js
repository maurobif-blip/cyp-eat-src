/* ===================== CYP EAT app ===================== */
/* the CYP EAT wordmark of the design system (cyp-eat.svg), a picture inside the page so it shows without internet */
var LOGO = '%%WORDMARK%%';
/* the seal of the Cicetekelo Youth Project, on the first screens */
var PLOGO = '%%PLOGO%%';
function projectLogo() { return '<img class="wm" src="' + LOGO + '" alt="CYP EAT" width="191" height="40"><div class="plogo"><img src="' + PLOGO + '" alt="Cicetekelo Youth Project seal" width="51" height="48"><span class="label-caps">Cicetekelo Youth Project</span></div>'; }
var KV = {
  get: function (k, d) { try { var v = localStorage.getItem('eat-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem('eat-' + k, JSON.stringify(v)); } catch (e) {} },
  del: function (k) { try { localStorage.removeItem('eat-' + k); } catch (e) {} }
};
var S = {
  cfg: KV.get('cfg', null),            /* {url, key} of the shared database */
  server: KV.get('server', null),      /* the copy of the database on this phone */
  queue: KV.get('queue', []),          /* changes waiting for internet */
  sess: KV.get('sess', null),          /* {mode, cred, nid, name, centre} */
  verif: KV.get('verif', {}),
  scr: '', date: '', meal: '', f: {}, pin: '', msg: '', notice: '', modal: null, busy: false, online: navigator.onLine, lastSync: '', syncing: false,
  week: '', item: 'mm', installEvt: null
};
/* beta 1.37 (QA of the use without internet, 2/12): each change waiting carries the database (db, the code of its link) and the access that
   made it (mode, qcred; the link in qdb: names of their own, so they never clash with a field of the change itself, like the cred of pin_set). It is sent with those, also after Change access, Sign out or another link: before, a change made with Enter data and
   sent after the Deliveries sign-in was refused and thrown away, and another link emptied the list. The list is read again from the
   storage of the phone before each change, so two open tabs no longer write over each other's list. */
function keepLink(cfg) { if (!cfg) return; var m = KV.get('links', {}); m[linkCode(cfg)] = cfg; KV.set('links', m); }
function linkCfg(id) { if (!id || (S.cfg && linkCode(S.cfg) === id)) return S.cfg; return KV.get('links', {})[id] || null; }
function qFresh() { S.queue = KV.get('queue', []); return S.queue; }
/* a change for the access signed in now, on this link */
/* (the access signed in now has the newest PIN of its kind: a change made before a PIN change goes with it) */
function qMine(o) { return !!S.sess && !!S.cfg && (!o.qdb || o.qdb === linkCode(S.cfg)) && o.mode === S.sess.mode; }
var V = null; /* what the screens show: the copy from the server plus the changes still waiting */
var HIDDEN_ITEMS = ['veg'];
function view() {
  if (V) return V;
  var src = S.server || { rev: 0, settings: {}, names: [], centres: eatDefaultCentres(), items: eatDefaultItems(), entries: [], comments: [] };
  var db = JSON.parse(JSON.stringify(src));
  db.opIds = []; db.settings = db.settings || {};
  var here = S.cfg ? linkCode(S.cfg) : '';
  for (var i = 0; i < S.queue.length; i++) { if (S.queue[i].qdb && S.queue[i].qdb !== here) continue; try { eatApply(db, S.queue[i].mode, S.queue[i], nowIso(), null); } catch (e) {} }
  /* Daniela, 26/11: "vegetables we don't care for now": hidden from every screen, the data stays */
  db.items = db.items.filter(function (it) { return HIDDEN_ITEMS.indexOf(it.id) < 0; });
  V = db; return V;
}
function changed() { V = null; }
function nowIso() { return new Date().toISOString(); }
function todayStr() { return eatToday(nowIso()); }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function esc(x) { return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function dayName(s) { return WD[eatWeekday(s)] + ' ' + Number(s.slice(8, 10)) + ' ' + MO[Number(s.slice(5, 7)) - 1]; }
function fmt(n) { if (n == null) return '–'; return String(Math.round(n * 100) / 100); }
function localTime(iso) { return iso ? new Date(Date.parse(iso) + 2 * 3600000).toISOString().slice(0, 16).replace('T', ' ') : ''; }
/* one of a unit: bags -> bag, loaves -> loaf, kg stays */
function unitOne(u) { return u === 'loaves' ? 'loaf' : (u === 'kg' ? u : String(u).replace(/s$/, '')); }
function qtyUnit(n, u) { return fmt(n) + ' ' + (Math.abs(n) === 1 ? unitOne(u) : u); }
function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
function vibrate() { try { if (navigator.vibrate) navigator.vibrate(35); } catch (e) {} }
/* SHA-256 of a plain text, as hex (from CYP FIN) */
function sha256(ascii) {
  function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
  var mp = Math.pow, maxWord = mp(2, 32), i, j, result = '', words = [], bits = ascii.length * 8;
  var hash = sha256.h = sha256.h || [], k = sha256.k = sha256.k || [], pc = k.length, comp = {};
  for (var c = 2; pc < 64; c++) { if (!comp[c]) { for (i = 0; i < 313; i += c) comp[i] = c; hash[pc] = (mp(c, .5) * maxWord) | 0; k[pc++] = (mp(c, 1 / 3) * maxWord) | 0; } }
  ascii += '\x80'; while (ascii.length % 64 - 56) ascii += '\x00';
  for (i = 0; i < ascii.length; i++) { j = ascii.charCodeAt(i); if (j >> 8) return ''; words[i >> 2] |= j << ((3 - i) % 4) * 8; }
  words[words.length] = ((bits / maxWord) | 0); words[words.length] = bits;
  for (j = 0; j < words.length;) {
    var w = words.slice(j, j += 16), old = hash; hash = hash.slice(0, 8);
    for (i = 0; i < 64; i++) {
      var w15 = w[i - 15], w2 = w[i - 2], a = hash[0], e = hash[4];
      var t1 = hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ ((~e) & hash[6])) + k[i] + (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
      var t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash = [(t1 + t2) | 0].concat(hash); hash[4] = (hash[4] + t1) | 0;
    }
    for (i = 0; i < 8; i++) hash[i] = (hash[i] + old[i]) | 0;
  }
  for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { var b = (hash[i] >> (j * 8)) & 255; result += ((b < 16) ? '0' : '') + b.toString(16); }
  return result;
}
function credOf(salt, pin) { return sha256(salt + ':' + pin); }
