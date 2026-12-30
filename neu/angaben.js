// Merkt sich die Angaben auf dem Gerät und macht daraus eine Nachricht. Es wird nichts an einen Server geschickt.
const f = document.querySelector('.angaben'), S = 'waermetec-angaben', hinweis = f.querySelector('.hinweis'), feld = f.querySelector('.fertigtext');
const lies = () => [...new FormData(f)].filter(([, w]) => w.trim());
try { for (const [n, w] of JSON.parse(localStorage.getItem(S) || '[]')) { const e = f.elements[n]; if (!e) continue; if (e.type === 'checkbox') e.checked = true; else e.value = w; } } catch { /* Speicher gesperrt oder kaputt: leer anfangen */ }
f.addEventListener('input', () => { try { localStorage.setItem(S, JSON.stringify(lies())); } catch { /* privater Modus */ } });
f.addEventListener('submit', async e => {
  e.preventDefault(); const l = lies();
  if (!l.length) { hinweis.textContent = 'Es ist noch nichts ausgefüllt.'; return; }
  const text = 'Wärmetec, Angaben für die Homepage\n\n' + l.map(([n, w]) => `${n}: ${w.trim()}`).join('\n');
  if (navigator.share) { try { await navigator.share({ text }); hinweis.textContent = 'Danke! Das war alles.'; return; } catch (x) { if (x.name === 'AbortError') { hinweis.textContent = 'Noch nicht abgeschickt.'; return; } } }
  feld.value = text; feld.hidden = false; feld.select();
  try { await navigator.clipboard.writeText(text); hinweis.textContent = 'Der Text ist kopiert. Füg ihn in WhatsApp in den Chat mit Jaga ein.'; } catch { hinweis.textContent = 'Kopier den Text unten und schick ihn an Jaga.'; }
});
