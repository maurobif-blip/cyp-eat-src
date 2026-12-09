function commentsCard(db) {
  var open = openComments(db), done = (db.comments || []).length - open.length;
  var all = (S.showDone ? (db.comments || []).slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; }) : open);
  return (open.length ? '<p class="body-strong">' + plural(open.length, 'comment', 'comments') + ' to do</p>' + btn('Copy the ' + plural(open.length, 'comment', 'comments') + ' to do', 'data-a="copyComments"') : '') +
    (all.length ? list(all.map(function (c) {
      return '<div class="cyp-row"><div class="rowform">' + small(esc(commentLine(c))) + '<p' + (c.done ? ' class="muted"' : '') + '>' + esc(c.text) + '</p></div><button class="cyp-btn" data-a="cdone" data-id="' + esc(c.id) + '">' + (c.done ? 'Open again' : 'Done') + '</button></div>';
    }).join('')) : '<p class="muted">' + (done ? 'Nothing to do.' : 'None yet.') + '</p>') +
    (done ? btn(S.showDone ? 'Hide the done comments' : 'Show the ' + done + ' done', 'data-a="showDone"') : '');
}
A.showDone = function () { S.showDone = !S.showDone; S.keepScroll = true; render(); };
A.copyComments = function () {
  var open = openComments(view());
  var text = 'CYP EAT: comments to do (' + open.length + '), ' + localTime(nowIso()) + '\n\n' + open.map(function (c, i) { return (i + 1) + '. ' + commentLine(c) + '\n' + c.text; }).join('\n\n');
  var done = function () { S.good = plural(open.length, 'comment', 'comments') + ' copied.'; S.keepScroll = true; render(); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { prompt('Copy the comments', text); });
  else prompt('Copy the comments', text);
};
A.cdone = function (el) { var c = eatFind(view().comments, el.getAttribute('data-id')); queue({ kind: 'comment_done', cid: c.id, done: !c.done }); S.keepScroll = true; render(); };
/* beta 1.54 (Mauro, 9/12: "i want to select the part i am commenting on like cyp edu"): the comment button starts the choice of the part:
   a red bar at the top, then a tap on a word or a part of the page opens the comment with that text. "The whole page" skips the choice.
   On a computer, with the panel open, the button chooses another part and keeps what is written */
A.comment = function () { if (!cmDock()) S.f.ct = ''; cmPick(true); };
function cmPick(on) {
  S.cmPick = on; document.body.classList.toggle('cmpick', on); document.body.classList.toggle('cyp-commenting', on);
  var bar = document.getElementById('cmbar');
  if (on && !bar) { bar = document.createElement('div'); bar.id = 'cmbar'; bar.setAttribute('role', 'status'); bar.innerHTML = '<span>Tap the word or the part you want to comment.</span><button type="button" class="cyp-btn" data-cm="page">The whole page</button><button type="button" class="cyp-btn" data-cm="stop">Cancel</button>'; document.body.appendChild(bar); }
  if (!on && bar) bar.remove();
}
function cmOpen(text) { cmPick(false); S.f.con = text; if (S.modal === commentModal) drawModal(); else openModal(commentModal); var t = document.getElementById('ct'); if (t) try { t.focus({ preventScroll: true }); } catch (e) {} }
document.addEventListener('click', function (e) {
  if (!S.cmPick) return;
  var b = e.target.closest && e.target.closest('#cmbar button');
  if (e.target.closest && e.target.closest('#cmbar') && !b) return;
  if (e.target.closest && e.target.closest('#modal')) return;
  e.preventDefault(); e.stopPropagation();
  if (b) { if (b.getAttribute('data-cm') === 'stop') cmPick(false); else cmOpen(''); return; }
  if (e.target.closest && e.target.closest('[data-a="comment"]')) { cmPick(false); return; }
  var el = e.target, text = '';
  for (var i = 0; i < 4 && el && el !== document.body; i++) { text = (el.innerText || el.value || el.placeholder || (el.getAttribute && (el.getAttribute('aria-label') || el.title)) || '').trim(); if (text) break; el = el.parentElement; }
  cmOpen(text.replace(/\s+/g, ' ').slice(0, 160));
}, true);
document.addEventListener('keydown', function (e) { if (S.cmPick && e.key === 'Escape') cmPick(false); });
A.moreBack = function () { backFromMore(''); };
A.modalClose = function () { S.msg = ''; S.f.con = ''; closeModal(); };
A.commentSave = function () {
  var t = (S.f.ct || '').trim(); if (!t) return;
  if (S.f.con) t = '[On the screen: "' + S.f.con + '"] ' + t;   /* beta 1.54: the part tapped goes with the comment (the database keeps the text only) */
  var who = S.sess.mode === 'admin' ? ((S.f.cn || KV.get('cname', '') || 'Overview').trim()) : S.sess.name;
  if (S.sess.mode === 'admin' && S.f.cn) KV.set('cname', S.f.cn);
  var scr = S.scr === 'more' ? (S.from || 'more') : S.scr;
  queue({ kind: 'comment', c: { text: t, screen: scr + (S.meal && scr === 'people' ? ' · ' + S.meal : ''), byName: who, centre: S.sess.centre || '', version: EAT_VERSION } });
  S.f.con = ''; closeModal(); if (S.scr === 'more') return backFromMore('Comment saved. Thank you.');
  S.good = 'Comment saved. Thank you.'; S.keepScroll = true; render();
};
A.export = function () { exportXlsx(); };

