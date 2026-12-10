// Accesso a Google Drive dal browser.
// Permesso usato: drive.file = l'app vede SOLO i file che crea lei o che scegli tu dal selettore di Google,
// non il resto del tuo Drive.
window.Drive = (() => {
  'use strict';
  const C = window.SPESA_CONFIG || {};
  const SCOPE = 'https://www.googleapis.com/auth/drive.file';
  const API = 'https://www.googleapis.com/';
  const FOLDER = 'application/vnd.google-apps.folder';
  let token = null, exp = 0, client = null, gisLoaded = null, pickerLoaded = null;

  class NeedAuth extends Error { constructor() { super('Serve ricollegare Google Drive'); this.needAuth = true; } }

  const configured = () => !!C.GOOGLE_CLIENT_ID;
  const ls = (k, v) => {
    try {
      if (v === undefined) return localStorage.getItem('drive_' + k);
      if (v === null) localStorage.removeItem('drive_' + k); else localStorage.setItem('drive_' + k, v);
    } catch (e) { return null; }
  };

  // il token dura un'ora: lo teniamo per la sessione, così ricaricare la pagina non chiede di nuovo l'accesso
  try {
    const t = JSON.parse(sessionStorage.getItem('drive_token') || 'null');
    if (t && t.exp > Date.now()) { token = t.token; exp = t.exp; }
  } catch (e) {}

  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.async = true; s.onload = res;
      s.onerror = () => rej(new Error('Non riesco a caricare i servizi Google: sei online?'));
      document.head.appendChild(s);
    });
  }
  // va chiamato all'avvio: così il popup di Google parte subito al tocco (i browser bloccano i popup "in ritardo")
  function preload() {
    if (!configured() || gisLoaded) return gisLoaded;
    gisLoaded = loadScript('https://accounts.google.com/gsi/client').then(() => {
      client = google.accounts.oauth2.initTokenClient({ client_id: C.GOOGLE_CLIENT_ID, scope: SCOPE, callback: () => {} });
    });
    gisLoaded.catch(() => { gisLoaded = null; });
    return gisLoaded;
  }

  const valid = () => !!token && Date.now() < exp;

  // Da chiamare SOLO dentro un tocco dell'utente
  function connect() {
    return new Promise((res, rej) => {
      if (!client) { preload(); return rej(new Error('Servizi Google in caricamento: riprova tra un secondo.')); }
      client.callback = r => {
        if (r.error) return rej(new Error('Accesso a Google non concesso (' + r.error + ')'));
        token = r.access_token;
        exp = Date.now() + (Number(r.expires_in || 3600) - 120) * 1000;
        try { sessionStorage.setItem('drive_token', JSON.stringify({ token, exp })); } catch (e) {}
        ls('ok', '1');
        res(token);
      };
      client.error_callback = e => rej(new Error(e && e.type === 'popup_closed' ? 'Finestra di Google chiusa' : 'Il browser ha bloccato la finestra di Google'));
      client.requestAccessToken({ prompt: ls('ok') ? '' : 'consent' });
    });
  }
  function forget() {
    token = null; exp = 0;
    try { sessionStorage.removeItem('drive_token'); } catch (e) {}
    ['ok', 'dataId', 'folderId', 'volantiniId'].forEach(k => ls(k, null));
  }

  async function api(path, opts = {}) {
    if (!valid()) throw new NeedAuth();
    const r = await fetch(API + path, { ...opts, headers: { Authorization: 'Bearer ' + token, ...(opts.headers || {}) } });
    if (r.status === 401) { token = null; throw new NeedAuth(); }
    if (!r.ok) {
      let msg = '';
      try { msg = (await r.json()).error.message; } catch (e) {}
      const err = new Error('Google Drive: ' + (msg || r.status));
      err.status = r.status;
      throw err;
    }
    return r;
  }

  async function createFolder(name, parent) {
    const r = await api('drive/v3/files?fields=id', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, mimeType: FOLDER, parents: parent ? [parent] : undefined })
    });
    return (await r.json()).id;
  }

  // Caricamento "resumable": va bene anche per volantini PDF grandi
  async function upload(blob, meta, fileId) {
    const init = await api(
      (fileId ? `upload/drive/v3/files/${fileId}` : 'upload/drive/v3/files') + '?uploadType=resumable&fields=id,name,modifiedTime',
      {
        method: fileId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': blob.type || 'application/octet-stream' },
        body: JSON.stringify(meta || {})
      });
    const url = init.headers.get('Location');
    const r = await fetch(url, { method: 'PUT', body: blob });
    if (!r.ok) throw new Error('Caricamento su Drive non riuscito (' + r.status + ')');
    return r.json();
  }
  const jsonBlob = obj => new Blob([JSON.stringify(obj)], { type: 'application/json' });
  const createJson = (name, parent, obj) => upload(jsonBlob(obj), { name, parents: [parent], mimeType: 'application/json' });
  const updateJson = (id, obj) => upload(jsonBlob(obj), {}, id);
  async function readJson(id) {
    const r = await api(`drive/v3/files/${id}?alt=media&supportsAllDrives=true`);
    return r.json();
  }
  async function list(folderId) {
    const q = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
    const r = await api(`drive/v3/files?q=${q}&fields=files(id,name,mimeType,modifiedTime)&pageSize=200&supportsAllDrives=true&includeItemsFromAllDrives=true`);
    return (await r.json()).files || [];
  }
  const trash = id => api(`drive/v3/files/${id}?supportsAllDrives=true`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true })
  });

  // Selettore di Google: per scegliere il file e la cartella condivisi da un familiare
  async function pick(title) {
    if (!valid()) throw new NeedAuth();
    if (!C.GOOGLE_API_KEY) throw new Error('Manca GOOGLE_API_KEY in config.js');
    if (!pickerLoaded) pickerLoaded = loadScript('https://apis.google.com/js/api.js').then(() => new Promise(r => gapi.load('picker', r)));
    await pickerLoaded;
    return new Promise(res => {
      const P = google.picker;
      const shared = new P.DocsView(P.ViewId.DOCS).setOwnedByMe(false).setIncludeFolders(true).setSelectFolderEnabled(true).setMode(P.DocsViewMode.LIST);
      const mine = new P.DocsView(P.ViewId.DOCS).setOwnedByMe(true).setIncludeFolders(true).setSelectFolderEnabled(true).setMode(P.DocsViewMode.LIST);
      const b = new P.PickerBuilder()
        .setTitle(title || 'Scegli')
        .addView(shared).addView(mine)
        .enableFeature(P.Feature.MULTISELECT_ENABLED)
        .setOAuthToken(token).setDeveloperKey(C.GOOGLE_API_KEY).setLocale('it')
        .setCallback(d => {
          if (d.action === P.Action.PICKED) res(d.docs.map(x => ({ id: x.id, name: x.name, mimeType: x.mimeType })));
          else if (d.action === P.Action.CANCEL) res([]);
        });
      if (C.GOOGLE_APP_ID) b.setAppId(C.GOOGLE_APP_ID);
      b.build().setVisible(true);
    });
  }

  return { configured, preload, connect, forget, valid, ls, createFolder, createJson, updateJson, readJson, upload, list, trash, pick, FOLDER, NeedAuth };
})();
