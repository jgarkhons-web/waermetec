// 3D-Bühne: Three.js mit eigenem Leuchten (Bloom), Hitzeflimmern und Tonwerten. Zeichnet nur, solange die Bühne im Bild ist.
window.Buehne = (canvas, { maxDpr = 2, sicht = 26, klein = false } = {}) => {
  const T = window.THREE; let r;
  try { r = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' }); } catch { return null; }
  if (!r.extensions.has('EXT_color_buffer_float') && !r.extensions.has('EXT_color_buffer_half_float')) { r.dispose(); return null; }
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NoToneMapping; r.outputColorSpace = T.LinearSRGBColorSpace; r.autoClear = true;
  const szene = new T.Scene(), kamera = new T.PerspectiveCamera(sicht, 1, .05, 200);
  const studio = (flaechen, grund) => {
    const s = new T.Scene(); s.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ color: grund, side: T.BackSide })));
    for (const [p, g, k, f = 0xffffff] of flaechen) { const m = new T.Mesh(new T.PlaneGeometry(...g), new T.MeshBasicMaterial({ color: new T.Color(f).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); }
    const g = new T.PMREMGenerator(r); szene.environment = g.fromScene(s, .03).texture; g.dispose();
  };
  // Nachbearbeitung
  const ziel = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, ...o }), bild0 = ziel({ depthBuffer: true, samples: klein ? 2 : 4 }), STUFEN = 5, ab = [], auf = [];
  for (let i = 0; i < STUFEN; i++) { ab.push(ziel()); auf.push(ziel()); }
  const flach = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), blatt = new T.Mesh(new T.PlaneGeometry(2, 2)); blatt.frustumCulled = false; const nur = new T.Scene(); nur.add(blatt);
  const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', stoff = (u, f) => new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + f, depthTest: false, depthWrite: false });
  const runter = stoff({ t: { value: null }, d: { value: new T.Vector2() }, erst: { value: 0 } }, `uniform sampler2D t; uniform vec2 d; uniform float erst;
    vec3 h(vec2 o){ vec3 c=min(texture2D(t,v+o*d).rgb,vec3(24.)); if(erst>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.75,1.9,l); c/=1.+l*.04; } return c; }
    void main(){ gl_FragColor=vec4((h(vec2(0.))*4.+h(vec2(-1.,-1.))+h(vec2(1.,-1.))+h(vec2(-1.,1.))+h(vec2(1.,1.)))/8.,1.); }`);
  const hoch = stoff({ t: { value: null }, u: { value: null }, d: { value: new T.Vector2() } }, `uniform sampler2D t,u; uniform vec2 d; void main(){ vec3 c=vec3(0.);
    c+=texture2D(t,v+d*vec2(-1.,0.)).rgb+texture2D(t,v+d*vec2(1.,0.)).rgb+texture2D(t,v+d*vec2(0.,-1.)).rgb+texture2D(t,v+d*vec2(0.,1.)).rgb; c+=2.*(texture2D(t,v+d*vec2(-.5,.5)).rgb+texture2D(t,v+d*vec2(.5,.5)).rgb+texture2D(t,v+d*vec2(-.5,-.5)).rgb+texture2D(t,v+d*vec2(.5,-.5)).rgb);
    gl_FragColor=vec4(texture2D(u,v).rgb+c/12.*.95,1.); }`);
  const P = { t: { value: null }, g: { value: null }, zeit: { value: 0 }, herd: { value: new T.Vector3(.5, .5, 0) }, flimmern: { value: 0 }, blitz: { value: 0 }, hell: { value: 1 }, glanz: { value: .16 }, format: { value: 1 } };
  const ende = stoff(P, `uniform sampler2D t,g; uniform float zeit,flimmern,blitz,hell,glanz,format; uniform vec3 herd;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    void main(){ vec2 q=v; vec2 a=(v-herd.xy)*vec2(format,1.); a.y-=herd.z*.35; float m=flimmern*exp(-dot(a,a)/(herd.z*herd.z+1e-4)*1.4);
      q+=m*herd.z*.0006*vec2(sin(v.y*92.-zeit*7.)+sin(v.y*51.+v.x*38.-zeit*4.6),cos(v.x*74.+zeit*3.1-v.y*33.));
      vec3 c=texture2D(t,q).rgb+texture2D(g,q).rgb*glanz; c+=blitz*vec3(3.4,1.9,.8)*(1.+blitz*2.);
      vec2 w=(v-.5); c*=1.-dot(w,w)*.55; c=aces(c*hell); c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));
      c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/160.; gl_FragColor=vec4(c,1.); }`);
  const pass = (m, z) => { blatt.material = m; r.setRenderTarget(z); r.render(nur, flach); };
  const male = () => {
    r.setRenderTarget(bild0); r.render(szene, kamera); const s = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; let q = bild0;
    ab.forEach((z, i) => { runter.uniforms.t.value = q.texture; runter.uniforms.erst.value = i ? 0 : 1; runter.uniforms.d.value.set(1 / q.width, 1 / q.height); pass(runter, z); q = z; });
    for (let i = STUFEN - 2; i >= 0; i--) { hoch.uniforms.t.value = q.texture; hoch.uniforms.u.value = ab[i].texture; hoch.uniforms.d.value.set(1 / q.width, 1 / q.height); pass(hoch, auf[i]); q = auf[i]; }
    P.t.value = bild0.texture; P.g.value = q.texture; pass(ende, null); r.shadowMap.autoUpdate = s;
  };
  // Auflösung: scharf starten, bei anhaltend langsamen Bildern stufenweise senken
  let stufe = 1, langsam = 0, letzte = 0, rahmen = 0, sichtbar = true, w = 0, h = 0;
  const b = { r, szene, kamera, studio, P, male, zeichne: null, fest: false, get stufe() { return stufe; } };
  const groesse = () => {
    w = canvas.clientWidth; h = canvas.clientHeight; if (!w || !h) return; r.setPixelRatio(Math.min(Math.max(devicePixelRatio || 1, 1.25), maxDpr) * stufe); r.setSize(w, h, false);
    let x = canvas.width, y = canvas.height; bild0.setSize(x, y); for (let i = 0; i < STUFEN; i++) { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); ab[i].setSize(x, y); auf[i].setSize(x, y); }
    P.format.value = w / h; kamera.aspect = w / h; kamera.updateProjectionMatrix(); b.beiGroesse?.(w, h);
  };
  const bild = t => {
    rahmen = 0; if (!sichtbar || document.hidden || b.fest) { letzte = 0; return; }
    const d = t - letzte; if (letzte && d < 400) { langsam = d > 25 ? langsam + 1 : Math.max(0, langsam - 2); if (langsam > 12 && stufe > .45) { stufe = Math.max(.45, stufe - .18); langsam = 0; groesse(); } }
    letzte = t; b.zeichne?.(t); male(); canvas.classList.add('bereit'); wecke();
  };
  function wecke() { if (!rahmen && !b.fest) rahmen = requestAnimationFrame(bild); }
  b.wecke = wecke; b.groesse = groesse;
  new ResizeObserver(() => { groesse(); if (b.fest) male(); else wecke(); }).observe(canvas);
  new IntersectionObserver(([e]) => { sichtbar = e.isIntersecting; if (sichtbar) wecke(); }).observe(canvas);
  document.addEventListener('visibilitychange', wecke); return b;
};
