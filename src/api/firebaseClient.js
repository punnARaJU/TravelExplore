import { initializeApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail as fbSendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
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
import { getStorage, ref as storageRef, uploadBytesResumable, getDownloadURL } from 'firebase/storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

const hasFirebaseConfig = Object.values(firebaseConfig).every(Boolean);
const app = hasFirebaseConfig ? initializeApp(firebaseConfig) : null;
const auth = app ? getAuth(app) : null;
const db = app ? getFirestore(app) : null;
const storage = app ? getStorage(app) : null;
const localCollections = new Map();
const LOCAL_USER_KEY = 'travel_explore_demo_user';
const BACKEND_AUTH_TOKEN_KEY = 'travel_explore_auth_token';
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? '/api/v1' : '')).replace(/\/$/, '');

const BACKEND_COLLECTIONS = {
  Journey: 'journeys',
  Traveler: 'travelers',
  StoppingPoint: 'stopping-points',
  AccommodationBooking: 'accommodation-bookings',
  CabBooking: 'cab-bookings',
  Expense: 'expenses',
  DailyActivity: 'daily-activities',
  PackingItem: 'packing-items',
  KanbanCard: 'kanban-cards',
  TripPhoto: 'trip-photos',
  JourneyMessage: 'journey-messages',
  LiveLocation: 'live-locations',
  ItineraryProposal: 'itinerary-proposals',
  ItemComment: 'item-comments',
  PhotoComment: 'photo-comments',
  PhotoLike: 'photo-likes',
  StopVote: 'stop-votes',
  Notification: 'notifications',
  NotificationPreference: 'notification-preferences',
  UserProfile: 'user-profiles',
};

const SORT_FIELD_ALIASES = {
  created_at: 'createdAt',
  created_date: 'createdAt',
  updated_at: 'updatedAt',
  updated_date: 'updatedAt',
};

function getStoredAuthToken() {
  try {
    return window.localStorage.getItem(BACKEND_AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

function setStoredAuthToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(BACKEND_AUTH_TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(BACKEND_AUTH_TOKEN_KEY);
    }
  } catch {
    // Local storage may be unavailable in privacy-restricted contexts.
  }
}

function getBackendHeaders(options = {}) {
  const token = getStoredAuthToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };
}

async function requestBackend(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: getBackendHeaders(options),
    });
  } catch {
    const error = new Error('Backend service is not reachable. Please start the backend server and try again.');
    error.code = 'BACKEND_SERVICE_UNREACHABLE';
    throw error;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data?.error?.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.code = data?.error?.code;
    throw error;
  }

  return data;
}

async function requestBackendAuth(path, options = {}) {
  try {
    return await requestBackend(`/auth${path}`, options);
  } catch (error) {
    const routeMissing = error.status === 404 && error.message.toLowerCase().includes('route');
    const databaseUnavailable = error.code === 'DATABASE_UNAVAILABLE';
    const message = routeMissing
      ? 'Sign-in service is not ready. Please restart the backend server and try again.'
      : databaseUnavailable
        ? 'Sign-in is temporarily unavailable. Please try again shortly.'
        : error.message || 'Authentication request failed.';
    error.message = message;
    error.code = routeMissing ? 'AUTH_ROUTE_NOT_READY' : error.code;
    if (error.code === 'BACKEND_SERVICE_UNREACHABLE') error.code = 'AUTH_SERVICE_UNREACHABLE';
    throw error;
  }
}

