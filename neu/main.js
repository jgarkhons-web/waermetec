const $$ = (s, w = document) => [...w.querySelectorAll(s)], ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches;
const WHATSAPP = '4915773613835', MAIL = 'info@waermetec.com';

// Menü
const menue = document.querySelector('.menue'), gruppen = $$('.gruppe>button');
const klapp = (b, auf) => b.setAttribute('aria-expanded', auf);
menue.onclick = () => klapp(menue, menue.ariaExpanded !== 'true');
gruppen.forEach(b => b.onclick = () => { const auf = b.ariaExpanded !== 'true'; gruppen.forEach(x => klapp(x, x === b && auf)); });
document.addEventListener('click', e => { if (!e.target.closest('.kopf')) gruppen.forEach(b => klapp(b, false)); });
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; const b = gruppen.find(x => x.ariaExpanded === 'true') || (menue.ariaExpanded === 'true' && menue); if (b) { klapp(b, false); b.focus(); } });

// Schieber: Start, Bewertungen, Ratgeber
$$('.schieber').forEach(s => {
  const bahn = s.querySelector('.bahn');
  const geh = r => {
    const ende = bahn.scrollWidth - bahn.clientWidth, x = bahn.scrollLeft, w = bahn.children[1].offsetLeft - bahn.children[0].offsetLeft;
    bahn.scrollTo({ left: r > 0 && x > ende - 5 ? 0 : r < 0 && x < 5 ? ende : x + r * w, behavior: ruhig ? 'instant' : 'smooth' });
  };
  s.querySelector('.vor').onclick = () => geh(-1); s.querySelector('.nach').onclick = () => geh(1);
  if (!s.classList.contains('start') || ruhig) return;
  // Läuft einmal durch und hält dann an; jede Berührung stoppt sofort
  let n = 0; const uhr = setInterval(() => { if (!document.hidden && !s.matches(':hover')) { geh(1); if (++n === bahn.children.length) clearInterval(uhr); } }, 6000);
  ['pointerdown', 'focusin', 'wheel'].forEach(e => s.addEventListener(e, () => clearInterval(uhr), { passive: true }));
});

// Zahlen zählen hoch, sobald echte Werte in data-ziel stehen
const zaehler = new IntersectionObserver(l => l.forEach(({ isIntersecting, target: b }) => {
  if (!isIntersecting) return; zaehler.unobserve(b); const t0 = performance.now();
  (function lauf() { const k = ruhig ? 1 : Math.min(1, (performance.now() - t0) / 1500); b.textContent = Math.round(b.dataset.ziel * (1 - (1 - k) ** 3)).toLocaleString('de-DE'); if (k < 1) requestAnimationFrame(lauf); })();
}));
$$('[data-ziel]').forEach(b => b.dataset.ziel && zaehler.observe(b));

// Portfolio: filtern und vergrößern
$$('.filter button').forEach(b => b.onclick = () => {
  const tu = () => { $$('.filter button').forEach(x => x.setAttribute('aria-pressed', x === b)); $$('.wand>*').forEach(x => { x.hidden = b.textContent !== 'Alle' && x.dataset.art !== b.textContent; }); };
  document.startViewTransition && !ruhig ? document.startViewTransition(tu) : tu();
});
const gross = document.querySelector('.gross');
if (gross) { $$('.wand button').forEach(b => b.onclick = () => { const i = b.querySelector('img'), g = gross.querySelector('img'); g.src = i.src; g.alt = i.alt; gross.showModal(); }); gross.onclick = () => gross.close(); }

// Nachricht: nichts geht an diese Website, es öffnet sich WhatsApp oder das E-Mail-Programm
const sende = (f, e, wahl = []) => {
  e.preventDefault(); const wa = e.submitter?.value !== 'mail';
  const text = [`Hallo Wärmetec, Anfrage: ${f.dataset.thema}`, '', ...[...wahl, ...new FormData(f)].filter(z => z[1].trim()).map(([k, v]) => `${k}: ${v.trim()}`)].join('\n');
  if (wa) window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  else location.href = `mailto:${MAIL}?subject=${encodeURIComponent('Anfrage: ' + f.dataset.thema)}&body=${encodeURIComponent(text.replace(/\n/g, '\r\n'))}`;
  f.querySelector('.hinweis').textContent = `${wa ? 'WhatsApp' : 'Ihr E-Mail-Programm'} öffnet sich mit dem fertigen Text. Dort nur noch auf Senden tippen. Passiert nichts? Rufen Sie uns an: 0157 736 138 35.`;
};
$$('.nachricht').forEach(f => f.addEventListener('submit', e => sende(f, e)));

