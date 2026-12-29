// Drehbares 3D-Haus aus fertig berechneten Bildern (blender/haus.py). BLICK, DREH und der Abstand am Handy müssen dort gleich sein.
const haus3d = async kasten => {
  const leinwand = kasten.querySelector('canvas'), g = leinwand.getContext('2d'), alt = document.createElement('canvas'), ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches, handy = matchMedia('(max-width:700px)').matches;
  const BLICK = { haus: [.75, 2.1, .6, 20.5, .36, 1.33], solar: [-.3, 4.1, 1.8, 10, .34, 1.08], speicher: [1.1, 1.38, 1.1, 5.6, -.04, 1.42], waermepumpe: [4.3, 1.1, 1.7, 7.6, .08, 1.36] };
  const DREH = { haus: [-.42, 1.08, 41], solar: [0, .7, 15], speicher: [-.32, .24, 15], waermepumpe: [-.22, .6, 15] };
  const ORT = { solar: [[-.3, 4.1, 1.8]], speicher: [[.95, 1, 1.05], [.95, 1.8, .95]], waermepumpe: [[5.8, .6, 1.9], [2.9, .9, 1.4]] };
  // Energie unterwegs: Punkte laufen über die Leitungen
  const gelb = '#ffc31a', rot = '#ff3b30', wege = [
    { p: [[-3, 4.12, 2.52], [.72, 4.12, 2.52], [.72, 3.32, 3.5], [.72, 2.8, 1.05], [.72, 2.15, 1.05]], f: gelb, tag: 1, nacht: 0, wo: 'solar speicher' }, { p: [[.95, 1.72, 1.05], [.95, 1.02, 1.05]], f: gelb, tag: 1, nacht: -1, wo: 'speicher' },
    { p: [[1, 1.95, .95], [1.42, 1.95, .95], [1.42, 2.48, .95], [-1.4, 2.48, 1.2], [-1.4, 2.1, 2.8]], f: gelb, tag: 1, nacht: 1, wo: 'speicher' }, { p: [[1.42, 2.4, .95], [3.55, 2.4, 1.1], [3.55, .3, 1.9], [5.2, .3, 1.9]], f: gelb, tag: 1, nacht: 1, wo: 'waermepumpe' },
    { p: [[5.1, .58, 1.75], [3.4, .58, 1.7], [3.4, 1.6, 1.7], [2.95, 2.49, 1.4], [-1.4, 2.6, 1.6], [-1.4, .7, 2.9]], f: rot, tag: 1, nacht: 1, wo: 'waermepumpe' }];
  for (const w of wege) { w.l = [0]; w.p.slice(1).forEach((b, i) => w.l.push(w.l[i] + Math.hypot(...b.map((x, j) => x - w.p[i][j])))); }
  const ort = (w, s) => { s = (s % 1 + 1) % 1 * w.l.at(-1); const i = w.l.findIndex(x => x > s), t = (s - w.l[i - 1]) / (w.l[i] - w.l[i - 1]); return w.p[i].map((x, j) => w.p[i - 1][j] + (x - w.p[i - 1][j]) * t); };

  const serien = {}, zahl = f => handy ? (DREH[f][2] + 1) / 2 : DREH[f][2], platz = f => (soll - DREH[f][0]) / (DREH[f][1] - DREH[f][0]) * (zahl(f) - 1);
  const hole = (f, a) => serien[a + f] ||= Array.from({ length: zahl(f) }, () => null);
  const lade = async (f, a) => {   // erst das sichtbare Bild, dann grob, dann alle dazwischen
    const s = hole(f, a), eins = i => new Promise((ja, nein) => { if (s[i]) return ja(); const b = new Image(); b.onload = () => { s[i] = b; los(); ja(); }; b.onerror = nein; b.src = `assets/dreh/${handy ? 'm' : ''}${a}${f}-${String(i).padStart(2, '0')}.webp`; });
    await eins(Math.round(platz(f))); if (ruhig && s.los) return; s.los ||= (async () => { const r = s.map((_, i) => i).sort((x, y) => (x % 4 > 0) + (x % 2) - (y % 4 > 0) - (y % 2)); for (let i = 0; i < r.length; i += 4) await Promise.allSettled(r.slice(i, i + 4).map(eins)); })();
  };
  let fokus = 'haus', nacht = '', gezeigt = null, soll = BLICK.haus[4], ist = soll, faul = 0, blende = 0, sicht = false, bild = 0, vor = 0;
  const auge = (p, w, b, h, m) => {   // Punkt im Haus -> Punkt auf der Leinwand
    const [x, y, z, d, , n] = BLICK[gezeigt.f], e = d * (handy ? 1.45 * 1.05 : 1), v = [Math.sin(n) * Math.sin(w), Math.cos(n), Math.sin(n) * Math.cos(w)], q = [p[0] - x - v[0] * e, p[1] - y - v[1] * e, p[2] - z - v[2] * e];
    const re = [Math.cos(w), 0, -Math.sin(w)], ho = [-Math.cos(n) * Math.sin(w), Math.sin(n), -Math.cos(n) * Math.cos(w)], mal = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2], t = -mal(q, v), k = m / 2 / Math.tan(16 * Math.PI / 180) / t;
    return [b / 2 + mal(q, re) * k, h / 2 - mal(q, ho) * k, k];
  };
  const male = dt => {
    const B = leinwand.width, H = leinwand.height, s = hole(fokus, nacht), [v, e] = DREH[fokus]; ist += (soll - ist) * (ruhig || !dt ? 1 : 1 - Math.exp(-dt * 7));
    let n = -1; const i = (ist - v) / (e - v) * (s.length - 1); s.forEach((b, j) => { if (b && (n < 0 || Math.abs(j - i) < Math.abs(n - i))) n = j; });
    if (n >= 0) {
      if (gezeigt && (gezeigt.f !== fokus || gezeigt.a !== nacht)) { alt.width = B; alt.height = H; alt.getContext('2d').drawImage(leinwand, 0, 0); blende = ruhig ? 0 : 1; }
      gezeigt = { f: fokus, a: nacht, w: v + n * (e - v) / (s.length - 1), b: s[n] };
    }
    if (!gezeigt) return; const b = gezeigt.b, m = Math.max(B / b.width, H / b.height), hoch = b.height * m; gezeigt.hoch = hoch; g.globalAlpha = 1; g.drawImage(b, (B - b.width * m) / 2, (H - hoch) / 2, b.width * m, hoch);
    const uhr = ruhig ? .1 : performance.now() / 1000;
    for (const w of wege) { const an = gezeigt.a ? w.nacht : w.tag; if (!an || gezeigt.f !== 'haus' && !w.wo.includes(gezeigt.f)) continue; const l = w.l.at(-1), z = Math.max(3, Math.round(l / .42)); g.fillStyle = w.f; g.shadowColor = w.f;
      for (let i = 0; i < z; i++) { const o = ort(w, i / z + uhr * an * .8 / l); if ((gezeigt.f === 'haus' || gezeigt.f === 'solar') && !(o[0] > 4 || o[2] > 2.5 && o[1] > 3.2)) continue;   // von außen nur, was nicht im Haus steckt
        const [x, y, k] = auge(o, gezeigt.w, B, H, hoch); g.shadowBlur = k * .09; g.beginPath(); g.arc(x, y, Math.max(1.5, k * .032), 0, 7); g.fill(); } }
    g.shadowBlur = 0; if (blende > 0) { g.globalAlpha = blende; g.drawImage(alt, 0, 0); g.globalAlpha = 1; blende -= dt * 2.2; }
  };
  const lauf = t => { bild = 0; if (!sicht || document.hidden) return; const dt = Math.min(.05, (t - vor) / 1000); vor = t; if ((faul += dt) > 4 && fokus === 'haus') soll += (.33 + Math.sin((faul - 4) * .25) * .6 - soll) * dt * .5; male(dt); bild = requestAnimationFrame(lauf); };
  const los = () => { if (ruhig) male(0); else if (!bild && sicht) { vor = performance.now(); bild = requestAnimationFrame(lauf); } };
  const dreh = x => { const [v, e] = DREH[fokus]; faul = 0; soll = Math.min(e, Math.max(v, soll - x)); if (ruhig) lade(fokus, nacht); los(); };
  const wechsel = () => lade(fokus, nacht).catch(() => {});

  await lade('haus', '');
  new ResizeObserver(() => { const r = Math.min(devicePixelRatio, 2); if (!leinwand.clientWidth) return; leinwand.width = leinwand.clientWidth * r; leinwand.height = leinwand.clientHeight * r; blende = 0; male(0); }).observe(leinwand);
  // Beim schnellen Scrollen kommen mehrere Meldungen auf einmal, nur die letzte gilt.
  new IntersectionObserver(l => { sicht = l.at(-1).isIntersecting; los(); }).observe(leinwand); document.addEventListener('visibilitychange', los);
  let zug = null; leinwand.onpointerdown = e => { zug = [e.clientX, 0]; leinwand.setPointerCapture(e.pointerId); };
  leinwand.onpointermove = e => { if (!zug) return; const x = e.clientX - zug[0]; zug = [e.clientX, zug[1] + Math.abs(x)]; dreh(x * (DREH[fokus][1] - DREH[fokus][0]) / leinwand.clientWidth * 1.5); };
  leinwand.onpointercancel = () => { zug = null; };
  leinwand.onpointerup = e => {   // Antippen: das nächste Gerät zeigen
    if (zug && zug[1] < 6 && gezeigt) { const r = leinwand.getBoundingClientRect(), m = leinwand.width / r.width, px = (e.clientX - r.left) * m, py = (e.clientY - r.top) * m;
      const [weg, teil] = Object.entries(ORT).flatMap(([t, l]) => l.map(p => { const [x, y, k] = auge(p, gezeigt.w, leinwand.width, leinwand.height, gezeigt.hoch); return [Math.hypot(x - px, y - py) / k / (t === 'solar' ? 2.4 : 1), t]; })).sort((a, b) => a[0] - b[0])[0];
      if (weg < 1) kasten.dispatchEvent(new CustomEvent('teil', { detail: teil })); } zug = null; };
  leinwand.onkeydown = e => { const x = { ArrowLeft: .12, ArrowRight: -.12 }[e.key]; if (x) { e.preventDefault(); dreh(x); } };
  return { zeig: f => { if (f !== fokus) { fokus = f; soll = ist = BLICK[f][4]; faul = 0; } wechsel(); los(); }, abend: a => { nacht = a ? 'n' : ''; } };
};
