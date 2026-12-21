{
gsap.registerPlugin(ScrollTrigger, SplitText);
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const intro = document.getElementById('intro');
if (ruhig) intro.style.display = 'none'; else {
  gsap.globalTimeline.pause();
  let fertig = false;
  const weiter = () => { if (fertig) return; fertig = true; document.documentElement.classList.add('ist-fertig'); gsap.globalTimeline.resume(); };
  intro.addEventListener('animationend', e => { if (e.animationName === 'abheben') weiter(); });
  setTimeout(weiter, 3200); // falls animationend nie kommt (Hintergrund-Tab o. Ä.)
}

// Shader: Wärmebild. Das Thermostat ist die Wärmequelle, warme Luft steigt auf,
// die Maus wärmt wie eine Hand, Scrollen lässt die Luft schneller steigen. main.js setzt window.waerme (0..1).
window.waerme = .5;
const cv = document.querySelector('.hero .shader'), dial = document.querySelector('.regler');
let mitte = [.75, .6];
const messen = () => { const c = cv.getBoundingClientRect(), d = dial.getBoundingClientRect(); mitte = [(d.left + d.width / 2 - c.left) / c.width, 1 - (d.top + d.height / 2 - c.top) / c.height]; };
messen(); addEventListener('resize', messen); addEventListener('load', messen);
glScene(cv, `
vec3 pal(float x){
  vec3 c=mix(vec3(.02,.04,.09),vec3(.06,.2,.42),smoothstep(0.,.3,x));
  c=mix(c,vec3(.08,.08,.11),smoothstep(.3,.5,x));
  c=mix(c,vec3(.7,.2,.05),smoothstep(.5,.7,x));
  c=mix(c,vec3(1.,.45,.1),smoothstep(.7,.88,x));
  return mix(c,vec3(1.,.72,.28),smoothstep(.9,1.,x));
}
void main(){
  vec2 uv=gl_FragCoord.xy/u_res; float ar=u_res.x/u_res.y; vec2 p=vec2(uv.x*ar,uv.y);
  float t=u_t*.05;
  vec2 q=p*1.7+vec2(0.,-t*2.-u_scroll*4.);
  float n=fbm(q+vec2(fbm(q*1.3+t),fbm(q*1.3-t+4.))*1.3);
  vec2 d=p-vec2(u_dx*ar,u_dy); float quelle=exp(-dot(d,d)*2.2);
  vec2 h=p-vec2(u_mouse.x*ar,u_mouse.y); float hand=exp(-dot(h,h)*16.)*.22;
  float x=clamp(n*.62+quelle*.38+hand+(u_w-.5)*.6-.02,0.,1.);
  vec3 c=pal(x);
  float iso=abs(fract(x*10.)-.5); c+=smoothstep(.035,0.,iso)*.06; // Isothermen
  gl_FragColor=vec4(c,1.);
}`, { dpr: 1, head: 'uniform float u_w,u_dx,u_dy;', uniforms: { u_w: () => window.waerme, u_dx: () => mitte[0], u_dy: () => mitte[1] } });

// Zweiter Shader bei „Lüftung“: Luft strömt von links kalt ein und wird nach rechts warm (Wärmerückgewinnung)
glScene(document.querySelector('.luftstrom'), `
void main(){
  vec2 uv=gl_FragCoord.xy/u_res; float ar=u_res.x/u_res.y; vec2 p=vec2(uv.x*ar,uv.y);
  float t=u_t*.1;
  float y=p.y*11.+fbm(vec2(p.x*1.1-t*2.,p.y*1.6+t))*4.+(u_mouse.y-.5)*exp(-abs(uv.x-u_mouse.x)*4.)*2.;
  float linie=smoothstep(.36,.5,abs(fract(y)-.5));
  float strich=smoothstep(.35,.7,noise(vec2(p.x*2.6-t*14.-floor(y)*3.7,floor(y))));
  vec3 farbe=mix(vec3(.29,.64,1.),vec3(1.,.42,.12),smoothstep(.3,.75,uv.x));
  vec3 c=mix(vec3(.04,.06,.11),farbe,linie*strich);
  gl_FragColor=vec4(c,1.);
}`, { stillTime: 5, dpr: 1 });

// Messpunkt-Cursor
if (matchMedia('(hover:hover)').matches && !ruhig) {
  const mp = document.querySelector('.messpunkt');
  const x = gsap.quickTo(mp, 'x', { duration: .2, ease: 'power3' }), y = gsap.quickTo(mp, 'y', { duration: .2, ease: 'power3' });
  addEventListener('pointermove', e => { x(e.clientX); y(e.clientY); mp.classList.toggle('gross', !!e.target.closest('a,button,.regler')); });
}

// Überschrift steigt auf wie warme Luft
if (!ruhig) {
  const s = new SplitText('h1', { type: 'words,chars', wordsClass: 'wort', charsClass: 'char' });
  gsap.from(s.chars, { y: 70, scaleY: 1.5, opacity: 0, transformOrigin: '50% 100%', stagger: .022, duration: .9, ease: 'power3.out' });
  gsap.from('.hero-text > *', { y: 24, opacity: 0, stagger: .12, duration: .8, ease: 'power3.out', delay: .5 });
  gsap.from('.regler', { scale: .86, opacity: 0, duration: 1.1, ease: 'power3.out' });
}
}

addEventListener('pointermove', () => document.documentElement.classList.add('maus'), { once: true });
