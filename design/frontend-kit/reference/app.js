// ZəngimCELL — reference behaviour (vanilla JS, no deps).
// Replace the fake progress timer with the real <audio> element of your player.
(function () {
  'use strict';

  var PLAY = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>';
  var PAUSE = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
  var DURATION = 30; // seconds — preview length (confirm with backend)

  var state = { card: null, playing: false, t: 0, timer: null };
  var players = document.querySelectorAll('[data-player]');

  function fmt(s) { s = Math.floor(s); return '00:' + (s < 10 ? '0' : '') + s; }

  function render() {
    var c = state.card;
    players.forEach(function (p) {
      var label = p.querySelector('[data-player-label]');
      var title = p.querySelector('[data-player-title]');
      var cover = p.querySelector('[data-player-cover]');
      var bar = p.querySelector('[data-player-bar]');
      var time = p.querySelector('[data-player-time]');
      var btn = p.querySelector('[data-player-toggle]');
      if (c) {
        label.textContent = (state.playing ? 'İndi səslənir · ' : 'Fasilə · ') + c.dataset.code;
        title.textContent = c.dataset.title;
        cover.textContent = c.dataset.ini;
      }
      bar.style.width = (state.t / DURATION * 100) + '%';
      if (time) time.textContent = fmt(state.t);
      btn.innerHTML = state.playing ? PAUSE : PLAY;
      btn.setAttribute('aria-label', state.playing ? 'Fasilə' : 'Dinlə');
    });
    document.querySelectorAll('.track').forEach(function (el) {
      var on = el === c && state.playing;
      el.classList.toggle('is-playing', on);
      var b = el.querySelector('.track__play');
      b.innerHTML = on ? PAUSE : PLAY;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function tick() {
    state.t += 0.25;
    if (state.t >= DURATION) { state.t = 0; state.playing = false; stop(); }
    render();
  }
  function start() { stop(); state.timer = setInterval(tick, 250); }
  function stop() { if (state.timer) clearInterval(state.timer); state.timer = null; }

  document.addEventListener('click', function (e) {
    var play = e.target.closest('.track__play');
    if (play) {
      var card = play.closest('.track');
      if (state.card === card) { state.playing = !state.playing; }
      else { state.card = card; state.playing = true; state.t = 0; }
      state.playing ? start() : stop();
      render();
      return;
    }
    if (e.target.closest('[data-player-toggle]') && state.card) {
      state.playing = !state.playing;
      state.playing ? start() : stop();
      render();
      return;
    }
    var toggle = e.target.closest('[aria-controls="cats"]');
    if (toggle) {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      document.getElementById('cats').hidden = open;
    }
  });
})();
