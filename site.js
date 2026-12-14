// odel-labs. What the page does: the colour mode, the menu, the motion, the four
// ways in, the systems row, How it works, the yixxoo panel's loop, the contents
// on the privacy page, and below them consent-gated analytics. One address
// constant at the top. Nothing else in this file is configuration.
//
// Every page arrives drawn in its finished state, from the markup alone. What
// is here changes it when the reader does something, and (3.0.1) moves it with
// the reader's own scrolling, never under prefers-reduced-motion: reduce.

(function () {
  'use strict';

  var MAIL = 'hello@odel-labs.com';

  // ---- The address, applied from one constant. The HTML carries the literal too,
  // so the link still works with JavaScript off. ----
  Array.prototype.forEach.call(document.querySelectorAll('[data-mail]'), function (el) {
    el.setAttribute('href', 'mailto:' + MAIL);
    if (el.textContent.indexOf('@') > -1) { el.textContent = MAIL; }
  });

  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var scheme = window.matchMedia('(prefers-color-scheme: dark)');

  function all(selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  }

  // ---- Colour mode ----
  // Day, Night, or Auto, which follows the system. A stored choice wins; the head
  // script has already made the same decision before the page paints.
  var MODES = ['light', 'dark', 'system'];
  var mode = (function () {
    try {
      var t = localStorage.getItem('odel-theme');
      return t === 'light' || t === 'dark' ? t : 'system';
    } catch (e) { return 'system'; }
  })();

  function dark() { return mode === 'dark' || (mode === 'system' && scheme.matches); }

  function paintGroup(group, still) {
    var at = MODES.indexOf(mode);
    var thumb = group.querySelector(':scope > span[aria-hidden="true"]');
    all('[role="radio"]', group).forEach(function (button, i) {
      button.setAttribute('aria-checked', i === at ? 'true' : 'false');
      button.style.color = i === at ? 'var(--ink,#FFFFFF)' : 'var(--grey,#A2A4AA)';
    });
    if (!thumb) { return; }
    if (still) {
      var kept = thumb.style.transitionDuration;
      thumb.style.transitionDuration = '0s';
      thumb.style.transform = 'translateX(' + at * 100 + '%)';
      void thumb.offsetWidth;
      thumb.style.transitionDuration = kept;
    } else {
      thumb.style.transform = 'translateX(' + at * 100 + '%)';
    }
  }

  function paintModes(still) {
    all('[role="radiogroup"][aria-label="Colour mode"]').forEach(function (g) { paintGroup(g, still); });
  }

  function applyMode() {
    root.setAttribute('data-theme', dark() ? 'dark' : 'light');
    root.setAttribute('data-mode', mode);
    paintModes(false);
  }

  function chooseMode(next) {
    mode = next;
    try { localStorage.setItem('odel-theme', next); } catch (e) {}
    var changes = (root.getAttribute('data-theme') === 'dark') !== dark();
    if (changes && document.startViewTransition && !reduced.matches) { document.startViewTransition(applyMode); }
    else { applyMode(); }
  }

  document.addEventListener('click', function (event) {
    var button = event.target.closest && event.target.closest('[role="radiogroup"][aria-label="Colour mode"] [role="radio"]');
    if (!button) { return; }
    var group = button.parentNode;
    chooseMode(MODES[all('[role="radio"]', group).indexOf(button)]);
  });

  // Until the reader chooses, the page follows the system, including a change
  // made while it is open: a Mac that turns dark at sunset takes the page with it.
  function follow() { if (mode === 'system') { applyMode(); } }
  if (scheme.addEventListener) { scheme.addEventListener('change', follow); }
  else if (scheme.addListener) { scheme.addListener(follow); }

  root.setAttribute('data-theme', dark() ? 'dark' : 'light');
  root.setAttribute('data-mode', mode);
  paintModes(true);

  // The header's shadow grows over the first 140px of scroll.
  var shadowFrame = 0;
  function shadow() {
    shadowFrame = 0;
    root.style.setProperty('--hs', Math.min(1, window.pageYOffset / 140).toFixed(3));
  }
  window.addEventListener('scroll', function () {
    if (!shadowFrame) { shadowFrame = window.requestAnimationFrame(shadow); }
  }, { passive: true });
  shadow();

  // ---- The menu, below 1000px ----
  var menuButton = document.querySelector('button[aria-controls="site-menu"]');
  var menuTemplate = document.getElementById('site-menu-tpl');
  var wide = window.matchMedia('(min-width: 1000px)');

  function menuOpen() { return !!document.getElementById('site-menu'); }

  function setMenu(open) {
    if (!menuButton || !menuTemplate || open === menuOpen()) { return; }
    var bars = all(':scope > span > span', menuButton);
    if (open) {
      var menu = menuTemplate.content.firstElementChild.cloneNode(true);
      menuTemplate.parentNode.insertBefore(menu, menuTemplate);
      paintModes(true);
    } else {
      var shown = document.getElementById('site-menu');
      shown.parentNode.removeChild(shown);
    }
    menuButton.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuButton.firstChild.nodeValue = open ? 'Close' : 'Menu';
    if (bars.length === 2) {
      bars[0].style.top = open ? '3px' : '0px';
      bars[0].style.transform = 'rotate(' + (open ? '45deg' : '0deg') + ')';
      bars[1].style.bottom = open ? '3px' : '0px';
      bars[1].style.transform = 'rotate(' + (open ? '-45deg' : '0deg') + ')';
    }
  }

  if (menuButton && menuTemplate) {
    menuButton.addEventListener('click', function () { setMenu(!menuOpen()); });
    document.addEventListener('click', function (event) {
      if (event.target.closest && event.target.closest('#site-menu a')) { setMenu(false); }
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menuOpen()) { setMenu(false); menuButton.focus(); }
    });
    var closeWhenWide = function (e) { if (e.matches) { setMenu(false); } };
    if (wide.addEventListener) { wide.addEventListener('change', closeWhenWide); }
    else if (wide.addListener) { wide.addListener(closeWhenWide); }
  }

  // ---- The pointer light (3.6.0, Round 19) ----
  // The glass cards and the screens carry a soft light in their own styles, placed by --mx and
  // --my on the root (the frames' sheen layers; at rest they sit at the frame's own fallback).
  // It follows a mouse or a trackpad only, as the kit does (site-kit.js): never a touch screen,
  // never under prefers-reduced-motion: reduce, never with ?motion=off. The position is written
  // into those 2 CSS variables once a frame and goes nowhere else: it is not stored and not sent.
  (function () {
    var off = /(?:^|[?&])motion=off(?:&|$)/.test(window.location.search);
    if (off || reduced.matches || !window.matchMedia('(pointer: fine)').matches) { return; }
    var px = 0, py = 0, queued = false, root = document.documentElement;
    window.addEventListener('pointermove', function (event) {
      px = event.clientX; py = event.clientY;
      if (queued || reduced.matches) { return; }
      queued = true;
      window.requestAnimationFrame(function () {
        queued = false;
        root.style.setProperty('--mx', px + 'px');
        root.style.setProperty('--my', py + 'px');
      });
    }, { passive: true });
  })();

  // ---- Motion (3.0.1), handoff/MOTION.md ----
  // Scroll stays native: nothing here listens to the wheel, keys or touch, and
  // nothing sets scroll-behavior. The frames' inline styles read --p (0 to 1) on
  // each [data-build] section, with the finished state as their fallback, so the
  // markup alone is the still page. Where the browser has scroll timelines,
  // styles.css drives --p and this only reads it for the 3 sections that change
  // state (the hero's signal, the four ways in, How it works); elsewhere one
  // passive scroll listener, throttled to one animation frame, writes --p.
  // Under prefers-reduced-motion: reduce none of it runs and nothing is pinned.
  var motion = (function () {
    var timeline = !!(window.CSS && CSS.supports && CSS.supports('animation-timeline: view()') && CSS.supports('animation-range: cover 0% cover 80vh'));
    var builds = all('[data-build]');
    var hero = document.querySelector('.flow');
    var offer = document.querySelector('[data-watch="offer"]');
    var how = document.querySelector('[data-watch="steps"]');
    // Home, Systems we have made (3.1.0, MOTION.md "Changes, 20 November 2026"): held
    // while the row moves sideways with the scroll; no arrows, no numbers.
    var work = document.querySelector('[data-watch="work"]');
    // Privacy (MOTION.md section 8, round 2): the text does not move or fade, and there is no beam.
    var ground = all('[data-ground]').filter(function (g) { return g.getAttribute('style').indexOf('var(--bx') > -1; })[0];
    var privacy = all('[data-sec]').length > 0;
    var narrow = window.matchMedia('(min-width: 720px)');
    var live = false, frame = 0, last = 0, watchers = [];

    // Home's signal path, from the frame (Site Home.dc.html): 5 stage points on a
    // 1440 by 400 drawing, joined by a Catmull-Rom curve with one point beyond each end.
    var VW = 1440, VH = 400;
    var EXT = [[-80, 330], [130, 250], [445, 150], [720, 215], [995, 120], [1310, 175], [1520, 120]];
    var MAIN = EXT.slice(0, -1).map(function (p1, i) {
      var p0 = EXT[Math.max(0, i - 1)], p2 = EXT[i + 1], p3 = EXT[Math.min(EXT.length - 1, i + 2)];
      return [p1, [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6], p2];
    });
    function cub(s, t) {
      var u = 1 - t;
      return [0, 1].map(function (k) { return u * u * u * s[0][k] + 3 * u * u * t * s[1][k] + 3 * u * t * t * s[2][k] + t * t * t * s[3][k]; });
    }

    function clamp(v) { return Math.min(1, Math.max(0, v)); }
    function paneHeight(el) { var pane = el.firstElementChild; return pane ? pane.offsetHeight : 0; }
    // The 3 ranges of MOTION.md section 1, measured on the element's own section.
    function goal(el, H) {
      var r = el.getBoundingClientRect(), m = el.getAttribute('data-build');
      if (m === 'sticky') {
        var span = r.height - Math.max(H, paneHeight(el));
        if (span <= 0) { return 1; }
        // Round 17 item 9: a held section may keep its first and last share still (data-hold), so the row stops before the section lets go.
        var raw = -r.top / span, hold = parseFloat(el.getAttribute('data-hold')) || 0;
        return hold ? (raw - hold) / (1 - 2 * hold) : raw;
      }
      if (m === 'through') { return (H - r.top) / (H + r.height); }
      return (H - r.top) / (H * 0.8);
    }
    function read(el, H) {
      if (el.__v != null) { return el.__v; }
      if (timeline) { var v = parseFloat(getComputedStyle(el).getPropertyValue('--pt')); return isNaN(v) ? 1 : v; }
      return clamp(goal(el, H));
    }
    // A pinned pane taller than the screen pins by its foot, so nothing is cropped while it holds.
    // Round 17 item 9 ("no jump up"): a held pane is only re-pinned when its height has changed by
    // 2px or more, and its top is only written when the value differs.
    function fit(measure) {
      [hero, offer, how, work].forEach(function (el) {
        if (!el || !el.firstElementChild) { return; }
        var pane = el.firstElementChild, on = live && el.getAttribute('data-build') === 'sticky';
        var h = pane.offsetHeight;
        if (on && measure !== true && el.__ph && Math.abs(h - el.__ph) < 2) { return; }
        el.__ph = h;
        var top = on ? Math.min(0, window.innerHeight - h) + 'px' : '0px';
        if (pane.style.top !== top) { pane.style.top = top; }
      });
    }

    function update(t) {
      frame = 0;
      if (!live) { return; }
      var H = window.innerHeight, dt = Math.min(64, Math.max(0, t - (last || t))), moving = false;
      last = t;
      // 3.6.0, Round 20 item 1 (site-kit.js, ease): a pinned pane's p never moves faster than its
      // data-rate, progress per millisecond (0.0005 where the frame gives none, a full pass in 2s),
      // so a flick plays at a readable pace. The scroll itself stays native and is never held back.
      // A capped pane takes its p from here in both routes, measured on its own section as the frame
      // measures it (a view timeline is not yet running on the first frame and would read as 1, which
      // then played back for 2s on load). The hero is not a capped pane (the frame leaves it out).
      // Elsewhere the fallback eases p toward its target, time constant 240ms (the hero 420ms).
      builds.forEach(function (b) {
        var capped = b !== hero && b.getAttribute('data-build') === 'sticky';
        if (timeline && !capped) {
          if (b.__p != null) { b.__v = null; b.__p = null; b.style.removeProperty('--p'); }
          return;
        }
        var g = clamp(goal(b, H)), slow = b === hero, tau = slow ? 420 : 240;
        if (b.__v == null) { b.__v = g; } else {
          var d = (g - b.__v) * (1 - Math.exp(-dt / tau));
          if (capped) { var most = (parseFloat(b.getAttribute('data-rate')) || 0.0005) * dt; d = Math.max(-most, Math.min(most, d)); }
          b.__v += d;
        }
        if (Math.abs(b.__v - g) < 0.0005) { b.__v = g; } else { moving = true; }
        var ps = b.__v.toFixed(4);
        if (b.__p !== ps) { b.__p = ps; b.style.setProperty('--p', ps); }
      });
      if (hero) {
        var p = read(hero, H), u = Math.min(0.9999, p * 1.12) * 4, s = Math.floor(u), pt = cub(MAIN[s + 1], u - s);
        hero.style.setProperty('--sx', (pt[0] / VW * 100).toFixed(2) + '%');
        hero.style.setProperty('--sy', (pt[1] / VH * 100).toFixed(2) + '%');
        hero.setAttribute('data-lit', String(Math.max(0, Math.min(5, Math.ceil(p * 5)))));
      }
      watchers.forEach(function (w) { w.fn(read(w.el, H)); });
      if (ground) {
        // The beam: 24% to 76% across the page's scroll, plus a slow 7% drift, eased over 1400ms.
        var max = Math.max(1, document.documentElement.scrollHeight - H);
        var want = 24 + 52 * Math.min(1, window.pageYOffset / max) + Math.sin(t / 7000) * 7;
        ground.__bx = ground.__bx == null ? want : ground.__bx + (want - ground.__bx) * (1 - Math.exp(-dt / 1400));
        ground.style.setProperty('--bx', ground.__bx.toFixed(2) + '%');
      }
      if (moving) { schedule(); }
    }
    function schedule() { if (!frame) { frame = window.requestAnimationFrame(update); } }

    function pinSteps() {
      if (!how) { return; }
      var on = live && narrow.matches;
      how.classList.toggle('pin--live', on);
      how.setAttribute('data-build', on ? 'sticky' : '');
      how.style.setProperty('--steps', String(all('ol > li', how).length || 1));
    }

    // Round 17 item 9 (MOTION.md): the Systems row moves 0.6px sideways for each 1px of page
    // scroll at every width, so the held height is measured, not fixed:
    // span = (rowWidth - viewportWidth) / 0.6 / 0.88, set on load and 200ms after a resize,
    // never while scrolling, and only when it moves by more than 8px.
    // 3.6.0, Round 20 item 3 (Site Home.dc.html, workTravel): the row starts where it sits and stops
    // centred, with an equal gap either side; a row wider than the screen stops with the side gutter
    // at the right. The held height is worked out from this travel, so the pace is unchanged.
    function travel(ul, vw) {
      var cs = getComputedStyle(ul), padL = parseFloat(cs.paddingLeft) || 0, C = ul.scrollWidth - padL - (parseFloat(cs.paddingRight) || 0);
      var g = Math.min(88, Math.max(20, vw * 0.05)), endL = C <= vw - 32 ? (vw - C) / 2 : vw - g - C;
      return Math.max(0, padL - endL);
    }
    function measureWork() {
      if (!work) { return; }
      var ul = work.querySelector('ul[aria-label="Systems we have made"]');
      if (!ul) { return; }
      var d = travel(ul, window.innerWidth), span = Math.round(d / 0.6 / 0.88);
      if (Math.abs(span - (work.__span || 1600)) > 8) { work.__span = span; work.style.setProperty('--work-span', String(span)); fit(true); }
    }
    var rT = 0;
    function resizeWork() { window.clearTimeout(rT); rT = window.setTimeout(measureWork, 200); }
    window.setTimeout(measureWork, 600);
    // Round 20 item 3: measured again whenever the row's cards change size (the screens and the
    // fonts arrive after the first measure), as the frame does it: 60ms after the row resizes,
    // on load, and when the fonts are ready. Never from the scroll.
    (function () {
      var ul = work && work.querySelector('ul[aria-label="Systems we have made"]'), wT = 0;
      if (!ul) { return; }
      if (window.ResizeObserver) { new ResizeObserver(function () { window.clearTimeout(wT); wT = window.setTimeout(measureWork, 60); }).observe(ul); }
      window.addEventListener('load', measureWork);
      if (document.fonts && document.fonts.ready) { document.fonts.ready.then(measureWork); }
    })();

    // Round 17 item 2 (MOTION.md): the stage words arrive one at a time. "Comes in" is there on
    // load; the other four follow 450ms apart, each a wipe and a 12px rise (the frame's own
    // transition on --k), never a fade. Until a word's turn its --la is where the scroll reveals
    // it (i * 0.223 - 0.06), so a fast scroller never sees one missing; at its turn it is -1.
    // Under reduced motion all five are there at once. This timer is the second listed exception
    // to "nothing moves on a timer".
    var intro = 5, introT = 0;
    function words(on) {
      if (!hero) { return; }
      var items = all('li[style*="--la"]', hero);
      window.clearInterval(introT);
      if (!on) { intro = 5; items.forEach(function (li) { li.style.setProperty('--la', '-1'); }); return; }
      if (intro >= 5 && !words.started) {
        words.started = true;
        intro = 1;
        introT = window.setInterval(function () {
          intro += 1;
          items.forEach(function (li, i) { li.style.setProperty('--la', i < intro ? '-1' : (i * 0.223 - 0.06).toFixed(3)); });
          if (intro >= 5) { window.clearInterval(introT); }
        }, 450);
      }
      items.forEach(function (li, i) { li.style.setProperty('--la', i < intro ? '-1' : (i * 0.223 - 0.06).toFixed(3)); });
    }

    function set(on) {
      live = on;
      root.classList.toggle('motion-css', on && timeline);
      if (hero) { hero.classList.toggle('flow--live', on); hero.setAttribute('data-build', on ? 'sticky' : ''); }
      // 3.1.0: the four ways in is held by its own block below, once its live pane is in.
      if (work) { work.classList.toggle('pin--live', on); work.setAttribute('data-build', on ? 'sticky' : ''); }
      pinSteps();
      if (!on) {
        builds.forEach(function (b) { b.__v = null; b.__p = null; b.style.removeProperty('--p'); });
        if (hero) { hero.style.removeProperty('--sx'); hero.style.removeProperty('--sy'); hero.removeAttribute('data-lit'); }
        if (ground) { ground.__bx = null; ground.style.removeProperty('--bx'); }
        watchers.forEach(function (w) { w.fn(null); });
      }
      fit(true);
      measureWork();
      words(on);
      last = 0;
      schedule();
    }

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', function () { fit(true); resizeWork(); schedule(); });
    function follow() { set(!reduced.matches); }
    if (reduced.addEventListener) { reduced.addEventListener('change', follow); } else if (reduced.addListener) { reduced.addListener(follow); }
    if (narrow.addEventListener) { narrow.addEventListener('change', function () { pinSteps(); fit(true); schedule(); }); }
    // The beam's drift runs on time, not scroll, so it keeps its own frame while the page is shown.
    if (ground && !privacy) {
      (function drift() {
        if (live && !document.hidden) { schedule(); }
        window.setTimeout(function () { window.requestAnimationFrame(drift); }, 100);
      })();
    } else { ground = null; }

    return {
      start: follow,
      live: function () { return live; },
      travel: travel,
      // A held section reports its p to the part that changes state with it; p is null when motion stops.
      watch: function (el, fn) { if (el) { watchers.push({ el: el, fn: fn }); } },
      // The one programmatic scroll (MOTION.md section 0): a click on a tab or a step of a
      // held section goes to that step's place. Returns false when the section is not held.
      pick: function (el, i, n) {
        if (!live || !el || el.getAttribute('data-build') !== 'sticky') { return false; }
        var span = el.offsetHeight - Math.max(window.innerHeight, paneHeight(el));
        window.scrollTo({ top: el.getBoundingClientRect().top + window.pageYOffset + span * (i + 0.5) / n, behavior: reduced.matches ? 'auto' : 'smooth' });
        return true;
      }
    };
  })();

  // ---- Home: the four ways in ----
  // 3.1.0 (MOTION.md, "Changes, 20 November 2026"): a pinned story. The markup is
  // the frame's still list, which is the page under reduced motion and without
  // script. When motion runs, the frame's live pane (kept inert in
  // template#offer-live by scripts/import-design.mjs) takes its place and the
  // section is held; the stage follows p as the frame computes it: stage 0, the
  // title, until p = 0.16, then one way of working per quarter of the rest. The
  // importer kept what differs at each stage as data, and this steps between them
  // without redrawing the pane, so the frame's own transitions run. "Four ways in"
  // fades in as the section arrives and out on the first scroll, and the ways slide
  // in from alternate sides: the owner's exception to "text never fades", for that
  // heading and those four items only.
  (function () {
    var section = document.getElementById('offer');
    var tpl = document.getElementById('offer-live');
    var data = document.getElementById('offer-states');
    if (!section || !tpl || !data || !tpl.content) { return; }
    var states;
    try { states = JSON.parse(data.textContent); } catch (e) { return; }
    var still = section.firstElementChild;
    var pane = tpl.content.firstElementChild.cloneNode(true);
    var holder = all('div', pane).filter(function (d) { return /min-height: 48px/.test(d.getAttribute('style') || ''); })[0];
    if (!still || !holder) { return; }
    var nodes = [pane].concat(all('*', pane)).filter(function (e) { return e === holder || !holder.contains(e); });
    var items = all('[aria-hidden]', pane).filter(function (d) { return d.querySelector('h3'); });
    var layers = all('[role="img"] > div', pane);

    var touched = {};
    Object.keys(states.diff).forEach(function (key) {
      Object.keys(states.diff[key]).forEach(function (i) { touched[i] = true; });
    });
    var base = {};
    Object.keys(touched).forEach(function (i) {
      var e = nodes[i], a = {};
      Array.prototype.forEach.call(e.attributes, function (at) { a[at.name] = at.value; });
      base[i] = { a: a, t: e.children.length ? null : e.textContent };
    });

    var stage = '0', want = 'pre', stepT = 0, hosted = true, shown = false;
    function key() { return stage === '3' && !hosted ? '3s' : stage; }

    function show() {
      var k = key(), diff = states.diff[k] || {};
      Object.keys(touched).forEach(function (i) {
        var e = nodes[i], want = diff[i] || {}, b = base[i];
        var names = {};
        Object.keys(b.a).forEach(function (n) { names[n] = true; });
        if (want.a) { Object.keys(want.a).forEach(function (n) { names[n] = true; }); }
        Object.keys(names).forEach(function (n) {
          var v = want.a && Object.prototype.hasOwnProperty.call(want.a, n) ? want.a[n] : (n in b.a ? b.a[n] : null);
          if (v === null) { e.removeAttribute(n); } else if (e.getAttribute(n) !== v) { e.setAttribute(n, v); }
        });
        var t = Object.prototype.hasOwnProperty.call(want, 't') ? want.t : b.t;
        if (t !== null && e.textContent !== t) { e.textContent = t; }
      });
      if (holder.innerHTML.trim() !== states.holder[k]) { holder.innerHTML = states.holder[k]; }
      // Round 20 (Site Home.dc.html, `tr`; ROUND-20.md item 2): the drawing of the way shown arrives as the frame
      // draws it. Its own style, kept by the importer as data, fades it in over 460ms after 320ms and moves it 20px
      // into place over 760ms, once the one leaving has gone (260ms), so nothing is changed here. This REPLACES the
      // server master's answer of 20 November 2026, under which this step dropped the fade so the drawing arrived
      // at full opacity (the estate's answer to ASK Q3 of 3.6.0, 30 November 2026: Round 20 is the newer design).
      // A drawing is a picture (role="img"), not text: text still never fades.
    }

    function use(live) {
      if (live === shown) { return; }
      shown = live;
      section.replaceChild(live ? pane : still, live ? still : pane);
      section.classList.toggle('pin--live', live);
      section.setAttribute('data-build', live ? 'sticky' : '');
    }

    motion.watch(section, function (p) {
      if (p === null) { window.clearTimeout(stepT); stepT = 0; use(false); return; }
      use(true);
      var top = section.getBoundingClientRect().top;
      want = p < 0.16 ? (top < window.innerHeight * 0.6 ? '0' : 'pre') : String(1 + Math.min(3, Math.floor((p - 0.16) / 0.84 * 4)));
      step();
    });
    // 3.6.0, Round 20 item 2 (Site Home.dc.html, stepTick): one step at a time. The step moves toward
    // the scroll position by one and each step is held at least 750ms, whatever the scroll speed, so
    // going from the first way to the fourth passes through the second and the third. The title's
    // own arrival ("pre" and "0" are both the frame's stage 0) is not a step and is not held.
    function step() {
      if (stepT || want === stage) { return; }
      var a = stage === 'pre' ? 0 : +stage, b = want === 'pre' ? 0 : +want;
      if (a === b) { stage = want; show(); return; }
      stage = String(a + (b > a ? 1 : -1));
      show();
      stepT = window.setTimeout(function () { stepT = 0; if (shown) { step(); } }, 750);
    }
    holder.addEventListener('click', function (event) {
      var button = event.target.closest && event.target.closest('[aria-pressed]');
      if (!button) { return; }
      hosted = all('[aria-pressed]', holder).indexOf(button) === 0;
      show();
    });
    stage = 'pre';
    show();
  })();

  // ---- Home: the systems row ----
  // 3.1.0 (Site Home.dc.html, the work track): held, the row moves sideways by
  // p times its travel (3.6.0, Round 20 item 3: from where it sits to centred, or
  // to the side gutter where the row is wider than the screen), as the frame does it. Under
  // reduced motion it is not held and scrolls sideways by hand, as drawn.
  (function () {
    var section = document.querySelector('[data-watch="work"]');
    var track = section && section.querySelector('ul[aria-label="Systems we have made"]');
    if (!track) { return; }
    motion.watch(section, function (p) {
      if (p === null) { track.style.removeProperty('transform'); return; }
      var d = motion.travel(track, section.clientWidth);
      track.style.transform = 'translate3d(' + (-p * d).toFixed(1) + 'px,0,0)';
    });
  })();

  // ---- Work pages: How it works ----
  // The chosen step's highlight slides to it and its body opens, with the frame's
  // values for a chosen and an unchosen row (Work page.dc.html). Held at 720px and
  // wider, the step follows the reader: floor(p * steps).
  (function () {
    var how = document.querySelector('[data-watch="steps"]');
    if (!how) { return; }
    var list = how.querySelector('ol');
    var highlight = list && list.querySelector(':scope > span[aria-hidden="true"]');
    var rows = all(':scope > li', list);
    if (!rows.length) { return; }
    var chosen = 0;
    // 3.6.0 (Round 19): the cut-out of the screen sits under the chosen step, as the frame draws it
    // (Work page.dc.html, hasCrop: the chosen step only). It is one block, moved to the step chosen.
    var shot = list.querySelector('li img[src*="-cut-"]');
    var cut = shot;
    while (cut && cut.parentNode && cut.parentNode.tagName !== 'LI') { cut = cut.parentNode; }
    function place() {
      if (!highlight) { return; }
      highlight.style.top = rows[chosen].offsetTop + 'px';
      highlight.style.height = rows[chosen].offsetHeight + 'px';
    }
    function choose(i) {
      chosen = i;
      rows.forEach(function (li, k) {
        var on = k === i, button = li.querySelector('button'), parts = button ? button.children : [];
        if (!button || parts.length < 3) { return; }
        button.setAttribute('aria-current', on ? 'step' : 'false');
        parts[0].style.background = on ? 'var(--gb-accent,#FF5A00)' : 'var(--rule2,rgba(242,242,243,0.22))';
        parts[1].style.fontWeight = on ? '400' : '300';
        parts[1].style.opacity = on ? '1' : '0.72';
        parts[2].style.gridTemplateRows = on ? '1fr' : '0fr';
        parts[2].style.opacity = on ? '1' : '0';
      });
      if (cut && cut.parentNode !== rows[i]) { rows[i].appendChild(cut); }
      place();
    }
    rows.forEach(function (li, i) {
      var button = li.querySelector('button');
      if (!button) { return; }
      button.addEventListener('click', function () {
        if (motion.pick(how, i, rows.length)) { return; }
        choose(i);
      });
    });
    motion.watch(how, function (p) {
      if (p === null || how.getAttribute('data-build') !== 'sticky') { return; }
      var i = Math.min(rows.length - 1, Math.floor(p * rows.length));
      if (i !== chosen) { choose(i); }
    });
    if (window.ResizeObserver) { new ResizeObserver(place).observe(list); }
  })();

  // ---- The yixxoo panel's own loop (MOTION.md section 9) ----
  // The frame's loop (Site panel yixxoo.dc.html), with Web Animations: the 3
  // drafts bob, a sheen crosses the top one, a ghost of it travels to "You
  // decide" and the send pill brightens. It plays only while the panel is on
  // screen, and never under reduced motion.
  (function () {
    var loops = [];
    all('[data-panel="yx"] [role="img"] > div').forEach(function (box) {
      if (!box.animate) { return; }
      var kids = Array.prototype.slice.call(box.children);
      var at = function (l, t) { return kids.filter(function (e) { return e.style.left === l && e.style.top === t; })[0]; };
      var tiles = [at('12%', '30%'), at('9%', '24%'), at('6%', '18%')].filter(Boolean), dest = at('70%', '18%'), pill = at('74%', '58%'), top = tiles[2];
      if (!top || !dest || !pill) { return; }
      loops.push({ box: box, tiles: tiles, dest: dest, pill: pill, top: top, anims: null, io: null });
    });
    if (!loops.length) { return; }
    var ease = 'cubic-bezier(0.22,1,0.36,1)';
    function start(l) {
      var anims = [];
      l.tiles.forEach(function (t, i) {
        anims.push(t.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-5px)' }, { transform: 'translateY(0)' }], { duration: 5200, delay: i * 700, iterations: Infinity, easing: 'ease-in-out' }));
      });
      var sheen = document.createElement('span');
      sheen.setAttribute('aria-hidden', 'true');
      sheen.style.cssText = 'position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:linear-gradient(105deg, rgba(255,255,255,0) 35%, rgba(200,198,255,0.22) 50%, rgba(255,255,255,0) 65%);background-size:250% 100%';
      l.kept = l.top.style.overflow;
      l.top.style.overflow = 'hidden';
      l.top.appendChild(sheen);
      anims.push(sheen.animate([{ backgroundPosition: '120% 0' }, { backgroundPosition: '-120% 0' }], { duration: 4800, iterations: Infinity, easing: 'ease-in-out' }));
      var ghost = l.top.cloneNode(false);
      ghost.setAttribute('aria-hidden', 'true');
      ghost.style.zIndex = '2';
      ghost.style.pointerEvents = 'none';
      l.box.appendChild(ghost);
      var dx = (parseFloat(l.dest.style.left) - parseFloat(l.top.style.left)) / parseFloat(l.top.style.width) * 100;
      anims.push(ghost.animate([
        { transform: 'translate(0,0) scale(1)', opacity: 0, offset: 0 },
        { transform: 'translate(0,0) scale(1)', opacity: 0.9, offset: 0.12 },
        { transform: 'translate(' + (dx * 0.55) + '%, -6%) scale(0.82)', opacity: 0.85, offset: 0.45 },
        { transform: 'translate(' + dx + '%, 0) scale(0.65)', opacity: 0, offset: 0.7 },
        { transform: 'translate(' + dx + '%, 0) scale(0.65)', opacity: 0, offset: 1 }
      ], { duration: 4800, iterations: Infinity, easing: ease }));
      anims.push(l.pill.animate([
        { filter: 'brightness(1)', transform: 'scale(1)', offset: 0 },
        { filter: 'brightness(1)', transform: 'scale(1)', offset: 0.62 },
        { filter: 'brightness(1.25)', transform: 'scale(1.06)', offset: 0.72 },
        { filter: 'brightness(1)', transform: 'scale(1)', offset: 0.9 },
        { filter: 'brightness(1)', transform: 'scale(1)', offset: 1 }
      ], { duration: 4800, iterations: Infinity, easing: 'ease-out' }));
      l.anims = anims;
      l.extra = [sheen, ghost];
      if ('IntersectionObserver' in window) {
        l.io = new IntersectionObserver(function (entries) {
          anims.forEach(function (a) { if (entries[0].isIntersecting) { a.play(); } else { a.pause(); } });
        }, { threshold: 0.1 });
        l.io.observe(l.box);
      }
    }
    function stop(l) {
      if (!l.anims) { return; }
      if (l.io) { l.io.disconnect(); }
      l.anims.forEach(function (a) { a.cancel(); });
      l.extra.forEach(function (e) { if (e.parentNode) { e.parentNode.removeChild(e); } });
      l.top.style.overflow = l.kept;
      l.anims = null;
    }
    function follow() { loops.forEach(function (l) { if (reduced.matches) { stop(l); } else if (!l.anims) { start(l); } }); }
    if (reduced.addEventListener) { reduced.addEventListener('change', follow); } else if (reduced.addListener) { reduced.addListener(follow); }
    follow();
  })();

  motion.start();

  // ---- Privacy: the contents follow the reader ----
  (function () {
    var sections = all('[data-sec]');
    if (!sections.length) { return; }
    var links = all('a[href^="#"][aria-current]').filter(function (a) {
      return sections.some(function (s) { return '#' + s.id === a.getAttribute('href'); });
    });
    if (!links.length) { return; }
    var active = null;
    function spy() {
      var best = sections[0].id;
      sections.forEach(function (s) { if (s.getBoundingClientRect().top < window.innerHeight * 0.35) { best = s.id; } });
      if (best === active) { return; }
      active = best;
      links.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + best, dot = a.querySelector('span');
        a.setAttribute('aria-current', on ? 'location' : 'false');
        a.style.color = on ? 'var(--ink,#FFFFFF)' : 'var(--text,#D5D6D9)';
        a.style.background = on ? 'var(--sel2,rgba(242,242,243,0.09))' : 'transparent';
        if (dot) { dot.style.background = on ? '#FF5A00' : 'var(--rule2,rgba(242,242,243,0.22))'; }
      });
    }
    window.addEventListener('scroll', spy, { passive: true });
    spy();
  })();

  // ---- Touch feedback ----
  // A tap on any link or button gets a 10ms tick where the browser implements
  // the Vibration API. On Android that is Chrome, Edge, Samsung Internet and
  // Opera, and the tick is real. On an iPhone it depends on the build: Safari
  // has never shipped the API to the standard, WebKit reports of it working
  // are recent and inconsistent, and Apple gates the ones that do behind a
  // click that expires a second later. So this is written as a feature test
  // and nothing else: where vibrate exists it fires, where it does not the
  // page is unchanged. Not measured on a handset here.
  //
  // The hidden switch-control trick that fakes haptics on iOS 18 is
  // deliberately not used. It relies on undocumented behaviour of a form
  // control this site does not otherwise have, and a tap that buzzes is not
  // worth a control in the markup of all 8 pages.
  //
  // Suppressed under prefers-reduced-motion, which is where a reader asks for
  // fewer non-essential effects, and only on a touch pointer, so a mouse
  // click on a laptop with a haptic trackpad stays silent.
  var canBuzz = typeof navigator.vibrate === 'function';

  if (canBuzz) {
    document.addEventListener('pointerdown', function (event) {
      if (event.pointerType !== 'touch' || reduced.matches) { return; }
      var target = event.target;
      if (!target || typeof target.closest !== 'function') { return; }
      if (!target.closest('a[href], button')) { return; }
      try { navigator.vibrate(10); } catch (e) {}
    }, { passive: true });
  }
})();

