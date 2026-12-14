/* Golden Hour Bakery — scroll-driven template by Loop & Lumen
   Plain JavaScript, no dependencies, no build step, no image files.
   Everything visual is drawn here or in inline SVG:

   1. Hero      canvas sky, sun, bakery and steam scrubbed by scroll
   2. Story     a pinned 430vh scene: ONE continuous canvas drawing is
                scrubbed flour -> mix -> proof -> oven -> loaf, with the
                captions, the hour readout and the progress rail all
                driven by the same progress value
   3. Loaf lab  a visual configurator: type, size, crust, scoring,
                toppings, slicing, wrap and quantity all redraw the loaf
   4. Menu      staggered transform-in cards with a working filter
   5. Day       a sticky bakery whose sun, windows, queue and shelf are
                scrubbed by the timeline scrolling past it
   6. Visit     the route on the drawn map draws itself as you scroll

   prefers-reduced-motion gets still scenes, stacked chapters and no
   pinning. Without JavaScript the copy, menu and hours still read. */
(function () {
  'use strict';

  var reduced = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- small maths ---------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  /* 0 before a, 1 after b, eased between — the workhorse of every scrub */
  function seg(p, a, b) { return smooth((p - a) / (b - a)); }
  /* fades in over [a,b], holds, fades out over [c,d] */
  function envelope(p, a, b, c, d) { return Math.min(seg(p, a, b), 1 - seg(p, c, d)); }
  /* keyframed number: track(p, [[0,10],[.5,40],[1,20]]) */
  function track(p, keys) {
    if (p <= keys[0][0]) return keys[0][1];
    for (var i = 1; i < keys.length; i++) {
      if (p <= keys[i][0]) {
        var t = (p - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]);
        return lerp(keys[i - 1][1], keys[i][1], smooth(t));
      }
    }
    return keys[keys.length - 1][1];
  }
  function rgb(c, a) {
    return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' +
      Math.round(c[2]) + ',' + (a == null ? 1 : a) + ')';
  }
  function mixC(c1, c2, t) { return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)]; }
  function trackC(p, keys) {
    if (p <= keys[0][0]) return keys[0][1];
    for (var i = 1; i < keys.length; i++) {
      if (p <= keys[i][0]) {
        var t = (p - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]);
        return mixC(keys[i - 1][1], keys[i][1], smooth(t));
      }
    }
    return keys[keys.length - 1][1];
  }
  /* deterministic scatter, so seeds and embers never jitter between frames */
  function rnd(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  /* ---------- canvas plumbing ---------- */
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  function stage(id) {
    var el = document.getElementById(id);
    return el ? { el: el, ctx: el.getContext('2d'), w: 0, h: 0 } : null;
  }
  function fit(s) {
    if (!s) return false;
    var w = s.el.clientWidth, h = s.el.clientHeight;
    if (!w || !h) return false;
    if (w !== s.w || h !== s.h) {
      s.w = w; s.h = h;
      s.el.width = Math.round(w * dpr); s.el.height = Math.round(h * dpr);
    }
    s.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }
  function onScreen(el, pad) {
    var r = el.getBoundingClientRect();
    return r.bottom > -(pad || 0) && r.top < window.innerHeight + (pad || 0);
  }
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function ellipse(c, x, y, rx, ry, fill) {
    c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, Math.PI * 2);
    c.fillStyle = fill; c.fill();
  }
  function steam(c, x, y, t, scale, alpha, colour) {
    if (alpha <= .01) return;
    c.save(); c.lineCap = 'round';
    for (var i = -1; i <= 1; i++) {
      var sway = Math.sin(t * 1.4 + i * 2.1) * 10 * scale;
      c.strokeStyle = 'rgba(' + (colour || '255,250,238') + ',' + (alpha * (i === 0 ? .85 : .55)) + ')';
      c.lineWidth = (i === 0 ? 7 : 5) * scale;
      c.beginPath();
      c.moveTo(x + i * 34 * scale, y);
      c.bezierCurveTo(x + i * 34 * scale - 16 * scale + sway, y - 34 * scale,
        x + i * 34 * scale + 18 * scale + sway, y - 66 * scale,
        x + i * 38 * scale + sway * 1.4, y - 104 * scale);
      c.stroke();
    }
    c.restore();
  }
  function wheatStalk(c, x, y, h, lean, colour, lw) {
    c.save(); c.strokeStyle = colour; c.lineWidth = lw || 2.4; c.lineCap = 'round';
    var tx = x + lean, ty = y - h;
    c.beginPath(); c.moveTo(x, y);
    c.quadraticCurveTo(x + lean * .3, y - h * .6, tx, ty + h * .18); c.stroke();
    for (var i = 0; i < 5; i++) {
      var f = i / 4, gy = ty + h * .30 - f * h * .26, gx = tx - lean * .12 * (1 - f);
      [-1, 1].forEach(function (s) {
        c.beginPath(); c.moveTo(gx, gy);
        c.quadraticCurveTo(gx + s * h * .13, gy - h * .05, gx + s * h * .10, gy - h * .15);
        c.quadraticCurveTo(gx + s * h * .03, gy - h * .07, gx, gy); c.stroke();
      });
    }
    c.restore();
  }
  /* the dome every loaf, dough ball and flour mound is a version of.
     pointy 1 = poured flour cone, 0 = proofed loaf */
  function domePath(c, cx, base, w, h, pointy) {
    var p = pointy || 0, shoulder = lerp(.31, .05, p);
    c.beginPath();
    c.moveTo(cx - w / 2, base);
    c.bezierCurveTo(cx - w / 2, base - h * lerp(.60, .26, p),
      cx - w * shoulder, base - h, cx, base - h);
    c.bezierCurveTo(cx + w * shoulder, base - h,
      cx + w / 2, base - h * lerp(.60, .26, p), cx + w / 2, base);
    c.quadraticCurveTo(cx, base + h * .07, cx - w / 2, base);
    c.closePath();
  }

  /* =====================================================================
     The loaf itself — shared by the story's final chapter and the
     configurator, so what you design is what the story baked.
     ===================================================================== */
  var LOAVES = {
    country: { dark: [146, 86, 30],  mid: [192, 122, 46], light: [221, 163, 84],  crumb: [246, 228, 190], wf: 1,    hf: 1,    top: 'flour' },
    rye:     { dark: [84, 52, 26],   mid: [116, 76, 38],  light: [150, 104, 58],  crumb: [214, 188, 148], wf: .92,  hf: 1.08, top: 'seeds' },
    honey:   { dark: [150, 98, 42],  mid: [190, 138, 68], light: [224, 182, 108], crumb: [240, 214, 168], wf: 1.02, hf: .96,  top: 'oats' },
    olive:   { dark: [142, 96, 40],  mid: [184, 134, 66], light: [218, 176, 104], crumb: [242, 224, 182], wf: 1,    hf: 1.02, top: 'olives' },
    walnut:  { dark: [102, 62, 28],  mid: [142, 92, 44],  light: [182, 130, 74],  crumb: [232, 204, 162], wf: .97,  hf: 1.04, top: 'walnuts' }
  };
  function crustPalette(type, crust) {
    var b = LOAVES[type] || LOAVES.country, out = {};
    ['dark', 'mid', 'light'].forEach(function (k) {
      out[k] = crust === 'blonde' ? mixC(b[k], [238, 206, 150], .48)
             : crust === 'deep'   ? mixC(b[k], [62, 32, 12], .52) : b[k];
    });
    out.crumb = b.crumb; out.wf = b.wf; out.hf = b.hf; out.top = b.top;
    return out;
  }
  /* points that sit on the dome, in loaf-local units (-.5..5, 0..1 up) */
  function domePoints(n, seed, spread, lift) {
    var pts = [];
    for (var i = 0; i < n; i++) {
      var x = (rnd(seed + i * 3.7) - .5) * spread;
      var top = Math.sqrt(Math.max(0, 1 - Math.pow(x * 2, 2)));
      pts.push([x, lift + rnd(seed + i * 9.1) * Math.max(.05, top - lift) * .92, rnd(seed + i)]);
    }
    return pts;
  }
  function drawToppings(c, kind, cx, base, w, h, alpha) {
    if (alpha <= .02) return;
    c.save(); c.globalAlpha = alpha;
    var i, p, x, y;
    if (kind === 'flour') {
      domePoints(46, 11, .86, .18).forEach(function (q) {
        ellipse(c, cx + q[0] * w, base - q[1] * h, 2 + q[2] * 4, 1.4 + q[2] * 2, 'rgba(250,238,212,.55)');
      });
    } else if (kind === 'seeds' || kind === 'crown' || kind === 'oats') {
      var pts = domePoints(kind === 'crown' ? 90 : 62, kind === 'oats' ? 31 : 17,
        kind === 'crown' ? .8 : .88, kind === 'crown' ? .42 : .14);
      pts.forEach(function (q, j) {
        c.save();
        c.translate(cx + q[0] * w, base - q[1] * h);
        c.rotate((q[2] - .5) * 2.4);
        c.fillStyle = kind === 'oats' ? '#eed9a8' : (j % 3 ? '#e6cf9c' : '#5d3d1c');
        c.beginPath(); c.ellipse(0, 0, w * .017, w * .0075, 0, 0, Math.PI * 2); c.fill();
        c.restore();
      });
    } else if (kind === 'olives') {
      domePoints(15, 43, .82, .2).forEach(function (q) {
        x = cx + q[0] * w; y = base - q[1] * h;
        ellipse(c, x, y, w * .026, w * .021, '#66713c');
        ellipse(c, x, y, w * .012, w * .009, '#48512a');
        ellipse(c, x - w * .008, y - w * .007, w * .006, w * .004, 'rgba(230,238,190,.8)');
      });
      c.strokeStyle = '#55663a'; c.lineWidth = Math.max(1.6, w * .006); c.lineCap = 'round';
      domePoints(20, 53, .86, .16).forEach(function (q) {
        x = cx + q[0] * w; y = base - q[1] * h;
        c.beginPath(); c.moveTo(x, y);
        c.lineTo(x + Math.cos(q[2] * 6.3) * w * .035, y + Math.sin(q[2] * 6.3) * w * .02); c.stroke();
      });
    } else if (kind === 'walnuts') {
      domePoints(13, 61, .8, .22).forEach(function (q) {
        x = cx + q[0] * w; y = base - q[1] * h;
        c.save(); c.translate(x, y); c.rotate((q[2] - .5) * 2);
        c.fillStyle = '#a97a48';
        c.beginPath(); c.ellipse(0, 0, w * .028, w * .019, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#6e4a22'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(-w * .024, 0);
        c.bezierCurveTo(-w * .008, -w * .012, w * .008, w * .012, w * .024, 0); c.stroke();
        c.restore();
      });
      domePoints(16, 71, .86, .14).forEach(function (q) {
        ellipse(c, cx + q[0] * w, base - q[1] * h, w * .014, w * .011, '#3d2430');
      });
    }
    c.restore();
  }
  function drawScoring(c, kind, cx, base, w, h, pal, open) {
    if (open <= .02) return;
    c.save();
    domePath(c, cx, base, w, h, 0); c.clip();
    var pale = rgb(mixC(pal.crumb, [255, 244, 214], .4), .95 * open);
    var shade = rgb(pal.dark, .55 * open);
    c.lineCap = 'round';
    if (kind === 'slash') {
      /* one long cut that opens into an ear */
      var y = base - h * .82, spread = h * .115 * open;
      c.beginPath();
      c.moveTo(cx - w * .33, y + h * .09);
      c.quadraticCurveTo(cx, y - spread, cx + w * .33, y + h * .05);
      c.quadraticCurveTo(cx, y + spread * .72, cx - w * .33, y + h * .09);
      c.fillStyle = pale; c.fill();
      c.beginPath();
      c.moveTo(cx - w * .33, y + h * .09);
      c.quadraticCurveTo(cx, y - spread - h * .05, cx + w * .33, y + h * .05);
      c.quadraticCurveTo(cx, y - spread * .2, cx - w * .33, y + h * .09);
      c.fillStyle = rgb(mixC(pal.dark, [70, 38, 12], .35), .9 * open); c.fill();
      c.strokeStyle = shade; c.lineWidth = 2;
      [-.2, 0, .2].forEach(function (f) {
        c.beginPath(); c.moveTo(cx + w * f, base - h * .52);
        c.lineTo(cx + w * (f + .07), base - h * .62); c.stroke();
      });
    } else if (kind === 'wheat') {
      c.strokeStyle = pale; c.lineWidth = Math.max(3, w * .013);
      var top = base - h * .94, bot = base - h * .34;
      c.beginPath(); c.moveTo(cx, bot);
      c.quadraticCurveTo(cx + w * .02, (top + bot) / 2, cx, top); c.stroke();
      for (var i = 0; i < 5; i++) {
        var f = i / 4, y2 = lerp(base - h * .46, top + h * .06, f), len = w * lerp(.20, .09, f) * open;
        [-1, 1].forEach(function (s) {
          c.beginPath(); c.moveTo(cx, y2);
          c.quadraticCurveTo(cx + s * len * .8, y2 - h * .03, cx + s * len, y2 - h * .13); c.stroke();
        });
      }
    } else { /* diamond */
      c.strokeStyle = pale; c.lineWidth = Math.max(3, w * .012);
      for (var k = -3; k <= 3; k++) {
        [1, -1].forEach(function (s) {
          c.beginPath();
          c.moveTo(cx + k * w * .15 - s * w * .3, base - h * .18);
          c.quadraticCurveTo(cx + k * w * .15, base - h * .62,
            cx + k * w * .15 + s * w * .3, base - h * 1.02);
          c.stroke();
        });
      }
    }
    c.restore();
  }
  /* o: {cx, base, w, h, type, crust, score, seeds, glaze, open, plain} */
  function drawLoaf(c, o) {
    var pal = o.palette || crustPalette(o.type || 'country', o.crust || 'golden');
    var w = o.w * (o.plain ? 1 : pal.wf), h = o.h * (o.plain ? 1 : pal.hf);
    ellipse(c, o.cx, o.base + h * .045, w * .54, h * .075, 'rgba(58,30,8,.28)');
    var g = c.createLinearGradient(0, o.base - h, 0, o.base + h * .06);
    g.addColorStop(0, rgb(pal.light)); g.addColorStop(.48, rgb(pal.mid)); g.addColorStop(1, rgb(pal.dark));
    domePath(c, o.cx, o.base, w, h, o.pointy || 0);
    c.fillStyle = g; c.fill();
    c.save(); domePath(c, o.cx, o.base, w, h, o.pointy || 0); c.clip();
    /* light from the upper left, shade low on the right */
    var hi = c.createRadialGradient(o.cx - w * .22, o.base - h * .86, 4, o.cx - w * .22, o.base - h * .86, w * .62);
    hi.addColorStop(0, 'rgba(255,232,190,.5)'); hi.addColorStop(1, 'rgba(255,232,190,0)');
    c.fillStyle = hi; c.fillRect(o.cx - w / 2, o.base - h, w, h * 1.1);
    var sh = c.createLinearGradient(o.cx + w * .1, 0, o.cx + w * .52, 0);
    sh.addColorStop(0, 'rgba(50,24,4,0)'); sh.addColorStop(1, 'rgba(50,24,4,.34)');
    c.fillStyle = sh; c.fillRect(o.cx - w / 2, o.base - h, w, h * 1.1);
    /* baked-on speckle */
    if (!o.plain) domePoints(70, 97, .94, .05).forEach(function (q) {
      ellipse(c, o.cx + q[0] * w, o.base - q[1] * h, 1 + q[2] * 2.4, 1 + q[2] * 1.6,
        q[2] > .5 ? 'rgba(70,38,12,.30)' : 'rgba(255,230,185,.28)');
    });
    c.restore();
    if (o.score) drawScoring(c, o.score, o.cx, o.base, w, h, pal, o.open == null ? 1 : o.open);
    if (!o.plain) drawToppings(c, pal.top, o.cx, o.base, w, h, o.topAlpha == null ? 1 : o.topAlpha);
    if (o.seeds) drawToppings(c, 'crown', o.cx, o.base, w, h, 1);
    if (o.glaze) {
      c.save(); domePath(c, o.cx, o.base, w, h, 0); c.clip();
      c.beginPath();
      c.moveTo(o.cx - w / 2, o.base - h * .62);
      for (var i = 0; i <= 8; i++) {
        var x = o.cx - w / 2 + (w / 8) * i;
        var drip = h * (i % 2 ? .30 + rnd(i * 7) * .16 : .52);
        c.quadraticCurveTo(x - w / 16, o.base - h + drip + h * .34, x, o.base - h * .62 + (i % 2 ? h * .17 : 0));
      }
      c.lineTo(o.cx + w / 2, o.base - h * 1.05); c.lineTo(o.cx - w / 2, o.base - h * 1.05);
      c.closePath();
      var gg = c.createLinearGradient(0, o.base - h, 0, o.base - h * .4);
      gg.addColorStop(0, 'rgba(246,186,74,.92)'); gg.addColorStop(1, 'rgba(196,116,24,.88)');
      c.fillStyle = gg; c.fill();
      c.strokeStyle = 'rgba(255,240,200,.85)'; c.lineWidth = Math.max(3, w * .012); c.lineCap = 'round';
      c.beginPath(); c.moveTo(o.cx - w * .30, o.base - h * .84);
      c.quadraticCurveTo(o.cx - w * .12, o.base - h * .94, o.cx + w * .04, o.base - h * .93); c.stroke();
      c.restore();
    }
    return { w: w, h: h, pal: pal };
  }
  /* a cut face: pale crumb, holes, crust rim */
  function drawSlice(c, cx, base, w, h, pal, lean) {
    c.save(); c.translate(cx, base); c.rotate(lean || 0);
    ellipse(c, 0, h * .03, w * .52, h * .05, 'rgba(58,30,8,.22)');
    domePath(c, 0, 0, w, h, 0); c.fillStyle = rgb(pal.dark); c.fill();
    domePath(c, 0, -h * .015, w * .90, h * .92, 0); c.fillStyle = rgb(pal.crumb); c.fill();
    c.save(); domePath(c, 0, -h * .015, w * .90, h * .92, 0); c.clip();
    domePoints(26, 131 + cx, .8, .1).forEach(function (q) {
      ellipse(c, q[0] * w, -q[1] * h * .9, w * (.014 + q[2] * .032), h * (.012 + q[2] * .03),
        'rgba(198,164,112,.55)');
    });
    c.restore(); c.restore();
  }
  function drawBoard(c, cx, y, w, u) {
    c.save();
    ellipse(c, cx, y + 16 * u, w * .52, 13 * u, 'rgba(58,30,8,.25)');
    var g = c.createLinearGradient(0, y - 8 * u, 0, y + 20 * u);
    g.addColorStop(0, '#c99a5f'); g.addColorStop(.5, '#a97a42'); g.addColorStop(1, '#7c5426');
    c.fillStyle = g;
    c.beginPath(); c.ellipse(cx, y + 6 * u, w / 2, 17 * u, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#dcb27a';
    c.beginPath(); c.ellipse(cx, y, w / 2, 16 * u, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(124,84,38,.45)'; c.lineWidth = 1.6;
    [-.55, -.2, .18, .55].forEach(function (f) {
      c.beginPath(); c.ellipse(cx, y, w / 2 * Math.abs(f) + w * .12, 15 * u * Math.abs(f) + 3 * u, 0, .15, Math.PI - .15); c.stroke();
    });
    c.restore();
  }

  /* =====================================================================
     1 · Hero — the sun sets and the steam quickens as you scroll away
     ===================================================================== */
  var heroS = stage('hero-canvas'), heroEl = $('.hero'), heroInner = $('#hero-inner');
  function drawBakery(c, x, y, w, h, p, t, opts) {
    opts = opts || {};
    var u = w / 560;
    var wall = opts.wall || mixC([122, 76, 44], [52, 38, 52], p);
    var roof = opts.roof || mixC([74, 44, 28], [34, 26, 42], p);
    var lit = opts.lit == null ? 1 : opts.lit;
    /* chimney + steam, behind the roof */
    c.fillStyle = rgb(roof);
    c.fillRect(x + w * .76, y - h * .30, w * .075, h * .34);
    c.fillRect(x + w * .745, y - h * .325, w * .105, h * .045);
    steam(c, x + w * .80, y - h * .34, t, u * (0.8 + p * .7), .8);
    /* body */
    c.fillStyle = rgb(wall); c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(0,0,0,.14)';
    for (var i = 1; i < 7; i++) c.fillRect(x, y + h * i / 7, w, 2);
    /* roof */
    c.fillStyle = rgb(roof);
    c.beginPath();
    c.moveTo(x - w * .045, y + 4); c.lineTo(x + w * .5, y - h * .30);
    c.lineTo(x + w * 1.045, y + 4); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,220,170,.22)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x - w * .045, y + 4); c.lineTo(x + w * .5, y - h * .30); c.stroke();
    /* sign board */
    var sw = w * .58, sx = x + w * .21, sy = y + h * .055;
    c.fillStyle = '#2a1a0c'; rr(c, sx, sy, sw, h * .15, 8 * u); c.fill();
    c.strokeStyle = 'rgba(232,201,121,.75)'; c.lineWidth = 2; rr(c, sx + 4, sy + 4, sw - 8, h * .15 - 8, 6 * u); c.stroke();
    c.fillStyle = '#e8c979'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '700 ' + Math.max(11, h * .082) + 'px Georgia, serif';
    c.fillText('GOLDEN HOUR', x + w * .5, sy + h * .078);
    /* striped awning, scalloped edge */
    var ay = y + h * .27, aw = w * .92, ax = x + w * .04, stripes = 12;
    for (var s2 = 0; s2 < stripes; s2++) {
      var x0 = ax + aw * s2 / stripes, x1 = ax + aw * (s2 + 1) / stripes;
      c.fillStyle = s2 % 2 ? '#f3e3c2' : '#b85c28';
      c.beginPath();
      c.moveTo(x0 + (x0 - (x + w / 2)) * -.06, ay);
      c.lineTo(x1 + (x1 - (x + w / 2)) * -.06, ay);
      c.lineTo(x1, ay + h * .13);
      c.quadraticCurveTo((x0 + x1) / 2, ay + h * .19, x0, ay + h * .13);
      c.closePath(); c.fill();
    }
    c.fillStyle = 'rgba(40,20,5,.28)'; c.fillRect(ax, ay + h * .155, aw, h * .035);
    /* shop window with the day's loaves on shelves */
    var wx = x + w * .07, wy = y + h * .45, ww = w * .56, wh = h * .46;
    c.fillStyle = '#2a1a0c'; rr(c, wx - 6, wy - 6, ww + 12, wh + 12, 8); c.fill();
    var wg = c.createLinearGradient(0, wy, 0, wy + wh);
    wg.addColorStop(0, rgb(mixC([70, 52, 44], [255, 206, 128], lit)));
    wg.addColorStop(1, rgb(mixC([46, 34, 30], [214, 138, 66], lit)));
    c.fillStyle = wg; c.fillRect(wx, wy, ww, wh);
    c.save(); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip();
    var loaves = opts.loaves == null ? 9 : opts.loaves, n = 0;
    for (var row = 0; row < 3; row++) {
      var shelfY = wy + wh * (.34 + row * .31);
      c.fillStyle = 'rgba(60,36,14,.85)'; c.fillRect(wx + 8, shelfY, ww - 16, 5);
      for (var k = 0; k < 4; k++) {
        if (n++ >= loaves) break;
        var lx = wx + ww * (.14 + k * .24), lw = ww * .185;
        drawLoaf(c, { cx: lx, base: shelfY, w: lw, h: wh * .20, plain: true,
          palette: crustPalette(['country', 'rye', 'honey', 'walnut'][(row + k) % 4], 'golden'),
          score: 'slash', open: .9 });
      }
    }
    c.fillStyle = 'rgba(255,250,235,.20)';
    c.beginPath(); c.moveTo(wx + ww * .12, wy + wh); c.lineTo(wx + ww * .42, wy);
    c.lineTo(wx + ww * .58, wy); c.lineTo(wx + ww * .28, wy + wh); c.closePath(); c.fill();
    c.restore();
    c.fillStyle = '#2a1a0c';
    c.fillRect(wx + ww / 2 - 3, wy, 6, wh);
    /* door — swings open when opts.door goes 0 -> 1 */
    var dx = x + w * .72, dy = y + h * .42, dw = w * .19, dh = h * .58, open = opts.door || 0;
    c.fillStyle = '#1d1107'; rr(c, dx - 5, dy - 5, dw + 10, dh + 5, 8); c.fill();
    c.fillStyle = rgb(mixC([40, 26, 18], [255, 196, 116], Math.max(lit * .55, open)));
    c.fillRect(dx, dy, dw, dh);
    c.fillStyle = '#4a2c14';
    var dw2 = dw * (1 - open * .78);
    c.fillRect(dx, dy, dw2, dh);
    c.fillStyle = rgb(mixC([60, 46, 40], [255, 214, 146], lit));
    if (dw2 > 14) c.fillRect(dx + dw2 * .16, dy + dh * .09, dw2 * .68, dh * .38);
    ellipse(c, dx + dw2 - 9, dy + dh * .56, 4.5, 4.5, '#e8c979');
    /* hanging lamp */
    var lampX = x + w * .665, lampY = y + h * .40 + Math.sin(t * 1.2) * 2;
    c.strokeStyle = 'rgba(30,18,8,.8)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(lampX, y + h * .26); c.lineTo(lampX, lampY - 12 * u); c.stroke();
    var lg = c.createRadialGradient(lampX, lampY, 2, lampX, lampY, 60 * u);
    lg.addColorStop(0, 'rgba(255,214,140,' + (.35 + lit * .55) + ')'); lg.addColorStop(1, 'rgba(255,214,140,0)');
    c.fillStyle = lg; c.fillRect(lampX - 60 * u, lampY - 60 * u, 120 * u, 120 * u);
    ellipse(c, lampX, lampY, 9 * u, 11 * u, '#ffdf9e');
    c.fillStyle = '#2a1a0c';
    c.beginPath(); c.moveTo(lampX - 15 * u, lampY - 6 * u); c.lineTo(lampX + 15 * u, lampY - 6 * u);
    c.lineTo(lampX + 6 * u, lampY - 17 * u); c.lineTo(lampX - 6 * u, lampY - 17 * u); c.closePath(); c.fill();
  }
  function drawHero(p, t) {
    if (!fit(heroS)) return;
    var c = heroS.ctx, w = heroS.w, h = heroS.h, small = w < 720;
    var sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, rgb(mixC([248, 220, 162], [62, 62, 112], p)));
    sky.addColorStop(.52, rgb(mixC([246, 188, 108], [138, 82, 112], p)));
    sky.addColorStop(1, rgb(mixC([233, 150, 80], [222, 116, 72], p)));
    c.fillStyle = sky; c.fillRect(0, 0, w, h);
    /* stars arrive with the dusk */
    if (p > .35) for (var i = 0; i < 60; i++) {
      ellipse(c, rnd(i * 3) * w, rnd(i * 7) * h * .5, 1.4, 1.4,
        'rgba(255,246,220,' + (p - .35) * (0.4 + rnd(i) * .9) + ')');
    }
    /* sun, lowered and deepened by scroll */
    var sunX = w * lerp(small ? .78 : .74, .84, p), sunY = h * lerp(.27, .70, p);
    var sunR = Math.max(34, Math.min(w, h) * .085);
    var glow = c.createRadialGradient(sunX, sunY, 4, sunX, sunY, sunR * 5);
    glow.addColorStop(0, 'rgba(255,220,145,.95)'); glow.addColorStop(.35, 'rgba(255,178,95,.42)');
    glow.addColorStop(1, 'rgba(255,178,95,0)');
    c.fillStyle = glow; c.fillRect(sunX - sunR * 5, sunY - sunR * 5, sunR * 10, sunR * 10);
    ellipse(c, sunX, sunY, sunR, sunR, rgb(mixC([255, 232, 168], [255, 126, 62], p)));
    /* clouds drift at two speeds */
    function cloud(cx, cy, s, a) {
      c.fillStyle = 'rgba(255,240,214,' + a + ')';
      [[0, 0, 62, 17], [-42, 6, 40, 13], [44, 7, 44, 13], [4, -11, 38, 14]].forEach(function (q) {
        c.beginPath(); c.ellipse(cx + q[0] * s, cy + q[1] * s, q[2] * s, q[3] * s, 0, 0, Math.PI * 2); c.fill();
      });
    }
    cloud(w * .18 + p * w * .10 + Math.sin(t * .07) * 12, h * .15, 1, .55 - p * .3);
    cloud(w * .58 - p * w * .07, h * .10, .72, .45 - p * .25);
    cloud(w * .90 + p * w * .05, h * .22, .85, .5 - p * .3);
    /* birds cross as you scroll */
    c.strokeStyle = 'rgba(70,44,40,' + (.25 + p * .55) + ')'; c.lineWidth = 2.2; c.lineCap = 'round';
    for (var b = 0; b < 5; b++) {
      var bx = w * (1.05 - p * 1.15) + b * 46, by = h * .16 + (b % 3) * 20 + Math.sin(t * 2 + b) * 4;
      var flap = Math.sin(t * 6 + b * 1.7) * 5;
      c.beginPath(); c.moveTo(bx - 11, by + flap);
      c.quadraticCurveTo(bx - 4, by - 5, bx, by);
      c.quadraticCurveTo(bx + 4, by - 5, bx + 11, by + flap); c.stroke();
    }
    /* Minneapolis rooftops, two parallax layers */
    function rooftops(base, colour, shift, seed, tall) {
      c.fillStyle = colour;
      var x = -60 - shift;
      for (var j = 0; x < w + 80; j++) {
        var bw = 70 + rnd(seed + j) * 90, bh = tall * (0.45 + rnd(seed + j * 3) * .8);
        c.fillRect(x, base - bh, bw, bh + 4);
        if (rnd(seed + j * 5) > .55) {
          c.beginPath(); c.moveTo(x - 4, base - bh); c.lineTo(x + bw / 2, base - bh - 26);
          c.lineTo(x + bw + 4, base - bh); c.closePath(); c.fill();
        }
        x += bw + 6;
      }
    }
    var horizon = h * (small ? .80 : .86);
    rooftops(horizon, rgb(mixC([196, 138, 92], [84, 66, 96], p), .8), p * 30, 5, h * .13);
    rooftops(horizon + 6, rgb(mixC([150, 100, 66], [58, 46, 76], p)), p * 64, 23, h * .09);
    /* the bakery */
    var bw2 = small ? w * .92 : Math.min(w * .46, 660);
    var bh2 = bw2 * .62;
    var bx2 = small ? w * .04 : w - bw2 - w * .035 + p * 26;
    var by2 = h - bh2 + 6 + p * 18;
    /* street */
    c.fillStyle = rgb(mixC([128, 86, 56], [44, 36, 58], p));
    c.fillRect(0, h - Math.max(16, h * .035), w, h * .06);
    drawBakery(c, bx2, by2, bw2, bh2, p, t, { lit: .55 + p * .45, loaves: 11 });
    /* crates and a bench out front */
    if (!small) {
      c.fillStyle = rgb(mixC([110, 76, 42], [48, 38, 54], p));
      c.fillRect(bx2 - 74, h - 52, 58, 40); c.fillRect(bx2 - 66, h - 88, 50, 36);
      c.strokeStyle = 'rgba(40,22,8,.5)'; c.lineWidth = 2;
      c.strokeRect(bx2 - 74, h - 52, 58, 40); c.strokeRect(bx2 - 66, h - 88, 50, 36);
      drawLoaf(c, { cx: bx2 - 41, base: h - 88, w: 52, h: 26, plain: true,
        palette: crustPalette('country', 'golden'), score: 'slash' });
    }
    /* wheat in the near foreground, moving fastest */
    var wc = rgb(mixC([146, 104, 46], [40, 32, 54], p), .9);
    for (var s3 = 0; s3 < 7; s3++) {
      wheatStalk(c, 14 + s3 * 26 - p * 46, h + 6, 120 + rnd(s3) * 80,
        Math.sin(t * .8 + s3) * 7 + (s3 - 3) * 4, wc, 2.6);
    }
    if (!small) for (var s4 = 0; s4 < 4; s4++) {
      wheatStalk(c, w - 10 - s4 * 22 + p * 30, h + 6, 90 + rnd(s4 + 9) * 60,
        Math.sin(t * .8 + s4 + 3) * 6, wc, 2.4);
    }
  }

  /* =====================================================================
     2 · The pinned loaf story. p is scroll progress through 430vh;
     every prop, colour and centimetre of dough is a function of p.
     ===================================================================== */
  var storyS = stage('story-canvas'), storyEl = $('#story');
  var chapters = $$('.chapter'), railItems = $$('.story-rail li'), railFill = $('#rail-fill');
  var storyHour = $('#story-hour'), storyTemp = $('#story-temp');
  var STORY_NOTES = ['stone-milled in Minnesota', 'starter, water, salt', 'cold proof, all night', '480°F · wood fire', 'on the board'];

  function drawStory(p, t) {
    if (!fit(storyS)) return;
    var c = storyS.ctx, w = storyS.w, h = storyS.h;
    var u = Math.min(w / 880, h / 640);            /* design units */
    var cx = w / 2, tableY = h * .815;

    /* room light: mill cream -> cool proofing dawn -> oven dark -> gold */
    var room = trackC(p, [[0, [243, 222, 184]], [.24, [238, 209, 168]], [.48, [196, 182, 178]],
      [.66, [74, 44, 34]], [.78, [46, 26, 18]], [.92, [238, 196, 138]], [1, [246, 210, 152]]]);
    c.fillStyle = rgb(room); c.fillRect(0, 0, w, h);
    /* arched window behind, with the sun travelling across it */
    var aw = Math.min(w * .66, 560 * u + 120), ah = h * .86, ax = cx - aw / 2, ay = h * .05;
    var ovenIn = envelope(p, .56, .66, .80, .90);
    c.save();
    c.beginPath();
    c.moveTo(ax, ay + ah); c.lineTo(ax, ay + aw / 2);
    c.arc(cx, ay + aw / 2, aw / 2, Math.PI, 0);
    c.lineTo(ax + aw, ay + ah); c.closePath();
    var winG = c.createLinearGradient(0, ay, 0, ay + ah);
    var winTop = trackC(p, [[0, [250, 228, 178]], [.48, [150, 148, 180]], [.72, [58, 34, 26]], [1, [252, 222, 160]]]);
    var winBot = trackC(p, [[0, [238, 192, 128]], [.48, [196, 176, 170]], [.72, [40, 22, 16]], [1, [240, 184, 112]]]);
    winG.addColorStop(0, rgb(winTop)); winG.addColorStop(1, rgb(winBot));
    c.fillStyle = winG; c.fill(); c.clip();
    var sunA = lerp(Math.PI * .92, Math.PI * .10, p);
    var sunX = cx + Math.cos(sunA) * aw * .36, sunY = ay + ah * .62 - Math.sin(sunA) * ah * .46;
    var sg = c.createRadialGradient(sunX, sunY, 2, sunX, sunY, 150 * u + 40);
    sg.addColorStop(0, 'rgba(255,228,165,' + (.95 - ovenIn * .8) + ')');
    sg.addColorStop(1, 'rgba(255,228,165,0)');
    c.fillStyle = sg; c.fillRect(ax, ay, aw, ah);
    ellipse(c, sunX, sunY, 34 * u + 10, 34 * u + 10, 'rgba(255,236,190,' + (1 - ovenIn) + ')');
    /* rooftops through the glass */
    c.fillStyle = rgb(mixC(room, [60, 40, 34], .45), .55);
    for (var i = 0; i < 7; i++) {
      var bw = aw / 6, bh = ah * (.10 + rnd(i * 3) * .12);
      c.fillRect(ax + i * bw - 6, ay + ah - bh, bw + 4, bh);
    }
    c.restore();
    c.strokeStyle = rgb(mixC(room, [70, 46, 26], .55), .8); c.lineWidth = 5;
    c.beginPath(); c.moveTo(ax, ay + ah); c.lineTo(ax, ay + aw / 2);
    c.arc(cx, ay + aw / 2, aw / 2, Math.PI, 0); c.lineTo(ax + aw, ay + ah); c.stroke();
    c.lineWidth = 3; c.strokeStyle = rgb(mixC(room, [70, 46, 26], .4), .55 * (1 - ovenIn));
    c.beginPath(); c.moveTo(cx, ay + 4); c.lineTo(cx, ay + ah);
    c.moveTo(ax + 6, ay + ah * .52); c.lineTo(ax + aw - 6, ay + ah * .52); c.stroke();

    /* ---- the wood oven rises around the loaf for chapter 4 ---- */
    if (ovenIn > .01) {
      c.save();
      c.globalAlpha = ovenIn;
      var rise = (1 - ovenIn) * 70 * u;
      var ow = Math.min(w * .86, 640 * u + 140), oh = h * .80;
      var ox = cx - ow / 2, oy = tableY - oh + 26 * u + rise;
      /* brick dome */
      var bg = c.createLinearGradient(0, oy, 0, oy + oh);
      bg.addColorStop(0, '#7a4a30'); bg.addColorStop(1, '#4a2a18');
      c.beginPath();
      c.moveTo(ox, oy + oh); c.lineTo(ox, oy + ow * .34);
      c.quadraticCurveTo(ox, oy, cx, oy);
      c.quadraticCurveTo(ox + ow, oy, ox + ow, oy + ow * .34);
      c.lineTo(ox + ow, oy + oh); c.closePath();
      c.fillStyle = bg; c.fill();
      c.save(); c.clip();
      c.strokeStyle = 'rgba(30,16,8,.45)'; c.lineWidth = 2.4;
      for (var row = 0; row < 12; row++) {
        var yy = oy + row * oh / 11;
        c.beginPath(); c.moveTo(ox, yy); c.lineTo(ox + ow, yy); c.stroke();
        for (var bx = 0; bx < 9; bx++) {
          var xx = ox + (bx + (row % 2) * .5) * ow / 8;
          c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy + oh / 11); c.stroke();
        }
      }
      c.restore();
      /* mouth */
      var mw = ow * .66, mh = oh * .62, mx = cx - mw / 2, my = tableY - mh + 20 * u + rise;
      c.beginPath();
      c.moveTo(mx, my + mh); c.lineTo(mx, my + mw * .30);
      c.quadraticCurveTo(mx, my, cx, my);
      c.quadraticCurveTo(mx + mw, my, mx + mw, my + mw * .30);
      c.lineTo(mx + mw, my + mh); c.closePath();
      var fire = c.createRadialGradient(cx, my + mh, 10, cx, my + mh, mw * .72);
      fire.addColorStop(0, '#ffb45e'); fire.addColorStop(.38, '#c65a1e');
      fire.addColorStop(.72, '#4a1e0c'); fire.addColorStop(1, '#200d05');
      c.fillStyle = fire; c.fill();
      c.save(); c.clip();
      /* flames either side of the loaf, taller the deeper into the chapter */
      var heat = .55 + envelope(p, .62, .74, .84, .92) * .65;
      [-1, 1].forEach(function (s) {
        for (var f = 0; f < 7; f++) {
          var fx = cx + s * mw * (.20 + f * .045);
          var fh = mh * (.30 + rnd(f * 7 + s) * .34) * heat * (1 + Math.sin(t * 7 + f * 2.3 + s) * .13);
          var fg = c.createLinearGradient(0, my + mh, 0, my + mh - fh);
          fg.addColorStop(0, 'rgba(255,214,130,.95)'); fg.addColorStop(.5, 'rgba(248,140,50,.9)');
          fg.addColorStop(1, 'rgba(200,70,20,0)');
          c.fillStyle = fg;
          c.beginPath();
          c.moveTo(fx - 17 * u, my + mh);
          c.quadraticCurveTo(fx - 20 * u, my + mh - fh * .55, fx + Math.sin(t * 5 + f) * 9 * u, my + mh - fh);
          c.quadraticCurveTo(fx + 20 * u, my + mh - fh * .5, fx + 17 * u, my + mh);
          c.closePath(); c.fill();
        }
        /* logs */
        c.fillStyle = '#2e180a';
        c.save(); c.translate(cx + s * mw * .32, my + mh - 8 * u); c.rotate(s * .16);
        rr(c, -62 * u, -11 * u, 124 * u, 20 * u, 10 * u); c.fill(); c.restore();
        ellipse(c, cx + s * mw * .32 - s * 58 * u, my + mh - 18 * u, 10 * u, 10 * u, '#ff9a3c');
      });
      /* embers spiralling up */
      for (var e = 0; e < 42; e++) {
        var life = (rnd(e * 3.1) + t * .14 + p * .6) % 1;
        var ex = cx + (rnd(e * 7.7) - .5) * mw * .8 + Math.sin(life * 9 + e) * 16 * u;
        ellipse(c, ex, my + mh - life * mh * .92, (1 - life) * 3.4 + .8, (1 - life) * 3.4 + .8,
          'rgba(255,' + Math.round(lerp(205, 120, life)) + ',80,' + (1 - life) * .95 + ')');
      }
      c.restore();
      /* stone lintel */
      c.fillStyle = '#8a6a4c';
      rr(c, mx - 18 * u, tableY + 8 * u + rise, mw + 36 * u, 20 * u, 6 * u); c.fill();
      c.restore();
    }

    /* counter */
    var cg = c.createLinearGradient(0, tableY, 0, h);
    cg.addColorStop(0, rgb(mixC([150, 104, 60], [40, 24, 16], ovenIn * .8)));
    cg.addColorStop(1, rgb(mixC([104, 70, 38], [26, 15, 10], ovenIn * .8)));
    c.fillStyle = cg; c.fillRect(0, tableY + 14 * u, w, h - tableY);
    c.fillStyle = rgb(mixC([196, 148, 92], [70, 46, 30], ovenIn * .8));
    c.fillRect(0, tableY, w, 15 * u);
    c.strokeStyle = 'rgba(70,44,18,.35)'; c.lineWidth = 1.6;
    for (var g2 = 0; g2 < 5; g2++) {
      c.beginPath(); c.moveTo(0, tableY + 34 * u + g2 * 26 * u);
      c.bezierCurveTo(w * .3, tableY + 28 * u + g2 * 26 * u, w * .7, tableY + 40 * u + g2 * 26 * u, w, tableY + 34 * u + g2 * 26 * u);
      c.stroke();
    }

    /* ---- one continuous piece of dough, start to finish ---- */
    var loafW = track(p, [[0, 310], [.18, 345], [.36, 340], [.52, 400], [.66, 415], [.80, 445], [1, 420]]) * u;
    var loafH = track(p, [[0, 132], [.18, 172], [.36, 196], [.52, 242], [.66, 240], [.80, 256], [1, 242]]) * u;
    /* it breathes while it proofs */
    loafH *= 1 + Math.sin(t * 1.6) * .012 * envelope(p, .40, .50, .60, .68);
    var pointy = 1 - seg(p, .10, .26);
    var dough = {
      dark:  trackC(p, [[0, [216, 192, 154]], [.3, [206, 176, 128]], [.58, [212, 184, 138]], [.74, [164, 104, 48]], [.86, [146, 86, 30]], [1, [146, 86, 30]]]),
      mid:   trackC(p, [[0, [238, 220, 188]], [.3, [230, 204, 160]], [.58, [236, 212, 170]], [.74, [198, 138, 72]], [.86, [192, 122, 46]], [1, [192, 122, 46]]]),
      light: trackC(p, [[0, [252, 242, 220]], [.3, [246, 230, 198]], [.58, [250, 236, 206]], [.74, [228, 178, 108]], [.86, [221, 163, 84]], [1, [221, 163, 84]]]),
      crumb: [246, 228, 190], wf: 1, hf: 1, top: 'flour'
    };
    var finalIn = seg(p, .82, .92);
    var loafX = cx - finalIn * 122 * u;                 /* makes room for slices */
    var baseY = tableY - finalIn * 6 * u;

    /* props behind the dough */
    drawStoryBack(c, p, t, cx, tableY, u, w, h);
    if (finalIn > .01) { c.save(); c.globalAlpha = finalIn; drawBoard(c, cx + 6 * u, tableY + 4 * u, 620 * u, u); c.restore(); }

    drawLoaf(c, {
      cx: loafX, base: baseY, w: loafW, h: loafH, palette: dough, plain: p < .60,
      pointy: pointy, score: p > .58 ? 'slash' : null,
      open: seg(p, .62, .80), topAlpha: seg(p, .66, .82)
    });

    /* proofing bubbles swelling under the skin */
    var bub = envelope(p, .42, .52, .60, .68);
    if (bub > .02) domePoints(22, 211, .8, .3).forEach(function (q, j) {
      var r = (5 + q[2] * 13) * u * bub * (1 + Math.sin(t * 2 + j) * .15);
      ellipse(c, loafX + q[0] * loafW, baseY - q[1] * loafH, r, r * .8, 'rgba(255,248,228,' + .5 * bub + ')');
    });

    /* props in front: bowl, basket, slices, knife */
    drawStoryFront(c, p, t, cx, tableY, u, loafX, baseY, loafW, loafH, dough);

    /* steam once it is bread */
    steam(c, loafX, baseY - loafH - 12 * u, t, u * 1.15, seg(p, .84, .95));
    /* flour dust in the early light */
    var dust = 1 - seg(p, .30, .48);
    if (dust > .02) for (var d = 0; d < 46; d++) {
      var dx = rnd(d * 3.3) * w + Math.sin(t * .5 + d) * 14;
      var dy = (rnd(d * 7.1) * h * .8 + t * 9 * (0.4 + rnd(d))) % (h * .86);
      ellipse(c, dx, dy, 1.6 + rnd(d) * 2.2, 1.6 + rnd(d) * 2.2, 'rgba(255,248,230,' + .55 * dust + ')');
    }
  }

  function drawStoryBack(c, p, t, cx, tableY, u, w, h) {
    /* Ch.1 — the flour sack tips and pours, wheat either side */
    var flour = 1 - seg(p, .15, .25);
    if (flour > .01) {
      c.save(); c.globalAlpha = flour;
      for (var i = 0; i < 5; i++) {
        wheatStalk(c, cx - (300 + i * 26) * u, tableY + 4, (210 + rnd(i) * 90) * u, Math.sin(t * .9 + i) * 8 - 12, 'rgba(170,128,58,.85)', 3);
        wheatStalk(c, cx + (306 + i * 26) * u, tableY + 4, (195 + rnd(i + 6) * 90) * u, Math.sin(t * .9 + i + 2) * 8 + 12, 'rgba(170,128,58,.8)', 3);
      }
      var tip = seg(p, .01, .13);                       /* the pour itself */
      var sx = cx - 238 * u, sy = tableY - 268 * u;
      c.save(); c.translate(sx, sy); c.rotate(lerp(-.12, .82, tip));
      var g = c.createLinearGradient(-80 * u, 0, 80 * u, 0);
      g.addColorStop(0, '#c8ab7c'); g.addColorStop(.5, '#e6d2a8'); g.addColorStop(1, '#b39468');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(-74 * u, 96 * u);
      c.bezierCurveTo(-88 * u, 10 * u, -66 * u, -60 * u, -40 * u, -88 * u);
      c.lineTo(40 * u, -88 * u);
      c.bezierCurveTo(66 * u, -60 * u, 88 * u, 10 * u, 74 * u, 96 * u);
      c.quadraticCurveTo(0, 112 * u, -74 * u, 96 * u); c.closePath(); c.fill();
      c.fillStyle = '#a5835a'; c.fillRect(-46 * u, -104 * u, 92 * u, 24 * u);
      c.strokeStyle = 'rgba(122,92,52,.7)'; c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(-46 * u, -92 * u); c.lineTo(46 * u, -92 * u); c.stroke();
      c.fillStyle = '#fbf2dd'; rr(c, -52 * u, -34 * u, 104 * u, 78 * u, 6 * u); c.fill();
      c.fillStyle = '#8a5a1d'; c.textAlign = 'center';
      c.font = '700 ' + Math.max(10, 21 * u) + 'px Georgia, serif';
      c.fillText('MINNESOTA', 0, -6 * u);
      c.font = '700 ' + Math.max(8, 15 * u) + 'px system-ui, sans-serif';
      c.fillStyle = '#b85c28'; c.fillText('STONE-MILLED', 0, 16 * u);
      wheatStalk(c, 0, 40 * u, 26 * u, 0, '#c8a24a', 2);
      c.restore();
      /* the stream of flour, and the grains in it */
      var pour = envelope(p, .02, .07, .15, .22);
      if (pour > .02) {
        var mx = cx - 128 * u, my = tableY - 300 * u;
        c.save(); c.globalAlpha = pour * flour;
        var pg = c.createLinearGradient(mx, my, cx, tableY);
        pg.addColorStop(0, 'rgba(252,244,224,.95)'); pg.addColorStop(1, 'rgba(246,232,200,.55)');
        c.fillStyle = pg;
        c.beginPath();
        c.moveTo(mx - 9 * u, my);
        c.quadraticCurveTo(cx - 60 * u, tableY - 210 * u, cx - 34 * u, tableY - 118 * u);
        c.lineTo(cx + 30 * u, tableY - 118 * u);
        c.quadraticCurveTo(cx - 30 * u, tableY - 220 * u, mx + 13 * u, my + 6 * u);
        c.closePath(); c.fill();
        for (var q = 0; q < 60; q++) {
          var f = (rnd(q * 3.7) + t * .55 + p * 2) % 1;
          var qx = lerp(mx, cx, f * f) + (rnd(q * 9) - .5) * (10 + f * 70) * u;
          var qy = lerp(my, tableY - 116 * u, f);
          ellipse(c, qx, qy, 1.6 + rnd(q) * 2.4, 1.6 + rnd(q) * 2.4, 'rgba(255,250,236,.95)');
        }
        c.restore();
      }
      c.restore();
    }
    /* Ch.2 — starter jar and water jug take their places */
    var mix = envelope(p, .17, .26, .38, .47);
    if (mix > .01) {
      c.save(); c.globalAlpha = mix;
      var slide = (1 - mix) * 90 * u;
      /* starter jar, bubbling */
      var jx = cx - 292 * u - slide;
      c.fillStyle = 'rgba(232,220,196,.92)'; rr(c, jx - 44 * u, tableY - 132 * u, 88 * u, 132 * u, 14 * u); c.fill();
      c.fillStyle = '#e2c491';
      c.beginPath(); c.moveTo(jx - 44 * u, tableY - 66 * u);
      for (var s = 0; s <= 6; s++) c.lineTo(jx - 44 * u + 88 * u * s / 6, tableY - (66 + Math.sin(t * 2 + s * 2) * 5) * u);
      c.lineTo(jx + 44 * u, tableY); c.lineTo(jx - 44 * u, tableY); c.closePath(); c.fill();
      for (var b = 0; b < 16; b++) {
        ellipse(c, jx + (rnd(b * 3) - .5) * 72 * u, tableY - rnd(b * 7) * 58 * u - 4,
          (2 + rnd(b) * 5) * u, (2 + rnd(b) * 5) * u, 'rgba(255,246,222,.85)');
      }
      c.fillStyle = '#8a5a1d'; rr(c, jx - 48 * u, tableY - 150 * u, 96 * u, 22 * u, 7 * u); c.fill();
      c.fillStyle = '#fbf2dd'; rr(c, jx - 32 * u, tableY - 112 * u, 64 * u, 34 * u, 4 * u); c.fill();
      c.fillStyle = '#8a5a1d'; c.textAlign = 'center';
      c.font = '700 ' + Math.max(8, 14 * u) + 'px system-ui, sans-serif';
      c.fillText('STARTER', jx, tableY - 98 * u);
      c.font = Math.max(7, 11 * u) + 'px system-ui, sans-serif';
      c.fillText('est. 2019', jx, tableY - 84 * u);
      /* jug, tipping a ribbon of water in */
      var tip2 = envelope(p, .22, .30, .34, .42);
      var gx = cx + 262 * u + slide, gy = tableY - 236 * u;
      c.save(); c.translate(gx, gy); c.rotate(-tip2 * .95);
      c.fillStyle = '#7d8a7a';
      c.beginPath();
      c.moveTo(-46 * u, 118 * u);
      c.bezierCurveTo(-62 * u, 40 * u, -40 * u, -6 * u, -24 * u, -34 * u);
      c.lineTo(-30 * u, -62 * u); c.lineTo(26 * u, -62 * u); c.lineTo(20 * u, -34 * u);
      c.bezierCurveTo(44 * u, -2 * u, 60 * u, 44 * u, 44 * u, 118 * u);
      c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,250,235,.35)';
      c.beginPath(); c.ellipse(-24 * u, 34 * u, 9 * u, 52 * u, .12, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#67735f'; c.lineWidth = 9 * u; c.lineCap = 'round';
      c.beginPath(); c.moveTo(24 * u, -40 * u);
      c.bezierCurveTo(78 * u, -30 * u, 80 * u, 40 * u, 46 * u, 62 * u); c.stroke();
      c.restore();
      if (tip2 > .25) {
        c.save(); c.globalAlpha = mix * seg(tip2, .3, .7);
        c.strokeStyle = 'rgba(190,216,224,.92)'; c.lineWidth = 7 * u; c.lineCap = 'round';
        c.beginPath(); c.moveTo(cx + 196 * u, tableY - 292 * u);
        c.quadraticCurveTo(cx + 120 * u, tableY - 286 * u, cx + 78 * u, tableY - 150 * u); c.stroke();
        c.strokeStyle = 'rgba(235,248,250,.9)'; c.lineWidth = 2.6 * u;
        c.beginPath(); c.moveTo(cx + 196 * u, tableY - 292 * u);
        c.quadraticCurveTo(cx + 124 * u, tableY - 282 * u, cx + 84 * u, tableY - 150 * u); c.stroke();
        c.restore();
      }
      c.restore();
    }
    /* Ch.3 — the cold room: shelves of resting baskets, linen folded away */
    var proof = envelope(p, .40, .48, .60, .68);
    if (proof > .01) {
      c.save(); c.globalAlpha = proof;
      [-1, 1].forEach(function (s) {
        var sx = cx + s * 330 * u;
        [0, 1].forEach(function (row) {
          var sy = tableY - (300 - row * 132) * u;
          c.fillStyle = 'rgba(90,66,44,.85)';
          c.fillRect(sx - 96 * u, sy, 192 * u, 8 * u);
          [-52, 48].forEach(function (off, j) {
            var bx = sx + off * u, bw = 88 * u;
            /* a small basket with dough asleep in it */
            domePath(c, bx, sy - 26 * u, bw * .92, 40 * u, 0);
            c.fillStyle = '#e9d6b2'; c.fill();
            c.fillStyle = j ? '#a97f4a' : '#96703e';
            c.beginPath();
            c.moveTo(bx - bw / 2, sy - 34 * u); c.lineTo(bx - bw * .4, sy);
            c.lineTo(bx + bw * .4, sy); c.lineTo(bx + bw / 2, sy - 34 * u);
            c.quadraticCurveTo(bx, sy - 24 * u, bx - bw / 2, sy - 34 * u);
            c.closePath(); c.fill();
            c.strokeStyle = 'rgba(90,62,28,.6)'; c.lineWidth = 2;
            c.beginPath(); c.moveTo(bx - bw * .46, sy - 17 * u);
            c.quadraticCurveTo(bx, sy - 9 * u, bx + bw * .46, sy - 17 * u); c.stroke();
          });
        });
      });
      /* the linen cloth, drawn back and folded on the counter as it rises */
      var lift = seg(p, .44, .60);
      var clx = cx + lerp(238, 306, lift) * u;
      c.fillStyle = '#f2e7d2';
      c.beginPath();
      c.moveTo(clx - 92 * u, tableY + 2 * u);
      c.bezierCurveTo(clx - 96 * u, tableY - 34 * u, clx - 40 * u, tableY - 52 * u, clx, tableY - 46 * u);
      c.bezierCurveTo(clx + 46 * u, tableY - 58 * u, clx + 94 * u, tableY - 34 * u, clx + 90 * u, tableY + 2 * u);
      c.closePath(); c.fill();
      c.strokeStyle = 'rgba(184,92,40,.8)'; c.lineWidth = 4 * u; c.lineCap = 'round';
      c.beginPath(); c.moveTo(clx - 84 * u, tableY - 14 * u);
      c.quadraticCurveTo(clx, tableY - 30 * u, clx + 84 * u, tableY - 16 * u); c.stroke();
      c.strokeStyle = 'rgba(170,140,100,.65)'; c.lineWidth = 2.4 * u;
      c.beginPath(); c.moveTo(clx - 40 * u, tableY - 48 * u);
      c.quadraticCurveTo(clx - 30 * u, tableY - 24 * u, clx - 38 * u, tableY); c.stroke();
      c.beginPath(); c.moveTo(clx + 34 * u, tableY - 52 * u);
      c.quadraticCurveTo(clx + 44 * u, tableY - 26 * u, clx + 36 * u, tableY); c.stroke();
      c.restore();
    }
  }

  function drawStoryFront(c, p, t, cx, tableY, u, loafX, baseY, loafW, loafH, dough) {
    /* mixing bowl + spoon, stirring in time with the scroll */
    var bowl = envelope(p, .15, .24, .38, .47);
    if (bowl > .01) {
      c.save(); c.globalAlpha = bowl;
      var bw = 430 * u, by = tableY + (1 - bowl) * 60 * u;
      var g = c.createLinearGradient(cx - bw / 2, 0, cx + bw / 2, 0);
      g.addColorStop(0, '#5d6a63'); g.addColorStop(.32, '#93a294'); g.addColorStop(1, '#4c584f');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(cx - bw / 2, by - 148 * u);
      c.bezierCurveTo(cx - bw / 2, by - 30 * u, cx - bw * .26, by, cx, by);
      c.bezierCurveTo(cx + bw * .26, by, cx + bw / 2, by - 30 * u, cx + bw / 2, by - 148 * u);
      c.quadraticCurveTo(cx, by - 116 * u, cx - bw / 2, by - 148 * u);
      c.closePath(); c.fill();
      c.fillStyle = '#aebba9';
      c.beginPath(); c.ellipse(cx, by - 148 * u, bw / 2, 17 * u, 0, 0, Math.PI); c.fill();
      c.strokeStyle = 'rgba(251,242,221,.8)'; c.lineWidth = 4 * u;
      c.beginPath(); c.moveTo(cx - bw * .42, by - 74 * u);
      c.quadraticCurveTo(cx, by - 44 * u, cx + bw * .42, by - 74 * u); c.stroke();
      /* spoon: its angle IS the scroll position, so scrubbing stirs */
      var ang = Math.sin(p * 30) * .34;
      c.save(); c.translate(cx + Math.sin(p * 30) * 66 * u, by - 158 * u); c.rotate(ang + .38);
      c.fillStyle = '#a97a42'; rr(c, -8 * u, -252 * u, 16 * u, 268 * u, 8 * u); c.fill();
      c.fillStyle = '#c99a5f';
      c.beginPath(); c.ellipse(0, 30 * u, 30 * u, 44 * u, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = rgb(dough.mid);
      c.beginPath(); c.ellipse(2 * u, 22 * u, 23 * u, 34 * u, .2, 0, Math.PI * 2); c.fill();
      c.restore();
      c.restore();
    }
    /* proofing basket */
    var basket = envelope(p, .39, .48, .59, .67);
    if (basket > .01) {
      c.save(); c.globalAlpha = basket;
      var kw = 470 * u, ky = tableY + (1 - basket) * 70 * u;
      var kg = c.createLinearGradient(0, ky - 150 * u, 0, ky);
      kg.addColorStop(0, '#c79c62'); kg.addColorStop(1, '#8a6536');
      c.fillStyle = kg;
      c.beginPath();
      c.moveTo(cx - kw / 2, ky - 146 * u);
      c.lineTo(cx - kw * .40, ky); c.quadraticCurveTo(cx, ky + 14 * u, cx + kw * .40, ky);
      c.lineTo(cx + kw / 2, ky - 146 * u);
      c.quadraticCurveTo(cx, ky - 112 * u, cx - kw / 2, ky - 146 * u);
      c.closePath(); c.fill();
      c.save(); c.clip();
      c.strokeStyle = 'rgba(90,62,28,.65)'; c.lineWidth = 3.4 * u;
      for (var i = 0; i < 7; i++) {
        c.beginPath(); c.moveTo(cx - kw / 2, ky - 140 * u + i * 22 * u);
        c.quadraticCurveTo(cx, ky - 108 * u + i * 22 * u, cx + kw / 2, ky - 140 * u + i * 22 * u); c.stroke();
      }
      c.strokeStyle = 'rgba(90,62,28,.4)';
      for (var j = -8; j <= 8; j++) {
        c.beginPath(); c.moveTo(cx + j * kw / 16, ky - 152 * u);
        c.lineTo(cx + j * kw / 19, ky + 8 * u); c.stroke();
      }
      c.restore();
      c.strokeStyle = '#7c5426'; c.lineWidth = 9 * u;
      c.beginPath(); c.ellipse(cx, ky - 146 * u, kw / 2, 17 * u, 0, 0, Math.PI); c.stroke();
      /* floured linen peeking over the rim */
      c.fillStyle = '#f6ecd8';
      c.beginPath(); c.ellipse(cx, ky - 148 * u, kw * .46, 13 * u, 0, 0, Math.PI); c.fill();
      c.restore();
    }
    /* the peel that carries it into the fire */
    var peel = envelope(p, .60, .67, .80, .88);
    if (peel > .01) {
      c.save(); c.globalAlpha = peel;
      c.fillStyle = '#9a713f';
      c.beginPath(); c.ellipse(loafX, tableY + 8 * u, loafW * .60, 15 * u, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#7c5426';
      c.save(); c.translate(loafX + loafW * .5, tableY + 12 * u); c.rotate(.10);
      rr(c, 0, -8 * u, 330 * u, 17 * u, 8 * u); c.fill(); c.restore();
      c.restore();
    }
    /* Ch.5 — slices fan out, the knife comes to rest */
    var cut = seg(p, .86, .985);
    if (cut > .01) {
      var pal = crustPalette('country', 'golden');
      for (var s = 0; s < 4; s++) {
        var f = seg(cut, s * .16, s * .16 + .5);
        if (f <= .01) continue;
        c.save(); c.globalAlpha = Math.min(1, f * 1.6);
        drawSlice(c,
          loafX + loafW * .34 + f * (52 + s * 54) * u,
          tableY + 6 * u + s * 5 * u,
          loafH * .68, loafH * .88, pal, lerp(-.5, -.10 + s * .07, f));
        c.restore();
      }
      c.save();
      c.globalAlpha = cut;
      c.translate(cx - 250 * u, tableY + 40 * u); c.rotate(-.06);
      c.fillStyle = '#c9ced2';
      c.beginPath();
      c.moveTo(0, 0); c.lineTo(196 * u, -6 * u);
      c.quadraticCurveTo(238 * u, -2 * u, 240 * u, 8 * u);
      for (var q = 0; q < 16; q++) c.lineTo((240 - q * 15) * u, (q % 2 ? 16 : 10) * u);
      c.closePath(); c.fill();
      c.fillStyle = '#4a2c14'; rr(c, -104 * u, -4 * u, 108 * u, 22 * u, 11 * u); c.fill();
      ellipse(c, -78 * u, 7 * u, 4 * u, 4 * u, '#e8c979');
      ellipse(c, -36 * u, 7 * u, 4 * u, 4 * u, '#e8c979');
      c.restore();
      /* crumbs */
      for (var m = 0; m < 26; m++) {
        ellipse(c, cx + (rnd(m * 3) - .35) * 520 * u, tableY + (18 + rnd(m * 7) * 44) * u,
          (1.6 + rnd(m) * 3.4) * u, (1.2 + rnd(m) * 2.4) * u, 'rgba(160,110,56,' + .8 * cut + ')');
      }
    }
  }

  function storyProgress() {
    var r = storyEl.getBoundingClientRect();
    var total = r.height - window.innerHeight;
    return total > 0 ? clamp(-r.top / total, 0, 1) : 0;
  }
  function updateStory(p) {
    var active = Math.min(4, Math.floor(p * 5));
    var mobile = window.innerWidth <= 700;
    chapters.forEach(function (el, i) {
      var a = i * .2, b = a + .2;
      var alpha = Math.min(i === 0 ? 1 : seg(p, a - .035, a + .035),
                           i === 4 ? 1 : 1 - seg(p, b - .035, b + .035));
      var dir = p < a + .1 ? 1 : -1;
      var shift = (1 - alpha) * 54 * dir;
      el.style.opacity = alpha.toFixed(3);
      el.style.transform = mobile
        ? 'translateY(' + shift + 'px)'
        : 'translateY(calc(-50% + ' + shift + 'px))';
      el.classList.toggle('is-active', i === active);
      if ('inert' in el) el.inert = i !== active;
    });
    railItems.forEach(function (el, i) {
      el.classList.toggle('is-active', i === active);
      el.classList.toggle('is-done', i < active);
    });
    if (mobile) { railFill.style.width = (p * 100) + '%'; railFill.style.height = '3px'; }
    else { railFill.style.height = 'calc(' + (p * 100) + '% - ' + (p * 24) + 'px)'; railFill.style.width = '3px'; }
    var hour = track(p, [[0, 0], [.2, 1], [.4, 5], [.6, 42], [.8, 47], [1, 48]]);
    storyHour.textContent = 'Hour ' + Math.round(hour) + ' of 48';
    storyTemp.textContent = STORY_NOTES[active];
  }

  /* =====================================================================
     3 · The loaf lab — every control redraws the bread and the price
     ===================================================================== */
  var loafS = stage('loaf-canvas');
  var choice = { type: 'country', size: 'whole', crust: 'golden', score: 'slash',
                 extras: {}, qty: 1 };
  var loafPop = 0;                     /* timestamp of the last change */
  var SIZES = { half: { w: .74, h: .96 }, whole: { w: 1, h: 1 }, table: { w: 1.20, h: 1.14 } };

  function drawConfigurator(t, now) {
    if (!fit(loafS)) return;
    var c = loafS.ctx, w = loafS.w, h = loafS.h;
    var u = Math.min(w / 720, h / 580), cx = w / 2, tableY = h * .80;
    /* shopfront arch, late light */
    var g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#f6e2bc'); g.addColorStop(.62, '#eecf9e'); g.addColorStop(1, '#dfb47c');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    var aw = Math.min(w * .78, 520 * u + 110), ax = cx - aw / 2, ay = h * .055;
    c.beginPath();
    c.moveTo(ax, tableY + 8); c.lineTo(ax, ay + aw / 2);
    c.arc(cx, ay + aw / 2, aw / 2, Math.PI, 0);
    c.lineTo(ax + aw, tableY + 8); c.closePath();
    var ag = c.createLinearGradient(0, ay, 0, tableY);
    ag.addColorStop(0, '#fbecc6'); ag.addColorStop(1, '#f0c98c');
    c.fillStyle = ag; c.fill();
    c.strokeStyle = 'rgba(160,110,52,.55)'; c.lineWidth = 4; c.stroke();
    /* sun disc low in the arch */
    var sg = c.createRadialGradient(cx, tableY - 190 * u, 4, cx, tableY - 190 * u, 260 * u);
    sg.addColorStop(0, 'rgba(255,224,158,.95)'); sg.addColorStop(1, 'rgba(255,224,158,0)');
    c.fillStyle = sg; c.fillRect(0, 0, w, tableY + 10);
    ellipse(c, cx, tableY - 196 * u, 118 * u, 118 * u, 'rgba(248,205,128,.75)');
    /* shelves of jars and wheat, either side */
    [-1, 1].forEach(function (s) {
      var sx = cx + s * (aw / 2 + 44 * u);
      if (sx < 30 || sx > w - 30) return;
      for (var row = 0; row < 2; row++) {
        var sy = h * (.34 + row * .24);
        c.fillStyle = '#9a713f'; c.fillRect(sx - 52 * u, sy, 104 * u, 7 * u);
        for (var j = -1; j <= 1; j++) {
          var jx = sx + j * 34 * u, jh = (44 + rnd(row * 7 + j + s) * 22) * u;
          c.fillStyle = ['#d9a84e', '#b85c28', '#7d8a5a'][(row + j + 4) % 3];
          rr(c, jx - 13 * u, sy - jh, 26 * u, jh, 6 * u); c.fill();
          c.fillStyle = '#5d3d1c'; c.fillRect(jx - 14 * u, sy - jh - 8 * u, 28 * u, 9 * u);
        }
      }
      wheatStalk(c, sx - 16 * u, tableY + 6, 150 * u, Math.sin(t * .8 + s) * 6, 'rgba(170,128,58,.8)', 2.6);
      wheatStalk(c, sx + 18 * u, tableY + 6, 118 * u, Math.sin(t * .8 + s + 2) * 6, 'rgba(170,128,58,.65)', 2.4);
    });
    /* counter */
    var cg = c.createLinearGradient(0, tableY, 0, h);
    cg.addColorStop(0, '#a97a46'); cg.addColorStop(1, '#6e4a22');
    c.fillStyle = cg; c.fillRect(0, tableY + 12 * u, w, h - tableY);
    c.fillStyle = '#c99a5f'; c.fillRect(0, tableY, w, 13 * u);
    c.strokeStyle = 'rgba(70,44,18,.35)'; c.lineWidth = 1.6;
    for (var q = 0; q < 4; q++) {
      c.beginPath(); c.moveTo(0, tableY + (34 + q * 28) * u);
      c.bezierCurveTo(w * .3, tableY + (26 + q * 28) * u, w * .7, tableY + (42 + q * 28) * u, w, tableY + (34 + q * 28) * u);
      c.stroke();
    }

    /* the loaf, with a small spring whenever something changes */
    var since = reduced ? 1 : clamp((now - loafPop) / 620, 0, 1);
    var spring = 1 + Math.sin(since * Math.PI * 2.2) * .045 * (1 - since);
    var size = SIZES[choice.size];
    var sliced = !!choice.extras.sliced;
    var lw = 430 * u * size.w * (sliced ? .88 : 1), lh = 252 * u * size.h * (sliced ? .94 : 1);
    var lx = cx - (sliced ? 104 * u : 0);
    drawBoard(c, cx, tableY + 6 * u, Math.min(w * .9, 640 * u), u);

    /* quantity: the rest of the order waits behind it */
    var behind = [[-222, -4, .58], [226, -6, .58], [-168, -64, .48], [172, -68, .48], [0, -98, .42]];
    for (var n = choice.qty - 2; n >= 0; n--) {
      var b = behind[n];
      c.save(); c.globalAlpha = .96;
      drawLoaf(c, { cx: cx + b[0] * u, base: tableY + b[1] * u, w: lw * b[2] / size.w * size.w,
        h: lh * b[2], type: choice.type, crust: choice.crust, score: choice.score,
        seeds: choice.extras.seeds, glaze: choice.extras.glaze });
      c.restore();
    }
    c.save();
    c.translate(lx, tableY); c.scale(2 - spring, spring); c.translate(-lx, -tableY);
    var drawn = drawLoaf(c, { cx: lx, base: tableY + 2 * u, w: lw, h: lh, type: choice.type,
      crust: choice.crust, score: choice.score, seeds: choice.extras.seeds,
      glaze: choice.extras.glaze });
    /* a half loaf shows its crumb */
    if (choice.size === 'half' && !sliced) {
      c.save();
      c.beginPath(); c.ellipse(lx + drawn.w * .40, tableY - drawn.h * .46, drawn.w * .15, drawn.h * .47, 0, 0, Math.PI * 2);
      c.fillStyle = rgb(drawn.pal.dark); c.fill(); c.clip();
      c.beginPath(); c.ellipse(lx + drawn.w * .40, tableY - drawn.h * .46, drawn.w * .125, drawn.h * .42, 0, 0, Math.PI * 2);
      c.fillStyle = rgb(drawn.pal.crumb); c.fill();
      for (var m = 0; m < 30; m++) {
        ellipse(c, lx + drawn.w * .40 + (rnd(m * 3) - .5) * drawn.w * .2,
          tableY - rnd(m * 7) * drawn.h * .86, (2 + rnd(m) * 7) * u, (2 + rnd(m) * 6) * u,
          'rgba(198,164,112,.6)');
      }
      c.restore();
    }
    /* gift wrap: paper, twine and a hand-written tag */
    if (choice.extras.wrap) {
      var wy = tableY - drawn.h * .40;
      c.save();
      domePath(c, lx, tableY + 4 * u, drawn.w * 1.04, drawn.h * 1.02, 0); c.clip();
      c.fillStyle = '#e8d7b4'; c.fillRect(lx - drawn.w * .56, wy, drawn.w * 1.12, drawn.h * .5);
      c.fillStyle = 'rgba(160,124,74,.35)';
      for (var f = 0; f < 9; f++) c.fillRect(lx - drawn.w * .5 + f * drawn.w * .125, wy, 3 * u, drawn.h * .5);
      c.fillStyle = '#f6ecd2';
      c.beginPath(); c.moveTo(lx - drawn.w * .56, wy);
      for (var k = 0; k <= 10; k++) c.lineTo(lx - drawn.w * .56 + drawn.w * 1.12 * k / 10, wy + (k % 2 ? -9 : 3) * u);
      c.lineTo(lx + drawn.w * .56, wy + 14 * u); c.lineTo(lx - drawn.w * .56, wy + 14 * u);
      c.closePath(); c.fill();
      c.restore();
      c.strokeStyle = '#8a6536'; c.lineWidth = 4.4 * u; c.lineCap = 'round';
      [-14, 0, 14].forEach(function (off) {
        c.beginPath();
        c.moveTo(lx + off * u, tableY + 6 * u);
        c.quadraticCurveTo(lx + off * 1.6 * u, tableY - drawn.h * .6, lx + off * .4 * u, tableY - drawn.h * 1.0);
        c.stroke();
      });
      c.beginPath(); c.moveTo(lx - drawn.w * .5, tableY - drawn.h * .20);
      c.quadraticCurveTo(lx, tableY - drawn.h * .13, lx + drawn.w * .5, tableY - drawn.h * .20); c.stroke();
      /* bow + tag */
      c.lineWidth = 4 * u;
      [-1, 1].forEach(function (s) {
        c.beginPath(); c.ellipse(lx + s * 26 * u, tableY - drawn.h * 1.04, 28 * u, 13 * u, s * .5, 0, Math.PI * 2); c.stroke();
      });
      c.save();
      c.translate(lx + 74 * u, tableY - drawn.h * .88); c.rotate(.22 + Math.sin(t * 1.6) * .04);
      c.strokeStyle = '#8a6536'; c.lineWidth = 2.4 * u;
      c.beginPath(); c.moveTo(-64 * u, -34 * u); c.quadraticCurveTo(-26 * u, -6 * u, -6 * u, 2 * u); c.stroke();
      c.fillStyle = '#fbf2dd'; rr(c, -8 * u, -6 * u, 96 * u, 56 * u, 7 * u); c.fill();
      c.strokeStyle = 'rgba(160,124,74,.7)'; c.lineWidth = 1.6; rr(c, -8 * u, -6 * u, 96 * u, 56 * u, 7 * u); c.stroke();
      ellipse(c, 6 * u, 8 * u, 5 * u, 5 * u, '#dfc79a');
      c.fillStyle = '#8a5a1d'; c.textAlign = 'center';
      c.font = 'italic 700 ' + Math.max(10, 19 * u) + 'px Georgia, serif';
      c.fillText('for you', 44 * u, 22 * u);
      c.font = Math.max(7, 11 * u) + 'px system-ui, sans-serif';
      c.fillStyle = '#b85c28'; c.fillText('GOLDEN HOUR', 44 * u, 41 * u);
      c.restore();
    }
    c.restore();

    if (sliced) {
      var pal = crustPalette(choice.type, choice.crust);
      for (var s2 = 0; s2 < 4; s2++) {
        drawSlice(c, lx + lw * .34 + (48 + s2 * 52) * u, tableY + (8 + s2 * 6) * u,
          lh * .68, lh * .88, pal, -.12 + s2 * .08);
      }
    }
    steam(c, lx, tableY - lh - 16 * u, t, u * 1.1, .9);
    /* scattered flour and seeds on the counter */
    for (var d = 0; d < 34; d++) {
      ellipse(c, cx + (rnd(d * 3.1) - .5) * w * .82, tableY + (16 + rnd(d * 7) * 58) * u,
        (1.4 + rnd(d) * 3) * u, (1 + rnd(d) * 2) * u,
        d % 3 ? 'rgba(250,238,212,.75)' : 'rgba(120,82,38,.8)');
    }
  }

  /* configurator controls */
  var priceEl = $('#price-live'), tagEl = $('#stage-tag'),
      summaryEl = $('#summary-line'), reserveEl = $('#reserve-link'),
      dayEl = $('#pickup-day'), qtyOut = $('#qty-out');
  function pressed(group) { return $('.pills[data-group="' + group + '"] button[aria-pressed="true"]'); }
  function money(n) { return '$' + n.toFixed(2); }
  function updateOrder(announce) {
    var type = pressed('type'), size = pressed('size'),
        crust = pressed('crust'), score = pressed('score');
    var extras = $$('.pills[data-group="extras"] button[aria-pressed="true"]');
    var unit = [type, size].concat(extras).reduce(function (sum, b) {
      return sum + parseFloat(b.dataset.price || 0);
    }, 0);
    var total = unit * choice.qty;
    var label = function (b) { return b ? b.dataset.label : ''; };
    var extraNames = extras.map(label);
    priceEl.textContent = money(total);
    if (announce && !reduced) {
      priceEl.classList.remove('pop'); void priceEl.offsetWidth; priceEl.classList.add('pop');
    }
    tagEl.textContent = label(type) + ' · ' + label(size).toLowerCase() +
      (choice.qty > 1 ? ' × ' + choice.qty : '');
    summaryEl.textContent =
      (choice.qty > 1 ? choice.qty + ' × ' : '') + label(type) + ', ' +
      label(size).toLowerCase() + ', ' + label(crust).toLowerCase() + ', ' +
      label(score).toLowerCase() +
      (extraNames.length ? ', ' + extraNames.join(', ').toLowerCase() : '') +
      ' — for ' + dayEl.value + ', ' + money(total) + ' at the counter.';
    var body = 'Hello Golden Hour Bakery,\n\nI would like to reserve:\n' +
      'Loaf: ' + label(type) + '\nSize: ' + label(size) +
      '\nCrust: ' + label(crust) + '\nScoring: ' + label(score) +
      '\nFinishing touches: ' + (extraNames.join(', ') || 'None') +
      '\nQuantity: ' + choice.qty + '\nPickup day: ' + dayEl.value +
      '\nTotal: ' + money(total) + '\n\nMy name is:\nThank you!';
    reserveEl.href = 'mailto:hello@goldenhourbakery.example?subject=' +
      encodeURIComponent('Loaf reservation — ' + label(type) + ', ' + dayEl.value) +
      '&body=' + encodeURIComponent(body);
    $('#qty-minus').disabled = choice.qty <= 1;
    $('#qty-plus').disabled = choice.qty >= 6;
    qtyOut.textContent = choice.qty;
  }
  $$('.pills').forEach(function (group) {
    var name = group.dataset.group;
    group.addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      if (name === 'extras') {
        var on = btn.getAttribute('aria-pressed') !== 'true';
        btn.setAttribute('aria-pressed', on);
        choice.extras[btn.dataset.value] = on;
      } else {
        $$('button', group).forEach(function (b) { b.setAttribute('aria-pressed', b === btn); });
        choice[name] = btn.dataset.value;
      }
      loafPop = performance.now();
      updateOrder(true);
      if (reduced) drawConfigurator(0, performance.now());
    });
  });
  $('#qty-minus').addEventListener('click', function () {
    choice.qty = Math.max(1, choice.qty - 1); loafPop = performance.now(); updateOrder(true);
    if (reduced) drawConfigurator(0, performance.now());
  });
  $('#qty-plus').addEventListener('click', function () {
    choice.qty = Math.min(6, choice.qty + 1); loafPop = performance.now(); updateOrder(true);
    if (reduced) drawConfigurator(0, performance.now());
  });
  dayEl.addEventListener('change', function () { updateOrder(false); });
  $('#config-form').addEventListener('submit', function (e) { e.preventDefault(); });
  updateOrder(false);

  /* =====================================================================
     5 · A day here — the sun, the queue and the shelf follow the list
     ===================================================================== */
  var dayS = stage('day-canvas'), dayItems = $$('#day-list li');
  var dayTime = $('#day-time'), dayNote = $('#day-note');
  var DAY_NOTES = ['the oven is lit', 'scored and loaded', 'doors open', 'the last loaf', 'tomorrow begins'];
  function drawDay(p, t) {
    if (!fit(dayS)) return;
    var c = dayS.ctx, w = dayS.w, h = dayS.h;
    var sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, rgb(trackC(p, [[0, [26, 28, 58]], [.22, [86, 70, 110]], [.42, [246, 196, 128]], [.7, [168, 196, 210]], [1, [196, 206, 198]]])));
    sky.addColorStop(1, rgb(trackC(p, [[0, [58, 44, 62]], [.22, [216, 130, 84]], [.42, [250, 216, 158]], [.7, [240, 222, 184]], [1, [244, 214, 170]]])));
    c.fillStyle = sky; c.fillRect(0, 0, w, h);
    var night = 1 - seg(p, .10, .34);
    if (night > .02) {
      for (var i = 0; i < 70; i++) {
        ellipse(c, rnd(i * 3) * w, rnd(i * 7) * h * .55, 1.5, 1.5,
          'rgba(255,246,220,' + night * (0.35 + rnd(i) * .65) + ')');
      }
      var mx = w * lerp(.82, .55, p * 3), my = h * (.14 + p * .5);
      c.save(); c.globalAlpha = night;
      ellipse(c, mx, my, 26, 26, '#f4ecd4');
      ellipse(c, mx + 12, my - 6, 22, 22, rgb(trackC(p, [[0, [30, 32, 64]], [.3, [96, 78, 112]], [1, [96, 78, 112]]])));
      c.restore();
    }
    /* the sun's arc across the whole day */
    var sunX = w * lerp(.06, .90, seg(p, .08, 1));
    var sunY = h * .78 - Math.sin(seg(p, .08, 1) * Math.PI * .92) * h * .64;
    var sunUp = seg(p, .10, .26);
    if (sunUp > .02) {
      var sg = c.createRadialGradient(sunX, sunY, 2, sunX, sunY, 170);
      sg.addColorStop(0, 'rgba(255,226,160,' + .95 * sunUp + ')'); sg.addColorStop(1, 'rgba(255,226,160,0)');
      c.fillStyle = sg; c.fillRect(sunX - 170, sunY - 170, 340, 340);
      ellipse(c, sunX, sunY, 34, 34, 'rgba(255,236,190,' + sunUp + ')');
    }
    /* clock in the corner, hands scrubbed with everything else */
    var minutes = track(p, [[0, 240], [.25, 360], [.5, 480], [.75, 690], [1, 840]]);
    var clx = w - 62, cly = 62, cr = 40;
    c.save();
    ellipse(c, clx, cly, cr + 5, cr + 5, 'rgba(29,17,7,.55)');
    ellipse(c, clx, cly, cr, cr, '#fbf2dd');
    c.strokeStyle = '#8a6536'; c.lineWidth = 2.4; c.lineCap = 'round';
    for (var k = 0; k < 12; k++) {
      var a = k * Math.PI / 6;
      c.beginPath();
      c.moveTo(clx + Math.sin(a) * (cr - 8), cly - Math.cos(a) * (cr - 8));
      c.lineTo(clx + Math.sin(a) * (cr - 3), cly - Math.cos(a) * (cr - 3)); c.stroke();
    }
    var ha = (minutes % 720) / 720 * Math.PI * 2, ma = (minutes % 60) / 60 * Math.PI * 2;
    c.strokeStyle = '#2a1808'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(clx, cly); c.lineTo(clx + Math.sin(ha) * 20, cly - Math.cos(ha) * 20); c.stroke();
    c.strokeStyle = '#b85c28'; c.lineWidth = 3.4;
    c.beginPath(); c.moveTo(clx, cly); c.lineTo(clx + Math.sin(ma) * 30, cly - Math.cos(ma) * 30); c.stroke();
    ellipse(c, clx, cly, 4, 4, '#2a1808');
    c.restore();

    /* street and neighbours */
    var ground = h * .90;
    c.fillStyle = rgb(mixC([40, 34, 52], [150, 116, 82], seg(p, .12, .5)));
    c.fillRect(0, ground, w, h - ground);
    c.fillStyle = rgb(mixC([52, 44, 66], [186, 150, 108], seg(p, .12, .5)), .9);
    c.fillRect(0, ground - 6, w, 7);
    [-.04, .86].forEach(function (f, j) {
      var nx = w * f, nw = w * .20, nh = h * (j ? .46 : .54);
      c.fillStyle = rgb(mixC([38, 34, 58], [168, 132, 98], seg(p, .12, .5)));
      c.fillRect(nx, ground - nh, nw, nh);
      for (var r = 0; r < 4; r++) for (var col = 0; col < 3; col++) {
        var lit = rnd(j * 31 + r * 7 + col) > lerp(.72, .25, p);
        c.fillStyle = lit ? 'rgba(255,206,128,.92)' : 'rgba(30,28,44,.55)';
        c.fillRect(nx + nw * (.14 + col * .3), ground - nh + 18 + r * nh * .23, nw * .16, nh * .13);
      }
    });
    /* the bakery: dark, then glowing, then open, then sold out */
    var bw = Math.min(w * .74, 560), bh = bw * .66;
    var bx = w / 2 - bw / 2, by = ground - bh;
    var loaves = Math.round(track(p, [[0, 0], [.22, 3], [.38, 12], [.55, 11], [.72, 4], [.84, 0], [1, 2]]));
    drawBakery(c, bx, by, bw, bh, 1 - seg(p, .1, .55), t, {
      lit: .25 + seg(p, .02, .2) * .75 - seg(p, .86, 1) * .3,
      loaves: loaves,
      door: envelope(p, .40, .50, .86, .96),
      wall: mixC([66, 52, 62], [140, 92, 56], seg(p, .12, .5)),
      roof: mixC([40, 34, 54], [84, 52, 32], seg(p, .12, .5))
    });
    /* the queue forms for opening and melts away by noon */
    var queue = envelope(p, .34, .48, .66, .80);
    if (queue > .02) {
      var coats = ['#b85c28', '#4d6357', '#31435e', '#8a3b3b', '#c8a24a', '#5d4a6e'];
      for (var n = 0; n < 6; n++) {
        var f2 = seg(queue, n * .1, n * .1 + .45);
        if (f2 <= .02) continue;
        var px = bx + bw * .80 + n * 34 + (1 - f2) * 70;
        var py = ground + 4, ph = 74 + rnd(n) * 14;
        var bob = Math.sin(t * 2.2 + n * 1.8) * 1.6;
        c.save(); c.globalAlpha = f2;
        ellipse(c, px, py + 3, 15, 4, 'rgba(40,24,10,.3)');
        c.fillStyle = coats[n];
        c.beginPath();
        c.moveTo(px - 13, py); c.quadraticCurveTo(px - 15, py - ph * .62, px, py - ph * .72 + bob);
        c.quadraticCurveTo(px + 15, py - ph * .62, px + 13, py); c.closePath(); c.fill();
        ellipse(c, px, py - ph * .82 + bob, 9.5, 10.5, '#e8c39a');
        c.fillStyle = coats[(n + 3) % 6];
        c.beginPath(); c.ellipse(px, py - ph * .88 + bob, 10.5, 7, 0, Math.PI, 0); c.fill();
        if (n % 2 === 0) {   /* a paper bag of bread */
          c.fillStyle = '#e8d7b4'; c.fillRect(px + 10, py - ph * .46 + bob, 15, 20);
          drawLoaf(c, { cx: px + 17, base: py - ph * .46 + bob, w: 22, h: 12, plain: true,
            palette: crustPalette('country', 'golden') });
        }
        c.restore();
      }
    }
    return minutes;
  }
  function dayProgress() {
    if (!dayItems.length) return 0;
    var mid = window.innerHeight * .52;
    var centres = dayItems.map(function (el) {
      var r = el.getBoundingClientRect(); return r.top + r.height / 2;
    });
    var p = clamp((mid - centres[0]) / (centres[centres.length - 1] - centres[0]), 0, 1);
    var active = 0, best = 1e9;
    centres.forEach(function (y, i) {
      if (Math.abs(y - mid) < best) { best = Math.abs(y - mid); active = i; }
    });
    dayItems.forEach(function (el, i) { el.classList.toggle('is-active', i === active); });
    dayNote.textContent = DAY_NOTES[active];
    return p;
  }
  function clockLabel(minutes) {
    var m = Math.round(minutes / 5) * 5, hh = Math.floor(m / 60), mm = m % 60;
    var suffix = hh >= 12 ? 'p.m.' : 'a.m.';
    return (hh % 12 || 12) + ':' + (mm < 10 ? '0' : '') + mm + ' ' + suffix;
  }

  /* =====================================================================
     4 · Menu — cards transform in, staggered; the filter re-stages them
     ===================================================================== */
  var cardsEl = $('#cards'), cards = $$('.card', cardsEl);
  function stageCards(list) {
    list.forEach(function (card, i) {
      card.style.setProperty('--d', (i % 4) * 95 + Math.floor(i / 4) * 60 + 'ms');
      card.style.setProperty('--r', (i % 2 ? -2.4 : 2.4) + 'deg');
    });
  }
  if (!reduced && 'IntersectionObserver' in window) {
    cardsEl.classList.add('anim');
    stageCards(cards);
    var cardIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); cardIO.unobserve(e.target); }
      });
    }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
    cards.forEach(function (card) { cardIO.observe(card); });
  }
  $$('.filters button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      $$('.filters button').forEach(function (b) { b.setAttribute('aria-pressed', b === btn); });
      var want = btn.dataset.filter, shown = [];
      cards.forEach(function (card) {
        var show = want === 'all' || card.dataset.cat === want;
        card.classList.toggle('hide', !show);
        card.classList.remove('in');
        if (show) shown.push(card);
      });
      stageCards(shown);
      /* next frame, so the transform-in actually replays */
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          shown.forEach(function (card) { card.classList.add('in'); });
        });
      });
      $('#filter-status').textContent = shown.length + ' items shown: ' + btn.textContent + '.';
    });
  });

  /* ---------- counters ---------- */
  var counters = $$('[data-count]');
  if (!reduced && 'IntersectionObserver' in window && counters.length) {
    var countIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        countIO.unobserve(e.target);
        var end = parseInt(e.target.dataset.count, 10), t0 = performance.now();
        (function tick(now) {
          var f = clamp((now - t0) / 1400, 0, 1);
          e.target.textContent = Math.round(end * (1 - Math.pow(1 - f, 3)));
          if (f < 1) requestAnimationFrame(tick);
        })(t0);
      });
    }, { threshold: .5 });
    counters.forEach(function (el) { el.textContent = '0'; countIO.observe(el); });
  }

  /* ---------- the route on the drawn map draws itself ---------- */
  var route = $('#route-path'), routeLen = 0;
  if (route && !reduced) {
    routeLen = route.getTotalLength();
    route.style.strokeDasharray = routeLen;
    route.style.strokeDashoffset = routeLen;
  }
  function updateRoute() {
    if (!routeLen) return;
    var r = $('.map').getBoundingClientRect();
    var p = clamp((window.innerHeight * .92 - r.top) / (window.innerHeight * .62), 0, 1);
    route.style.strokeDashoffset = routeLen * (1 - smooth(p));
  }

  /* ---------- open now, in Minneapolis time ---------- */
  (function openNow() {
    try {
      var parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Chicago', weekday: 'short', hour: 'numeric', hour12: false
      }).formatToParts(new Date());
      var day = '', hour = 0;
      parts.forEach(function (p) {
        if (p.type === 'weekday') day = p.value;
        if (p.type === 'hour') hour = parseInt(p.value, 10) % 24;
      });
      var close = day === 'Sat' ? 15 : 14;
      var trading = ['Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(day) > -1;
      var el = $('#open-now'), text = $('#open-text');
      if (trading && hour >= 8 && hour < close) {
        el.classList.add('open');
        text.textContent = 'Open now — until ' + (close - 12) + ' p.m., or until the shelf is bare.';
      } else if (trading && hour < 8) {
        el.classList.add('closed');
        text.textContent = 'The oven is lit. Doors open at 8 a.m.';
      } else {
        el.classList.add('closed');
        text.textContent = 'Closed just now — tomorrow\'s dough is already fermenting.';
      }
    } catch (err) { /* the printed hours stand on their own */ }
  })();

  /* ---------- progress bar, nav, parallax wheat ---------- */
  var bar = $('#progress'), navLinks = $$('.nav-links a'), wheatEls = $$('[data-parallax]');
  var navTargets = navLinks.map(function (a) { return { a: a, el: $(a.getAttribute('href')) }; })
    .filter(function (x) { return x.el; });
  function updateChrome() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - doc.clientHeight;
    bar.style.width = (max > 0 ? doc.scrollTop / max * 100 : 0) + '%';
    var mid = window.scrollY + window.innerHeight * .35, current = null;
    navTargets.forEach(function (x) { if (x.el.offsetTop <= mid) current = x; });
    navLinks.forEach(function (a) { a.removeAttribute('aria-current'); });
    if (current) current.a.setAttribute('aria-current', 'true');
    if (!reduced) wheatEls.forEach(function (el) {
      if (!onScreen(el.parentElement, 200)) return;
      var r = el.parentElement.getBoundingClientRect();
      var off = (window.innerHeight / 2 - (r.top + r.height / 2)) * parseFloat(el.dataset.parallax);
      el.style.transform = 'translateY(' + off.toFixed(1) + 'px) rotate(' + (off * .02).toFixed(2) + 'deg)';
    });
  }

  /* ---------- one loop; only what is on screen gets drawn ---------- */
  function frame(now) {
    var t = now / 1000;
    updateChrome();
    if (onScreen(heroEl, 60)) {
      var hp = clamp(window.scrollY / Math.max(1, heroEl.offsetHeight * .92), 0, 1);
      drawHero(hp, t);
      heroInner.style.transform = 'translateY(' + hp * 90 + 'px)';
      heroInner.style.opacity = 1 - hp * .85;
    }
    if (onScreen(storyEl, 80)) {
      var sp = storyProgress();
      drawStory(sp, t);
      updateStory(sp);
    }
    if (onScreen(loafS.el, 80)) drawConfigurator(t, now);
    if (onScreen($('#day'), 80)) dayTime.textContent = clockLabel(drawDay(dayProgress(), t));
    if (onScreen($('.map'), 80)) updateRoute();
    requestAnimationFrame(frame);
  }

  if (reduced) {
    /* still, sensible scenes: golden hour, the finished loaf, opening time */
    var still = function () {
      drawHero(.18, 0);
      drawStory(.97, 0);
      storyHour.textContent = 'Hour 48 of 48';
      storyTemp.textContent = STORY_NOTES[4];
      drawConfigurator(0, performance.now());
      dayTime.textContent = clockLabel(drawDay(.5, 0));
      dayNote.textContent = DAY_NOTES[2];
      updateChrome();
    };
    still();
    window.addEventListener('resize', still);
    window.addEventListener('scroll', updateChrome, { passive: true });
  } else {
    requestAnimationFrame(frame);
  }
})();
