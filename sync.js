/* Live sharing through Firebase (Firestore + Google sign-in).
   Loaded only when config.js has a Firebase config.
   - Every piece, person, campaign, insight and slot is its own document.
   - Each change is written in one batch: all of it lands or none of it does.
   - Only the fields that changed are written, so two people editing different
     fields of the same piece don't overwrite each other.
   - Everyone with the page open gets changes pushed to them in real time. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, connectAuthEmulator } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, connectFirestoreEmulator, collection, doc, onSnapshot, writeBatch, runTransaction, deleteField } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

const cfg = window.CALENDAR_FIREBASE;
const P = window.PCAL;
const app = initializeApp(cfg);
const auth = getAuth(app);
const fs = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
if (cfg.emulatorHost) {
  connectAuthEmulator(auth, `http://${cfg.emulatorHost}:9099`, { disableWarnings: true });
  connectFirestoreEmulator(fs, cfg.emulatorHost, 8080);
}

let unsubs = [];
let pending = 0;
let offline = false;
let email = '';

function status() {
  if (offline || !navigator.onLine) P.setSync('offline', 'You are offline. Changes are kept on this device and sync when the connection is back.');
  else if (pending) P.setSync('saving');
  else P.setSync('live');
}

function fail(err) {
  if (err && err.code === 'permission-denied') { stop(); P.gate('denied', email); return; }
  P.setSync('error', (err && err.message) || String(err));
  P.toast('Couldn’t save to the shared calendar: ' + ((err && err.message) || err));
}

function stop() { unsubs.forEach(u => u()); unsubs = []; }

/* Put the starting posting rhythm in once, the first time anyone opens the shared calendar. */
async function seed() {
  const meta = doc(fs, 'meta', 'state');
  await runTransaction(fs, async tx => {
    const m = await tx.get(meta);
    if (m.exists() && m.data().seeded) return;
    for (const s of P.defaultSlots()) tx.set(doc(fs, 'slots', s.id), s);
    tx.set(meta, { seeded: true, at: Date.now() });
  });
}

onAuthStateChanged(auth, user => {
  stop();
  email = user ? user.email : '';
  P.setUser(email);
  if (!user) { P.gate('signin'); P.setSync('off'); return; }
  P.gate(null);
  P.setSync('connecting');
  seed().catch(fail);
  for (const col of P.cols) {
    unsubs.push(onSnapshot(collection(fs, col), { includeMetadataChanges: true }, snap => {
      offline = snap.metadata.fromCache;
      P.remote(col, snap.docs.map(d => d.data()));
      status();
    }, fail));
  }
});

document.getElementById('gate-in').addEventListener('click', () => {
  signInWithPopup(auth, new GoogleAuthProvider()).catch(e => { if (e.code !== 'auth/popup-closed-by-user') P.toast('Sign-in failed: ' + e.message); });
});
document.getElementById('gate-out').addEventListener('click', () => signOut(auth));
document.getElementById('signout').addEventListener('click', () => signOut(auth));

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const plain = x => JSON.parse(JSON.stringify(x));

/* Compare the state before a change with the state after it and write the difference. */
function persist(beforeJSON) {
  if (!auth.currentUser || !beforeJSON) return;
  const before = JSON.parse(beforeJSON);
  const ops = [];
  for (const col of P.cols) {
    const old = new Map((before[col] || []).map(x => [x.id, x]));
    const now = new Map(P.db[col].map(x => [x.id, x]));
    for (const [id, x] of now) {
      const o = old.get(id);
      if (!o) { ops.push({ t: 'set', col, id, data: plain(x) }); continue; }
      const ch = {};
      for (const k of Object.keys(x)) if (!same(x[k], o[k])) ch[k] = x[k] === undefined ? deleteField() : plain(x[k]);
      for (const k of Object.keys(o)) if (!(k in x)) ch[k] = deleteField();
      if (Object.keys(ch).length) ops.push({ t: 'merge', col, id, data: ch });
    }
    for (const id of old.keys()) if (!now.has(id)) ops.push({ t: 'del', col, id });
  }
  if (!ops.length) return;
  // Firestore allows 500 writes per batch. Normal edits are a handful; only big imports are split.
  for (let i = 0; i < ops.length; i += 450) {
    const batch = writeBatch(fs);
    for (const o of ops.slice(i, i + 450)) {
      const ref = doc(fs, o.col, o.id);
      if (o.t === 'set') batch.set(ref, o.data);
      else if (o.t === 'merge') batch.set(ref, o.data, { merge: true });
      else batch.delete(ref);
    }
    pending++; status();
    batch.commit().then(() => { pending--; status(); }, e => { pending--; fail(e); });
  }
}

addEventListener('online', status);
addEventListener('offline', status);
window.PCAL_SYNC = { persist };
