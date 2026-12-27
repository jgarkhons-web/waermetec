// KI-Assistent im Chatfenster. Er verbindet sich erst nach dem Klick auf „Chat starten“ (Einwilligung) mit ElevenLabs.
// Antworten werden immer als reiner Text eingesetzt, nie als HTML. Verschickt wird nichts von selbst.
(() => {
  const E = window.WAERMETEC, starter = document.getElementById('chat-auf'), ADRESSE = 'wss://api.elevenlabs.io/v1/convai/conversation?agent_id=';
  if (!E.chat || !window.WebSocket || !window.HTMLDialogElement) return;
  const el = (tag, klasse, text) => { const n = document.createElement(tag); if (klasse) n.className = klasse; if (text) n.textContent = text; return n; };
  const d = el('dialog', 'chat'); d.setAttribute('aria-labelledby', 'chat-titel');
  d.innerHTML = `<div class="chat-kopf"><div><h2 id="chat-titel">Frage stellen</h2><p>KI-Assistent von Wärmetec</p></div><button type="button" class="chat-zu">Schließen</button></div>
    <div class="chat-start"><p>Hier antwortet eine KI auf Fragen zu Heizung, Bad und Lüftung. Sie kann sich irren. Wichtiges klären Sie bitte am Telefon.</p>
      <p>Ihre Nachrichten und Ihre IP-Adresse gehen dafür an unseren Dienstleister ElevenLabs, auch in die USA. Die Gespräche werden dort nach 14 Tagen gelöscht. Mit „Chat starten“ stimmen Sie dem zu. <a href="datenschutz.html#chat">Datenschutz</a></p>
      <button type="button" class="knopf chat-los">Chat starten</button>
      <p>Bei Gasgeruch nicht chatten: Haus verlassen, draußen die 112 anrufen.</p></div>
    <div class="chat-raum" hidden><div class="chat-verlauf" role="log" aria-live="polite" tabindex="0" aria-label="Gesprächsverlauf"></div>
      <div class="chat-tipps"></div>
      <form class="chat-form"><label for="chat-text">Ihre Nachricht</label><textarea id="chat-text" rows="2" maxlength="1000" enterkeyhint="send"></textarea><button class="knopf">Senden</button></form></div>`;
  document.body.append(d);
  const $ = s => d.querySelector(s), verlauf = $('.chat-verlauf'), feld = $('textarea'), TIPPS = ['Meine Heizung bleibt kalt', 'Ich plane ein neues Bad', 'Welche Lüftung passt zu mir?', 'Ich möchte einen Termin'];
  let ws = null, bereit = null, warten = 0, ruhe = 0, gesendet = 0, punkte = null; const protokoll = [];

  const runter = () => { verlauf.scrollTop = verlauf.scrollHeight; };
  const zeigeAb = n => { verlauf.scrollTop = Math.min(verlauf.scrollTop, n.offsetTop - verlauf.offsetTop - 12); }; // lange Antworten von oben lesen
  const mitLinks = (ziel, text) => { // macht nur Telefonnummer und E-Mail des Betriebs klickbar
    for (const teil of text.split(/(0157[ /-]?736[ -]?138[ -]?35|info@waermetec\.com)/)) {
      if (/^0157/.test(teil) || teil === 'info@waermetec.com') { const a = el('a', '', teil); a.href = teil[0] === '0' ? 'tel:+4915773613835' : 'mailto:' + teil; ziel.append(a); } else ziel.append(teil);
    }
  };
  const sage = (wer, text) => { const p = el('p', wer); p.append(el('span', 'chat-wer', wer === 'ich' ? 'Sie: ' : 'Assistent: ')); mitLinks(p, text); verlauf.append(p); runter(); if (wer === 'er') zeigeAb(verlauf.lastElementChild.previousElementSibling?.matches('.chat-anfrage') ? p.previousElementSibling : p); };
  const fertig = () => { clearTimeout(warten); punkte?.remove(); punkte = null; $('.chat-form button').disabled = false; };
  const denkt = () => { fertig(); punkte = el('p', 'er denkt', 'Schreibt'); verlauf.append(punkte); runter(); $('.chat-form button').disabled = true; warten = setTimeout(() => stoerung(), 30000); };
  const stoerung = () => { fertig(); trenne(); $('.chat-tipps').hidden = true; sage('er', 'Gerade kommt keine Antwort. Rufen Sie uns bitte an: 0157 736 138 35. Oder schreiben Sie an info@waermetec.com.'); };
  const trenne = () => { clearTimeout(ruhe); const alt = ws; ws = null; bereit = null; if (alt) { alt.onclose = alt.onmessage = alt.onerror = null; alt.close(); } };
  const wach = () => { clearTimeout(ruhe); ruhe = setTimeout(trenne, 240000); }; // nach vier Minuten Pause Verbindung schließen, die nächste Nachricht öffnet sie neu

  const anfrage = a => {
    const z = [['Anliegen', a.anliegen], ['Gebäude', a.gebaeude], ['Wann', a.wann], ['Name', a.name], ['Erreichbar unter', a.kontakt], ['Ort', a.ort]].filter(x => typeof x[1] === 'string' && x[1].trim()).map(([k, v]) => [k, v.trim().slice(0, 600)]);
    const text = ['Hallo Wärmetec, ich habe eine Anfrage.', '', ...z.map(x => x.join(': '))].join('\n'), kasten = el('div', 'chat-anfrage'), dl = el('dl');
    z.forEach(([k, v]) => dl.append(el('dt', '', k), el('dd', '', v))); kasten.append(el('h3', '', 'Ihre Anfrage'), dl);
    const link = (t, k, href) => { const l = el('a', k, t); l.href = href; l.rel = 'noopener'; if (href.startsWith('https')) l.target = '_blank'; kasten.append(l); };
    if (E.whatsapp) link('Mit WhatsApp senden', 'knopf', `https://wa.me/${E.whatsapp}?text=${encodeURIComponent(text)}`);
    link('Als E-Mail senden', 'knopf hell', `mailto:info@waermetec.com?subject=${encodeURIComponent('Anfrage über die Website')}&body=${encodeURIComponent(text.replace(/\n/g, '\r\n'))}`);
    verlauf.querySelector('.chat-anfrage')?.remove(); verlauf.append(kasten); runter();
  };

  const verbinde = () => bereit ||= new Promise((gut, schlecht) => {
    const neu = protokoll.length === 0, w = ws = new WebSocket(ADRESSE + encodeURIComponent(E.chat), ['convai']); let erste = true;
    const zeit = setTimeout(() => schlecht(), 12000), schick = o => w.send(JSON.stringify(o));
    w.onopen = () => schick({ type: 'conversation_initiation_client_data', conversation_config_override: { conversation: { text_only: true } } });
    w.onmessage = m => {
      let e; try { e = JSON.parse(m.data); } catch { return; }
      if (e.type === 'conversation_initiation_metadata') { if (!neu) schick({ type: 'contextual_update', text: 'Das Gespräch geht weiter. Bisheriger Verlauf:\n' + protokoll.slice(-12).join('\n') }); }
      else if (e.type === 'ping') setTimeout(() => w.readyState === 1 && schick({ type: 'pong', event_id: e.ping_event.event_id }), e.ping_event.ping_ms || 0);
      else if (e.type === 'agent_response') {
        const t = (e.agent_response_event.agent_response || '').trim(), gruss = erste; erste = false; if (gruss) { clearTimeout(zeit); gut(schick); if (!neu) return; } if (!t) return; // erst nach der Begrüßung weiterschreiben, sonst geht die nächste Nachricht verloren
        fertig(); sage('er', t); protokoll.push('Assistent: ' + t);
      } else if (e.type === 'client_tool_call') {
        const c = e.client_tool_call, p = c.parameters || {}, ok = c.tool_name === 'anfrage_vorbereiten' && p.name && p.kontakt && p.anliegen; if (ok) anfrage(p);
        schick({ type: 'client_tool_result', tool_call_id: c.tool_call_id, result: ok ? 'Zusammenfassung mit den Knöpfen WhatsApp und E-Mail wird angezeigt. Noch nichts gesendet.' : 'Es fehlen Angaben: Anliegen, Name und Kontakt sind nötig.', is_error: !ok });
      }
    };
    w.onclose = () => { clearTimeout(zeit); if (ws === w) { ws = null; bereit = null; } if (punkte) stoerung(); schlecht(); };
  });

  const sende = async text => {
    text = text.trim(); if (!text || punkte) return;
    if (++gesendet > 60) { sage('er', 'Das war ein langes Gespräch. Am besten klären wir den Rest am Telefon: 0157 736 138 35.'); return; }
    $('.chat-tipps').hidden = true; sage('ich', text); denkt();
    try { const schick = await verbinde(); schick({ type: 'user_message', text: text + '\n\n[Antworte in der Sprache dieser Nachricht.]' }); protokoll.push('Kunde: ' + text); wach(); } catch { if (punkte) stoerung(); }
  };
  TIPPS.forEach(t => { const b = el('button', '', t); b.type = 'button'; b.onclick = () => sende(t); $('.chat-tipps').append(b); });
  $('.chat-los').onclick = async () => { $('.chat-start').hidden = true; $('.chat-raum').hidden = false; denkt(); feld.focus(); try { await verbinde(); wach(); } catch { if (punkte) stoerung(); } };
  $('.chat-form').onsubmit = e => { e.preventDefault(); if (punkte) return; const t = feld.value; feld.value = ''; sende(t); feld.focus(); };
  feld.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('.chat-form').requestSubmit(); } };
  $('.chat-zu').onclick = () => d.close();
  document.querySelectorAll('[data-chat]').forEach(b => { b.hidden = false; b.addEventListener('click', e => { e.preventDefault(); d.showModal(); }); });
  addEventListener('pagehide', trenne);
  // Im Kontaktbereich verschwindet der schwebende Knopf, dort steht ein eigener
  new IntersectionObserver(([x]) => starter.classList.toggle('weg', x.isIntersecting)).observe(document.getElementById('kontakt'));
})();
