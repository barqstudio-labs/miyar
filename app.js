(function () {
  'use strict';
  var UNITS = {
    'جم':   { base: 'كجم',  factor: 0.001, label: 'الكيلو' },
    'كجم':  { base: 'كجم',  factor: 1,     label: 'الكيلو' },
    'مل':   { base: 'لتر',  factor: 0.001, label: 'اللتر' },
    'لتر':  { base: 'لتر',  factor: 1,     label: 'اللتر' },
    'قطعة': { base: 'قطعة', factor: 1,     label: 'القطعة' }
  };
  var nf = new Intl.NumberFormat('ar-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var nfInt = new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 0 });
  var rowsEl = document.getElementById('rows');
  var resPanel = document.getElementById('resultPanel');
  var resEl = document.getElementById('results');
  var noteEl = document.getElementById('note');
  var seq = 0;

  function fmt(n) { return nf.format(n); }

  var AR_DIGITS = { '\u0660': '0', '\u0661': '1', '\u0662': '2', '\u0663': '3', '\u0664': '4', '\u0665': '5', '\u0666': '6', '\u0667': '7', '\u0668': '8', '\u0669': '9' };
  function parseNum(raw) {
    if (raw == null) return NaN;
    var s = String(raw).trim();
    if (!s) return NaN;
    s = s.replace(/[\u0660-\u0669]/g, function (ch) { return AR_DIGITS[ch]; });
    s = s.replace(/[\u066B\u060C,]/g, '.').replace(/[\u066C\s]/g, '');
    s = s.replace(/[^0-9.]/g, '');
    if ((s.match(/\./g) || []).length > 1) s = s.replace(/\.(?=.*\.)/g, '');
    return parseFloat(s);
  }

  function addRow(focus) {
    seq += 1;
    var wrap = document.createElement('div');
    wrap.className = 'offer';
    wrap.innerHTML =
      '<div class="offer-head"><span class="offer-num">العرض ' + nfInt.format(seq) + '</span>' +
      '<button type="button" class="del" aria-label="احذف العرض ' + nfInt.format(seq) + '">احذف</button></div>' +
      '<div class="name"><label for="n' + seq + '">اسم المنتج (اختياري)</label>' +
      '<input id="n' + seq + '" class="in-name" type="text" placeholder="مثال: أرز مصري" autocomplete="off"></div>' +
      '<div><label for="p' + seq + '">السعر (ج.م)</label>' +
      '<input id="p' + seq + '" class="in-price" type="text" inputmode="decimal" autocomplete="off" placeholder="٠٫٠٠"></div>' +
      '<div class="qty"><div><label for="q' + seq + '">الكمية</label>' +
      '<input id="q' + seq + '" class="in-qty" type="text" inputmode="decimal" autocomplete="off" placeholder="٠"></div>' +
      '<div><label for="u' + seq + '">الوحدة</label><select id="u' + seq + '" class="in-unit">' +
      '<option>كجم</option><option>جم</option><option>لتر</option><option>مل</option><option>قطعة</option>' +
      '</select></div></div>';
    var lastUnit = null;
    try { lastUnit = localStorage.getItem('miyar.unit'); } catch (err) {}
    var sel = wrap.querySelector('.in-unit');
    if (lastUnit && UNITS[lastUnit]) sel.value = lastUnit;
    sel.addEventListener('change', function () {
      try { localStorage.setItem('miyar.unit', sel.value); } catch (err) {}
    });
    rowsEl.appendChild(wrap);
    wrap.querySelector('.del').addEventListener('click', function () {
      wrap.remove();
      renumber();
      if (!rowsEl.children.length) addRow(false);
    });
    if (focus) wrap.querySelector('.in-price').focus();
  }

  function renumber() {
    var rows = rowsEl.children;
    for (var i = 0; i < rows.length; i++) {
      var num = rows[i].querySelector('.offer-num');
      var del = rows[i].querySelector('.del');
      num.textContent = 'العرض ' + nfInt.format(i + 1);
      del.setAttribute('aria-label', 'احذف العرض ' + nfInt.format(i + 1));
    }
  }

  function collect() {
    var out = [];
    var rows = rowsEl.children;
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var price = parseNum(r.querySelector('.in-price').value);
      var qty = parseNum(r.querySelector('.in-qty').value);
      var unit = r.querySelector('.in-unit').value;
      var name = (r.querySelector('.in-name').value || '').trim();
      if (!(price > 0) || !(qty > 0)) continue;
      var u = UNITS[unit];
      out.push({
        name: name || 'العرض ' + nfInt.format(i + 1),
        base: u.base,
        per: price / (qty * u.factor),
        raw: price + ' ج.م / ' + nfInt.format(qty) + ' ' + unit
      });
    }
    return out;
  }

  function render() {
    var items = collect();
    resEl.innerHTML = '';
    if (items.length < 2) {
      resPanel.hidden = false;
      noteEl.textContent = items.length === 1
        ? 'محتاج عرضين على الأقل عشان المقارنة تبقى مفيدة.'
        : 'اكتب السعر والكمية لعرضين على الأقل، وبعدها اضغط «قارن».';
      return;
    }
    var groups = {};
    items.forEach(function (it) { (groups[it.base] = groups[it.base] || []).push(it); });
    var bests = [];
    Object.keys(groups).forEach(function (base) {
      var arr = groups[base].slice().sort(function (a, b) { return a.per - b.per; });
      arr.forEach(function (it, idx) {
        if (idx === 0 && arr.length > 1) bests.push(it);
        var li = document.createElement('li');
        if (idx === 0 && arr.length > 1) li.className = 'best';
        var unitWord = base === 'كجم' ? 'الكيلو' : base === 'لتر' ? 'اللتر' : 'القطعة';
        li.innerHTML = '<span class="who">' + esc(it.name) + '</span>' +
          '<span class="val">' + fmt(it.per) + ' ج.م / ' + unitWord +
          (idx === 0 && arr.length > 1 ? ' <span class="badge">الأرخص</span>' : '') + '</span>';
        resEl.appendChild(li);
      });
      if (arr.length < 2) {
        var li2 = document.createElement('li');
        li2.className = 'val';
        li2.textContent = 'محتاج عرضين بنفس الوحدة (' + base + ') عشان المقارنة تبقى عادلة.';
        resEl.appendChild(li2);
      }
    });
    resPanel.hidden = false;
    noteEl.textContent = bests.length
      ? 'المقارنة بسعر الوحدة، مش بسعر العبوة.'
      : 'مفيش وحدتين متطابقتين — أضف عرض تاني بنفس الوحدة.';
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  document.getElementById('addBtn').addEventListener('click', function () { addRow(true); });
  document.getElementById('calcBtn').addEventListener('click', render);
  rowsEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); render(); }
  });

  var themeBtn = document.getElementById('themeBtn');
  function setTheme(dark) {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    themeBtn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    try { localStorage.setItem('miyar.theme', dark ? 'dark' : 'light'); } catch (err) {}
  }
  themeBtn.addEventListener('click', function () {
    setTheme(document.documentElement.getAttribute('data-theme') !== 'dark');
  });
  try {
    var saved = localStorage.getItem('miyar.theme');
    if (saved === 'dark') setTheme(true);
  } catch (err) {}

  addRow(false); addRow(false);
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