function getStoredLocalUser() {
  try {
    const raw = window.localStorage.getItem(LOCAL_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setStoredLocalUser(user) {
  try {
    if (user) {
      window.localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(LOCAL_USER_KEY);
    }
  } catch {
    // Local storage may be unavailable in privacy-restricted contexts.
  }
}

function getLocalCollection(entityName) {
  if (!localCollections.has(entityName)) {
    localCollections.set(entityName, []);
  }
  return localCollections.get(entityName);
}

function normalizeUser(user) {
  if (!user) return null;
  return {
    uid: user.uid,
    id: user.uid,
    email: user.email,
    displayName: user.displayName,
    full_name: user.displayName || user.email?.split('@')[0] || 'Traveler',
  };
}

const authWrapper = {
  me: async () => {
    if (API_BASE_URL) {
      const token = getStoredAuthToken();
      if (!token) return null;

      try {
        const { user } = await requestBackendAuth('/me');
        setStoredLocalUser(user);
        return user;
      } catch (error) {
        setStoredAuthToken(null);
        setStoredLocalUser(null);
        if (error.status === 401) return null;
        throw error;
      }
    }

    if (!auth) return getStoredLocalUser();

    return new Promise((resolve) => {
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        unsubscribe();
        resolve(normalizeUser(user));
      });
    });
  },
  sendPasswordResetEmail: async (email) => {
    const normalizedEmail = email?.trim();

    if (!normalizedEmail) {
      throw new Error('Please enter your email address.');
    }

    if (API_BASE_URL) {
      return requestBackendAuth('/password-reset/request', {
        method: 'POST',
        body: JSON.stringify({ email: normalizedEmail }),
      });
    }

    if (!auth) {
      throw new Error('Password reset email is not configured. Add your VITE_FIREBASE_* values to .env.local and enable Email/Password sign-in in Firebase Auth.');
    }

    return fbSendPasswordResetEmail(auth, normalizedEmail);
  },
  resetPassword: async ({ email, token, password }) => {
    if (!API_BASE_URL) {
      throw new Error('Password reset confirmation is only available for backend accounts.');
    }

    return requestBackendAuth('/password-reset/confirm', {
      method: 'POST',
      body: JSON.stringify({ email, token, password }),
    });
  },
  signInWithEmail: async (email, password) => {
    if (API_BASE_URL) {
      const { token, user } = await requestBackendAuth('/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setStoredAuthToken(token);
      setStoredLocalUser(user);
      return user;
    }

    if (!auth) {
      const user = {
        uid: `demo-${email}`,
        id: `demo-${email}`,
        email,
        displayName: email?.split('@')[0] || 'Demo Traveler',
        full_name: email?.split('@')[0] || 'Demo Traveler',
        role: 'user',
        demo: true,
      };
      setStoredLocalUser(user);
      return user;
    }
    const { signInWithEmailAndPassword } = await import('firebase/auth');
    const res = await signInWithEmailAndPassword(auth, email, password);
    return normalizeUser(res.user);
  },
  signUpWithEmail: async (email, password, profile = {}) => {
    if (API_BASE_URL) {
      const { token, user } = await requestBackendAuth('/register', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
          full_name: profile.displayName || profile.full_name,
        }),
      });
      setStoredAuthToken(token);
      setStoredLocalUser(user);
      return user;
    }

    if (!auth) {
      const fullName = profile.displayName || profile.full_name || email?.split('@')[0] || 'Demo Traveler';
      const user = {
        uid: `demo-${email}`,
        id: `demo-${email}`,
        email,
        displayName: fullName,
        full_name: fullName,
        role: 'user',
        demo: true,
      };
      setStoredLocalUser(user);
      return user;
    }
    const { createUserWithEmailAndPassword } = await import('firebase/auth');
    const res = await createUserWithEmailAndPassword(auth, email, password);
    const u = res.user;
    if (profile.displayName || profile.full_name) {
      await updateProfile(u, { displayName: profile.displayName || profile.full_name });
    }
    return normalizeUser({
      uid: u.uid,
      email: u.email,
      displayName: u.displayName || profile.displayName || profile.full_name,
    });
  },
  signOut: async () => {
    if (API_BASE_URL) {
      setStoredAuthToken(null);
      setStoredLocalUser(null);
      return;
    }

    if (!auth) {
      setStoredLocalUser(null);
      return;
    }
    const { signOut } = await import('firebase/auth');
    return signOut(auth);
  },
  logout: async (redirectUrl = '/Login') => {
    if (API_BASE_URL) {
      setStoredAuthToken(null);
      setStoredLocalUser(null);
      if (redirectUrl) window.location.assign(redirectUrl === true ? '/Login' : redirectUrl);
      return;
    }

    if (!auth) {
      setStoredLocalUser(null);
      if (redirectUrl) window.location.assign(redirectUrl === true ? '/Login' : redirectUrl);
      return;
    }
    const { signOut } = await import('firebase/auth');
    await signOut(auth);
    if (redirectUrl) {
      window.location.assign(redirectUrl === true ? '/Login' : redirectUrl);
    }
  },
  redirectToLogin: (fromUrl = window.location.href) => {
    const params = new URLSearchParams({ from_url: fromUrl });
    window.location.assign(`/Login?${params.toString()}`);
  },
};

async function uploadFileToStorage(file) {
  if (!storage) {
    throw new Error('Firebase Storage is not configured. Add VITE_FIREBASE_* values to .env.local.');
  }

  const targetFile = file?.file || file;
  if (!targetFile?.name) {
    throw new Error('A valid File object is required for upload.');
  }
  const timestamp = Date.now();
  const safeName = targetFile.name.replace(/[^a-zA-Z0-9-_.]/g, '_');
  const fileRef = storageRef(storage, `uploads/${timestamp}_${safeName}`);
  const uploadTask = uploadBytesResumable(fileRef, targetFile);

  await new Promise((resolve, reject) => {
    uploadTask.on('state_changed', null, reject, resolve);
  });

  const downloadUrl = await getDownloadURL(fileRef);
  return { file_url: downloadUrl };
}

