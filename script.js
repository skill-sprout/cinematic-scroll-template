// Cinematic Scroll Template — Loop & Lumen
// 1. Reveal panels as they enter the viewport (IntersectionObserver).
// 2. Reading progress bar at the top of the page.
// 3. Active nav link follows the section on screen.
// 4. Respects prefers-reduced-motion via CSS; JS adds nothing
//    that moves on its own. No dependencies.
(function () {
  'use strict';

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
})();