// Angebot zum Durchklicken
$$('form.anfrage').forEach(f => {
  const teile = $$('.schritt', f), balken = f.querySelector('.balken'), wahl = new Map(); let i = 0;
  const gueltig = () => $$('input', teile[i]).every(x => x.reportValidity());
  const zeige = fokus => {
    teile.forEach((t, k) => { t.hidden = k !== i; }); balken.setAttribute('aria-valuenow', i + 1); balken.firstChild.style.scale = `${(i + 1) / teile.length} 1`;
    f.querySelector('.auswahl').textContent = [...wahl.values()].join(', ');
    if (fokus) { teile[i].querySelector('h2').focus({ preventScroll: true }); if (f.getBoundingClientRect().top < 80) f.scrollIntoView(); }
  };
  f.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.closest('.wahl')) { wahl.set(teile[i].dataset.name, b.value); $$('.wahl button', teile[i]).forEach(x => x.setAttribute('aria-pressed', x === b)); i++; zeige(true); }
    else if (b.matches('.zurueck')) { i--; zeige(true); } else if (b.matches('.weiter') && gueltig()) { i++; zeige(true); }
  });
  f.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input') && i < teile.length - 1) { e.preventDefault(); teile[i].querySelector('.weiter')?.click(); } });
  f.addEventListener('submit', e => sende(f, e, [...wahl])); zeige();
});

