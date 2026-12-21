const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Handy-Menü
const knopf = document.querySelector('.menue-knopf'), navi = document.getElementById('navi');
const zu = () => { navi.classList.remove('offen'); knopf.setAttribute('aria-expanded', 'false'); };
knopf.addEventListener('click', () => { const auf = navi.classList.toggle('offen'); knopf.setAttribute('aria-expanded', String(auf)); });
navi.addEventListener('click', e => { if (e.target.closest('a')) zu(); });
addEventListener('keydown', e => { if (e.key === 'Escape') zu(); });

// Film: Bilder erst laden, wenn der Abschnitt näher kommt. Jedes Bild wird vorab dekodiert (ImageBitmap),
// damit beim Spulen nichts ruckelt; gezeichnet wird das nächste schon fertige Bild. Am Handy jedes zweite, kleiner.
const film = document.querySelector('.film'), filmBild = film.querySelector('.film-bild'), fctx = filmBild.getContext('2d'), filmGrad = document.getElementById('film-grad');
const BILDER = 72, klein = innerWidth < 820, SCHRITT = klein ? 2 : 1;
let filmP = still ? 1 : 0, bilder = [], geladen = false, zuletzt = -1;
function filmZeichnen(neu) {
  let i = Math.round(filmP * (BILDER - 1)); i -= i % SCHRITT;
  while (i > 0 && !bilder[i]) i -= SCHRITT;
  const b = bilder[i]; if (!b) return;
  if (i === zuletzt && !neu) return; zuletzt = i;
  const cw = filmBild.width, ch = filmBild.height, s = Math.max(cw / b.width, ch / b.height), sw = cw / s, sh = ch / s;
  fctx.drawImage(b, (b.width - sw) * .78, (b.height - sh) * .5, sw, sh, 0, 0, cw, ch); // .78: der Heizkörper sitzt rechts der Mitte
  filmGrad.textContent = Math.round(12 + i / (BILDER - 1) * 50);
}
// Die Leinwand wird nie größer als das Filmbild selbst (1600×900, am Handy 960×540): mehr Pixel brächten keine Schärfe, nur Last
function filmGroesse() { const w = filmBild.clientWidth, h = filmBild.clientHeight, d = Math.min(devicePixelRatio, 2, 1 / Math.max(w / (klein ? 960 : 1600), h / (klein ? 540 : 900))); filmBild.width = w * d; filmBild.height = h * d; filmZeichnen(true); }
function filmLaden() {
  if (geladen) return; geladen = true;
  const hole = i => fetch(`assets/film/frame_${String(i + 1).padStart(4, '0')}.webp`).then(r => { if (!r.ok) throw 0; return r.blob(); })
    .then(bl => createImageBitmap(bl, klein ? { resizeWidth: 960, resizeHeight: 540, resizeQuality: 'high' } : undefined).catch(() => createImageBitmap(bl)))
    .then(bm => { bilder[i] = bm; filmZeichnen(true); }).catch(() => {});
  if (still) return hole(BILDER - 1 - (BILDER - 1) % SCHRITT);
  let n = 0; const weiter = () => { if (n < BILDER) { const i = n; n += SCHRITT; hole(i).then(weiter); } };
  for (let k = 0; k < 6; k++) weiter(); // sechs gleichzeitig, der Reihe nach: der Rest der Seite lädt ungestört weiter
}
new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { filmLaden(); o.disconnect(); } }, { rootMargin: '150% 0px' }).observe(film);
addEventListener('resize', filmGroesse); filmGroesse();
if (still) film.classList.add('ruhig');

// Tafeln der Leistungen: höher als der Bildschirm? Dann erst kleben, wenn das Ende zu sehen ist
const tafeln = [...document.querySelectorAll('.rohre li')];
function tafelnMessen() { tafeln.forEach(t => t.style.setProperty('--oben', Math.min(0, innerHeight - t.offsetHeight) + 'px')); }
addEventListener('resize', tafelnMessen); addEventListener('load', tafelnMessen); tafelnMessen();

// Signatur: Thermostat. 16–26 °C färben Shader und Akzente von kalt nach warm.
const regler = document.querySelector('.regler'), eingabe = document.getElementById('thermostat');
const grad = document.getElementById('grad'), lage = document.getElementById('lage'), bogen = document.querySelector('.bogen');
const LAGEN = [[18, 'Frisch – Zeit für einen Anruf'], [20, 'Sparsam'], [22.5, 'Wohlfühltemperatur'], [99, 'Schön warm']];
function stelle(t) {
  t = Math.min(26, Math.max(16, t));
  const w = (t - 16) / 10;
  window.waerme = w;
  document.documentElement.style.setProperty('--w', w);
  bogen.setAttribute('stroke-dasharray', `${w * 270} 360`);
  grad.textContent = t.toFixed(1).replace('.', ',');
  lage.textContent = LAGEN.find(l => t < l[0])[1];
  eingabe.value = t;
  eingabe.setAttribute('aria-valuetext', `${grad.textContent} Grad`);
}
// Skala: ein Strich je Grad, Zahlen bei 16, 21, 26
document.querySelector('.striche').innerHTML = Array.from({ length: 11 }, (_, i) => {
  const a = (135 + i * 27) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), gross = i % 5 === 0;
  return `<line x1="${200 + c * 166}" y1="${200 + s * 166}" x2="${200 + c * (gross ? 182 : 175)}" y2="${200 + s * (gross ? 182 : 175)}"/>` +
    (gross ? `<text x="${200 + c * 198}" y="${200 + s * 198}">${16 + i}</text>` : '');
}).join('');