/* ===================== Excel (from CYP FIN) ===================== */
var CRC = (function () { var t = [], c; for (var n = 0; n < 256; n++) { c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zipStore(files) {
  var enc = new TextEncoder(), parts = [], central = [], offset = 0;
  function u16(n) { return [n & 255, (n >>> 8) & 255]; }
  function u32(n) { return [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255]; }
  files.forEach(function (f) {
    var name = enc.encode(f.name), data = enc.encode(f.text), crc = crc32(data);
    var local = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x5B6E), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0));
    parts.push(new Uint8Array(local), name, data);
    central.push({ h: [].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x5B6E), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset)), name: name });
    offset += local.length + name.length + data.length;
  });
  var size = 0; central.forEach(function (c) { parts.push(new Uint8Array(c.h), c.name); size += c.h.length + c.name.length; });
  parts.push(new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(size), u32(offset), u16(0))));
  return new Blob(parts, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
function xmlEsc(x) { return String(x == null ? '' : x).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function colName(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - 1 - m) / 26; } return s; }
function sheetXml(sh, drawing) {
  var rows = [sh.head].concat(sh.rows), widths = sh.head.map(function (x) { return String(x).length; }), out = '', bold = sh.bold || {};
  rows.forEach(function (row, r) {
    out += '<row r="' + (r + 1) + '"' + (sh.plain ? ' ht="15" customHeight="1"' : '') + '>';
    row.forEach(function (v, c) {
      var ref = colName(c) + (r + 1), len = String(v == null ? '' : v).length;
      if (len > (widths[c] || 0) && !(sh.wrapRow || {})[r]) widths[c] = len;
      if (v == null || v === '') return;
      if (typeof v === 'number' && isFinite(v)) out += '<c r="' + ref + '"><v>' + v + '</v></c>';
      else out += '<c r="' + ref + '" t="inlineStr"' + (r === 0 || bold[r] ? ' s="1"' : '') + '><is><t xml:space="preserve">' + xmlEsc(v) + '</t></is></c>';
    });
    out += '</row>';
  });
  if (sh.widths) widths = sh.widths;
  var cols = widths.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + Math.min(60, Math.max(8, w + 2)) + '" customWidth="1"/>'; }).join('');
  /* beta 1.51: the Charts sheet has no frozen first row and no filter; its drawing holds the charts */
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0"' + (sh.plain ? '/>' : '><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView>') + '</sheetViews>' + (sh.plain ? '<sheetFormatPr defaultRowHeight="15" customHeight="1"/>' : '') + '<cols>' + cols + '</cols><sheetData>' + out + '</sheetData>' + (sh.plain ? '' : '<autoFilter ref="A1:' + colName(sh.head.length - 1) + rows.length + '"/>') + (drawing ? '<drawing r:id="rId1"/>' : '') + '</worksheet>';
}
/* beta 1.51 (Mauro, 8/12: "un excel con un data analysis sheet con grafici e tabelle", "deve essere chiarissimo"): a chart of DrawingML,
   its numbers taken from the cells of its table (and kept in the file, so a phone viewer shows them without computing).
   k: col (columns), bar (bars across), line. cats: the rows of the categories in column c0; series: a column each, with its colour */
