/* Nogueiredo study — page behaviour: reading progress, contents tracking, reveal on scroll */
(function () {
  'use strict';
  const bar = document.getElementById('progress');
  const current = document.getElementById('current-sec');
  const links = Array.from(document.querySelectorAll('#toc-list a'));
  const targets = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);

  function onScroll() {
    const h = document.documentElement;
    const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
    bar.style.width = (p * 100).toFixed(2) + '%';
    let active = null;
    for (const t of targets) { if (t.getBoundingClientRect().top < 140) active = t; }
    links.forEach(a => a.classList.toggle('is-active', active && a.getAttribute('href') === '#' + active.id));
    const label = active ? links.find(a => a.getAttribute('href') === '#' + active.id) : null;
    if (current) { current.textContent = label ? label.textContent : ''; current.classList.toggle('is-on', !!label && h.scrollTop > 500); }
  }
  let ticking = false;
  window.addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(() => { onScroll(); ticking = false; }); ticking = true; } }, { passive: true });
  onScroll();

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const items = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) items.forEach(i => i.classList.add('is-in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    items.forEach(i => io.observe(i));
  }
})();
