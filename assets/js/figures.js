/* Nogueiredo study — figures. Every value plotted is read from data/data.json. */
(function () {
  'use strict';

  const C = {
    march: '#2f6d8f', sept: '#b4432a', limit: '#c0392b', ink: '#15202b', ink2: '#3d4a56', ink3: '#6b7680',
    rule: '#e2ded6', petrol: '#0e5a63', moss: '#5b7f4b', amber: '#b8892b', violet: '#7a5c9e', slate: '#7a8f99',
    stream: '#2f6d8f', mino: '#5b7f4b', thermal: '#b4432a', springs: '#d4793a', ground: '#7a5c9e', tap: '#7a8f99'
  };
  const LIMIT = 10;
  const el = s => String(s).replace(/^\d+/, '');
  const fmt = (v, d = 2) => (v == null || isNaN(v)) ? '–' : Number(v).toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
  const sig = (v) => { if (v == null || isNaN(v)) return '–'; const a = Math.abs(v); const d = a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : a >= 0.1 ? 3 : 4; return fmt(v, d); };
  const tip = document.getElementById('tip');
  function showTip(evt, html) {
    tip.innerHTML = html; tip.classList.add('on');
    const pad = 14, w = tip.offsetWidth, h = tip.offsetHeight;
    let x = evt.clientX + pad, y = evt.clientY + pad;
    if (x + w > window.innerWidth - 8) x = evt.clientX - w - pad;
    if (y + h > window.innerHeight - 8) y = evt.clientY - h - pad;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  const hideTip = () => tip.classList.remove('on');
  const bindTip = (sel, fn) => sel.on('mouseenter mousemove', (e, d) => showTip(e, fn(d))).on('mouseleave', hideTip)
    .on('focus', function (e, d) { const r = this.getBoundingClientRect(); showTip({ clientX: r.right, clientY: r.top }, fn(d)); }).on('blur', hideTip);

  function frame(id, aspect, margin) {
    const host = document.getElementById(id); if (!host || host.closest('[hidden]')) return null;
    host.innerHTML = '';
    const W = Math.max(260, host.clientWidth || 600);
    const H = Math.round(W * aspect);
    const m = Object.assign({ t: 18, r: 14, b: 40, l: 48 }, margin || {});
    const svg = d3.select(host).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', W).attr('height', H).attr('role', 'img');
    const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
    return { svg, g, W, H, m, iw: W - m.l - m.r, ih: H - m.t - m.b, small: W < 460 };
  }
  function axisTitle(f, text, axis) {
    if (axis === 'x') f.g.append('text').attr('class', 'axis-title').attr('x', f.iw / 2).attr('y', f.ih + f.m.b - 6).attr('text-anchor', 'middle').html(text);
    else f.g.append('text').attr('class', 'axis-title').attr('transform', `translate(${-f.m.l + 13},${f.ih / 2}) rotate(-90)`).attr('text-anchor', 'middle').html(text);
  }
  function panelTag(f, t) { f.svg.append('text').attr('x', 2).attr('y', 13).attr('font-weight', 700).attr('font-size', 13).attr('fill', C.ink).text(t); }
  function legend(id, items) {
    const host = document.getElementById(id); if (!host) return;
    host.innerHTML = items.map(it => `<span><i class="${it.cls || ''}" style="${it.style || 'background:' + it.c}"></i>${it.t}</span>`).join('');
  }
  function limitLine(f, y) {
    if (y(LIMIT) < 0 || y(LIMIT) > f.ih) return;
    f.g.append('line').attr('class', 'limit').attr('x1', 0).attr('x2', f.iw).attr('y1', y(LIMIT)).attr('y2', y(LIMIT));
    f.g.append('text').attr('class', 'limit-label').attr('x', f.iw).attr('y', y(LIMIT) - 4).attr('text-anchor', 'end').text('10 µg/L limit');
  }
  const linreg = (xs, ys) => { const n = xs.length, mx = d3.mean(xs), my = d3.mean(ys); const b = d3.sum(xs.map((x, i) => (x - mx) * (ys[i] - my))) / d3.sum(xs.map(x => (x - mx) ** 2)); return { b, a: my - b * mx }; };

  let D;
  const stream = d3.range(1, 23).map(i => 'm' + i);
  const render = [];

  fetch('data/data.json').then(r => r.json()).then(data => {
    D = data;
    fillNumbers();
    render.push(hero, profile, scatter, factor, elements, heat, pca, corr, types, asca, tapChart, solids, isoChart, mixChart, asrChart);
    render.forEach(fn => { try { fn(); } catch (e) { console.error(fn.name, e); } });
    map(); supplementary();
    let t; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => render.forEach(fn => { try { fn(); } catch (e) { console.error(e); } }), 180); });
  }).catch(err => { console.error(err); document.querySelectorAll('.chart').forEach(c => c.innerHTML = '<p style="font-family:sans-serif;color:#b4432a">Data could not be loaded.</p>'); });

  /* ---------- numbers in text ---------- */
  function fillNumbers() {
    const s = D.seasonal, set = (k, v) => document.querySelectorAll(`[data-k="${k}"]`).forEach(n => n.textContent = v);
    set('fac-min', '×' + fmt(d3.min(s.factor), 2)); set('fac-max', '×' + fmt(d3.max(s.factor), 2)); set('fac-med', fmt(s.median, 2));
    set('r2', Math.round(s.r2 * 100) + '%'); set('cook12', fmt(s.cook[11], 2)); set('cookthr', fmt(s.cook_thr, 2));
    set('pca1-1', Math.round(D.pca_stream.var[0] * 100) + '%');
    set('r2v', fmt(s.r2, 2));
    const sepAs = stream.map(i => D.sep[i]['75As']);
    set('sep-range', fmt(d3.min(sepAs), 1) + '–' + fmt(d3.max(sepAs), 1));
    set('n-sep', sepAs.filter(v => v > LIMIT).length + '/' + sepAs.length);
    set('srm', fmt(D.srm.measured, 5) + ' ± ' + fmt(D.srm.sd2, 5));
    set('rinvca', fmt(D.iso_stats.R_vs_invCa[0], 2)); set('pinvca', fmt(D.iso_stats.R_vs_invCa[1], 3));
    set('ras', fmt(D.iso_stats.As_vs_R[0], 2)); set('pas', fmt(D.iso_stats.As_vs_R[1], 3));
    const qa = document.getElementById('qa-as-sep'); if (qa) qa.textContent = fmt(D.sep_lod['75As'], 3) + ' / ' + fmt(D.sep_loq['75As'], 3) + ' µg/L';
    const q2 = document.getElementById('qa-srm'); if (q2) q2.textContent = fmt(D.srm.measured, 5) + ' ± ' + fmt(D.srm.sd2, 5);
  }

  /* ---------- hero ---------- */
  function hero() {
    const f = frame('hero-chart', 0.5, { t: 10, r: 10, b: 26, l: 34 }); if (!f) return;
    const x = d3.scalePoint().domain(stream).range([0, f.iw]);
    const y = d3.scaleLinear().domain([0, 28]).range([f.ih, 0]);
    f.g.append('g').attr('class', 'axis').attr('transform', `translate(0,${f.ih})`).call(d3.axisBottom(x).tickValues(['m1', 'm11', 'm22']).tickSizeOuter(0));
    f.g.append('g').attr('class', 'axis').call(d3.axisLeft(y).ticks(3).tickSizeOuter(0));
    f.g.append('line').attr('class', 'limit').attr('x1', 0).attr('x2', f.iw).attr('y1', y(10)).attr('y2', y(10));
    [['mar', C.march], ['sep', C.sept]].forEach(([k, c]) => {
      const vals = stream.map(i => ({ i, v: (k === 'mar' ? D.mar : D.sep)[i]['75As'] }));
      const area = d3.area().x(d => x(d.i)).y0(f.ih).y1(d => y(d.v)).curve(d3.curveMonotoneX);
      f.g.append('path').datum(vals).attr('d', area).attr('fill', c).attr('opacity', .08);
      const p = f.g.append('path').datum(vals).attr('fill', 'none').attr('stroke', c).attr('stroke-width', 2.2)
        .attr('d', d3.line().x(d => x(d.i)).y(d => y(d.v)).curve(d3.curveMonotoneX));
      const L = p.node().getTotalLength();
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) p.attr('stroke-dasharray', L).attr('stroke-dashoffset', L).transition().duration(1400).delay(k === 'sep' ? 250 : 0).ease(d3.easeCubicOut).attr('stroke-dashoffset', 0);
      f.g.append('text').attr('x', f.iw).attr('y', y(vals[21].v) - 7).attr('text-anchor', 'end').attr('font-size', 11).attr('font-weight', 600).attr('fill', c).text(k === 'mar' ? 'March' : 'September');
    });
    f.g.append('text').attr('class', 'annot').attr('x', -4).attr('y', -1).text('As, µg/L');
  }

  /* ---------- Fig 2: profile ---------- */
  function profile() {
    const f = frame('chart-profile', 0.42, { l: 50, b: 44, t: 22 }); if (!f) return;
    if (f.small) { f.svg.attr('viewBox', `0 0 ${f.W} ${Math.round(f.W * .7)}`).attr('height', Math.round(f.W * .7)); f.ih = Math.round(f.W * .7) - f.m.t - f.m.b; }
    const x = d3.scalePoint().domain(stream).range([0, f.iw]).padding(.4);
    const y = d3.scaleLinear().domain([0, 28]).range([f.ih, 0]);
    f.g.append('g').attr('class', 'grid').call(d3.axisLeft(y).ticks(6).tickSize(-f.iw).tickFormat(''));
    [['m13', 'm14', 'confluence'], ['m19', 'm20', 'confluence']].forEach(([a, b]) => {
      const x0 = (x(a) + x(b)) / 2 - x.step() * .18, w = x.step() * .36;
      f.g.append('rect').attr('x', x0).attr('y', 0).attr('width', w).attr('height', f.ih).attr('fill', C.moss).attr('opacity', .09);
      f.g.append('text').attr('class', 'annot').attr('x', x0 + w / 2).attr('y', f.ih - 6).attr('text-anchor', 'middle').text(f.small ? '' : 'confluence');
    });
    f.g.append('g').attr('class', 'axis').attr('transform', `translate(0,${f.ih})`).call(d3.axisBottom(x).tickSizeOuter(0).tickValues(f.small ? stream.filter((d, i) => i % 3 === 0) : stream));
    f.g.append('g').attr('class', 'axis').call(d3.axisLeft(y).ticks(6).tickSizeOuter(0));
    limitLine(f, y);
    const rows = stream.map(i => ({ i, mar: D.mar[i]['75As'], sep: D.sep[i]['75As'], caM: D.mar[i]['44Ca'], caS: D.sep[i]['44Ca'] }));
    [['mar', C.march, 'circle'], ['sep', C.sept, 'triangle']].forEach(([k, c, sh]) => {
      f.g.append('path').datum(rows).attr('fill', 'none').attr('stroke', c).attr('stroke-width', 2).attr('d', d3.line().x(d => x(d.i)).y(d => y(d[k])));
      const pts = f.g.selectAll(null).data(rows).join('path').attr('transform', d => `translate(${x(d.i)},${y(d[k])})`)
        .attr('d', d3.symbol(sh === 'circle' ? d3.symbolCircle : d3.symbolTriangle, 46)).attr('fill', c).attr('stroke', '#fff').attr('stroke-width', 1).attr('tabindex', 0);
      bindTip(pts, d => `<b>${d.i}</b><br>As March <span class="mono">${fmt(d.mar, 1)}</span> µg/L<br>As September <span class="mono">${fmt(d.sep, 1)}</span> µg/L<br>Ratio <span class="mono">×${fmt(d.sep / d.mar, 2)}</span><br>Ca Mar / Sep <span class="mono">${fmt(d.caM, 0)} / ${fmt(d.caS, 0)}</span> µg/L`);
    });
    const m19 = rows[18];
    f.g.append('line').attr('class', 'annot-line').attr('x1', x('m19')).attr('x2', x('m19')).attr('y1', y(m19.sep) - 6).attr('y2', y(m19.sep) - 18);
    f.g.append('text').attr('class', 'annot').attr('x', x('m19')).attr('y', y(m19.sep) - 22).attr('text-anchor', 'middle').text('m19 input');
    axisTitle(f, 'Dissolved As (µg/L)', 'y'); axisTitle(f, 'Sampling point (upstream → downstream)', 'x');
    legend('leg-profile', [{ c: C.march, t: 'March 2026' }, { c: C.sept, t: 'September 2026', cls: 'sq' }, { cls: 'line', t: 'Limit 10 µg/L' }]);
  }

  /* ---------- Fig 3a: scatter ---------- */
  function scatter() {
    const f = frame('chart-scatter', 0.92, { l: 46, b: 42, t: 22 }); if (!f) return; panelTag(f, 'a');
    const s = D.seasonal;
    const x = d3.scaleLinear().domain([6.5, 15]).range([0, f.iw]);
    const y = d3.scaleLinear().domain([14, 28]).range([f.ih, 0]);
    f.g.append('g').attr('class', 'grid').call(d3.axisLeft(y).ticks(5).tickSize(-f.iw).tickFormat(''));
    f.g.append('g').attr('class', 'axis').attr('transform', `translate(0,${f.ih})`).call(d3.axisBottom(x).ticks(5).tickSizeOuter(0));
    f.g.append('g').attr('class', 'axis').call(d3.axisLeft(y).ticks(5).tickSizeOuter(0));
    const clip = 'clip-sc'; f.svg.append('clipPath').attr('id', clip).append('rect').attr('width', f.iw).attr('height', f.ih);
    const lines = f.g.append('g').attr('clip-path', `url(#${clip})`);
    lines.append('line').attr('x1', x(6.5)).attr('x2', x(15)).attr('y1', y(s.median * 6.5)).attr('y2', y(s.median * 15)).attr('stroke', C.moss).attr('stroke-dasharray', '5 4').attr('stroke-width', 1.4);
    lines.append('line').attr('x1', x(6.5)).attr('x2', x(15)).attr('y1', y(s.intercept + s.slope * 6.5)).attr('y2', y(s.intercept + s.slope * 15)).attr('stroke', C.amber).attr('stroke-width', 2);
    const pts = s.ids.map((id, i) => ({ id, m: s.mar[i], s: s.sep[i], f: s.factor[i] }));
    const dots = f.g.selectAll(null).data(pts).join('circle').attr('cx', d => x(d.m)).attr('cy', d => y(d.s)).attr('r', 4.2).attr('fill', C.ink).attr('fill-opacity', .82).attr('stroke', '#fff').attr('tabindex', 0);
    bindTip(dots, d => `<b>${d.id}</b><br>March <span class="mono">${fmt(d.m, 1)}</span> · September <span class="mono">${fmt(d.s, 1)}</span> µg/L<br>Ratio <span class="mono">×${fmt(d.f, 2)}</span>`);
    f.g.selectAll(null).data(pts.filter(d => ['m12', 'm18', 'm21'].includes(d.id))).join('text').attr('class', 'annot').attr('x', d => x(d.m) + 6).attr('y', d => y(d.s) + 4).text(d => d.id);
    f.g.append('text').attr('x', 6).attr('y', 12).attr('font-size', 11).attr('fill', C.ink2).text(`R² = ${fmt(s.r2, 2)}`);
    f.g.append('text').attr('x', 6).attr('y', 26).attr('font-size', 10.5).attr('fill', C.amber).text(`fit: ${fmt(s.intercept, 1)} + ${fmt(s.slope, 2)}·x`);
    f.g.append('text').attr('x', 6).attr('y', 40).attr('font-size', 10.5).attr('fill', C.moss).text(`×${fmt(s.median, 2)} (median ratio)`);
    axisTitle(f, 'As, March (µg/L)', 'x'); axisTitle(f, 'As, September (µg/L)', 'y');
  }

  /* ---------- Fig 3b: factor strip ---------- */
  function factor() {
    const f = frame('chart-factor', 1.04, { l: 50, b: 42, t: 22, r: 10 }); if (!f) return; panelTag(f, 'b');
    const s = D.seasonal;
    const y = d3.scaleLinear().domain([1.3, 3.2]).range([f.ih, 0]);
    f.g.append('g').attr('class', 'axis').call(d3.axisLeft(y).ticks(6).tickFormat(d => '×' + d).tickSizeOuter(0));
    [[1.5, 'normal year ×1.5', C.moss], [3.0, 'dry year ×3.0', C.sept]].forEach(([v, t, c]) => {
      f.g.append('line').attr('x1', 0).attr('x2', f.iw).attr('y1', y(v)).attr('y2', y(v)).attr('stroke', c).attr('stroke-dasharray', '5 4');
      f.g.append('text').attr('class', 'annot').attr('x', f.iw).attr('y', y(v) - 4).attr('text-anchor', 'end').attr('fill', c).text('model, ' + t);
    });
    f.g.append('line').attr('x1', 0).attr('x2', f.iw).attr('y1', y(s.median)).attr('y2', y(s.median)).attr('stroke', C.ink).attr('stroke-width', 1);
    f.g.append('text').attr('class', 'annot').attr('x', f.iw).attr('y', y(s.median) - 4).attr('text-anchor', 'end').attr('fill', C.ink).text('observed median ×' + fmt(s.median, 2));
    const pts = s.ids.map((id, i) => ({ id, f: s.factor[i] })).sort((a, b) => a.f - b.f);
    const bins = d3.group(pts, d => Math.round(d.f * 20) / 20);
    const cx = f.iw * 0.35, dx = 9;
    const placed = []; bins.forEach(arr => arr.forEach((d, k) => placed.push({ ...d, x: cx + (k - (arr.length - 1) / 2) * dx })));
    const dots = f.g.selectAll(null).data(placed).join('circle').attr('cx', d => d.x).attr('cy', d => y(d.f)).attr('r', 4).attr('fill', C.sept).attr('fill-opacity', .85).attr('stroke', '#fff').attr('tabindex', 0);
    bindTip(dots, d => `<b>${d.id}</b> ×${fmt(d.f, 2)}`);
    axisTitle(f, 'September / March As', 'y');
    f.g.append('text').attr('class', 'axis-title').attr('x', cx).attr('y', f.ih + 24).attr('text-anchor', 'middle').text('22 stream points');
  }

  /* ---------- Fig 3c: element factors ---------- */
  function elements() {
    const f = frame('chart-elements', 1.04, { l: 34, b: 42, t: 22, r: 16 }); if (!f) return; panelTag(f, 'b');
    const E = D.seasonal.elem, order = ['As', 'Fe', 'Co', 'Sr', 'Ca', 'Ba'];
    const y = d3.scaleBand().domain(order).range([0, f.ih]).padding(.38);
    const x = d3.scaleLinear().domain([0.6, 2.4]).range([0, f.iw]);
    f.g.append('g').attr('class', 'grid').attr('transform', `translate(0,${f.ih})`).call(d3.axisBottom(x).ticks(4).tickSize(-f.ih).tickFormat(''));
    f.g.append('g').attr('class', 'axis').attr('transform', `translate(0,${f.ih})`).call(d3.axisBottom(x).ticks(4).tickFormat(d => '×' + d).tickSizeOuter(0));
    f.g.append('g').attr('class', 'axis').call(d3.axisLeft(y).tickSizeOuter(0));
    f.g.append('line').attr('x1', x(1)).attr('x2', x(1)).attr('y1', 0).attr('y2', f.ih).attr('stroke', C.ink3);
    const rows = order.map(k => ({ k, ...E[k] }));
    f.g.selectAll(null).data(rows).join('line').attr('x1', d => x(d.q1)).attr('x2', d => x(d.q3)).attr('y1', d => y(d.k) + y.bandwidth() / 2).attr('y2', d => y(d.k) + y.bandwidth() / 2).attr('stroke', C.ink3).attr('stroke-width', 1.4);
    const bars = f.g.selectAll(null).data(rows).join('rect').attr('x', d => x(Math.min(1, d.median))).attr('width', d => Math.abs(x(d.median) - x(1))).attr('y', d => y(d.k) + y.bandwidth() * .2).attr('height', y.bandwidth() * .6)
      .attr('fill', d => d.k === 'As' ? C.sept : d.k === 'Fe' ? C.amber : C.slate).attr('tabindex', 0);
    bindTip(bars, d => `<b>${d.k}</b> median ×${fmt(d.median, 2)}<br>IQR ×${fmt(d.q1, 2)}–×${fmt(d.q3, 2)} (n = ${d.n})`);
    f.g.selectAll(null).data(rows).join('text').attr('x', d => x(Math.max(d.q3, d.median)) + 5).attr('y', d => y(d.k) + y.bandwidth() / 2 + 4).attr('font-size', 10.5).attr('font-family', 'IBM Plex Mono').attr('fill', C.ink2).text(d => '×' + fmt(d.median, 2));
    axisTitle(f, 'Median Sep/Mar ratio', 'x');
  }

  /* ---------- Fig 4: heatmap ---------- */
  function heat() {
    const H = D.heat, ids = H.ids, els = H.els;
    const groups = [['Miño', ['m23', 'm24']], ['Stream', stream], ['Thermal zone', ['m25', 'm26', 'm27', 'm28', 'm29']]];
    const f = frame('chart-heat', 0.36, { l: 34, b: 44, t: 26, r: 8 }); if (!f) return;
    const rowH = f.small ? 22 : Math.min(f.ih / els.length, 34);
    const ih = rowH * els.length; f.svg.attr('viewBox', `0 0 ${f.W} ${ih + f.m.t + f.m.b}`).attr('height', ih + f.m.t + f.m.b);
    const gap = 10, cellW = (f.iw - gap * 2) / ids.length;
    const color = d3.scaleDiverging([-2.5, 0, 5], t => t < .5 ? d3.interpolateRgb('#2f6d8f', '#f7f6f2')(t * 2) : d3.interpolateRgb('#f7f6f2', '#8e2a17')((t - .5) * 2)).clamp(true);
    let xo = 0; const xpos = {};
    groups.forEach(([name, list], gi) => {
      f.g.append('text').attr('x', xo + list.length * cellW / 2).attr('y', -9).attr('text-anchor', 'middle').attr('font-size', 11).attr('font-weight', 600).attr('fill', C.ink2).text(name);
      list.forEach((id, k) => xpos[id] = xo + k * cellW); xo += list.length * cellW + gap;
    });
    const cells = []; els.forEach((e, r) => ids.forEach((id, c) => cells.push({ e, id, z: H.z[e][c], v: D.sep[id][e], r })));
    const rects = f.g.selectAll(null).data(cells).join('rect').attr('x', d => xpos[d.id]).attr('y', d => d.r * rowH).attr('width', cellW - 1).attr('height', rowH - 1).attr('fill', d => color(d.z)).attr('tabindex', 0);
    bindTip(rects, d => `<b>${d.id}</b> · ${D.meta.sep_desc[d.id] || ''}<br>${el(d.e)} <span class="mono">${sig(d.v)}</span> µg/L<br>z = <span class="mono">${fmt(d.z, 2)}</span>`);
    f.g.selectAll(null).data(els).join('text').attr('x', -6).attr('y', (d, i) => i * rowH + rowH / 2 + 4).attr('text-anchor', 'end').attr('font-size', 11.5).attr('font-weight', 500).attr('fill', C.ink).text(el);
    f.g.selectAll(null).data(ids).join('text').attr('transform', d => `translate(${xpos[d] + cellW / 2},${ih + 8}) rotate(-60)`).attr('text-anchor', 'end').attr('font-size', f.small ? 7 : 9.5).attr('fill', C.ink3).text(d => d);
    legend('leg-heat', [{ style: 'background:#2f6d8f', t: 'below mean' }, { style: 'background:#f7f6f2;border:1px solid #ccc', t: 'mean (z = 0)' }, { style: 'background:#8e2a17', t: 'z ≥ 5' }]);
  }

  /* ---------- Fig 5: PCA ---------- */
  let pcaMode = 'stream';
  function pca() {
    const P = pcaMode === 'stream' ? D.pca_stream : D.pca_full;
    const f = frame('chart-pca', 0.62, { l: 48, b: 44, t: 16, r: 18 }); if (!f) return;
    if (f.small) { const h = Math.round(f.W * .95); f.svg.attr('viewBox', `0 0 ${f.W} ${h}`).attr('height', h); f.ih = h - f.m.t - f.m.b; }
    const sc = P.scores, ld = P.load;
    const ex = d3.extent(sc, d => d[0]), ey = d3.extent(sc, d => d[1]);
    const k = 0.85 * Math.max(...sc.flat().map(Math.abs)) / Math.max(...ld.flat().map(Math.abs));
    const xd = [Math.min(ex[0], ...ld.map(l => l[0] * k)) - .6, Math.max(ex[1], ...ld.map(l => l[0] * k)) + .6];
    const yd = [Math.min(ey[0], ...ld.map(l => l[1] * k)) - .6, Math.max(ey[1], ...ld.map(l => l[1] * k)) + .6];
    const x = d3.scaleLinear().domain(xd).range([0, f.iw]).nice(), y = d3.scaleLinear().domain(yd).range([f.ih, 0]).nice();
    f.g.append('g').attr('class', 'axis').attr('transform', `translate(0,${f.ih})`).call(d3.axisBottom(x).ticks(6).tickSizeOuter(0));
    f.g.append('g').attr('class', 'axis').call(d3.axisLeft(y).ticks(6).tickSizeOuter(0));
    f.g.append('line').attr('x1', x(0)).attr('x2', x(0)).attr('y1', 0).attr('y2', f.ih).attr('stroke', C.rule).attr('stroke-dasharray', '3 3');
    f.g.append('line').attr('y1', y(0)).attr('y2', y(0)).attr('x1', 0).attr('x2', f.iw).attr('stroke', C.rule).attr('stroke-dasharray', '3 3');
    const defs = f.svg.append('defs'); defs.append('marker').attr('id', 'arr').attr('viewBox', '0 0 10 10').attr('refX', 9).attr('refY', 5).attr('markerWidth', 6).attr('markerHeight', 6).attr('orient', 'auto-start-reverse').append('path').attr('d', 'M0,0L10,5L0,10z').attr('fill', '#8a949c');
    P.els.forEach((e, i) => {
      const lx = ld[i][0] * k, ly = ld[i][1] * k;
      f.g.append('line').attr('x1', x(0)).attr('y1', y(0)).attr('x2', x(lx)).attr('y2', y(ly)).attr('stroke', e === '75As' ? C.sept : '#8a949c').attr('stroke-width', e === '75As' ? 1.8 : 1.2).attr('marker-end', 'url(#arr)');
      f.g.append('text').attr('x', x(lx * 1.12)).attr('y', y(ly * 1.12) + 4).attr('text-anchor', 'middle').attr('font-size', 11.5).attr('font-weight', 600).attr('fill', e === '75As' ? C.sept : C.ink2).text(el(e));
    });
    const grp = id => { const n = +id.slice(1); return n <= 22 ? 'stream' : n <= 24 ? 'mino' : 'thermal'; };
    const col = { stream: C.stream, mino: C.mino, thermal: C.thermal };
    const pts = P.ids.map((id, i) => ({ id, x: sc[i][0], y: sc[i][1], g: grp(id) }));
    const dots = f.g.selectAll(null).data(pts).join('circle').attr('cx', d => x(d.x)).attr('cy', d => y(d.y)).attr('r', 4.6).attr('fill', d => col[d.g]).attr('stroke', '#fff').attr('tabindex', 0);
    bindTip(dots, d => `<b>${d.id}</b> · ${D.meta.sep_desc[d.id] || ''}<br>PC1 <span class="mono">${fmt(d.x, 2)}</span>, PC2 <span class="mono">${fmt(d.y, 2)}</span><br>As <span class="mono">${fmt(D.sep[d.id]['75As'], 1)}</span> µg/L`);
    if (!f.small) f.g.selectAll(null).data(pts.filter(d => d.g !== 'stream' || ['m1', 'm13', 'm14', 'm19', 'm20', 'm22'].includes(d.id))).join('text').attr('class', 'annot').attr('x', d => x(d.x) + 7).attr('y', d => y(d.y) - 5).text(d => d.id);
    axisTitle(f, `PC1 (${fmt(P.var[0] * 100, 1)}%)`, 'x'); axisTitle(f, `PC2 (${fmt(P.var[1] * 100, 1)}%)`, 'y');
    const lg = f.g.append('g').attr('transform', `translate(${f.iw - 150},4)`);
    [['Stream', C.stream], ['Miño', C.mino], ['Thermal zone', C.thermal]].filter((d, i) => pcaMode === 'full' || i === 0).forEach(([t, c], i) => {
      lg.append('circle').attr('cx', 6).attr('cy', i * 16 + 4).attr('r', 4.5).attr('fill', c);
      lg.append('text').attr('x', 16).attr('y', i * 16 + 8).attr('font-size', 11).attr('fill', C.ink2).text(t);
    });
  }
  document.querySelectorAll('[data-pca]').forEach(b => b.addEventListener('click', () => {
    pcaMode = b.dataset.pca; document.querySelectorAll('[data-pca]').forEach(o => o.setAttribute('aria-pressed', o === b)); pca();
  }));

  /* ---------- Fig 6: correlation ---------- */
  function corr() {
    const R = D.corr, n = R.els.length;
    const f = frame('chart-corr', 0.92, { l: 40, b: 36, t: 10, r: 10 }); if (!f) return;
    const size = Math.min(f.iw, f.ih) / n;
    const col = d3.scaleDiverging([-1, 0, 1], t => t < .5 ? d3.interpolateRgb('#2f6d8f', '#f2f0ea')(t * 2) : d3.interpolateRgb('#f2f0ea', '#8e2a17')((t - .5) * 2));
    const cells = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) cells.push({ i, j, r: R.rho[i][j], p: R.p[i][j] });
    const g = f.g.selectAll(null).data(cells).join('g').attr('transform', d => `translate(${d.j * size + size / 2},${d.i * size + size / 2})`).attr('tabindex', 0);
    g.append('rect').attr('x', -size / 2).attr('y', -size / 2).attr('width', size).attr('height', size).attr('fill', 'none').attr('stroke', '#efece6');
    g.append('circle').attr('r', d => Math.sqrt(Math.abs(d.r)) * size * .46).attr('fill', d => d.p <= .05 ? col(d.r) : 'none').attr('stroke', d => col(d.r)).attr('stroke-width', 1.2);
    bindTip(g, d => `<b>${el(R.els[d.i])}–${el(R.els[d.j])}</b><br>ρ = <span class="mono">${fmt(d.r, 2)}</span>, p = <span class="mono">${d.p < .001 ? '< 0.001' : fmt(d.p, 3)}</span>`);
    f.g.selectAll(null).data(R.els).join('text').attr('x', -6).attr('y', (d, i) => i * size + size / 2 + 4).attr('text-anchor', 'end').attr('font-size', 11).attr('font-weight', d => d === '75As' ? 700 : 500).attr('fill', d => d === '75As' ? C.sept : C.ink2).text(el);
    f.g.selectAll(null).data(R.els).join('text').attr('x', (d, i) => i * size + size / 2).attr('y', n * size + 14).attr('text-anchor', 'middle').attr('font-size', 11).attr('font-weight', d => d === '75As' ? 700 : 500).attr('fill', d => d === '75As' ? C.sept : C.ink2).text(el);
    legend('leg-corr', [{ style: 'background:#2f6d8f', t: 'ρ = −1' }, { style: 'background:#8e2a17', t: 'ρ = +1' }, { style: 'border:1.2px solid #888;background:none', t: 'p > 0.05' }]);
  }

  /* ---------- Fig 7: water types ---------- */
  const TYPES = [
    ['Stream', stream, C.stream], ['Miño', ['m23', 'm24'], C.mino], ['Thermal zone', ['m25', 'm26'], C.thermal],
    ['Thermal springs', ['m27', 'm28', 'm29'], C.springs], ['Well & fountains', ['m33', 'm34', 'm35'], C.ground], ['Tap water', ['m30', 'm31', 'm32'], C.tap]
  ];
  function types() {
    const f = frame('chart-types', 0.86, { l: 44, b: 62, t: 22, r: 8 }); if (!f) return; panelTag(f, 'a');
    const x = d3.scaleBand().domain(TYPES.map(t => t[0])).range([0, f.iw]).padding(.25);
    const y = d3.scaleLinear().domain([0, 28]).range([f.ih, 0]);
    f.g.append('g').attr('class', 'grid').call(d3.axisLeft(y).ticks(5).tickSize(-f.iw).tickFormat(''));
    const ax = f.g.append('g').attr('class', 'axis').attr('transform', `translate(0,${f.ih})`).call(d3.axisBottom(x).tickSizeOuter(0));
    ax.selectAll('text').attr('transform', 'rotate(-30)').attr('text-anchor', 'end').attr('dx', '-.3em').attr('dy', '.5em');
    f.g.append('g').attr('class', 'axis').call(d3.axisLeft(y).ticks(5).tickSizeOuter(0));
    limitLine(f, y);
    const pts = []; TYPES.forEach(([t, ids, c]) => ids.forEach((id, k) => pts.push({ t, id, c, v: D.sep[id]['75As'], j: (ids.length > 3 ? (Math.sin(k * 12.9898) * 0.5) : (k - (ids.length - 1) / 2) * .28) })));
    const dots = f.g.selectAll(null).data(pts).join('circle').attr('cx', d => x(d.t) + x.bandwidth() / 2 + d.j * x.bandwidth() * .7).attr('cy', d => y(d.v)).attr('r', 4.4).attr('fill', d => d.c).attr('fill-opacity', .88).attr('stroke', '#fff').attr('tabindex', 0);
    bindTip(dots, d => `<b>${d.id}</b> · ${D.meta.sep_desc[d.id] || ''}<br>As <span class="mono">${fmt(d.v, 2)}</span> µg/L`);
    axisTitle(f, 'Dissolved As (µg/L)', 'y');
  }
  function asca() {
    const f = frame('chart-asca', 0.86, { l: 48, b: 62, t: 22, r: 12 }); if (!f) return; panelTag(f, 'b');
    const loq = D.sep_loq['182W'];
    const pts = []; TYPES.slice(0, 5).forEach(([t, ids, c]) => ids.forEach(id => { const d = D.sep[id]; pts.push({ id, c, t, w: d['182W'], wx: Math.max(d['182W'], loq), r: d['75As'] / d['44Ca'] * 1000 }); }));
    const x = d3.scaleLog().domain([loq * 0.7, 200]).range([0, f.iw]);
    const y = d3.scaleLog().domain([0.15, 60]).range([f.ih, 0]);
    f.g.append('rect').attr('x', 0).attr('width', x(loq * 1.15)).attr('y', 0).attr('height', f.ih).attr('fill', '#f1efea');
    f.g.append('text').attr('class', 'annot').attr('x', 4).attr('y', f.ih - 6).text('W < LOQ');
    f.g.append('g').attr('class', 'axis').attr('transform', `translate(0,${f.ih})`).call(d3.axisBottom(x).ticks(4, '~g').tickSizeOuter(0));
    f.g.append('g').attr('class', 'axis').call(d3.axisLeft(y).ticks(5, '~g').tickSizeOuter(0));
    const dots = f.g.selectAll(null).data(pts).join('circle').attr('cx', d => x(d.wx) + (d.w < loq ? (Math.sin(+d.id.slice(1) * 7.1) * 6) : 0)).attr('cy', d => y(d.r)).attr('r', 4.4).attr('fill', d => d.c).attr('fill-opacity', .88).attr('stroke', '#fff').attr('tabindex', 0);
    bindTip(dots, d => `<b>${d.id}</b> · ${D.meta.sep_desc[d.id] || ''}<br>As/Ca <span class="mono">${fmt(d.r, 2)}</span> ×10⁻³<br>W <span class="mono">${d.w < loq ? '< LOQ' : fmt(d.w, 1) + ' µg/L'}</span>`);
    axisTitle(f, 'W (µg/L, log)', 'x'); axisTitle(f, 'As/Ca (×10⁻³, log)', 'y');
    legend('leg-types', TYPES.map(([t, , c]) => ({ c, t })));
  }

  /* ---------- Fig 8: drinking water ---------- */
  function tapChart() {
    const f = frame('chart-tap', 0.5, { l: 46, b: 40, t: 14, r: 10 }); if (!f) return;
    const rows = [
      { camp: 'March', cat: 'Intake m1', v: [D.mar.m1['75As']] }, { camp: 'March', cat: 'ETAP cascade m11', v: [D.mar.m11['75As']] }, { camp: 'March', cat: 'Tap', v: [D.mar.m26['75As'], D.mar.m27['75As']], ids: ['m26 (midnight)', 'm27 (6:30 h)'] },
      { camp: 'September', cat: 'Intake m1', v: [D.sep.m1['75As']] }, { camp: 'September', cat: 'ETAP cascade m11', v: [D.sep.m11['75As']] }, { camp: 'September', cat: 'Tap', v: [D.sep.m30['75As'], D.sep.m31['75As'], D.sep.m32['75As']], ids: ['m30', 'm31 (0 h)', 'm32 (6 h)'] }
    ];
    const cats = ['Intake m1', 'ETAP cascade m11', 'Tap'];
    const x0 = d3.scaleBand().domain(cats).range([0, f.iw]).padding(.3), x1 = d3.scaleBand().domain(['March', 'September']).range([0, x0.bandwidth()]).padding(.12);
    const y = d3.scaleLinear().domain([0, 27]).range([f.ih, 0]);
    f.g.append('g').attr('class', 'grid').call(d3.axisLeft(y).ticks(5).tickSize(-f.iw).tickFormat(''));
    f.g.append('g').attr('class', 'axis').attr('transform', `translate(0,${f.ih})`).call(d3.axisBottom(x0).tickSizeOuter(0));
    f.g.append('g').attr('class', 'axis').call(d3.axisLeft(y).ticks(5).tickSizeOuter(0));
    limitLine(f, y);
    rows.forEach(r => {
      const cx = x0(r.cat) + x1(r.camp), c = r.camp === 'March' ? C.march : C.sept, m = d3.max(r.v);
      const bar = f.g.append('rect').attr('x', cx).attr('width', x1.bandwidth()).attr('y', y(m)).attr('height', f.ih - y(m)).attr('fill', c).attr('opacity', .85).attr('tabindex', 0);
      bindTip(bar, () => `<b>${r.cat}, ${r.camp}</b><br>` + r.v.map((v, i) => `${r.ids ? r.ids[i] + ': ' : ''}<span class="mono">${fmt(v, 2)}</span> µg/L`).join('<br>'));
      f.g.append('text').attr('x', cx + x1.bandwidth() / 2).attr('y', y(m) - 4).attr('text-anchor', 'middle').attr('font-size', 10.5).attr('font-family', 'IBM Plex Mono').attr('fill', C.ink2).text(r.v.length > 1 ? fmt(d3.min(r.v), 1) + '–' + fmt(m, 1) : fmt(m, 1));
    });
    axisTitle(f, 'Dissolved As (µg/L)', 'y');
    legend('leg-tap', [{ c: C.march, t: 'March 2026', cls: 'sq' }, { c: C.sept, t: 'September 2026', cls: 'sq' }]);
  }

  /* ---------- Fig 9: solids ---------- */
  let solidEl = '75As';
  const POINTS = ['P8', 'P15', 'P21', 'P24', 'P25'];
  const MATS = [['S', 'Sediment, total', C.ink, d3.symbolSquare], ['SB', 'Sediment, bioavailable', C.slate, d3.symbolDiamond], ['H', 'Leaves', C.moss, d3.symbolCircle], ['M', 'Wood', C.amber, d3.symbolTriangle], ['L', 'Earthworms', C.sept, d3.symbolStar]];
  const matOf = k => k.startsWith('SB') ? 'SB' : k[0];
  function solids() {
    const f = frame('chart-solids', 0.42, { l: 56, b: 36, t: 14, r: 12 }); if (!f) return;
    if (f.small) { const h = Math.round(f.W * .8); f.svg.attr('viewBox', `0 0 ${f.W} ${h}`).attr('height', h); f.ih = h - f.m.t - f.m.b; }
    const pts = Object.entries(D.c2).filter(([k]) => !k.startsWith('W')).map(([k, v]) => ({ k, m: matOf(k), p: v.point, v: v[solidEl] })).filter(d => d.v != null && d.v > 0);
    const x0 = d3.scaleBand().domain(POINTS).range([0, f.iw]).padding(.2), x1 = d3.scaleBand().domain(MATS.map(m => m[0])).range([0, x0.bandwidth()]);
    const y = d3.scaleLog().domain([d3.min(pts, d => d.v) / 1.6, d3.max(pts, d => d.v) * 1.6]).range([f.ih, 0]).nice();
    const dec = d3.range(Math.floor(Math.log10(y.domain()[0])), Math.ceil(Math.log10(y.domain()[1])) + 1).map(e => 10 ** e).filter(v => v >= y.domain()[0] && v <= y.domain()[1]);
    f.g.append('g').attr('class', 'grid').call(d3.axisLeft(y).tickValues(dec).tickSize(-f.iw).tickFormat(''));
    f.g.append('g').attr('class', 'axis').attr('transform', `translate(0,${f.ih})`).call(d3.axisBottom(x0).tickSizeOuter(0).tickFormat(p => p + (f.small ? '' : p === 'P25' ? ' (thermal)' : p === 'P24' ? ' (mouth)' : '')));
    f.g.append('g').attr('class', 'axis').call(d3.axisLeft(y).tickValues(dec).tickFormat(d3.format(',~g')).tickSizeOuter(0));
    const mm = Object.fromEntries(MATS.map(m => [m[0], m]));
    const sy = f.g.selectAll(null).data(pts).join('path').attr('transform', d => `translate(${x0(d.p) + x1(d.m) + x1.bandwidth() / 2},${y(d.v)})`).attr('d', d => d3.symbol(mm[d.m][3], 62)()).attr('fill', d => mm[d.m][2]).attr('stroke', '#fff').attr('tabindex', 0);
    bindTip(sy, d => `<b>${d.k}</b> · ${mm[d.m][1]}, ${d.p}<br>${el(solidEl)} <span class="mono">${sig(d.v)}</span> µg/g`);
    axisTitle(f, `${el(solidEl)} (µg/g dry mass, log)`, 'y');
    legend('leg-solids', MATS.map(m => ({ c: m[2], t: m[1] })));
  }
  document.querySelectorAll('[data-solid]').forEach(b => b.addEventListener('click', () => {
    solidEl = b.dataset.solid; document.querySelectorAll('[data-solid]').forEach(o => o.setAttribute('aria-pressed', o === b)); solids();
  }));

  /* ---------- Fig 10: isotopes ---------- */
  const POINT_OF = { W1: 'P8', W2: 'P15', W3: 'P21', W4: 'P24', W5: 'P25', H1: 'P8', H2: 'P15', H3: 'P21', H4: 'P24', H5: 'P25', M1: 'P15', M2: 'P25', L1: 'P8', L2: 'P21', L3: 'P25' };
  const IMAT = [['W', 'Water', C.march, d3.symbolCircle], ['H', 'Leaves', C.moss, d3.symbolSquare], ['M', 'Wood', C.amber, d3.symbolTriangle], ['L', 'Earthworms', C.sept, d3.symbolDiamond]];
  function isoChart() {
    const f = frame('chart-iso', 0.95, { l: 58, b: 42, t: 22, r: 8 }); if (!f) return; panelTag(f, 'a');
    const x0 = d3.scalePoint().domain(POINTS).range([0, f.iw]).padding(.5);
    const y = d3.scaleLinear().domain([0.708, 0.728]).range([f.ih, 0]);
    f.g.append('g').attr('class', 'grid').call(d3.axisLeft(y).ticks(5).tickSize(-f.iw).tickFormat(''));
    [[0.7092, 'seawater'], [0.7119, 'world rivers']].forEach(([v, t]) => {
      f.g.append('line').attr('x1', 0).attr('x2', f.iw).attr('y1', y(v)).attr('y2', y(v)).attr('stroke', '#9aa3aa').attr('stroke-dasharray', '2 3');
      f.g.append('text').attr('class', 'annot').attr('x', f.iw).attr('y', y(v) - 3).attr('text-anchor', 'end').text(t);
    });
    f.g.append('g').attr('class', 'axis').attr('transform', `translate(0,${f.ih})`).call(d3.axisBottom(x0).tickSizeOuter(0));
    f.g.append('g').attr('class', 'axis').call(d3.axisLeft(y).ticks(5).tickFormat(d3.format('.3f')).tickSizeOuter(0));
    const off = { W: -9, H: -3, M: 3, L: 9 };
    const pts = Object.entries(POINT_OF).map(([k, p]) => ({ k, p, m: k[0], ...D.iso[k] }));
    ['W', 'H'].forEach(m => {
      const s = pts.filter(d => d.m === m).sort((a, b) => POINTS.indexOf(a.p) - POINTS.indexOf(b.p));
      f.g.append('path').datum(s).attr('fill', 'none').attr('stroke', IMAT.find(i => i[0] === m)[2]).attr('stroke-opacity', .5).attr('d', d3.line().x(d => x0(d.p) + off[m]).y(d => y(d.ratio)));
    });
    f.g.selectAll(null).data(pts).join('line').attr('x1', d => x0(d.p) + off[d.m]).attr('x2', d => x0(d.p) + off[d.m]).attr('y1', d => y(d.ratio - d.sd2)).attr('y2', d => y(d.ratio + d.sd2)).attr('stroke', C.ink3);
    const mm = Object.fromEntries(IMAT.map(m => [m[0], m]));
    const sy = f.g.selectAll(null).data(pts).join('path').attr('transform', d => `translate(${x0(d.p) + off[d.m]},${y(d.ratio)})`).attr('d', d => d3.symbol(mm[d.m][3], 56)()).attr('fill', d => mm[d.m][2]).attr('stroke', '#fff').attr('tabindex', 0);
    bindTip(sy, d => `<b>${d.k}</b> · ${mm[d.m][1]}, ${d.p}<br><sup>87</sup>Sr/<sup>86</sup>Sr <span class="mono">${fmt(d.ratio, 5)} ± ${fmt(d.sd2, 5)}</span>`);
    axisTitle(f, '⁸⁷Sr/⁸⁶Sr', 'y');
    legend('leg-iso', IMAT.map(m => ({ c: m[2], t: m[1] })));
  }
  function waterPts() { return ['W1', 'W2', 'W3', 'W4', 'W5'].map(k => ({ k, p: POINT_OF[k], r: D.iso[k].ratio, ca: D.c2[k]['44Ca'], as: D.c2[k]['75As'], sr: D.c2[k]['88Sr'] })); }
  function mixChart() {
    const f = frame('chart-mix', 0.95, { l: 58, b: 42, t: 22, r: 12 }); if (!f) return; panelTag(f, 'b');
    const pts = waterPts().map(d => ({ ...d, xv: 1000 / d.ca }));
    const x = d3.scaleLinear().domain([0, 4.6]).range([0, f.iw]), y = d3.scaleLinear().domain([0.714, 0.728]).range([f.ih, 0]);
    f.g.append('g').attr('class', 'grid').call(d3.axisLeft(y).ticks(5).tickSize(-f.iw).tickFormat(''));
    f.g.append('g').attr('class', 'axis').attr('transform', `translate(0,${f.ih})`).call(d3.axisBottom(x).ticks(5).tickSizeOuter(0));
    f.g.append('g').attr('class', 'axis').call(d3.axisLeft(y).ticks(5).tickFormat(d3.format('.3f')).tickSizeOuter(0));
    const L = linreg(pts.map(d => d.xv), pts.map(d => d.r));
    f.g.append('line').attr('x1', x(0)).attr('x2', x(4.6)).attr('y1', y(L.a)).attr('y2', y(L.a + L.b * 4.6)).attr('stroke', C.ink3).attr('stroke-dasharray', '4 3');
    const dots = f.g.selectAll(null).data(pts).join('circle').attr('cx', d => x(d.xv)).attr('cy', d => y(d.r)).attr('r', 5).attr('fill', C.march).attr('stroke', '#fff').attr('tabindex', 0);
    bindTip(dots, d => `<b>${d.p}</b> water<br>Ca <span class="mono">${fmt(d.ca, 0)}</span> µg/L · Sr <span class="mono">${fmt(d.sr, 1)}</span> µg/L<br><sup>87</sup>Sr/<sup>86</sup>Sr <span class="mono">${fmt(d.r, 5)}</span>`);
    f.g.selectAll(null).data(pts).join('text').attr('class', 'annot').attr('x', d => x(d.xv) + 7).attr('y', d => y(d.r) + 4).text(d => d.p);
    f.g.append('text').attr('x', 6).attr('y', 12).attr('font-size', 10.5).attr('fill', C.ink2).text(`r = ${fmt(D.iso_stats.R_vs_invCa[0], 2)}, p = ${fmt(D.iso_stats.R_vs_invCa[1], 3)}`);
    axisTitle(f, '1/Ca (L/mg)', 'x'); axisTitle(f, '⁸⁷Sr/⁸⁶Sr, water', 'y');
  }
  function asrChart() {
    const f = frame('chart-asr', 0.95, { l: 44, b: 42, t: 22, r: 12 }); if (!f) return; panelTag(f, 'b');
    const pts = waterPts();
    const x = d3.scaleLinear().domain([0.715, 0.727]).range([0, f.iw]), y = d3.scaleLinear().domain([0, 14]).range([f.ih, 0]);
    f.g.append('g').attr('class', 'grid').call(d3.axisLeft(y).ticks(5).tickSize(-f.iw).tickFormat(''));
    f.g.append('g').attr('class', 'axis').attr('transform', `translate(0,${f.ih})`).call(d3.axisBottom(x).ticks(4).tickFormat(d3.format('.3f')).tickSizeOuter(0));
    f.g.append('g').attr('class', 'axis').call(d3.axisLeft(y).ticks(5).tickSizeOuter(0));
    const L = linreg(pts.map(d => d.r), pts.map(d => d.as));
    f.g.append('line').attr('x1', x(0.715)).attr('x2', x(0.727)).attr('y1', y(L.a + L.b * 0.715)).attr('y2', y(L.a + L.b * 0.727)).attr('stroke', C.ink3).attr('stroke-dasharray', '4 3');
    const dots = f.g.selectAll(null).data(pts).join('circle').attr('cx', d => x(d.r)).attr('cy', d => y(d.as)).attr('r', 5).attr('fill', C.sept).attr('stroke', '#fff').attr('tabindex', 0);
    bindTip(dots, d => `<b>${d.p}</b> water<br>As <span class="mono">${fmt(d.as, 2)}</span> µg/L<br><sup>87</sup>Sr/<sup>86</sup>Sr <span class="mono">${fmt(d.r, 5)}</span>`);
    f.g.selectAll(null).data(pts).join('text').attr('class', 'annot').attr('x', d => x(d.r) - 7).attr('y', d => y(d.as) - 7).attr('text-anchor', 'end').text(d => d.p);
    f.g.append('text').attr('x', 6).attr('y', 12).attr('font-size', 10.5).attr('fill', C.ink2).text(`r = ${fmt(D.iso_stats.As_vs_R[0], 2)}, p = ${fmt(D.iso_stats.As_vs_R[1], 3)}`);
    axisTitle(f, '⁸⁷Sr/⁸⁶Sr, water', 'x'); axisTitle(f, 'Dissolved As (µg/L)', 'y');
  }

  /* ---------- Map ---------- */
  function map() {
    const host = document.getElementById('map'); if (!host || typeof L === 'undefined') return;
    const m = L.map(host, { scrollWheelZoom: false, zoomControl: false, attributionControl: true, tap: true });
    L.control.zoom({ position: 'topright' }).addTo(m);
    const bases = {
      sat: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Imagery © Esri, Maxar, Earthstar Geographics, GIS User Community' }),
      map: L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', { maxZoom: 19, subdomains: 'abcd', attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors © <a href="https://carto.com/attributions">CARTO</a>' }),
      topo: L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 17, subdomains: 'abc', attribution: '© OpenStreetMap contributors, SRTM · style © <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)' })
    };
    let base = bases.sat.addTo(m);
    const ramp = d3.scaleSequential(d3.interpolateRgbBasis(['#e9f4f2', '#8fd3d6', '#f2c46b', '#e5774f', '#a8321a'])).domain([0, 26]).clamp(true);
    const rad = d3.scaleSqrt().domain([0, 26]).range([5, 15]);
    const P2 = { m8: 'P8', m15: 'P15', m21: 'P21', m24: 'P24', m25: 'P25' };
    const ISO = { P8: 'W1', P15: 'W2', P21: 'W3', P24: 'W4', P25: 'W5' };
    const LANDMARK = { m1: 'Water intake', m11: 'ETAP cascade', m12: 'Sewage pipe', m14: 'Confluence', m19: 'As input', m20: 'Confluence', m23: 'Miño · nautical park', m24: 'Mouth · Miño', m25: 'Thermal / mining zone' };
    const ZONE = { alta: 'Upper stream', baixa: 'Lower stream', mino: 'Miño River', termal: 'Thermal / mining zone' };
    const sepId = id => id === 'm25' ? 'm26' : id;
    const course = D.coords.filter(p => p.num <= 22).map(p => [p.lat, p.lon]);
    L.polyline(course, { color: '#ffffff', weight: 6, opacity: .25 }).addTo(m);
    L.polyline(course, { color: '#8fd3d6', weight: 2.5, opacity: .95 }).addTo(m);
    const layer = L.layerGroup().addTo(m);
    const card = document.getElementById('map-card');
    let mode = 'march', selected = null;
    function showCard(p) {
      selected = p.id;
      const mA = D.mar[p.id] ? D.mar[p.id]['75As'] : null, sA = D.sep[sepId(p.id)] ? D.sep[sepId(p.id)]['75As'] : null;
      const isP = P2[p.id];
      card.innerHTML = `<h3>${p.id}${LANDMARK[p.id] ? ' · ' + LANDMARK[p.id] : ''}</h3><p class="zone">${ZONE[p.zone] || ''}</p>
        <div class="vals"><div><b style="color:${mA != null && mA > LIMIT ? '#e5774f' : '#fff'}">${fmt(mA, 1)}</b><span>µg/L As · March</span></div>
        <div><b style="color:${sA != null && sA > LIMIT ? '#e5774f' : '#fff'}">${fmt(sA, 1)}</b><span>µg/L As · September</span></div></div>
        <p class="extra">${mA && sA ? `Change ×${fmt(sA / mA, 2)}` : ''}${isP ? ` · <sup>87</sup>Sr/<sup>86</sup>Sr ${fmt(D.iso[ISO[isP]].ratio, 5)} (12 Mar)` : ''}${p.id === 'm25' ? '<br>September value from the equivalent river point (m26).' : ''}</p>`;
      draw();
    }
    function draw() {
      layer.clearLayers();
      D.coords.forEach(p => {
        const rec = mode === 'march' ? D.mar[p.id] : D.sep[sepId(p.id)];
        const as = rec ? rec['75As'] : null;
        const on = selected === p.id;
        const c = L.circleMarker([p.lat, p.lon], { radius: as != null ? rad(as) : 5, color: on ? '#ffffff' : (P2[p.id] ? '#0c2230' : 'rgba(255,255,255,.85)'), weight: on ? 3 : (P2[p.id] ? 2.4 : 1.2), fillColor: as != null ? ramp(as) : '#999', fillOpacity: .95 });
        c.bindTooltip(`${p.id} · ${fmt(as, 1)} µg/L`, { direction: 'top', offset: [0, -8], className: 'map-tip' });
        c.on('click', () => showCard(p));
        layer.addLayer(c);
        if (LANDMARK[p.id] && ['m1', 'm11', 'm19', 'm24', 'm25'].includes(p.id)) {
          L.tooltip({ permanent: true, direction: 'right', offset: [rad(as || 0) + 4, 0], className: 'map-label' }).setLatLng([p.lat, p.lon]).setContent(LANDMARK[p.id]).addTo(layer);
        }
      });
    }
    draw();
    m.fitBounds(L.latLngBounds(D.coords.map(p => [p.lat, p.lon])).pad(0.18));
    document.querySelectorAll('[data-map]').forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.map; document.querySelectorAll('[data-map]').forEach(o => o.setAttribute('aria-pressed', o === b)); draw();
    }));
    document.querySelectorAll('[data-base]').forEach(b => b.addEventListener('click', () => {
      m.removeLayer(base); base = bases[b.dataset.base].addTo(m); base.bringToBack();
      document.querySelectorAll('[data-base]').forEach(o => o.setAttribute('aria-pressed', o === b));
    }));
    const stops = d3.range(0, 1.01, .1).map(t => ramp(t * 26)).join(',');
    document.getElementById('map-legend').innerHTML = `Dissolved arsenic (µg/L)<div class="ramp" style="background:linear-gradient(90deg,${stops})"></div><div class="ends"><span>0</span><span>10 limit</span><span>26</span></div><div style="margin-top:.45rem;color:rgba(255,255,255,.7)">Circle size = arsenic · dark ring = isotope point</div>`;
    new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { m.invalidateSize(); o.disconnect(); } }).observe(host);
  }

  /* ---------- Explore tabs ---------- */
  const TAB_RENDER = { 'tab-heat': () => heat(), 'tab-pca': () => pca(), 'tab-corr': () => corr() };
  document.querySelectorAll('[role="tab"]').forEach(t => t.addEventListener('click', () => {
    document.querySelectorAll('[role="tab"]').forEach(o => { const on = o === t; o.setAttribute('aria-selected', on); document.getElementById(o.getAttribute('aria-controls')).hidden = !on; });
    if (D) TAB_RENDER[t.getAttribute('aria-controls')]();
  }));

  /* ---------- Supplementary tables ---------- */
  let suppKey = 'S1', suppRows = [], suppCols = [];
  const C2_ELS = ['24Mg', '44Ca', '51V', '55Mn', '54Fe', '59Co', '60Ni', '63Cu', '66Zn', '71Ga', '75As', '78Se', '85Rb', '88Sr', '95Mo', '107Ag', '111Cd', '138Ba', '182W', '203Tl', '208Pb', '209Bi', '238U'];
  const MAT_NAME = { W: 'Water (µg/L)', S: 'Sediment, total', SB: 'Sediment, bioavailable', H: 'Leaves', M: 'Wood', L: 'Earthworms' };
  function buildSupp() {
    if (suppKey === 'S1') {
      suppCols = ['ID', 'Description', ...Object.keys(D.sep.m1)];
      suppRows = Object.keys(D.sep).map(id => [id, D.meta.sep_desc[id] || '', ...Object.keys(D.sep.m1).map(e => D.sep[id][e])]);
      return { caption: 'Table S1 | Waters, 9 September 2026 (µg/L).', lod: D.sep_lod, elStart: 2, note: `LOD row: ${Object.keys(D.sep_lod).map(e => el(e) + ' ' + sig(D.sep_lod[e])).join(' · ')}` };
    }
    if (suppKey === 'S2') {
      const els = Object.keys(D.mar.m1).filter(e => Object.values(D.mar).some(r => r[e] != null)).filter(e => !/La|Ce|Pr|Nd|Sm|Gd|Dy|Hf|Pt|Au|Hg|Th|Sn|Sb|Pd/.test(e));
      suppCols = ['ID', ...els];
      suppRows = Object.keys(D.mar).map(id => [id, ...els.map(e => D.mar[id][e])]);
      return { caption: 'Table S2 | Waters, 2 March 2026 (µg/L). m1–m22 stream, m23–m24 Miño, m25 thermal/mining zone, m26–m27 tap water. Empty: below LOD.', lod: D.mar_lod, elStart: 1 };
    }
    if (suppKey === 'S3') {
      suppCols = ['Sample', 'Point', 'Matrix', ...C2_ELS];
      suppRows = Object.entries(D.c2).map(([k, v]) => [k.startsWith('W') ? 'Water ' + k.slice(1) : k, v.point, MAT_NAME[matOf(k)] || '', ...C2_ELS.map(e => v[e])]);
      return { caption: 'Table S3 | Water, sediment and biota, 12 March 2026. Waters in µg/L; solids in µg/g dry mass (labelled mg/g in the thesis). Empty: below LOD.', elStart: 3 };
    }
    suppCols = ['Sample', 'Point', 'Matrix', '87Sr/86Sr', '2SD'];
    const pt = Object.assign({}, POINT_OF, { S1: 'P8', S2: 'P15', S3: 'P21', S4: 'P24', S5: 'P25' });
    suppRows = Object.entries(D.iso).map(([k, v]) => [k.startsWith('W') ? 'Water ' + k.slice(1) : k, pt[k] || '', MAT_NAME[matOf(k)] || '', v.ratio, v.sd2]);
    return { caption: `Table S4 | ⁸⁷Sr/⁸⁶Sr (mean of 30 cycles, internal 2SD), 12 March 2026. NIST SRM 987: ${fmt(D.srm.measured, 5)} ± ${fmt(D.srm.sd2, 5)} (certified 0.71034 ± 0.00026). Sediment values have poor precision and are not interpreted.`, elStart: 3, iso: true };
  }
  function supplementary() {
    const host = document.getElementById('supp-table'); if (!host) return;
    const meta = buildSupp();
    const head = suppCols.map((c, i) => `<th${i >= meta.elStart ? ' class="r"' : ''}>${i >= meta.elStart && !meta.iso ? `<sup>${c.match(/^\d+/) || ''}</sup>${el(c)}` : c.replace('87Sr/86Sr', '<sup>87</sup>Sr/<sup>86</sup>Sr')}</th>`).join('');
    const body = suppRows.map(r => '<tr>' + r.map((v, i) => {
      if (i < meta.elStart) return `<td>${v}</td>`;
      if (v == null) return '<td class="r"></td>';
      if (meta.iso) return `<td class="r">${fmt(v, 5)}</td>`;
      const col = suppCols[i], lod = meta.lod && meta.lod[col];
      const cls = (lod != null && v < lod) ? 'lt' : (el(col) === 'As' && v > LIMIT && r[2] !== 'Sediment, total' && (suppKey !== 'S3' || r[2].startsWith('Water'))) ? 'hi' : '';
      return `<td class="r"><span class="${cls}">${sig(v)}</span></td>`;
    }).join('') + '</tr>').join('');
    host.innerHTML = `<table class="data"><caption>${meta.caption.replace(/^(Table S\d \|)/, '<b>$1</b>')}</caption><thead><tr>${head}</tr></thead><tbody>${body}</tbody>${meta.note ? `<tfoot><tr><td colspan="${suppCols.length}">${meta.note}</td></tr></tfoot>` : ''}</table>`;
  }
  document.querySelectorAll('[data-supp]').forEach(b => b.addEventListener('click', () => {
    suppKey = b.dataset.supp; document.querySelectorAll('[data-supp]').forEach(o => o.setAttribute('aria-pressed', o === b)); supplementary();
  }));
  const csvBtn = document.getElementById('csv-btn');
  if (csvBtn) csvBtn.addEventListener('click', () => {
    const esc = v => v == null ? '' : (typeof v === 'number' ? String(v) : `"${String(v).replace(/"/g, '""')}"`);
    const csv = [suppCols.map(esc).join(','), ...suppRows.map(r => r.map(esc).join(','))].join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = { S1: 'S1_waters_2026-09-09.csv', S2: 'S2_waters_2026-03-02.csv', S3: 'S3_water_sediment_biota_2026-03-12.csv', S4: 'S4_Sr_isotopes_2026-03-12.csv' }[suppKey];
    document.body.appendChild(a); a.click(); a.remove();
  });
})();