function chartXml(sheet, k) {
  var C = 'http://schemas.openxmlformats.org/drawingml/2006/chart', A = 'http://schemas.openxmlformats.org/drawingml/2006/main', q = "'" + sheet.replace(/'/g, "''") + "'!";
  function ref(c, r1, r2) { return q + '$' + colName(c) + '$' + (r1 + 1) + (r2 == null ? '' : ':$' + colName(c) + '$' + (r2 + 1)); }
  function txt(t, sz, b) { return '<c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="' + sz + '" b="' + (b ? 1 : 0) + '"/></a:pPr><a:r><a:rPr lang="en-GB" sz="' + sz + '" b="' + (b ? 1 : 0) + '"/><a:t>' + xmlEsc(t) + '</a:t></a:r></a:p></c:rich></c:tx>'; }
  function strCache(list) { return '<c:strCache><c:ptCount val="' + list.length + '"/>' + list.map(function (v, i) { return '<c:pt idx="' + i + '"><c:v>' + xmlEsc(v) + '</c:v></c:pt>'; }).join('') + '</c:strCache>'; }
  function numCache(list) { return '<c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="' + list.length + '"/>' + list.map(function (v, i) { return v == null || v === '' ? '' : '<c:pt idx="' + i + '"><c:v>' + v + '</c:v></c:pt>'; }).join('') + '</c:numCache>'; }
  function ln(col, w, dash) { return '<a:ln w="' + w + '"' + (k.kind === 'line' ? ' cap="rnd"' : '') + '><a:solidFill><a:srgbClr val="' + col + '"/></a:solidFill>' + (dash ? '<a:prstDash val="dash"/>' : '') + '<a:round/></a:ln>'; }
  var line = k.kind === 'line', n = k.cats.length, r1 = k.r0, r2 = k.r0 + n - 1;
  var sers = k.series.map(function (x, i) {
    var sp = line ? '<c:spPr>' + ln(x.color, 28575) + '</c:spPr><c:marker><c:symbol val="circle"/><c:size val="7"/><c:spPr><a:solidFill><a:srgbClr val="' + x.color + '"/></a:solidFill><a:ln w="12700"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:ln></c:spPr></c:marker>'
      : '<c:spPr>' + (x.pattern ? '<a:pattFill prst="wdUpDiag"><a:fgClr><a:srgbClr val="' + x.color + '"/></a:fgClr><a:bgClr><a:srgbClr val="FFFFFF"/></a:bgClr></a:pattFill>' : '<a:solidFill><a:srgbClr val="' + x.color + '"/></a:solidFill>') + '<a:ln w="6350"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:ln></c:spPr><c:invertIfNegative val="0"/>';
    var lbl = x.noLabel ? '' : '<c:dLbls><c:numFmt formatCode="' + (k.fmt || '0') + '" sourceLinked="0"/><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr><c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="900" b="1"><a:solidFill><a:srgbClr val="14213D"/></a:solidFill></a:defRPr></a:pPr><a:endParaRPr lang="en-GB"/></a:p></c:txPr><c:dLblPos val="' + (line ? 't' : (k.stacked ? 'ctr' : 'outEnd')) + '"/><c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/></c:dLbls>';
    return '<c:ser><c:idx val="' + i + '"/><c:order val="' + i + '"/><c:tx><c:strRef><c:f>' + ref(x.c, k.hr) + '</c:f>' + strCache([x.name]) + '</c:strRef></c:tx>' + sp + lbl +
      '<c:cat><c:strRef><c:f>' + ref(k.c0, r1, r2) + '</c:f>' + strCache(k.cats) + '</c:strRef></c:cat><c:val><c:numRef><c:f>' + ref(x.c, r1, r2) + '</c:f>' + numCache(x.values) + '</c:numRef></c:val>' + (line ? '<c:smooth val="0"/>' : '') + '</c:ser>';
  }).join('');
  var grid = '<c:majorGridlines><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="D5DBE6"/></a:solidFill></a:ln></c:spPr></c:majorGridlines>';
  var axTx = '<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="900"><a:solidFill><a:srgbClr val="4A5568"/></a:solidFill></a:defRPr></a:pPr><a:endParaRPr lang="en-GB"/></a:p></c:txPr>';
  var axLn = '<c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="8A94A6"/></a:solidFill></a:ln></c:spPr>';
  var horiz = k.kind === 'bar';
  var body = line ? '<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>' + sers + '<c:marker val="1"/><c:axId val="501"/><c:axId val="502"/></c:lineChart>'
    : '<c:barChart><c:barDir val="' + (horiz ? 'bar' : 'col') + '"/><c:grouping val="' + (k.stacked ? 'stacked' : 'clustered') + '"/><c:varyColors val="0"/>' + sers + '<c:gapWidth val="' + (k.stacked ? 60 : 80) + '"/>' + (k.stacked ? '<c:overlap val="100"/>' : '<c:overlap val="-10"/>') + '<c:axId val="501"/><c:axId val="502"/></c:barChart>';
  var cat = '<c:catAx><c:axId val="501"/><c:scaling><c:orientation val="' + (horiz ? 'maxMin' : 'minMax') + '"/></c:scaling><c:delete val="0"/><c:axPos val="' + (horiz ? 'l' : 'b') + '"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>' + axLn + axTx + '<c:crossAx val="502"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>';
  var val = '<c:valAx><c:axId val="502"/><c:scaling><c:orientation val="minMax"/>' + (k.max != null ? '<c:max val="' + k.max + '"/>' : '') + '<c:min val="0"/></c:scaling><c:delete val="0"/><c:axPos val="' + (horiz ? 'b' : 'l') + '"/>' + grid +
    (k.axis ? '<c:title>' + txt(k.axis, 900, false) + '<c:overlay val="0"/></c:title>' : '') + '<c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:ln><a:noFill/></a:ln></c:spPr>' + axTx + '<c:crossAx val="501"/><c:crosses val="' + (horiz ? 'max' : 'autoZero') + '"/><c:crossBetween val="between"/></c:valAx>';
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><c:chartSpace xmlns:c="' + C + '" xmlns:a="' + A + '" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><c:roundedCorners val="0"/><c:chart><c:title>' + txt(k.title, 1200, true) + '<c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>' + body + cat + val +
    '</c:plotArea><c:legend><c:legendPos val="b"/><c:overlay val="0"/>' + axTx + '</c:legend><c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart><c:spPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr></c:chartSpace>';
}
function drawingXml(charts) {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">' + charts.map(function (k, i) {
    return '<xdr:twoCellAnchor editAs="oneCell"><xdr:from><xdr:col>' + k.at[0] + '</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>' + k.at[1] + '</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>' + k.at[2] + '</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>' + k.at[3] + '</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>' +
      '<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="' + (i + 2) + '" name="' + xmlEsc(k.title) + '"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="rId' + (i + 1) + '"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>';
  }).join('') + '</xdr:wsDr>';
}
function makeXlsx(sheets) {
  var X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006/relationships';
  var files = [], ov = '', nd = 0, nc = 0;
  sheets.forEach(function (sh, i) {
    var ch = sh.charts || [];
    files.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', text: sheetXml(sh, ch.length) });
    ov += '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
    if (!ch.length) return;
    nd++; var d = nd, rels = '';
    files.push({ name: 'xl/worksheets/_rels/sheet' + (i + 1) + '.xml.rels', text: X + '<Relationships xmlns="' + P + '"><Relationship Id="rId1" Type="' + R + '/drawing" Target="../drawings/drawing' + d + '.xml"/></Relationships>' });
    files.push({ name: 'xl/drawings/drawing' + d + '.xml', text: drawingXml(ch) });
    ov += '<Override PartName="/xl/drawings/drawing' + d + '.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>';
    ch.forEach(function (k, j) { nc++; files.push({ name: 'xl/charts/chart' + nc + '.xml', text: chartXml(sh.name, k) }); rels += '<Relationship Id="rId' + (j + 1) + '" Type="' + R + '/chart" Target="../charts/chart' + nc + '.xml"/>'; ov += '<Override PartName="/xl/charts/chart' + nc + '.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>'; });
    files.push({ name: 'xl/drawings/_rels/drawing' + d + '.xml.rels', text: X + '<Relationships xmlns="' + P + '">' + rels + '</Relationships>' });
  });
  var head = [];
  head.push({ name: '[Content_Types].xml', text: X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + ov + '</Types>' });
  head.push({ name: '_rels/.rels', text: X + '<Relationships xmlns="' + P + '"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>' });
  head.push({ name: 'xl/workbook.xml', text: X + '<workbook xmlns="' + M + '" xmlns:r="' + R + '"><bookViews><workbookView/></bookViews><sheets>' + sheets.map(function (sh, i) { return '<sheet name="' + xmlEsc(sh.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>' });
  head.push({ name: 'xl/_rels/workbook.xml.rels', text: X + '<Relationships xmlns="' + P + '">' + sheets.map(function (sh, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + R + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="' + R + '/styles" Target="styles.xml"/></Relationships>' });
  head.push({ name: 'xl/styles.xml', text: X + '<styleSheet xmlns="' + M + '"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' });
  return zipStore(head.concat(files));
}
function saveFile(name, blob) { try { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); } catch (e) { S.notice = 'This screen cannot save files.'; render(); } }
function exportXlsx() {
  var db = view(), E = db.entries.filter(function (e) { return !e.del; }).sort(function (a, b) { return (a.date + a.centre + EAT_MEALS.indexOf(a.meal)) < (b.date + b.centre + EAT_MEALS.indexOf(b.meal)) ? -1 : 1; });
  var people = { name: 'People', head: ['Date', 'Day', 'Centre', 'Meal', 'Portions', 'Of which', 'Protein', 'Finished', 'Counted by', 'Saved at'], rows: [] };
  var day = { name: 'Menu', head: ['Date', 'Day', 'Centre', 'Lunch', 'Dinner', 'Nshima', 'Protein 1', 'Protein 2', 'Head cook', 'Item', 'Taken out', 'Chicken pieces', 'Left at the end of the day', 'Unit written', 'Used', 'Unit', 'Portions counted during the day', 'Amount a portion', 'Chicken pieces a portion', 'Food not counted'], rows: [] };
  var pday = { name: 'Portions a day', head: ['Date', 'Day', 'Centre', 'Portions counted', 'Dinner (menu of the week)', 'Other places (menu of the week)', 'Kitchen staff', 'Portions eaten', 'Portions cooked', 'Menu of the week', 'Why different', 'Portions remained', 'Left for another day', 'Not accounted (cooked - eaten - left)', 'Portions remained of each food', 'Given away'], rows: [] }, pseen = {};
  /* the portions counted during the day: the meals that are counted, not the dinner of the plan */
  function counted(c, d) { var cc = eatCentre(db, c), n = null; (cc ? cc.meals : []).forEach(function (m) { if (eatFixed(db, c, m) != null) return; var p = eatGet(db, 'people', c, d, m); if (p && !p.data.skip) n = (n || 0) + eatPlates(p); }); return n; }
  /* the menu of a day in columns: Lunch, Dinner, Nshima, Protein 1, Protein 2 (N/A when there is none) */
  function menuCols(c, dmn) {
    var cc = eatCentre(db, c), ms = cc ? cc.meals : [], mm = false, pr = [];
    for (var m in dmn.meals) { var x = dmn.meals[m]; if (x.mm) mm = true; (x.relish || []).forEach(function (id) { var it = eatItem(db, id); if (it && pr.indexOf(it.name) < 0) pr.push(it.name); }); if (x.other && pr.indexOf(x.other) < 0) pr.push(x.other); }
    return [ms.indexOf('Lunch') >= 0 ? 'Lunch' : 'N/A', ms.indexOf('Dinner') >= 0 ? 'Dinner' : 'N/A', mm ? 'Nshima' : 'N/A', pr[0] || 'N/A', pr.length > 1 ? pr.slice(1).join(', ') : 'N/A'];
  }
  function timeOf(iso) { return localTime(iso).slice(11); }
  var food = { name: 'Food a meal (old)', head: ['Date', 'Day', 'Centre', 'Meal', 'Menu', 'Item', 'Before', 'Back', 'Unit written', 'Used', 'Unit', 'Portions', 'Kept for later meal', 'Amount a portion', 'Food not counted'], rows: [] };
  var rec = { name: 'Delivery notes', head: ['Note no.', 'Date', 'Day', 'Centre', 'Item', 'Quantity', 'Unit', 'Should last (days)', 'Until', 'Remark', 'Received by', 'Copied by'], rows: [] };
  var end = { name: 'Stock counts', head: ['Date', 'Day', 'Centre', 'Count', 'Item', 'Expected', 'Counted', 'Difference', 'Unit', 'By'], rows: [] };
  var seen = {}, fxDay = {};
  E.forEach(function (e) { if (e.type !== 'people' || fxDay[e.centre + e.date]) return; fxDay[e.centre + e.date] = 1; var cc = eatCentre(db, e.centre); (cc ? cc.meals : []).forEach(function (m) { var fx = eatFixed(db, e.centre, m); if (fx != null) { var pf = planOrFixed(db, e.centre, e.date, m); people.rows.push([e.date, WD[eatWeekday(e.date)], shown(cc.name), m, pf[0], '', '', pf[2] ? 'Written on the day, not counted' : (pf[1] ? 'From the menu of the week, not counted' : 'Fixed number, not counted'), '', '']); } }); });
  E.forEach(function (e) {
    if (['people', 'staff', 'dbefore', 'dafter'].indexOf(e.type) < 0 || pseen[e.centre + e.date]) return; pseen[e.centre + e.date] = 1;
    var u = eatDayUse(db, e.centre, e.date), pp = planPortions(db, e.centre, e.date), na = u.cookedP != null && u.remained != null && u.base != null ? u.cookedP - u.base - u.leftPortions : '';
    pday.rows.push([e.date, WD[eatWeekday(e.date)], centreName(e.centre), counted(e.centre, e.date) == null ? '' : counted(e.centre, e.date), u.dinner == null ? '' : u.dinner, u.cooked || '', u.staff == null ? '' : u.staff, u.base == null ? '' : u.base,
      u.cookedP == null ? '' : u.cookedP, pp ? pp.tot : '', u.cookedWhy || '', u.remained == null ? '' : u.remained, u.leftPortions == null ? '' : u.leftPortions, na, u.remF ? db.items.filter(function (it) { return u.remF[it.id] != null; }).map(function (it) { return it.name + ' ' + u.remF[it.id]; }).concat(u.remF[EAT_OTHER] != null ? [((eatDayMenu(db, e.centre, e.date).meals.Lunch || {}).other || 'Other') + ' ' + u.remF[EAT_OTHER]] : []).join(', ') : '', u.given || '']);
  });
  E.forEach(function (e) {
    var c = centreName(e.centre);
    if (e.type === 'people' && eatFixed(db, e.centre, e.meal) == null) people.rows.push([e.date, WD[eatWeekday(e.date)], c, e.meal, e.data.skip ? '' : eatPlates(e), e.data.g ? e.data.n + ' ' + c + Object.keys(e.data.g).map(function (k) { return ', ' + e.data.g[k] + ' ' + k; }).join('') : '', e.data.pf ? Object.keys(e.data.pf).map(function (k) { var pit = eatItem(db, k), pdm = k === EAT_OTHER ? eatDayMenu(db, e.centre, e.date).meals : null, pom = pdm ? pdm[e.meal] || pdm.Lunch : null; return (pit ? pit.name : (pom && pom.other ? pom.other : 'Other')) + ' ' + e.data.pf[k]; }).join(', ') : '', e.data.skip ? 'Portions not counted' : (e.data.done ? 'Yes' : 'Counting'), e.byName, timeOf(e.saved)]);
    if ((e.type === 'dbefore' || e.type === 'dskip') && !seen['d' + e.centre + e.date]) {
      seen['d' + e.centre + e.date] = 1;
      var du = eatDayUse(db, e.centre, e.date), db0 = eatGet(db, 'dbefore', e.centre, e.date, ''), da = eatLeft(db, e.centre) ? eatGet(db, 'dafter', e.centre, e.date, '') : null, dmn = eatDayMenu(db, e.centre, e.date), dmt = dayMenuText(db, dmn);
      var mc = menuCols(e.centre, dmn), cnt = counted(e.centre, e.date);
      if (du.skipped) { day.rows.push([e.date, WD[eatWeekday(e.date)], c].concat(mc).concat([dmn.cook, '', '', '', '', '', '', '', cnt == null ? '' : cnt, '', '', 'Yes'])); return; }
      if (!db0) return;
      for (var did in db0.data.q) {
        if (did === 'pcs') continue; var dit = eatItem(db, did); if (!dit) continue;
        var dper = eatPerPlate(du, did), dused = du.used[did], chk = did === 'chk', pcs = db0.data.q.pcs, ppc = chk && du.pieces != null && du.closed && du.base ? du.pieces / eatBaseOf(du, 'pcs') : null;
        var lft = !eatLeft(db, e.centre) ? 'Not counted at this centre' : (!da ? 'Not yet' : (da.data.pr != null ? (du.left[did] != null ? du.left[did] : '') : (da.data.q[did] == null ? (da.data.nc && da.data.nc[did] ? 'Not counted' : '') : da.data.q[did])));
        day.rows.push([e.date, WD[eatWeekday(e.date)], c].concat(mc).concat([dmn.cook, dit.name, db0.data.q[did] == null ? 'Not counted' : db0.data.q[did], chk ? (pcs == null ? ((db0.data.nc || {}).pcs ? 'Not counted' : '') : pcs) : '', lft, unitName(dit, rowUnit(dit, (db0.data.u || {})[did])) + ((db0.data.ak || {})[did] ? ' (1 = ' + db0.data.ak[did] + ' kg)' : ''), dused == null ? '' : dused, dit.use, cnt == null ? '' : cnt, dper == null ? '' : (dit.use === 'kg' ? Math.round(dper * 1000) + ' g' : Math.round(dper * 100) / 100), ppc == null ? '' : Math.round(ppc * 100) / 100, '']));
      }
    }
    if ((e.type === 'before' || e.type === 'skip') && !seen[e.centre + e.date + e.meal]) {
      seen[e.centre + e.date + e.meal] = 1;
      var u = eatMealUse(db, e.centre, e.date, e.meal), b = eatGet(db, 'before', e.centre, e.date, e.meal), a = eatGet(db, 'after', e.centre, e.date, e.meal), mn = eatMenuOf(db, e.centre, e.date, e.meal);
      var menuTxt = menuText(db, mn, e.meal);
      if (u.skipped) { food.rows.push([e.date, WD[eatWeekday(e.date)], c, e.meal, menuTxt, '', '', '', '', '', '', u.plates, '', '', 'Yes']); return; }
      if (!b) return;
      for (var id in b.data.q) {
        var it = id === 'pcs' ? { name: 'Chicken pieces', use: 'pieces' } : eatItem(db, id), per = id === 'pcs' ? null : eatPerPlate(u, id);
        var used = id === 'pcs' ? u.pieces : u.used[id];
        if (id === 'pcs' && u.pieces != null && u.hasAfter && u.base) per = u.pieces / u.base;
        food.rows.push([e.date, WD[eatWeekday(e.date)], c, e.meal, menuTxt, it.name, b.data.q[id] == null ? 'Not counted' : b.data.q[id], a ? (a.data.q[id] == null ? (a.data.nc && a.data.nc[id] ? 'Not counted' : '') : a.data.q[id]) : 'Not yet', id === 'pcs' ? 'pieces' : (rowUnit(it, (b.data.u || {})[id]) === 'unit' ? it.unit : it.use), used == null ? '' : used, it.use, u.plates, u.kept, per == null ? '' : (it.use === 'kg' ? Math.round(per * 1000) + ' g' : Math.round(per * 100) / 100), '']);
      }
    }
    if (e.type === 'received') for (var r in e.data.q) if (e.data.q[r] != null && eatItem(db, r)) rec.rows.push(['', e.date, WD[eatWeekday(e.date)], c, eatItem(db, r).name, e.data.q[r], eatItem(db, r).unit, '', '', 'Old screen: food delivered', '', e.byName]);
    if (e.type === 'note' && !e.data.off) {
      /* the note's own centre gets what is left after the parts for other places; each part is a row for its place */
      var own = eatNoteQ(e, e.centre), noteRow = function (place, q, remark) { for (var r2 in q) if (q[r2] != null && eatItem(db, r2)) rec.rows.push([Number(e.data.no), e.date, WD[eatWeekday(e.date)], place, eatItem(db, r2).name, q[r2], eatItem(db, r2).unit, e.data.days ? e.data.days : '', eatNoteUntil(e), remark, e.data.recv, e.byName]); };
      noteRow(c, own, e.data.remark);
      (e.data.parts || []).forEach(function (pt) { noteRow(shown(pt.name), pt.q, 'Part of the note for ' + c); });
    }
    if (e.type === 'endweek' || e.type === 'startweek') { var st = eatStock(db, e.centre, e.date, e.type === 'startweek'); for (var k in e.data.q) { var x = st[k], cnt = e.data.q[k]; if (!eatItem(db, k)) continue; end.rows.push([e.date, WD[eatWeekday(e.date)], c, e.type === 'startweek' ? 'Start of the week' : 'End of the week', eatItem(db, k).name, x ? x.expected : '', cnt == null ? 'Not counted' : cnt, cnt != null && x && x.expected != null ? Math.round((cnt - x.expected) * 100) / 100 : '', eatItem(db, k).unit + (e.data.ab && e.data.ab[k] ? ' (about)' : '') + (e.data.alt && e.data.alt[k] ? ' (written: ' + altWords(eatItem(db, k), e.data.alt[k]) + ')' : ''), e.byName]); } }
  });
  var stock = { name: 'In the store now', head: ['Centre', 'Item', 'Last count', 'Date of the count', 'Delivered since', 'Used since', 'Now (expected)', 'Unit'], rows: [] };
  canteens(db).forEach(function (c) { var st = eatStock(db, c.id, todayStr()); db.items.forEach(function (it) { var s = st[it.id]; if (s) stock.rows.push([shown(c.name), it.name, s.start, s.startDate || '', s.inn, s.used, s.expected, it.unit]); }); });
  /* the store week by week, from the first week with data: expected next to counted */
  var chk = { name: 'Store check by week', head: ['Week from', 'Week to', 'Centre', 'Item', 'Unit', 'Start', 'Delivered', 'Cooked', 'Expected', 'Counted', 'Difference', 'Start from the count of', 'End counted on', 'Days with a daily count', 'Days'], rows: [] };
  var firstW = E.length ? eatMonday(E[0].date) : eatMonday(todayStr());
  for (var wk = firstW, g = 0; wk <= eatMonday(todayStr()) && g < 120; wk = eatAddDays(wk, 7), g++) canteens(db).forEach(function (c) {
    var w = eatWeekCheck(db, c.id, wk, todayStr());
    db.items.forEach(function (it) { var x = w.items[it.id]; if (!x || (!x.start && !x.inn && !x.used && !x.counted)) return; chk.rows.push([wk, eatAddDays(wk, 6), shown(c.name), it.name, it.unit, x.start == null ? '' : x.start, x.inn, x.used, x.expected == null ? '' : x.expected, x.counted === undefined ? 'Not yet' : (x.counted === null ? 'Not counted' : x.counted), x.diff == null ? '' : x.diff, w.startDate, w.endDate, w.daysFood, w.days]); });
  });
  people.rows.sort(function (a, b) { var ka = a[0] + a[2] + EAT_MEALS.indexOf(a[3]), kb = b[0] + b[2] + EAT_MEALS.indexOf(b[3]); return ka < kb ? -1 : (ka > kb ? 1 : 0); });
  var com = { name: 'Comments', head: ['Time', 'Who', 'Screen', 'Comment', 'Done'], rows: (db.comments || []).map(function (c) { return [localTime(c.at), c.byName, c.screen, c.text, c.done ? 'Done' : '']; }) };
  /* the plans of the week: one row for each day, meal or place, and food (beta 1.3) */
  var plans = { name: 'Plans', head: ['Week of', 'Date', 'Day', 'Centre', 'Food of the day', 'Meal or place', 'People', 'Item', 'Quantity', 'Unit', 'Taken out', 'Written by'], rows: [] };
  E.forEach(function (e) {
    if (e.type !== 'plan') return; var c = shown((eatCentre(db, e.centre) || {}).name || e.centre);
    for (var w = 0; w < 7; w++) {
      var d = (e.data.days || {})[String(w)]; if (!d) continue; var dt = eatAddDays(e.date, w), k;
      for (k in (d.p || {})) plans.rows.push([e.date, dt, WD[eatWeekday(dt)], c, d.food || '', k, d.p[k], '', '', '', '', e.byName || '']);
      for (k in (d.o || {})) plans.rows.push([e.date, dt, WD[eatWeekday(dt)], c, d.food || '', 'For ' + k, d.o[k], '', '', '', '', e.byName || '']);
      for (k in (d.q || {})) { var it = eatItem(db, k); if (!it) continue; var b = eatGet(db, 'dbefore', e.centre, dt, ''), tk = b && b.data.q[k] != null && !(b.data.nc || {})[k] ? eatConv(it, b.data.q[k], (b.data.u || {})[k]).unit : null;
        plans.rows.push([e.date, dt, WD[eatWeekday(dt)], c, d.food || '', '', '', it.name, d.q[k], it.unit, tk == null ? (b ? 'Not counted' : '') : tk, e.byName || '']); }
    }
  });
  /* beta 1.50 (Mauro, 8/12: "esportare un excel con un data analysis sheet"): one row per canteen and measure, all the weeks together (eatOverall) */
  var ana = { name: 'Analysis', head: ['Canteen', 'Measure', 'Value', 'Unit', 'Detail'], rows: [] }, WDL = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  canteens(db).forEach(function (c) {
    var o = eatOverall(db, c.id, todayStr()), m = o.meals, nm = shown(c.name), r1 = function (x) { return Math.round(x * 10) / 10; };
    if (m.n) {
      ana.rows.push([nm, 'Meals a day, mean', r1(m.mean), 'portions', m.n + ' counted days, from ' + o.first]);
      ana.rows.push([nm, 'Meals a day, spread (SD)', r1(m.sd), 'portions', '']);
      ana.rows.push([nm, 'Meals a day, lowest', m.min, 'portions', m.minDay]);
      ana.rows.push([nm, 'Meals a day, highest', m.max, 'portions', m.maxDay]);
      m.wd.forEach(function (x, i) { if (x) ana.rows.push([nm, 'Meals on ' + WDL[i] + ', mean', r1(x.mean), 'portions', x.n + ' days']); });
    }
    if (o.left.days) {
      ana.rows.push([nm, 'Portions cooked', o.left.cooked, 'portions', o.left.days + ' days with cooked, eaten and left']);
      ana.rows.push([nm, 'Left at the end of the day', Math.round(1000 * o.left.left / o.left.cooked) / 10, '% of cooked', o.left.left + ' portions']);
      ana.rows.push([nm, 'Not accounted', Math.round(1000 * o.left.unacc / o.left.cooked) / 10, '% of cooked', o.left.unacc + ' portions']);
    }
    db.items.forEach(function (it) {
      var ps = eatPortionStats(db, c.id, it.id, todayStr()); if (ps && ps.n) ana.rows.push([nm, it.name + ' a portion', Math.round(ps.mean * 1000) / 1000, it.use, ps.n + ' days, spread ' + Math.round(ps.sd * 1000) / 1000]);
      var f = o.food[it.id]; if (!o.store || !f || !f.total || f.pct == null) return;
      ana.rows.push([nm, it.name + ' traced', f.pct, '%', 'start ' + f.start + ' + delivered ' + f.inn + ' = ' + Math.round(f.total * 100) / 100 + ' ' + it.unit + '; taken out ' + f.used + ', left ' + f.end + ' (' + o.store.startDate + ' to ' + o.store.endDate + ')']);
      if (f.maybe) ana.rows.push([nm, it.name + ' maybe on days not written', Math.round(100 * f.maybe / f.total), '%', f.maybe + ' ' + it.unit + ' on ' + o.store.noFood.join(', ')]);
    });
  });
  saveFile('CYP-EAT_' + todayStr() + '.xlsx', makeXlsx([chartSheet(db), ana, people, pday, day].concat(food.rows.length ? [food] : []).concat([rec]).concat(plans.rows.length ? [plans] : []).concat([end, chk, stock, com])));
}

/* beta 1.51 (Mauro, 8/12: "grafici e tabelle, deve essere chiarissimo"): the first sheet, Charts. The three charts of the Home, one under the
   other, each under its table: the title, the answer in one sentence, how it is counted, the table, then the chart (its numbers are the table's) */
var XL_HEX = { LUI: '3A5EA8', MIN: 'ECC000', NKW: '319536', MCU: 'AEB616', UKU: 'A17B1A' };
function chartSheet(db) {
  var t = todayStr(), all = canteens(db), sum = eatSummary(db, all.map(function (c) { return c.id; }), t), cur = eatMonday(t);
  var sh = { name: 'Charts', head: ['CYP EAT: the canteens in three charts, ' + dayName(t)], rows: [], bold: {}, plain: true, widths: [30, 14, 14, 14, 14, 14, 14, 14], charts: [] };
  function push(r, b) { if (b) sh.bold[sh.rows.length + 1] = 1; sh.rows.push(r); return sh.rows.length; }   /* the sheet row (0 = head) of the row pushed */
  function hex(c) { return XL_HEX[c.id] || '8A94A6'; }
  push(['Each chart shows the table just above it. The details are in the next sheets (Analysis, Portions a day, Store check by week).']);
  push(['']);
  function block(title, answer, how, head, rows, k) {
    push([title], true); if (answer) push([answer]); push([how]);
    var hr = push(head, true), r0 = hr + 1; rows.forEach(function (r) { push(r); });
    k.title = title; k.hr = hr; k.r0 = r0; k.c0 = 0; k.cats = rows.map(function (r) { return String(r[0]); });
    k.series.forEach(function (x) { x.values = rows.map(function (r) { return r[x.c]; }); });
    var top = sh.rows.length + 1; k.at = [0, top, 7, top + 20]; sh.charts.push(k);
    for (var i = 0; i < 22; i++) push(['']);
  }
  var r1 = function (x) { return Math.round(x * 10) / 10; }, ord = [1, 2, 3, 4, 5, 6, 0];
  /* 1. meals a day by day of the week */
  var cs1 = all.filter(function (c) { return sum.c[c.id].o.meals.n; });
  if (cs1.length) {
    var days = ord.filter(function (i) { return cs1.some(function (c) { return sum.c[c.id].o.meals.wd[i]; }); });
    block('Meals a day, by day of the week', findWeekday(all, sum), 'The mean of the days counted on that day of the week, in the school term (the school holidays are left out), since each canteen started.', ['Day'].concat(cs1.map(function (c) { return shown(c.name); })),
      days.map(function (i) { return [WD[i]].concat(cs1.map(function (c) { var x = sum.c[c.id].o.meals.wd[i]; return x ? Math.round(x.mean) : ''; })); }),
      { kind: 'col', axis: 'meals a day', series: cs1.map(function (c, j) { return { name: shown(c.name), c: j + 1, color: hex(c) }; }) });
  }
  /* 3. leftovers */
  var lv = leftVals(all, sum);
  if (lv.length) block('Leftovers and portions unexplained, in % of the portions cooked', findLeft(all, sum), 'Portions, not food. Only the days with the portions cooked, eaten and left all written; nothing estimated. Unexplained = cooked − eaten − left: portions nobody counted as eaten or left. Margin 5%: counting by hand loses a few portions in a hundred; above 5% is worth a question.', ['Canteen', 'Left over %', 'Unexplained %', 'Portions cooked', 'Days', 'Portions left over', 'Portions unexplained'],
    lv.map(function (x) { return [shown(x.c.name), r1(x.left), r1(x.una), x.l.cooked, x.l.days, x.l.left, x.l.unacc]; }),
    { kind: 'bar', axis: '% of the portions cooked', fmt: '0.0', max: Math.max(10, Math.ceil(Math.max.apply(null, lv.map(function (x) { return Math.max(x.left, Math.abs(x.una)); })) / 5) * 5), series: [{ name: 'Left over %', c: 1, color: '0091D5' }, { name: 'Unexplained %', c: 2, color: '0A2A5C' }] });
  /* 4. food traced */
  var tr = [];
  all.forEach(function (c) { var o = sum.c[c.id].o; if (!o.store) return; db.items.forEach(function (it) { var f = o.food[it.id]; if (!f || !f.total || f.pct == null) return;
    tr.push([shown(c.name) + ', ' + it.name.toLowerCase(), f.pct, f.pctMaybe - f.pct, Math.max(0, 100 - f.pctMaybe), Math.round(f.total * 100) / 100, Math.round(f.traced * 100) / 100, Math.round(f.maybe * 100) / 100, Math.round(Math.max(0, f.total - f.traced - f.maybe) * 100) / 100, it.unit, dayName(o.store.startDate), dayName(o.store.endDate)]); }); });
  if (tr.length) block('Food traced: from the deliveries to the plates, in % of the food that came in', findTraced(db, all, sum), 'Came in = in the fridge at the first weekly stock count + the deliveries. Written = taken out for cooking (each day) + left in the fridge at the last count. Maybe = what the days with nothing written (weekend, days not counted) could have used: their usual meals (mean + 1.645 standard deviations, a quarter more for a second protein) times the food a portion; a ceiling, not a measure. The rest is not traced. Under 90% is to check',
    ['Canteen and food', 'Written %', 'Maybe %', 'Not traced %', 'Came in', 'Written', 'Maybe', 'Not traced', 'Unit', 'From', 'To'], tr,
    { kind: 'bar', stacked: true, max: 100, fmt: '0;-0;;', axis: '% of the food that came in', series: [{ name: 'Written %', c: 1, color: '0B5FA5' }, { name: 'Maybe %', c: 2, color: '0091D5', pattern: true }, { name: 'Not traced %', c: 3, color: 'D5DBE6' }] });
  if (!sh.charts.length) push(['Nothing counted yet.']);
  return sh;
}

/* ===================== events ===================== */
document.addEventListener('click', function (ev) {
  var el = ev.target.closest('[data-a]'); if (!el || el.disabled) return;
  /* each press may show its red message again (the same words after a second Save) */
  var a = el.getAttribute('data-a'); if (A[a]) { ev.preventDefault(); S.noticeSeen = null; A[a](el); }
});
/* a table row that opens a record takes Enter and Space like a button */
document.addEventListener('keydown', function (ev) {
  var el = ev.target; if ((ev.key !== 'Enter' && ev.key !== ' ') || !el.classList || !(el.classList.contains('cyp-tr--link') || el.classList.contains('dg--go'))) return;
  ev.preventDefault(); el.click();
});
document.addEventListener('input', function (ev) {
  var el = ev.target;
  if (el.hasAttribute('data-f')) { S.f[el.getAttribute('data-f')] = el.value; if (S.scr === 'note' && el.getAttribute('data-f') === 'date') { S.f.dateWas = ''; S.f.dateWhy = ''; S.f.dateFrom = ''; } if (S.scr === 'note' && el.getAttribute('data-f') === 'no') S.f.noGuess = false; if (el.getAttribute('data-f').indexOf('bk_') === 0) liveUpdate(); }
  if (el.hasAttribute('data-pl')) plSet(el.getAttribute('data-pl'), el.value);
  if (el.hasAttribute('data-mv')) S.f.meals[el.getAttribute('data-mv')][el.getAttribute('data-k')] = el.value;
  if (el.hasAttribute('data-q')) { var k = el.getAttribute('data-q'); if (k === 'kept') S.f.kept = el.value; else S.f.q[k] = el.value; liveUpdate(); }
});
function keepInputs() {
  var k = document.createElement('div'); k.id = 'keep'; k.style.display = 'none';
  k.innerHTML = '<input id="cam" type="file" accept="image/*" capture="environment"><input id="gal" type="file" accept="image/*">';
  document.body.appendChild(k);
  ['cam', 'gal'].forEach(function (id) { document.getElementById(id).addEventListener('change', function () { if (S.sess && S.scr === 'plan') A.planPhoto(this); else if (S.sess && S.scr === 'deliver') A.photo(this); else if (S.sess && S.scr === 'snap') A.snap(this); else this.value = ''; }); });
}
keepInputs();
/* beta 1.40: while a finger is down no redraw happens; the one held back comes a moment after it is up (after the click it makes) */
document.addEventListener('pointerdown', function () { S.pressing = true; }, { passive: true, capture: true });
function pressEnd() { S.pressing = false; setTimeout(function () { if (!S.pressing && S.waiting && !S.modal) { var ae = document.activeElement; if (!(ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA'))) render(); } }, 350); }
document.addEventListener('pointerup', pressEnd, { passive: true, capture: true });
document.addEventListener('pointercancel', pressEnd, { passive: true, capture: true });
/* iPhone shows the pressed state of a button only when the page listens to touches */
document.addEventListener('touchstart', function () {}, { passive: true });
document.addEventListener('change', function (ev) { var el = ev.target; if (el.hasAttribute && el.hasAttribute('data-a-change') && A[el.getAttribute('data-a-change')]) A[el.getAttribute('data-a-change')](el); });
window.addEventListener('online', function () { S.online = true; sync(); bgRender(); });
window.addEventListener('offline', function () { S.online = false; bgRender(); });
if (WIDE.addEventListener) WIDE.addEventListener('change', function () { bgRender(); }); else if (WIDE.addListener) WIDE.addListener(function () { bgRender(); });
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); S.installEvt = e; KV.set('installed', false); if (S.modal === installModal) drawModal(); else bgRender(); setTimeout(installAsk, 1500); });
window.addEventListener('appinstalled', function () { S.installEvt = null; KV.set('installed', true); if (S.modal === installModal) closeModal(); bgRender(); });
setInterval(function () { if ((S.sess || S.queue.length) && document.visibilityState === 'visible') sync(); }, 30000);
/* beta 1.37: another tab of this phone changed the list of the changes waiting: this tab takes it */
window.addEventListener('storage', function (ev) { if (ev.key === 'eat-queue') { qFresh(); changed(); bgRender(); } });
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState === 'hidden') { peopleFlush(); if (S.sess && S.scr === 'after') saveDayNote(); S.hiddenAt = Date.now(); return; }
  if (!S.sess) return;
  var away = S.hiddenAt ? Date.now() - S.hiddenAt : 0; S.hiddenAt = 0;
  /* back after 30 minutes: the day is asked again; from the count of the people (saved by itself) the centre too */
  newDay(); if (away > 30 * 60000 && S.dayOk && S.sess.mode === 'entry') { askDay(true); if (S.scr === 'people') { peopleFlush(); S.afterCentre = 'people'; S.scr = 'centre'; } bgRender(); }
  sync();
});
window.addEventListener('pagehide', function () { peopleFlush(); if (S.sess && S.scr === 'after') saveDayNote(); });
/* the app left open overnight, with or without internet: the next day starts on the new date */
function newDay() {
  var t = todayStr(); if (!S.today) S.today = t;
  if (t === S.today) return;
  var wasToday = S.date === S.today; S.today = t;
  askDay(true);
  if (wasToday) { peopleFlush(); S.date = t; S.week = eatMonday(t); S.pick = t; S.calM = t.slice(0, 8) + '01'; fixMeal(); enter(S.scr); render(); }
  else bgRender();
}
setInterval(function () { if (S.sess) newDay(); }, 60000);


function boot() {
  /* the app puts each page where it was (go, render); the browser must not move it again after Back */
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}
  readLink();
  if ('serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('sw.js').catch(function () {}); } catch (e) {} }
  if (!S.cfg) { S.scr = 'nolink'; return render(); }
  if (S.sess) { startSession(); hello(); return; }
  S.scr = 'signin'; render();
  hello().then(function (res) { if (res && res.empty) { S.scr = 'setup'; S.f = {}; } render(); });
}
boot();