// ---- Consent, and Google Analytics behind it ----
//
// The order matters and it is the whole point of this block: nothing is stored
// on the reader's device and no Google script is fetched until they have said
// yes. A refusal is not a flag passed to Google. It is the tag never loading.
//
// Under PECR the analytics cookies need opt-in consent, so the default is
// denied, an ignored banner counts as denied, and withdrawing has to be as
// easy as giving, which is what the button in the colophon is for.
//
// One constant. Paste the GA4 measurement ID in and this turns itself on; the
// bracket test is the same one the form uses, so there is no flag to remember
// and no second place to edit. Until then the banner does not appear at all,
// because asking for consent to something that cannot run is theatre.
(function () {
  'use strict';

  var GA_MEASUREMENT_ID = 'G-3T1N90S5EK';

  var KEY = 'odel-consent';
  // Bump when the categories change. An old answer no longer covers a new
  // question, so the banner returns rather than assuming the previous yes.
  var VERSION = 1;

  function isPlaceholder(value) { return /^\[.+\]$/.test(value); }
  if (isPlaceholder(GA_MEASUREMENT_ID)) { return; }

  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) { return null; }
      var saved = JSON.parse(raw);
      return saved && saved.v === VERSION ? saved : null;
    } catch (e) { return null; }
  }

  function write(analytics) {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        v: VERSION,
        analytics: analytics === true,
        at: new Date().toISOString()
      }));
    } catch (e) {}
  }

  // Consent Mode v2. Declared before anything Google could read it, and every
  // signal denied. functionality and security are the 2 the spec treats as
  // necessary. This site runs no advertising, so the ad_* signals are here to
  // stay denied rather than because anything reads them.
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
    functionality_storage: 'granted',
    personalization_storage: 'denied',
    security_storage: 'granted'
  });

  var loaded = false;

  function loadAnalytics() {
    if (loaded) { return; }
    loaded = true;
    gtag('consent', 'update', { analytics_storage: 'granted' });

    var tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_MEASUREMENT_ID);
    document.head.appendChild(tag);

    gtag('js', new Date());
    // Google Signals and ad personalisation are off, which is what makes the
    // privacy notice's "not used for Google's own advertising" true rather
    // than a hope.
    gtag('config', GA_MEASUREMENT_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
  }

  // Withdrawing has to bite in the same visit, and a loaded tag cannot be
  // unloaded, so the page is reloaded after the cookies are cleared.
  function revoke() {
    gtag('consent', 'update', { analytics_storage: 'denied' });
    document.cookie.split(';').forEach(function (pair) {
      var name = pair.split('=')[0].trim();
      if (name.indexOf('_ga') !== 0) { return; }
      var host = location.hostname.replace(/^www\./, '');
      ['/', location.pathname].forEach(function (path) {
        [host, '.' + host, location.hostname].forEach(function (domain) {
          document.cookie = name + '=; Max-Age=0; path=' + path + '; domain=' + domain;
        });
        document.cookie = name + '=; Max-Age=0; path=' + path;
      });
    });
    if (loaded) { location.reload(); }
  }

  // ---- The banner ----

  var banner = null, twin = null;

  function close() {
    if (!banner) { return; }
    banner.parentNode.removeChild(banner);
    if (twin && twin.parentNode) { twin.parentNode.removeChild(twin); }
    banner = null;
    twin = null;
  }

  function decide(analytics) {
    var before = read();
    write(analytics);
    close();
    if (analytics) {
      loadAnalytics();
    } else if (before && before.analytics) {
      revoke();
    }
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) { node.className = className; }
    if (text) { node.textContent = text; }
    return node;
  }

  function open() {
    if (banner) { return; }
    var saved = read();

    // 3.1.0 (handoff/SITE-FINAL.md, "Consent bar placement", 20 November 2026): the
    // bar is fixed to the foot of the window (styles.css, .consent), and an invisible
    // twin directly after the footer ends the page one bar-height lower, so scrolled
    // to the end the whole footer sits above the bar. `banner` is the bar; closing it
    // removes the twin with it.
    var dialog = el('section', 'consent');
    banner = dialog;
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-labelledby', 'consent-title');
    dialog.setAttribute('aria-describedby', 'consent-text');

    var inner = el('div', 'consent__inner');
    var top = el('div', 'consent__top');
    var words = el('div', 'consent__words');

    var title = el('p', 'consent__title', 'Cookies');
    title.id = 'consent-title';

    var text = el('p', 'consent__text');
    text.id = 'consent-text';
    text.appendChild(document.createTextNode(
      'We would like to measure which pages get read, using Google Analytics. ' +
      'Nothing is stored on your device unless you allow it, and you can change ' +
      'your mind at any time. '));
    var more = el('a', '', 'Privacy and cookies');
    more.setAttribute('href', consentHref('privacy.html'));
    text.appendChild(more);
    text.appendChild(document.createTextNode('.'));

    // 3 buttons, one style, no default focus on Accept. A refusal has to be as
    // easy as a yes, which means the same weight and the same reach.
    var actions = el('div', 'consent__actions');
    var reject = el('button', 'button', 'Reject');
    var choose = el('button', 'button', 'Choose');
    var accept = el('button', 'button', 'Accept');
    [reject, choose, accept].forEach(function (b) { b.type = 'button'; });

    var options = el('div', 'consent__options');
    options.hidden = true;

    var rows = el('div', 'consent__rows');
    var necessary = el('div', 'consent__row');
    necessary.appendChild(el('p', 'consent__key', 'Strictly necessary'));
    necessary.appendChild(el('p', 'consent__val', 'Your view and your answer to this banner. Always on, because without them we could not honour a refusal.'));

    var wrap = el('div', 'consent__row');
    var label = el('label', 'consent__key');
    var box = document.createElement('input');
    box.type = 'checkbox';
    box.className = 'consent__box';
    box.checked = saved ? saved.analytics === true : false;
    label.appendChild(box);
    label.appendChild(document.createTextNode('Analytics'));
    wrap.appendChild(label);
    wrap.appendChild(el('p', 'consent__val', 'Google Analytics. Which pages are read, and what sent you here. Off unless you switch it on.'));

    var save = el('button', 'button', 'Save choices');
    save.type = 'button';
    var saveRow = el('div', 'consent__save');
    saveRow.appendChild(save);

    rows.appendChild(necessary);
    rows.appendChild(wrap);
    options.appendChild(rows);
    options.appendChild(saveRow);

    reject.addEventListener('click', function () { decide(false); });
    accept.addEventListener('click', function () { decide(true); });
    save.addEventListener('click', function () { decide(box.checked); });
    choose.addEventListener('click', function () {
      var showing = options.hidden === false;
      options.hidden = showing;
      if (twin) { twin.querySelector('.consent__options').hidden = showing; }
      choose.setAttribute('aria-expanded', showing ? 'false' : 'true');
      if (!showing) { box.focus(); }
    });
    choose.setAttribute('aria-expanded', 'false');

    actions.appendChild(reject);
    actions.appendChild(choose);
    actions.appendChild(accept);

    words.appendChild(title);
    words.appendChild(text);
    top.appendChild(words);
    top.appendChild(actions);
    inner.appendChild(top);
    inner.appendChild(options);
    dialog.appendChild(inner);
    // The twin: the same words in the same boxes, hidden and out of the reading and
    // tab order, with no ids or handlers (a clone carries no listeners).
    twin = el('div', 'consent-twin');
    twin.setAttribute('aria-hidden', 'true');
    twin.appendChild(inner.cloneNode(true));
    Array.prototype.forEach.call(twin.querySelectorAll('[id]'), function (n) { n.removeAttribute('id'); });
    Array.prototype.forEach.call(twin.querySelectorAll('a, button, input'), function (n) { n.setAttribute('tabindex', '-1'); });
    var foot = document.querySelector('footer');
    if (foot && foot.parentNode) {
      foot.parentNode.insertBefore(banner, foot);
      foot.parentNode.insertBefore(twin, foot.nextSibling);
    } else {
      document.body.appendChild(banner);
      document.body.appendChild(twin);
    }
  }

  // The pages under work/ are one level down and the site has no build step to
  // rewrite a root-relative path, so the link is worked out from where we are.
  function consentHref(page) {
    return (location.pathname.indexOf('/work/') > -1 ? '../' : '') + page;
  }

  function afterFonts(fn) {
    var done = false;
    function go() { if (!done) { done = true; fn(); } }
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(go, go); }
    else { go(); }
    setTimeout(go, 1000);
  }

  // ---- Wiring ----

  document.documentElement.setAttribute('data-consent-live', '');

  var saved = read();
  if (saved && saved.analytics) { loadAnalytics(); }
  // 13 December 2026: the bar waits for the page's fonts, at most 1 second. It was
  // drawn in the fallback face and grew 23px when Geist arrived, a layout shift of
  // 0.10 to 0.19 on a phone (/privacy, /contact) against the 0.1 limit. Drawn once
  // the fonts are in, it does not move. An ignored bar still counts as a refusal.
  if (!saved) { afterFonts(open); }

  Array.prototype.forEach.call(document.querySelectorAll('[data-consent-open]'), function (control) {
    control.addEventListener('click', function () { open(); });
  });
})();
