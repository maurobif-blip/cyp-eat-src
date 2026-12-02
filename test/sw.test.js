/* beta 1.31: the service worker of site/ (run after the build). A phone with the data on but no bundle, or a wifi without internet,
   leaves a request hanging: the app must open from the files kept on the phone after WAIT, not wait for GitHub. */
var fs = require('fs'), vm = require('vm'), assert = require('assert');
var src = fs.readFileSync(__dirname + '/../site/sw.js', 'utf8');
assert(/var WAIT = 3000;/.test(src), 'WAIT is 3 seconds');
src = src.replace('var WAIT = 3000;', 'var WAIT = 60;');

function Res(body, status) { this.body = body; this.status = status || 200; this.ok = this.status >= 200 && this.status < 300; }
Res.prototype.clone = function () { return new Res(this.body, this.status); };

function world(kept, net) {
  var store = {}, puts = [];
  for (var k in kept) store[k] = new Res(kept[k]);
  var handlers = {};
  var self = { location: { origin: 'https://x.io' }, addEventListener: function (n, f) { handlers[n] = f; } };
  var ctx = {
    self: self, URL: URL, setTimeout: setTimeout, clearTimeout: clearTimeout, Promise: Promise, TypeError: TypeError, Request: function (u) { this.url = u; },
    fetch: function () { return net(); },
    caches: {
      open: function () { return Promise.resolve({ put: function (req, res) { puts.push(req.url); store[new URL(req.url).pathname.split('/').pop()] = res; return Promise.resolve(); }, addAll: function () { return Promise.resolve(); } }); },
      match: function (req) { var name = typeof req === 'string' ? req : new URL(req.url).pathname.split('/').pop(); return Promise.resolve(store[name] || undefined); },
      keys: function () { return Promise.resolve([]); }, 'delete': function () { return Promise.resolve(true); }
    }
  };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  return {
    puts: puts,
    ask: function (path, mode) {
      var out = { got: null, err: null, at: 0 }, t0 = Date.now();
      handlers.fetch({ request: { url: 'https://x.io/cyp-eat/' + path, method: 'GET', mode: mode || 'no-cors' }, waitUntil: function () {},
        respondWith: function (p) { p.then(function (r) { out.got = r; out.at = Date.now() - t0; }, function (e) { out.err = e; out.at = Date.now() - t0; }); } });
      return out;
    }
  };
}
function later(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function hang() { return new Promise(function () {}); }

(async function () {
  /* 1. GitHub hangs, the page is kept: the kept page opens after WAIT */
  var w = world({ 'index.html': 'old page' }, hang), a = w.ask('index.html', 'navigate');
  await later(30); assert.strictEqual(a.got, null, 'not before WAIT');
  await later(80); assert(a.got && a.got.body === 'old page', 'the kept page after WAIT');
  /* 1b. beta 1.37: after one wait in vain, the next file of the page is taken from the phone at once */
  w = world({ 'index.html': 'old page', 'core.js': 'old core' }, hang); a = w.ask('index.html', 'navigate');
  await later(110); assert(a.got, 'page after WAIT'); var b2 = w.ask('core.js'); await later(15); assert(b2.got && b2.got.body === 'old core', 'core.js at once after a wait in vain');
    /* 2. the address with ?db=… opens the kept page too */
  w = world({ 'index.html': 'old page' }, hang); a = w.ask('?db=abc', 'navigate');
  await later(120); assert(a.got && a.got.body === 'old page', 'a navigation opens index.html');
  /* 3. GitHub hangs and nothing is kept: it waits, then takes the newer file when it comes */
  var late; w = world({}, function () { return new Promise(function (r) { late = r; }); }); a = w.ask('core.js');
  await later(120); assert.strictEqual(a.got, null, 'still waiting');
  late(new Res('new core')); await later(20); assert(a.got && a.got.body === 'new core', 'the newer file when it comes');
  /* 4. no internet at all: the kept file at once */
  w = world({ 'core.js': 'old core' }, function () { return Promise.reject(new TypeError('net')); }); a = w.ask('core.js');
  await later(20); assert(a.got && a.got.body === 'old core' && a.at < 50, 'kept file at once');
  /* 5. internet: the newer file, and it is kept for the next opening */
  w = world({ 'core.js': 'old core' }, function () { return Promise.resolve(new Res('new core')); }); a = w.ask('core.js');
  await later(20); assert(a.got && a.got.body === 'new core' && w.puts.length === 1, 'newer file, kept');
  /* 6. GitHub answers with an error: the kept file */
  w = world({ 'core.js': 'old core' }, function () { return Promise.resolve(new Res('', 503)); }); a = w.ask('core.js');
  await later(20); assert(a.got && a.got.body === 'old core', 'kept file on an error');
  /* 7. no internet and nothing kept: an error, not a hang */
  w = world({}, function () { return Promise.reject(new TypeError('net')); }); a = w.ask('fonts/x.woff2');
  await later(20); assert(a.err, 'an error');
  console.log('sw tests 1.37: all passed');
})().catch(function (e) { console.error(e); process.exit(1); });
