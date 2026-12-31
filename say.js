/* Starlight 🔊: the German top words at the end of a lesson. A button says the word, then its sentence
   (audio/de-words). Loaded by theme.js, so the pages need no script tag of their own. */
(function () {
  'use strict';
  var cs = document.currentScript, base = cs && cs.src ? cs.src.replace(/[^\/]*$/, '') : '';
  var player = new Audio(), queue = [], btn = null, turn = 0;

  function off() {
    turn++;
    if (btn) { btn.classList.remove('playing'); btn.setAttribute('aria-pressed', 'false'); }
    btn = null; queue = [];
  }
  function next() {
    var name = queue.shift();
    if (!name) return off();
    var mine = turn, p;
    player.src = base + 'audio/de-words/' + name + '.mp3';
    p = player.play();
    if (p && p.catch) p.catch(function () { if (mine === turn) off(); });
  }
  player.addEventListener('ended', next);
  player.addEventListener('error', off);

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.sl-say');
    if (!b) return;
    var again = b === btn;
    player.pause(); off();
    if (again) return;
    Array.prototype.forEach.call(document.querySelectorAll('audio'), function (a) { a.pause(); });
    btn = b; b.classList.add('playing'); b.setAttribute('aria-pressed', 'true');
    queue = (b.getAttribute('data-a') || '').split(' ').filter(Boolean);
    next();
  });
  /* the lesson's own player and the word buttons never speak at once */
  document.addEventListener('play', function () { player.pause(); off(); }, true);

  var style = document.createElement('style');
  style.textContent =
    '.sl-say{display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;width:30px;height:30px;' +
    'margin:-4px 0 -4px 4px;padding:0;border-radius:50%;cursor:pointer;font-size:14px;line-height:1;' +
    'border:1px solid rgba(52,58,94,.2);background:rgba(255,255,255,.75)}' +
    '.sl-say:hover{border-color:rgba(82,97,194,.65)}' +
    '.sl-say.playing{border-color:transparent;background:linear-gradient(135deg,#8f9be0,#b39bdd)}' +
    'html[data-native=dark] .sl-say{border-color:rgba(255,255,255,.22);background:rgba(255,255,255,.08)}' +
    'html[data-native=dark] .sl-say.playing{border-color:transparent;background:linear-gradient(135deg,#5261c2,#7a5fbe)}' +
    '@media print{.sl-say{display:none}}';
  (document.head || document.documentElement).appendChild(style);
})();