// Planer: Rechnung mit Richtwerten. Stand der Regeln 30.12.2026.
// Förderung: KfW-Zuschuss 458 (kfw.de/heizung). Fläche und Ertrag: Verbraucherzentrale, 5 bis 7 m² und rund 900 kWh je kWp.
// Speicher: HTW Berlin, höchstens 1,5 kWh je kWp und je 1.000 kWh Verbrauch. 0 % Umsatzsteuer bis 30 kWp: § 12 Abs. 3 UStG.
const foerderung = (w, tag = new Date()) => {
  if (tag >= new Date(2027, 3, 1)) return null; // shortcut: Für 2027 sind neue Regeln angekündigt, danach Zahlen erst prüfen und Datum hochsetzen
  const spaeter = tag >= new Date(2027, 1, 1), hoechst = spaeter ? 27250 : 28000, selbst = w.get('Selbst bewohnt') === 'Ja', alt = w.get('Heizung jetzt');
  const klima = selbst && (['Gas-Etagenheizung', 'Ölheizung', 'Nachtspeicher'].includes(alt) || alt === 'Gasheizung' && w.get('Alter der Heizung') === '20 Jahre oder älter') ? spaeter ? 12 : 16 : 0;
  const stufe = ['bis 30.000 €', 'bis 40.000 €', 'bis 50.000 €', 'bis 60.000 €'].indexOf(w.get('Einkommen')), rang = stufe < 0 || !selbst ? 9 : Math.max(0, stufe - (w.get('Kind im Haushalt') === 'Ja' ? 1 : 0));
  const einkommen = [40, 30, 10][rang] ?? 0, satz = Math.min(30 + klima + einkommen, rang === 0 ? 80 : 70);
  return { klima, einkommen, satz, hoechst, betrag: hoechst * satz / 100 };
};
const solar = w => {
  const f = parseInt(w.get('Freie Dachfläche')), v = parseInt(w.get('Stromverbrauch')), passt = f / 6, bedarf = v / 900;
  const kwp = Math.max(1, Math.round((w.get('Größe') === 'Passend zum Verbrauch' ? Math.min(passt, bedarf) : passt) * 2) / 2);
  return { kwp, ertrag: Math.round(kwp * 9) * 100, module: Math.ceil(kwp / .45), speicher: Math.round(Math.min(1.5 * kwp, 1.5 * v / 1000) * 2) / 2, v };
};
const zahl = n => n.toLocaleString('de-DE');
$$('form.planer').forEach(f => {
  const alle = $$('.schritt', f), balken = f.querySelector('.balken'), zurueck = f.querySelector('.zurueck'), stand = f.querySelector('.stand'), wahl = new Map(), weg = [alle[0]];
  const bereich = () => ({ Wärmepumpe: ['wp'], Solar: ['pv'], 'Solar mit Speicher': ['pv'], 'Alles zusammen': ['wp', 'pv'] }[wahl.get('Vorhaben')] || ['wp', 'pv']);
  const passt = t => t.dataset.fuer ? t.dataset.fuer.split(' ').some(x => bereich().includes(x)) && (t.dataset.wenn || '').split('&').filter(Boolean).every(r => { const [k, l] = r.split('='); return l.split('|').includes(wahl.get(k)); }) : true;
  const karte = (kopf, wert, text) => { const d = document.createElement('article'), h = document.createElement('h4'), b = document.createElement('b'), p = document.createElement('p'); h.textContent = kopf; b.textContent = wert; p.textContent = text; d.append(h, b, p); return d; };
  const rechne = () => {
    const k = [], w = wahl, wp = bereich().includes('wp'), pv = bereich().includes('pv');
    if (wp) {
      const neu = w.get('Baujahr') === 'Neubau', gut = neu || w.get('Vorlauf') === 'bis 55 Grad' || w.get('Wärme über') === 'Fußbodenheizung', heiss = !neu && w.get('Vorlauf') === 'über 55 Grad';
      k.push(karte('Passt eine Wärmepumpe?', heiss ? 'Erst Heizkörper prüfen' : gut ? 'Gute Voraussetzungen' : 'Gut möglich', heiss ? 'Über 55 Grad arbeitet sie weniger sparsam. Oft hilft es, einzelne Heizkörper zu tauschen oder zu dämmen.' : gut ? 'Bis etwa 55 Grad Heizwasser arbeitet eine Wärmepumpe sparsam.' : 'Entscheidend ist, ob an kalten Tagen etwa 55 Grad Heizwasser reichen. Das prüfen wir vor Ort.'));
      const z = !neu && w.get('Gebäude') === 'Einfamilienhaus' && foerderung(w);
      if (z) k.push(karte('Möglicher Zuschuss der KfW', `${z.satz} %, höchstens ${zahl(z.betrag)} €`, `30 % Grundförderung${z.klima ? `, ${z.klima} % Klimabonus` : ''}${z.einkommen ? `, ${z.einkommen} % Einkommensbonus` : ''}, gerechnet auf höchstens ${zahl(z.hoechst)} € Kosten. Nach den Regeln vom 30.12.2026. 2027 sinkt die Förderung schrittweise, es zählt der Tag des Antrags.`));
      else k.push(karte('Förderung', neu ? 'Nicht für Neubauten' : 'Klären wir mit Ihnen', neu ? 'Der KfW-Zuschuss für den Heizungstausch gilt für bestehende Gebäude.' : 'Für Ihr Gebäude gelten eigene Grenzen oder die Regeln wurden gerade geändert. Wir sehen uns das gemeinsam an.'));
      k.push(karte('Größe der Wärmepumpe', `für ${w.get('Wohnfläche')}`, 'Die Leistung legen wir nach der Heizlast fest, also nach Dämmung, Fenstern und Fläche. Eine Zahl nur aus Quadratmetern wäre geraten.'));
    }
    if (pv) {
      const s = solar(w), nord = w.get('Ausrichtung') === 'Norden', schatten = ['Oft', 'Zeitweise'].includes(w.get('Schatten'));
      k.push(karte('Größe der Solaranlage', `rund ${zahl(s.kwp)} kWp`, `Das sind etwa ${s.module} Module mit je 450 Watt. Gerechnet mit 6 m² Dach je kWp.`));
      k.push(karte('Strom im Jahr', `rund ${zahl(s.ertrag)} kWh`, `Ihr Verbrauch: ${zahl(s.v)} kWh. Gerechnet mit 900 kWh je kWp.${/E-Auto|Wärmepumpe|Beides/.test(w.get('Kommt dazu')) || wp ? ' Wärmepumpe und E-Auto brauchen zusätzlich Strom.' : ''}${nord || schatten ? ` ${nord ? 'Ein Dach nach Norden' : 'Schatten'} senkt den Ertrag, das messen wir vor Ort.` : ''}`));
      if (w.get('Vorhaben') !== 'Solar') k.push(karte('Größe des Speichers', `bis etwa ${zahl(s.speicher)} kWh`, `Größer lohnt sich selten, weil er dann kaum voll wird.${w.get('Strom bei Ausfall') === 'Ja' ? ' Für Strom bei Ausfall wählen wir ein Gerät, das das kann.' : ''}`));
      if (s.kwp <= 30 && w.get('Gebäude') !== 'Gewerbegebäude') k.push(karte('Umsatzsteuer', '0 %', 'Gilt für Kauf und Einbau von Solaranlage und Speicher am Wohnhaus bis 30 kWp, wenn Sie die Anlage selbst betreiben.'));
      if (w.get('Zustand') === 'Sanierung geplant') k.push(karte('Zuerst das Dach', 'Reihenfolge beachten', 'Erst sanieren, dann die Module. Sonst müssen sie wieder herunter.'));
    }
    const l = document.createElement('ol'); l.className = 'naechste';
    [...(wp ? ['Wir kommen vorbei und sehen uns Heizung, Heizkörper und den Platz draußen an.'] : []), ...(pv ? ['Wir prüfen Dach, Schatten und Zählerkasten.'] : []), 'Sie bekommen ein Angebot.', ...(wp && w.get('Baujahr') !== 'Neubau' ? ['Den Förderantrag stellen Sie bei der KfW, bevor die Arbeiten beginnen.'] : []), 'Dann wird eingebaut.', ...(pv ? ['Die Solaranlage wird beim Netzbetreiber angemeldet und innerhalb eines Monats im Marktstammdatenregister eingetragen.'] : [])].forEach(t => { const x = document.createElement('li'); x.textContent = t; l.append(x); });
    const h = document.createElement('h4'); h.textContent = 'So geht es weiter'; const g = document.createElement('div'); g.className = 'werte'; g.append(...k); f.querySelector('.ergebnis').replaceChildren(g, h, l);
  };
  const zeige = fokus => {
    const t = weg.at(-1), offen = alle.filter(passt), i = offen.indexOf(t), fragen = offen.filter(x => x.dataset.fuer).length;
    alle.forEach(x => { x.hidden = x !== t; }); zurueck.style.visibility = weg.length > 1 ? 'visible' : 'hidden';
    stand.textContent = t.dataset.fuer && i ? `Frage ${i + 1} von ${fragen}` : ''; const a = Math.min(1, i / fragen); balken.setAttribute('aria-valuenow', Math.round(a * 100)); balken.firstChild.style.scale = `${Math.max(.04, a)} 1`;
    if ('ergebnis' in t.dataset) rechne();
    f.querySelector('.auswahl').textContent = offen_text();
    if (fokus) { t.querySelector('h3').focus({ preventScroll: true }); if (f.getBoundingClientRect().top < 80) f.scrollIntoView(); }
  };
  const geheim = new Set(alle.filter(t => 'geheim' in t.dataset).map(t => t.dataset.name));
  const angaben = () => alle.filter(t => t.dataset.name && passt(t) && wahl.has(t.dataset.name) && !geheim.has(t.dataset.name)).map(t => [t.dataset.name, wahl.get(t.dataset.name)]);
  const offen_text = () => angaben().map(z => z[1]).join(', ');
  const vor = () => { const o = alle.filter(passt); weg.push(o[o.indexOf(weg.at(-1)) + 1]); zeige(true); };
  f.addEventListener('input', e => { if (e.target.type === 'range') e.target.previousElementSibling.textContent = `${zahl(+e.target.value)} ${e.target.closest('.schritt').dataset.einheit}`; });
  $$('input[type=range]', f).forEach(x => x.dispatchEvent(new Event('input', { bubbles: true })));
  f.addEventListener('click', e => {
    const b = e.target.closest('button'), t = weg.at(-1); if (!b) return;
    if (b.closest('.wahl')) { wahl.set(t.dataset.name, b.value); $$('.wahl button', t).forEach(x => x.setAttribute('aria-pressed', x === b)); vor(); }
    else if (b.matches('.weiter')) { wahl.set(t.dataset.name, `${t.querySelector('input').value} ${t.dataset.einheit}`); vor(); }
    else if (b.matches('.anfragen')) vor();
    else if (b.matches('.zurueck')) { weg.pop(); zeige(true); }
    else if (b.matches('.neu')) { wahl.clear(); weg.splice(1); $$('[aria-pressed=true]', f).forEach(x => x.setAttribute('aria-pressed', false)); zeige(true); }
  });
  f.addEventListener('submit', e => sende(f, e, angaben())); zeige();
});

