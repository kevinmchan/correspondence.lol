// The probe: where the time of a tap goes, read off the device itself.
//
// Not part of the app. It is loaded only when asked for (app.js): by the word
// "probe" in the address (/?probe), or by five quick taps on the version at
// the foot of the home page, which turns it on for this device until five
// more turn it off. (An installed app has no address to type one into.)
//
// It is here because of a first tap that was slow on an iPhone and on nothing
// else: the browsers the checks run in could not show it. For each tap it
// writes, at the top of the screen:
//
//   - how long each of the tap's events waited to be handled (a long wait
//     means the page was busy with something else);
//   - how long the sound engine took to be made and to be woken, and what
//     state it was in (postmarks/sound.js starts it on the first touch);
//   - how long after the tap the page next drew, and the longest the page
//     stood still around it.
//
// It changes nothing the app does. It only times it.
(function () {
  var now = function () { return performance.now(); };
  var ms = function (n) { return Math.round(n) + 'ms'; };
  var lines = []; // the tap being written
  var kept = []; // the taps before it, newest first
  var taps = 0;
  var panel = null;

  function show() {
    if (!document.body) return;
    if (!panel) {
      panel = document.createElement('pre');
      panel.id = 'probe';
      panel.setAttribute('aria-hidden', 'true');
      // (drawn here, not in a stylesheet: it is no part of the app's look)
      panel.style.cssText = 'position:fixed;z-index:2147483647;left:0;right:0;top:env(safe-area-inset-top,0);margin:0;padding:6px 8px;'
        + 'font:11px/1.35 ui-monospace,Menlo,monospace;white-space:pre-wrap;text-align:left;color:#fff;background:rgb(20 26 32 / 0.82);pointer-events:none;';
    }
    // (a dialog is drawn over everything outside it: while one is open, the readout goes inside it)
    var home = document.querySelector('dialog[open]') || document.body;
    if (panel.parentNode !== home) home.appendChild(panel);
    panel.textContent = [lines.join('\n')].concat(kept).filter(Boolean).join('\n\n') || 'probe on: tap something';
  }
  function say(line) {
    lines.push(line);
    show();
  }

  // --- The sound engine: how long it takes to be made, and to be woken -------
  var engines = [];
  ['AudioContext', 'webkitAudioContext'].forEach(function (name) {
    var Real = window[name];
    if (!Real || Real.probed) return;
    var Timed = function () {
      var from = now();
      var made = new Real();
      engines.push(made);
      say('sound made: ' + ms(now() - from) + ', ' + made.state);
      made.addEventListener('statechange', function () { say('sound is ' + made.state + ' at +' + ms(now() - began)); });
      return made;
    };
    Timed.prototype = Real.prototype;
    Timed.probed = true;
    window[name] = Timed;
    var resume = Real.prototype.resume;
    Real.prototype.resume = function () {
      var was = this.state;
      var from = now();
      var answer = resume.apply(this, arguments);
      var took = now() - from;
      var self = this;
      wakes += 1;
      if (took > 30) say('asking the sound to wake held the page ' + ms(took) + ', from +' + ms(from - began));
      if (took > worstWake) worstWake = took;
      var mine = taps;
      answer.then(function () {
        if (mine === taps && !woke) { woke = true; say('sound woke (was ' + was + '): ' + ms(now() - from) + ' after asking, now ' + self.state); }
      }, function () {
        if (mine === taps && !woke) { woke = true; say('sound would not wake (was ' + was + ')'); }
      });
      return answer;
    };
  });

  // --- A tap: its events, each as it is handled ----------------------------------
  var began = 0; // when the tap in hand began, by the device's own count
  var wakes = 0;
  var worstWake = 0;
  var woke = false;
  var stood = 0; // the longest the page stood still since the tap began
  var lastFrame = now();
  (function frames() {
    var at = now();
    if (at - lastFrame > stood) stood = at - lastFrame;
    lastFrame = at;
    requestAnimationFrame(frames);
  })();

  function begin(event) {
    if (lines.length) kept.unshift(lines.join('\n'));
    kept.length = Math.min(kept.length, 1);
    lines = [];
    taps += 1;
    began = event.timeStamp;
    wakes = 0;
    worstWake = 0;
    woke = false;
    stood = 0;
    lastFrame = now();
    var on = event.target && event.target.closest ? event.target.closest('a, button, input, label, summary') || event.target : null;
    say('tap ' + taps + ' on ' + (on ? (on.id ? '#' + on.id : on.tagName.toLowerCase() + (on.className && on.className.split ? '.' + on.className.split(' ')[0] : '')) : '?')
      + (engines.length ? ', sound ' + engines[engines.length - 1].state : ', no sound yet'));
  }
  ['pointerdown', 'touchstart', 'pointerup', 'touchend', 'click'].forEach(function (type) {
    // first of all the page's listeners, since this script is the first to ask: how late the event is in being handled at all
    window.addEventListener(type, function (event) {
      if (type === 'pointerdown' || (type === 'touchstart' && now() - began > 700) || (type === 'click' && now() - began > 1500)) begin(event);
      var late = now() - event.timeStamp;
      say(type + ' +' + ms(event.timeStamp - began) + (late > 30 ? ', waited ' + ms(late) : ''));
      if (type !== 'click') return;
      // and last of them: how long the page's own answer to the tap took, and when it was next drawn
      var from = now();
      var mine = taps;
      setTimeout(function () {
        if (mine !== taps) return;
        say('handled in ' + ms(now() - from) + (wakes ? '; sound asked to wake ' + wakes + ' times, the slowest asking took ' + ms(worstWake) : ''));
      }, 0);
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          if (mine !== taps) return;
          say('drawn +' + ms(now() - began) + '; stood still ' + ms(stood) + ' at most');
        });
      });
    }, { capture: true, passive: true });
  });
  document.addEventListener('visibilitychange', function () {
    say((document.visibilityState === 'visible' ? 'back' : 'away') + (engines.length ? ', sound ' + engines[engines.length - 1].state : ''));
  });

  if (document.body) show();
  else document.addEventListener('DOMContentLoaded', show);
})();
