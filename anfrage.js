// Anfrage zum Anklicken. Es wird nichts gespeichert und nichts an diese Website geschickt: Am Ende öffnet sich WhatsApp oder das E-Mail-Programm mit dem fertigen Text.
(() => {
  const E = window.WAERMETEC, f = document.getElementById('anfrage-form'), $ = s => f.querySelector(s), teile = [...f.querySelectorAll('.schritt')], sonst = 'Etwas anderes';
  const WAS = {
    'Etwas ist kaputt': ['Heizung bleibt kalt', 'Kein warmes Wasser', 'Wasser läuft aus', sonst],
    'Heizung': ['Neue Heizung', 'Wartung', 'Reparatur', 'Fußbodenheizung', 'Beratung und Förderung', sonst],
    'Bad und Wasser': ['Neues Bad', 'Altersgerechter Umbau', 'Armatur oder Leitung', sonst],
    'Lüftung': ['Fürs ganze Haus', 'Für einzelne Räume', 'Wartung', sonst],
    'Gasleitung': ['Prüfen lassen', sonst],
    'Etwas anderes': ['Frage zu einem laufenden Auftrag', 'Allgemeine Frage'],
  };
  const wahl = {}; let i = 0; f.hidden = false; document.getElementById('anfrage-ohne').hidden = true; $('.per-wa').hidden = !E.whatsapp;
  const felder = () => Object.fromEntries(['name', 'erreichbar', 'ort', 'text'].map(n => [n, f.elements[n].value.trim()]));
  const knoepfe = (kasten, name, werte) => kasten.replaceChildren(...werte.map(w => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: w }); b.dataset.name = name; b.setAttribute('aria-pressed', wahl[name] === w); return b; }));
  const zeige = fokus => {
    teile.forEach((t, k) => { t.hidden = k !== i; }); $('.stand-zahl').textContent = `Schritt ${i + 1} von ${teile.length}`; $('.balken i').style.scale = `${(i + 1) / teile.length} 1`; $('.zurueck').hidden = !i; $('.hinweis').textContent = '';
    if (i === 1) knoepfe($('.was'), 'was', WAS[wahl.thema]); $('.eilig').hidden = wahl.thema !== 'Etwas ist kaputt' || !i;
    $('.auswahl').textContent = [wahl.thema, wahl.was, wahl.haus, wahl.wann].filter(Boolean).join(', ');
    if (fokus) { teile[i].querySelector('h3').focus({ preventScroll: true }); if (f.getBoundingClientRect().top < 60) f.scrollIntoView({ block: 'start' }); }
  };
  const waehle = (name, w) => { if (name === 'thema' && wahl.thema !== w) delete wahl.was; wahl[name] = w; f.querySelectorAll(`[data-name="${name}"]`).forEach(b => b.setAttribute('aria-pressed', b.textContent === w)); };
  f.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.name) { waehle(b.dataset.name, b.textContent); if (i < 2 || wahl.haus && wahl.wann) { i++; zeige(true); } }
    else if (b.classList.contains('zurueck')) { i--; zeige(true); }
  });
  f.addEventListener('submit', e => {
    e.preventDefault(); const d = felder(), leer = ['name', 'erreichbar'].find(n => !d[n]);
    for (const n of ['name', 'erreichbar']) f.elements[n].setAttribute('aria-invalid', !d[n]);
    if (leer) { $('.hinweis').textContent = leer === 'name' ? 'Bitte tragen Sie Ihren Namen ein.' : 'Bitte tragen Sie Telefon oder E-Mail ein, damit wir antworten können.'; f.elements[leer].focus(); return; }
    const text = ['Hallo Wärmetec, ich habe eine Anfrage.', '', ...[['Thema', wahl.thema], ['Genauer', wahl.was], ['Gebäude', wahl.haus], ['Wann', wahl.wann], ['Name', d.name], ['Erreichbar unter', d.erreichbar], ['Ort', d.ort], ['Nachricht', d.text]].filter(z => z[1]).map(z => z.join(': '))].join('\n');
    const wa = e.submitter?.value === 'wa';
    if (wa) window.open(`https://wa.me/${E.whatsapp}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    else location.href = `mailto:info@waermetec.com?subject=${encodeURIComponent('Anfrage: ' + wahl.thema)}&body=${encodeURIComponent(text.replace(/\n/g, '\r\n'))}`;
    $('.hinweis').textContent = `${wa ? 'WhatsApp' : 'Ihr E-Mail-Programm'} öffnet sich mit dem fertigen Text. Dort nur noch auf Senden tippen. Passiert nichts? Dann rufen Sie uns an: 0157 736 138 35.`;
  });
  knoepfe($('.thema'), 'thema', Object.keys(WAS)); knoepfe($('.haus'), 'haus', ['Einfamilienhaus', 'Wohnung', 'Mehrfamilienhaus', 'Gewerbe']); knoepfe($('.wann'), 'wann', ['So schnell wie möglich', 'In den nächsten Wochen', 'Ich plane noch']); zeige();
  // „Anfragen“ bei einer Leistung wählt das Thema schon aus
  document.querySelectorAll('[data-thema]').forEach(a => a.addEventListener('click', () => { waehle('thema', a.dataset.thema); i = 1; if (a.dataset.was) { waehle('was', a.dataset.was); i = 2; } zeige(); }));
  document.querySelectorAll('[data-wa]').forEach(a => { a.hidden = !E.whatsapp; a.href = `https://wa.me/${E.whatsapp}`; });
})();
