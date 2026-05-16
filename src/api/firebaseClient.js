import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, sendPasswordResetEmail as fbSendPasswordResetEmail } from 'firebase/auth';
import {
  getFirestore,
  collection,
  query,
  orderBy as fbOrderBy,
  limit as fbLimit,
  getDocs,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  getDoc
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const authWrapper = {
  me: async () => {
    return new Promise((resolve) => {
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        unsubscribe();
        if (!user) return resolve(null);
        resolve({ uid: user.uid, email: user.email, displayName: user.displayName });
      });
    });
  },
  sendPasswordResetEmail: async (email) => {
    return fbSendPasswordResetEmail(auth, email);
  }
};

function collectionHandler(entityName) {
  const colRef = collection(db, entityName);
  return {
    list: async (order = '-created_at', lim = 100) => {
      try {
        // simplistic ordering: if prefixed with '-', order desc
        const field = order?.startsWith('-') ? order.slice(1) : order;
        const direction = order?.startsWith('-') ? 'desc' : 'asc';
        const q = query(colRef, fbOrderBy(field || 'created_at', direction), fbLimit(lim));
        const snap = await getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
      } catch (e) {
        const snap = await getDocs(query(colRef, fbLimit(lim)));
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
      }
    },
    create: async (data) => {
      const ref = await addDoc(colRef, { ...data, created_at: new Date().toISOString() });
      return { id: ref.id, ...data };
    },
    update: async (id, data) => {
      const dref = doc(db, entityName, id);
      await updateDoc(dref, { ...data, updated_at: new Date().toISOString() });
      const updated = await getDoc(dref);
      return { id: updated.id, ...updated.data() };
    },
    delete: async (id) => {
      const dref = doc(db, entityName, id);
      await deleteDoc(dref);
      return { id };
    }
  };
}

const base44 = {
  auth: authWrapper,
  entities: new Proxy({}, {
    get(_, entityName) {
      return collectionHandler(entityName);
    }
  })
};

export { app, auth, db, base44 };