// 3D-Haus: lädt erst, wenn man in die Nähe scrollt. Ohne 3D bleibt das Standbild stehen.
$$('.modell').forEach(k => {
  const lade = src => new Promise((ja, nein) => { const s = document.createElement('script'); s.src = src; s.onload = ja; s.onerror = nein; document.head.append(s); });
  const knoepfe = $$('[data-teil]', k), abend = k.querySelector('.abend'), text = k.querySelector('.mtext'); let haus, fokus = k.dataset.fokus;
  const zeig = (f = fokus) => { fokus = f; const an = abend.ariaPressed === 'true'; knoepfe.forEach(b => { const ja = b.dataset.teil === f; b.setAttribute('aria-pressed', ja); if (ja) text.textContent = an ? b.dataset.abend : b.dataset.tag; }); k.classList.toggle('dunkel', an); haus?.abend(an); haus?.zeig(f);
    if (!haus) { k.querySelector('img').src = `assets/foto/3d-${f}.webp`; k.querySelector('source').srcset = `assets/foto/m-3d-${f}.webp`; } };
  knoepfe.forEach(b => b.onclick = () => zeig(b.dataset.teil)); abend.onclick = () => { abend.setAttribute('aria-pressed', abend.ariaPressed !== 'true'); zeig(); }; k.addEventListener('teil', e => zeig(e.detail));
  const nah = new IntersectionObserver(async l => {
    if (!l.some(e => e.isIntersecting)) return; nah.disconnect();
    try { await lade('haus3d.js'); haus = await haus3d(k, fokus); zeig(); k.classList.add('bereit'); } catch { k.querySelector('canvas').remove(); }
  }, { rootMargin: '500px' }); nah.observe(k);
});
