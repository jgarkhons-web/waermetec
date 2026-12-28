const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Menü am Handy
const knopf = document.querySelector('.menue-knopf'), navi = document.getElementById('navi');
const menue = auf => { navi.classList.toggle('offen', auf); knopf.setAttribute('aria-expanded', auf); knopf.textContent = auf ? 'Schließen' : 'Menü'; };
knopf.addEventListener('click', () => menue(!navi.classList.contains('offen')));
navi.addEventListener('click', e => { if (e.target.closest('a')) menue(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && navi.classList.contains('offen')) { menue(false); knopf.focus(); } });

// Fahrt durch die Therme: Scrollweg → Stelle t. Modell und Kamera stehen in assets/kessel.js. Ohne WebGL oder bei reduzierter Bewegung bleibt das Standbild.
const fahrt = document.querySelector('.fahrt'), buehne = fahrt.querySelector('.buehne'), leinwand = buehne.querySelector('canvas'), tafeln = [...buehne.querySelectorAll('.tafel')], weiter = buehne.querySelector('.weiter'), waerme = document.getElementById('waerme');
const ohne3d = () => { document.documentElement.classList.add('ohne3d'); leinwand.hidden = true; const h = buehne.offsetHeight > buehne.offsetWidth ? 'hoch' : 'quer', p = buehne.querySelector('.stand'); p.querySelectorAll('source').forEach(s => s.remove()); p.querySelector('img').src = `assets/still/ruhig-${h}.webp`; tafeln.forEach((t, i) => t.classList.toggle('an', !i)); };
const klemm = x => Math.min(1, Math.max(0, x)), stelle = () => { const r = fahrt.getBoundingClientRect(), oben = parseFloat(getComputedStyle(buehne).top) || 0; return klemm((oben - r.top) / Math.max(1, r.height - buehne.offsetHeight)); };
const schrift = () => { const t = stelle(); tafeln.forEach(f => f.classList.toggle('an', t >= +f.dataset.von && t <= +f.dataset.bis)); weiter.classList.toggle('an', t > .08 && t < .92); };
const lade = src => new Promise((ja, nein) => { const s = document.createElement('script'); s.src = src; s.async = false; s.onload = ja; s.onerror = nein; document.head.append(s); });
async function dreiD() {
  await Promise.all(['vendor/three.klassisch', 'therme', 'buehne', 'kessel'].map(n => lade(`assets/${n}.js`)));
  const b = await Kessel(leinwand, { klein: matchMedia('(pointer: coarse)').matches }); if (!b) return ohne3d();
  leinwand.addEventListener('webglcontextlost', ohne3d);
  let t = stelle(), vorher = 0, uhr = 0, start = t > .02 ? 1 : .1, warm = .6, blick = [0, 0], hin = [0, 0];
  b.zeichne = jetzt => {
    const dt = Math.min(64, jetzt - (vorher || jetzt)); vorher = jetzt; uhr += dt / 1000; start = Math.min(1, start + dt / 3400 * (t > .01 ? 4 : 1));
    const z = stelle(), nah = 1 - Math.exp(-dt / 110);
    // Der Schnitt im Blitz wird nie überblendet: davor und dahinter gleitet die Kamera, dazwischen springt sie
    t += (z - t) * nah; if (Math.abs(z - t) < .00003) t = z;
    warm += ((waerme.value - 35) / 45 - warm) * (1 - Math.exp(-dt / 160)); for (const k of [0, 1]) blick[k] += (hin[k] - blick[k]) * (1 - Math.exp(-dt / 260));
    b.stelle(t, uhr, blick, start, warm);
  };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') hin = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; }, { passive: true });
  b.groesse(); b.wecke(); window.waermetec3d = b;
}
waerme.addEventListener('input', () => { document.getElementById('grad').textContent = waerme.value + ' °C'; });
if (ruhig || navigator.connection?.saveData) ohne3d(); // auch im Datensparmodus: rund 0,9 MB weniger
else { addEventListener('scroll', schrift, { passive: true }); addEventListener('resize', schrift); schrift(); const los = () => dreiD().catch(e => { console.warn('3D', e); ohne3d(); }); if (document.readyState === 'complete') los(); else addEventListener('load', los, { once: true }); }

// Links innerhalb der Seite: Liegt mehr als ein Bildschirm der Fahrt dazwischen, direkt springen statt hindurchzurollen
let klick = 0; const direkt = () => { const h = document.documentElement; h.style.scrollBehavior = 'auto'; setTimeout(() => { h.style.scrollBehavior = ''; }, 150); };
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'), ziel = a && document.getElementById(a.hash.slice(1)); if (!ziel) return; klick = performance.now();
  const von = scrollY, nach = von + ziel.getBoundingClientRect().top, oben = von + fahrt.getBoundingClientRect().top, weg = Math.min(Math.max(von, nach), oben + fahrt.offsetHeight) - Math.max(Math.min(von, nach), oben);
  if (weg > innerHeight * 1.5) direkt();
}, true);
addEventListener('popstate', () => { if (performance.now() - klick > 300) direkt(); }); // Zurück-Taste. Manche Browser melden auch Klicks auf Sprunglinks als popstate

// TikTok und Instagram aus einstellungen.js
const ZEICHEN = {
  tiktok: ['TikTok', 'M16.600 2h-3.400v13.400a2.900 2.900 0 1 1-2.900-2.900c.300 0 .600 0 .900.130V9.150a6.400 6.400 0 1 0 5.400 6.300V8.700a8 8 0 0 0 4.600 1.450V6.750A4.700 4.700 0 0 1 16.600 2z'],
  instagram: ['Instagram', 'M7.500 2h9A5.500 5.500 0 0 1 22 7.500v9a5.500 5.500 0 0 1-5.500 5.500h-9A5.500 5.500 0 0 1 2 16.500v-9A5.500 5.500 0 0 1 7.500 2zm0 2A3.500 3.500 0 0 0 4 7.500v9A3.500 3.500 0 0 0 7.500 20h9a3.500 3.500 0 0 0 3.500-3.500v-9A3.500 3.500 0 0 0 16.500 4zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm5.300-3.500a1.200 1.200 0 1 1 0 2.400 1.200 1.200 0 0 1 0-2.400z'],
};
document.querySelectorAll('.soziales').forEach(p => {
  for (const [k, [name, d]] of Object.entries(ZEICHEN)) {
    const url = window.WAERMETEC[k]; if (!url) continue;
    p.insertAdjacentHTML('beforeend', `<a target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${d}"/></svg>Wärmetec auf ${name}</a>`); p.lastElementChild.href = url; p.hidden = false;
  }
});
