// Gemeinsame Helfer für die Web-Version (iPad/Handy) – läuft vor der eigentlichen App
(function () {
  const APP = document.currentScript.dataset.app;
  const PFX = APP + ':';
  const ls = {
    get(k) { try { return localStorage.getItem(PFX + k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(PFX + k, v); return true; } catch (e) { return false; } }
  };
  // Daten möglichst dauerhaft behalten
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
  // Offline-Fähigkeit
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

  /* ======================================================================
     Geräte-Abgleich (Handy / iPad / Tablet) über ein privates GitHub-Repo
     – gleiche Zugangsdaten wie die Einkauf-App
     – Datei <app>.json im Repo, Drei-Wege-Abgleich mit dem Stand vom letzten Mal
     ====================================================================== */
  const CFG_KEY = 'lescyclo_einkauf_sync';
  const S = { setup: null, busy: false, again: false, state: 'off', msg: '', last: '', timer: null, waiters: [], seq: 0 };
  // Merker: Auf diesem Gerät gibt es Änderungen, die noch nicht bei GitHub sind (überlebt auch App-Schließen)
  const isDirty = () => { try { return localStorage.getItem(PFX + 'sync_dirty') === '1'; } catch (e) { return false; } };
  const setDirty = (on) => { try { on ? localStorage.setItem(PFX + 'sync_dirty', '1') : localStorage.removeItem(PFX + 'sync_dirty'); } catch (e) {} };
  const J = (v) => JSON.stringify(v);
  const eq = (a, b) => J(a) === J(b);
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const isIdArr = (v) => Array.isArray(v) && v.every((e) => isObj(e) && e.id != null);
  const b64e = (s) => btoa(unescape(encodeURIComponent(s)));
  const b64d = (s) => decodeURIComponent(escape(atob(String(s).replace(/\s/g, ''))));
  function syncCfg() { try { return JSON.parse(localStorage.getItem(CFG_KEY) || 'null') || {}; } catch (e) { return {}; } }
  const syncOn = () => { const c = syncCfg(); return !!(S.setup && c.repo && c.token); };
  function gh(path, opt) {
    const c = syncCfg(); opt = opt || {};
    return fetch('https://api.github.com/repos/' + c.repo + '/contents/' + path, Object.assign({ cache: 'no-store' }, opt, {
      headers: Object.assign({ 'Authorization': 'Bearer ' + c.token, 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, opt.headers || {})
    }));
  }

  // b = Stand beim letzten Abgleich, l = dieses Gerät, r = GitHub
  function mergeVal(b, l, r) {
    if (eq(l, r)) return l;
    if (eq(l, b)) return r;
    if (eq(r, b)) return l;
    if (l === undefined) return r;            // gelöscht vs. geändert → Änderung behalten
    if (r === undefined) return l;
    if (isIdArr(l) && isIdArr(r) && (b === undefined || isIdArr(b))) return mergeById(b || [], l, r);
    if (isObj(l) && isObj(r)) {
      const bo = isObj(b) ? b : {}, out = {};
      for (const k of new Set([...Object.keys(l), ...Object.keys(r)])) {
        const v = mergeVal(bo[k], l[k], r[k]);
        if (v !== undefined) out[k] = v;
      }
      return out;
    }
    return l;                                 // echter Konflikt: dieses Gerät gewinnt
  }
  function mergeById(b, l, r) {
    const m = (a) => new Map(a.map((e) => [String(e.id), e]));
    const bm = m(b), lm = m(l), rm = m(r), out = [];
    const ids = [...new Set([...r.map((e) => String(e.id)), ...l.map((e) => String(e.id))])];
    for (const id of ids) { const v = mergeVal(bm.get(id), lm.get(id), rm.get(id)); if (v !== undefined) out.push(v); }
    return out;
  }
  const readJ = (k) => { const s = ls.get(k); if (!s) return undefined; try { return JSON.parse(s); } catch (e) { return undefined; } };
  function readLocal() { const o = {}; for (const k of S.setup.keys) { const v = readJ('f_' + k); if (v !== undefined) o[k] = v; } return o; }
  function writeLocal(d) { for (const k of S.setup.keys) ls.set('f_' + k, d[k] === undefined ? '' : J(d[k])); }

  function setState(st, msg) {
    S.state = st; S.msg = msg || '';
    if (st === 'ok') { const d = new Date(); S.last = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
    refreshLabel();
  }
  function refreshLabel() {
    const el = document.querySelector('.lc-sync');
    if (el) { el.textContent = syncLabel(); el.classList.toggle('err', S.state === 'err' || (S.state !== 'busy' && isDirty())); }
  }
  function syncLabel() {
    if (!syncOn()) return 'Abgleich einrichten';
    if (S.state === 'busy') return '⏳ gleicht ab …';
    if (S.state === 'err') return '⚠️ ' + (isDirty() ? 'nicht hochgeladen – ' : '') + (S.msg || 'Fehler');
    if (isDirty()) return '⚠️ nicht hochgeladen';
    if (S.state === 'wait') return '… wartet';
    return S.last ? '✓ abgeglichen ' + S.last : '✓ verbunden';
  }
  function schedule(ms) { clearTimeout(S.timer); S.timer = setTimeout(() => syncNow(), ms); }

  async function syncNow() {
    if (!syncOn()) return false;
    if (S.busy) { S.again = true; return new Promise((res) => S.waiters.push(res)); }
    if (S.setup.canSync && !S.setup.canSync()) { setState('wait'); schedule(4000); return false; }
    S.busy = true; setState('busy');
    const seq0 = S.seq;
    let ok = false;
    try {
      for (let attempt = 0; attempt < 3 && !ok; attempt++) {
        const r = await gh(APP + '.json');
        let remote = null, sha = null, rrev = null;
        if (r.status !== 404) {
          if (!r.ok) throw new Error(r.status === 401 ? 'Token ungültig' : r.status === 404 ? 'Repo nicht gefunden' : 'GitHub ' + r.status);
          const j = await r.json(), f = JSON.parse(b64d(j.content)) || {}; sha = j.sha; remote = f.data || {}; rrev = f.rev || null;
        }
        if (S.setup.canSync && !S.setup.canSync()) { setState('wait'); schedule(4000); return false; }
        // ab hier ohne Unterbrechung: frischen lokalen Stand lesen, zusammenführen, zurückschreiben
        // Letzter Upload kam bei GitHub an, die Antwort aber nicht (App zu / Netz weg)? Dann ist er der gemeinsame Stand.
        const pend = readJ('sync_pending');
        if (pend && rrev && pend.rev === rrev) ls.set('sync_base', J(pend.data));
        if (pend && (!rrev || pend.rev !== rrev) && remote) ls.set('sync_pending', '');
        const baseRaw = ls.get('sync_base'), first = !baseRaw;
        const base = first ? {} : JSON.parse(baseRaw), local = readLocal(), merged = {};
        for (const k of S.setup.keys) {
          const sp = S.setup.special && S.setup.special[k];
          // Erster Abgleich auf einem neuen Gerät: Einstellungen/Speisekarte von GitHub übernehmen, Listen zusammenführen
          const b = first && remote ? (sp || isIdArr(local[k]) ? undefined : local[k]) : base[k];
          const rv = remote ? remote[k] : local[k];
          const v = sp ? sp(b, local[k], rv) : mergeVal(b, local[k], rv);
          if (v !== undefined) merged[k] = v;
        }
        if (!eq(merged, local)) {
          writeLocal(merged);
          // Dieses Gerät enthält jetzt den GitHub-Stand → der ist ab sofort der gemeinsame Stand (sonst zählt ein neuer Versuch doppelt)
          if (remote) ls.set('sync_base', J(remote));
          try { S.setup.onChange && S.setup.onChange(); } catch (e) { console.error(e); }
        }
        if (remote && eq(merged, remote)) { ls.set('sync_base', J(merged)); ls.set('sync_pending', ''); ok = true; break; }
        const rev = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        ls.set('sync_pending', J({ rev, data: merged }));
        const body = { message: APP + ' – Abgleich', content: b64e(J({ app: APP, v: 1, rev, updated: new Date().toISOString(), data: merged })) };
        if (sha) body.sha = sha;
        const p = await gh(APP + '.json', { method: 'PUT', body: J(body) });
        if (p.status === 409 || p.status === 422) continue;   // anderes Gerät war schneller → neu abgleichen
        if (!p.ok) throw new Error(p.status === 403 || p.status === 401 ? 'kein Schreibrecht' : 'GitHub ' + p.status);
        ls.set('sync_base', J(merged)); ls.set('sync_pending', ''); ok = true;
      }
      if (ok && S.seq === seq0) setDirty(false);   // nur wenn während des Abgleichs nichts Neues gespeichert wurde
      if (ok && S.seq !== seq0) S.again = true;
      setState(ok ? 'ok' : 'err', ok ? '' : 'Konflikt – gleich nochmal');
      if (!ok) schedule(3000);
    } catch (e) {
      setState('err', e && e.message === 'Failed to fetch' || e instanceof TypeError ? 'offline' : (e && e.message) || 'Fehler');
      if (isDirty()) schedule(10000);   // ungespeicherte Änderung: in 10 Sek. erneut versuchen
    } finally {
      S.busy = false;
      const w = S.waiters.splice(0); w.forEach((f) => f(ok));
      if (S.again) { S.again = false; schedule(300); }
    }
    return ok;
  }
  function setupSync(opts) {
    S.setup = opts;
    setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, opts.every || 20000);
    // sichtbar → abholen; wird die App weggewischt/gesperrt → noch offene Änderungen sofort hochladen
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' || isDirty()) syncNow(); });
    window.addEventListener('pagehide', () => { if (isDirty()) syncNow(); });
    window.addEventListener('pageshow', () => syncNow());
    window.addEventListener('online', () => syncNow());
    window.addEventListener('load', () => setTimeout(syncNow, 400));
  }

  // Einrichten-Dialog: Repo + Token oder Verbindungscode vom anderen Gerät
  function openSyncDialog() {
    const c = syncCfg(), on = !!(c.repo && c.token);
    const code = on ? 'LC1:' + btoa(J({ repo: c.repo, token: c.token })) : '';
    const ov = document.createElement('div'); ov.className = 'lc-ov';
    ov.innerHTML = `<div class="lc-dlg"><h3>Abgleich zwischen Geräten</h3>
      <p>Daten werden über dein privates GitHub-Repo zwischen Handy, iPad und Tablet abgeglichen (automatisch alle 20 Sek. und nach jeder Änderung).</p>
      ${on ? `<p><b>✓ Verbunden mit ${c.repo.replace(/[<>&"]/g, '')}</b></p>
        <p><b>Handy verbinden:</b> diesen QR-Code mit der Handy-Kamera scannen.</p>
        <div class="lc-qr">QR-Code wird erstellt …</div>
        <div class="lc-row"><button type="button" data-a="copy" class="lc-sec">Code stattdessen kopieren</button><button type="button" data-a="off" class="lc-sec">Trennen</button></div><hr>` : ''}
      <label>Verbindungscode <small>(vom anderen Gerät)</small></label><input data-f="code" placeholder="LC1:…" autocomplete="off">
      <p class="lc-or">– oder –</p>
      <label>Repo</label><input data-f="repo" placeholder="Florission/…" value="${on ? c.repo.replace(/"/g, '') : ''}" autocomplete="off">
      <label>Zugangs-Token</label><input data-f="token" type="password" placeholder="github_pat_…" autocomplete="off">
      <p class="lc-m"></p>
      <div class="lc-row"><button type="button" data-a="close" class="lc-sec">Schließen</button><button type="button" data-a="save">Verbinden</button></div></div>`;
    const q = (s) => ov.querySelector(s), msg = (t) => { q('.lc-m').textContent = t; };
    ov.addEventListener('click', async (e) => {
      const a = e.target.dataset && e.target.dataset.a;
      if (a === 'close') return ov.remove();   // nur über „Schließen“ – kein versehentliches Zutippen
      if (a === 'copy') {
        try { await navigator.clipboard.writeText(code); msg('✓ Code kopiert – auf dem anderen Gerät einfügen.'); }
        catch (x) { q('[data-f=code]').value = code; q('[data-f=code]').select(); msg('Code steht im Feld oben – markieren und kopieren.'); }
      }
      if (a === 'off') { localStorage.removeItem(CFG_KEY); setState('off'); ov.remove(); }
      if (a === 'save') {
        let repo = q('[data-f=repo]').value.trim().replace(/^https:\/\/github.com\//, '').replace(/\/$/, ''), token = q('[data-f=token]').value.trim();
        const cd = q('[data-f=code]').value.trim();
        if (cd) { try { const o = JSON.parse(atob(cd.replace(/^LC1:/, ''))); repo = o.repo; token = o.token; } catch (x) { return msg('Code ungültig – bitte komplett kopieren.'); } }
        if (!token && on && repo === c.repo) token = c.token;
        if (!/^[\w.-]+\/[\w.-]+$/.test(repo || '') || !token) return msg('Bitte Code einfügen oder Repo und Token angeben.');
        localStorage.setItem(CFG_KEY, J({ repo, token }));
        msg('⏳ Verbinde …');
        const ok = await syncNow();
        if (ok) { ov.remove(); } else msg('✗ ' + (S.msg || 'Verbindung fehlgeschlagen'));
      }
    });
    document.body.appendChild(ov);
    if (on) showQR(q('.lc-qr'), code);
  }
  // Fester Bereich (z. B. in den Einstellungen): Verbindungs-QR-Code fürs Handy, bleibt stehen
  function renderConnect(el) {
    if (!el) return;
    const c = syncCfg(), on = !!(c.repo && c.token);
    if (!on) {
      el.innerHTML = '<p class="note">Dieses Gerät ist noch nicht verbunden.</p><div class="actions"><button type="button" data-a="setup">Abgleich einrichten</button></div>';
      el.querySelector('[data-a=setup]').onclick = openSyncDialog;
      return;
    }
    const code = 'LC1:' + btoa(J({ repo: c.repo, token: c.token }));
    el.innerHTML = '<p class="note">Mit der Handy-Kamera (oder Google Lens) scannen und den Link öffnen – danach gleicht das Handy automatisch ab.</p>'
      + '<div class="lc-qr" style="display:flex;justify-content:center;padding:8px 0">QR-Code wird erstellt …</div>'
      + '<div class="actions"><button type="button" data-a="copy">Code stattdessen kopieren</button></div><div class="msg"></div>';
    const m = el.querySelector('.msg');
    el.querySelector('[data-a=copy]').onclick = async () => {
      try { await navigator.clipboard.writeText(code); m.textContent = '✓ Code kopiert – am Handy unter „Abgleich einrichten“ einfügen.'; }
      catch (x) { m.textContent = code; }
    };
    showQR(el.querySelector('.lc-qr'), code);
    const svgFit = el.querySelector('.lc-qr'); if (svgFit) svgFit.style.maxWidth = '100%';
  }
  // QR-Code mit Link zur Verbinden-Seite (der Zugang steht nur im #-Teil und wird nie an einen Server geschickt)
  function showQR(el, code) {
    const url = new URL('../verbinden.html', location.href).href + '#' + encodeURIComponent(code);
    const draw = () => { try { el.innerHTML = window.LCQR(url, 480); } catch (e) { el.textContent = 'QR-Code nicht möglich – Code kopieren.'; } };
    if (window.LCQR) return draw();
    const sc = document.createElement('script'); sc.src = '../qr.js';
    sc.onload = draw; sc.onerror = () => { el.textContent = 'QR-Code braucht Internet – Code kopieren.'; };
    document.head.appendChild(sc);
  }

  // 🔄-Button: abgleichen + neueste App-Version aus dem Netz laden (gespeicherte Daten bleiben erhalten)
  async function appUpdate(btn) {
    const show = (t) => { if (btn) btn.textContent = t; };
    if (btn) btn.disabled = true;
    show('⏳');
    try { // erst prüfen, ob Internet da ist – sonst nichts löschen, damit die App offline weiterläuft
      const r = await fetch('manifest.webmanifest?check=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) throw new Error();
    } catch (e) {
      show('⚠️ offline');
      setTimeout(() => { show('🔄'); if (btn) btn.disabled = false; }, 2500);
      return;
    }
    if (syncOn()) {
      if (S.setup.canSync && !S.setup.canSync()) { show('🔄'); if (btn) btn.disabled = false; setState('err', 'erst Abrechnung/Bearbeitung beenden'); return; }
      await syncNow();
    }
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) await reg.update().catch(() => {});
      }
      if (window.caches) { const ks = await caches.keys(); await Promise.all(ks.map((k) => caches.delete(k))); }
    } catch (e) {}
    location.replace(location.pathname + '?v=' + Date.now());
  }
  document.addEventListener('DOMContentLoaded', () => {
    const h1 = document.querySelector('header h1');
    if (!h1) return;
    const st = document.createElement('style');
    st.textContent = '.lc-upd{font:inherit;font-size:15px;line-height:1;margin-left:10px;padding:6px 10px;border-radius:10px;border:1px solid rgba(0,0,0,.18);background:rgba(255,255,255,.6);color:inherit;cursor:pointer;vertical-align:middle}.lc-upd:disabled{opacity:.7}'
      + '.lc-sync{font:inherit;font-size:12px;margin-left:8px;padding:4px 8px;border:0;border-radius:8px;background:transparent;color:#5f6b63;cursor:pointer;vertical-align:middle;text-decoration:underline dotted}.lc-sync.err{color:#b3261e}'
      + '.lc-ov{position:fixed;inset:0;background:rgba(0,0,0,.4);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px}'
      + '.lc-dlg{background:#fff;color:#1d2420;border-radius:16px;padding:18px;max-width:540px;width:100%;max-height:94vh;overflow:auto;font:15px/1.4 -apple-system,system-ui,sans-serif}'
      + '.lc-dlg h3{margin:0 0 8px;font-size:19px}.lc-dlg p{margin:6px 0;color:#4a554e}.lc-dlg label{display:block;margin:10px 0 4px;font-weight:600}'
      + '.lc-dlg input{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:10px;border:1px solid #cfd6cf;border-radius:10px}'
      + '.lc-dlg .lc-row{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:12px}.lc-dlg button{font:inherit;padding:10px 14px;border-radius:10px;border:0;background:#2f6f4f;color:#fff;cursor:pointer}'
      + '.lc-dlg button.lc-sec{background:#e7ebe6;color:#1d2420}.lc-dlg .lc-or{text-align:center;color:#8a948d;font-size:13px}.lc-dlg .lc-m{min-height:1.2em;font-weight:600}.lc-dlg hr{border:0;border-top:1px solid #e2e6e1;margin:14px 0}.lc-qr{display:flex;justify-content:center;padding:8px 0;color:#8a948d;font-size:13px}.lc-qr svg{width:100%;max-width:480px;height:auto}';
    document.head.appendChild(st);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'lc-upd'; b.textContent = '🔄';
    b.title = 'Abgleichen und App aktualisieren'; b.setAttribute('aria-label', 'Abgleichen und App aktualisieren');
    b.addEventListener('click', () => appUpdate(b));
    h1.style.display = 'inline-block'; h1.style.verticalAlign = 'middle';
    h1.after(b);
    if (S.setup) {
      const s = document.createElement('button');
      s.type = 'button'; s.className = 'lc-sync'; s.textContent = syncLabel();
      s.addEventListener('click', openSyncDialog);
      b.after(s);
    }
  });

  // Datei an den Nutzer geben: Teilen-Menü (iPad) oder Download
  async function deliver(blob, filename, title, text) {
    const file = new File([blob], filename, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: title || filename, text: text || '' }); return 'shared'; }
      catch (e) { if (e && e.name === 'AbortError') return 'aborted'; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    return 'downloaded';
  }
  function pickFile(accept) {
    return new Promise((resolve) => {
      const i = document.createElement('input');
      i.type = 'file'; if (accept) i.accept = accept; i.style.display = 'none';
      i.onchange = () => { resolve(i.files && i.files[0]); i.remove(); };
      document.body.appendChild(i); i.click();
    });
  }
  const call = (fn, ...args) => setTimeout(() => { if (typeof window[fn] === 'function') window[fn](...args); }, 0);
  const clean = (name) => String(name).replace(/[^a-z0-9_-]/g, '');

  /* ======================================================================
     Notaus für ein verlorenes Gerät
     – jedes verbundene Gerät steht in geraete.json im privaten Daten-Repo
     – wird es dort gesperrt, entfernt es Gäste, Reservierungen, Tische, Bons und den GitHub-Zugang,
       sobald die App darauf offen und online ist. Die gemeinsamen Daten im Repo bleiben.
     ====================================================================== */
  const DEV_KEY = 'lescyclo_geraet', AUS_KEY = 'lescyclo_notaus', DEV_FILE = 'geraete.json';
  let dead = false, devBusy = false;
  const devId = () => { try { return localStorage.getItem(DEV_KEY) || ''; } catch (e) { return ''; } };
  function devName() {
    const u = navigator.userAgent;
    return /iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'iPad' : /iPhone/.test(u) ? 'iPhone' : /Android/.test(u) ? (/Mobile/.test(u) ? 'Android-Handy' : 'Android-Tablet') : /Windows/.test(u) ? 'Windows-PC' : /Macintosh/.test(u) ? 'Mac' : 'Gerät';
  }
  async function devRead() {
    const r = await gh(DEV_FILE);
    if (r.status === 404) return { sha: null, f: { v: 1, geraete: [] } };
    if (!r.ok) throw new Error(r.status === 401 ? 'Token ungültig' : 'GitHub ' + r.status);
    const j = await r.json(), f = JSON.parse(b64d(j.content)) || {};
    if (!Array.isArray(f.geraete)) f.geraete = [];
    return { sha: j.sha, f };
  }
  // frischen Stand lesen, ändern, schreiben; war ein anderes Gerät schneller, von vorn. fn liefert false = nichts zu schreiben
  async function devChange(message, fn) {
    for (let i = 0; i < 6; i++) {
      const { sha, f } = await devRead();
      if (await fn(f) === false) return f;
      const body = { message, content: b64e(J(f)) };
      if (sha) body.sha = sha;
      const p = await gh(DEV_FILE, { method: 'PUT', body: J(body) });
      if (p.ok) return f;
      if (p.status !== 409 && p.status !== 422) throw new Error(p.status === 403 || p.status === 401 ? 'kein Schreibrecht' : 'GitHub ' + p.status);
      await new Promise((z) => setTimeout(z, 300 + Math.random() * 700));
    }
    throw new Error('ein anderes Gerät speichert gerade, bitte noch einmal versuchen');
  }
  function clearDevice() {
    for (const k of Object.keys(localStorage)) if (/^(bestellbon:|reservierung:|bon_|res_)/.test(k) || k === CFG_KEY || k === DEV_KEY) localStorage.removeItem(k);
  }
  async function wipe(id) {
    // letzte noch nicht hochgeladene Bestellungen sichern, höchstens 8 Sekunden lang
    if (isDirty()) await Promise.race([syncNow().catch(() => {}), new Promise((z) => setTimeout(z, 8000))]);
    dead = true; S.setup = null;
    const cfg = localStorage.getItem(CFG_KEY);
    clearDevice();
    localStorage.setItem(AUS_KEY, new Date().toISOString());   // andere offene Fenster auf diesem Gerät leeren sich mit
    try {   // Vollzug melden; der Zugang ist dafür nur noch im Arbeitsspeicher
      const c = JSON.parse(cfg), h = { 'Authorization': 'Bearer ' + c.token, 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
      const url = 'https://api.github.com/repos/' + c.repo + '/contents/' + DEV_FILE;
      for (let i = 0; i < 5; i++) {
        const j = await (await fetch(url, { cache: 'no-store', headers: h })).json(), f = JSON.parse(b64d(j.content));
        const g = f.geraete.find((x) => x.id === id); if (!g || g.geleert) break;
        g.geleert = new Date().toISOString();
        const p = await fetch(url, { method: 'PUT', headers: h, body: J({ message: 'geraete – Gerät geleert (Notaus)', sha: j.sha, content: b64e(J(f)) }) });
        if (p.ok || (p.status !== 409 && p.status !== 422)) break;
        await new Promise((z) => setTimeout(z, 300 + Math.random() * 700));
      }
    } catch (e) {}
    clearDevice();
    location.replace(location.pathname);
  }
  async function devCheck() {
    if (dead || devBusy || !syncOn()) return;
    devBusy = true;
    try {
      let id = devId();
      if (!id) { id = Date.now().toString(36) + Math.random().toString(36).slice(2, 10); localStorage.setItem(DEV_KEY, id); }
      const day = new Date().toISOString().slice(0, 10);
      let me = null;
      await devChange('geraete – Gerät gemeldet', (f) => {
        me = f.geraete.find((x) => x.id === id);
        if (me && me.sperre) return false;
        if (me && (me.apps || []).includes(APP) && String(me.zuletzt).slice(0, 10) === day) return false;   // höchstens einmal am Tag schreiben
        if (!me) f.geraete.push(me = { id, name: devName(), apps: [], seit: new Date().toISOString() });
        me.apps = [...new Set([...(me.apps || []), APP])];
        me.zuletzt = new Date().toISOString();
        const alt = new Date(Date.now() - 90 * 864e5).toISOString();
        f.geraete = f.geraete.filter((x) => !x.geleert || x.geleert > alt);
      });
      if (me && me.sperre) await wipe(id);
    } catch (e) { /* offline oder kein Zugriff: beim nächsten Mal */ }
    devBusy = false;
  }
  if (APP === 'bestellbon' || APP === 'reservierung') {
    window.addEventListener('storage', (e) => { if (e.key === AUS_KEY && e.newValue && !dead) { dead = true; S.setup = null; clearDevice(); location.replace(location.pathname); } });
    window.addEventListener('load', () => setTimeout(devCheck, 300));
    window.addEventListener('online', devCheck);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') devCheck(); });
    setInterval(() => { if (document.visibilityState === 'visible') devCheck(); }, 60000);
  }

  window.LC = { ls, geraete: { id: devId, on: syncOn, read: devRead, change: devChange }, deliver, pickFile, call, appUpdate, setupSync, syncNow, mergeVal, showQR, renderConnect,
    kv: {
      load: (name) => ls.get('f_' + clean(name)) || '',
      save: (name, data) => {
        if (dead) return false;
        const ok = ls.set('f_' + clean(name), String(data));
        if (S.setup && S.setup.keys.includes(clean(name))) { S.seq++; setDirty(true); refreshLabel(); if (syncOn()) schedule(300); }   // Änderung sofort hochladen
        return ok;
      }
    }
  };
})();
