// Drehbares 3D-Haus aus fertig berechneten Bildern (blender/haus.py). Unter jedem Bild hängt seine Tiefe,
// daraus rechnet die Grafikkarte jede Stellung dazwischen aus. BLICK, DREH und der Abstand am Handy müssen in haus.py gleich sein.
const haus3d = async (kasten, start) => {
  const leinwand = kasten.querySelector('canvas'), ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches, handy = matchMedia('(max-width:700px)').matches, fern = handy ? 1.45 * 1.05 : 1;
  const BLICK = { haus: [.75, 2.1, .6, 20.5, .36, 1.33], solar: [-.3, 4.1, 1.8, 10, .34, 1.08], speicher: [1.1, 1.38, 1.1, 5.6, -.04, 1.42], waermepumpe: [4.3, 1.1, 1.7, 7.6, .08, 1.36] };
  const DREH = { haus: [-.42, 1.08, 21], solar: [0, .7, 15], speicher: [-.32, .24, 15], waermepumpe: [-.22, .6, 15] };
  const ORT = { solar: [[-.3, 4.1, 1.8]], speicher: [[.95, 1, 1.05], [.95, 1.8, .95]], waermepumpe: [[5.8, .6, 1.9], [2.9, .9, 1.4]] };
  // Energie unterwegs: Punkte laufen über die Leitungen
  const gelb = [1, .76, .1], rot = [1, .23, .19], wege = [
    { p: [[-3, 4.12, 2.52], [.72, 4.12, 2.52], [.72, 3.32, 3.5], [.72, 2.8, 1.05], [.72, 2.15, 1.05]], f: gelb, tag: 1, nacht: 0, wo: 'solar speicher' }, { p: [[.95, 1.72, 1.05], [.95, 1.02, 1.05]], f: gelb, tag: 1, nacht: -1, wo: 'speicher' },
    { p: [[1, 1.95, .95], [1.42, 1.95, .95], [1.42, 2.48, .95], [-1.4, 2.48, 1.2], [-1.4, 2.1, 2.8]], f: gelb, tag: 1, nacht: 1, wo: 'speicher' }, { p: [[1.42, 2.4, .95], [3.55, 2.4, 1.1], [3.55, .3, 1.9], [5.2, .3, 1.9]], f: gelb, tag: 1, nacht: 1, wo: 'waermepumpe' },
    { p: [[5.1, .58, 1.75], [3.4, .58, 1.7], [3.4, 1.6, 1.7], [2.95, 2.49, 1.4], [-1.4, 2.6, 1.6], [-1.4, .7, 2.9]], f: rot, tag: 1, nacht: 1, wo: 'waermepumpe' }];
  for (const w of wege) { w.l = [0]; w.p.slice(1).forEach((b, i) => w.l.push(w.l[i] + Math.hypot(...b.map((x, j) => x - w.p[i][j])))); }
  const ort = (w, s) => { s = (s % 1 + 1) % 1 * w.l.at(-1); const i = w.l.findIndex(x => x > s), t = (s - w.l[i - 1]) / (w.l[i] - w.l[i - 1]); return w.p[i].map((x, j) => w.p[i - 1][j] + (x - w.p[i - 1][j]) * t); };

  const g = leinwand.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!g) throw Error('WebGL fehlt');
  const TAN = Math.tan(16 * Math.PI / 180);
  let haus, punkte;
  const aufbau = () => {
    const prog = (v, f) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const x = g.createShader(t); g.shaderSource(x, '#version 300 es\nprecision highp float;' + s); g.compileShader(x); g.attachShader(p, x); } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name; u[n] = g.getUniformLocation(p, n); } return { p, u }; };
    haus = prog(`out vec2 q;uniform vec4 lage;void main(){vec2 v=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(v,0,1);q=v*lage.xy+lage.zw;}`,
      // q: Blickrichtung (Tangenten). Je Nachbarbild wird die Stelle gesucht, die nach der Drehung hier landet.
      `in vec2 q;out vec4 aus;uniform sampler2D A,B;uniform mat3 ra,rb;uniform vec3 ta,tb;uniform vec2 rand;uniform float na,misch,deck;
      vec2 uv(vec2 p){return clamp(p/rand*.5+.5,.002,.998);}
      float tiefe(sampler2D s,vec2 p){vec2 u=uv(p);return textureLod(s,vec2(u.x,(1.-u.y)/3.+2./3.),0.).r/na;}
      vec3 farbe(sampler2D s,vec2 p){vec2 u=uv(p);return textureLod(s,vec2(u.x,(1.-u.y)*2./3.),0.).rgb;}
      vec4 hole(sampler2D s,mat3 r,vec3 t,vec2 p){vec3 z;float d=0.;for(int i=0;i<4;i++){d=tiefe(s,p);z=r*vec3(p,-1)+t*d;p+=q-z.xy/-z.z;}d=tiefe(s,p);z=r*vec3(p,-1)+t*d;vec2 e=(q-z.xy/-z.z)/rand,o=max(abs(p)-rand,0.)/rand;return vec4(p,d/max(-z.z,.01),min(dot(e,e)*2e5+dot(o,o)*2e4,30.));}
      vec2 dort(mat3 r,vec3 t,float d){vec3 z=transpose(r)*(vec3(q,-1)-t*d);return z.xy/-z.z;}
      vec4 besser(vec4 a,vec4 b){return b.w<a.w-.5||(b.w<a.w+.5&&b.z>a.z)?b:a;}
      void main(){vec4 a=hole(A,ra,ta,q),b=hole(B,rb,tb,q);vec4 n=besser(a,b);   // zweiter Anlauf von der Stelle aus, die das andere Bild gefunden hat
      a=besser(a,hole(A,ra,ta,dort(ra,ta,n.z)));b=besser(b,hole(B,rb,tb,dort(rb,tb,n.z)));float x=misch;
      float fa=(1.-x)*exp(-a.w),fb=x*exp(-b.w),u=(a.z-b.z)*na*14.;fa*=exp(clamp(u,-9.,0.));fb*=exp(clamp(-u,-9.,0.));fa+=1e-7*(1.-x);fb+=1e-7*x;
      aus=vec4((farbe(A,a.xy)*fa+farbe(B,b.xy)*fb)/(fa+fb),deck);}`);
    punkte = prog(`in vec3 o;in vec3 c;out vec3 f;uniform vec2 gr;void main(){gl_Position=vec4(o.xy,0,1);gl_PointSize=o.z;f=c;}`.replace('uniform vec2 gr;', ''), `in vec3 f;out vec4 aus;uniform float deck;void main(){float r=length(gl_PointCoord-.5)*2.;float k=smoothstep(.42,.32,r)+.45*pow(max(0.,1.-r),2.);aus=vec4(f,min(k,1.)*deck);}`);
    punkte.o = g.getAttribLocation(punkte.p, 'o'); punkte.c = g.getAttribLocation(punkte.p, 'c'); punkte.b = g.createBuffer(); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA); g.enable(g.BLEND);
  };
  aufbau();

  // Laden: erst das sichtbare Bild, dann grob, dann die dazwischen. Auf der Grafikkarte liegen nur die Bilder rund um die Stellung.
  const serien = {}, HALTEN = handy ? 8 : 14, zahl = f => handy && f !== 'haus' ? (DREH[f][2] + 1) / 2 : DREH[f][2], stelle = (f, w) => (w - DREH[f][0]) / (DREH[f][1] - DREH[f][0]) * (zahl(f) - 1);
  const serie = (f, a) => serien[a + f] ||= { f, a, l: Array.from({ length: zahl(f) }, () => ({})) };
  const nochmal = async (u, n = 0) => { try { return await fetch(u); } catch (e) { if (n > 4) throw e; await new Promise(r => setTimeout(r, 500 * 2 ** n)); return nochmal(u, n + 1); } };   // schlechtes Netz
  const lade = async (f, a) => {
    const s = serie(f, a), eins = i => s.l[i].holt ||= nochmal(`assets/dreh/${handy ? 'm' : ''}${a}${f}-${String(i).padStart(2, '0')}.webp`).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => { s.l[i].datei = b; los(); }).catch(e => { s.l[i].holt = null; throw e; });
    await eins(Math.round(stelle(f, soll))); s.rest ||= (async () => { const r = s.l.map((_, i) => i).sort((x, y) => (x % 4 > 0) + (x % 2) - (y % 4 > 0) - (y % 2)); for (let i = 0; i < r.length; i += 5) await Promise.allSettled(r.slice(i, i + 5).map(eins)); s.l.some(x => !x.datei) && (s.rest = null); })();
  };
  let dran = 0, takt = 0;
  const entpacke = async (x) => { if (x.bild || x.tex || dran > 1 || !x.datei) return; dran++; try { x.bild = await createImageBitmap(x.datei); los(); } catch { x.datei = null; } dran--; };
  const aufKarte = x => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, x.bild); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); x.bild.close(); x.bild = null; x.tex = t; };
  const paar = (s, w) => {   // die nächsten fertigen Bilder links und rechts, nebenbei die Umgebung vorbereiten
    const i = stelle(s.f, w), nach = s.l.map((_, j) => j).sort((a, b) => Math.abs(a - i) - Math.abs(b - i)); const neu = nach.slice(0, HALTEN / 2).find(j => s.l[j].bild); if (neu !== undefined) aufKarte(s.l[neu]);
    nach.slice(0, HALTEN / 2).forEach(j => entpacke(s.l[j])); let a = -1, b = -1; for (const j of nach) if (s.l[j].tex) { if (j <= i && a < 0) a = j; if (j > i && b < 0) b = j; } if (a < 0) a = b; if (b < 0) b = a; if (a < 0) return null;
    s.l[a].zeit = s.l[b].zeit = ++takt; return [a, b, a === b ? 0 : Math.min(1, Math.max(0, (i - a) / (b - a)))];
  };
  const raeume = () => { const t = Object.values(serien).flatMap(s => s.l).filter(x => x.tex).sort((a, b) => (b.zeit || 0) - (a.zeit || 0)); t.slice(HALTEN).forEach(x => { g.deleteTexture(x.tex); x.tex = null; }); };

  // Kamera: Achsen rechts, hoch, zurück und Ort
  const kamera = (f, w) => { const [x, y, z, d, , h] = BLICK[f], e = d * fern, v = [Math.sin(h) * Math.sin(w), Math.cos(h), Math.sin(h) * Math.cos(w)]; return { r: [Math.cos(w), 0, -Math.sin(w)], u: [-Math.cos(h) * Math.sin(w), Math.sin(h), -Math.cos(h) * Math.cos(w)], v, o: [x + v[0] * e, y + v[1] * e, z + v[2] * e] }; };
  const mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], minus = (a, b) => a.map((x, i) => x - b[i]);
  const sicht = (b, h, f, zoom) => { const iw = handy ? 720 / 756 : 5 / 3, r = b / h, e = (r > iw ? TAN * iw / r : TAN) / zoom; return [e * r, e, 0, 0, TAN * iw, TAN]; };   // wie object-fit:cover
  const auge = (p, k, m, b, h) => { const q = minus(p, k.o), t = -mal(q, k.v); return [(mal(q, k.r) / t - m[2]) / m[0], (mal(q, k.u) / t - m[3]) / m[1], h / 2 / m[1] / t]; };
  const schicht = (s, w, zoom, deck) => {
    const p = paar(s, w); if (!p) return null; const B = leinwand.width, H = leinwand.height, k = kamera(s.f, w), m = sicht(B, H, s.f, zoom.z), [v, e] = DREH[s.f];
    if (zoom.z !== 1) { const c = auge(ORT[zoom.ziel || 'solar'][0], k, sicht(B, H, s.f, 1), B, H), grund = sicht(B, H, s.f, 1), n = 1 - 1 / zoom.z; m[2] = c[0] * grund[0] * n * .8; m[3] = c[1] * grund[1] * n * .8; }
    g.useProgram(haus.p); g.uniform4f(haus.u.lage, m[0], m[1], m[2], m[3]); g.uniform2f(haus.u.rand, m[4], m[5]); g.uniform1f(haus.u.na, .3 * BLICK[s.f][3] * fern); g.uniform1f(haus.u.misch, p[2]); g.uniform1f(haus.u.deck, deck);
    [['A', 'ra', 'ta', p[0]], ['B', 'rb', 'tb', p[1]]].forEach(([n, r, t, i], j) => { const c = kamera(s.f, v + i * (e - v) / (s.l.length - 1)), a = [k.r, k.u, k.v], x = minus(c.o, k.o); g.uniformMatrix3fv(haus.u[r], false, [c.r, c.u, c.v].flatMap(y => a.map(z => mal(y, z)))); g.uniform3fv(haus.u[t], a.map(z => mal(x, z))); g.activeTexture(g.TEXTURE0 + j); g.bindTexture(g.TEXTURE_2D, s.l[i].tex); g.uniform1i(haus.u[n], j); });
    g.drawArrays(g.TRIANGLES, 0, 3);
    const l = [], uhr = ruhig ? .1 : performance.now() / 1000, aussen = s.f === 'haus' || s.f === 'solar';
    for (const x of wege) { const an = s.a ? x.nacht : x.tag; if (!an || s.f !== 'haus' && !x.wo.includes(s.f)) continue; const la = x.l.at(-1), z = Math.max(3, Math.round(la / .42));
      for (let i = 0; i < z; i++) { const o = ort(x, i / z + uhr * an * .8 / la); if (aussen && !(o[0] > 4 || o[2] > 2.5 && o[1] > 3.2)) continue;   // von außen nur, was nicht im Haus steckt
        const [a, b, c] = auge(o, k, m, B, H); l.push(a, b, Math.min(60, Math.max(7, c * .17)), ...x.f); } }
    if (l.length) { g.useProgram(punkte.p); g.uniform1f(punkte.u.deck, deck); g.bindBuffer(g.ARRAY_BUFFER, punkte.b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(l), g.DYNAMIC_DRAW); g.enableVertexAttribArray(punkte.o); g.enableVertexAttribArray(punkte.c); g.vertexAttribPointer(punkte.o, 3, g.FLOAT, false, 24, 0); g.vertexAttribPointer(punkte.c, 3, g.FLOAT, false, 24, 12); g.drawArrays(g.POINTS, 0, l.length / 6); g.disableVertexAttribArray(punkte.o); g.disableVertexAttribArray(punkte.c); }
    return k;
  };

  let fokus = start, nacht = '', jetzt = null, alt = null, blende = 1, soll = BLICK[start][4], ist = soll, schwung = 0, faul = 0, zeigt = false, bild = 0, vor = 0, zug = null, tot = false, schaerfe = Math.min(devicePixelRatio, 2), lang = 0;
  const weich = x => x * x * (3 - 2 * x);
  const male = dt => {
    const B = leinwand.width, H = leinwand.height; if (!B || tot) return; g.viewport(0, 0, B, H);
    if (!zug && Math.abs(schwung) > .001) { soll += schwung * dt; schwung *= Math.exp(-dt * 3.2); const [v, e] = DREH[fokus]; if (soll < v || soll > e) { soll = Math.min(e, Math.max(v, soll)); schwung = 0; } }
    ist += (soll - ist) * (ruhig || !dt ? 1 : 1 - Math.exp(-dt * 16));
    const s = serie(fokus, nacht); if (jetzt !== s && paar(s, ist)) { if (jetzt) { alt = { s: jetzt, w: jetzt.f === fokus ? ist : jetzt.w ?? ist }; blende = ruhig ? 1 : 0; } jetzt = s; }
    if (!jetzt) return; if (jetzt.f === fokus) jetzt.w = ist; blende = Math.min(1, blende + dt / .7); const b = weich(blende), nur = alt && alt.s.f === jetzt.f;
    if (alt && blende < 1) schicht(alt.s, nur ? ist : alt.w, nur || jetzt.f === 'haus' ? { z: 1 } : { z: 1 + .5 * b, ziel: jetzt.f }, 1); else alt = null;
    schicht(jetzt, jetzt.w, { z: 1 }, alt ? b : 1); raeume();
  };
  const groesse = () => { const b = leinwand.clientWidth * schaerfe | 0, h = leinwand.clientHeight * schaerfe | 0; if (b && (b !== leinwand.width || h !== leinwand.height)) { leinwand.width = b; leinwand.height = h; male(0); } };
  const lauf = t => { bild = 0; if (!zeigt || document.hidden) return;
    lang = t - vor > 26 ? lang + 1 : Math.max(0, lang - 1); if (lang > 30 && schaerfe > .8) { schaerfe *= .75; lang = 0; groesse(); }   // schwaches Handy: lieber etwas weicher als ruckeln
    const dt = Math.min(.05, (t - vor) / 1000); vor = t; faul += dt; if (!zug && faul > 4 && fokus === 'haus') soll += (.33 + Math.sin((faul - 4) * .3) * .6 - soll) * dt * .6; male(dt); bild = requestAnimationFrame(lauf); };
  const los = () => { if (ruhig) requestAnimationFrame(() => male(0)); else if (!bild && zeigt) { vor = performance.now(); bild = requestAnimationFrame(lauf); } };
  const dreh = x => { const [v, e] = DREH[fokus]; faul = 0; soll = Math.min(e, Math.max(v, soll - x)); los(); };

  await lade(start, '');
  new ResizeObserver(groesse).observe(leinwand);
  // Beim schnellen Scrollen kommen mehrere Meldungen auf einmal, nur die letzte gilt.
  new IntersectionObserver(l => { zeigt = l.at(-1).isIntersecting; los(); }).observe(leinwand); document.addEventListener('visibilitychange', los);
  // Handys nehmen Seiten im Hintergrund manchmal die Grafik weg. Dann neu aufbauen.
  leinwand.addEventListener('webglcontextlost', e => { e.preventDefault(); tot = true; }); leinwand.addEventListener('webglcontextrestored', () => { Object.values(serien).forEach(s => s.l.forEach(x => { x.tex = null; })); aufbau(); tot = false; los(); });
  const jeWeg = () => (DREH[fokus][1] - DREH[fokus][0]) / leinwand.clientWidth * 1.3;
  leinwand.onpointerdown = e => { if (zug) return; zug = { id: e.pointerId, x: e.clientX, t: e.timeStamp, weg: 0 }; schwung = 0; leinwand.setPointerCapture(e.pointerId); };
  leinwand.onpointermove = e => { if (zug?.id !== e.pointerId) return; const x = e.clientX - zug.x, t = Math.max(1, e.timeStamp - zug.t); zug.x = e.clientX; zug.t = e.timeStamp; zug.weg += Math.abs(x); schwung = schwung * .6 - x * jeWeg() / t * 1000 * .4; dreh(x * jeWeg()); };
  leinwand.onpointercancel = () => { zug = null; };
  leinwand.onpointerup = e => {   // Antippen: das nächste Gerät zeigen
    if (zug?.id !== e.pointerId) return; const z = zug; zug = null; if (ruhig || e.timeStamp - z.t > 80) schwung = 0; if (z.weg > 8 || !jetzt) return; schwung = 0;
    const r = leinwand.getBoundingClientRect(), B = leinwand.width, H = leinwand.height, k = kamera(jetzt.f, jetzt.w), m = sicht(B, H, jetzt.f, 1), px = ((e.clientX - r.left) / r.width * 2 - 1) * B / 2, py = (1 - (e.clientY - r.top) / r.height * 2) * H / 2;
    const [weg, teil] = Object.entries(ORT).flatMap(([t, l]) => l.map(p => { const [x, y, c] = auge(p, k, m, B, H); return [Math.hypot(x * B / 2 - px, y * H / 2 - py) / c / (t === 'solar' ? 2.4 : 1), t]; })).sort((a, b) => a[0] - b[0])[0];
    if (weg < 1) kasten.dispatchEvent(new CustomEvent('teil', { detail: teil }));
  };
  leinwand.onkeydown = e => { const x = { ArrowLeft: .12, ArrowRight: -.12 }[e.key]; if (x) { e.preventDefault(); schwung = 0; dreh(x); } };
  return { zeig: f => { if (f !== fokus) { if (jetzt) jetzt.w = ist; fokus = f; soll = ist = BLICK[f][4]; schwung = faul = 0; } lade(fokus, nacht).catch(() => {}); los(); }, abend: a => { nacht = a ? 'n' : ''; } };
};