function createStubFromSchema(schema) {
  if (!schema || typeof schema !== 'object') return null;
  if (schema.type === 'object') {
    const result = {};
    const props = schema.properties || {};
    for (const key of Object.keys(props)) {
      result[key] = createStubFromSchema(props[key]);
    }
    return result;
  }
  if (schema.type === 'array') {
    return [createStubFromSchema(schema.items || {})];
  }
  if (schema.type === 'string') return '';
  if (schema.type === 'number' || schema.type === 'integer') return 0;
  if (schema.type === 'boolean') return false;
  return null;
}

async function invokeLLM(options) {
  if (import.meta.env.VITE_OPENAI_API_KEY) {
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: 'gpt-4.1-mini',
          messages: [{ role: 'user', content: options.prompt }],
          max_tokens: 500,
          temperature: 0.8
        })
      });
      const data = await response.json();
      const text = data?.choices?.[0]?.message?.content || '';
      try {
        return JSON.parse(text);
      } catch {
        return { output_text: text };
      }
    } catch (error) {
      return { error: 'LLM request failed', details: error?.message || error };
    }
  }

  return options.response_json_schema
    ? createStubFromSchema(options.response_json_schema)
    : { output_text: 'AI integrations are not configured. Please add VITE_OPENAI_API_KEY to get live AI responses.' };
}

function normalizeBackendItem(item) {
  if (!item || typeof item !== 'object') return item;
  const id = item.id || item._id;
  return {
    ...item,
    ...(id ? { id: String(id) } : {}),
    created_date: item.created_date || item.createdAt,
    updated_date: item.updated_date || item.updatedAt,
  };
}

function normalizeSort(order = '-created_date') {
  const raw = String(order || '-created_date');
  const descending = raw.startsWith('-');
  const field = descending ? raw.slice(1) : raw;
  return {
    sort: SORT_FIELD_ALIASES[field] || field,
    direction: descending ? 'desc' : 'asc',
  };
}

