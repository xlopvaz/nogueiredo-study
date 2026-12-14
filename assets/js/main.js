/* Nogueiredo — page behaviour: reading progress, solid nav after the hero, reveal on scroll */
(function () {
  'use strict';
  const bar = document.getElementById('progress');
  const nav = document.getElementById('nav');
  const hero = document.querySelector('.hero');
  function onScroll() {
    const h = document.documentElement;
    bar.style.width = (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight) * 100).toFixed(2) + '%';
    nav.classList.toggle('is-solid', h.scrollTop > (hero ? hero.offsetHeight - 70 : 200));
  }
  let ticking = false;
  window.addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(() => { onScroll(); ticking = false; }); ticking = true; } }, { passive: true });
  onScroll();
  document.querySelectorAll('.story__text, .story__fig, .card, .takeaways li, .timeline').forEach(e => e.classList.add('reveal'));
  const items = document.querySelectorAll('.reveal');
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) items.forEach(i => i.classList.add('is-in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
    items.forEach(i => io.observe(i));
  }
})();