let aufheizen;
const zeiger = e => {
  const r = regler.getBoundingClientRect();
  let a = (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI - 135 + 720) % 360;
  if (a > 270) a = a > 315 ? 0 : 270; // Lücke unten: zum näheren Ende springen
  stelle(16 + Math.round(a / 270 * 20) / 2);
};
regler.addEventListener('pointerdown', e => { aufheizen?.kill(); regler.setPointerCapture(e.pointerId); zeiger(e); });
regler.addEventListener('pointermove', e => { if (regler.hasPointerCapture(e.pointerId)) zeiger(e); });
eingabe.addEventListener('input', () => { aufheizen?.kill(); stelle(+eingabe.value); });

if (still) stelle(21); else {
  // Beim Laden heizt die Seite von 16 auf 21 °C auf
  const o = { t: 16 }; stelle(16);
  aufheizen = gsap.to(o, { t: 21, duration: 1.8, ease: 'power2.out', delay: .4, onUpdate: () => stelle(o.t) });

  const lenis = new Lenis({ anchors: true }); lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);

  // Rohre füllen sich beim Scrollen: Vorlauf von links, Rücklauf von rechts
  const auf = (was, wann) => gsap.from(was, { y: 28, opacity: 0, stagger: .08, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: wann, start: 'top 82%', once: true } });
  // Film: Scrollen spult die Bilder ab, die drei Sätze lösen sich ab
  const zeilen = gsap.utils.toArray('.film-text li');
  const ftl = gsap.timeline({ scrollTrigger: { trigger: film, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: st => { filmP = st.progress; filmZeichnen(); } } });
  zeilen.forEach((z, i) => {
    ftl.fromTo(z, { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: .1, ease: 'none' }, i / 3 + .02);
    if (i < 2) ftl.to(z, { opacity: 0, y: -28, duration: .08, ease: 'none' }, (i + 1) / 3 - .08);
  });
  ftl.to({}, { duration: .01 }, 1);
  tafeln.forEach((li, i) => {
    // während die nächste Tafel darüberfährt, tritt diese zurück
    if (tafeln[i + 1]) gsap.to(li.querySelectorAll('.bild,.text'), { opacity: .2, scale: .96, ease: 'none', scrollTrigger: { trigger: tafeln[i + 1], start: 'top bottom', end: 'top top', scrub: true } });
    gsap.fromTo(li.querySelector('.rohr'), { '--f': 0 }, { '--f': 1, ease: 'none', scrollTrigger: { trigger: li, start: 'top 92%', end: 'top 45%', scrub: true } });
    auf(li.querySelectorAll('.text > *'), li.querySelector('.text'));
    const b = li.querySelector('.bild:not(.luft)');
    if (b) {
      // Messlinie fährt von oben nach unten: aus dem Wärmebild wird das Foto
      gsap.fromTo(b, { '--scan': '0%', '--linie': 1 }, { '--scan': '100%', ease: 'none', scrollTrigger: { trigger: li, start: 'top 70%', end: 'top top', scrub: true, onLeave: () => b.style.setProperty('--linie', 0), onEnterBack: () => b.style.setProperty('--linie', 1) } });
      gsap.fromTo(b.querySelector('.zug'), { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: b, start: 'top bottom', end: 'bottom top', scrub: true } });
    }
  });
  gsap.fromTo('.sonne-bild', { yPercent: -8, scale: 1.12 }, { yPercent: 8, scale: 1, ease: 'none', scrollTrigger: { trigger: '.sonne', start: 'top bottom', end: 'bottom top', scrub: true } });
  const sonne = new SplitText('.sonne h2', { type: 'words,chars', wordsClass: 'wort', charsClass: 'char' });
  gsap.from(sonne.chars, { y: 70, scaleY: 1.5, opacity: 0, transformOrigin: '50% 100%', stagger: .02, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: '.sonne-text', start: 'top 75%' } });
  const satz = new SplitText('.satz', { type: 'words', wordsClass: 'wort' });
  gsap.from(satz.words, { opacity: .15, stagger: .08, ease: 'none', scrollTrigger: { trigger: '.satz', start: 'top 80%', end: 'bottom 45%', scrub: true } });
  auf('.betrieb li', '.betrieb ul');
  auf('.ablauf li', '.ablauf ol');
  // Ablauf: das Rohr füllt sich von Schritt zu Schritt, die Ziffern gehen der Reihe nach an
  const ablauf = document.querySelector('.ablauf'), schritte = [...ablauf.querySelectorAll('li')]; ablauf.classList.add('lauf');
  gsap.fromTo('.ablauf ol', { '--p': 0 }, { '--p': 1, ease: 'none', scrollTrigger: { trigger: '.ablauf ol', start: 'top 78%', end: 'top 30%', scrub: true, onUpdate: st => schritte.forEach((li, i) => li.classList.toggle('an', st.progress > i / 3 + .04)) } });
  auf('.einstieg', '.einstieg'); auf('.sonne p', '.sonne-text'); auf('.karte', '.karte');
  const nr = new SplitText('.nummer', { type: 'chars', charsClass: 'char' });
  gsap.from(nr.chars, { yPercent: 80, opacity: 0, stagger: .03, duration: .7, ease: 'power3.out', scrollTrigger: { trigger: '.kontakt', start: 'top 70%' } });
}
