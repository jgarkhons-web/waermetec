// Aufgeschnittene Therme: Stellung aller Teile als Funktion der Scrollstelle t. Einheit 10 cm, y = oben, z = zum Betrachter.
window.Kessel = async (canvas, { klein = false } = {}) => {
  const T = THREE, M = window.THERME, I = M.info, { PI, sin, cos, min, max, abs, exp, hypot } = Math, G = PI / 180, [AX, AY] = I.achse;
  const roh = new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(M.daten), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); M.daten = null;
  const b = Buehne(canvas, { maxDpr: klein ? 1.6 : 2, klein }); if (!b) return null; const { szene, kamera, P } = b;
  const klemm = x => min(1, max(0, x)), weich = (a, e, x) => { x = klemm((x - a) / (e - a)); return x * x * x * (x * (x * 6 - 15) + 10); }, sanft = (a, e, x) => { x = klemm((x - a) / (e - a)); return x * x * (3 - 2 * x); };

  const netz = k => { // Format aus export.py: Differenzen, Bytes nach Wertigkeit getrennt
    const { o, n, i, lo, sk } = M.netze[k], p = new Float32Array(n * 3), no = new Int8Array(n * 4), z = new Uint8Array(n * 4), ix = new Uint32Array(i); let q = o;
    for (let c = 0; c < 3; c++) { let s = 0; for (let j = 0; j < n; j++) { s = (s + roh[q + j] + (roh[q + n + j] << 8)) & 65535; p[j * 3 + c] = lo[c] + s * sk; } q += 2 * n; }
    for (let j = 0; j < n; j++) { const y = -p[j * 3 + 1]; p[j * 3 + 1] = p[j * 3 + 2]; p[j * 3 + 2] = y; no[j * 4] = roh[q + j]; no[j * 4 + 1] = roh[q + 2 * n + j]; no[j * 4 + 2] = -(roh[q + n + j] << 24 >> 24); } q += 3 * n;
    for (let c = 0; c < 3; c++) { for (let j = 0; j < n; j++) z[j * 4 + c] = roh[q + j]; q += n; }
    let s = 0; for (let j = 0; j < i; j++) { s = (s + roh[q + j] + (roh[q + i + j] << 8) + (roh[q + 2 * i + j] << 16)) & 0xffffff; ix[j] = s; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(no, 4, true)); g.setAttribute('zusatz', new T.BufferAttribute(z, 4)); g.setIndex(new T.BufferAttribute(ix, 1)); return g;
  };

  // ---- Werkstoffe: [Farbe, Rauheit], [Metall, Lack, Korn, Anlauf]
  const W = { Lack: [[.74, .74, .73, .36], [0, .5, .03, 0]], Zink: [[.34, .355, .37, .54], [1, 0, .06, .3]], Edelstahl: [[.70, .69, .67, .24], [1, 0, .04, .15]], Guss: [[.50, .50, .50, .42], [1, 0, .16, .1]], Kupfer: [[.86, .40, .23, .20], [1, 0, .05, .9]],
    Messing: [[.80, .56, .25, .24], [1, 0, .06, .5]], Schwarz: [[.018, .019, .021, .46], [0, .15, .30, 0]], Gummi: [[.014, .014, .014, .72], [0, 0, .1, 0]], Rot: [[.60, .012, .016, .30], [0, .9, .06, 0]], Blau: [[.012, .10, .42, .35], [0, .5, .06, 0]],
    Gelb: [[.80, .44, .01, .4], [0, .4, .06, 0]], Daemmung: [[.42, .39, .34, .95], [0, 0, .6, 0]], Weiss: [[.80, .80, .77, .3], [0, .5, .05, 0]], Schnitt: [[.62, .010, .012, .38], [0, .6, .05, 0]], Platine: [[.008, .13, .055, .38], [0, .6, .10, 0]],
    Gold: [[.95, .66, .24, .22], [1, 0, 0, 0]], Blende: [[.006, .006, .008, .08], [0, 1, 0, 0]], Glut: [[.52, .47, .43, .33], [1, 0, .08, .6]], Brenner: [[.34, .30, .27, .55], [1, 0, .5, .3]], Grau: [[.13, .135, .14, .45], [0, .1, .25, 0]] };
  const wl = I.mat.map(n => W[n]), K = 32, korn = new Uint8Array(K ** 3); let saat = 7; for (let i = 0; i < korn.length; i++) { saat = saat * 48271 % 2147483647; korn[i] = saat & 255; }
  const tex = new T.Data3DTexture(korn, K, K, K); tex.format = T.RedFormat; tex.wrapS = tex.wrapT = tex.wrapR = T.RepeatWrapping; tex.magFilter = T.LinearFilter; tex.minFilter = T.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
  const U = { uF: { value: wl.map(w => new T.Vector4(...w[0])) }, uG: { value: wl.map(w => new T.Vector4(...w[1])) }, uKorn: { value: tex }, uLos: { value: 0 }, uGlut: { value: 1 }, uZeit: { value: 0 }, uNebel: { value: new T.Vector4(.008, .007, .008, 0) }, uWeite: { value: new T.Vector2(10, 20) } };
  const nG = I.mat.indexOf('Glut'), nB = I.mat.indexOf('Brenner'), nS = wl.length, stoff = new T.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: .14, metalness: 1, roughness: .5 });
  stoff.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'attribute vec4 zusatz; uniform float uLos; flat varying int vStoff; varying float vZu; varying vec3 vO; varying vec3 vNO; varying mat3 vMat;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vStoff=int(zusatz.x+.5); vZu=mix(zusatz.z,zusatz.y,uLos)/255.; vO=position; vNO=normal; vMat=normalMatrix;
      #ifdef USE_INSTANCING
        vMat=normalMatrix*mat3(instanceMatrix);
      #endif`);
    s.fragmentShader = `uniform vec4 uF[${nS}]; uniform vec4 uG[${nS}]; uniform highp sampler3D uKorn; uniform vec4 uNebel; uniform vec2 uWeite; uniform float uGlut,uZeit; flat varying int vStoff; varying float vZu; varying vec3 vO; varying vec3 vNO; varying mat3 vMat;\n` + s.fragmentShader
      .replace('#include <color_fragment>', `vec4 wF=uF[vStoff], wG=uG[vStoff]; float grob=texture(uKorn,vO*.045).r-.5, mittel=texture(uKorn,vO*.17).r-.5, fein=texture(uKorn,vO*.9).r-.5;
        diffuseColor.rgb=wF.rgb*(1.+mittel*.12+fein*.05); float anlauf=smoothstep(.02,.32,grob+mittel*.5)*wG.w; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.50,.48),anlauf*.7);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(wF.a*(1.+grob*.5+mittel*.35+fein*.22)+anlauf*.16+(1.-vZu)*.12,.05,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=wG.x;')
      .replace('#include <normal_fragment_maps>', `if(wG.z>0.){ vec3 q=vO*2.3; float e=.012, h=texture(uKorn,q).r; vec3 g=vec3(texture(uKorn,q+vec3(e,0,0)).r,texture(uKorn,q+vec3(0,e,0)).r,texture(uKorn,q+vec3(0,0,e)).r)-h;
        g=vMat*g; normal=normalize(normal-wG.z*1.1*(g-dot(g,normal)*normal)); }`)
      .replace('#include <emissivemap_fragment>', `if(vStoff==${nG}){ float innen=-dot(normalize(vO.xy),normalize(vNO).xy); float w=smoothstep(-.75,1.,innen)*(.72+.5*texture(uKorn,vec3(vO.xy*.22,uZeit*.12)).r)*uGlut;
          totalEmissiveRadiance+=vec3(1.,.13,.012)*pow(max(w,0.),2.)*2.1+vec3(1.,.50,.14)*pow(max(w-.6,0.),2.)*4.; }
        if(vStoff==${nB}){ float r=length(vO.xy); vec2 k=r>.42?vec2(atan(vO.y,vO.x)*16.5519,vO.z*38.):vO.xy*38.; k.x+=step(.5,fract(k.y*.5))*.5; vec2 f=fract(k)-.5; float loch=smoothstep(.34,.22,length(f)); diffuseColor.rgb*=1.-.85*loch;
          totalEmissiveRadiance+=uGlut*(vec3(.08,.26,.9)*loch*.9+vec3(1.,.13,.012)*(.35+.5*texture(uKorn,vO*.5+vec3(0.,0.,uZeit*.2)).r)); }`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=wG.y;')
      .replace('#include <aomap_fragment>', `float zu=clamp(vZu*1.12,0.,1.); zu*=zu; float zs=clamp(pow(saturate(dot(geometryNormal,geometryViewDir))+zu,exp2(-16.*material.roughness-1.))-1.+zu,0.,1.);
        reflectedLight.indirectDiffuse*=zu; reflectedLight.indirectSpecular*=mix(zs,zu,.5); reflectedLight.directDiffuse*=mix(1.,zu,.5); reflectedLight.directSpecular*=mix(1.,zu,.6);
        #ifdef USE_CLEARCOAT
          clearcoatSpecularIndirect*=zu;
        #endif`)
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,uNebel.rgb,uNebel.a*smoothstep(uWeite.x,uWeite.y,vViewPosition.z));');
  };

  // ---- Zerlegung: x, y, z und Reihenfolge 0 (zuerst) bis 1. s = zusätzlicher Weg je Nummer
  const WEG = [[/^Haube/, 0, 0, 16.5, 0], [/^Regler/, 0, -1.6, 15.2, .02], [/^Glasblende/, 0, -1.6, 14, .05], [/^Blende/, 0, -1.6, 12.4, .08], [/^S_Platine/, 0, -1.6, 11.6, .1], [/^Platine/, 0, -1.6, 10.6, .12],
    [/^S_Kruemmer/, 0, 0, 13.4, .06], [/^Kruemmer/, 0, 0, 11.6, .1], [/^S_Deckel/, 0, 0, 10.4, .16], [/^(Schauglas|Elektrode)/, 0, 0, 10.3, .18], [/^Zuendkabel/, 1.4, 0, 10.8, .14], [/^Deckel/, 0, 0, 8.8, .22], [/^Dichtring/, 0, 0, 7.9, .26], [/^Isolierscheibe/, 0, 0, 7.1, .28], [/^Brenner/, 0, 0, 5.9, .34],
    [/^Ring/, 0, 0, -1, .42, .62], [/^Leiste/, 1.3, 0, 1.2, .4], [/^Kessel/, 0, 0, -2.9, .5], [/^Daemmmatte/, 0, 0, -5.2, .52], [/^Rueckwand/, 0, 0, -6.6, .56],
    [/^S_SeiteL/, -3.4, 0, 1.6, .1], [/^S_SeiteR/, 3.4, 0, 1.6, .1], [/^SeiteL/, -3.4, 0, 0, .2], [/^SeiteR/, 3.4, 0, 0, .2], [/^Dachblech/, 0, 2.6, 0, .22], [/^Bodenblech/, 0, -2.2, 0, .3],
    [/^Geblaesemotor/, .7, 2.3, 6.1, .12], [/^S_Geblaese/, .7, 2.3, 5.2, .16], [/^Geblaese_v/, .7, 2.3, 4, .2], [/^Luefterrad/, .7, 2.3, 2.5, .24], [/^Geblaese_h/, .7, 2.3, .8, .28], [/^Abgasmuffe/, 0, 2.2, 0, .3], [/^Abgasflansch/, 0, 3, 0, .2], [/^Abgasrohr/, 0, 4.6, 0, .12],
    [/^Gefaess_h/, -2.4, 0, -3.4, .5], [/^Membran/, -2.4, 0, -2.4, .46], [/^Gefaess_v/, -2.4, 0, -1.4, .42], [/^S_Gas/, -2.2, 0, 3.4, .16], [/^Gasarmatur/, -2.2, 0, 2, .24], [/^Spule/, -2.2, 1.1, 2, .18], [/^GasMutter/, -2.2, -.7, 2, .26], [/^Gasrohr/, -2.2, -1.9, 2, .3], [/^Gasleitung/, 2.3, 0, -1.6, .4],
    [/^Stutzen/, -.7, -.7, 8.7, .16], [/^Plattendeckel/, -.7, -.7, 7.6, .2], [/^Platte/, -.7, -.7, .5, .26, .37], [/^Plattenboden/, -.7, -.7, 0, .36],
    [/^Pumpendeckel/, 1.3, -.5, 9.6, .12], [/^Motorkappe/, 1.3, -.5, 7.9, .16], [/^Wicklung/, 1.3, -.5, 6.1, .2], [/^Laeufer/, 1.3, -.5, 4.5, .24], [/^S_Pumpe/, 1.3, -.5, 3.8, .22], [/^Pumpenrad/, 1.3, -.5, 2.9, .3], [/^Pumpengehaeuse/, 1.3, -.5, 1.3, .36], [/^PumpenMutter0/, 1.3, .3, 1.3, .34], [/^PumpenMutter/, 1.3, -1.2, 1.3, .34], [/^Pumpenrohr_o/, 1.3, 1, 1.3, .32], [/^Pumpenrohr_u/, 1.3, -2, 1.3, .32],
    [/^Sicherheitsventil/, .3, -1.6, 2.6, .26], [/^Fuehler/, .1, 0, 1.4, .3], [/^Vorlauf/, .1, -.4, -.6, .4], [/^(Warm|Kalt)rohr/, -.4, -2.1, 0, .36], [/^Siphonschlauch/, 2.8, .4, .6, .24], [/^Siphon/, 2.8, -.6, .6, .28], [/^Kabelbaum/, 3, 0, 2, .16],
    [/^HahnMutter_u/, 0, -3.8, 0, .2], [/^HahnMutter/, 0, -2.3, 0, .3], [/^Hahn/, 0, -3, 0, .24], [/^S_Griff/, 0, -3, 2.2, .1], [/^Griff/, 0, -3, 1.3, .14], [/^Leitung/, 0, -4.9, 0, .16]];
  // Teile, die der Kamera beim Flug durch die Ringe Platz machen
  const PLATZ = /^(Haube|S_Kruemmer|Kruemmer|S_Deckel|Schauglas|Elektrode|Zuendkabel|Deckel|Dichtring|Isolierscheibe|Brenner)/;
  const gruppen = {}; for (const [name, k, p, q] of M.teile) { const w = WEG.find(w => w[0].test(name)), nr = +(name.match(/\d+$/) || [0])[0]; if (!w) console.warn('kein Weg', name); (gruppen[k] ||= []).push({ name, nr, art: name.replace(/\d+$/, ''), p: new T.Vector3(...p), q: new T.Quaternion(...q), w: w || [0, 0, 0, 0, 0], platz: PLATZ.test(name) }); }
  const liste = []; for (const [k, ts] of Object.entries(gruppen)) { const m = new T.InstancedMesh(netz(k), stoff, ts.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); szene.add(m); ts.forEach((t, i) => liste.push({ ...t, m, i })); }
  const netze = [...new Set(liste.map(l => l.m))]; b.anzahl = liste.length;

  // ---- Anzeige auf der Glasblende
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 188; const cx = cv.getContext('2d'), anzeige = new T.CanvasTexture(cv); anzeige.colorSpace = T.SRGBColorSpace; anzeige.anisotropy = 8; let grad = 0;
  const male = g => { if (g === grad) return; grad = g; cx.fillStyle = '#0a0d10'; cx.fillRect(0, 0, 512, 188); cx.fillStyle = '#f4f7fa'; cx.font = '600 148px Schibsted,system-ui,sans-serif'; cx.textBaseline = 'middle'; cx.fillText(g + '°', 22, 100); cx.font = '500 40px Schibsted,system-ui,sans-serif'; cx.fillStyle = '#ff8a3c'; cx.fillText('Heizen', 318, 66); cx.fillStyle = '#aab3bb'; cx.fillText('1,5 bar', 318, 126); anzeige.needsUpdate = true; };
  const schirm = new T.Mesh(new T.PlaneGeometry(1.28, .47), new T.MeshBasicMaterial({ map: anzeige })); szene.add(schirm); male(62); document.fonts?.load('600 40px Schibsted').then(() => { const g = grad; grad = 0; male(g); });

  // ---- Raum: verputzte Wand und dunkler Hintergrund mit Feuerschein
  const wand = new T.Mesh(new T.PlaneGeometry(90, 60), new T.MeshStandardMaterial({ color: 0x4b4744, roughness: .94, metalness: 0, transparent: true })); wand.receiveShadow = true; wand.position.set(0, 5, 0); szene.add(wand);
  wand.material.onBeforeCompile = s => { s.uniforms.uKorn = U.uKorn; s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;'); s.fragmentShader = 'uniform highp sampler3D uKorn; varying vec3 vP; float ph(vec2 p){ return texture(uKorn,vec3(p*.13,.2)).r*.5+texture(uKorn,vec3(p*.37,.6)).r*.3+texture(uKorn,vec3(p*.9,.4)).r*.2; }\n' + s.fragmentShader.replace('#include <color_fragment>', 'float gr=texture(uKorn,vec3(vP.xy*.012,.3)).r; diffuseColor.rgb*=.72+gr*.56; diffuseColor.a*=smoothstep(34.,12.,length(vP.xy));').replace('#include <normal_fragment_maps>', 'float h0=ph(vP.xy); vec3 dn=vec3(ph(vP.xy+vec2(.03,0.))-h0,ph(vP.xy+vec2(0.,.03))-h0,0.); normal=normalize(normal-1.1*(mat3(viewMatrix)*dn));'); };
  const dom = { warm: { value: 0 }, mitte: { value: new T.Vector3(0, 0, -1) } }, kuppel = new T.Mesh(new T.SphereGeometry(90, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: dom, vertexShader: 'varying vec3 d; void main(){ d=(modelMatrix*vec4(position,0.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 d; uniform float warm; uniform vec3 mitte; void main(){ float a=acos(clamp(dot(normalize(d),mitte),-1.,1.)); gl_FragColor=vec4(vec3(.006,.0055,.0065)+warm*(vec3(.060,.011,.004)*exp(-a*a*22.)+vec3(.014,.004,.003)*exp(-a*a*5.)),1.); }' })); kuppel.renderOrder = -2; szene.add(kuppel);

  // ---- Feuer: Strahlen durch einen Zylinderring, Flammen laufen vom Brenner nach außen
  const F = { uKorn: U.uKorn, uZeit: U.uZeit, z0: { value: 0 }, z1: { value: 1 }, r0: { value: .44 }, r1: { value: 1.03 }, kraft: { value: 1 }, kern: { value: 1 }, dichte: { value: 1 }, blau: { value: 1 } };
  const feuer = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 64, 1).rotateX(PI / 2), new T.ShaderMaterial({ uniforms: F, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `precision highp sampler3D; varying vec3 w; uniform sampler3D uKorn; uniform float uZeit,z0,z1,r0,r1,kraft,kern,dichte,blau;
    vec2 kreis(vec2 o,vec2 d,float r){ float a=dot(d,d),b=dot(o,d),c=dot(o,o)-r*r,h=b*b-a*c; if(h<0.) return vec2(1e5,-1e5); h=sqrt(h); return vec2(-b-h,-b+h)/a; }
    void main(){ vec3 o=cameraPosition-vec3(${AX},${AY},0.), d=normalize(w-cameraPosition); vec2 k=kreis(o.xy,d.xy,r1); vec2 s=(vec2(z0,z1)-o.z)/d.z; float a=max(max(k.x,min(s.x,s.y)),.02), e=min(k.y,max(s.x,s.y));
      if(kern>.5){ vec2 i=kreis(o.xy,d.xy,r0); if(i.y>i.x&&i.x>0.) { float zz=o.z+d.z*i.x; if(zz<z1) e=min(e,i.x); else { float tz=(z1-o.z)/d.z; if(tz>i.x&&tz<i.y) e=min(e,tz); } } }
      if(e<=a) discard; const int N=${klein ? 16 : 26}; float l=(e-a)/float(N), j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); vec3 c=vec3(0.);
      for(int i=0;i<N;i++){ vec3 p=o+d*(a+(float(i)+j)*l); float r=length(p.xy), u=(r-r0)/(r1-r0); if(u<0.) continue; float g=atan(p.y,p.x)/6.2831853;
        float n=texture(uKorn,vec3(g*.5+.01*sin(uZeit),p.z*.115,u*.05-uZeit*.055)).r*.62+texture(uKorn,vec3(g*1.5,p.z*.30,u*.10-uZeit*.12)).r*.38;
        float hoehe=(.30+n*.95)*kraft, f=smoothstep(hoehe,hoehe*.30,u); float zunge=smoothstep(.48,.66,texture(uKorn,vec3(g*3.,p.z*.62,u*.16-uZeit*.17)).r+(.30-u*.42));
        vec3 q=mix(vec3(.035,.15,.80)*blau+vec3(.9,.28,.04)*(1.-blau),vec3(1.7,.50,.07),smoothstep(.02,.17,u)); q=mix(q,vec3(1.5,.16,.014),smoothstep(.38,.95,u)); c+=q*f*zunge*(1.25-u*.55); }
      float rand=smoothstep(0.,.25,min(w.z-z0,z1-w.z)+.25); gl_FragColor=vec4(c*l*1.55*dichte*rand*step(.01,kraft),1.); }` })); feuer.renderOrder = 5; szene.add(feuer);

  // ---- Funken
  const nF = klein ? 160 : 420, fz = new Float32Array(nF * 4); for (let i = 0; i < fz.length; i++) fz[i] = (saat = saat * 48271 % 2147483647) / 2147483647; const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(new Float32Array(nF * 3), 3)); fg.setAttribute('z', new T.BufferAttribute(fz, 4));
  const Q = { uZeit: U.uZeit, weite: { value: 0 }, tunnel: { value: 0 }, menge: { value: 1 }, px: { value: 1 }, lz: { value: new T.Vector2(.5, 2) } }, funken = new T.Points(fg, new T.ShaderMaterial({ uniforms: Q, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec4 z; uniform float uZeit,weite,tunnel,menge,px; uniform vec2 lz; varying float h; void main(){ float t=fract(z.x+uZeit*(.10+z.y*.16)*(1.+tunnel)), w=z.z*6.2832+z.y*4.;
      vec3 p=vec3(${AX},${AY},mix(lz.x,lz.y,z.w)); float r=mix(.5,1.1+weite*(2.+z.y*5.),t); p+=vec3(cos(w+t*1.5)*r,sin(w+t*1.5)*r+t*t*(1.2+weite*4.),(z.y-.5)*t*(1.+weite*5.));
      vec3 q=vec3(${AX}+cos(w+uZeit*.4)*(.25+z.y*.8),${AY}+sin(w+uZeit*.4)*(.25+z.y*.8),mix(lz.x-3.,lz.y+5.,t)); p=mix(p,q,tunnel); p.x+=sin(uZeit*2.+z.w*40.)*.06; h=smoothstep(0.,.1,t)*(1.-t)*step(z.w*.999,menge)*(.5+.5*sin(uZeit*(9.+z.y*14.)+z.x*50.));
      vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=min(px*(.022+z.y*.03)/max(.2,-v.z),24.); }`, fragmentShader: 'varying float h; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(5.,1.7,.35)*h*smoothstep(.5,.08,d),1.); }' })); funken.frustumCulled = false; funken.renderOrder = 6; szene.add(funken);

  // ---- Licht: schmale Streiflichter für die Kanten, Rest macht das Feuer
  b.studio([[[1, 9, 3], [8, 2.2], 5.5], [[-9, 3, 4], [1, 9], 6.5, 0xffe9d8], [[9, 3, 2], [1.3, 8], 7.5, 0xdfeaff], [[3, 1, 10], [7, .7], 2.2], [[-3, 5, -8], [9, 1.5], 5, 0xff7a40], [[0, -8, 3], [8, 2], .6, 0xff8a50]], 0x0c0c0e);
  const haupt = new T.DirectionalLight(0xfff0e0, 2), kante = new T.DirectionalLight(0xaec6ff, 1.5), rueck = new T.DirectionalLight(0xff5a20, 1), glut = new T.PointLight(0xff6a1c, 30, 0, 1.6), glut2 = new T.PointLight(0xff4a10, 12, 0, 1.6); haupt.castShadow = true; haupt.shadow.mapSize.setScalar(klein ? 1024 : 2048); haupt.shadow.bias = -.0005; haupt.shadow.normalBias = .02; haupt.shadow.radius = 4; szene.add(haupt, haupt.target, kante, kante.target, rueck, rueck.target, glut, glut2);

  // ---- Kamera: t, Ziel x y z, Abstand, Drehung, Höhe, Neigung, Bildversatz x y. SCHNITT = harter Wechsel im Blitz
  const SCHNITT = b.schnitt = .535;
  const FAHRT = { quer: [[[0, 0, 3.75, 1.6, 17.6, -31, 6, 0, .2, 0], [.05, 0, 3.85, 1.6, 16.8, -33, 7, 0, .2, 0], [.14, -.7, 5.05, 1.5, 6.4, -42, 8, 0, .06, 0], [.18, -.5, 5, 1.6, 7.6, -44, 10, 0, .05, 0], [.31, .3, 2.7, 6.6, 39, -56, 16, 0, .125, 0], [.36, .3, 2.7, 6.6, 37, -48, 14, 0, .125, 0], [.425, AX, AY, 8.6, 5, 0, 0, 0, 0, 0], [.52, AX, AY, -2.6, 3.6, 0, 0, 70, 0, 0], [SCHNITT, AX, AY, -4.6, 3.2, 0, 0, 90, 0, 0]],
      [[SCHNITT, -1.1, 1.8, 5.4, 12, -30, 12, 0, .2, 0], [.62, -1.1, 1.8, 5.4, 13.5, -50, 14, 0, .2, 0], [.68, 2.3, 2.15, 6.6, 12, 26, 12, 0, .19, 0], [.76, 2.3, 2.15, 6.4, 11.4, 44, 15, 0, .19, 0], [.84, .2, 3.2, 3.4, 28, 8, 11, 0, .1, 0], [.94, .1, 3.3, 1.7, 17.4, -28, 6, 0, .19, 0], [1, .1, 3.2, 1.7, 16.6, -24, 5, 0, .19, 0]]] };
  // Hochformat: Blick stärker entlang der Achse, damit die lange Reihe ins schmale Bild passt; Texte stehen unten, im Auftakt oben
  FAHRT.hoch = [[[0, 0, 3.4, 1.6, 24, -31, 6, 0, 0, -.17], [.05, 0, 3.5, 1.6, 23, -33, 7, 0, 0, -.15], [.14, -.8, 4.9, 1.5, 9, -40, 8, 0, 0, .10], [.18, -.5, 4.8, 1.6, 10.5, -38, 12, 0, 0, .10], [.31, 0, 2.2, 5.5, 46, -27, 22, 0, 0, .13], [.36, 0, 2.2, 5.5, 43, -20, 20, 0, 0, .13], [.425, AX, AY, 8.6, 6, 0, 0, 0, 0, .10], [.52, AX, AY, -2.6, 3.6, 0, 0, 70, 0, .06], [SCHNITT, AX, AY, -4.6, 3.2, 0, 0, 90, 0, 0]],
    [[SCHNITT, -1.1, 1.7, 5.6, 16, -22, 16, 0, 0, .14], [.62, -1.1, 1.7, 5.6, 17.5, -34, 18, 0, 0, .14], [.68, 2.3, 2, 6.8, 17, 24, 14, 0, 0, .14], [.76, 2.3, 2, 6.6, 16, 38, 17, 0, 0, .14], [.84, .2, 3, 3.4, 34, 8, 12, 0, 0, .1], [.94, 0, 3.2, 1.7, 24, -28, 6, 0, 0, .19], [1, 0, 3.2, 1.7, 23, -24, 5, 0, 0, .19]]];
  const kurve = (K, t) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const A = K[i], E = K[i + 1], h = E[0] - A[0], u = klemm((t - A[0]) / h), u2 = u * u, u3 = u2 * u;
    const st = (j, c) => { if (j <= 0 || j >= K.length - 1) return 0; const l = (K[j][c] - K[j - 1][c]) / (K[j][0] - K[j - 1][0]), q = (K[j + 1][c] - K[j][c]) / (K[j + 1][0] - K[j][0]); return l * q <= 0 ? 0 : 2 * l * q / (l + q); };
    return A.map((_, c) => c ? A[c] * (2 * u3 - 3 * u2 + 1) + st(i, c) * h * (u3 - 2 * u2 + u) + E[c] * (3 * u2 - 2 * u3) + st(i + 1, c) * h * (u3 - u2) : t); };
  b.los = t => klemm((t - .155) / .15) * (1 - klemm((t - .775) / .155));
  const m4 = new T.Matrix4(), p = new T.Vector3(), q = new T.Quaternion(), dq = new T.Quaternion(), eins = new T.Vector3(1, 1, 1), Z = new T.Vector3(0, 0, 1), Yv = new T.Vector3(0, 1, 0), v3 = new T.Vector3(); let vw = 1, vh = 1; b.beiGroesse = (w, h) => { vw = w; vh = h; };

  // zeit in s; start 0..1 = Zündung beim Laden; warm = Reglerstellung 0..1
  b.stelle = (t, zeit, blick, start = 1, warm = .6) => {
    const E = b.los(t), flug = t < SCHNITT ? weich(.33, .415, t) : 0, an = weich(.60, .68, start), zuend = start < 1 ? exp(-(((start - .60) / .018) ** 2)) + .7 * exp(-(((start - .52) / .012) ** 2)) : 0;
    const wind = .93 + .07 * sin(zeit * 9.1) * sin(zeit * 5.3) + .04 * sin(zeit * 17), stoss = start < 1 ? 1 + 1.1 * exp(-(((start - .70) / .07) ** 2)) : 1, kraft = an * stoss * (.22 + warm * 1.2), hb = weich(.16, .60, start), ruhe = start < 1 ? .2 + .8 * weich(.5, .9, start) : 1;
    U.uZeit.value = P.zeit.value = zeit; U.uLos.value = weich(.1, .8, E); U.uGlut.value = an * wind * (.15 + warm * 1.3) * (1 - flug * (vw < vh ? .5 : .3));
    for (const l of liste) {
      const w = l.w, e = weich(w[4] * .62, w[4] * .62 + .62, E); p.copy(l.p); q.copy(l.q); let dz = w[3] + (w[5] || 0) * l.nr;
      p.x += w[1] * e; p.y += w[2] * e; p.z += dz * e;
      if (l.art === 'Ring') { p.z += (l.nr * .62 - 1) * flug; q.premultiply(dq.setFromAxisAngle(Z, (l.nr * .5 + zeit * .22) * flug + l.nr * .10 * e)); }
      else if (l.platz) { p.x += 7 * flug; p.y += 9 * flug; }
      if (l.art === 'Haube') { const weg = 1 - e; p.y += 13 * hb * weg; p.z += 2.6 * weich(.10, .34, start) * weg; if (vw < vh) p.y += 34 * e; }
      else if (l.art === 'Luefterrad') q.premultiply(dq.setFromAxisAngle(Z, -zeit * 9 * an)); else if (l.art === 'Pumpenrad' || l.art === 'Laeufer') q.premultiply(dq.setFromAxisAngle(Z, zeit * 3.2 * an));
      else if (l.art === 'Regler') q.premultiply(dq.setFromAxisAngle(Z, (1.9 - warm * 3.8)));
      else if (l.art[0] === 'S' && l.art[1] === '_' && e > 0 && e < 1) q.multiply(dq.setFromAxisAngle(Yv, e * 16));
      if (l.art === 'Glasblende') schirm.position.set(-.95 + w[1] * e, .70 + w[2] * e, 3.356 + dz * e);
      l.m.setMatrixAt(l.i, m4.compose(p, q, eins));
    }
    for (const m of netze) m.instanceMatrix.needsUpdate = true; male(Math.round(35 + warm * 45)); schirm.material.color.setScalar(sanft(0, .1, start) * 1.5);

    const hoch = vw / vh < 1, [, x, y, z, ab0, az, el, ro, sx, sy] = kurve((hoch ? FAHRT.hoch : FAHRT.quer)[t < SCHNITT ? 0 : 1], t), ab = ab0 * (ab0 < 6.1 ? 1 : hoch ? max(1, .56 / (vw / vh)) * 1.12 : max(1, 1.55 / (vw / vh))), A = (az + blick[0] * 3.2) * G, B = (el + blick[1] * 2) * G;
    kamera.position.set(x + ab * cos(B) * sin(A), y + ab * sin(B), z + ab * cos(B) * cos(A)); kamera.up.set(0, 1, 0); kamera.lookAt(x, y, z); kamera.rotateZ(ro * G); kamera.near = max(.06, ab * .2 - 1.4); kamera.far = 200; kamera.setViewOffset(vw, vh, -sx * vw, sy * vh, vw, vh); kamera.updateMatrixWorld();
    kuppel.position.copy(kamera.position); dom.mitte.value.set(AX, AY, 1.5 + 4 * E).sub(kamera.position).normalize(); dom.warm.value = an * (.35 + .65 * E);

    // Feuer folgt der Lage der Ringe
    const eR = weich(.42 * .62, .42 * .62 + .62, E), za = .56 + -1 * eR - flug, ze = .56 + 1.47 + (-1 + 8 * .62) * eR + (8 * .62 - 1) * flug, mitte = (za + ze) / 2; const innen = hypot(kamera.position.x - AX, kamera.position.y - AY) < 1.06 && kamera.position.z < ze + .1;
    F.z0.value = za; F.z1.value = ze; F.kern.value = E < .02 ? 1 : 0; F.r0.value = .44 - .12 * flug; F.kraft.value = kraft * (1 + .1 * flug); F.dichte.value = (1 - .45 * eR) * (1 - (vw < vh ? .88 : .76) * flug) * wind; F.blau.value = 1 - flug; feuer.position.set(AX, AY, mitte); feuer.scale.set(1.03, 1.03, ze - za); const seite = innen ? T.BackSide : T.FrontSide; if (feuer.material.side !== seite) { feuer.material.side = seite; feuer.material.needsUpdate = true; } feuer.visible = kraft > .01;
    Q.weite.value = E; Q.tunnel.value = flug; Q.menge.value = an * (.16 + .3 * E + .54 * flug) * (.5 + warm * .8); Q.lz.value.set(za, ze); Q.px.value = b.r.domElement.height / (2 * Math.tan(13 * G)); 
    const raum = 1 - weich(0, .45, E); wand.material.opacity = raum; wand.visible = raum > .004;
    const weit = min(17, max(6, ab * .4)); haupt.target.position.set(x, y, z); haupt.position.set(x - 9, y + 13, z + 12); const sc = haupt.shadow.camera; if (sc.right !== weit) { sc.left = sc.bottom = -weit; sc.right = sc.top = weit; sc.near = 1; sc.far = 48; sc.updateProjectionMatrix(); }
    kante.position.set(x + 9, y + 4, z - 5); kante.target.position.set(x, y, z); rueck.position.set(x - 6, y - 5, z - 9); rueck.target.position.set(x, y, z);
    haupt.intensity = (1.35 + E * .9) * ruhe * (1 - flug * .75); kante.intensity = (1.5 + E * .3) * (.35 + .65 * ruhe) * (1 - flug * .7); rueck.intensity = E * .7 * (1 - flug * .5); szene.environmentIntensity = (.62 + .35 * E) * (.4 + .6 * ruhe) * (1 - flug * .6);
    const hell = an * wind * stoss * (.12 + warm * 1.45); glut.position.set(AX - .75, AY + .15, 2.35 + (mitte - 1.3) * eR); glut.intensity = 9 * hell + zuend * 24; glut.color.setHex(zuend > .2 && an < .5 ? 0x9ec4ff : 0xff6a1c); glut2.position.set(AX, AY, mitte); glut2.intensity = (5 + 17 * eR) * hell;
    v3.set(AX, AY, mitte).project(kamera); P.herd.value.set(v3.x * .5 + .5, v3.y * .5 + .5, min(1.2, 1.5 / (kamera.position.distanceTo(glut2.position) * .23))); P.flimmern.value = an * (1 - E * .6) * (klein ? .6 : 1); P.blitz.value = t < SCHNITT ? weich(SCHNITT - .045, SCHNITT, t) : 1 - sanft(SCHNITT, SCHNITT + .035, t); P.hell.value = 1.12;
    U.uNebel.value.w = .72 * E * (1 - flug); U.uWeite.value.set(ab + 1, ab + 15);
  };
  b.r.compile(szene, kamera); return b;
};