function backendCollectionHandler(entityName) {
  const resource = BACKEND_COLLECTIONS[entityName];
  if (!resource) return localCollectionHandler(entityName);

  const resourcePath = `/${resource}`;
  const buildQuery = (criteria = {}, order = '-created_date', lim = 100) => {
    const { sort, direction } = normalizeSort(order);
    const params = new URLSearchParams();
    Object.entries(criteria).forEach(([key, value]) => {
      if (key !== 'id' && value !== undefined && value !== null) {
        params.set(key, value);
      }
    });
    params.set('sort', sort);
    params.set('order', direction);
    params.set('limit', lim);
    const queryString = params.toString();
    return queryString ? `?${queryString}` : '';
  };

  return {
    list: async (order = '-created_date', lim = 100) => {
      const data = await requestBackend(`${resourcePath}${buildQuery({}, order, lim)}`);
      return (data.items || data || []).map(normalizeBackendItem);
    },
    queryByField: async (field, value, order = '-created_date', lim = 100) => {
      return backendCollectionHandler(entityName).filter({ [field]: value }, order, lim);
    },
    filter: async (criteria = {}, order = '-created_date', lim = 100) => {
      if (criteria.id) {
        try {
          const item = await requestBackend(`${resourcePath}/${criteria.id}`);
          return [normalizeBackendItem(item)];
        } catch (error) {
          if (error.status === 404 || error.status === 400) return [];
          throw error;
        }
      }
      const data = await requestBackend(`${resourcePath}${buildQuery(criteria, order, lim)}`);
      return (data.items || data || []).map(normalizeBackendItem);
    },
    subscribe: () => () => {},
    paginate: async (pageSize = 25, startAfterId = null, order = '-created_date') => {
      const data = await requestBackend(`${resourcePath}${buildQuery({}, order, pageSize)}${startAfterId ? `&skip=${encodeURIComponent(startAfterId)}` : ''}`);
      return (data.items || data || []).map(normalizeBackendItem);
    },
    create: async (data) => {
      const item = await requestBackend(resourcePath, {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return normalizeBackendItem(item);
    },
    update: async (id, data) => {
      const item = await requestBackend(`${resourcePath}/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      });
      return normalizeBackendItem(item);
    },
    delete: async (id) => {
      await requestBackend(`${resourcePath}/${id}`, { method: 'DELETE' });
      return { id };
    },
  };
}

function collectionHandler(entityName) {
  if (API_BASE_URL) {
    return backendCollectionHandler(entityName);
  }

  if (!db) {
    return localCollectionHandler(entityName);
  }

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
    // query by field (equals)
    queryByField: async (field, value, order = '-created_at', lim = 100) => {
      const qField = query(colRef, fbOrderBy(order?.startsWith('-') ? order.slice(1) : order || 'created_at', order?.startsWith('-') ? 'desc' : 'asc'));
      const snap = await getDocs(qField);
      return snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(item => item[field] === value).slice(0, lim);
    },
    filter: async (criteria = {}, order = '-created_at', lim = 100) => {
      const qField = query(colRef, fbOrderBy(order?.startsWith('-') ? order.slice(1) : order || 'created_at', order?.startsWith('-') ? 'desc' : 'asc'), fbLimit(lim));
      const snap = await getDocs(qField);
      return snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(item => Object.entries(criteria).every(([key, value]) => item[key] === value));
    },
    subscribe: (callback) => {
      // Firestore real-time not implemented in this shim. Return a no-op unsubscribe.
      return () => {};
    },
    // simple pagination: pass lastDocId to start after
    paginate: async (pageSize = 25, startAfterId = null, order = '-created_at') => {
      let q;
      const field = order?.startsWith('-') ? order.slice(1) : order;
      const direction = order?.startsWith('-') ? 'desc' : 'asc';
      if (!startAfterId) {
        q = query(colRef, fbOrderBy(field || 'created_at', direction), fbLimit(pageSize));
      } else {
        const afterDoc = await getDoc(doc(db, entityName, startAfterId));
        q = query(colRef, fbOrderBy(field || 'created_at', direction), fbLimit(pageSize));
        // Firestore cursoring using startAfter requires the document snapshot; for simplicity we fetch and slice
      }
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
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

function localCollectionHandler(entityName) {
  return {
    list: async (order = '-created_at', lim = 100) => {
      const field = order?.startsWith('-') ? order.slice(1) : order || 'created_at';
      const direction = order?.startsWith('-') ? -1 : 1;
      return [...getLocalCollection(entityName)]
        .sort((a, b) => String(a[field] || '').localeCompare(String(b[field] || '')) * direction)
        .slice(0, lim);
    },
    queryByField: async (field, value, order = '-created_at', lim = 100) => {
      const items = await localCollectionHandler(entityName).list(order, Number.MAX_SAFE_INTEGER);
      return items.filter((item) => item[field] === value).slice(0, lim);
    },
    filter: async (criteria = {}, order = '-created_at', lim = 100) => {
      const items = await localCollectionHandler(entityName).list(order, Number.MAX_SAFE_INTEGER);
      return items
        .filter((item) => Object.entries(criteria).every(([key, value]) => item[key] === value))
        .slice(0, lim);
    },
    subscribe: () => () => {},
    paginate: async (pageSize = 25, startAfterId = null, order = '-created_at') => {
      const items = await localCollectionHandler(entityName).list(order, Number.MAX_SAFE_INTEGER);
      const startIndex = startAfterId ? items.findIndex((item) => item.id === startAfterId) + 1 : 0;
      return items.slice(Math.max(startIndex, 0), Math.max(startIndex, 0) + pageSize);
    },
    create: async (data) => {
      const now = new Date().toISOString();
      const item = {
        id: `local-${crypto.randomUUID?.() || Date.now()}`,
        ...data,
        created_at: data.created_at || now,
        created_date: data.created_date || now,
      };
      getLocalCollection(entityName).unshift(item);
      return item;
    },
    update: async (id, data) => {
      const items = getLocalCollection(entityName);
      const index = items.findIndex((item) => item.id === id);
      if (index === -1) {
        throw new Error(`${entityName} item ${id} was not found.`);
      }
      items[index] = { ...items[index], ...data, updated_at: new Date().toISOString() };
      return items[index];
    },
    delete: async (id) => {
      const items = getLocalCollection(entityName);
      const index = items.findIndex((item) => item.id === id);
      if (index !== -1) {
        items.splice(index, 1);
      }
      return { id };
    },
  };
}

const base44 = {
  auth: authWrapper,
  appLogs: {
    logUserInApp: async (pageName) => ({ pageName, logged: false, demo: !hasFirebaseConfig }),
  },
  integrations: {
    Core: {
      UploadFile: uploadFileToStorage,
      InvokeLLM: invokeLLM
    }
  },
  entities: new Proxy({}, {
    get(_, entityName) {
      return collectionHandler(entityName);
    }
  })
};

export { app, auth, db, base44 };
