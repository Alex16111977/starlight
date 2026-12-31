/* Starlight «Скопіювати урок»: a button at the top of every lesson that puts the lesson's text into the clipboard,
   in the language that is on the screen. Loaded by theme.js, so every page gets it without its own script tag.
   Menu pages (shelves, authors, topics), the diary and the Harada plan get no button. */
(function () {
  'use strict';
  if (window.slCopy) return;

  var d = document.documentElement;
  var UI = {
    uk: { idle: '⧉ Скопіювати урок', ok: '✓ Скопійовано', fail: 'Не вдалося скопіювати' },
    de: { idle: '⧉ Lektion kopieren', ok: '✓ Kopiert', fail: 'Kopieren ging nicht' }
  };
  /* controls, navigation to other pages and the reader's own journal are not part of the lesson */
  var SKIP = '.header,.back,.audio-player,.read-toggle,.sl-copy-bar,.jr,.nav-card,.nav-bottom,.nav-next,.next-link,.link-card,.pager,' +
    '.toc,.parts-toc,nav,button,input,textarea,select,script,style,svg,canvas,template,noscript';
  /* blocks that are set off by an empty line */
  var PARA = 'p,h1,h2,h3,h4,ul,ol,table,.section,.card,.cards,.section-title,.page-title,.page-subtitle,.quote,.quote-block,.hero-quote,' +
    '.divider,.num-list,.highlight,.final-quote,.part-head,.warn-card,.compare,.phrases,.phrase,.story,.step-card,.remedy,.question-card,.col,.stat,.sl-vocab';
  var INLINE = /^(A|ABBR|B|BDI|CITE|CODE|EM|I|MARK|Q|S|SMALL|STRONG|SUB|SUP|U|TIME|DEL|INS)$/;
  var NUMBER = /^\d{1,3}[.)]?$/;
  var SYMBOLS = /^[^0-9A-Za-zÀ-ɏͰ-Ͽ\u0400-\u04FF]+$/;

  function lessonText(root) {
    var out = '', pending = 0, glue = false;
    function gap(n) { if (!glue && out) pending = Math.max(pending, n); }
    function put(s) {
      s = s.replace(/\s+/g, ' ');
      if (!s) return;
      if (s === ' ') { if (out && !pending && !glue && !/\s$/.test(out)) out += ' '; return; }
      if (pending) { out = out.replace(/ +$/, '') + (pending > 1 ? '\n\n' : '\n'); s = s.replace(/^ /, ''); pending = 0; }
      else if (!out || glue || /\s$/.test(out)) s = s.replace(/^ /, '');
      glue = false;
      out += s;
    }
    /* what stands before the text of the same line: a number badge, an icon, a list dot */
    function lead(mark) { gap(1); put(mark); glue = true; }
    function isFirst(n) {
      for (var p = n.previousSibling; p; p = p.previousSibling) if (p.nodeType !== 8 && /\S/.test(p.textContent)) return false;
      return true;
    }
    function walk(n) {
      if (n.nodeType === 3) { put(n.nodeValue); return; }
      if (n.nodeType !== 1 || n.matches(SKIP)) return;
      var css = getComputedStyle(n), tag = n.tagName;
      if (css.display === 'none') return;                 /* e.g. the German top words while reading in Ukrainian */
      if (tag === 'BR') { if (n.closest('.page-title')) put(' '); else gap(1); return; }
      var t = n.textContent.trim();
      if (t && t.length <= 4 && !INLINE.test(tag) && n.nextElementSibling && isFirst(n) && (NUMBER.test(t) || SYMBOLS.test(t))) {
        lead(NUMBER.test(t) ? t.replace(/[.)]$/, '') + '. ' : t + ' ');
        return;
      }
      if (tag === 'LI') lead('• ');
      if (t && n.classList.contains('hero-author') && !/^[—–-]/.test(t)) lead('— ');
      var cell = css.display === 'table-cell';
      if (cell && n.previousElementSibling) { put(' — '); glue = true; }
      var block = !cell && !INLINE.test(tag) && !/^(inline|contents)/.test(css.display);
      var lines = block ? (n.matches(PARA) ? 2 : 1) : 0;
      if (lines) gap(lines);
      for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
      if (lines) gap(lines);
    }
    walk(root);
    return out.replace(/ +\n/g, '\n').trim();
  }

  /* the lesson area of this page, or null when the page is not a lesson */
  function lesson() {
    var c = document.querySelector('.content');
    if (!c || !c.querySelector('.page-title')) return null;
    if (/(harada-2027|vpravy)(\.html)?$/.test(location.pathname)) return null;
    if (c.querySelector('.nav-card') && !c.querySelector('.card-text,.num-text')) return null;   /* a menu */
    return c;
  }

  function oldCopy(text) {
    return new Promise(function (done, failed) {
      var area = document.createElement('textarea'), ok = false;
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0';
      document.body.appendChild(area);
      area.focus({ preventScroll: true });
      area.select();
      area.setSelectionRange(0, text.length);
      try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(area);
      if (ok) done(); else failed(new Error('copy'));
    });
  }
  function toClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).catch(function () { return oldCopy(text); });
    return oldCopy(text);
  }

  function addStyles() {
    var st = document.createElement('style');
    st.id = 'sl-copy-css';
    st.textContent =
      '.content .page-title.sl-has-copy,.content .page-subtitle.sl-has-copy{margin-bottom:20px}' +
      '.sl-copy-bar{display:flex;justify-content:center;position:relative;z-index:2;margin:0 0 40px;' +
        'opacity:0;animation:slCopyIn .8s .75s ease forwards}' +
      '@keyframes slCopyIn{to{opacity:1}}' +
      '.sl-copy{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-width:210px;min-height:42px;padding:10px 22px;' +
        'border-radius:999px;font:400 13px/1.3 Montserrat,system-ui,sans-serif;letter-spacing:.04em;cursor:pointer;' +
        'border:1px solid rgba(122,95,190,.34);background:rgba(255,255,255,.72);color:rgba(36,40,68,.92);transition:background .2s,border-color .2s}' +
      '.sl-copy:hover{background:#fff;border-color:rgba(122,95,190,.7)}' +
      '.sl-copy:focus-visible{outline:2px solid rgba(122,95,190,.8);outline-offset:3px}' +
      'html[data-native=dark] .sl-copy{border-color:rgba(170,190,255,.32);background:rgba(255,255,255,.06);color:rgba(222,230,255,.94)}' +
      'html[data-native=dark] .sl-copy:hover{background:rgba(255,255,255,.12);border-color:rgba(170,190,255,.62)}' +
      '@media print{.sl-copy-bar{display:none}}';
    document.head.appendChild(st);
  }

  function init() {
    var box = lesson();
    if (!box) return;
    addStyles();
    var after = box.querySelector('.page-subtitle') || box.querySelector('.page-title');
    var bar = document.createElement('div');
    bar.className = 'sl-copy-bar';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sl-copy';
    btn.setAttribute('aria-live', 'polite');
    bar.appendChild(btn);
    after.classList.add('sl-has-copy');
    after.parentNode.insertBefore(bar, after.nextSibling);

    var state = 'idle', timer = 0;
    function show(s) {
      state = s;
      btn.textContent = UI[d.getAttribute('data-sl-lang') === 'de' ? 'de' : 'uk'][s];
    }
    function flash(s) {
      clearTimeout(timer);
      show(s);
      timer = setTimeout(function () { show('idle'); }, 2000);
    }
    btn.addEventListener('click', function () {
      toClipboard(lessonText(box)).then(function () { flash('ok'); }, function () { flash('fail'); });
    });
    /* lang.js marks the chosen language on <html> */
    if (window.MutationObserver) new MutationObserver(function () { show(state); }).observe(d, { attributes: true, attributeFilter: ['data-sl-lang'] });
    show('idle');
  }

  window.slCopy = { text: function () { var box = lesson(); return box ? lessonText(box) : null; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
