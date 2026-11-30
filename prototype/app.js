'use strict';
/* Raumreservierung HTW Berlin – Klickdummy. Vanilla JavaScript, kein Backend.
   Fachbegriffe und Regeln: docs/product-prototype/01-konzept.md, 03-htw-anpassung.md
   Screens:                 docs/product-prototype/02-screens.md, 03-htw-anpassung.md */

/* =====================================================================
   Hilfsfunktionen
   ===================================================================== */
const WOCHENTAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const SCHLOSS = '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M4 7V5a4 4 0 0 1 8 0v2h1.5v8h-11V7H4zm2 0h4V5a2 2 0 0 0-4 0v2z"/></svg>';
const SEITENGROESSE = 12;

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function minZuZeit(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
function datumKurz(key) { const d = keyZuDatum(key); return WOCHENTAGE[d.getDay()] + ', ' + pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.'; }
function jetztKey() { return datumKey(new Date(state.jetzt)); }
function jetztMin() { const d = new Date(state.jetzt); return d.getHours() * 60 + d.getMinutes(); }
function datumRelativ(key) {
  const heute = jetztKey();
  if (key === heute) return 'heute, ' + datumKurz(key);
  if (key === plusTage(heute, 1)) return 'morgen, ' + datumKurz(key);
  if (key === plusTage(heute, -1)) return 'gestern, ' + datumKurz(key);
  return datumKurz(key);
}
function uhrzeit(von, bis) { return minZuZeit(von) + '–' + minZuZeit(bis) + ' Uhr'; }
function personen(n) { return n + (n === 1 ? ' Person' : ' Personen'); }
function student(id) { return STUDIERENDE.find(s => s.id === id) || { id, name: id }; }
function raum(id) { return RAEUME.find(r => r.id === id); }
function initialen(name) { return name.split(' ').map(t => t[0]).join('').slice(0, 2).toUpperCase(); }
function lsfLink(r) {
  return 'https://lsf.htw-berlin.de/qisserver/rds?state=verpublish&status=init&vmfile=no&moduleCall=webInfo&publishConfFile=webInfoRaum&publishSubDir=raum&keep=y&raum.rgid=' + r.id;
}
function fehlerListe(fehler) {
  if (!fehler.length) return '';
  return `<div class="meldung fehler" role="alert"><ul>${fehler.map(f => `<li>${f}</li>`).join('')}</ul></div>`;
}

/* =====================================================================
   Zustand
   ===================================================================== */
function neuerZustand(ich = null) {
  const heute = datumKey(new Date());
  const daten = erzeugeBeispieldaten(heute);
  return {
    ich,                                      // angemeldete Kennung (S0)
    jetzt: zeitpunkt(heute, 9 * 60 + 40),     // simulierte Uhrzeit (Demo-Uhr)
    lehre: daten.lehrbelegungen,
    reservierungen: daten.reservierungen,
    naechsteNr: daten.naechsteNr,
    suche: null,                              // letzte Raumsuche (S1)
    anzahl: SEITENGROESSE,                    // sichtbare Treffer in S2
    entwurf: null,                            // Reservierung in Arbeit (S4)
    nachAnmeldung: null                       // Ziel nach dem Anmelden
  };
}
let state = neuerZustand();

/* =====================================================================
   Fachlogik (Regeln R1–R9)
   ===================================================================== */
const AKTIV = ['Bestätigt', 'Eingecheckt'];
function istAktiv(r) { return AKTIV.includes(r.status); }
function betrifftMich(r) { return r.organisator === state.ich || r.teilnehmende.includes(state.ich); }
function beginnVon(r) { return zeitpunkt(r.datum, r.von); }
function endeVon(r) { return zeitpunkt(r.datum, r.bis); }
function nachBeginn(a, b) { return beginnVon(a) - beginnVon(b); }

function meineBerechtigungen(id = state.ich) { return BERECHTIGUNGEN.filter(b => b.student === id); }
/** R8: frei zugängliche Räume darf jede Person reservieren, Projekträume nur mit Berechtigung */
function berechtigung(r, id = state.ich) {
  if (r.zugang === 'offen') return null;
  return meineBerechtigungen(id).find(b => b.raeume.includes(r.name)) || null;
}
function darfReservieren(r, id = state.ich) { return r.zugang === 'offen' || !!berechtigung(r, id); }

/** Alles, was einen Raum an einem Tag belegt: Lehre und aktive Reservierungen */
function belegungen(raumId, datum) {
  const lehre = state.lehre
    .filter(l => l.raum === raumId && l.datum === datum)
    .map(l => ({ art: 'lehre', von: l.von, bis: l.bis, titel: 'Lehre: ' + l.veranstaltung }));
  const res = state.reservierungen
    .filter(r => r.raum === raumId && r.datum === datum && istAktiv(r))
    .map(r => ({ art: betrifftMich(r) ? 'eigen' : 'reserviert', von: r.von, bis: r.bis, titel: betrifftMich(r) ? 'Deine Reservierung' : 'Reserviert von einer anderen Gruppe' }));
  return [...lehre, ...res].sort((a, b) => a.von - b.von);
}
/** R1: frei, wenn weder Lehre noch aktive Reservierung überlappt */
function istFrei(raumId, datum, von, bis) {
  return !belegungen(raumId, datum).some(b => b.von < bis && von < b.bis);
}
function freiBis(raumId, datum, bis) {
  const naechste = belegungen(raumId, datum).find(b => b.von >= bis);
  return naechste ? naechste.von : null;
}
function passtText(r, text) {
  const t = text.trim().toLowerCase().replace(/\s+/g, ' ');
  return !t || r.kurz.toLowerCase().includes(t) || r.name.toLowerCase().includes(t);
}
function freieRaeume(s) {
  return RAEUME
    .filter(r => r.kapazitaet >= s.personen)
    .filter(r => s.standort === 'alle' || r.standort === s.standort)
    .filter(r => s.zugang === 'alle' || (s.zugang === 'offen' ? r.zugang === 'offen' : r.zugang === 'projekt' && !!berechtigung(r)))
    .filter(r => passtText(r, s.text))
    .filter(r => istFrei(r.id, s.datum, s.von, s.bis))
    .sort((a, b) => (darfReservieren(b) - darfReservieren(a)) || (a.kapazitaet - b.kapazitaet) || a.name.localeCompare(b.name, 'de', { numeric: true }));
}
/** R3 und R4: Dauer und zeitlicher Rahmen */
function pruefeZeit(datum, von, bis) {
  const f = [];
  if (!datum) return ['Bitte wähle ein Datum.'];
  if (bis <= von) f.push('Das Ende muss nach dem Beginn liegen.');
  else if (bis - von < REGELN.minDauer) f.push('Eine Reservierung dauert mindestens 30 Minuten.');
  else if (bis - von > REGELN.maxDauer) f.push('Eine Reservierung darf höchstens 4 Stunden dauern.');
  if (zeitpunkt(datum, von) < state.jetzt) f.push('Der Beginn liegt in der Vergangenheit. Bitte wähle eine spätere Uhrzeit.');
  if (datum > plusTage(jetztKey(), REGELN.maxTageVoraus)) f.push('Du kannst höchstens 14 Tage im Voraus reservieren.');
  return f;
}
function meineAktiven() { return state.reservierungen.filter(r => betrifftMich(r) && istAktiv(r)).sort(nachBeginn); }
function aktiveAlsOrganisator() { return state.reservierungen.filter(r => r.organisator === state.ich && istAktiv(r)).length; }
function standardSuche() {
  let datum = jetztKey();
  let von = Math.max(REGELN.tagBeginn, Math.ceil((jetztMin() + 1) / REGELN.raster) * REGELN.raster);
  if (von + 120 > REGELN.tagEnde) { datum = plusTage(datum, 1); von = 600; }
  return { datum, von, bis: von + 120, personen: 4, standort: 'alle', zugang: 'alle', text: '' };
}

/* =====================================================================
   Routing und Rendering
   ===================================================================== */
const VIEWS = {};
const AKTIONEN = {};    // Klicks auf [data-action]
const FORMULARE = {};   // submit je Formular-ID
const EINGABEN = {};    // input je Formular-ID

function aktuelleRoute() {
  const [name, param] = location.hash.replace(/^#\/?/, '').split('/');
  return { name: name || 'finden', param: param ? decodeURIComponent(param) : '' };
}
function umleiten(hash) { setTimeout(() => location.replace(hash)); return ''; }
function gehe(hash) { if (location.hash === hash) render(); else location.hash = hash; }

function render() {
  const { name, param } = aktuelleRoute();
  const main = document.getElementById('main');
  if (!state.ich) {
    main.innerHTML = viewAnmelden();
    document.getElementById('nav').innerHTML = '';
    document.getElementById('nutzer').innerHTML = '';
  } else {
    const view = VIEWS[name] || VIEWS.finden;
    main.innerHTML = view(param);
    renderNav(name);
  }
  renderDemo();
}

function renderNav(route) {
  const bereich = ['meine', 'reservierung', 'bestaetigung'].includes(route) ? 'meine'
    : route === 'berechtigungen' ? 'berechtigungen' : 'finden';
  const n = meineAktiven().length;
  const link = (ziel, text) => `<a href="#/${ziel}"${bereich === ziel ? ' aria-current="page"' : ''}>${text}</a>`;
  document.getElementById('nav').innerHTML = `<div class="navband-inner">
    ${link('finden', 'Raum finden')}
    ${link('meine', 'Meine Reservierungen' + (n ? `<span class="badge" aria-label="${n} aktiv">${n}</span>` : ''))}
    ${link('berechtigungen', 'Projekträume')}
    <button type="button" data-action="hilfe">Hilfe</button>
  </div>`;
  const ich = student(state.ich);
  document.getElementById('nutzer').innerHTML = `
    <span class="avatar" aria-hidden="true">${initialen(ich.name)}</span>
    <span class="nutzer-name">${esc(ich.name)}<small>${ich.id}</small></span>
    <button type="button" class="btn klein" data-action="abmelden">Abmelden</button>`;
}

let toastTimer;
function meldung(text, art = 'ok') {
  const t = document.getElementById('toast');
  t.textContent = text;
  t.className = 'toast sichtbar' + (art === 'fehler' ? ' fehler' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = 'toast'; }, 4000);
}

/* =====================================================================
   S0 – Anmelden mit dem HTW-Account
   ===================================================================== */
function viewAnmelden() {
  return `
  <div class="anmelden">
    <section class="karte">
      <p class="etikett">Raumreservierung</p>
      <h1>Anmelden mit deinem HTW-Account</h1>
      <p>Reserviere freie Seminar-, Besprechungs- und Projekträume der HTW Berlin für deine Projektgruppe.</p>
      <form id="anmelden" class="formular" novalidate>
        <label>HTW-Kennung <span class="feldhinweis">„s0“ und deine 6-stellige Matrikelnummer</span>
          <input name="kennung" autocomplete="username" placeholder="s0123456" maxlength="8" spellcheck="false" autocapitalize="off">
        </label>
        <div id="anmelden-fehler" class="fehlerliste" aria-live="polite"></div>
        <div class="knoepfe"><button class="btn primaer" type="submit">Anmelden <span aria-hidden="true">→</span></button></div>
      </form>
      <div class="meldung warnung abstand">
        <strong>Prototyp – kein echtes Login.</strong> Hier wird kein Passwort abgefragt. Bitte gib in diesem Prototyp nie dein echtes Passwort ein.
        Im Betrieb würdest du zur zentralen Anmeldung der HTW Berlin (Single Sign-on) weitergeleitet.
      </div>
    </section>
    <section class="karte">
      <h2>Zum Ausprobieren</h2>
      <p class="muted klein">Demo-Konten mit vorbereiteten Reservierungen und Projektberechtigungen:</p>
      <ul class="demo-konten">
        ${DEMO_KONTEN.map(id => `<li><button type="button" class="btn" data-action="demo-anmelden" data-id="${id}">
          <span>${esc(student(id).name)}</span><span class="muted klein">${id}</span></button></li>`).join('')}
      </ul>
      <p class="muted klein">Jede andere Kennung im richtigen Format funktioniert auch – du startest dann ohne Reservierungen und ohne Projektberechtigung.</p>
    </section>
  </div>`;
}
function anmelden(kennung) {
  if (!STUDIERENDE.some(s => s.id === kennung)) STUDIERENDE.push({ id: kennung, name: kennung });
  state.ich = kennung;
  state.suche = null;
  state.entwurf = null;
  const ziel = state.nachAnmeldung || '#/finden';
  state.nachAnmeldung = null;
  gehe(ziel);
  meldung('Angemeldet als ' + student(kennung).name + '.');
}
FORMULARE.anmelden = form => {
  const k = form.kennung.value.trim().toLowerCase();
  if (!REGELN.kennung.test(k)) {                                                         // R9
    form.kennung.setAttribute('aria-invalid', 'true');
    document.getElementById('anmelden-fehler').innerHTML =
      fehlerListe(['Die Kennung besteht aus „s0“ und deiner 6-stelligen Matrikelnummer, z. B. s0123456.']);
    form.kennung.focus();
    return;
  }
  anmelden(k);
};
EINGABEN.anmelden = (form, feld) => {
  feld.removeAttribute('aria-invalid');
  document.getElementById('anmelden-fehler').innerHTML = '';
};
AKTIONEN['demo-anmelden'] = el => anmelden(el.dataset.id);
AKTIONEN.abmelden = () => {
  state.ich = null;
  state.suche = null;
  state.entwurf = null;
  gehe('#/finden');
  meldung('Du bist abgemeldet.');
};

/* =====================================================================
   S1 – Raum finden
   ===================================================================== */
function zeitOptionen(gewaehlt) {
  let h = '';
  for (let m = REGELN.tagBeginn; m <= REGELN.tagEnde; m += REGELN.raster) {
    h += `<option value="${m}"${m === gewaehlt ? ' selected' : ''}>${minZuZeit(m)} Uhr</option>`;
  }
  return h;
}

VIEWS.finden = () => {
  const s = state.suche || standardSuche();
  const fehler = pruefeZeit(s.datum, s.von, s.bis);
  const naechste = meineAktiven()[0];
  return `
  <p class="etikett">Raumreservierung</p>
  <h1>Einen ruhigen Raum für deine Gruppe finden</h1>
  <p class="lead">Reserviere einen freien Raum der HTW Berlin, um mit deiner Projektgruppe ungestört zu arbeiten.</p>
  <ol class="schritte" aria-label="So funktioniert es">
    <li><strong>Zeit wählen</strong><span>Wann wollt ihr arbeiten, wo und wie viele seid ihr?</span></li>
    <li><strong>Raum aussuchen</strong><span>Du siehst nur Räume, die dann frei sind. Projekträume nur mit Berechtigung.</span></li>
    <li><strong>Vor Ort einchecken</strong><span>Zu Beginn kurz einchecken, damit der Raum für euch reserviert bleibt.</span></li>
  </ol>
  ${naechste ? `<div class="meldung info" style="margin-bottom:16px">
      <strong>Deine nächste Reservierung:</strong> Raum ${raum(naechste.raum).kurz}, ${datumRelativ(naechste.datum)}, ${uhrzeit(naechste.von, naechste.bis)}
      – <a class="pfeil" href="#/reservierung/${naechste.id}">ansehen</a></div>` : ''}
  <form id="suche" class="karte formular" novalidate>
    <h2>Wann, wo und mit wie vielen Personen?</h2>
    <div class="feldgruppe">
      <label>Datum
        <input type="date" name="datum" value="${s.datum}" min="${jetztKey()}" max="${plusTage(jetztKey(), REGELN.maxTageVoraus)}" required>
      </label>
      <label>Von <select name="von">${zeitOptionen(s.von)}</select></label>
      <label>Bis <select name="bis">${zeitOptionen(s.bis)}</select></label>
      <label><span>Personen <span class="feldhinweis">(inkl. dir)</span></span>
        <input type="number" name="personen" min="1" max="120" value="${s.personen}" inputmode="numeric">
      </label>
      <label class="breit">Standort
        <select name="standort">
          <option value="alle"${s.standort === 'alle' ? ' selected' : ''}>Alle Standorte</option>
          ${Object.entries(STANDORTE).map(([k, v]) => `<option value="${k}"${s.standort === k ? ' selected' : ''}>${v} (${k})</option>`).join('')}
        </select>
      </label>
    </div>
    <div id="suche-fehler" class="fehlerliste" aria-live="polite">${fehlerListe(fehler)}</div>
    <div class="knoepfe"><button class="btn primaer" type="submit"${fehler.length ? ' disabled' : ''}>Freie Räume anzeigen <span aria-hidden="true">→</span></button></div>
    <details class="hilfe"><summary>Was sind Projekträume?</summary>
      <p>Labore, Werkstätten und ähnliche Räume sind nicht öffentlich zugänglich. Du kannst sie nur reservieren, wenn du eine Zugangsberechtigung hast – z. B. über dein Projekt. Welche du hast, siehst du unter „Projekträume“.</p></details>
    <details class="hilfe"><summary>Warum höchstens 4 Stunden?</summary>
      <p>Damit möglichst viele Gruppen einen Raum bekommen, dauert eine Reservierung höchstens 4 Stunden. Du kannst bis zu 14 Tage im Voraus reservieren und höchstens 2 Reservierungen gleichzeitig organisieren.</p></details>
    <details class="hilfe"><summary>Was heißt „einchecken“?</summary>
      <p>Wenn ihr im Raum seid, tippt eine Person aus der Gruppe auf „Einchecken“. Das geht ab Beginn bis 15 Minuten danach. Ohne Check-in wird der Raum wieder freigegeben.</p></details>
  </form>`;
};

function leseSuche(form) {
  const fd = new FormData(form);
  const p = parseInt(fd.get('personen'), 10);
  return {
    datum: fd.get('datum'),
    von: Number(fd.get('von')),
    bis: Number(fd.get('bis')),
    personen: Number.isFinite(p) ? Math.max(1, Math.min(120, p)) : 1,
    standort: fd.get('standort'),
    zugang: state.suche ? state.suche.zugang : 'alle',
    text: ''
  };
}
EINGABEN.suche = (form, feld) => {
  if (feld.name === 'von' && Number(form.bis.value) <= Number(form.von.value)) {
    form.bis.value = String(Math.min(Number(form.von.value) + 120, REGELN.tagEnde));
  }
  const s = leseSuche(form);
  const f = pruefeZeit(s.datum, s.von, s.bis);
  form.querySelector('#suche-fehler').innerHTML = fehlerListe(f);
  form.querySelector('[type=submit]').disabled = f.length > 0;
};
FORMULARE.suche = form => {
  const s = leseSuche(form);
  if (pruefeZeit(s.datum, s.von, s.bis).length) return;
  state.suche = s;
  state.anzahl = SEITENGROESSE;
  gehe('#/raeume');
};

/* =====================================================================
   S2 – Freie Räume
   ===================================================================== */
function zugangTag(r) {
  if (r.zugang === 'offen') return '<span class="tag tag-offen">Frei zugänglich</span>';
  return berechtigung(r)
    ? `<span class="tag tag-projekt-ok">${SCHLOSS} Projektraum · du bist berechtigt</span>`
    : `<span class="tag tag-projekt">${SCHLOSS} Projektraum · nur mit Berechtigung</span>`;
}
function raumKarte(r) {
  const s = state.suche;
  const fb = freiBis(r.id, s.datum, s.bis);
  const darf = darfReservieren(r);
  return `<li><a class="karte raumkarte${darf ? '' : ' gesperrt'}" href="#/raum/${r.id}">
    <span class="raumkopf"><strong class="raumnr">${esc(r.kurz)}</strong><span class="muted klein">ca. ${r.kapazitaet} Plätze</span></span>
    <span class="muted klein">${esc(r.raumartLesbar)} · ${STANDORTE[r.standort]}</span>
    ${zugangTag(r)}
    <span class="freibis">✓ Frei ${fb === null ? 'bis Tagesende' : 'bis ' + minZuZeit(fb) + ' Uhr'}</span>
    <span class="pfeil">Details ansehen</span>
  </a></li>`;
}
function raeumeErgebnis(s) {
  const liste = freieRaeume(s);
  if (!liste.length) return leerRaeume(s);
  const reservierbar = liste.filter(r => darfReservieren(r)).length;
  const sichtbar = liste.slice(0, state.anzahl);
  return `<p class="muted">${liste.length === 1 ? '1 Raum ist' : liste.length + ' Räume sind'} frei, ${reservierbar === liste.length ? 'alle' : 'davon ' + reservierbar} für dich reservierbar.
      ${liste.length > sichtbar.length ? `Angezeigt: ${sichtbar.length}.` : ''}</p>
    <ul class="raumliste">${sichtbar.map(raumKarte).join('')}</ul>
    ${liste.length > sichtbar.length ? `<div class="knoepfe mitte abstand"><button type="button" class="btn" data-action="mehr">Weitere ${Math.min(SEITENGROESSE, liste.length - sichtbar.length)} Räume anzeigen</button></div>` : ''}`;
}
function chips(aktion, aktuell, optionen) {
  return optionen.map(([wert, text]) =>
    `<button type="button" class="chip" data-action="${aktion}" data-wert="${wert}" aria-pressed="${aktuell === wert}">${text}</button>`).join('');
}

VIEWS.raeume = () => {
  const s = state.suche;
  if (!s) return umleiten('#/finden');
  return `
  <p class="zurueck"><a href="#/finden">← Suche ändern</a></p>
  <h1>Freie Räume</h1>
  <div class="karte suchzeile">
    <span><strong>${datumRelativ(s.datum)}</strong> · ${uhrzeit(s.von, s.bis)} · ${personen(s.personen)}</span>
    <a class="btn klein" href="#/finden">Suche ändern</a>
  </div>
  <div class="filterblock">
    <div class="filter" role="group" aria-label="Standort">
      <span class="filtername">Standort</span>
      ${chips('filter-standort', s.standort, [['alle', 'Alle'], ...Object.keys(STANDORTE).map(k => [k, k])])}
    </div>
    <div class="filter" role="group" aria-label="Zugang">
      <span class="filtername">Zugang</span>
      ${chips('filter-zugang', s.zugang, [['alle', 'Alle'], ['offen', 'Frei zugänglich'], ['projekt', 'Meine Projekträume']])}
    </div>
    <form id="raumfilter" class="filter" role="search" onsubmit="return false">
      <label for="raumtext" class="filtername">Raum</label>
      <input id="raumtext" name="text" type="search" value="${esc(s.text)}" placeholder="z. B. C 126 oder Gebäude G" autocomplete="off">
    </form>
  </div>
  <div id="raumergebnis" aria-live="polite">${raeumeErgebnis(s)}</div>`;
};

function aktualisiereErgebnis() { document.getElementById('raumergebnis').innerHTML = raeumeErgebnis(state.suche); }
AKTIONEN['filter-standort'] = el => { state.suche.standort = el.dataset.wert; state.anzahl = SEITENGROESSE; render(); };
AKTIONEN['filter-zugang'] = el => { state.suche.zugang = el.dataset.wert; state.anzahl = SEITENGROESSE; render(); };
AKTIONEN.mehr = () => { state.anzahl += SEITENGROESSE; aktualisiereErgebnis(); };
EINGABEN.raumfilter = (form, feld) => { state.suche.text = feld.value; state.anzahl = SEITENGROESSE; aktualisiereErgebnis(); };

/* ---------- Vorschläge, wenn kein Raum frei ist ---------- */
function alternativen(s) {
  const alt = [];
  const anzahlText = n => (n === 1 ? '1 Raum' : n + ' Räume') + ' frei';
  for (const d of [60, -60, 120, -120]) {
    const von = s.von + d, bis = s.bis + d;
    if (von < REGELN.tagBeginn || bis > REGELN.tagEnde || pruefeZeit(s.datum, von, bis).length) continue;
    const n = freieRaeume({ ...s, von, bis }).length;
    if (n) alt.push({ text: uhrzeit(von, bis), info: anzahlText(n), attrs: `data-von="${von}" data-bis="${bis}"` });
    if (alt.length >= 2) break;
  }
  if (s.text) {
    const n = freieRaeume({ ...s, text: '' }).length;
    if (n) alt.push({ text: 'Ohne Raumsuche', info: anzahlText(n), attrs: 'data-text="1"' });
  }
  if (s.standort !== 'alle') {
    const n = freieRaeume({ ...s, standort: 'alle' }).length;
    if (n) alt.push({ text: 'An allen Standorten', info: anzahlText(n), attrs: 'data-standort="1"' });
  }
  if (s.zugang !== 'alle') {
    const n = freieRaeume({ ...s, zugang: 'alle' }).length;
    if (n) alt.push({ text: 'Alle Räume statt nur ' + (s.zugang === 'offen' ? 'frei zugänglicher' : 'deiner Projekträume'), info: anzahlText(n), attrs: 'data-zugang="1"' });
  }
  return alt;
}
function leerRaeume(s) {
  const alt = alternativen(s);
  const keineBerechtigung = s.zugang === 'projekt' && !meineBerechtigungen().length;
  return `<div class="karte leer">
    <h2>${keineBerechtigung ? 'Du hast noch keine Berechtigung für Projekträume.' : 'Für diese Zeit ist kein passender Raum frei.'}</h2>
    ${keineBerechtigung ? '<p class="muted">Berechtigungen vergibt deine Projektbetreuung oder die Laborleitung.</p>' : ''}
    ${alt.length
      ? `<p class="muted">Diese Möglichkeiten gibt es stattdessen:</p>
         <ul class="vorschlaege">${alt.map(a => `<li><button type="button" class="btn" data-action="alternative" ${a.attrs}><span>${a.text}</span><span class="freibis">${a.info} →</span></button></li>`).join('')}</ul>`
      : '<p class="muted">Versuche einen anderen Tag oder eine kleinere Gruppe.</p>'}
    <div class="knoepfe mitte"><a class="btn" href="#/finden">Suche ändern</a></div>
  </div>`;
}
AKTIONEN.alternative = el => {
  const d = el.dataset;
  if (d.von) { state.suche.von = Number(d.von); state.suche.bis = Number(d.bis); }
  if (d.text) state.suche.text = '';
  if (d.standort) state.suche.standort = 'alle';
  if (d.zugang) state.suche.zugang = 'alle';
  state.anzahl = SEITENGROESSE;
  render();
  meldung('Suche angepasst.');
};

/* =====================================================================
   S3 – Raumdetail
   ===================================================================== */
function tagesleiste(raumId, datum, s) {
  const spanne = REGELN.tagEnde - REGELN.tagBeginn;
  const pos = m => ((m - REGELN.tagBeginn) / spanne * 100).toFixed(2);
  const breite = (von, bis) => ((bis - von) / spanne * 100).toFixed(2);
  const segmente = belegungen(raumId, datum).map(b =>
    `<div class="seg seg-${b.art}" style="left:${pos(b.von)}%;width:${breite(b.von, b.bis)}%" title="${esc(b.titel)}, ${uhrzeit(b.von, b.bis)}"></div>`).join('');
  const auswahl = s && s.datum === datum
    ? `<div class="seg seg-auswahl" style="left:${pos(s.von)}%;width:${breite(s.von, s.bis)}%" title="Deine gewünschte Zeit"></div>` : '';
  const jm = jetztMin();
  const jetzt = datum === jetztKey() && jm > REGELN.tagBeginn && jm < REGELN.tagEnde
    ? `<div class="jetzt-linie" style="left:${pos(jm)}%" title="Jetzt"></div>` : '';
  const skala = [8, 10, 12, 14, 16, 18, 20].map(h => `<span style="left:${pos(h * 60)}%">${h}</span>`).join('');
  return `<div class="leiste" aria-hidden="true">${segmente}${auswahl}${jetzt}</div>
    <div class="skala" aria-hidden="true">${skala}</div>
    <div class="legende" aria-hidden="true">
      <span><i class="seg-lehre"></i>Lehrveranstaltung</span>
      <span><i class="seg-reserviert"></i>Reserviert</span>
      <span><i class="seg-eigen"></i>Deine Reservierung</span>
      <span><i></i>Frei</span>
      ${s && s.datum === datum ? '<span><i class="seg-auswahl"></i>Deine Wunschzeit</span>' : ''}
      ${jetzt ? '<span><i class="jetzt-legende"></i>Jetzt</span>' : ''}
    </div>`;
}

VIEWS.raum = id => {
  const r = raum(id);
  if (!r) return `<h1>Raum nicht gefunden</h1><p><a class="pfeil" href="#/finden">Zur Raumsuche</a></p>`;
  const s = state.suche;
  const datum = s ? s.datum : jetztKey();
  const bel = belegungen(r.id, datum);
  const frei = s && istFrei(r.id, s.datum, s.von, s.bis);
  const passt = s && r.kapazitaet >= s.personen;
  const ber = berechtigung(r);
  let aktion;
  if (!darfReservieren(r)) {
    aktion = `<div class="meldung warnung" style="flex:1">${SCHLOSS} <strong>Projektraum – nicht öffentlich zugänglich.</strong>
        Nur Studierende mit Zugangsberechtigung können ihn reservieren. Berechtigungen vergibt deine Projektbetreuung oder die Laborleitung.</div>
      <a class="btn" href="${s ? '#/raeume' : '#/finden'}">Anderen Raum wählen</a>`;
  } else if (!s) {
    aktion = `<p class="muted" style="margin:0">Wähle zuerst, wann ihr den Raum braucht.</p><a class="btn primaer" href="#/finden">Zeit wählen</a>`;
  } else if (frei && passt) {
    aktion = `<div><strong>Deine Wahl:</strong> ${esc(r.kurz)}, ${datumRelativ(s.datum)}, ${uhrzeit(s.von, s.bis)}</div>
      <a class="btn primaer" href="#/reservieren/${r.id}">Diesen Raum reservieren <span aria-hidden="true">→</span></a>`;
  } else {
    aktion = `<p class="meldung warnung" style="flex:1">${!frei
      ? 'Zu deiner Wunschzeit ist dieser Raum nicht frei.'
      : `Dieser Raum hat nur ca. ${r.kapazitaet} Plätze – ihr seid ${s.personen}.`}</p>
      <a class="btn" href="#/raeume">Anderen Raum wählen</a>`;
  }
  return `
  <p class="zurueck"><a href="${s ? '#/raeume' : '#/finden'}">← Zurück zur Liste</a></p>
  <p class="etikett">${esc(r.raumartLesbar)}</p>
  <h1>Raum ${esc(r.kurz)}</h1>
  <p>${zugangTag(r)}</p>
  <div class="spalten">
    <section class="karte">
      <h2>Raumdaten</h2>
      <dl class="fakten">
        <dt>Bezeichnung</dt><dd>${esc(r.name)}</dd>
        <dt>Raumart</dt><dd>${esc(r.raumartLesbar)}${r.raumartLesbar !== r.raumart ? `<br><span class="muted klein">LSF: ${esc(r.raumart)}</span>` : ''}</dd>
        <dt>Gebäude</dt><dd>${esc(r.gebaeude)}</dd>
        <dt>Standort</dt><dd>${STANDORTE[r.standort]}</dd>
        <dt>Plätze</dt><dd>ca. ${r.kapazitaet} <span class="muted klein">(geschätzt)</span></dd>
        ${ber ? `<dt>Berechtigt über</dt><dd>${esc(ber.projekt)}</dd>` : ''}
      </dl>
      <p class="abstand klein"><a class="pfeil" href="${lsfLink(r)}" target="_blank" rel="noopener">Raum im LSF ansehen</a></p>
    </section>
    <section class="karte">
      <h2>Belegung ${datumRelativ(datum)}</h2>
      ${tagesleiste(r.id, datum, s)}
      <ul class="belegliste">
        ${bel.length ? bel.map(b => `<li>${uhrzeit(b.von, b.bis)}: ${esc(b.titel)}</li>`).join('') : '<li>Den ganzen Tag frei.</li>'}
      </ul>
      <details class="hilfe"><summary>Was bedeuten die Farben?</summary>
        <p>Grau sind Lehrveranstaltungen laut Stundenplan – diese Zeiten können nicht reserviert werden. Schraffiert sind Zeiten, die schon reserviert sind. Weiß ist frei.</p></details>
    </section>
  </div>
  <div class="karte aktionsleiste">${aktion}</div>`;
};

/* =====================================================================
   S4 – Reservierung anlegen
   ===================================================================== */
function tnBereich(e, r) {
  const anzahl = e.teilnehmende.length + 1;
  const voll = anzahl > r.kapazitaet;
  const ich = student(state.ich);
  return `
    <div class="klein"><strong>${anzahl} von ca. ${r.kapazitaet} Plätzen belegt</strong></div>
    <div class="kapazitaet${voll ? ' voll' : ''}" aria-hidden="true"><span style="width:${Math.min(100, anzahl / r.kapazitaet * 100)}%"></span></div>
    ${voll ? `<p class="meldung fehler klein">Der Raum hat ca. ${r.kapazitaet} Plätze. Entferne Teilnehmende oder <a href="#/raeume">wähle einen größeren Raum</a>.</p>` : ''}
    <ul class="tn-liste abstand">
      <li><span>${esc(ich.name)} (du) <span class="muted klein">· ${ich.id} · organisiert</span></span></li>
      ${e.teilnehmende.map(id => {
        const p = student(id);
        return `<li><span>${esc(p.name)} <span class="muted klein">${p.id}</span></span>
          <button type="button" class="btn klein" data-action="tn-entfernen" data-id="${id}" aria-label="${esc(p.name)} entfernen">Entfernen</button></li>`;
      }).join('')}
    </ul>`;
}
function tnTreffer(q) {
  q = q.trim().toLowerCase();
  if (!q) return '';
  const e = state.entwurf;
  const treffer = STUDIERENDE
    .filter(p => p.id !== state.ich && !e.teilnehmende.includes(p.id))
    .filter(p => p.name.toLowerCase().includes(q) || p.id.includes(q))
    .slice(0, 6);
  if (!treffer.length) return '<li class="muted klein" style="padding:8px 10px">Niemand gefunden. Prüfe Name, Kennung oder Matrikelnummer.</li>';
  return treffer.map(p => `<li><button type="button" data-action="tn-hinzufuegen" data-id="${p.id}">+ ${esc(p.name)} <span class="muted klein">${p.id}</span></button></li>`).join('');
}

VIEWS.reservieren = id => {
  const r = raum(id);
  const s = state.suche;
  if (!r || !s) return umleiten('#/finden');
  if (!darfReservieren(r)) return umleiten('#/raum/' + r.id);
  let e = state.entwurf;
  if (!e || e.raum !== r.id || e.datum !== s.datum || e.von !== s.von || e.bis !== s.bis) {
    e = state.entwurf = { raum: r.id, datum: s.datum, von: s.von, bis: s.bis, zweck: '', teilnehmende: [] };
  }
  return `
  <p class="zurueck"><a href="#/raum/${r.id}">← Zurück zum Raum</a></p>
  <h1>Reservierung anlegen</h1>
  <div class="zweispaltig">
    <form id="reservieren" class="karte formular" novalidate>
      <label>Wofür braucht ihr den Raum? <span class="feldhinweis">Pflichtfeld, z. B. der Name eures Projekts</span>
        <input name="zweck" value="${esc(e.zweck)}" maxlength="80" placeholder="z. B. Softwareprojekt – Sprint-Planung" required>
      </label>
      <div>
        <label for="tn-suche">Wer kommt mit? <span class="feldhinweis">Suche nach Name, Kennung oder Matrikelnummer und tippe auf einen Treffer</span></label>
        <input id="tn-suche" type="search" autocomplete="off" placeholder="z. B. Murat oder s0582201" aria-controls="tn-treffer">
        <ul class="tn-treffer" id="tn-treffer"></ul>
      </div>
      <div id="tn-bereich">${tnBereich(e, r)}</div>
      <div id="res-fehler" class="fehlerliste" aria-live="assertive"></div>
      <p class="meldung info klein">Nach dem Absenden gilt die Reservierung sofort. Bitte checkt zu Beginn vor Ort ein – sonst wird der Raum nach 15 Minuten wieder freigegeben.</p>
      <div class="knoepfe">
        <button class="btn primaer" type="submit">Verbindlich reservieren <span aria-hidden="true">→</span></button>
        <a class="btn" href="#/raum/${r.id}">Abbrechen</a>
      </div>
    </form>
    <aside class="karte zusammenfassung">
      <h2>Zusammenfassung</h2>
      <dl class="fakten">
        <dt>Raum</dt><dd>${esc(r.kurz)}<br><span class="muted klein">${esc(r.raumartLesbar)} · ${STANDORTE[r.standort]}</span></dd>
        <dt>Datum</dt><dd>${datumRelativ(e.datum)}</dd>
        <dt>Uhrzeit</dt><dd>${uhrzeit(e.von, e.bis)}</dd>
        <dt>Zugang</dt><dd>${r.zugang === 'offen' ? 'Frei zugänglich' : 'Projektraum – berechtigt über ' + esc(berechtigung(r).projekt)}</dd>
        <dt>Check-in</dt><dd>${minZuZeit(e.von)}–${minZuZeit(e.von + REGELN.checkinMinuten)} Uhr</dd>
      </dl>
    </aside>
  </div>`;
};

EINGABEN.reservieren = (form, feld) => {
  if (feld.name === 'zweck') {
    state.entwurf.zweck = feld.value;
    feld.removeAttribute('aria-invalid');
    document.getElementById('res-fehler').innerHTML = '';
  }
  if (feld.id === 'tn-suche') document.getElementById('tn-treffer').innerHTML = tnTreffer(feld.value);
};
function aktualisiereTn() {
  document.getElementById('tn-bereich').innerHTML = tnBereich(state.entwurf, raum(state.entwurf.raum));
  const suche = document.getElementById('tn-suche');
  suche.value = '';
  document.getElementById('tn-treffer').innerHTML = '';
  suche.focus();
}
AKTIONEN['tn-hinzufuegen'] = el => { state.entwurf.teilnehmende.push(el.dataset.id); aktualisiereTn(); };
AKTIONEN['tn-entfernen'] = el => { state.entwurf.teilnehmende = state.entwurf.teilnehmende.filter(x => x !== el.dataset.id); aktualisiereTn(); };

FORMULARE.reservieren = form => {
  const e = state.entwurf;
  const r = raum(e.raum);
  e.zweck = form.zweck.value.trim();
  const f = [];
  if (!e.zweck) { f.push('Bitte gib an, wofür ihr den Raum braucht.'); form.zweck.setAttribute('aria-invalid', 'true'); }
  f.push(...pruefeZeit(e.datum, e.von, e.bis));                                                       // R3, R4
  if (!darfReservieren(r)) f.push('Für diesen Projektraum hast du keine Zugangsberechtigung.');      // R8
  if (e.teilnehmende.length + 1 > r.kapazitaet) {                                                      // R2
    f.push(`Der Raum hat nur ca. ${r.kapazitaet} Plätze, ihr seid ${e.teilnehmende.length + 1}. Entferne Teilnehmende oder <a href="#/raeume">wähle einen größeren Raum</a>.`);
  }
  if (aktiveAlsOrganisator() >= REGELN.maxAktiv) {                                                     // R5
    f.push(`Du organisierst bereits ${REGELN.maxAktiv} aktive Reservierungen. Storniere zuerst eine unter <a href="#/meine">Meine Reservierungen</a>.`);
  }
  if (!istFrei(e.raum, e.datum, e.von, e.bis)) {                                                       // R1
    f.push(`Dieser Raum ist zu dieser Zeit inzwischen vergeben. <a href="#/raeume">Anderen Raum wählen</a>.`);
  }
  if (f.length) {
    const box = document.getElementById('res-fehler');
    box.innerHTML = fehlerListe(f);
    box.scrollIntoView({ block: 'center', behavior: 'smooth' });
    return;
  }
  const res = {
    id: 'R-' + state.naechsteNr++, raum: e.raum, datum: e.datum, von: e.von, bis: e.bis,
    organisator: state.ich, teilnehmende: [...e.teilnehmende], zweck: e.zweck,
    status: 'Bestätigt', verlauf: [{ status: 'Bestätigt', zeit: state.jetzt }]
  };
  state.reservierungen.push(res);
  state.entwurf = null;
  gehe('#/bestaetigung/' + res.id);
};

/* =====================================================================
   S5 – Bestätigung
   ===================================================================== */
const STATUS_KLASSE = { 'Bestätigt': 'bestaetigt', 'Eingecheckt': 'eingecheckt', 'Abgeschlossen': 'abgeschlossen', 'Storniert': 'storniert', 'Verfallen': 'verfallen' };
function statusBadge(status) { return `<span class="status status-${STATUS_KLASSE[status]}">${status}</span>`; }
function namensliste(res) {
  return [res.organisator, ...res.teilnehmende].map(id => esc(student(id).name) + (id === state.ich ? ' (du)' : '')).join(', ');
}

VIEWS.bestaetigung = id => {
  const res = state.reservierungen.find(x => x.id === id);
  if (!res) return umleiten('#/meine');
  const r = raum(res.raum);
  return `
  <div class="karte">
    <div class="erfolgskopf">
      <span class="haken" aria-hidden="true">✓</span>
      <div><h1 style="margin:0">Raum reserviert!</h1><p class="muted" style="margin:0">Reservierungsnummer ${res.id}</p></div>
    </div>
    <dl class="fakten abstand">
      <dt>Raum</dt><dd>${esc(r.kurz)} · ${esc(r.raumartLesbar)}, ${STANDORTE[r.standort]}</dd>
      <dt>Wann</dt><dd>${datumRelativ(res.datum)}, ${uhrzeit(res.von, res.bis)}</dd>
      <dt>Wofür</dt><dd>${esc(res.zweck)}</dd>
      <dt>Wer</dt><dd>${namensliste(res)}</dd>
      <dt>Status</dt><dd>${statusBadge(res.status)}</dd>
    </dl>
    <div class="naechster abstand">
      <strong>Nächster Schritt:</strong> Checke ${datumRelativ(res.datum)} zwischen ${minZuZeit(res.von)} und ${minZuZeit(res.von + REGELN.checkinMinuten)} Uhr vor Ort ein.
      Sonst wird der Raum für andere Gruppen freigegeben.
    </div>
    <p class="muted klein abstand">Alle Teilnehmenden sehen diese Reservierung jetzt unter „Meine Reservierungen“ und können ebenfalls einchecken.</p>
    <div class="knoepfe abstand">
      <a class="btn primaer" href="#/meine">Zu meinen Reservierungen <span aria-hidden="true">→</span></a>
      <button type="button" class="btn" data-action="neue-suche">Weiteren Raum suchen</button>
    </div>
  </div>`;
};
AKTIONEN['neue-suche'] = () => { state.suche = null; gehe('#/finden'); };

/* =====================================================================
   S6 – Meine Reservierungen
   ===================================================================== */
/** R6: Check-in ab Beginn bis 15 Minuten danach */
function checkinZustand(res) {
  if (res.status !== 'Bestätigt') return null;
  const beginn = beginnVon(res);
  const schluss = beginn + REGELN.checkinMinuten * 60000;
  if (state.jetzt < beginn) {
    return { moeglich: false, hinweis: `Einchecken ab ${minZuZeit(res.von)} Uhr${res.datum !== jetztKey() ? ' am ' + datumKurz(res.datum) : ''} möglich` };
  }
  if (state.jetzt <= schluss) return { moeglich: true, hinweis: `Noch bis ${minZuZeit(res.von + REGELN.checkinMinuten)} Uhr möglich` };
  return { moeglich: false, hinweis: 'Die Check-in-Zeit ist abgelaufen.' };
}
/** R7: nur vor Beginn und nur durch die Organisator:in */
function kannStornieren(res) { return res.organisator === state.ich && res.status === 'Bestätigt' && state.jetzt < beginnVon(res); }
function rolleText(res) { return res.organisator === state.ich ? 'Organisiert von dir' : 'Eingeladen von ' + esc(student(res.organisator).name); }
function statusErklaerung(res) {
  return {
    'Bestätigt': 'Der Raum ist für euch reserviert. Bitte checkt zu Beginn vor Ort ein.',
    'Eingecheckt': `Ihr seid eingecheckt. Der Raum gehört euch bis ${minZuZeit(res.bis)} Uhr.`,
    'Abgeschlossen': 'Die Reservierung ist beendet.',
    'Storniert': 'Storniert – der Raum wurde wieder freigegeben.',
    'Verfallen': 'Verfallen – es wurde nicht rechtzeitig eingecheckt, deshalb wurde der Raum freigegeben.'
  }[res.status];
}
function aktionenHtml(res, imDetail) {
  let h = '';
  const ci = checkinZustand(res);
  if (ci) {
    h += `<button type="button" class="btn klein${ci.moeglich ? ' primaer' : ''}" data-action="einchecken" data-id="${res.id}"${ci.moeglich ? '' : ' disabled'}>Einchecken</button>
      <span class="hinweis-klein">${ci.hinweis}</span>`;
  }
  if (kannStornieren(res)) {
    h += `<button type="button" class="btn klein gefahr" data-action="stornieren" data-id="${res.id}">Stornieren</button>`;
  } else if (res.status === 'Bestätigt' && res.organisator !== state.ich) {
    h += `<span class="hinweis-klein">Stornieren kann nur ${esc(student(res.organisator).name)}.</span>`;
  }
  if (!imDetail) h += `<a class="btn klein" href="#/reservierung/${res.id}">Details</a>`;
  return h;
}
function resKarte(res) {
  const r = raum(res.raum);
  return `<li class="karte reskarte">
    <div class="reskopf">
      <div>
        <h3><a href="#/reservierung/${res.id}">${esc(r.kurz)}</a> · ${datumRelativ(res.datum)}, ${uhrzeit(res.von, res.bis)}</h3>
        <div class="muted klein">${esc(res.zweck)} · ${rolleText(res)} · ${personen(res.teilnehmende.length + 1)}${r.zugang === 'projekt' ? ' · Projektraum' : ''}</div>
      </div>
      ${statusBadge(res.status)}
    </div>
    <div class="klein">${statusErklaerung(res)}</div>
    <div class="knoepfe">${aktionenHtml(res, false)}</div>
  </li>`;
}

VIEWS.meine = () => {
  const alle = state.reservierungen.filter(betrifftMich);
  if (!alle.length) {
    return `<h1>Meine Reservierungen</h1><div class="karte leer"><h2>Du hast noch keine Reservierungen.</h2>
      <p class="muted">Finde einen freien Raum für deine Projektgruppe.</p><div class="knoepfe mitte"><a class="btn primaer" href="#/finden">Raum finden →</a></div></div>`;
  }
  const aktiv = alle.filter(istAktiv).sort(nachBeginn);
  const vergangen = alle.filter(r => !istAktiv(r)).sort((a, b) => nachBeginn(b, a));
  return `
  <h1>Meine Reservierungen</h1>
  <p class="muted">Alle Reservierungen, die du organisierst oder zu denen du eingeladen bist. Du kannst höchstens ${REGELN.maxAktiv} aktive Reservierungen selbst organisieren – aktuell ${aktiveAlsOrganisator()}.</p>
  <div class="abschnitt"><h2>Aktiv (${aktiv.length})</h2><button type="button" class="btn klein primaer" data-action="neue-suche">+ Neue Reservierung</button></div>
  ${aktiv.length
    ? `<ul class="reslist">${aktiv.map(resKarte).join('')}</ul>`
    : `<div class="karte leer"><p>Keine aktiven Reservierungen.</p><div class="knoepfe mitte"><a class="btn primaer" href="#/finden">Raum finden →</a></div></div>`}
  <div class="abschnitt"><h2>Vergangen (${vergangen.length})</h2></div>
  ${vergangen.length ? `<ul class="reslist">${vergangen.map(resKarte).join('')}</ul>` : '<p class="muted">Noch keine.</p>'}`;
};

function setzeStatus(res, status, zeit = state.jetzt) {
  res.status = status;
  res.verlauf.push({ status, zeit });
}
function findeRes(el) { return state.reservierungen.find(x => x.id === el.dataset.id); }

AKTIONEN.einchecken = el => {
  const res = findeRes(el);
  const ci = res && checkinZustand(res);
  if (!ci || !ci.moeglich) return;
  setzeStatus(res, 'Eingecheckt');
  render();
  meldung('Eingecheckt – viel Erfolg beim Arbeiten!');
};

/* ---------- Dialog ---------- */
function zeigeDialog(html) {
  const o = document.getElementById('overlay');
  o.innerHTML = `<div class="overlay-hg">${html}</div>`;
  const fokus = o.querySelector('[data-autofokus]') || o.querySelector('button, a');
  if (fokus) fokus.focus();
}
function schliesseDialog() { document.getElementById('overlay').innerHTML = ''; }
AKTIONEN['dialog-schliessen'] = schliesseDialog;

AKTIONEN.stornieren = el => {
  const res = findeRes(el);
  if (!res || !kannStornieren(res)) return;
  zeigeDialog(`<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-titel">
    <h2 id="dlg-titel">Raum wirklich freigeben?</h2>
    <p>Deine Reservierung für <strong>${esc(raum(res.raum).kurz)}</strong> ${datumRelativ(res.datum)}, ${uhrzeit(res.von, res.bis)} wird storniert.
      Der Raum ist danach sofort für andere Gruppen frei. Das lässt sich nicht rückgängig machen.</p>
    <div class="knoepfe">
      <button type="button" class="btn gefahr voll" data-action="storno-bestaetigen" data-id="${res.id}">Ja, stornieren</button>
      <button type="button" class="btn" data-action="dialog-schliessen" data-autofokus>Nein, behalten</button>
    </div>
  </div>`);
};
AKTIONEN['storno-bestaetigen'] = el => {
  const res = findeRes(el);
  schliesseDialog();
  if (!res || !kannStornieren(res)) return;
  setzeStatus(res, 'Storniert');
  render();
  meldung('Storniert – der Raum ist wieder frei.');
};

/* =====================================================================
   S7 – Reservierungsdetail
   ===================================================================== */
const ABBRUCH = ['Storniert', 'Verfallen'];
function zeitText(ts) { const d = new Date(ts); return datumKurz(datumKey(d)) + ', ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' Uhr'; }
function verlaufSchritte(res) {
  const pfad = ABBRUCH.includes(res.status) ? ['Bestätigt', res.status] : ['Bestätigt', 'Eingecheckt', 'Abgeschlossen'];
  return pfad.map(st => {
    const eintrag = res.verlauf.find(v => v.status === st);
    const aktuell = st === res.status;
    const klasse = aktuell ? (ABBRUCH.includes(st) ? 'abbruch aktuell' : 'aktuell') : eintrag ? 'erledigt' : '';
    return `<li class="${klasse}"${aktuell ? ' aria-current="step"' : ''}>${st}<small>${eintrag ? zeitText(eintrag.zeit) : 'noch offen'}</small></li>`;
  }).join('');
}

VIEWS.reservierung = id => {
  const res = state.reservierungen.find(x => x.id === id);
  if (!res || !betrifftMich(res)) {
    return `<h1>Reservierung nicht gefunden</h1><p><a class="pfeil" href="#/meine">Zu meinen Reservierungen</a></p>`;
  }
  const r = raum(res.raum);
  const aktionen = aktionenHtml(res, true);
  return `
  <p class="zurueck"><a href="#/meine">← Meine Reservierungen</a></p>
  <p class="etikett">Reservierung ${res.id}</p>
  <div class="reskopf"><h1>${esc(r.kurz)} · ${datumRelativ(res.datum)}</h1>${statusBadge(res.status)}</div>
  <p class="muted">${statusErklaerung(res)}</p>
  <section class="karte">
    <h2>Statusverlauf</h2>
    <ol class="verlauf">${verlaufSchritte(res)}</ol>
  </section>
  <div class="spalten">
    <section class="karte">
      <h2>Was kannst du tun?</h2>
      <div class="knoepfe">${aktionen || '<span class="muted">Für diese Reservierung ist nichts mehr zu tun.</span>'}</div>
    </section>
    <section class="karte">
      <h2>Angaben</h2>
      <dl class="fakten">
        <dt>Raum</dt><dd><a href="#/raum/${r.id}">${esc(r.kurz)}</a> · ${esc(r.raumartLesbar)}, ${STANDORTE[r.standort]}</dd>
        <dt>Wann</dt><dd>${datumRelativ(res.datum)}, ${uhrzeit(res.von, res.bis)}</dd>
        <dt>Check-in</dt><dd>${minZuZeit(res.von)}–${minZuZeit(res.von + REGELN.checkinMinuten)} Uhr</dd>
        <dt>Wofür</dt><dd>${esc(res.zweck)}</dd>
        <dt>Organisiert von</dt><dd>${esc(student(res.organisator).name)}${res.organisator === state.ich ? ' (du)' : ''}</dd>
        <dt>Teilnehmende</dt><dd>${res.teilnehmende.length ? res.teilnehmende.map(t => esc(student(t).name) + (t === state.ich ? ' (du)' : '')).join(', ') : 'keine'}</dd>
      </dl>
    </section>
  </div>`;
};

/* =====================================================================
   S8 – Meine Projekträume (Zugangsberechtigungen)
   ===================================================================== */
VIEWS.berechtigungen = () => {
  const liste = meineBerechtigungen();
  return `
  <p class="etikett">Zugangsberechtigungen</p>
  <h1>Meine Projekträume</h1>
  <p class="muted">Labore, Werkstätten und andere Projekträume sind nicht öffentlich zugänglich. Reservieren kannst du nur die Räume, für die du berechtigt bist.</p>
  ${liste.length ? liste.map(b => `
    <section class="karte abstand">
      <h2>${esc(b.projekt)}</h2>
      <ul class="raumliste">${b.raeume.map(raumNachName).filter(Boolean).map(r => `<li><a class="karte raumkarte" href="#/raum/${r.id}">
        <span class="raumkopf"><strong class="raumnr">${esc(r.kurz)}</strong><span class="muted klein">ca. ${r.kapazitaet} Plätze</span></span>
        <span class="muted klein">${esc(r.raumartLesbar)} · ${STANDORTE[r.standort]}</span>
        <span class="pfeil">Belegung ansehen</span></a></li>`).join('')}</ul>
    </section>`).join('')
    : `<div class="karte leer"><h2>Du hast noch keine Berechtigung für Projekträume.</h2>
       <p class="muted">Berechtigungen vergibt deine Projektbetreuung oder die Laborleitung. Frei zugängliche Räume kannst du jederzeit reservieren.</p>
       <div class="knoepfe mitte"><a class="btn primaer" href="#/finden">Raum finden →</a></div></div>`}`;
};

/* =====================================================================
   Hilfe (Overlay)
   ===================================================================== */
AKTIONEN.hilfe = () => zeigeDialog(`<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="hilfe-titel">
  <div class="dialog-kopf"><h2 id="hilfe-titel">Hilfe</h2>
    <button type="button" class="btn klein" data-action="dialog-schliessen" data-autofokus>Schließen</button></div>
  <h3>So funktioniert es</h3>
  <ol>
    <li>Unter <strong>Raum finden</strong> Datum, Uhrzeit, Standort und Gruppengröße wählen.</li>
    <li>Einen freien Raum aussuchen und <strong>verbindlich reservieren</strong>.</li>
    <li>Zu Beginn vor Ort <strong>einchecken</strong> – spätestens 15 Minuten nach Beginn.</li>
  </ol>
  <h3>Regeln</h3>
  <ul>
    <li>Reservierbar sind nur Zeiten ohne Lehrveranstaltung.</li>
    <li>Projekträume kannst du nur mit Zugangsberechtigung reservieren.</li>
    <li>Eine Reservierung dauert 30 Minuten bis 4 Stunden.</li>
    <li>Du kannst bis zu 14 Tage im Voraus reservieren.</li>
    <li>Du kannst höchstens 2 Reservierungen gleichzeitig selbst organisieren.</li>
    <li>Ohne Check-in wird der Raum nach 15 Minuten wieder freigegeben.</li>
    <li>Stornieren geht bis zum Beginn und nur durch die Person, die reserviert hat.</li>
  </ul>
  <h3>Begriffe</h3>
  <dl class="glossar">
    <dt>HTW-Account</dt><dd>Dein Hochschulkonto. Die Kennung ist „s0“ plus deine Matrikelnummer.</dd>
    <dt>Frei zugänglich</dt><dd>Seminar-, Besprechungs- und ähnliche Räume, die alle Studierenden reservieren können.</dd>
    <dt>Projektraum</dt><dd>Labor, Werkstatt oder ähnlicher Raum, der nicht öffentlich zugänglich ist.</dd>
    <dt>Berechtigung</dt><dd>Erlaubnis, bestimmte Projekträume zu nutzen – z. B. über dein Projekt.</dd>
    <dt>Bestätigt</dt><dd>Der Raum ist für euch reserviert, ihr habt aber noch nicht eingecheckt.</dd>
    <dt>Check-in</dt><dd>Kurze Bestätigung vor Ort, dass ihr den Raum wirklich nutzt.</dd>
    <dt>Verfallen</dt><dd>Es wurde nicht rechtzeitig eingecheckt; der Raum wurde freigegeben.</dd>
    <dt>Storniert</dt><dd>Die Reservierung wurde vorher abgesagt; der Raum ist wieder frei.</dd>
  </dl>
  <h3>Über diesen Prototyp</h3>
  <p class="muted">Studentischer Prototyp, kein offizielles Angebot der HTW Berlin. Die Raumliste stammt aus dem öffentlichen LSF (Stand 30.11.2026);
    Platzzahlen sind geschätzt. Personen, Stundenpläne, Reservierungen und Berechtigungen sind Beispieldaten.
    Mit der gelben Demo-Leiste unten kannst du die Uhrzeit vorstellen. Nach dem Neuladen beginnt alles von vorn.</p>
</div>`);

/* =====================================================================
   Demo-Uhr: Zeit vorstellen, Verfall (R6) und Abschluss automatisch
   ===================================================================== */
function aktualisiereStatus() {
  const geaendert = [];
  for (const res of state.reservierungen) {
    const schluss = beginnVon(res) + REGELN.checkinMinuten * 60000;
    if (res.status === 'Bestätigt' && state.jetzt > schluss) {
      setzeStatus(res, 'Verfallen', schluss);
      geaendert.push(res);
    } else if (res.status === 'Eingecheckt' && state.jetzt >= endeVon(res)) {
      setzeStatus(res, 'Abgeschlossen', endeVon(res));
      geaendert.push(res);
    }
  }
  return geaendert.filter(betrifftMich);
}
function naechsterCheckin() {
  if (!state.ich) return null;
  return meineAktiven().find(r => r.status === 'Bestätigt' && beginnVon(r) > state.jetzt);
}
function stelleUhr(neu) {
  state.jetzt = neu;
  const geaendert = aktualisiereStatus();
  render();
  const d = new Date(state.jetzt);
  const zeit = `Simulierte Zeit: ${pad(d.getHours())}:${pad(d.getMinutes())} Uhr.`;
  meldung(geaendert.length
    ? zeit + ' ' + geaendert.map(r => `${raum(r.raum).kurz}: ${r.status === 'Verfallen' ? 'verfallen (kein Check-in)' : 'abgeschlossen'}`).join(' · ')
    : zeit);
}

function renderDemo() {
  const d = new Date(state.jetzt);
  const ziel = naechsterCheckin();
  document.getElementById('demo').innerHTML = `<div class="demo-inner">
    <span class="demo-tag">Nur für die Vorführung</span>
    <span>Simulierte Zeit: <strong>${datumKurz(jetztKey())}, ${pad(d.getHours())}:${pad(d.getMinutes())} Uhr</strong></span>
    <div class="knoepfe">
      <button type="button" class="btn klein" data-action="uhr" data-minuten="15">+15 Min</button>
      <button type="button" class="btn klein" data-action="uhr" data-minuten="60">+1 Std</button>
      ${ziel ? `<button type="button" class="btn klein" data-action="uhr-checkin" title="Springt zum Beginn von ${esc(raum(ziel.raum).kurz)}">Zum nächsten Check-in</button>` : ''}
      <button type="button" class="btn klein" data-action="demo-reset">Demo zurücksetzen</button>
    </div>
  </div>`;
}
AKTIONEN.uhr = el => stelleUhr(state.jetzt + Number(el.dataset.minuten) * 60000);
AKTIONEN['uhr-checkin'] = () => { const ziel = naechsterCheckin(); if (ziel) stelleUhr(beginnVon(ziel)); };
AKTIONEN['demo-reset'] = () => {
  state = neuerZustand(state.ich);
  gehe('#/finden');
  meldung('Die Demo wurde zurückgesetzt.');
};

/* =====================================================================
   Start
   ===================================================================== */
document.addEventListener('click', e => {
  if (e.target.classList.contains('overlay-hg')) { schliesseDialog(); return; }   // Klick neben den Dialog
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const f = AKTIONEN[el.dataset.action];
  if (f) { e.preventDefault(); f(el, e); }
});
document.addEventListener('submit', e => {
  const f = FORMULARE[e.target.id];
  if (f) { e.preventDefault(); f(e.target); }
});
document.addEventListener('input', e => {
  const form = e.target.form;
  if (form && EINGABEN[form.id]) EINGABEN[form.id](form, e.target);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.getElementById('overlay').innerHTML) schliesseDialog();
  if (e.key === 'Enter' && e.target.id === 'tn-suche') {             // Enter wählt den ersten Treffer
    e.preventDefault();
    const erster = document.querySelector('#tn-treffer [data-action="tn-hinzufuegen"]');
    if (erster) erster.click();
  }
});
window.addEventListener('hashchange', () => {
  schliesseDialog();
  if (!state.ich) state.nachAnmeldung = location.hash;
  render();
  window.scrollTo(0, 0);
  document.getElementById('main').focus({ preventScroll: true });
});

if (!location.hash) history.replaceState(null, '', '#/finden');
if (location.hash !== '#/finden') state.nachAnmeldung = location.hash;
render();
