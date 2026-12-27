const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Menü am Handy
const knopf = document.querySelector('.menue-knopf'), navi = document.getElementById('navi');
const menue = auf => { navi.classList.toggle('offen', auf); knopf.setAttribute('aria-expanded', auf); knopf.textContent = auf ? 'Schließen' : 'Menü'; };
knopf.addEventListener('click', () => menue(!navi.classList.contains('offen')));
navi.addEventListener('click', e => { if (e.target.closest('a')) menue(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && navi.classList.contains('offen')) { menue(false); knopf.focus(); } });

// Fahrt durch die Therme. Bildnamen: q00… (quer) und h00… (hoch), die Zahl ist die Stelle im gerenderten Film (0–95).
const fahrt = document.querySelector('.fahrt'), buehne = fahrt.querySelector('.buehne'), leinwand = buehne.querySelector('canvas'), stift = leinwand.getContext('2d');
const stand = buehne.querySelector('.stand'), tafeln = [...buehne.querySelectorAll('.tafel')];
const FOLGE = { q: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 42, 44, 46, 48, 50, 52, 54, 56, 58, 60, 62, 64, 66, 68, 70, 72, 74, 76, 78, 80, 82, 84, 86, 88, 90, 92, 94, 95], h: [0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60, 63, 66, 69, 72, 75, 78, 81, 84, 87, 90, 93, 95] };
const WEG = [[0, 0], [.04, 1], [.28, 33], [.39, 48], [.53, 54], [.66, 69], [.79, 75], [.96, 95], [1, 95]]; // Scrollstand → Filmbild
const hoch = matchMedia('(max-aspect-ratio: 1/1)'), zwei = n => String(n).padStart(2, '0');
let art, bilder = {}, ziel = 0, jetzt = 0, zuletzt = '', laeuft = false;

const filmstelle = p => { for (let i = 1; i < WEG.length; i++) if (p <= WEG[i][0]) { const [a, x] = WEG[i - 1], [b, y] = WEG[i]; return x + (y - x) * (p - a) / (b - a); } return 95; };
function zeichne() {
  const da = FOLGE[art].filter(n => bilder[art + n]); if (!da.length) return;
  const f = filmstelle(jetzt), n = da.reduce((a, b) => Math.abs(b - f) < Math.abs(a - f) ? b : a), name = art + n;
  if (name === zuletzt) return; zuletzt = name;
  const b = bilder[name], cw = leinwand.width, ch = leinwand.height, s = Math.max(cw / b.naturalWidth, ch / b.naturalHeight), w = cw / s, h = ch / s;
  stift.drawImage(b, (b.naturalWidth - w) * (art === 'q' ? .72 : .5), (b.naturalHeight - h) / 2, w, h, 0, 0, cw, ch);
}
function takt() {
  const d = ziel - jetzt; jetzt = Math.abs(d) < .0004 ? ziel : jetzt + d * .16; zeichne();
  if (jetzt !== ziel) requestAnimationFrame(takt); else laeuft = false;
}
function gescrollt() {
  const r = fahrt.getBoundingClientRect(), oben = parseFloat(getComputedStyle(buehne).top) || 0;
  ziel = Math.min(1, Math.max(0, (oben - r.top) / (r.height - buehne.offsetHeight)));
  tafeln.forEach(t => t.classList.toggle('an', ziel >= +t.dataset.von && ziel <= +t.dataset.bis));
  if (!laeuft) { laeuft = true; requestAnimationFrame(takt); }
}
// Erst grob über die ganze Strecke laden, dann die Lücken füllen: So stimmt die Bewegung auch auf langsamen Leitungen sofort
function lade() {
  const a = art, liste = FOLGE[a], reihe = [8, 4, 2, 1].flatMap((s, k) => liste.filter((_, i) => i % s === 0 && (!k || i % (s * 2)))); let i = 0;
  const weiter = () => {
    if (i >= reihe.length || a !== art) return; const n = reihe[i++]; if (bilder[a + n]) return weiter();
    const b = new Image(); b.src = `assets/film/${a}${zwei(n)}.webp`; b.decode().then(() => { bilder[a + n] = b; zuletzt = ''; zeichne(); }, () => {}).then(weiter);
  };
  for (let k = 0; k < 5; k++) weiter();
}
function masse() {
  const neu = hoch.matches ? 'h' : 'q', d = Math.min(devicePixelRatio, 2); leinwand.width = buehne.clientWidth * d; leinwand.height = buehne.clientHeight * d; zuletzt = '';
  if (neu !== art) { art = neu; if (document.readyState === 'complete') lade(); else addEventListener('load', lade, { once: true }); }
  gescrollt(); zeichne();
}
if (ruhig) { leinwand.remove(); tafeln[0].classList.add('an'); }
else { addEventListener('scroll', gescrollt, { passive: true }); addEventListener('resize', masse); masse(); }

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
