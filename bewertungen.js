// Live-Bewertungen von Google. Geladen wird erst nach Zustimmung. Google liefert bis zu fünf Bewertungen samt Gesamtnote und Anzahl.
(() => {
  const { googleKey, placeId } = window.WAERMETEC, $ = id => document.getElementById(id), MERKER = 'google-bewertungen';
  const suche = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Wärmetec, Feldstraße 10, 49205 Hasbergen');
  $('schreiben').href = placeId ? 'https://search.google.com/local/writereview?placeid=' + encodeURIComponent(placeId) : suche;
  $('alle').href = placeId ? suche + '&query_place_id=' + encodeURIComponent(placeId) : suche;
  const merke = v => { try { v ? localStorage.setItem(MERKER, 'ja') : localStorage.removeItem(MERKER); } catch {} };
  const gemerkt = () => { try { return localStorage.getItem(MERKER) === 'ja'; } catch { return false; } };
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, klasse, text) => { const e = document.createElement(tag); if (klasse) e.className = klasse; if (text != null) e.textContent = text; return e; };
  const sicher = u => /^https:\/\//.test(u || '') ? u : null;
  const sterne = n => { const s = el('span', 'sterne'); s.style.setProperty('--p', n / 5 * 100 + '%'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', n.toLocaleString('de-DE') + ' von 5 Sternen'); return s; };

  function karte(b) {
    const a = el('article', 'stimme'), f = el('footer'), wer = el('div');
    a.append(sterne(b.sterne)); if (b.text) a.append(el('blockquote', '', b.text));
    const bild = sicher(b.bild); if (bild) { const i = el('img'); i.src = bild; i.alt = ''; i.referrerPolicy = 'no-referrer'; f.append(i); }
    const url = sicher(b.profil), name = el(url ? 'a' : 'b', '', b.name); if (url) { name.href = url; name.target = '_blank'; name.rel = 'noopener'; }
    wer.append(name, el('span', '', b.wann)); f.append(wer); a.append(f); return a;
  }
  function zeige({ note, anzahl, liste, quelle }) {
    $('freigabe').hidden = true;
    if (note) {
      $('note-zahl').textContent = note.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); $('note-sterne').replaceWith(Object.assign(sterne(note), { id: 'note-sterne' }));
      $('note-anzahl').textContent = typeof anzahl === 'string' ? anzahl : anzahl === 1 ? '1 Bewertung' : anzahl.toLocaleString('de-DE') + ' Bewertungen'; $('note').hidden = false;
    }
    $('quelle').textContent = quelle; $('lauf').replaceChildren(...liste.map(karte)); $('leinwand').hidden = !liste.length; $('aus').hidden = !googleKey;
    if (liste.length) laufen(liste);
  }
  // Ruhiger Lauf: Die Reihe wird für die Endlosschleife kopiert. Maus, Finger, Tastaturfokus oder der Knopf halten sie an.
  let bild = 0;
  function laufen(liste) {
    const l = $('lauf'), knopf = $('halt'); cancelAnimationFrame(bild); const n = l.children.length;
    if (ruhig) { knopf.hidden = true; return; }
    while (l.scrollWidth < l.clientWidth * 2.2 || l.children.length < n * 2) liste.forEach(b => { const k = karte(b); k.setAttribute('aria-hidden', 'true'); k.inert = true; l.append(k); });
    const runde = l.children[n].offsetLeft - l.children[0].offsetLeft; let pause = false, halt = false, x = 0, vorher = 0;
    for (const [an, ab] of [['pointerenter', 'pointerleave'], ['focusin', 'focusout'], ['touchstart', 'touchend']]) { l.addEventListener(an, () => pause = true, { passive: true }); l.addEventListener(ab, () => pause = false, { passive: true }); }
    knopf.onclick = () => { halt = !halt; knopf.setAttribute('aria-pressed', halt); knopf.textContent = halt ? 'Weiterlaufen' : 'Anhalten'; };
    const takt = t => { const d = Math.min(50, t - vorher); vorher = t; if (pause || halt || document.hidden) x = l.scrollLeft; else { x += d * .032; if (x >= runde) x -= runde; l.scrollLeft = x; } bild = requestAnimationFrame(takt); };
    bild = requestAnimationFrame(takt);
  }

  function skript() {
    return window.google?.maps?.importLibrary ? Promise.resolve() : new Promise((ok, nein) => {
      window.waermetecBereit = ok; window.gm_authFailure = () => nein(new Error('Schlüssel abgelehnt'));
      const s = el('script'); s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(googleKey)}&v=weekly&loading=async&language=de&region=DE&callback=waermetecBereit`; s.async = true; s.onerror = () => nein(new Error('nicht erreichbar')); document.head.append(s);
    });
  }
  async function vonGoogle() {
    const knopf = $('laden'); knopf.disabled = true; knopf.textContent = 'Wird geladen …';
    try {
      const frist = new Promise((_, nein) => setTimeout(() => nein(new Error('Zeit abgelaufen')), 12000));
      await Promise.race([frist, (async () => {
        await skript(); const { Place } = await google.maps.importLibrary('places'), ort = new Place({ id: placeId, requestedLanguage: 'de' });
        await ort.fetchFields({ fields: ['rating', 'userRatingCount', 'reviews'] });
        const datum = r => r.relativePublishTimeDescription || (r.publishTime ? r.publishTime.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }) : '');
        zeige({ note: ort.rating, anzahl: ort.userRatingCount || 0, quelle: 'Quelle: Google Maps. Auswahl und Reihenfolge kommen von Google. Wir prüfen nicht, ob die Verfasser Kunden bei uns waren.',
          liste: (ort.reviews || []).map(r => ({ sterne: r.rating || 0, text: typeof r.text === 'string' ? r.text : r.text?.text, name: r.authorAttribution?.displayName || 'Google-Nutzer', profil: r.authorAttribution?.uri, bild: r.authorAttribution?.photoURI, wann: datum(r) })) });
        $('bew-lage').textContent = 'Direkt von Google geladen, bei jedem Besuch neu.';
      })()]); merke(true);
    } catch (e) { console.warn('Google-Bewertungen:', e.message); merke(false); $('freigabe').hidden = true; $('leinwand').hidden = true; $('bew-lage').textContent = 'Google antwortet gerade nicht. Über den Link unten kommen Sie direkt zu unseren Bewertungen.'; } // die Knöpfe zu Google bleiben stehen
  }
  $('aus').onclick = () => { merke(false); location.reload(); };

  // Ansicht mit ?vorschau: zeigt nur die Gestaltung, deutlich als Muster gekennzeichnet
  if (new URLSearchParams(location.search).has('vorschau')) {
    const M = ['Mustertext. Hier steht später eine echte Bewertung, so wie der Kunde sie bei Google geschrieben hat.', 'Mustertext, etwas kürzer.', 'Mustertext. Längere Bewertungen haben ebenfalls Platz. Nach acht Zeilen wird der Text gekürzt, der ganze Wortlaut steht dann bei Google. So bleibt die Reihe ruhig und jede Stimme gut lesbar, auch auf dem Handy.', 'Mustertext. Auch vier Sterne werden angezeigt, nichts wird aussortiert.', 'Mustertext zum Ansehen der Gestaltung.'];
    $('bew-lage').textContent = 'VORSCHAU: Zahlen und Texte sind Muster, keine echten Bewertungen.';
    zeige({ note: 4.5, anzahl: 'Musterzahl', quelle: 'Vorschau mit Mustertexten', liste: M.map((text, i) => ({ sterne: i === 3 ? 4 : 5, text, name: 'Musterkunde ' + (i + 1), wann: 'Musterdatum' })) });
  } else if (googleKey && placeId) { if (gemerkt()) vonGoogle(); else { $('freigabe').hidden = false; $('laden').onclick = vonGoogle; } }

  // Die Sterne füllen sich einmal, wenn sie ins Bild kommen
  const f = document.querySelector('.fuenf'); new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { f.classList.add('voll'); o.disconnect(); } }, { threshold: 1 }).observe(f);
})();
