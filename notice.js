// The notice: each time the app is opened, a card says it is still being
// built, and thanks whoever is playing.
//
// It comes once the splash has drawn back to the home page, and it arrives
// through the app's glitch: for a blink the card tears into bands that slip
// sideways and its colours come apart, as the introduction's glimpse does
// (penny/hello.js), twice, the second harder; then it is still. It only ever
// darkens. With less motion asked for, each push is one still frame.
//
// "Opened" is once a launch: a new tab, or the app started again from the Home
// Screen, says it; a reload of the same tab does not (sessionStorage). Only the
// home page's address shows it, as only it shows the splash: a link into a
// room or a scene of the film goes straight there.
(function () {
  var dialog = document.getElementById('notice');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  var KEY = 'correspondence:notice:v1';
  var home = (location.pathname === '/' || location.pathname === '/index.html') && !/[?&](open|join|penny|hello|walk|office|slow|sky)\b/.test(location.search);
  var seen = null;
  try { seen = sessionStorage.getItem(KEY); } catch (e) {}
  if (!home || seen) { dialog.remove(); return; }

  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var staticLayer = dialog.querySelector('.notice-static');
  var noiseOf = dialog.querySelector('#notice-tear .tear-noise');
  var shiftOf = dialog.querySelector('#notice-tear .tear-shift');
  var splitOf = dialog.querySelector('#notice-tear .tear-split');

  // Two pushes, the second harder, with a breath of the card as it was between.
  var PUSHES = [{ at: 380, frames: 3, force: 0.6 }, { at: 680, frames: 4, force: 1 }];
  var FRAME_MS = 70;
  var r2 = function (v) { return Math.round(v * 100) / 100; };
  var BANDS = ['dark', 'wrong', 'smear', 'wrong'];
  // One frame of it: where the card tears and how far it slips, how far its
  // colours come apart, and which lines of it go wrong.
  function corrupt(force) {
    var n = Math.random;
    noiseOf.setAttribute('seed', String(Math.floor(n() * 1000)));
    noiseOf.setAttribute('baseFrequency', '0 ' + r2(0.02 + n() * 0.07));
    shiftOf.setAttribute('scale', String(Math.round((14 + n() * 30) * force)));
    splitOf.setAttribute('dx', String(r2((n() < 0.5 ? -1 : 1) * (2 + n() * 5) * force)));
    staticLayer.textContent = '';
    var count = 2 + Math.floor(n() * 3 * force);
    for (var i = 0; i < count; i++) {
      var band = document.createElement('div');
      band.className = 'band ' + BANDS[Math.floor(n() * BANDS.length)];
      band.style.top = r2(n() * 100) + '%';
      band.style.height = r2(n() < 0.7 ? 1 + n() * 4 : 6 + n() * 12) + '%';
      if (n() < 0.45) { band.style.left = r2(n() * 50) + '%'; band.style.right = r2(n() * 30) + '%'; }
      staticLayer.appendChild(band);
    }
  }
  function settle() {
    dialog.classList.remove('tearing');
    staticLayer.textContent = '';
  }
  function glitch() {
    var timers = [];
    PUSHES.forEach(function (push) {
      var frames = still ? 1 : push.frames;
      var each = still ? push.frames * FRAME_MS : FRAME_MS;
      for (var f = 0; f < frames; f++) {
        timers.push(setTimeout(function () { dialog.classList.add('tearing'); corrupt(push.force); }, push.at + f * each));
      }
      timers.push(setTimeout(settle, push.at + push.frames * FRAME_MS));
    });
    dialog.addEventListener('close', function () { timers.forEach(clearTimeout); settle(); }, { once: true });
  }

  function show() {
    try { sessionStorage.setItem(KEY, 'seen'); } catch (e) {}
    dialog.showModal();
    glitch();
  }
  // a press on the dim around the card lets it go, as the button does
  dialog.addEventListener('click', function (event) { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', function () { dialog.remove(); });

  // Wait for the home page to be on the screen and the splash to have cleared.
  var waited = 0;
  (function wait() {
    if (!dialog.isConnected) return;
    if (document.getElementById('splash') || !document.querySelector('#screens .mark')) {
      if (++waited > 900) { dialog.remove(); return; } // (it never came: say nothing)
      requestAnimationFrame(wait);
      return;
    }
    show();
  })();
})();
