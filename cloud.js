// Sign-in and syncing for the installed app. The values below only identify the
// Firebase project; firestore.rules is what keeps each planner private.
import * as F from './vendor/firebase-13.5.1.js';

const app = F.initializeApp({
  apiKey: 'AIzaSyAcXlhjaWi1DKdyZXU65XvttkJkxEadpoM',
  authDomain: 'myplanner-e166a.firebaseapp.com',
  projectId: 'myplanner-e166a',
  appId: '1:417446518108:web:342e9173d6e04bba643599',
});
const auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence] });
const fs = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
if (location.hostname === 'localhost' && localStorage.getItem('emulator')) {
  F.connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
  F.connectFirestoreEmulator(fs, 'localhost', 8080);
}

export const user = () => new Promise((yes, no) => { const off = F.onAuthStateChanged(auth, u => { off(); yes(u); }, no); });
export const signIn = (e, p) => F.signInWithEmailAndPassword(auth, e, p);
export const signUp = (e, p) => F.createUserWithEmailAndPassword(auth, e, p);
export const reset = e => F.sendPasswordResetEmail(auth, e);

const busy = {};
export const pending = () => Object.values(busy).some(Boolean);
export let failures = 0;
const ITEMS = 'items', PHOTOS = 'photos';

// Same shape as the planner's other stores. Writes land on the device at once and
// Firebase sends them when it can, so nothing waits for a connection.
export function store(uid, onFail) {
  const send = p => { p.catch(e => { failures++; onFail(e); }); return Promise.resolve(); };
  return {
    collection(path) {
      const name = path.endsWith('/lists/vision') ? PHOTOS : ITEMS, col = F.collection(fs, 'users', uid, name);
      return {
        doc: id => ({
          set: d => send(F.setDoc(F.doc(col, id), d)),
          update: d => send(F.setDoc(F.doc(col, id), d, { merge: true })),
          delete: () => send(F.deleteDoc(F.doc(col, id))),
        }),
        onSnapshot: (next, error) => F.onSnapshot(col, { includeMetadataChanges: true }, s => {
          busy[name] = s.metadata.hasPendingWrites;
          next({ docs: s.docs, metadata: { fromCache: false } });
        }, error),
      };
    },
  };
}

// Resolves true once the server has everything, false if that takes too long.
export const synced = (ms = 20000) => Promise.race([F.waitForPendingWrites(fs).then(() => true), new Promise(r => setTimeout(r, ms, false))]);

async function forget() {
  await F.terminate(fs);
  await F.clearIndexedDbPersistence(fs).catch(() => {});
}
export async function leave() {
  await F.signOut(auth);
  await forget();
}
export async function removeAccount(password) {
  const u = auth.currentUser;
  await F.reauthenticateWithCredential(u, F.EmailAuthProvider.credential(u.email, password));
  for (const name of [ITEMS, PHOTOS]) {
    const { docs } = await F.getDocsFromServer(F.collection(fs, 'users', u.uid, name));
    for (let i = 0; i < docs.length; i += 400) {
      const b = F.writeBatch(fs);
      docs.slice(i, i + 400).forEach(d => b.delete(d.ref));
      await b.commit();
    }
  }
  await F.deleteUser(u);
  await forget();
}
