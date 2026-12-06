// Cinematic Scroll Template — Loop & Lumen
// 1. Reveal panels as they enter the viewport (IntersectionObserver).
// 2. Reading progress bar at the top of the page.
// 3. Active nav link follows the section on screen.
// 4. Scroll-scrubbed canvas hero: a golden-hour bakery scene drawn in code.
//    Sun lowers, sky deepens toward dusk and steam rises faster as you scroll.
// 5. Scroll-driven chapters: craft progress line, parallax flour-dust shapes,
//    day timeline that fills and lights up as you scroll.
// 6. Build-your-loaf configurator with a live price summary.
// Respects prefers-reduced-motion: canvas draws one static frame, no
// scroll animation, and panels are fully visible. No dependencies.
(function () {
  'use strict';

  var reduceMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Reveal panels
  var panels = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.15 });
    panels.forEach(function (p) { io.observe(p); });
  } else {
    panels.forEach(function (p) { p.classList.add('visible'); });
  }

  // Reading progress bar
  var bar = document.getElementById('progress');
  function onScroll() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  // Highlight the nav link for the section currently on screen
  var links = document.querySelectorAll('.nav-links a');
  var sections = [];
  links.forEach(function (a) {
    var target = document.querySelector(a.getAttribute('href'));
    if (target) sections.push({ link: a, el: target });
  });
  function onNav() {
    var mid = window.scrollY + window.innerHeight / 3;
    var current = sections[0];
    sections.forEach(function (s) {
      if (s.el.offsetTop <= mid) current = s;
    });
    links.forEach(function (a) { a.removeAttribute('aria-current'); });
    if (current) current.link.setAttribute('aria-current', 'true');
  }
  window.addEventListener('scroll', onNav, { passive: true });
  onNav();

  // ---- Helpers ----
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  // Interpolate between two [r,g,b] colours; t in [0,1].
  function mix(c1, c2, t) {
    return 'rgb(' +
      Math.round(lerp(c1[0], c2[0], t)) + ',' +
      Math.round(lerp(c1[1], c2[1], t)) + ',' +
      Math.round(lerp(c1[2], c2[2], t)) + ')';
  }

  // ---- 4. Canvas hero ----
  var hero = document.querySelector('.hero');
  var canvas = document.getElementById('hero-canvas');
  var ctx = canvas && canvas.getContext('2d');
  var dpr = Math.min(window.devicePixelRatio || 1, 2);

  function sizeCanvas() {
    if (!ctx) return;
    var w = hero.clientWidth, h = hero.clientHeight;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
  }

  // p: 0 = golden hour at the top of the page, 1 = dusk after scrolling
  // through the hero. t: seconds, only for a gentle steam sway.
  function drawScene(p, t) {
    var w = canvas.width / dpr, h = canvas.height / dpr;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // Sky: gold at the top of the page, deepening to dusk as you scroll.
    var sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, mix([247, 214, 138], [58, 62, 110], p));
    sky.addColorStop(0.55, mix([245, 178, 98], [122, 74, 110], p));
    sky.addColorStop(1, mix([232, 141, 74], [214, 110, 72], p));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Sun: lowers toward the horizon as you scroll, and deepens in colour.
    var sunX = w * 0.72;
    var sunY = lerp(h * 0.32, h * 0.74, p);
    var sunR = Math.max(28, w * 0.045);
    var glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunR * 4);
    glow.addColorStop(0, 'rgba(255, 214, 130, 0.85)');
    glow.addColorStop(0.4, 'rgba(255, 170, 90, 0.35)');
    glow.addColorStop(1, 'rgba(255, 170, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - sunR * 4, sunY - sunR * 4, sunR * 8, sunR * 8);
    ctx.fillStyle = mix([255, 226, 150], [255, 120, 60], p);
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();

    // Distant rooftops on the horizon.
    var horizon = h * 0.84;
    ctx.fillStyle = mix([122, 84, 52], [46, 40, 66], p);
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    ctx.lineTo(w * 0.12, horizon - h * 0.05);
    ctx.lineTo(w * 0.24, horizon);
    ctx.lineTo(w * 0.38, horizon - h * 0.035);
    ctx.lineTo(w * 0.55, horizon);
    ctx.lineTo(w * 0.7, horizon - h * 0.06);
    ctx.lineTo(w * 0.86, horizon);
    ctx.lineTo(w, horizon - h * 0.04);
    ctx.lineTo(w, horizon);
    ctx.closePath();
    ctx.fill();

    // Bakery building silhouette with chimney.
    var bX = w * 0.08, bW = w * 0.42, bTop = h * 0.78, bBottom = h;
    ctx.fillStyle = mix([74, 50, 34], [30, 26, 40], p);
    ctx.fillRect(bX, bTop, bW, bBottom - bTop);
    // Pitched roof.
    ctx.beginPath();
    ctx.moveTo(bX - w * 0.02, bTop);
    ctx.lineTo(bX + bW / 2, bTop - h * 0.07);
    ctx.lineTo(bX + bW + w * 0.02, bTop);
    ctx.closePath();
    ctx.fill();
    // Chimney.
    var chX = bX + bW * 0.72, chW = w * 0.035;
    ctx.fillRect(chX, bTop - h * 0.13, chW, h * 0.13);
    // Windows, warm-lit.
    ctx.fillStyle = mix([255, 196, 110], [255, 150, 70], p);
    ctx.fillRect(bX + bW * 0.08, bTop + h * 0.08, bW * 0.14, h * 0.09);
    ctx.fillRect(bX + bW * 0.32, bTop + h * 0.08, bW * 0.14, h * 0.09);
    // Door.
    ctx.fillStyle = mix([52, 34, 24], [22, 18, 30], p);
    ctx.fillRect(bX + bW * 0.52, bTop + h * 0.14, bW * 0.16, h * 0.08);
    // Oven mouth: glowing arch on the side of the building.
    var ovX = bX + bW * 0.86, ovY = bTop + h * 0.08, ovW = w * 0.055, ovH = h * 0.08;
    var ovenGlow = ctx.createRadialGradient(ovX, ovY, 0, ovX, ovY, ovW * 2.2);
    ovenGlow.addColorStop(0, 'rgba(255, 190, 90, 0.9)');
    ovenGlow.addColorStop(0.5, 'rgba(255, 140, 50, 0.35)');
    ovenGlow.addColorStop(1, 'rgba(255, 140, 50, 0)');
    ctx.fillStyle = ovenGlow;
    ctx.fillRect(ovX - ovW * 2.2, ovY - ovW * 2.2, ovW * 4.4, ovW * 4.4);
    ctx.fillStyle = mix([255, 170, 60], [255, 110, 30], p);
    ctx.beginPath();
    ctx.moveTo(ovX - ovW / 2, ovY + ovH / 2);
    ctx.lineTo(ovX - ovW / 2, ovY);
    ctx.arc(ovX, ovY, ovW / 2, Math.PI, 0);
    ctx.lineTo(ovX + ovW / 2, ovY + ovH / 2);
    ctx.closePath();
    ctx.fill();

    // Wheat stalks in the foreground corners.
    ctx.strokeStyle = mix([120, 88, 40], [40, 34, 52], p);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    function stalk(x, lean, s) {
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.quadraticCurveTo(x + lean, h * 0.9, x + lean * 1.6, h * (0.86 - s * 0.04));
      ctx.stroke();
      var tipY = h * (0.86 - s * 0.04), tipX = x + lean * 1.6;
      for (var g = -2; g <= 2; g++) {
        ctx.beginPath();
        ctx.moveTo(tipX, tipY + g * 5);
        ctx.lineTo(tipX + (g < 0 ? -7 : 7), tipY + g * 5 - 6);
        ctx.stroke();
      }
    }
    stalk(w * 0.06, 10, 0);
    stalk(w * 0.12, -8, 1);
    stalk(w * 0.9, -10, 0);
    stalk(w * 0.96, 8, 1);

    // Steam wisps rising from the chimney and the oven mouth.
    // Scroll makes them rise faster (higher, longer trails).
    function steam(x0, y0, seed) {
      var rise = lerp(60, 190, p); // how far the steam climbs
      for (var i = 0; i < 5; i++) {
        var f = i / 4; // 0 at source, 1 at the top of the trail
        var sway = Math.sin(t * 0.9 + seed + i * 1.3) * 8 * f;
        var y = y0 - f * rise;
        var r = 5 + f * 13;
        ctx.fillStyle = 'rgba(250, 247, 242,' + (0.5 * (1 - f) + 0.08) + ')';
        ctx.beginPath();
        ctx.arc(x0 + sway + Math.sin(seed + i) * 6, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    steam(chX + chW / 2, bTop - h * 0.13, 1.7);
    steam(ovX, ovY - ovH * 0.4, 4.2);

    ctx.restore();
  }

  function heroProgress() {
    var h = hero.offsetHeight || window.innerHeight;
    return clamp(window.scrollY / Math.max(1, h * 0.85), 0, 1);
  }

  var startTime = null;
  function frame(ts) {
    if (startTime === null) startTime = ts;
    var t = (ts - startTime) / 1000;
    drawScene(heroProgress(), t);
    updateScrollDriven();
    if (!reduceMotion) requestAnimationFrame(frame);
  }

  if (ctx) {
    sizeCanvas();
    window.addEventListener('resize', function () { sizeCanvas(); });
    if (reduceMotion) {
      // One static golden-hour frame, no animation loop.
      drawScene(heroProgress(), 0);
      window.addEventListener('scroll', function () { drawScene(heroProgress(), 0); }, { passive: true });
    } else {
      requestAnimationFrame(frame);
    }
  }

  // ---- 5. Scroll-driven chapters ----
  var stepsList = document.querySelector('.steps');
  var stepsFill = document.getElementById('steps-fill');
  var timeline = document.getElementById('timeline');
  var timelineFill = document.getElementById('timeline-fill');
  var timelineEntries = timeline ? timeline.querySelectorAll(':scope > div') : [];
  var drifts = document.querySelectorAll('.drift');

  function progressThrough(el, lead) {
    // 0 before the element enters view, 1 once it has scrolled past.
    var r = el.getBoundingClientRect();
    var vh = window.innerHeight;
    return clamp((vh * lead - r.top) / r.height, 0, 1);
  }

  function updateScrollDriven() {
    if (stepsList && stepsFill) {
      stepsFill.style.width = (progressThrough(stepsList, 0.85) * 100) + '%';
    }
    if (timeline && timelineFill) {
      timelineFill.style.height = (progressThrough(timeline, 0.8) * 100) + '%';
      var vh = window.innerHeight;
      timelineEntries.forEach(function (entry) {
        var r = entry.getBoundingClientRect();
        if (r.top < vh * 0.75) entry.classList.add('lit');
        else entry.classList.remove('lit');
      });
    }
    if (!reduceMotion) {
      var vh = window.innerHeight;
      drifts.forEach(function (d) {
        var r = d.parentElement.getBoundingClientRect();
        var speed = parseFloat(d.getAttribute('data-speed') || '0.1');
        var offset = (vh / 2 - (r.top + r.height / 2)) * speed;
        d.style.transform = 'translateY(' + offset.toFixed(1) + 'px)';
      });
    }
  }

  // Run once on load so an anchor landing mid-page is correct immediately,
  // and keep it in sync on scroll/resize even if the canvas loop is off.
  window.addEventListener('scroll', function () {
    if (reduceMotion || !ctx) updateScrollDriven();
  }, { passive: true });
  window.addEventListener('resize', updateScrollDriven);
  updateScrollDriven();

  // ---- 6. Build-your-loaf configurator ----
  var form = document.getElementById('config');
  if (form) {
    var summaryLines = document.getElementById('summary-lines');
    var summaryTotal = document.getElementById('summary-total');
    var reserveLink = document.getElementById('reserve-link');

    function money(n) { return '$' + n.toFixed(2); }
    function checked(name) {
      return form.querySelector('input[name="' + name + '"]:checked');
    }
    function checkedAll(name) {
      return Array.prototype.slice.call(
        form.querySelectorAll('input[name="' + name + '"]:checked'));
    }

    function updateSummary() {
      var loaf = checked('loaf');
      var size = checked('size');
      var addons = checkedAll('addon');
      var day = form.querySelector('#pickup-day').value;
      var qtyInput = form.querySelector('#qty');
      var qty = parseInt(qtyInput.value, 10);
      if (isNaN(qty) || qty < 1) qty = 1;
      if (qty > 10) qty = 10;

      var loafPrice = loaf ? parseFloat(loaf.getAttribute('data-price')) : 0;
      var sizePrice = size ? parseFloat(size.getAttribute('data-price')) : 0;
      var addonPrice = addons.reduce(function (sum, a) {
        return sum + parseFloat(a.getAttribute('data-price'));
      }, 0);
      var unit = loafPrice + sizePrice + addonPrice;
      var total = unit * qty;

      var loafName = loaf ? loaf.value : '—';
      var sizeName = size ? size.value : '—';
      var addonNames = addons.length
        ? addons.map(function (a) { return a.value; }).join(', ')
        : 'None';

      var rows = [
        ['Loaf', loafName + ' — ' + money(loafPrice)],
        ['Size', sizeName + (sizePrice !== 0
          ? ' (' + (sizePrice > 0 ? '+' : '−') + '$' + Math.abs(sizePrice).toFixed(2) + ')'
          : '')],
        ['Extras', addonNames + (addonPrice > 0 ? ' — ' + money(addonPrice) : '')],
        ['Pickup day', day],
        ['Quantity', qty + ' × ' + money(unit)]
      ];
      summaryLines.innerHTML = rows.map(function (row) {
        return '<dt>' + row[0] + '</dt><dd>' + row[1] + '</dd>';
      }).join('');
      summaryTotal.textContent = money(total);

      var subject = 'Loaf reservation — ' + loafName + ' (' + sizeName + '), ' + day;
      var body = 'Hello Golden Hour Bakery,\n\n' +
        'I would like to reserve:\n' +
        'Loaf: ' + loafName + ' — ' + money(loafPrice) + '\n' +
        'Size: ' + sizeName + '\n' +
        'Extras: ' + addonNames + '\n' +
        'Pickup day: ' + day + '\n' +
        'Quantity: ' + qty + '\n' +
        'Total: ' + money(total) + '\n\n' +
        'My name is:\nThank you!';
      reserveLink.href = 'mailto:hello@goldenhourbakery.example' +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(body);
    }

    form.addEventListener('change', updateSummary);
    form.addEventListener('input', updateSummary);
    updateSummary();
  }
})();
